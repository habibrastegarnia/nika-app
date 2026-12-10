import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/auth/session";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "http://localhost:3000",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Credentials": "true",
  Vary: "Origin",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(_request: NextRequest) {
  await destroySession();
  return NextResponse.json({ success: true }, { headers: CORS_HEADERS });
}
