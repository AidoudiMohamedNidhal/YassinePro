"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Copy,
  Flame,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  Users,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { CodOrderForm } from "./OrderModal";
import { useLang } from "./LanguageContext";
import { t } from "@/lib/i18n";
import { formatTND } from "@/lib/tunisian-data";
import type { Category, Offer, Partner, PublicProduct } from "@/lib/types";

interface StorefrontViewProps {
  products: PublicProduct[];
  categories: Category[];
  offers: Offer[];
  partner?: Pick<Partner, "slug" | "storeName" | "bioFr" | "bioAr" | "city" | "themeConfig">;
}

export function StorefrontView({ products, categories, offers, partner }: StorefrontViewProps) {
  const { lang } = useLang();
  const text = t(lang);

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeProduct, setActiveProduct] = useState<PublicProduct | null>(null);
  const [copiedPromo, setCopiedPromo] = useState<string | null>(null);

  // Set partner attribution cookie when visiting a partner storefront
  useEffect(() => {
    if (partner?.slug) {
      fetch("/api/partner-ref", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: partner.slug }),
      }).catch(() => {});
    }
  }, [partner?.slug]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catOk = selectedCategory === "all" || p.categoryId === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const qOk =
        !q ||
        p.nameFr.toLowerCase().includes(q) ||
        p.nameAr.toLowerCase().includes(q) ||
        p.descriptionFr.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, selectedCategory, searchQuery]);

  function copyCode(code: string) {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopiedPromo(code);
    setTimeout(() => setCopiedPromo(null), 2000);
  }

  const whatsappNum = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "21650123456";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar partnerBadge={partner?.storeName} />

      {/* HERO SECTION */}
      {partner ? (
        <section className="relative overflow-hidden bg-slate-900 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(245,158,11,0.22),_transparent_50%),radial-gradient(circle_at_bottom_left,_rgba(16,185,129,0.2),_transparent_50%)]" />
          <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1 text-xs font-bold text-emerald-300">
              <BadgeCheck className="h-4 w-4" />
              {text.partnerStoreBanner} • kuzan.tn/{partner.slug}
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
              {partner.storeName}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
              {lang === "ar" ? partner.bioAr || text.partnerStoreSub : partner.bioFr || text.partnerStoreSub}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5">
                <Truck className="h-4 w-4 text-amber-400" />
                {lang === "ar" ? "توصيل 24-48 ساعة لـ 24 ولاية" : "Livraison 24-48h sur 24 gouvernorats"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5">
                <BadgeCheck className="h-4 w-4 text-emerald-400" />
                {lang === "ar" ? "الدفع عند الاستلام مضمون من KUZAN" : "Paiement à la livraison garanti par KUZAN"}
              </span>
            </div>
          </div>
        </section>
      ) : (
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,_rgba(245,158,11,0.25),_transparent_45%),radial-gradient(circle_at_10%_80%,_rgba(16,185,129,0.2),_transparent_45%)]" />
          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-18">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1 text-xs font-bold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                {text.heroBadge}
              </div>
              <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl leading-tight">
                {text.heroTitle}
              </h1>
              <p className="mt-4 text-sm text-slate-300 sm:text-lg leading-relaxed">
                {text.heroSubtitle}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#catalogue"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-amber-400 transition"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {text.heroCtaShop}
                </a>
                <Link
                  href="/partners/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur hover:bg-white/20 transition"
                >
                  <Users className="h-4 w-4 text-emerald-400" />
                  {text.heroCtaPartner}
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* OFFERS & FLASH PACKS STRIP */}
      {offers.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6">
          <div className="flex items-center gap-2 mb-3">
            <Flame className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-extrabold text-slate-900">{text.offersTitle}</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="flex flex-col justify-between rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-emerald-50/40 p-4 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-400">
                      <Tag className="h-3 w-3" />
                      {offer.type === "promo_code"
                        ? "CODE PROMO"
                        : offer.type === "flash_sale"
                          ? "VENTE FLASH"
                          : "PACK PROMO"}
                    </span>
                    {offer.promoCode && (
                      <button
                        type="button"
                        onClick={() => copyCode(offer.promoCode!)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-mono text-xs font-black text-amber-800 hover:bg-amber-50 cursor-pointer"
                      >
                        {copiedPromo === offer.promoCode ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {offer.promoCode}
                      </button>
                    )}
                  </div>
                  <h3 className="mt-2.5 text-sm font-extrabold text-slate-900">
                    {lang === "ar" ? offer.titleAr : offer.titleFr}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {lang === "ar" ? offer.descriptionAr : offer.descriptionFr}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CATALOGUE */}
      <main id="catalogue" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Categories */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-slate-900 text-amber-400 shadow"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              {text.allCategories}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  selectedCategory === cat.id
                    ? "bg-slate-900 text-amber-400 shadow"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {lang === "ar" ? cat.nameAr : cat.nameFr}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === "ar" ? "ابحث عن منتج..." : "Rechercher un produit..."}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 ps-9 pe-3.5 text-sm focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Product Grid */}
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const outOfStock = product.stockAvailable <= 0;
            const discountPct =
              product.compareAtPriceMillimes &&
              product.compareAtPriceMillimes > product.salePriceMillimes
                ? Math.round(
                    ((product.compareAtPriceMillimes - product.salePriceMillimes) /
                      product.compareAtPriceMillimes) *
                      100
                  )
                : null;

            return (
              <div
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-xl"
              >
                <Link
                  href={`/product/${product.slug}${partner ? `?ref=${partner.slug}` : ""}`}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100"
                >
                  <img
                    src={product.images[0]}
                    alt={lang === "ar" ? product.nameAr : product.nameFr}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
                    <span className="rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-sm">
                      {lang === "ar" ? product.categoryNameAr : product.categoryNameFr}
                    </span>
                    {discountPct && (
                      <span className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-extrabold text-white shadow-sm">
                        -{discountPct}%
                      </span>
                    )}
                  </div>
                  <div className="absolute end-3 top-3">
                    {outOfStock ? (
                      <span className="rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] font-bold text-rose-300">
                        {text.outOfStock}
                      </span>
                    ) : product.stockAvailable <= 10 ? (
                      <span className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950">
                        {text.lowStock} ({product.stockAvailable})
                      </span>
                    ) : (
                      <span className="rounded-lg bg-emerald-600/95 px-2.5 py-1 text-[11px] font-bold text-white">
                        {text.inStock}
                      </span>
                    )}
                  </div>
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <Link
                    href={`/product/${product.slug}${partner ? `?ref=${partner.slug}` : ""}`}
                    className="text-base font-extrabold text-slate-900 hover:text-amber-600 line-clamp-2"
                  >
                    {lang === "ar" ? product.nameAr : product.nameFr}
                  </Link>
                  <p className="mt-1.5 text-xs text-slate-500 line-clamp-2">
                    {lang === "ar" ? product.descriptionAr : product.descriptionFr}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-xl font-black text-slate-900">
                        {formatTND(product.salePriceMillimes, lang)}
                      </span>
                      {product.compareAtPriceMillimes && (
                        <span className="text-xs font-semibold text-slate-400 line-through">
                          {formatTND(product.compareAtPriceMillimes, lang)}
                        </span>
                      )}
                    </div>

                    <div className="mt-3.5 flex gap-2">
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => setActiveProduct(product)}
                        className="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-amber-400 hover:bg-slate-800 disabled:opacity-40 cursor-pointer transition"
                      >
                        {outOfStock ? text.outOfStock : text.orderNow}
                      </button>
                      <Link
                        href={`/product/${product.slug}${partner ? `?ref=${partner.slug}` : ""}`}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                        title={text.viewProduct}
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Partner Network Recruitment Banner (Only on Main Store) */}
        {!partner && (
          <section className="mt-14 overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950 p-7 sm:p-10 text-white shadow-xl">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                  <Users className="h-3.5 w-3.5" />
                  KUZAN PARTNERS — 0 DT d&apos;investissement
                </span>
                <h2 className="mt-3 text-2xl font-black sm:text-3xl">{text.partnerCtaTitle}</h2>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">{text.partnerCtaDesc}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  <Link
                    href="/mohamed"
                    className="rounded-lg bg-white/10 px-3 py-1.5 font-mono text-amber-300 hover:bg-white/20"
                  >
                    Demo: kuzan.tn/mohamed
                  </Link>
                  <Link
                    href="/sara"
                    className="rounded-lg bg-white/10 px-3 py-1.5 font-mono text-emerald-300 hover:bg-white/20"
                  >
                    Demo: kuzan.tn/sara
                  </Link>
                </div>
              </div>
              <Link
                href="/partners/register"
                className="shrink-0 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-emerald-400 transition"
              >
                {text.partnerCtaBtn}
              </Link>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6 text-xs text-slate-500">
          <div>© {new Date().getFullYear()} KUZAN STORE — {text.footerRights}</div>
          <div className="flex items-center gap-4">
            <Link href="/track" className="font-semibold hover:text-slate-900">
              {text.navTrack}
            </Link>
            <Link href="/partners/register" className="font-semibold hover:text-slate-900">
              {text.navBecomePartner}
            </Link>
            <a
              href={`https://wa.me/${whatsappNum}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Support
            </a>
          </div>
        </div>
      </footer>

      {/* COD Quick Order Modal */}
      {activeProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg">
            <CodOrderForm
              product={activeProduct}
              offers={offers}
              partnerSlug={partner?.slug}
              partnerStoreName={partner?.storeName}
              onClose={() => setActiveProduct(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
