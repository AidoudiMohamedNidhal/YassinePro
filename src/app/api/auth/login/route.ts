import { NextResponse } from "next/server";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { readDb } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    const db = readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email && u.isActive);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Email ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    const partner =
      user.role === "partner" ? db.partners.find((p) => p.userId === user.id) : undefined;

    const session = {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      partnerId: partner?.id,
      partnerSlug: partner?.slug,
    };

    await setSessionCookie(session);
    return NextResponse.json({ user: session, partnerStatus: partner?.status });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
