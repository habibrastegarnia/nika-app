import { NextResponse } from "next/server";

// Initial data must be provisioned through a reviewed, authenticated migration
// or operator workflow. This public endpoint must never create privileged users.
export async function POST() {
  return NextResponse.json(
    { error: "راه‌اندازی عمومی غیرفعال است؛ داده‌های اولیه باید از مسیر مدیریتی امن ایجاد شوند." },
    { status: 410 }
  );
}

export async function OPTIONS() {
  return new Response(null, { status: 204 });
}
