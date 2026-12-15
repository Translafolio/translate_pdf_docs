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
    LlmModel,
    OCRConfig,
    OcrProviderType,
    SdkConfig,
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
        source_language=Language.JAPANESE,
        target_language=Language.ENGLISH,
    ),
)
```

`SdkConfig` fields include `ocr_provider`, `ocr`, `text2pdf`,
`translation_provider`, `translation`, `source_language`, `target_language`,
`no_cache`, `skip_translation`, `series` and `pages`. The `OCRConfig`, `TranslationProviderConfig`, and
`Text2PdfConfig` dataclasses expose per-step settings, model endpoints, token
limits, and API keys. `LlmModel` provides editor suggestions for commonly used
models. The model fields also accept custom LiteLLM model identifiers as
strings. Use the `api_key` field to pass a secret directly; the SDK reads no
environment variables and does not load `.env`.

See [Using the SDK](sdk.md) for database pooling, call behavior, and
PDF outputs.

## Pages, series and test runs

These `SdkConfig` fields narrow a run or help you check it:

| Field | Default | Purpose |
| --- | --- | --- |
| `pages` | `None` | 1-based page numbers to translate, such as `(6, 14, 16)`. The result holds only those pages, in page order, and repeated numbers count once. `None` translates every page. |
| `series` | `None` | Series title, such as `"One Piece"`. It selects the series [glossary](pathname:///glossary), and an unknown title is registered. `None` guesses the series from the PDF. |
| `skip_translation` | `False` | Puts the OCR text back on the page untranslated, without calling the translation model. Use it to check OCR and text placement. |

An empty `pages` tuple, a page number outside 1–1,500, or a blank `series`, or
one longer than 255 characters, raises `ValueError`. A page number that the PDF
does not have raises `PdfValidationError` when the run starts.

The same page selection always produces the same PDF, so a later run with the
same `pages` reuses the cached OCR, translation and final PDF. `pages` and
`skip_translation` are added to the final PDF cache key only when they are set,
so whole-document translations keep their existing cache entries.

Combine `skip_translation` with
[debug mode](pathname:///text2pdf-in-depth#debug-mode) to check a few pages
without a translation model:

```python
from translate_pdf.sdk.v1 import SdkConfig, Text2PdfConfig

config = SdkConfig(
    pages=(6, 14, 16),
    skip_translation=True,
    text2pdf=Text2PdfConfig(debug_mode=True, llm=lettering_llm),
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

The `translate-pdf` command is a small host adapter and usage example. Edit the
values at the top of `src/translate_pdf/main.py`:

| Name | Purpose |
| --- | --- |
| `DOCUMENTS` | Input filenames without `.pdf`, translated one after another. A failed document does not stop the others, and the command exits with `1` if any failed. |
| `SERIES` | Series title for every document, which selects its [glossary](pathname:///glossary); `None` guesses it per document. Sets `SdkConfig.series`. |
| `PAGES` | 1-based pages to translate in each document, such as `(6, 14, 16)`; `None` translates every page. Sets `SdkConfig.pages`. |
| `INPUT_DIRECTORY`, `OUTPUT_DIRECTORY` | Default to `data/assets/input` and `data/assets/output`. |
| `SOURCE_LANGUAGE`, `TARGET_LANGUAGE` | `Language` members. OCR reads the source language. |
| `NO_CACHE` | `True` recomputes every step. |
| `WRITE_ARTIFACTS` | Writes the intermediate step files. |
| `DEBUG_MODE` | `True` adds an outlined OCR step and text step copy of each page, plus a color legend. Sets `Text2PdfConfig.debug_mode`. |
| `SKIP_TRANSLATION` | `True` places the OCR text back untranslated, to check placement. Sets `SdkConfig.skip_translation`. |
| `OCR_PROVIDER`, `OCR_MODEL` | Extraction provider, and the vision model for `llm_ocr`. |
| `OCR_DPI`, `OCR_MAX_WORKERS` | Page rasterization and parallel workers. |
| `TRANSLATION_PROVIDER`, `TRANSLATION_MODEL` | Translation backend and model. |
| `LETTERING_MODEL` | Model that plans where translated text goes. |
| `FONTS_DIRECTORY`, `PRESERVE_STYLE` | Fonts and source style matching. |
| `RUN_END2END`, `END2END_*` | [Benchmark](pathname:///end-to-end) mode and settings. |

The command loads the repository `.env` for database and LLM secrets. That
environment-file handling is confined to `main.py`; SDK consumers provide
credentials through their own application configuration.
