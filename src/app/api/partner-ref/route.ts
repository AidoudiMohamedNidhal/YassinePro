import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { PARTNER_REF_COOKIE } from "@/lib/auth";
import { readDb } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const slug = String(body.slug || "").trim().toLowerCase();
    const db = readDb();
    const partner = db.partners.find((p) => p.slug === slug && p.status === "approved");
    if (!partner) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }
    const cookieStore = await cookies();
    cookieStore.set(PARTNER_REF_COOKIE, partner.slug, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14, // 14-day attribution window
    });
    return NextResponse.json({ ok: true, slug: partner.slug });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
