import { NextResponse } from "next/server";
import { canManageFinance, canManageProducts, getSessionUser } from "@/lib/auth";
import { makeId, readDb, writeDb } from "@/lib/db";

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = readDb();
    const resource = String(body.resource || "");

    if (resource === "expense") {
      if (!canManageFinance(session.role)) {
        return NextResponse.json({ error: "Accès finance requis." }, { status: 403 });
      }
      const expense = {
        id: makeId("exp"),
        category: body.category || "other",
        label: String(body.label || "Dépense"),
        amountMillimes: Math.round(Number(body.amountTnd || 0) * 1000),
        incurredOn: String(body.incurredOn || new Date().toISOString().slice(0, 10)),
        createdAt: new Date().toISOString(),
      };
      db.expenses.unshift(expense);
      writeDb(db);
      return NextResponse.json({ expense }, { status: 201 });
    }

    if (resource === "supplier") {
      if (!canManageProducts(session.role)) {
        return NextResponse.json({ error: "Accès stock requis." }, { status: 403 });
      }
      const supplier = {
        id: makeId("sup"),
        name: String(body.name || ""),
        contactName: String(body.contactName || ""),
        phone: String(body.phone || ""),
        city: String(body.city || ""),
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      db.suppliers.unshift(supplier);
      writeDb(db);
      return NextResponse.json({ supplier }, { status: 201 });
    }

    if (resource === "offer") {
      if (!canManageProducts(session.role)) {
        return NextResponse.json({ error: "Accès produits requis." }, { status: 403 });
      }
      const offer = {
        id: makeId("ofr"),
        type: body.type || "promo_code",
        titleFr: String(body.titleFr || ""),
        titleAr: String(body.titleAr || body.titleFr || ""),
        descriptionFr: String(body.descriptionFr || ""),
        descriptionAr: String(body.descriptionAr || ""),
        productId: body.productId || undefined,
        minQuantity: Math.max(1, Number(body.minQuantity || 1)),
        bundlePriceMillimes: body.bundlePriceTnd
          ? Math.round(Number(body.bundlePriceTnd) * 1000)
          : undefined,
        discountPercent: body.discountPercent ? Number(body.discountPercent) : undefined,
        promoCode: body.promoCode ? String(body.promoCode).toUpperCase() : undefined,
        partnerCommissionOverrideMillimes: body.partnerCommissionOverrideTnd
          ? Math.round(Number(body.partnerCommissionOverrideTnd) * 1000)
          : undefined,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      db.offers.unshift(offer);
      writeDb(db);
      return NextResponse.json({ offer }, { status: 201 });
    }

    return NextResponse.json({ error: "Ressource inconnue." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Données invalides." }, { status: 400 });
  }
}
