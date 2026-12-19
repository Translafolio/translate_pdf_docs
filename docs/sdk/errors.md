---
title: SDK errors
sidebar_position: 2
---

# SDK errors

`TranslationSDK.translate()` raises errors to its caller. The consuming
application decides how errors affect its request and job state.

| Exception | Meaning and handling |
| --- | --- |
| PdfValidationError | The input is empty, damaged, password-protected, has an invalid PDF signature, or exceeds 200 MiB or 1,500 pages, or `SdkConfig.pages` names a page the PDF does not have. Supply a valid PDF. |
| LlmOcrResponseError | An OCR model response could not be recovered or used. Check the vision model and its provider settings. |
| TranslationRequestError | A translation request failed or returned an unrecoverable response. Inspect provider settings and request limits before retrying. |
| Text2PdfError | PDF layout, rendering, reporting, or the cache persistence callback failed. Inspect its `phase`, `error_type`, `page`, `model`, `reason` and `stack` fields, or its `details` dictionary. |
| psycopg2.OperationalError | PostgreSQL could not connect or complete an operation. Connection establishment retries are handled by the SDK's direct connection provider. |
| psycopg2.Error | Another database query, schema, or constraint error occurred. Inspect the SQLSTATE and deploy the required schema. |
| OSError | An input or artifact path could not be read or written. |
| TypeError or ValueError | An SDK setting or method argument is invalid, such as a language passed as a string instead of a `Language` member, `write_artifacts=True` without an `artifact_directory`, a `file_name` that does not end in `.pdf` or is passed with a `Path`, or a blank series title. |
| RuntimeError | A configured processing step or persisted result was unavailable or incomplete, or a pooled connection was not idle, was in autocommit mode or did not use READ COMMITTED. |

`PdfValidationError` and `LlmOcrResponseError` subclass `ValueError`, and
`TranslationRequestError` and `Text2PdfError` subclass `RuntimeError`, so catch
them before the built-in types. None is exported from `translate_pdf.sdk.v1`;
import them from these modules:

- `translate_pdf.shared.pdf.model.pdf_validation_error.PdfValidationError`
- `translate_pdf.ocr2pdf.model.llm_ocr_response_error.LlmOcrResponseError`
- `translate_pdf.translate.model.translation_request_error.TranslationRequestError`
- `translate_pdf.text2pdf.model.text2pdf_error.Text2PdfError`

For the full list, including errors handled inside a step, see
[Caught Errors](pathname:///caught-errors).

Example:

~~~python
from translate_pdf.text2pdf.model.text2pdf_error import Text2PdfError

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
