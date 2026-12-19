export interface AdminMutationResult<T = unknown> {
  ok: boolean;
  data: T | null;
  error: string | null;
  fieldErrors?: Record<string, string>;
  blockingIssues?: string[];
}

interface RawApiError {
  code?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  blockingIssues?: string[];
}

interface RawApiEnvelope<T> {
  success?: boolean;
  data?: T;
  error?: RawApiError | string;
  message?: string;
}

export function parseAdminApiResponse<T>(
  httpOk: boolean,
  status: number,
  body: unknown,
): AdminMutationResult<T> {
  const envelope =
    body && typeof body === "object" ? (body as RawApiEnvelope<T>) : null;

  if (!httpOk || envelope?.success === false) {
    const rawErr = envelope?.error;
    let message: string;
    let fieldErrors: Record<string, string> | undefined;
    let blockingIssues: string[] | undefined;

    if (rawErr && typeof rawErr === "object") {
      const baseMessage =
        typeof rawErr.message === "string" && rawErr.message.trim()
          ? rawErr.message.trim()
          : `Request failed with status ${status}`;

      if (
        rawErr.fieldErrors &&
        typeof rawErr.fieldErrors === "object" &&
        !Array.isArray(rawErr.fieldErrors)
      ) {
        fieldErrors = rawErr.fieldErrors;
      }

      if (
        Array.isArray(rawErr.blockingIssues) &&
        rawErr.blockingIssues.length > 0
      ) {
        blockingIssues = rawErr.blockingIssues.map(String);
        const joined = blockingIssues.join("; ");
        message = baseMessage.includes(joined)
          ? baseMessage
          : `${baseMessage}: ${joined}`;
      } else {
        message = baseMessage;
      }
    } else if (typeof rawErr === "string" && rawErr.trim()) {
      message = rawErr.trim();
    } else if (
      typeof envelope?.message === "string" &&
      envelope.message.trim()
    ) {
      message = envelope.message.trim();
    } else {
      message = `Request failed with status ${status}`;
    }

    return {
      ok: false,
      data: null,
      error: message,
      ...(fieldErrors ? { fieldErrors } : {}),
      ...(blockingIssues ? { blockingIssues } : {}),
    };
  }

  return {
    ok: true,
    data: (envelope?.data ?? null) as T | null,
    error: null,
  };
}

export async function apiAdminRequest<T = unknown>(
  method: string,
  url: string,
  body?: unknown,
  fetchImpl: typeof fetch = fetch,
): Promise<AdminMutationResult<T>> {
  try {
    const r = await fetchImpl(url, {
      method,
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const j = await r.json().catch(() => null);
    return parseAdminApiResponse<T>(r.ok, r.status, j);
  } catch (err) {
    return {
      ok: false,
      data: null,
      error:
        err instanceof Error && err.message
          ? err.message
          : "Network error — could not reach the server.",
    };
  }
}
