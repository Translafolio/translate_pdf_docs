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
- An LLM provider for translation. The `llm_ocr` provider and the page layout
  step require a vision model that accepts page images and returns structured
  text or JSON; image generation is not required. See
  [Which model plans the layout](#which-model-plans-the-layout).
- A source PDF. Scanned pages are sent as images to vision-enabled OCR/layout
  models; the result is a translated PDF that retains the original page artwork.

The SDK is published on GitHub, not on PyPI. From the host application's project
directory, add the latest stable release:

```bash
uv add git+https://github.com/Translafolio/translate_pdf
```

uv records the dependency in `pyproject.toml` and the exact revision in
`uv.lock`, so the SDK changes only when you run
`uv lock --upgrade-package translate-pdf`. To stay on one release, add
`--tag <tag>` with a tag from the
[release page](https://github.com/Translafolio/translate_pdf/releases), which
also offers a wheel and a source archive for each version. See uv's
[Git dependency documentation](https://docs.astral.sh/uv/concepts/projects/dependencies/#git).

The wheel holds the Python package only. The database scripts described under
[Database providers and schema](#database-providers-and-schema) are in the
release's source archive and in the repository at the same tag. The benchmark
package (`translate_pdf.end2end`) and the `docker-compose.yml` file are part of
the repository, not of the wheel.

## Configure and call

```python
from pathlib import Path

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

The `text2pdf` setting in this example chooses the model that plans the page
layout. RapidOCR reads the text without a model, but placing the translation
still needs one; the next section explains why.

`LlmModel` offers typed model choices with editor autocomplete. Model settings
also accept arbitrary LiteLLM model ID strings for providers and models that
are not listed in the suggestions.

## Which model plans the layout

Rendering asks a vision model where each translation goes on the page. It picks
that model from the first of these that is set:

1. `Text2PdfConfig.layout`
2. `Text2PdfConfig.llm`
3. `OCRConfig.llm_ocr`
4. `SdkConfig.translation`

`TranslationSDK` always passes `OCRConfig.llm_ocr` as the third choice, and
`OCRConfig.llm_ocr` always has a value: its default is a local Ollama model,
`ollama_chat/gemma4:12b`. The translation model is therefore never reached, and
a configuration that sets only `ocr_provider=OcrProviderType.RAPIDOCR` and a
translation model still sends page images to `OCRConfig.llm_ocr`. Choosing
`rapidocr`, `pymupdf`, `pymupdf4llm` or `rapidtess` therefore does not remove
the need for a vision-capable model. Set `Text2PdfConfig.llm` (or `layout`) to
the model you want, and give `OCRConfig.llm_ocr` a model of its own only when you
use the `llm_ocr` provider. The `ollama_chat/gemma4:12b` default
also needs an Ollama server at `http://localhost:11434` unless you set an
`api_base`.

## Database providers and schema

The SDK accepts `DatabaseConfig` for direct connections, a caller-owned
psycopg2 pool, or a connection provider implementing the SDK protocol
(`ConnectionProvider` and `Psycopg2ConnectionPool` are importable from
`translate_pdf.sdk.v1`). For a pool, it borrows an idle connection for each
transaction and returns it after use. A borrowed connection must be open and
idle, with autocommit off and the default READ COMMITTED isolation; otherwise
the call raises `RuntimeError`. Create the pool within each worker process; the
SDK does not start worker processes or background jobs.

`DatabaseConfig` takes `host`, `port`, `database`, `user` and `password`, and
optionally `sslmode`, `sslrootcert`, `sslcert`, `sslkey`, `connect_timeout`
(default 10 seconds) and `application_name`. The password and `sslkey` are left
out of its `repr`. `DatabaseConfig.from_settings(mapping)` builds one from a
mapping of `DB_*` values and `POSTGRES_DB`, `APP_USER` and `APP_PASSWORD`, as
the standalone command does; `DatabaseConfig.from_env()` reads the same names
from the process environment.

Prepare the database through the host deployment process. The SDK does not
create or migrate schema. The scripts are in `database/` of the repository:
`00_init.sql` creates the application role, `01_schema.sql` the tables, and
`03_data.sql` seeds the `languages` table. `04_end2end.sql` adds the benchmark
tables and is not needed for translation. Docker Compose runs these four in
that order on first start, which needs `APP_USER`, `APP_PASSWORD` and
`POSTGRES_DB` in its environment; `setup_server.sql` holds the same
setup for a server you administer by hand. Do not run that file all at once:
replace its placeholder password, then run its three phases separately, as its
opening comment explains. The scripts must also leave
`documents.file_path` and `processing_runs.run_path` nullable, as the schema
does. The schema includes the `series`, `series_aliases`, `glossary_terms` and
`glossary_translations` tables used by [series glossaries](pathname:///glossary).
The bootstrap scripts do not upgrade a database, so add these tables from
`database/01_schema.sql` to a database created before glossary support.

## Artifacts and retries

By default, temporary workspace files are removed when the call completes. The
SDK also keeps no copy of the input PDF. It persists reusable OCR, translation, layout, run, and final PDF cache data
in PostgreSQL. Pass `artifact_directory=Path(...)` to retain the run report and the rendered
PDF there. Set `write_artifacts=True`, which requires an artifact directory, to
retain OCR and translation step artifacts too.
Keep the original PDF in the host application and provide it again when the
host schedules a retry.

The standalone command is also an SDK example: `translate_pdf.main` loads
`.env` for its local credentials, constructs `SdkConfig`, and calls
`TranslationSDK.translate()`. External SDK applications do not load `.env`.

`TranslationSDK.save_series()` and `TranslationSDK.save_glossary_term()`
manage the terms used for a series; see [Glossary](pathname:///glossary).

See errors and recovery for exceptions that can reach the caller.
