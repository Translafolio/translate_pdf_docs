---
title: Configure LLM
sidebar_position: 1
---

# Configure LLM

Choose a local Ollama model or a hosted provider. The standalone command has
three model values at the top of `src/translate_pdf/main.py` and reads
`API_KEY_LLM` from `.env`. SDK applications set the model and credentials on
their configuration objects.

| Name | Used for | SDK equivalent |
| --- | --- | --- |
| `OCR_MODEL` | Reading pages when the provider is `llm_ocr`. Needs vision. | `OCRConfig.llm_ocr` |
| `TRANSLATION_MODEL` | Translating text. | `SdkConfig.translation` |
| `LETTERING_MODEL` | Planning where translated text goes. Needs vision. | `Text2PdfConfig.llm` |

:::note Using the CLI

`translate-pdf-cli` does not edit `main.py`. It takes `--model` and
`--vision-model`, or `TRANSLATE_PDF_<ROLE>_<SETTING>` environment variables; see
[CLI configuration](cli/configuration.md#models).

:::

## Local model

For Ollama, select local models in `main.py`:

```python
OCR_MODEL = LlmModel.OLLAMA_GEMMA4_12B
TRANSLATION_MODEL = LlmModel.OLLAMA_TRANSLATEGEMMA_12B
LETTERING_MODEL = LlmModel.OLLAMA_GEMMA4_12B
```

Make the models available to Ollama at `http://localhost:11434`. Ollama's
default endpoint is used unless you set a custom `api_base`.

## External provider

Set the three values to LiteLLM model IDs with their provider prefix, such as
`openai/...` or `anthropic/...`. The command passes `API_KEY_LLM` from `.env` to
all three, so use one provider for all of them:

```bash
API_KEY_LLM=your-provider-key
```

For SDK applications, pass credentials directly to each model configuration;
the SDK does not read `.env` or credential environment variables:

```python
TranslationProviderConfig(
    model="anthropic/claude-sonnet-4-5",
    api_key=secret_manager.get("ANTHROPIC_API_KEY"),
)
```

In an SDK application, set the lettering model with `Text2PdfConfig.llm`.
Without it (and without `Text2PdfConfig.layout`), lettering uses
`OCRConfig.llm_ocr`, even when another OCR provider reads the pages, so a
vision-capable model is needed for layout with every OCR provider. The default
of `OCRConfig.llm_ocr` is the local `ollama_chat/gemma4:12b`. See
[which model plans the layout](pathname:///sdk/sdk#which-model-plans-the-layout).

For compatible gateways or self-hosted endpoints, set `api_base` on the model
configuration. It must use HTTPS for public hosts; plain HTTP is accepted only
for local and private-network hosts. The URL cannot contain credentials. Use a
provider-supported LiteLLM model ID; `LlmModel` also provides editor
suggestions for common models.
