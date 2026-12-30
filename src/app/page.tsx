import React from "react";
import { readDb, toPublicProducts } from "@/lib/db";
import { StorefrontView } from "@/components/StorefrontView";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = readDb();
  const products = toPublicProducts(db);
  const categories = db.categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const offers = db.offers.filter((o) => o.isActive);

  return <StorefrontView products={products} categories={categories} offers={offers} />;
}
