import { ZodError } from "zod";
import { assertSameOrigin } from "./security";

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: unknown,
): Response {
  return Response.json(
    { ok: false, error: { code, message, details } },
    { status },
  );
}

export function apiSuccess<T>(data: T, status = 200): Response {
  return Response.json({ ok: true, data }, { status });
}

export function mutationGuard(request: Request): Response | null {
  if (!assertSameOrigin(request)) {
    return apiError(
      403,
      "FORBIDDEN",
      "요청 출처를 확인할 수 없습니다. 페이지를 새로고침한 뒤 다시 시도해주세요.",
    );
  }
  return null;
}

export function handleRouteError(error: unknown): Response {
  if (error instanceof ZodError) {
    return apiError(
      400,
      "BAD_REQUEST",
      "입력 내용을 다시 확인해주세요.",
      error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    );
  }
  const message =
    process.env.NODE_ENV === "development" && error instanceof Error
      ? error.message
      : "요청을 처리하지 못했습니다. 잠시 후 다시 시도해주세요.";
  return apiError(500, "INTERNAL_ERROR", message);
}
