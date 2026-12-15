---
title: Translation in depth
---

# Translation in depth

The translation step consumes OCR span metadata from PostgreSQL. It does not
translate a flattened document: each page is processed separately, and every
non-empty span keeps an integer ID that ties the source text to its translation
and later PDF placement.

## Request shape

The LiteLLM provider sends a page-scoped request containing the source and
target language tags (the values of the `Language` members, such as `fr-FR`) and a JSON object mapping span IDs to source text. The
prompt asks the model to preserve meaning, names, numbers, URLs, identifiers,
symbols, formatting, and tone. A structured response must map every requested
ID to one translated string; extra, missing, or malformed IDs fail validation.

The translation result retains each source span's text, bounding box, font
family, and font size alongside its translation. Text that is empty is not sent
to the model. If the source and target language tags are equal, the step copies
the source spans without making a model request.

When the document belongs to a series with a [glossary](pathname:///glossary),
the request also carries the glossary terms found on that page, up to 40, with
the translation to use for each one.

## Skip translation

`SdkConfig.skip_translation=True` (`SKIP_TRANSLATION = True` in the standalone
command) skips the model call and uses each span's source text as its
translation. Rendering then redraws every page, so you can check OCR and text
placement without a translation model. The end-to-end benchmark scores
translations, so it never skips them.

## Token budgets and recovery

When `context_window_tokens` or `max_output_tokens` is configured, the page's
spans are packed into the largest batches that fit the estimated input and
output budgets, with safety headroom. Token estimates include the request,
prompt, response schema, a model-aware tokenizer, and an estimation margin.

Retryable context-window, output-length, or malformed-response failures split a
batch recursively and retry the smaller pieces. Incomplete responses retain
valid translations and retry only missing IDs with source context. If a model
returns source text unchanged for a multi-span request, those spans are
isolated and retried; a single-span echo is retained with a warning for manual
review.

## Persistence and reuse

Translations are cached per page in PostgreSQL. The cache key includes the
page, normalized language pair, source-text hash, model/provider settings, and
prompt version. Pages that use glossary terms get a prompt version that covers
those terms, so editing the glossary retranslates them; pages without terms keep
their cache entries. A completed cache entry avoids a model call; `no_cache=True`
forces fresh translations. Each run report records cached and newly translated
page counts, token usage, duration, and status. When enabled,
`artifacts/translation/translation.json` exports the result and per-span data.

The renderer receives the span translations and original geometry as a
`TranslatedPageMetadata` value. See [Text2Pdf in depth](pathname:///text2pdf-in-depth)
for how those values become a translated PDF.
