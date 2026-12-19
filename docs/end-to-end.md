---
title: End-to-end translation benchmarks
---

# End-to-end translation benchmarks

The benchmark is a developer tool of the repository. It is not part of the installed package or of the release wheel, so run it from a checkout. The developer suite runs the application's OCR, translation, and PDF-rendering steps against sample PDFs with known source text and Spanish reference translations. It records fidelity scores, confidence, time, tokens, and a landscape comparison PDF ending with a score summary table.

## Set up the database

Fill in the repository `.env` (see `.env.example`), then start PostgreSQL:

~~~bash
docker compose up -d --wait postgres
~~~

On first startup with an empty data directory, Compose runs the SQL files in `database/` in filename order. `04_end2end.sql` always creates the benchmark tables. These files bootstrap new databases; they do not upgrade an existing schema. If the benchmark tables are missing from an existing database, run `04_end2end.sql` against it with an administrator account.

## Run the suite

`translate_pdf.main` is an example application with editable default values at the top of the file. Set `RUN_END2END = True` there to run the benchmark; with the default `False`, it translates the configured input document instead. Run the command from the repository root:

~~~bash
uv run translate-pdf
~~~

The command loads `.env` for the database settings and `API_KEY_LLM`, then calls `_run_end2end`. The benchmark uses the same processing defaults as a regular application run, plus the `END2END_*` values.

### Default processing values

| Name in `main.py` | Default |
| --- | --- |
| `OCR_PROVIDER` | `OcrProviderType.LLM_OCR` |
| `OCR_MODEL` | `openai/gpt-6-luna` |
| `OCR_DPI` | `OCRDpi.MEDIUM` (300 DPI) |
| `OCR_MAX_WORKERS` | `8` |
| `TRANSLATION_PROVIDER` | `TranslationProviderType.LITELLM` |
| `TRANSLATION_MODEL` | `openai/gpt-6-luna` |
| `LETTERING_MODEL` | `openai/gpt-6-luna` |
| `FONTS_DIRECTORY` | `fonts` |
| `PRESERVE_STYLE` | `True` |

A run with these defaults needs an OpenAI key in `API_KEY_LLM`. The judge is disabled.

`SOURCE_LANGUAGE` and `TARGET_LANGUAGE` do not apply to the benchmark. Each sample supplies its own source and OCR language, and every sample is translated into `END2END_FINAL_LANGUAGE`.

### Default benchmark values

| Name in `main.py` | Default |
| --- | --- |
| `END2END_MANIFEST` | `src/translate_pdf/end2end/samples/suite.json` |
| `END2END_RESULTS_DIRECTORY` | `data/end2end` |
| `END2END_FINAL_LANGUAGE` | `Language.SPANISH` |
| `END2END_CASES` | `None` (all cases listed in [Select cases](#select-cases)) |
| `END2END_REPETITIONS` | `1` |
| `END2END_MINIMUM_SCORE` | `90` |
| `END2END_MAXIMUM_DROP` | `2` |

### Run with library defaults

The module entry point ignores `main.py` settings and runs `AppConfig.defaults()` with the bundled manifest. Those defaults use RapidOCR, the local `ollama_chat/translategemma:12b` model for translation and `ollama_chat/gemma4:12b` for lettering, so they need an Ollama server:

~~~bash
uv run python -m translate_pdf.end2end
~~~

It does not load `.env` itself. Use `uv run --env-file .env python -m translate_pdf.end2end`, or export `POSTGRES_DB`, `APP_USER`, and `APP_PASSWORD` in the shell or CI environment first, plus `DB_HOST` and `DB_PORT` if they differ from `localhost:5432`.

### Run from Python

For a custom suite, construct `AppConfig` and `End2EndConfig` and call `run_suite()`:

~~~python
from dataclasses import replace
from pathlib import Path

from translate_pdf.end2end.runner import run_suite
from translate_pdf.shared.config.model.app_config import AppConfig
from translate_pdf.shared.config.model.end2end_config import End2EndConfig
from translate_pdf.shared.language.model.language import Language

config = replace(
    AppConfig.defaults(),
    end2end=End2EndConfig(
        manifest=Path("src/translate_pdf/end2end/samples/suite.json"),
        results_directory=Path("data/end2end"),
        final_language=Language.SPANISH,
        cases=("digital-facts",),
        repetitions=3,
        minimum_score=90,
        maximum_drop=2,
    ),
)
report = run_suite(config)
~~~

`run_suite()` reads database settings from the process environment unless it is called inside `use_connection_provider()`, as `_run_end2end` does.

The model and processing settings are configured with `OCRConfig`, `TranslationProviderConfig`, and `Text2PdfConfig` on the benchmark's `AppConfig`. Set `judge=None` for deterministic word scoring or provide an `LlmConfig` in `End2EndConfig.judge`. Benchmark paths are Python `Path` values; relative paths are resolved from the repository root. Image-based OCR and lettering require a vision-capable model.

## Select cases

The default manifest contains eleven samples covering regular and scanned text, horizontal and vertical writing, furigana, manga and manhwa pages, Japanese, Korean and Chinese notices, and a scientific paper with figures. Each sample specifies its source language and expected translations. The runner uses only the PDF files named by case entries in the manifest; it does not scan `samples/` for files. Other files in that directory, such as artwork assets, are not run as samples. A case's `source_language` in the manifest is a `Language` value, such as `eng` or `jpn`. The final language must match the language used by the reference translations.

| Case name | PDF filename |
| --- | --- |
| `digital-facts` | `digital-facts.pdf` |
| `scanned-notice` | `scanned-notice.pdf` |
| `scientific-cohort-study` | `scientific-cohort-study.pdf` |
| `manga-vertical` | `manga-vertical.pdf` |
| `japanese-mixed-scripts` | `japanese-mixed-scripts.pdf` |
| `japanese-furigana` | `japanese-furigana.pdf` |
| `japanese-scanned-vertical` | `japanese-scanned-vertical.pdf` |
| `manhwa-korean` | `manhwa-korean.pdf` |
| `korean-formal-notice` | `korean-formal-notice.pdf` |
| `chinese-simplified-multipage` | `chinese-simplified-multipage.pdf` |
| `chinese-traditional-vertical` | `chinese-traditional-vertical.pdf` |

Use `End2EndConfig(cases=("digital-facts",))` for one sample, or pass a tuple with multiple case names. Use `End2EndConfig(file="manga-vertical.pdf")` to select one PDF by filename instead. Choose either `file` or `cases`, not both. Leave both as `None` to run every sample in the manifest. `run_suite()` also accepts `case_names` and `sample_filename` keyword arguments that override the configured selection.

## Review a run

All generated benchmark files go under `End2EndConfig.results_directory`, defaulting to `data/end2end/` in the repository root. A model folder, named after the translation model, contains readable run directories identifying the UTC start time, selected sample or batch size, repetition count, and database suite ID.

```text
data/end2end/
  openai_gpt-6-luna/
    app-config.json
    report.json
    2026-12-12_16-30-00Z_batch-11-samples_3-repeats_suite-5/
      app-config.json
      report.json
      end2end.log
      comparison.pdf
      output/
        digital-facts/repetition-01.pdf
        dialogue-synonyms/repetition-01.pdf
      steps/
```

| File | Contents |
| --- | --- |
| `app-config.json` | Generated JSON snapshot of public application and benchmark settings, case selection, and code version. |
| `report.json` | Per-attempt and per-page results, aggregate scores, confidence, timing, tokens, and artifact paths. |
| `end2end.log` | Application logs for the full run, including OCR workers, translation, rendering, evaluation, and completion or failure. |
| `comparison.pdf` | Every original/translated page pair, followed by summary tables for all attempts. |
| `output/` | Each rendered translation, including outputs that fail a quality gate. |
| `steps/` | Individual pipeline run files and source-document exports. |

The `app-config.json` and `report.json` directly in the model folder describe its latest run. The snapshot is an output record, not an input settings file. The report identifies the active run directory and log path. Logs include operational metadata and error types. Extracted document text is excluded from log messages.

## How processing and scoring work

1. The manifest defines original PDFs, expected page text, accepted translations, synonym groups, and required literal terms. The database stores immutable case revisions.
2. Each repetition bypasses cached OCR, translation, and visual-layout decisions and runs the configured processing steps fresh. Fresh OCR and translation results are stored in PostgreSQL and refresh the cache entries used by later application runs.
3. The suite evaluates OCR, translated text, and text extracted from the output PDF. The default word score is `100 * max(0, 1 - errors / reference_words)`. Errors are substitutions, omissions, and additions. Exact matches and approved synonyms count as correct, using the best accepted reference. Japanese OCR uses character units.
4. All three stages must meet `minimum_score`. Required terms and page-count checks must pass too. An optional LLM judge supplies semantic scores for translation and output text. Its confidence is a self-assessment.
5. The final PDF places originals and translations side by side on landscape pages. Its last pages contain a table with each sample, repetition, OCR score, translation score, PDF score, confidence, duration, tokens, pass/fail status, and assessment. Missing outputs and failed checks are included.
6. Each attempt's settings, processing results, scores, and PDF bytes are stored in PostgreSQL. Comparison generation reads those database bytes. PDF and JSON files are write-only exports.

The summary labels an attempt Excellent when its three scores are at least 95 and all checks pass. Other passing attempts meet the configured quality threshold. Failed gates and baseline regressions are identified for review.

The report separates pipeline time and tokens from judge usage. Token-reporting coverage identifies calls where the provider omitted usage. Review the comparison pages to assess clipping, artwork, and visual placement.

## Compare versions

Set `End2EndConfig.baseline_suite_id` to a completed suite ID from a previous report. A case fails regression checks when its mean OCR, translation, or PDF score drops by more than `maximum_drop` points. Absolute thresholds still apply to each attempt. Baselines require matching case revisions, scorer versions, and judge settings.

The suite records the Git revision, working-tree state, Python/package versions, and public model settings. Preserve the PostgreSQL database to retain the history.

## Configuration reference

The defaults below belong to `End2EndConfig`.

| Setting | Default | Purpose |
| --- | --- | --- |
| `manifest` | Bundled `samples/suite.json` | Case definitions and expected translations. |
| `results_directory` | `data/end2end` | Generated benchmark files. |
| `final_language` | `Language.SPANISH` | Destination language used for every sample. |
| `file` | `None` | One PDF filename. |
| `cases` | `None` | Tuple of case names or PDF filenames. |
| `repetitions` | `3` | Fresh OCR, translation, and visual-layout processing attempts per case. |
| `minimum_score` | `90` | Required OCR, translation, and PDF score. |
| `maximum_drop` | `2` | Allowed decrease in a case's mean baseline score. |
| `baseline_suite_id` | `None` | Prior suite for regression checks. |
| `judge` | `None` | Independent LLM settings for semantic scoring. |

## Exit status

| Status | `uv run translate-pdf` | `uv run python -m translate_pdf.end2end` |
| --- | --- | --- |
| `0` | The suite passed. | The suite passed. |
| `1` | Quality checks failed, or an error stopped the run. | Quality or pipeline checks failed. |
| `2` | Not used. | Setup, configuration, or infrastructure prevented completion. |
