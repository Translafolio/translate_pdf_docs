---
title: Configure LLM
sidebar_position: 1
---

# Configure LLM

Choose a local Ollama model or a hosted provider. The standalone command
selects `MODEL_NAME` in `src/translate_pdf/main.py` and reads `API_KEY_LLM` from
`.env`. SDK applications set the model and credentials on their configuration
objects.

## Local model

For Ollama, select a local model in `main.py`:

```python
from translate_pdf.sdk.v1 import LlmModel

MODEL_NAME = LlmModel.OLLAMA_GEMMA4_12B
```

Make the model available to Ollama at `http://localhost:11434`. In an SDK
application, use the same `LlmModel` value (or its LiteLLM model ID) in the
relevant OCR, translation, and layout configurations. Ollama's default endpoint
is used unless you set a custom `api_base`.

## External provider

Set `MODEL_NAME` in `src/translate_pdf/main.py` to a LiteLLM model ID with its
provider prefix, such as `openai/...` or `anthropic/...`. For the standalone
command, provide the provider key through `API_KEY_LLM` in `.env`:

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

For compatible gateways or self-hosted endpoints, set `api_base` on the model
configuration. Use a provider-supported LiteLLM model ID; `LlmModel` also
provides editor suggestions for common models.
