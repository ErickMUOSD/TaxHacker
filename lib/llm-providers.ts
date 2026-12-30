export interface ProviderMeta {
  key: string
  label: string
  /** Absent when the provider resolves credentials on the server, outside the app. */
  apiKeyName?: string
  modelName: string
  defaultModelName: string
  baseUrlName?: string
  defaultBaseUrl?: string
  maxConcurrencyName: string
  /** Setting that must be "true" before the provider is used. */
  enabledName?: string
  apiDoc: string
  apiDocLabel: string
  placeholder: string
  help: { url: string; label: string }
  logo: string
}

export const PROVIDERS: ProviderMeta[] = [
  {
    key: "openai",
    label: "OpenAI",
    apiKeyName: "openai_api_key",
    modelName: "openai_model_name",
    defaultModelName: "gpt-4o-mini",
    maxConcurrencyName: "openai_max_concurrency",
    apiDoc: "https://platform.openai.com/settings/organization/api-keys",
    apiDocLabel: "OpenAI Platform Console",
    placeholder: "sk-...",
    help: {
      url: "https://platform.openai.com/settings/organization/api-keys",
      label: "OpenAI Platform Console",
    },
    logo: "/logo/openai.svg",
  },
  {
    key: "google",
    label: "Google",
    apiKeyName: "google_api_key",
    modelName: "google_model_name",
    defaultModelName: "gemini-2.5-flash",
    maxConcurrencyName: "google_max_concurrency",
    apiDoc: "https://aistudio.google.com/apikey",
    apiDocLabel: "Google AI Studio",
    placeholder: "...",
    help: {
      url: "https://aistudio.google.com/apikey",
      label: "Google AI Studio",
    },
    logo: "/logo/google.svg",
  },
  {
    key: "mistral",
    label: "Mistral",
    apiKeyName: "mistral_api_key",
    modelName: "mistral_model_name",
    defaultModelName: "mistral-medium-latest",
    maxConcurrencyName: "mistral_max_concurrency",
    apiDoc: "https://admin.mistral.ai/organization/api-keys",
    apiDocLabel: "Mistral Admin Console",
    placeholder: "...",
    help: {
      url: "https://admin.mistral.ai/organization/api-keys",
      label: "Mistral Admin Console",
    },
    logo: "/logo/mistral.svg",
  },
  {
    key: "openai_compatible",
    label: "OpenAI-compatible (Ollama, vLLM, z.ai, etc.)",
    apiKeyName: "openai_compatible_api_key",
    modelName: "openai_compatible_model_name",
    defaultModelName: "",
    baseUrlName: "openai_compatible_base_url",
    defaultBaseUrl: "http://localhost:11434/v1",
    maxConcurrencyName: "openai_compatible_max_concurrency",
    apiDoc: "",
    apiDocLabel: "",
    placeholder: "(optional)",
    help: {
      url: "https://github.com/ollama/ollama/blob/main/docs/openai.md",
      label: "Any OpenAI-compatible API endpoint (z.ai, Ollama, vLLM, LM Studio, etc.)",
    },
    logo: "/logo/openai.svg",
  },
  {
    key: "claude_cli",
    label: "Claude (Claude Code CLI)",
    modelName: "claude_cli_model_name",
    defaultModelName: "claude-opus-5-6",
    maxConcurrencyName: "claude_cli_max_concurrency",
    enabledName: "claude_cli_enabled",
    apiDoc: "",
    apiDocLabel: "",
    placeholder: "",
    help: {
      url: "https://code.claude.com/docs/en/authentication",
      label: "Claude Code authentication",
    },
    logo: "/logo/claude-cli.svg",
  },
]

export const DEFAULT_PROVIDER_ORDER = PROVIDERS.map((provider) => provider.key)

/** Whether a provider has what it needs to receive requests. */
export function isProviderConfigured(config: { provider: string; apiKey: string; baseUrl?: string }): boolean {
  if (config.provider === "claude_cli") return true // only listed once enabled; credentials live in the CLI
  if (config.provider === "openai_compatible") return Boolean(config.baseUrl)
  return Boolean(config.apiKey)
}
