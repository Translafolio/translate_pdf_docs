---
id: translate
title: Translating
sidebar_position: 2
---

# Translating

```text
translate-pdf-cli translate FILE... --from LANG --to LANG [options]
```

`--from` and `--to` are required. Languages accept codes and names in any
letter case: `ja`, `japanese`, `jpn`, `pt-BR`, `portuguese-brazil`. See
[Languages](#languages).

```bash
# Writes chapter.en.pdf beside chapter.pdf.
translate-pdf-cli translate chapter.pdf --from ja --to en

# Choose the name of the result.
translate-pdf-cli translate chapter.pdf --from ja --to en -o english.pdf

# Translate many files into one directory.
translate-pdf-cli translate volumes/*.pdf --from ja --to es --output-dir translated

# Try a few pages with another model first.
translate-pdf-cli translate paper.pdf --from en --to es --pages 1-3 --model ollama_chat/gemma3:12b

# Check OCR and text placement without translating.
translate-pdf-cli translate chapter.pdf --from ja --to en --skip-translation --debug-overlay
```

With several files, a file that fails does not stop the others. Every file is
checked before the first translation starts. The exception is a missing or
wrong setting (exit code 5), which stops the remaining files, because they
would fail the same way. Files that were not attempted are left out of the
results.

:::warning Two models are required

A translation needs a text model (`--model`) and a vision model
(`--vision-model`), even with the `rapidocr` engine. See
[Models](configuration.md#models).

:::

## Options

| Option | Effect |
| --- | --- |
| `-f`, `--from LANG` | Language of the document; required |
| `-t`, `--to LANG` | Language to translate into; required |
| `-p`, `--pages LIST` | Only these pages, such as `1,3,5-8`; the result holds only them |
| `-s`, `--series TITLE` | Series whose [glossary](series-and-glossaries.md) applies; guessed from the PDF when omitted |
| `--no-cache` | Ignore previously stored results |
| `--skip-translation` | Put the original text back, to check OCR and text placement |

## Output

By default `name.pdf` becomes `name.<lang>.pdf` in the same directory, where
`<lang>` is the short code of the target language, such as `en` or `pt-BR`.

| Option | Effect |
| --- | --- |
| `-o`, `--output FILE` | Name of the result, for a single file; its directory must exist and the name must end in `.pdf` |
| `-d`, `--output-dir DIR` | Directory for the results, created when missing |
| `--force` | Replace existing output files |
| `--artifacts DIR` | Keep the run report here; with several files, in `DIR/<name>` for each |
| `--keep-intermediate` | Also keep OCR and translation artifacts; requires `--artifacts` |

An existing output is never replaced without `--force`. With `--force`, the new
file is written beside the target and swapped in as one step, so a failure
never leaves half a file. The output may not be the input file, or any
other input of the same command, and two inputs may not share one output or one
artifacts directory. `--output` takes one file; use `--output-dir` for
several. Results are readable only by their owner (mode `0600` on Linux and
macOS). See [Artifacts](../artifacts.md) for the files the run report holds.

## OCR

How pages are read is explained in [OCR in depth](../ocr-in-depth.md).

| Option | Default | Effect |
| --- | --- | --- |
| `--ocr-provider` | `rapidocr` | One of `llm_ocr`, `pymupdf`, `pymupdf4llm`, `rapidocr`, `rapidtess`. `pymupdf`, `pymupdf4llm` and `rapidtess` need Tesseract data for the language; `llm_ocr` uses the vision model |
| `--ocr-dpi PRESET` | `medium` | `low` (150), `medium-low` (200), `medium` (300), `medium-high` (450) or `high` (600) |
| `--ocr-workers N` | `2` | Pages read at the same time |
| `--min-text-length N` | `3` | OCR image pages with less native text than this |
| `--min-drawings N` | `100` | OCR pages with at least this many drawings |
| `--min-image-coverage 0-1` | `0.5` | OCR pages covered this much by an image |

## Rendering

See [Text2PDF in depth](../text2pdf-in-depth.md) for how text is placed.
Colors left at their defaults are matched to the original page.

| Option | Default | Effect |
| --- | --- | --- |
| `--background-color`, `--text-color` | `#000000`, `#f2f2f2` | Colors as `#RRGGBB`; quote them in the shell |
| `--background-opacity 0-1` | `0.95` | Opacity of the boxes behind the text |
| `--font-family NAME` | Chosen per text | Use only this font |
| `--font-size POINTS` | Fitted per box | Use only this size |
| `--box-padding REM` | `0.3` | Padding around the text |
| `--no-preserve-style` | | Do not match the original lettering style |
| `--translate-artwork-lettering` | | Also replace sound effects and title logos drawn in the artwork |
| `--debug-overlay` | | Add pages outlining the OCR and text boxes, with a color legend |

The model options (`--model`, `--vision-model`, `--font-model`) are described in
[CLI configuration](configuration.md#models).

## Languages

`translate-pdf-cli languages` lists every language with its code. Options accept,
in any letter case:

- The short code: `ja`, `en`, `es`, `ko`.
- A regional code: `pt-BR`, `es-MX`, `zh-TW`.
- The name: `japanese`, `portuguese-brazil`.
- The SDK tag: `jpn`, `eng`, `spa`, `ko-KR`.

A short code shared by several variants means the main one: `zh` is Simplified
Chinese, and `pt` is European Portuguese. The language list and its limits are
the SDK's; see [supported languages](../sdk/configuration.md#languages).
