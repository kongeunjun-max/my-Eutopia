import { env } from "cloudflare:workers";
import { getOptionalAppUser } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError, mutationGuard } from "@/lib/api";
import {
  audit,
  getDatabase,
  getEntryById,
  getMediaForEntry,
} from "@/lib/database";
import { newId, safeFilename, sha256 } from "@/lib/security";
import { mediaInputSchema } from "@/lib/validation";

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, readonly string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
};

export async function POST(request: Request) {
  const guard = mutationGuard(request);
  if (guard) return guard;
  try {
    const user = await getOptionalAppUser();
    if (!user) return apiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");
    const form = await request.formData();
    const file = form.get("file");
    const input = mediaInputSchema.parse({
      entryId: form.get("entryId"),
      altText: form.get("altText"),
    });
    if (!(file instanceof File)) {
      return apiError(400, "BAD_REQUEST", "업로드할 사진을 선택해주세요.");
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      return apiError(
        400,
        "BAD_REQUEST",
        "사진은 8MB 이하의 파일만 업로드할 수 있습니다.",
      );
    }
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const allowedExtensions = ALLOWED_TYPES[file.type];
    if (!allowedExtensions?.includes(extension)) {
      return apiError(
        400,
        "BAD_REQUEST",
        "JPEG, PNG, WebP 사진만 업로드할 수 있습니다.",
      );
    }
    const entry = await getEntryById(input.entryId);
    if (!entry || entry.authorUserId !== user.id || entry.deletedAt) {
      return apiError(404, "NOT_FOUND", "사진을 연결할 기록을 찾을 수 없습니다.");
    }
    const existing = await getMediaForEntry(entry.id);
    if (existing.length >= 6) {
      return apiError(409, "CONFLICT", "한 기록에는 사진을 최대 6장까지 올릴 수 있습니다.");
    }

    const bytes = await file.arrayBuffer();
    const checksum = await sha256(bytes);
    const id = newId("media");
    const storageKey = `private/${user.id}/${safeFilename(file.name)}`;
    const bucket = env.MEDIA as R2Bucket | undefined;
    if (!bucket) {
      return apiError(500, "INTERNAL_ERROR", "사진 저장소가 준비되지 않았습니다.");
    }
    await bucket.put(storageKey, bytes, {
      httpMetadata: { contentType: file.type },
      customMetadata: {
        ownerUserId: user.id,
        archiveEntryId: entry.id,
        checksum,
      },
    });
    const db = await getDatabase();
    await db
      .prepare(
        `INSERT INTO media_assets
         (id, owner_user_id, archive_entry_id, storage_key, original_filename,
          mime_type, byte_size, alt_text, checksum, upload_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'READY')`,
      )
      .bind(
        id,
        user.id,
        entry.id,
        storageKey,
        file.name.slice(0, 180),
        file.type,
        file.size,
        input.altText,
        checksum,
      )
      .run();
    await audit(user.id, "MEDIA_UPLOADED", "MediaAsset", id, {
      entryId: entry.id,
      mimeType: file.type,
      byteSize: file.size,
    });
    return apiSuccess({ media: { id, altText: input.altText } }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
