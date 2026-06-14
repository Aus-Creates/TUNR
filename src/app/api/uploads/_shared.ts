import { NextResponse } from "next/server";
import type { UploadType } from "@/lib/db/repositories/uploads.repository";
import { getCurrentUser } from "@/lib/auth/session";
import { processUpload, validateAdminUploadToken } from "@/lib/services/uploads.service";

function formMetadata(formData: FormData) {
  const metadata: Record<string, FormDataEntryValue> = {};
  for (const [key, value] of formData.entries()) {
    if (key !== "file") metadata[key] = value;
  }
  return metadata;
}

function isUploadFile(value: FormDataEntryValue | null): value is File {
  return Boolean(value && typeof value === "object" && "arrayBuffer" in value && "name" in value);
}

export async function handleUploadRequest(request: Request, uploadType: UploadType) {
  const user = await getCurrentUser();
  const devTokenOk = validateAdminUploadToken(request);
  if (!user && !devTokenOk) {
    return NextResponse.json({ error: "Sign in or provide the development admin token for upload validation." }, { status: 403 });
  }
  if (user && !["ADMIN", "MANUFACTURER", "SHOP"].includes(user.role)) {
    return NextResponse.json({ error: "Manufacturer, shop, or admin role required for uploads." }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!isUploadFile(file)) {
      return NextResponse.json({ error: "A file field is required." }, { status: 400 });
    }
    const upload = await processUpload(uploadType, file, formMetadata(formData), user?.id ?? null);
    return NextResponse.json({ upload }, { status: 201 });
  } catch (error) {
    console.error(`Failed to process ${uploadType} upload`, error);
    return NextResponse.json({ error: "Upload validation failed." }, { status: 400 });
  }
}
