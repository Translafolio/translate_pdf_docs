---
title: Artifacts
sidebar_position: 1
---

# Artifacts

The standalone command writes each processing run to its own directory inside
`OUTPUT_DIRECTORY`, set to `data/assets/output` in `src/translate_pdf/main.py`.
A run directory is named after the start time and a random suffix, and contains
its report, a log, and step artifacts. The standalone command creates one run
directory for each entry of `DOCUMENTS`. The SDK has no output directory of its
own: it writes files only to the `artifact_directory` the caller passes.

```text
data/assets/output/
  20261210153045123456-3f2a9c0d1b7e4a68b5d2e7f1a9c04b36/
    run.json
    run.log
    20261210153045123456-3f2a9c0d1b7e4a68b5d2e7f1a9c04b36_TEXT2PDF.pdf
    artifacts/
      ocr2pdf/
        <document>.txt
        ocr2pdf.json
      translation/
        translation.json
      text2pdf/
        text2pdf.json
```

Each file in a run directory has a specific role:

- `run.json` records the run status, public settings, step results, errors, and
  artifact paths.
- `run.log` contains the standalone command's logs for that run.
- `{run directory name}_TEXT2PDF.pdf` is the rendered PDF for a fresh run when artifact
  writing is enabled. A final-PDF cache hit may have no per-run PDF.
- `artifacts/ocr2pdf/<document>.txt` contains extracted source text, with
  form-feed separators between pages.
- `artifacts/ocr2pdf/ocr2pdf.json` records OCR status, provider, page/span
  metadata, errors, and token usage.
- `artifacts/translation/translation.json` records per-span source text,
  translations, warnings, page geometry, and translation-step metadata.
- `artifacts/text2pdf/text2pdf.json` records rendering status, configuration,
  page count, errors, and token usage.

A run that stops early may contain only the report and files produced before
the failure.

The final translated PDF is also exported to a cache-keyed file outside
`OUTPUT_DIRECTORY`, under its sibling `documents/text2pdf_cache/` directory.
For the standalone command, that is `data/assets/documents/text2pdf_cache/`.
This file is the user-facing PDF to open or share. It can be exported from a
database cache hit as well as a fresh run, so there may be no new per-run PDF
when a cached result is reused.

The standalone command calls the SDK, which does not copy the original PDF
anywhere: it reads it in place. Processing results and cached PDF bytes are
stored in PostgreSQL; the files under `output/` and `documents/` are disk
exports. Keep the original PDF yourself if you need to run it again.

For direct SDK calls, `TranslationSDK.translate()` returns the final PDF bytes
in `TranslationResult.content`. To retain files, pass `artifact_directory`; set
`write_artifacts=True` to include intermediate OCR and translation files. That
flag requires an artifact directory and defaults to `False`.
