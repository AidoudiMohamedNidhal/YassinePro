"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck, Truck } from "lucide-react";
import { Navbar } from "./Navbar";
import { CodOrderForm } from "./OrderModal";
import { useLang } from "./LanguageContext";
import { formatTND } from "@/lib/tunisian-data";
import type { Offer, PublicProduct } from "@/lib/types";

export function ProductDetailView({
  product,
  offers,
  partnerSlug,
  partnerStoreName,
}: {
  product: PublicProduct;
  offers: Offer[];
  partnerSlug?: string;
  partnerStoreName?: string;
}) {
  const { lang } = useLang();
  const [selectedImage, setSelectedImage] = useState(product.images[0] || "");

  useEffect(() => {
    if (partnerSlug) {
      fetch("/api/partner-ref", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: partnerSlug }),
      }).catch(() => {});
    }
  }, [partnerSlug]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar partnerBadge={partnerStoreName} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Link
          href={partnerSlug ? `/${partnerSlug}` : "/"}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {lang === "ar" ? "العودة إلى المتجر" : "Retour à la boutique"}
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Images & Details */}
          <div className="lg:col-span-6 space-y-4">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm aspect-square">
              <img
                src={selectedImage || product.images[0]}
                alt={lang === "ar" ? product.nameAr : product.nameFr}
                className="h-full w-full object-cover"
              />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-3">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={`h-20 w-20 overflow-hidden rounded-xl border-2 cursor-pointer ${
                      selectedImage === img ? "border-amber-500" : "border-slate-200"
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                  {lang === "ar" ? product.categoryNameAr : product.categoryNameFr}
                </span>
                <span className="font-mono text-xs text-slate-400">SKU: {product.sku}</span>
              </div>
              <h1 className="text-2xl font-black text-slate-900">
                {lang === "ar" ? product.nameAr : product.nameFr}
              </h1>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-black text-amber-600">
                  {formatTND(product.salePriceMillimes, lang)}
                </span>
                {product.compareAtPriceMillimes && (
                  <span className="text-base font-semibold text-slate-400 line-through">
                    {formatTND(product.compareAtPriceMillimes, lang)}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === "ar" ? product.descriptionAr : product.descriptionFr}
              </p>

              <div className="grid grid-cols-1 gap-2 pt-3 border-t border-slate-100 sm:grid-cols-3 text-xs font-semibold text-slate-700">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-amber-600" />
                  {lang === "ar" ? "توصيل 24-48 ساعة" : "Livraison 24-48h"}
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  {lang === "ar" ? "الدفع عند الاستلام" : "Paiement à la livraison"}
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-sky-600" />
                  {lang === "ar" ? `متوفر: ${product.stockAvailable} قطعة` : `En stock : ${product.stockAvailable}`}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Embedded Direct COD Checkout */}
          <div className="lg:col-span-6">
            <CodOrderForm
              product={product}
              offers={offers}
              partnerSlug={partnerSlug}
              partnerStoreName={partnerStoreName}
              embedded
            />
          </div>
        </div>
      </main>
    </div>
  );
}
