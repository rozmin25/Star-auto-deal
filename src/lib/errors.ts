// Errors safe to show to customers. Anything else is logged and replaced by a generic message.
export class AppError extends Error {
  constructor(message: string, public status = 400, public code = "BAD_REQUEST") {
    super(message);
  }
}

// Validation failure carrying per-field messages for the form to display.
export class ValidationError extends AppError {
  constructor(public fieldErrors: Record<string, string>, message = "Please fix the highlighted fields.") {
    super(message, 400, "VALIDATION");
  }
}

export function toSafeError(err: unknown): { message: string; status: number } {
  if (err instanceof AppError) return { message: err.message, status: err.status };
  console.error("[server-error]", err); // full detail stays in server logs only
  return { message: "Something went wrong. Please try again later.", status: 500 };
}
