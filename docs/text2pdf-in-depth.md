---
title: Text2Pdf in depth
---

# Text2Pdf in depth

Text2Pdf edits the source PDF page by page using the OCR spans and their
translations. It validates that the source text in each translation still
matches the OCR output before rendering, which keeps span IDs and geometry
aligned across the pipeline.

## Layout planning

The current `DocumentType` is `MANGA`, so the normal path uses visual layout.
For each changed page, the layout model receives a 150-DPI page image, OCR
source spans, translated text, page dimensions, padding, and available fonts.
Its structured response groups spans into placements and supplies text bounds,
source erasure regions, font choice and size, color, alignment, emphasis, and
rotation.

The renderer first tries native PDF geometry, without a model call, for plain
text pages: no images, drawings or rotation, extracted lines that match the OCR
spans, and a uniform style. Otherwise it asks the layout model. A layout
response validation or output-limit failure falls back to OCR span boxes.

On an unrotated page that has a text layer, no images and no East Asian text,
the boxes from the layout model are replaced with the source text's own boxes.
Each source paragraph gets its own placement, short lines can widen into free
space in the page's text column, and the model still decides the style. On other
pages, scanned-row measurement, native vertical-column detection, and enclosure
detection can refine the planned placements.

Layout responses are cached in PostgreSQL by the page image, request payload,
response schema, model settings, and font assets. The layout model is the first
of `Text2PdfConfig.layout`, `Text2PdfConfig.llm`, the `layout_config` the caller
supplies, then the translation model configuration. `TranslationSDK` always
supplies `OCRConfig.llm_ocr` as `layout_config`, and that setting always has a
value, so the translation model is never used for layout. A vision-capable
model is needed here even when `rapidocr` reads the text: set
`Text2PdfConfig.llm` to choose the lettering model, or the layout falls to
`OCRConfig.llm_ocr`, which defaults to a local Ollama model. See
[which model plans the layout](pathname:///sdk/sdk#which-model-plans-the-layout).

## Erasure, fitting, and rendering

The renderer loads fonts from `Text2PdfConfig.fonts_directory` and checks glyph
coverage; characters no font covers are written as `?`. It fits each translated placement to its box, reducing size and
padding where allowed. With `preserve_style=True`, it samples the page around
the original text to choose a fill color; otherwise it uses the configured
background color and opacity. Redactions erase the source lettering before the
new text is inserted.

If a translation cannot fit or its placement overlaps text that must remain,
the renderer keeps the affected source lettering and records a fallback in the
page plan. Other fallbacks can use compact sizing or enclosure placement. The
output retains the source page artwork and geometry while replacing only the
lettering regions selected by the layout plan.

Pages whose translation equals the source are normally kept as they are.
`Text2PdfConfig.redraw_unchanged=True` redraws their text instead;
`SdkConfig.skip_translation=True` turns it on, so every page shows its placement.

## Debug mode

Set `Text2PdfConfig(debug_mode=True)`, or `DEBUG_MODE = True` in the standalone
command, to check OCR and text placement. Each translated page is then shown
twice in the output PDF:

- **ocr step:** the source page with every OCR box outlined.
- **text step:** the rendered page with every box that received translated text
  outlined. Preserved pages and regions left untranslated have no outline here.

A closing page holds the color legend. Outlines are colored by the OCR text
region kind:

| Region kind | Outline |
| --- | --- |
| `dialogue` | Blue |
| `narration` | Green |
| `sound_effect` | Red |
| `sign` | Orange |
| `logo` | Purple |
| `watermark` | Teal |
| `other` | Brown |
| unclassified | Grey, for spans from providers that do not classify regions |

Debug pages are for review, not for sharing: turn the setting off for the final
translation.

## Output and caching

The step writes a rendered PDF and `artifacts/text2pdf/text2pdf.json` when
artifact writing is enabled. Page plans, including placement sources and
fallbacks, are stored in PostgreSQL. The final PDF bytes and their settings are
also cached in PostgreSQL; identical inputs and settings can reuse a cached
final PDF without rerunning OCR, translation, or rendering. See
[Artifacts](pathname:///artifacts) for the standalone output paths and
SDK artifact controls.
