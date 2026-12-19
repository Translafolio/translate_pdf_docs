# Python SDK

The SDK provides a synchronous, in-process interface for API services and other
Python applications. The consuming application owns request isolation, tenant
authorization, job scheduling, original PDF retention, database deployment, and
schema upgrades. The SDK performs one translation call and returns the rendered
PDF bytes; it does not schedule background work.

## Configure the database

Prepare the database with the host deployment process by running the bootstrap
SQL in `database/` in filename order. The SDK does not create, migrate, or
initialize schema objects. The SDK expects `documents.file_path` and
`processing_runs.run_path` to be nullable. The bootstrap schema has that
contract; before using an existing database, the host deployment must migrate
those two columns to nullable.

Pass either explicit PostgreSQL connection settings or a caller-owned psycopg2
connection pool. With a pool, the SDK borrows one idle connection per database
transaction, with autocommit off and READ COMMITTED isolation, and returns it to
the pool. Supply a separate SDK and pool from each
host worker process.

```python
from translate_pdf.sdk.v1 import (
    DatabaseConfig,
    LlmConfig,
    LlmModel,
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
    ),
)

result = sdk.translate(uploaded_pdf_bytes, file_name="document.pdf")
return_pdf_bytes(result.content)
```

Page layout is planned by a vision model, chosen as `Text2PdfConfig.layout`, then
`Text2PdfConfig.llm`, then `OCRConfig.llm_ocr`, whose default is a local Ollama
model. Set `Text2PdfConfig.llm` as above unless you want that default, even when
RapidOCR reads the text.

Secrets are passed by the host as values; SDK use does not load `.env` or an
application config file. The standalone command loads `.env` in `main.py` and
defines its `SdkConfig` in Python.

## Call behavior

`translate()` accepts a `pathlib.Path` or PDF `bytes`. A byte input is written
to a temporary workspace for the duration of the synchronous call. The SDK
returns `TranslationResult` with the PDF `content`, `page_count`, database
`document_id` and `run_id` on a cache miss, and a `cache_hit` flag. Cache hits
return PDF bytes from PostgreSQL without reading an output artifact.

Applications that want run files can pass an `artifact_directory`. Set
`write_artifacts=True` to retain OCR and translation step artifacts there too.
Without that directory, the SDK uses a temporary workspace and removes it when
the call completes. The standalone adapter in `translate_pdf.main` shows how to
map Python settings into `SdkConfig` and call the SDK.

The SDK stores OCR output, translations, layout decisions, run settings, and
final PDF cache data in PostgreSQL. It does not keep input files, rendered PDFs,
or temporary run paths after the call completes. If the host uses separate
worker processes, it should pass the retained original PDF into each retry.

`SdkConfig` carries provider, language, OCR, translation, and rendering settings.
Provider secrets such as LLM API keys belong in the host's secret manager and
should be passed directly in the corresponding config object.

Use `LlmModel` values for editor autocomplete. The model fields also accept
custom LiteLLM identifiers as strings, so adding a provider model does not
require changing the SDK.
