import { NextResponse } from "next/server";
import { canManageProducts, getSessionUser } from "@/lib/auth";
import { makeId, readDb, writeDb } from "@/lib/db";
import type { Product } from "@/lib/types";

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || !canManageProducts(session.role)) {
    return NextResponse.json({ error: "Accès non autorisé." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const db = readDb();

    const nameFr = String(body.nameFr || "").trim();
    const nameAr = String(body.nameAr || nameFr).trim();
    if (!nameFr) {
      return NextResponse.json({ error: "Nom du produit requis." }, { status: 400 });
    }

    const baseSlug = nameFr
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const product: Product = {
      id: makeId("prd"),
      sku: String(body.sku || `KZN-${Date.now().toString().slice(-5)}`).toUpperCase(),
      slug,
      categoryId: String(body.categoryId || db.categories[0]?.id || "cat_tech"),
      supplierId: String(body.supplierId || db.suppliers[0]?.id || "sup_atlas"),
      nameFr,
      nameAr,
      descriptionFr: String(body.descriptionFr || ""),
      descriptionAr: String(body.descriptionAr || ""),
      costPriceMillimes: Math.round(Number(body.costPriceTnd || 0) * 1000),
      salePriceMillimes: Math.round(Number(body.salePriceTnd || 0) * 1000),
      compareAtPriceMillimes: body.compareAtPriceTnd
        ? Math.round(Number(body.compareAtPriceTnd) * 1000)
        : undefined,
      commissionType: body.commissionType === "percent" ? "percent" : "fixed",
      commissionValue:
        body.commissionType === "percent"
          ? Math.round(Number(body.commissionValue || 10))
          : Math.round(Number(body.commissionValue || 15) * 1000),
      stockAvailable: Math.max(0, Math.floor(Number(body.stockAvailable || 0))),
      stockReserved: 0,
      images: [
        String(
          body.imageUrl ||
            "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80"
        ),
      ],
      adCreatives: [],
      isFeatured: Boolean(body.isFeatured),
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(product);
    writeDb(db);
    return NextResponse.json({ product }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Données produit invalides." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSessionUser();
  if (!session || !canManageProducts(session.role)) {
    return NextResponse.json({ error: "Accès non autorisé." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const db = readDb();
    const product = db.products.find((p) => p.id === body.id);
    if (!product) {
      return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
    }

    if (typeof body.stockAvailable === "number") {
      product.stockAvailable = Math.max(0, Math.floor(body.stockAvailable));
    }
    if (typeof body.salePriceTnd === "number") {
      product.salePriceMillimes = Math.round(body.salePriceTnd * 1000);
    }
    if (typeof body.costPriceTnd === "number") {
      product.costPriceMillimes = Math.round(body.costPriceTnd * 1000);
    }
    if (typeof body.commissionTnd === "number" && product.commissionType === "fixed") {
      product.commissionValue = Math.round(body.commissionTnd * 1000);
    }
    if (typeof body.isActive === "boolean") {
      product.isActive = body.isActive;
    }

    writeDb(db);
    return NextResponse.json({ product });
  } catch {
    return NextResponse.json({ error: "Erreur mise à jour produit." }, { status: 400 });
  }
}
