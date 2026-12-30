import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getPartnerBalances,
  getPartnerOrdersSafe,
  readDb,
  toPartnerProducts,
} from "@/lib/db";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "partner" || !session.partnerId) {
    return NextResponse.json({ error: "Accès réservé aux partenaires." }, { status: 403 });
  }

  const db = readDb();
  const partner = db.partners.find((p) => p.id === session.partnerId);
  if (!partner) {
    return NextResponse.json({ error: "Compte partenaire introuvable." }, { status: 404 });
  }

  const balances = getPartnerBalances(db, partner.id);
  const orders = getPartnerOrdersSafe(db, partner.id);
  const products = toPartnerProducts(db);
  const payouts = db.payouts
    .filter((p) => p.partnerId === partner.id)
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt));

  const offers = db.offers.filter((o) => o.isActive);

  const stats = {
    totalOrders: orders.length,
    confirmedOrders: orders.filter((o) =>
      ["confirmee", "transmise_fournisseur", "en_livraison"].includes(o.status)
    ).length,
    deliveredOrders: orders.filter((o) => ["livree", "paiement_recu"].includes(o.status)).length,
    cancelledOrders: orders.filter((o) =>
      ["annulee", "retournee", "pas_de_reponse"].includes(o.status)
    ).length,
  };

  return NextResponse.json({
    partner,
    balances,
    stats,
    orders,
    products,
    offers,
    payouts,
  });
}
