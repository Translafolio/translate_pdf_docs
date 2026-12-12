---
title: SDK errors
sidebar_position: 2
---

# SDK errors

TranslationSDK.translate() raises errors to its caller. The consuming
application decides how errors affect its request and job state.

| Exception | Meaning and handling |
| --- | --- |
| PdfValidationError | The input is empty, damaged, password-protected, has an invalid PDF signature, or exceeds 200 MiB or 1,500 pages. Supply a valid PDF. |
| LlmOcrResponseError | An OCR model response could not be recovered or used. Check the vision model and its provider settings. |
| TranslationRequestError | A translation request failed or returned an unrecoverable response. Inspect provider settings and request limits before retrying. |
| Text2PdfError | PDF layout, rendering, reporting, or the cache persistence callback failed. Inspect its phase and error_type fields. |
| psycopg2.OperationalError | PostgreSQL could not connect or complete an operation. Connection establishment retries are handled by the SDK's direct connection provider. |
| psycopg2.Error | Another database query, schema, or constraint error occurred. Inspect the SQLSTATE and deploy the required schema. |
| OSError | An input or artifact path could not be read or written. |
| TypeError or ValueError | An SDK setting or method argument is invalid, such as a language passed as a string instead of a `Language` member. |
| RuntimeError | A configured processing step or persisted result was unavailable or incomplete. |

Example:

~~~python
from translate_pdf.text2pdf.model.text2pdf_error import Text2PdfError
from translate_pdf.sdk.v1 import TranslationSDK

try:
    result = sdk.translate(uploaded_pdf_bytes, file_name="document.pdf")
except Text2PdfError as error:
    logger.error(
        "PDF rendering failed phase: %s error_type: %s",
        error.phase,
        error.error_type,
    )
    raise
~~~

Avoid logging raw provider exceptions or their causes; they can contain
document text or credentials. The SDK and host should use PostgreSQL as the
source of truth for reusable processing data.
