---
title: Caught Errors
---

# Caught Errors

Translate PDF has stable exception types for common processing failures, but
not every dependency failure is converted to one of them. Catch the known
types first, then handle unexpected exceptions at the application boundary.
The [CLI](cli/reference.md#exit-codes) maps these failures to exit codes.
See [SDK errors](pathname:///sdk/errors) for the exceptions raised by
`TranslationSDK.translate()`.

## Controlled errors

These errors identify a failure that Translate PDF understands and reports
with a stable type or structured fields:

| Exception | When it is raised |
| --- | --- |
| `PdfValidationError` | The input is empty, malformed, password-protected, damaged, over 200 MiB or 1,500 pages, or not a supported PDF. Some low-level parser errors during initial validation are normalized to this type. |
| `LlmOcrResponseError` | The OCR model response cannot be used and its RapidOCR fallback is unavailable, fails, or returns no text. Eligible response-validation failures are retried and then fall back before the error reaches the caller. |
| `TranslationRequestError` | A translation request remains unusable after retrying, splitting token-heavy batches, or recovering missing span IDs. It includes page, batch, model, provider, and request diagnostics. |
| `Text2PdfError` | Layout, rendering, report writing, or final-PDF cache publication fails. Inspect `phase`, `page`, `model`, `error_type`, `reason`, and `stack` (or the `details` property). |
| `End2EndSetupError` | The benchmark database schema is missing or incomplete. `python -m translate_pdf.end2end` exits with status 2. |
| `TypeError`, `ValueError`, `RuntimeError` | Invalid settings or method arguments, language strings in place of `Language` members, missing registered languages, incompatible connection state, or an incomplete processing result. The precise type and message depend on the failing operation. |

Some structured-response and layout errors are handled inside their pipeline
step rather than exposed directly:

- `TranslationResponseError` causes a translation batch to retry or split. An
  unrecoverable request is surfaced as `TranslationRequestError`.
- `PageLayoutValidationError` and `PageLayoutResponseLimitError` trigger the
  OCR-box layout fallback. If rendering still fails, the error is surfaced as
  `Text2PdfError`.
- `LetteringFitError` triggers smaller lettering or a source-lettering
  preservation fallback. It normally does not fail the whole translation.

## Non-controlled dependency errors

These exceptions originate in dependencies or the host application. Their exact
subclasses and messages can vary by provider, runtime, operating system, and
dependency version:

| Source | Examples and behavior |
| --- | --- |
| PostgreSQL / psycopg2 | `psycopg2.OperationalError` for unavailable connections and other `psycopg2.Error` subclasses for query, schema, or constraint failures. The SDK's direct connection provider retries `OperationalError` up to four attempts; pooled connections remain host-managed. |
| LiteLLM and model providers | Network, authentication, rate-limit, model, and provider response exceptions. Translation normalizes exhausted request failures to `TranslationRequestError`; OCR provider-call errors can retain their dependency type. Text2Pdf wraps its failures in `Text2PdfError` and records the original `error_type`. |
| PDF, OCR, and filesystem libraries | `OSError`, `ImportError`, PyMuPDF runtime/parser exceptions, and OCR runtime errors. Initial PDF validation normalizes common parser failures to `PdfValidationError`; failures during later processing may propagate or be wrapped by the step that encounters them. |
| Host-supplied resources | Exceptions from a custom connection provider, caller-owned pool, secret lookup, or surrounding application code. These are not assigned Translate PDF exception types. |

This list covers the dependency boundaries used by the current pipeline; it
cannot enumerate every provider-specific exception. Preserve the traceback for
diagnosis, but avoid logging raw exception messages or chained causes because
they may include document text, request payloads, or credentials. Prefer
`Text2PdfError`'s structured fields and the safe request diagnostics on
`TranslationRequestError`.

## Catch at the call boundary

```python
import psycopg2

from translate_pdf.ocr2pdf.model.llm_ocr_response_error import LlmOcrResponseError
from translate_pdf.shared.pdf.model.pdf_validation_error import PdfValidationError
from translate_pdf.sdk.v1 import TranslationSDK
from translate_pdf.text2pdf.model.text2pdf_error import Text2PdfError
from translate_pdf.translate.model.translation_request_error import (
    TranslationRequestError,
)

try:
    result = sdk.translate(uploaded_pdf_bytes, file_name="document.pdf")
except PdfValidationError as error:
    reject_input(error)
except LlmOcrResponseError as error:
    mark_processing_failed(error)
except TranslationRequestError as error:
    mark_processing_failed(error)
except Text2PdfError as error:
    mark_processing_failed(error.phase)
except psycopg2.Error as error:
    report_database_failure(type(error).__name__)
except Exception:
    logger.exception("Unexpected translation failure")
    raise
```

The standalone command catches top-level exceptions, logs a safe error type,
and returns exit status 1, including when it runs the benchmark.
`python -m translate_pdf.end2end` returns 2 for setup or unexpected runtime
failures and 1 for a completed suite that fails its quality gates.
