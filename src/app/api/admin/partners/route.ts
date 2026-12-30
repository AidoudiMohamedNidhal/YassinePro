import { NextResponse } from "next/server";
import { canManagePartners, getSessionUser } from "@/lib/auth";
import { readDb, recordPayoutInDb, writeDb } from "@/lib/db";
import type { PartnerStatus } from "@/lib/types";

export async function PATCH(request: Request) {
  const session = await getSessionUser();
  if (!session || !canManagePartners(session.role)) {
    return NextResponse.json({ error: "Accès réservé à la direction." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const partnerId = String(body.partnerId || "");
    const status = body.status as PartnerStatus;
    const db = readDb();
    const partner = db.partners.find((p) => p.id === partnerId);
    if (!partner) {
      return NextResponse.json({ error: "Partenaire introuvable." }, { status: 404 });
    }

    partner.status = status;
    if (status === "approved" && !partner.approvedAt) {
      partner.approvedAt = new Date().toISOString();
    }
    writeDb(db);
    return NextResponse.json({ partner });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || !canManagePartners(session.role)) {
    return NextResponse.json({ error: "Accès réservé à la direction/finance." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const res = recordPayoutInDb({
      partnerId: String(body.partnerId || ""),
      amountMillimes: Math.round(Number(body.amountTnd || 0) * 1000),
      method: body.method || "D17",
      reference: String(body.reference || ""),
      note: body.note ? String(body.note) : undefined,
      paidByName: session.fullName,
    });

    if (res.error || !res.payout) {
      return NextResponse.json({ error: res.error || "Erreur paiement." }, { status: 400 });
    }
    return NextResponse.json({ payout: res.payout }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Données de paiement invalides." }, { status: 400 });
  }
}
