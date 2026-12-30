import React from "react";
import { notFound } from "next/navigation";
import { readDb, toPublicProducts } from "@/lib/db";
import { StorefrontView } from "@/components/StorefrontView";

export const dynamic = "force-dynamic";

export default async function PartnerStorefrontPage({
  params,
}: {
  params: Promise<{ partnerSlug: string }>;
}) {
  const { partnerSlug } = await params;
  const slug = partnerSlug.toLowerCase();
  const db = readDb();
  const partner = db.partners.find((p) => p.slug === slug && p.status === "approved");

  if (!partner) {
    notFound();
  }

  const products = toPublicProducts(db);
  const categories = db.categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const offers = db.offers.filter((o) => o.isActive);

  return (
    <StorefrontView
      products={products}
      categories={categories}
      offers={offers}
      partner={{
        slug: partner.slug,
        storeName: partner.storeName,
        bioFr: partner.bioFr,
        bioAr: partner.bioAr,
        city: partner.city,
        themeConfig: partner.themeConfig,
      }}
    />
  );
}
