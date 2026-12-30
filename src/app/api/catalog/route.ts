import { NextResponse } from "next/server";
import { readDb, toPublicProducts } from "@/lib/db";
import { TUNISIAN_GOVERNORATES } from "@/lib/tunisian-data";

export async function GET() {
  const db = readDb();
  return NextResponse.json({
    products: toPublicProducts(db),
    categories: db.categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    offers: db.offers.filter((o) => o.isActive),
    governorates: TUNISIAN_GOVERNORATES,
  });
}
