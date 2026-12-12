---
title: OCR in depth
---

# OCR in depth

OCR converts each PDF page into ordered text spans with page coordinates and
font metadata. The translation and lettering steps keep these span identities
and bounds, so OCR quality affects both translated content and placement.

## Providers

`OcrProviderType` exposes five providers:

| Provider | Extraction path | Trade-offs |
| --- | --- | --- |
| `llm_ocr` | Renders each page as an image and asks a vision model for structured text spans, bounding boxes, and font estimates. A retryable invalid response can fall back to RapidOCR for that page. | Recommended for this project: it returns the visual structure needed for lettering and can read image-based pages. It requires a vision-capable model and sends page images to the configured endpoint. |
| `pymupdf` | Reads native PDF text and invokes PyMuPDF's Tesseract OCR when page heuristics indicate that OCR is needed. It keeps OCR output only when it contains more text than the native extraction. | Useful when native PDF text is reliable or local Tesseract is preferred. It does not provide the same image-model interpretation of page layout. |
| `pymupdf4llm` | Uses PyMuPDF4LLM's layout JSON extraction and Tesseract on pages selected by the OCR heuristics. It retains native text if layout/OCR processing fails. | Local, layout-aware extraction; requires Tesseract language data for pages where OCR runs. |
| `rapidtess` | Uses the PyMuPDF4LLM layout path with its RapidTess OCR adapter. | Local OCR with layout extraction; availability depends on the installed OCR runtime and language support. |
| `rapidocr` | Uses the PyMuPDF4LLM layout path with its RapidOCR adapter. It is also the fallback used by `llm_ocr` for eligible response errors. | Local alternative for OCR without a vision-model request. |

The recommended provider is `llm_ocr`, particularly for scanned, illustrated,
or manga pages. Its response schema records each text region separately with
page-relative geometry; those bounds and groupings feed visual placement. Use a
local provider when network, privacy, or per-page model cost takes priority and
the source documents suit its text/layout extraction path.

## Configure the provider

```python
from translate_pdf.sdk.v1 import (
    LlmOcrConfig,
    OCRConfig,
    Language,
    OcrProviderType,
    SdkConfig,
)

config = SdkConfig(
    ocr_provider=OcrProviderType.LLM_OCR,
    ocr=OCRConfig(
        ocr_language=Language.JAPANESE,
        llm_ocr=LlmOcrConfig(
            model="openai/gpt-4o-mini",
            api_key=secret_manager.get("OPENAI_API_KEY"),
        ),
    ),
)
```

`LlmOcrConfig` accepts LiteLLM model IDs, `api_key`, `api_base`,
`context_window_tokens`, and `max_output_tokens`. Use a vision-capable model.
`OCRConfig.ocr_language` is a `Language` member; its `ocr_code` is passed to the
OCR request. See [supported languages](pathname:///sdk/configuration#languages)
for which providers read which scripts. `ocr_dpi` controls page
rasterization. `max_workers` applies to providers that expose parallel page
workers; `llm_ocr` processes pages serially.

The response schema requires span text, a font estimate, and a bounding box in
coordinates normalized to 0–1000. The parser validates the spans and maps their
coordinates back to PDF page bounds. If a response is incomplete or invalid,
the provider retries once with a correction; an eligible remaining validation
failure uses RapidOCR for that page.

## Lines and paragraphs

PDFs often report one printed line as many fragments, for example one per word
in justified text. The PyMuPDF-based providers join the fragments of a line.
Fragments separated by a wide gap, such as table cells, stay apart.

`pymupdf4llm`, `rapidtess` and `rapidocr` also join lines into paragraphs, so a
sentence is translated as a whole. This applies only to born-digital pages: ones
that needed no OCR and contain no images. Pages with East Asian full-width text
keep their lines, because they may be set in vertical columns.

## Native-text detection and caching

The PyMuPDF-based providers use page-level heuristics to choose between native
text and OCR. By default, 100 or more page drawings force OCR. Otherwise,
native text of at least three non-whitespace characters is retained, except
when a large embedded image covers at least half the page. A page with an
image and no native text also triggers OCR. These thresholds are configurable
on `OCRConfig`.

Completed page extractions are stored in PostgreSQL and reused by document
hash, provider, and extraction settings. `no_cache=True` bypasses those reads.
The run report records which provider ran and whether OCR was attempted; the
OCR metadata also carries text spans and geometry for later steps.
