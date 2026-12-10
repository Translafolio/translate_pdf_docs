---
id: introduction
title: Introduction
slug: /
sidebar_position: 1
---

# Translate PDF

Translate PDF turns a digital or scanned PDF into a translated PDF to the desired language. It extracts text from each page, translates the text, then uses a vision-capable language model to place the result as visual lettering on the page.

The application runs three steps:

1. **OCR and extraction** reads text and page information. Digital text is extracted directly where possible; scanned pages can be read by a local OCR engine or a vision model.
2. **Translation** sends extracted text to the configured translation model.
3. **PDF rendering** places translations on the page and writes the finished PDF to the output directory.

PostgreSQL stores processing data and **reusable results**. The exported PDF is written to disk for you to open and share.

## Documentation map

- [Install the app and its local database](getting-started/installation.md)
- [Configure documents, OCR, translation, and rendering](pathname:///sdk/configuration)
- [Use the processing steps from Python](sdk/sdk.md)
- [Artifacts and output files](pathname:///general/artifacts)
- [Caught Errors](pathname:///general/caught-errors)
- [End-to-end benchmarks](pathname:///general/end-to-end)
- [Configure local or external LLMs](pathname:///general/configure_llm)
