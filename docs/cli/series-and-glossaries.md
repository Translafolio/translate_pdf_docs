---
id: series-and-glossaries
title: Series and glossaries
sidebar_position: 3
---

# Series and glossaries

A glossary keeps the names of a series, such as characters and places,
consistent across documents. Series and glossaries are stored in PostgreSQL. How
the glossary is used by OCR and translation, and how a document's series is
found, is explained in [Series glossary](../glossary.md).

## Series

```bash
# Other titles help recognize the series when --series is omitted.
translate-pdf-cli series add "One Piece" --alias ワンピース --alias 원피스

translate-pdf-cli series list
```

`series add TITLE` registers a series, or adds aliases to one that is already
registered. `-a`/`--alias` is repeatable. `series list` prints each title with
its aliases, one series per line.

## Glossary terms

```bash
# Add a term, or change it by adding it again.
translate-pdf-cli glossary add "One Piece" エルバフ --from ja --to en=Elbaph --to es=Elbaf --kind place

translate-pdf-cli glossary list "One Piece" --from ja --to en
```

`glossary add SERIES TERM` needs `-f`/`--from` (the language of the term) and at
least one `-t`/`--to LANG=TEXT`, one per target language. Adding a term that
already exists changes its translations. `-k`/`--kind` is one of `character`,
`place`, `organization`, `technique`, `item` or `other` (the default).

`glossary list SERIES --from LANG --to LANG` prints the terms that have a
translation in the target language, as `term = translation (kind)`.

`SERIES` may be any title or alias of the series. `glossary add` registers an
unknown one; `glossary list` fails with exit code 3 (`Unknown series`) instead.

To apply a glossary, name the series with `translate --series TITLE`, or let the
CLI recognize it from the PDF. Editing a glossary changes the cache keys of its
documents, so the next run uses the new terms; add `--no-cache --force` to
translate a document again.
