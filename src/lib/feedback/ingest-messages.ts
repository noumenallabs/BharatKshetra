export interface IngestFeedbackInput {
  ok: boolean;
  status?: number;
  connector?: string;
  count?: number;
  networkError?: boolean;
}

export interface IngestFeedbackMessage {
  variant: "status" | "error";
  message: string;
}

/**
 * Maps ingest trigger outcomes to plain-language editorial feedback.
 * Never exposes raw HTTP status codes, stack traces, or internal job IDs.
 */
export function formatIngestFeedback(
  input: IngestFeedbackInput,
): IngestFeedbackMessage {
  const target = input.connector
    ? `the ${input.connector} connector`
    : "all active connectors";

  if (input.networkError) {
    return {
      variant: "error",
      message:
        "Could not reach the ingest service. Check your connection and try again.",
    };
  }

  if (input.ok) {
    if (typeof input.count === "number" && input.count > 1) {
      return {
        variant: "status",
        message: `Queued ${input.count} ingest jobs for ${target}. Progress will appear in Recent import jobs shortly.`,
      };
    }
    return {
      variant: "status",
      message: `Ingest job queued for ${target}. Progress will appear in Recent import jobs shortly.`,
    };
  }

  const status = input.status ?? 0;

  if (status === 401) {
    return {
      variant: "error",
      message:
        "Your admin session has expired. Sign in again before triggering ingest jobs.",
    };
  }

  if (status === 403) {
    return {
      variant: "error",
      message: "You do not have permission to trigger ingest jobs.",
    };
  }

  if (status === 429) {
    return {
      variant: "error",
      message:
        "Too many ingest runs were triggered recently. Wait a while before trying again.",
    };
  }

  if (status >= 400 && status < 500) {
    return {
      variant: "error",
      message:
        "This ingest request could not be accepted. Check the connector configuration and try again.",
    };
  }

  return {
    variant: "error",
    message:
      "The ingest service is temporarily unavailable. Please try again in a few minutes.",
  };
}

export const ERROR_BOUNDARY_HEADING_TE = "ఈ పేజీని లోడ్ చేయలేకపోయాము";
export const SAVED_CLEAR_TITLE_TE = "భద్రపరచిన ఆలయాలన్నింటినీ తొలగించాలా?";
export const TEMPLE_DRAWER_LOADING_TITLE_TE = "ఆలయ వివరాలు లోడ్ అవుతున్నాయి";
