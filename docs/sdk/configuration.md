---
title: Configuration
sidebar_position: 2
---

# Configuration

Translate PDF uses typed Python configuration objects. Each host application
creates these objects from its own settings source, such as a secret manager,
environment variables, or application database.

## Configure the SDK

Create an `SdkConfig` and pass it to `TranslationSDK`. Model and database
credentials should come from the consuming application's secret manager.

```python
from translate_pdf.sdk.v1 import (
    DatabaseConfig,
    Language,
    LlmConfig,
    LlmModel,
    OCRConfig,
    OcrProviderType,
    SdkConfig,
    Text2PdfConfig,
    TranslationProviderConfig,
    TranslationSDK,
)

sdk = TranslationSDK(
    database=DatabaseConfig(
        host="db.internal",
        port=5432,
        database="translate_pdf",
        user="translate_pdf_app",
        password=database_password,
    ),
    config=SdkConfig(
        ocr_provider=OcrProviderType.RAPIDOCR,
        ocr=OCRConfig(),
        translation=TranslationProviderConfig(
            model=LlmModel.OPENAI_GPT_4O_MINI,
            api_key=translation_api_key,
        ),
        text2pdf=Text2PdfConfig(
            llm=LlmConfig(
                model=LlmModel.OPENAI_GPT_4O_MINI,
                api_key=translation_api_key,
            ),
        ),
        source_language=Language.JAPANESE,
        target_language=Language.ENGLISH,
    ),
)
```

`SdkConfig` fields include `ocr_provider`, `ocr`, `text2pdf`,
`translation_provider`, `translation`, `source_language`, `target_language`,
`no_cache`, `skip_translation`, `series` and `pages`. The `OCRConfig`,
`TranslationProviderConfig`, and `Text2PdfConfig` dataclasses expose per-step
settings, model endpoints, token limits, and API keys. `LlmModel` provides editor
suggestions for commonly used models. The model fields also accept custom
LiteLLM model identifiers as strings. Use the `api_key` field to pass a secret
directly; the SDK reads no environment variables for model keys and does not load
`.env`. An omitted key is passed to LiteLLM as `None`, which then applies its own
provider defaults. A `${VARIABLE}` placeholder is not expanded.

Every config object is a frozen dataclass that validates its values when
created: a value of the wrong type raises `TypeError`, and an out-of-range value
raises `ValueError`.

See [Using the SDK](sdk.md) for database pooling, call behavior, and
PDF outputs.

## Model and rendering settings

`LlmConfig` holds one model's settings. `OCRConfig.llm_ocr` is an `LlmOcrConfig`
and `SdkConfig.translation` is a `TranslationProviderConfig`; both are
`LlmConfig` subclasses with their own default model.

| Field | Default | Purpose |
| --- | --- | --- |
| `model` | Required, except on the two subclasses | A `LlmModel` member or a LiteLLM model ID such as `openai/gpt-4o-mini`. `LlmOcrConfig` defaults to `ollama_chat/gemma4:12b` and `TranslationProviderConfig` to `ollama_chat/translategemma:12b`. |
| `api_base` | `None` | Provider endpoint. `ollama/` and `ollama_chat/` models default to `http://localhost:11434`, and `deepseek/` models to `https://api.deepseek.com`. It must use HTTPS for public hosts; plain HTTP is accepted for loopback, private-network and `.local`, `.lan` or `.internal` hosts. It cannot contain credentials. |
| `context_window_tokens`, `max_output_tokens` | `None` | Positive token limits. When both are set, the window must exceed the output limit. They drive [batching](pathname:///translation-in-depth#token-budgets-and-recovery). |
| `api_key` | `None` | Provider credential, left out of `repr` and of stored run settings. A blank string raises `ValueError`. |

`OCRConfig` sets how pages are read:

| Field | Default | Purpose |
| --- | --- | --- |
| `ocr_language` | `Language.JAPANESE` | Language of the source text; see [Languages](#languages). |
| `ocr_dpi` | `OCRDpi.MEDIUM` | Rasterization resolution: `LOW` 150, `MEDIUM_LOW` 200, `MEDIUM` 300, `MEDIUM_HIGH` 450, `HIGH` 600. |
| `max_workers` | `2` | Parallel workers for the PyMuPDF-based providers; at least 1. `llm_ocr` reads pages one at a time. |
| `llm_ocr` | `LlmOcrConfig()` | Vision model for the `llm_ocr` provider, and the third choice for [page layout](sdk.md#which-model-plans-the-layout). |
| `minimum_extracted_text_length`, `minimum_drawing_count_for_ocr`, `minimum_image_coverage_for_ocr` | `3`, `100`, `0.5` | Thresholds that decide when [native text gives way to OCR](pathname:///ocr-in-depth#native-text-detection-and-caching). |

`OcrProviderType` offers `LLM_OCR`, `PYMUPDF`, `PYMUPDF4LLM`, `RAPIDOCR` and
`RAPIDTESS`, and `TranslationProviderType` offers `LITELLM`. See
[OCR in depth](pathname:///ocr-in-depth#providers).

`Text2PdfConfig` sets how the result is drawn:

| Field | Default | Purpose |
| --- | --- | --- |
| `llm` | `None` | Vision model for visual lettering; see [which model plans the layout](sdk.md#which-model-plans-the-layout). |
| `layout` | `None` | Model for page layout analysis. It takes precedence over `llm`. |
| `font_selection`, `font_selection_model`, `font_selection_api_base` | `None` | Model used to pick fonts. |
| `fonts_directory` | `Path("fonts")` | Directory of font files available to the renderer. |
| `font_family`, `font_size` | `None` | Fix the font family and the size in points instead of choosing them. |
| `preserve_style` | `True` | Match the source lettering style and sample the page for the fill color. |
| `background_color`, `background_opacity` | `"#000000"`, `0.95` | Fill behind replacement text when the style is not preserved. The color is `#RRGGBB`, and the opacity is 0 to 1. |
| `text_color` | `"#f2f2f2"` | Color of the replacement text. |
| `box_padding_rem` | `0.3` | Padding around replacement text, in rem (12 points); not negative. |
| `translate_artwork_lettering` | `False` | Replace lettering drawn as artwork, such as sound effects and stylized title logos. Watermarks always keep their source lettering. |
| `debug_mode` | `False` | Add the outlined "ocr step" and "text step" pages; see [debug mode](pathname:///text2pdf-in-depth#debug-mode). |
| `redraw_unchanged` | `False` | Redraw text whose translation equals its source. |

## Pages, series and test runs

These `SdkConfig` fields narrow a run or help you check it:

| Field | Default | Purpose |
| --- | --- | --- |
| `pages` | `None` | 1-based page numbers to translate, such as `(6, 14, 16)`. The result holds only those pages, in page order, and repeated numbers count once. `None` translates every page. |
| `series` | `None` | Series title, such as `"One Piece"`. It selects the series [glossary](pathname:///glossary), and an unknown title is registered. `None` guesses the series from the PDF. |
| `skip_translation` | `False` | Puts the OCR text back on the page untranslated, without calling the translation model. Use it to check OCR and text placement. |

A `pages` value that is not a tuple of integers raises `TypeError`. An empty
`pages` tuple, a page number outside 1–1,500, or a blank `series`, or one longer
than 255 characters, raises `ValueError`. A page number that the PDF
does not have raises `PdfValidationError` when the run starts.

The same page selection always produces the same PDF, so a later run with the
same `pages` reuses the cached OCR, translation and final PDF. `pages` and
`skip_translation` are added to the final PDF cache key only when they are set,
so whole-document translations keep their existing cache entries.

Combine `skip_translation` with
[debug mode](pathname:///text2pdf-in-depth#debug-mode) to check a few pages
without a translation model:

```python
from translate_pdf.sdk.v1 import LlmConfig, LlmModel, SdkConfig, Text2PdfConfig

config = SdkConfig(
    pages=(6, 14, 16),
    skip_translation=True,
    text2pdf=Text2PdfConfig(
        debug_mode=True,
        llm=LlmConfig(model=LlmModel.OPENAI_GPT_4O_MINI, api_key=lettering_api_key),
    ),
)
```

`Text2PdfConfig.debug_mode` adds an outlined "ocr step" and "text step" copy of
each page; see [Text2Pdf in depth](pathname:///text2pdf-in-depth#debug-mode).
`Text2PdfConfig.redraw_unchanged` redraws text whose translation equals its
source instead of keeping the original page; `skip_translation=True` turns it on.

## Languages

Set `OCRConfig.ocr_language`, `SdkConfig.source_language`,
`SdkConfig.target_language` and `End2EndConfig.final_language` with `Language`
members, such as `Language.SPANISH`. Plain strings are rejected with
`TypeError`. Each step takes the code it needs from the member: translation uses
its value and OCR uses `ocr_code`.

```python
from translate_pdf.sdk.v1 import Language

Language.FRENCH.value     # "fr-FR", used for translation
Language.FRENCH.ocr_code  # "fra", used for OCR
```

Being in this list does not mean every step handles the language equally well:

- **OCR:** `llm_ocr` reads the widest range. RapidOCR reads Arabic, Hebrew,
  Thai and Indic scripts poorly or not at all. The Tesseract-based providers
  need the data file for that `ocr_code`.
- **PDF output:** the bundled fonts cover Latin, Greek, Cyrillic and Japanese.
  Characters no available font covers are written as `?`, so add fonts to
  `Text2PdfConfig.fonts_directory` for Korean, Arabic, Hebrew, Thai or Indic
  output. Check Chinese output, and the layout of right-to-left text.
- **Database:** each target language must be in the `languages` table, which
  `database/03_data.sql` seeds.

| Member | Translation tag | OCR code |
| --- | --- | --- |
| `ARABIC` | `ar-SA` | `ara` |
| `ARABIC_EGYPT` | `ar-EG` | `ara` |
| `BENGALI` | `bn-IN` | `ben` |
| `BULGARIAN` | `bg-BG` | `bul` |
| `CATALAN` | `ca-ES` | `cat` |
| `CHINESE_SIMPLIFIED` | `zh-CN` | `chi_sim` |
| `CHINESE_TRADITIONAL` | `zh-TW` | `chi_tra` |
| `CROATIAN` | `hr-HR` | `hrv` |
| `CZECH` | `cs-CZ` | `ces` |
| `DANISH` | `da-DK` | `dan` |
| `DUTCH` | `nl-NL` | `nld` |
| `ENGLISH` | `eng` | `eng` |
| `ESTONIAN` | `et-EE` | `est` |
| `FILIPINO` | `fil-PH` | `fil` |
| `FINNISH` | `fi-FI` | `fin` |
| `FRENCH` | `fr-FR` | `fra` |
| `FRENCH_CANADA` | `fr-CA` | `fra` |
| `GERMAN` | `de-DE` | `deu` |
| `GREEK` | `el-GR` | `ell` |
| `GUJARATI` | `gu-IN` | `guj` |
| `HEBREW` | `he-IL` | `heb` |
| `HINDI` | `hi-IN` | `hin` |
| `HUNGARIAN` | `hu-HU` | `hun` |
| `ICELANDIC` | `is-IS` | `isl` |
| `INDONESIAN` | `id-ID` | `ind` |
| `ITALIAN` | `it-IT` | `ita` |
| `JAPANESE` | `jpn` | `jpn` |
| `KANNADA` | `kn-IN` | `kan` |
| `KOREAN` | `ko-KR` | `kor` |
| `LATVIAN` | `lv-LV` | `lav` |
| `LITHUANIAN` | `lt-LT` | `lit` |
| `MALAYALAM` | `ml-IN` | `mal` |
| `MARATHI` | `mr-IN` | `mar` |
| `NORWEGIAN` | `no-NO` | `nor` |
| `PERSIAN` | `fa-IR` | `fas` |
| `POLISH` | `pl-PL` | `pol` |
| `PORTUGUESE` | `pt-PT` | `por` |
| `PORTUGUESE_BRAZIL` | `pt-BR` | `por` |
| `PUNJABI` | `pa-IN` | `pan` |
| `ROMANIAN` | `ro-RO` | `ron` |
| `RUSSIAN` | `ru-RU` | `rus` |
| `SERBIAN` | `sr-RS` | `srp` |
| `SLOVAK` | `sk-SK` | `slk` |
| `SLOVENIAN` | `sl-SI` | `slv` |
| `SPANISH` | `spa` | `spa` |
| `SPANISH_MEXICO` | `es-MX` | `spa` |
| `SWAHILI` | `sw-KE` | `swa` |
| `SWAHILI_TANZANIA` | `sw-TZ` | `swa` |
| `SWEDISH` | `sv-SE` | `swe` |
| `TAMIL` | `ta-IN` | `tam` |
| `TELUGU` | `te-IN` | `tel` |
| `THAI` | `th-TH` | `tha` |
| `TURKISH` | `tr-TR` | `tur` |
| `UKRAINIAN` | `uk-UA` | `ukr` |
| `URDU` | `ur-PK` | `urd` |
| `VIETNAMESE` | `vi-VN` | `vie` |
| `ZULU` | `zu-ZA` | `zul` |

## Standalone command settings

The `translate-pdf` command is a small host adapter and usage example for a
repository checkout. Edit the values at the top of `src/translate_pdf/main.py`:

| Name | Purpose |
| --- | --- |
| `DOCUMENTS` | Input filenames without `.pdf`, translated one after another; the placeholder `DOCUMENT_NAME` ships in the list. A failed document does not stop the others, and the command exits with `1` if any failed. |
| `SERIES` | Series title for every document, which selects its [glossary](pathname:///glossary); `None` guesses it per document. Sets `SdkConfig.series`. |
| `PAGES` | 1-based pages to translate in each document, such as `(6, 14, 16)`; `None` translates every page. Sets `SdkConfig.pages`. |
| `INPUT_DIRECTORY`, `OUTPUT_DIRECTORY` | Default to `data/assets/input` and `data/assets/output`. |
| `SOURCE_LANGUAGE`, `TARGET_LANGUAGE` | `Language` members. OCR reads the source language. |
| `NO_CACHE` | `True` recomputes every step. |
| `WRITE_ARTIFACTS` | Writes the intermediate step files; `True` by default. |
| `DEBUG_MODE` | `True` adds an outlined OCR step and text step copy of each page, plus a color legend. Sets `Text2PdfConfig.debug_mode`. |
| `SKIP_TRANSLATION` | `True` places the OCR text back untranslated, to check placement. Sets `SdkConfig.skip_translation`. |
| `OCR_PROVIDER`, `OCR_MODEL` | Extraction provider, and the vision model for `llm_ocr`. They ship as `OcrProviderType.LLM_OCR` and `LlmModel.OPENAI_GPT_6_LUNA`. |
| `OCR_DPI`, `OCR_MAX_WORKERS` | Page rasterization (`OCRDpi.MEDIUM`) and parallel workers (`8`). |
| `TRANSLATION_PROVIDER`, `TRANSLATION_MODEL` | Translation backend and model. |
| `LETTERING_MODEL` | Model that plans where translated text goes. Sets `Text2PdfConfig.llm`. |
| `FONTS_DIRECTORY`, `PRESERVE_STYLE` | Fonts and source style matching. |
| `RUN_END2END`, `END2END_*` | [Benchmark](pathname:///end-to-end) mode, `False` by default, and its settings. |

The command loads the `.env` file at the repository root for the database
settings (`POSTGRES_DB`, `APP_USER`, `APP_PASSWORD` and the optional `DB_*`
values) and the single `API_KEY_LLM`, which it passes to all three models. That
environment-file handling is confined to `main.py`; SDK consumers provide
credentials through their own application configuration.
