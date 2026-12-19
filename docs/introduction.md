---
id: introduction
title: Introduction
slug: /
sidebar_position: 1
---

# Translate PDF

Translate PDF turns a digital or scanned PDF into a translated PDF in the language you choose. It extracts text from each page, translates the text, then uses a vision-capable language model to place the result as visual lettering on the page.

The application runs three steps:

1. **OCR and extraction** reads text and page information. Digital text is extracted directly where possible; scanned pages can be read by a local OCR engine or a vision model.
2. **Translation** sends extracted text to the configured translation model.
3. **PDF rendering** places translations on the page and writes the finished PDF to the output directory.

You can run it from the [command line](cli/overview.md) with
`translate-pdf-cli`, or from Python with the [SDK](sdk/sdk.md).

You set languages with `Language` members; see
[supported languages](pathname:///sdk/configuration#languages) for the list and
its limits.

PostgreSQL stores processing data and **reusable results**. The exported PDF is written to disk for you to open and share.

## Documentation map

- [Install the CLI or the SDK, and the local database](getting-started/installation.md)
- [Translate from the command line](cli/overview.md)
- [Configure documents, OCR, translation, and rendering](pathname:///sdk/configuration)
- [Use the processing steps from Python](sdk/sdk.md)
- [Artifacts and output files](pathname:///artifacts)
- [Caught Errors](pathname:///caught-errors)
- [End-to-end benchmarks](pathname:///end-to-end)
- [Configure local or external LLMs](pathname:///configure_llm)
