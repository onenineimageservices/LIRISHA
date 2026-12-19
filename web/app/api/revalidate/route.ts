import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { clearStrictProbeCaches } from "@/lib/strict/strictContentGuard";
import { requireAdmin } from "@/app/api/_lib/security";

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;
  try {
    clearStrictProbeCaches();
    revalidateTag("cms");
    revalidatePath("/", "layout");
    return NextResponse.json({ revalidated: true });
  } catch (error) {
    console.error("[api/revalidate] Error:", error);
    return NextResponse.json(
      { revalidated: false, error: "Failed to revalidate" },
      { status: 500 }
    );
  }
}
