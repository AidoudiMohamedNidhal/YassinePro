import { NextResponse } from "next/server";
import { registerPartnerInDb } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = registerPartnerInDb({
      fullName: String(body.fullName || ""),
      email: String(body.email || ""),
      password: String(body.password || ""),
      phone: String(body.phone || ""),
      city: String(body.city || ""),
      storeName: String(body.storeName || ""),
      slug: String(body.slug || ""),
      payoutMethod: body.payoutMethod || "D17",
      payoutAccount: String(body.payoutAccount || ""),
    });

    if (res.error || !res.partner) {
      return NextResponse.json({ error: res.error || "Erreur inscription." }, { status: 400 });
    }

    return NextResponse.json(
      {
        partner: {
          id: res.partner.id,
          slug: res.partner.slug,
          storeName: res.partner.storeName,
          status: res.partner.status,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Données invalides." }, { status: 400 });
  }
}
