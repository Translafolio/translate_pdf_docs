---
id: installation
title: Installation
sidebar_position: 1
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Installation

## Requirements

* [uv](https://docs.astral.sh/uv/)
* PostgreSQL database
* **LLM access:** configure a provider for translation. `llm_ocr` and visual
  layout require a vision model that accepts page images and returns structured
  text or JSON. Image generation is not required; the app renders the response
  into the PDF.
* **PDF input/output:** provide a source PDF. Scanned pages are sent as images
  to vision-enabled OCR/layout models; the output is a translated PDF that
  retains the original page artwork. Input is limited to 200 MiB and 1,500
  pages; password-protected or damaged files are rejected.
* **Tesseract language data:** needed only by the `pymupdf`, `pymupdf4llm` and
  `rapidtess` extraction providers.

Docker Compose is the easiest way to start PostgreSQL for local use or else you will need to setup the database manually with the SDK [schemas](https://github.com/Translafolio/translate_pdf/tree/main/database).

**This app has two ways to function as an [SDK](sdk/sdk.md) and script choose the one you prefer and matches your needs**

## 1. Clone the repository

Clone the [Translate PDF repository](https://github.com/Translafolio/translate_pdf) and enter the checkout directory:

```bash
git clone https://github.com/Translafolio/translate_pdf.git
Set-Location translate_pdf
```

The following commands assume you are at the repository root.

## 2. Prepare environment files

From the repository root, copy the environment template:

<Tabs groupId="operating-system" defaultValue="windows">
  <TabItem value="windows" label="Windows">

```powershell
Copy-Item .env.example .env
```

  </TabItem>
  <TabItem value="linux" label="Linux / MacOS">

```bash
cp .env.example .env
```

  </TabItem>
</Tabs>

Edit `.env` and set the database connection values for the server you use. Set
`API_KEY_LLM` to the model provider key used by the standalone command.

The database settings are:

| Variable | Purpose |
| --- | --- |
| `POSTGRES_ROOT_PASSWORD` | Password for the PostgreSQL administrator account when using local Compose; unused for an external database. |
| `POSTGRES_DB` | Name of the database to connect to. |
| `APP_USER`, `APP_PASSWORD` | Database credentials used by `main.py`. Local Compose also uses these to create its application role. |
| `DB_HOST`, `DB_PORT` | Hostname and port used by `main.py`; set `DB_HOST` to the external server hostname when applicable. |
| `DB_SSLMODE`, `DB_SSLROOTCERT`, `DB_SSLCERT`, `DB_SSLKEY` | Optional TLS settings for external PostgreSQL providers. |
| `DB_CONNECT_TIMEOUT` | Optional connection timeout in seconds; defaults to `10`. |
| `DB_APPLICATION_NAME` | Optional name reported to PostgreSQL. |
| `POSTGRES_DATA_DIR` | Host folder for database files; defaults to `./data/db-data`. |
| `API_KEY_LLM` | Optional model-provider key read by the standalone `translate-pdf` command. SDK consumers pass model keys directly to config objects. |



## 3. Connect to PostgreSQL

For a local database, start the Compose service:

```bash
docker compose up -d postgres
```
For external database this is the recommended setup for `.env` file:

```bash
POSTGRES_DB=translate_pdf
DB_HOST=localhost
DB_PORT=5432
APP_USER=translator
APP_PASSWORD=APP_PASSWORD

# Depending on the provider
API_KEY_LLM=API_KEY_LLM
```

## 4. Install Python dependencies

Install Python 3.14, then from the repository root run:

```bash
uv sync
```

This creates the project environment and installs the application and its locked dependencies.



## 5. Run the app

The standalone command is configured by the values at the top of
`src/translate_pdf/main.py`. Set at least these:

* `DOCUMENTS`: the input filenames without `.pdf`, translated one after
  another.
* `SOURCE_LANGUAGE` and `TARGET_LANGUAGE`: `Language` members.
* `OCR_MODEL`, `TRANSLATION_MODEL` and `LETTERING_MODEL`: the models to use.
* `RUN_END2END`: keep `False` to translate your documents; `True` runs the
  [benchmark](pathname:///end-to-end).

Put each input at `data/assets/input/<name>.pdf`, where `<name>` is an entry of
`DOCUMENTS`. Each document's results are written under `data/assets/output/`.

```bash
uv run translate-pdf
```

See [Configuration](pathname:///sdk/configuration#standalone-command-settings)
for every value.
