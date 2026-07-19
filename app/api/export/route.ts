import { getOptionalAppUser } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";
import { audit, getDatabase } from "@/lib/database";
import { buildExport } from "@/lib/export";
import { newId } from "@/lib/security";

export async function GET(request: Request) {
  try {
    const user = await getOptionalAppUser();
    if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
    const format = new URL(request.url).searchParams.get("format") ?? "json";
    if (!["json", "html", "markdown"].includes(format)) {
      return apiError(400, "BAD_REQUEST", "지원하지 않는 내보내기 형식입니다.");
    }
    const requestId = newId("export");
    const db = await getDatabase();
    await db
      .prepare(
        `INSERT INTO export_requests
         (id, user_id, status, format_version) VALUES (?, ?, 'PROCESSING', '1.0')`,
      )
      .bind(requestId, user.id)
      .run();
    const archive = await buildExport(user);
    await db
      .prepare(
        `UPDATE export_requests SET status = 'COMPLETED',
         completed_at = CURRENT_TIMESTAMP WHERE id = ?`,
      )
      .bind(requestId)
      .run();
    await audit(user.id, "DATA_EXPORTED", "ExportRequest", requestId, { format });
    const content =
      format === "html"
        ? archive.html
        : format === "markdown"
          ? archive.markdown
          : archive.json;
    const contentType =
      format === "html"
        ? "text/html; charset=utf-8"
        : format === "markdown"
          ? "text/markdown; charset=utf-8"
          : "application/json; charset=utf-8";
    const extension = format === "markdown" ? "md" : format;
    return new Response(content, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${archive.baseName}-archive.${extension}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
