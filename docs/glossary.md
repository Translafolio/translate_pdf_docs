---
title: Glossary
---

# Series glossary

A glossary keeps the names of a series, such as characters, places and
techniques, consistent across chapters. Each term is stored once in the source
language, with the translation to use in each target language. Glossaries are
stored in PostgreSQL per series.

From the command line, use `translate-pdf-cli series add` and
`glossary add`; see [CLI series and glossaries](cli/series-and-glossaries.md).

## Register a series and its terms

```python
from translate_pdf.sdk.v1 import GlossaryTermKind, Language

sdk.save_series("One Piece", aliases=("ワンピース", "원피스", "航海王"))

sdk.save_glossary_term(
    series="One Piece",
    source_language=Language.JAPANESE,
    source_term="エルバフ",
    translations={Language.SPANISH: "Elbaf", Language.ENGLISH: "Elbaph"},
    kind=GlossaryTermKind.PLACE,
)
```

- `save_series(title, aliases=())` registers a series, or adds alternative
  titles to one that is already registered. Aliases help recognize the series
  from PDF titles and file names.
- `save_glossary_term(series, source_language, source_term, translations,
  kind=GlossaryTermKind.OTHER)` stores a term as printed and its translation
  per target language. `series` may be a title or an alias; an unknown series
  is registered.
- `GlossaryTermKind` is one of `CHARACTER`, `PLACE`, `ORGANIZATION`,
  `TECHNIQUE`, `ITEM` or `OTHER`.

Both methods raise `ValueError` for a blank value or one longer than 255
characters. `save_glossary_term` also raises it when a target language is not
in the `languages` table.

## How a document's series is found

Set `SdkConfig.series` (or `SERIES` in the standalone command) to name the
series. Otherwise the series is identified from, in order of trust:

1. The `series` setting. An unknown title is registered.
2. An earlier assignment for the same file.
3. The PDF's title metadata.
4. The file name, without bracketed tags, chapter and volume numbers, and
   language or release tags.
5. Title logos read by OCR on the pages, when nothing else matched.

Metadata, file names and logos are hints: they must closely match a registered
title or alias. A weak or ambiguous match uses no glossary, and the run log
says that the series was not identified.

## Where the glossary is used

- **OCR:** `llm_ocr` receives the series' source-language terms as spelling
  hints, and OCR output has near-misses of the terms corrected. See
  [OCR in depth](pathname:///ocr-in-depth#glossary-terms).
- **Translation:** each page's request includes the terms that appear on that
  page, with the translation to keep identical across spans. See
  [Translation in depth](pathname:///translation-in-depth).

Editing a series' glossary changes the OCR, translation and final PDF cache
keys of its documents, so the next run uses the new terms. Documents without a
glossary keep their existing cache entries.
