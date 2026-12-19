---
id: reference
title: Output, exit codes and troubleshooting
sidebar_position: 5
---

# Output, exit codes and troubleshooting

## Output

Results go to standard output. Progress, warnings and errors go to standard
error, and the progress line only appears in a terminal. Warnings about inner
steps are counted (`N warning(s); see them with -v`); `-v` logs every step and
warning instead of the progress line, and also shows what libraries print.
Without `-v`, anything a library prints on standard output is discarded so the
result stays clean.

By default the output is plain text, such as:

```text
chapter.pdf -> chapter.en.pdf (19 pages)
```

A cache hit adds `, cached` after the page count. A failed file is reported on
standard error as `error: chapter.pdf: <message>`.

### JSON

With `--json`, the result is one JSON line on standard output and nothing else:

```json
{"status": "completed", "documents": [{"status": "completed", "input": "a.pdf", "output": "a.en.pdf", "pages": 19, "cache_hit": false, "document_id": 7, "run_id": 9}]}
```

`status` is `completed` or `failed`. The other fields depend on the command:

| Command | Fields besides `status` |
| --- | --- |
| `translate` | `documents`, in input order. A failed one has `status`, `input` and `error` |
| `series add` | `title` |
| `series list` | `series`: `title` and `aliases` of each |
| `glossary add` | `series`, `term` |
| `glossary list` | `series`, and `terms`: `term`, `translation` and `kind` of each |
| `languages` | `languages`: `code` and `name` of each |
| The whole command failed | `error` |

`document_id` and `run_id` are null when `cache_hit` is true. With several
files, `status` is `failed` when any of them failed.

## Exit codes

| Exit code | Meaning |
| --- | --- |
| 0 | Done |
| 1 | Failed, for example in a model request |
| 2 | Invalid usage, or an option value the SDK rejects; syntax errors print no JSON |
| 3 | An input file, series or term was rejected |
| 4 | The output cannot be written, or exists without `--force` |
| 5 | A setting is missing or wrong, or the database cannot be reached |
| 130 | Interrupted by Ctrl+C or `SIGTERM` |

With several files, the exit code is that of the first failure.

## Calling it from a program

- Use `--json`, and read the exit code first.
- Pass arguments as a list, not through a shell. Put untrusted file names last,
  after `--`, so that none is taken for an option.
- Set your own timeout and memory limit: the CLI has none.
- To cancel, send `SIGTERM`.

```python
import json
import subprocess

result = subprocess.run(
    ["translate-pdf-cli", "translate", "--json", "--from=ja", "--to=en", "--", path],
    capture_output=True,
    text=True,
    timeout=3600,
    check=False,
)
outcome = json.loads(result.stdout) if result.stdout else None
```

To translate from Python code, use the [SDK](../sdk/sdk.md) directly.

## Privacy and security

- Document text goes only to the models you configure, and to your database,
  which stores extracted and translated text. `--keep-intermediate` writes it to
  disk too.
- Logs and errors never include document text; unexpected errors show only their
  type.
- Results are readable only by their owner (mode `0600` on Linux and macOS).

## Troubleshooting

**`Database connection failed`** (exit 5). Check the server, the
[database variables](configuration.md#database) and `DB_SSLMODE`.

**`The database does not have the translate-pdf schema`** (exit 5). Create it with
the SQL files in the
[`database` directory](https://github.com/Translafolio/translate_pdf/tree/main/database)
of the SDK repository.

**`Model request failed`, or `LLM request failed (HTTP 404)`** (exit 1). The
model or its endpoint is wrong. With Ollama, run `ollama list`, and remember
that **two** models are needed. A failure in the `render page` phase is the
vision model.

**`Output exists; pass --force`** (exit 4). Choose another name with `-o` or
`--output-dir`, or replace the file with `--force`.

**Text is missing.** Lower `--min-image-coverage`, or raise `--min-text-length`
or `--ocr-dpi`. Check a few pages with `--skip-translation --debug-overlay`.

**The translation overflows or looks wrong.** Look at the boxes with
`--debug-overlay`, then try another `--vision-model`, `--box-padding` or
`--font-size`.

**Names change between chapters.** Add them to the
[glossary](series-and-glossaries.md), pass `--series`, and use
`--no-cache --force` to translate again.

For SDK-level failures behind these messages, see [Caught errors](../caught-errors.md).
