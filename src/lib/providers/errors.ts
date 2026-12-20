export type ProviderErrorKind =
  | "network"
  | "http"
  | "validation"
  | "timeout"
  | "unsupported";

export class ProviderError extends Error {
  readonly provider: string;
  readonly kind: ProviderErrorKind;
  readonly status?: number;

  constructor(options: {
    provider: string;
    kind: ProviderErrorKind;
    message: string;
    status?: number;
    cause?: unknown;
  }) {
    super(options.message, { cause: options.cause });
    this.name = "ProviderError";
    this.provider = options.provider;
    this.kind = options.kind;
    this.status = options.status;
  }
}

export function normalizeProviderError(provider: string, error: unknown): ProviderError {
  if (error instanceof ProviderError) return error;
  if (error instanceof DOMException && error.name === "AbortError") {
    return new ProviderError({
      provider,
      kind: "timeout",
      message: `${provider} request was cancelled or timed out.`,
      cause: error,
    });
  }
  if (error instanceof TypeError) {
    return new ProviderError({
      provider,
      kind: "network",
      message: `Could not reach ${provider}. Check your connection and try again.`,
      cause: error,
    });
  }
  return new ProviderError({
    provider,
    kind: "network",
    message: error instanceof Error ? error.message : `${provider} request failed.`,
    cause: error,
  });
}
