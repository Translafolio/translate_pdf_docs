---
id: overview
title: CLI overview
sidebar_position: 1
---

# CLI overview

`translate-pdf-cli` translates PDFs from the command line. It is built on the
[Translate PDF SDK](../sdk/sdk.md): it reads the text of each page (with OCR
when the page is an image), translates it with a language model, and draws the
translation over the original page.

```text
translate-pdf-cli translate FILE... --from LANG --to LANG [options]
translate-pdf-cli series add|list
translate-pdf-cli glossary add|list
translate-pdf-cli languages
```

Every command accepts `--help`, `--json` and `-v`/`--verbose`. `--version`
prints the CLI and SDK versions.

:::warning Two models are required

Every translation needs a **text model** and a **vision model**, even with the
default `rapidocr` engine. The text model translates; the vision model looks at
each page to place the translated text. The defaults run both on a local
[Ollama](https://ollama.com/) server. See
[CLI configuration](configuration.md#models).

:::

## Requirements

- Python 3.14 and [uv](https://docs.astral.sh/uv/).
- A PostgreSQL database with the Translate PDF schema. The CLI never creates
  or migrates it; use the SQL files in the
  [`database` directory](https://github.com/Translafolio/translate_pdf/tree/main/database)
  of the SDK repository, or see [Installation](../getting-started/installation.md).
- Language models: by default, a local Ollama server.
- On Linux and macOS, the `libpq` headers to build `psycopg2` (`libpq-dev` on
  Debian/Ubuntu, `libpq-devel` on Fedora, `brew install libpq` on macOS).

macOS on Intel is not supported, because PyMuPDF has no build for it. The CLI
is licensed under AGPL-3.0-only, like the SDK.

## Install

The CLI is not published on PyPI, and its GitHub repository is currently
private, so you need access to it. Install it with uv from the `main` branch,
which holds the latest stable release:

```bash
uv tool install --python 3.14 git+https://github.com/Translafolio/translate_pdf_cli@main
```

Add `--reinstall` to update, or replace `main` with a tag to pin a version. From
a clone of the repository, use `uv tool install --python 3.14 .`, or run
`uv sync` and then `uv run translate-pdf-cli`.

## Quick start

```bash
# Connect to the database.
export POSTGRES_DB=translate_pdf APP_USER=translate_pdf APP_PASSWORD='change-me'

# Get the default models: one translates, the other looks at the pages.
ollama pull translategemma:12b
ollama pull gemma4:12b

# Writes chapter.en.pdf beside chapter.pdf.
translate-pdf-cli translate chapter.pdf --from ja --to en
```

Run `translate-pdf-cli languages` to see the language codes.

## Where to go next

- [Translating](translate.md): options for files, pages, OCR and rendering.
- [Series and glossaries](series-and-glossaries.md): keep names consistent.
- [CLI configuration](configuration.md): database, models, fonts.
- [Output, exit codes and troubleshooting](reference.md).
