import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getSessionUser, isStaffRole } from "@/lib/auth";
import { getPartnerBalances, readDb } from "@/lib/db";
import { getGovernorate, ORDER_STATUS_META } from "@/lib/tunisian-data";

export async function GET() {
  const session = await getSessionUser();
  if (!session || !isStaffRole(session.role)) {
    return NextResponse.json({ error: "Accès non autorisé." }, { status: 403 });
  }

  const db = readDb();
  const wb = XLSX.utils.book_new();

  // Sheet 1: Commandes
  const ordersRows = db.orders.map((o) => ({
    "N° Commande": o.orderNumber,
    Date: new Date(o.createdAt).toLocaleString("fr-TN"),
    Statut: ORDER_STATUS_META[o.status].labelFr,
    Source: o.partnerSlug ? `Partenaire (${o.partnerSlug})` : "KUZAN Direct",
    Client: o.customerName,
    Téléphone: o.customerPhone,
    Gouvernorat: getGovernorate(o.governorateCode).nameFr,
    Ville: o.city,
    Adresse: o.address,
    Produits: o.items.map((i) => `${i.quantity}x ${i.productNameFr}`).join(" | "),
    "Sous-total (DT)": (o.subtotalMillimes / 1000).toFixed(3),
    "Livraison (DT)": (o.deliveryFeeMillimes / 1000).toFixed(3),
    "Total COD (DT)": (o.totalMillimes / 1000).toFixed(3),
    "Commission Partenaire (DT)": (o.partnerCommissionMillimes / 1000).toFixed(3),
    "Coût Achat (DT)": (o.costTotalMillimes / 1000).toFixed(3),
    "Profit Net (DT)": (o.netProfitMillimes / 1000).toFixed(3),
    "Raison Annulation/Retour": o.cancellationReason || "",
  }));
  const wsOrders = XLSX.utils.json_to_sheet(ordersRows);
  XLSX.utils.book_append_sheet(wb, wsOrders, "Commandes");

  // Sheet 2: Partenaires & Soldes
  const partnersRows = db.partners.map((p) => {
    const b = getPartnerBalances(db, p.id);
    return {
      Slug: `kuzan.tn/${p.slug}`,
      Boutique: p.storeName,
      Statut: p.status,
      Téléphone: p.phone,
      Ville: p.city,
      "Méthode Paiement": p.payoutMethod,
      "Compte/RIB": p.payoutAccount,
      "En attente (DT)": (b.pendingMillimes / 1000).toFixed(3),
      "Éligible Total (DT)": (b.eligibleMillimes / 1000).toFixed(3),
      "Payé (DT)": (b.paidMillimes / 1000).toFixed(3),
      "Reste à payer (DT)": (b.remainingMillimes / 1000).toFixed(3),
    };
  });
  const wsPartners = XLSX.utils.json_to_sheet(partnersRows);
  XLSX.utils.book_append_sheet(wb, wsPartners, "Partenaires");

  // Sheet 3: Stock & Produits
  const productsRows = db.products.map((p) => ({
    SKU: p.sku,
    Produit: p.nameFr,
    "Prix Achat (DT)": (p.costPriceMillimes / 1000).toFixed(3),
    "Prix Vente (DT)": (p.salePriceMillimes / 1000).toFixed(3),
    "Commission (DT ou %)":
      p.commissionType === "fixed"
        ? (p.commissionValue / 1000).toFixed(3) + " DT"
        : p.commissionValue + "%",
    "Stock Dispo": p.stockAvailable,
    "Stock Réservé": p.stockReserved,
    Actif: p.isActive ? "Oui" : "Non",
  }));
  const wsProducts = XLSX.utils.json_to_sheet(productsRows);
  XLSX.utils.book_append_sheet(wb, wsProducts, "Produits");

  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="KUZAN-Export-${new Date().toISOString().slice(0, 10)}.xlsx"`,
    },
  });
}
