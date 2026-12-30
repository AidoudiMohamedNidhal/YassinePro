import React from "react";
import { notFound } from "next/navigation";
import { readDb, toPublicProducts } from "@/lib/db";
import { ProductDetailView } from "@/components/ProductDetailView";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const { slug } = await params;
  const { ref } = await searchParams;
  const db = readDb();
  const products = toPublicProducts(db);
  const product = products.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  const partner = ref
    ? db.partners.find((p) => p.slug === ref.toLowerCase() && p.status === "approved")
    : undefined;

  return (
    <ProductDetailView
      product={product}
      offers={db.offers.filter((o) => o.isActive)}
      partnerSlug={partner?.slug}
      partnerStoreName={partner?.storeName}
    />
  );
}
