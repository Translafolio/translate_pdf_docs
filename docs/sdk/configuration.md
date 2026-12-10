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
        source_language="jpn",
        target_language="eng",
    ),
)
```

`SdkConfig` fields include `ocr_provider`, `ocr`, `text2pdf`,
`translation_provider`, `translation`, `source_language`, `target_language`,
and `no_cache`. The `OCRConfig`, `TranslationProviderConfig`, and
`Text2PdfConfig` dataclasses expose per-step settings, model endpoints, token
limits, and API keys. `LlmModel` provides editor suggestions for commonly used
models. The model fields also accept custom LiteLLM model identifiers as
strings. Use the `api_key` field to pass a secret directly; the SDK reads no
environment variables and does not load `.env`.

See [Using the SDK](sdk.md) for database pooling, call behavior, and
PDF outputs.

## Standalone command settings

The `translate-pdf` command is a small host adapter and usage example. Edit the
constants and `_build_sdk_config()` in `src/translate_pdf/main.py` to change
the document name, input and output directories, provider models, languages,
cache behavior, and artifact writing.

The command loads the repository `.env` for database and LLM secrets. That
environment-file handling is confined to `main.py`; SDK consumers provide
credentials through their own application configuration.
