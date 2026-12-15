---
title: Using the SDK
sidebar_position: 1
---

# Using the SDK

The v1 Python SDK runs one translation synchronously and returns the rendered
PDF bytes. The consuming application owns request and tenant isolation, job
scheduling, retries, original PDF retention, and schema deployment. Provide
typed settings and credentials from the host application.

## Installing

Requirements:

- Python 3.14 and [uv](https://docs.astral.sh/uv/).
- A PostgreSQL database with the Translate PDF schema deployed. The SDK does
  not create or migrate schema.
- An LLM provider for translation. The `llm_ocr` provider and visual layout
  require a vision model that accepts page images and returns structured text
  or JSON; image generation is not required.
- A source PDF. Scanned pages are sent as images to vision-enabled OCR/layout
  models; the result is a translated PDF that retains the original page artwork.

From the host application's project directory, add the SDK at the
[v0.3.1 release](https://github.com/Translafolio/translate_pdf/releases/tag/v0.3.1):

```bash
uv add git+https://github.com/Translafolio/translate_pdf --tag v0.3.1
```

:::note

These pages describe version 0.3.2, which is not released yet. The latest tag,
v0.3.1, takes language strings such as `"eng"` instead of `Language` members.

:::

uv records the dependency and Git tag in `pyproject.toml` and the resolved
revision in `uv.lock`. See uv's [Git dependency documentation](https://docs.astral.sh/uv/concepts/projects/dependencies/#git).

## Configure and call

```python
from pathlib import Path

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
        sslmode="verify-full",
        sslrootcert="/etc/ssl/certs/postgres-ca.pem",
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

result = sdk.translate(Path("upload.pdf"))
return_pdf_bytes(result.content)
```

SdkConfig composes OCR, translation, and rendering dataclasses. Database and
provider credentials are passed explicitly. translate() accepts bytes or
a pathlib.Path and returns TranslationResult with the PDF bytes, page
count, database IDs on a cache miss, and a cache_hit flag.

Pass PDF bytes with an optional `file_name`, such as
`sdk.translate(uploaded_pdf_bytes, file_name="document.pdf")`. Byte input is
written to a temporary workspace for the duration of the call. Cache hits return
the PDF bytes stored in PostgreSQL without reading an output artifact.

`source_language` defaults to `ocr.ocr_language`, which defaults to
`Language.JAPANESE`; `target_language` defaults to `Language.ENGLISH`. The
default OCR provider is RapidOCR. See
[supported languages](pathname:///sdk/configuration#languages).

`LlmModel` offers typed model choices with editor autocomplete. Model settings
also accept arbitrary LiteLLM model ID strings for providers and models that
are not listed in the suggestions.

## Database providers and schema

The SDK accepts DatabaseConfig for direct connections, a caller-owned
psycopg2 pool, or a connection provider implementing the SDK protocol. For a
pool, it borrows an idle connection for each transaction and returns it after
use. Create the pool within each worker process; the SDK does not start worker
processes or background jobs.

Prepare the database through the host deployment process. The SDK does not
create or migrate schema. Run the bootstrap SQL in database/ in filename order; existing databases
must have nullable documents.file_path and processing_runs.run_path columns.
The schema includes the `series`, `series_aliases`, `glossary_terms` and
`glossary_translations` tables used by [series glossaries](pathname:///glossary).
The bootstrap scripts do not upgrade a database, so add these tables from
`database/01_schema.sql` to a database created before glossary support.

## Artifacts and retries

By default, temporary workspace files are removed when the call completes. The
SDK persists reusable OCR, translation, layout, run, and final PDF cache data
in PostgreSQL. Pass artifact_directory=Path(...) to retain run files. Set
write_artifacts=True to retain OCR and translation step artifacts there.
Keep the original PDF in the host application and provide it again when the
host schedules a retry.

The standalone command is also an SDK example: translate_pdf.main loads
.env for its local credentials, constructs SdkConfig, and calls
TranslationSDK.translate(). External SDK applications do not load .env.

`TranslationSDK.save_series()` and `TranslationSDK.save_glossary_term()`
manage the terms used for a series; see [Glossary](pathname:///glossary).

See errors and recovery for exceptions that can reach the caller.
