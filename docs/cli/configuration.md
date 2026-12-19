---
id: configuration
title: CLI configuration
sidebar_position: 4
---

# CLI configuration

Credentials come only from environment variables. No `.env` file is read, and no
option accepts a password or key, because command lines are visible to other
users of the machine. Export the variables in the shell, or set them in the
process that starts the CLI.

## Database

| Variable | Default | Meaning |
| --- | --- | --- |
| `POSTGRES_DB`, `APP_USER`, `APP_PASSWORD` | Required | Database name, user and password |
| `DB_HOST`, `DB_PORT` | `localhost`, `5432` | Server |
| `DB_SSLMODE` | libpq default | `require`, `verify-full`, and so on |
| `DB_SSLROOTCERT`, `DB_SSLCERT`, `DB_SSLKEY` | | Certificate and key files |
| `DB_CONNECT_TIMEOUT` | `10` | Seconds |
| `DB_APPLICATION_NAME` | | Name shown in `pg_stat_activity` |

The database must already have the Translate PDF schema; see
[Installation](../getting-started/installation.md). Every command except
`languages` connects to it. A connection failure exits with code 5.

## Models

A translation uses **two models**: a text model that translates, and a vision
model that looks at each page to place the result. The vision model is needed
even with the `rapidocr` engine, and also reads text when you choose
`--ocr-provider llm_ocr`. Any
[LiteLLM model ID](https://docs.litellm.ai/docs/providers) works.

| Option | Role in variables | Default | Used for |
| --- | --- | --- | --- |
| `--model` | `TRANSLATION` | `ollama_chat/translategemma:12b` | Translating |
| `--vision-model` | `OCR` | `ollama_chat/gemma4:12b` | Placing text, and reading it with `--ocr-provider llm_ocr` |
| `--font-model` | `FONT_SELECTION` | The `LETTERING` model, or off | Picking fonts like the original |
| | `LAYOUT` | The `LETTERING` model, then the vision model | Placing text, when it needs its own model |
| | `LETTERING` | Off | Shared by `LAYOUT` and `FONT_SELECTION` |

Each role reads `TRANSLATE_PDF_<ROLE>_<SETTING>`, where the setting is `MODEL`,
`API_BASE`, `API_KEY`, `CONTEXT_WINDOW_TOKENS` or `MAX_OUTPUT_TOKENS`. For
example, `TRANSLATE_PDF_TRANSLATION_MODEL` or `TRANSLATE_PDF_OCR_API_BASE`. The
two token settings must be integers.

Two variables are shared by every role that does not set its own:
`TRANSLATE_PDF_API_BASE` and `API_KEY_LLM`. Options win over variables, and an
empty variable counts as unset.

```bash
# Ollama on another machine.
export TRANSLATE_PDF_API_BASE=http://gpu-box.lan:11434

# A hosted model for translation only.
export TRANSLATE_PDF_TRANSLATION_MODEL=deepseek/deepseek-chat
export TRANSLATE_PDF_TRANSLATION_API_KEY='sk-...'
```

Endpoints on public hosts must use HTTPS. Plain HTTP works for private
addresses, `localhost`, single-word names, and names ending in `.local`, `.lan`,
`.internal` or `.localhost`. See [Configure LLM](../configure_llm.md) for local
and hosted provider setups; the CLI reads these variables instead of editing
`main.py`.

## Fonts

`TRANSLATE_PDF_FONTS_DIRECTORY` adds a directory of fonts to the bundled ones
(Montserrat, Noto Sans, Noto Sans JP and Roboto). It must be an existing
directory, or the command exits with code 5. Fonts are read only from the
bundled set and from this directory, never from the working directory.
Characters no font covers are written as `?`, so add fonts before translating
into languages such as Korean, Arabic or Thai.

## Process behavior

The CLI sets `LITELLM_MODE=PRODUCTION`, so LiteLLM does not load `.env` files,
and silences LiteLLM's loggers, which can contain prompts. Logs and errors never
include document text. `SIGTERM` is treated like Ctrl+C, so temporary files are
removed.
