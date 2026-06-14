import { handleUploadRequest } from "@/app/api/uploads/_shared";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handleUploadRequest(request, "MODEL_3D");
}
