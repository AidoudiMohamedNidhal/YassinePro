"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Megaphone,
  Package,
  Share2,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLang } from "@/components/LanguageContext";
import { formatTND, getGovernorate, ORDER_STATUS_META } from "@/lib/tunisian-data";
import type { Offer, Partner, PartnerOrderView, PartnerProduct, Payout } from "@/lib/types";

interface PartnerDashboardData {
  partner: Partner;
  balances: {
    pendingMillimes: number;
    eligibleMillimes: number;
    paidMillimes: number;
    remainingMillimes: number;
    voidedMillimes: number;
  };
  stats: {
    totalOrders: number;
    confirmedOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
  };
  orders: PartnerOrderView[];
  products: PartnerProduct[];
  offers: Offer[];
  payouts: Payout[];
}

export default function PartnerDashboardPage() {
  const { lang } = useLang();
  const router = useRouter();
  const [data, setData] = useState<PartnerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"products" | "orders" | "payouts">("products");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [origin, setOrigin] = useState("https://kuzan.tn");

  useEffect(() => {
    setOrigin(window.location.origin);
    fetch("/api/partners/me")
      .then(async (r) => {
        if (!r.ok) {
          router.push("/login");
          return;
        }
        const json = await r.json();
        setData(json);
      })
      .finally(() => setLoading(false));
  }, [router]);

  function copyText(id: string, val: string) {
    navigator.clipboard.writeText(val).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-6xl p-10 text-center text-sm text-slate-500">
          {lang === "ar" ? "جاري تحميل فضاء الشريك..." : "Chargement de votre espace partenaire..."}
        </div>
      </div>
    );
  }

  const { partner, balances, stats, orders, products, payouts } = data;
  const liveStoreUrl = `${origin}/${partner.slug}`;
  const displayStoreUrl = `kuzan.tn/${partner.slug}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar partnerBadge={partner.storeName} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        {/* Partner Header & Store Link Card */}
        <div className="rounded-3xl bg-slate-900 p-6 sm:p-8 text-white shadow-xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  KUZAN PARTNERS
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    partner.status === "approved"
                      ? "bg-emerald-500 text-slate-950"
                      : partner.status === "pending"
                        ? "bg-amber-400 text-slate-950"
                        : "bg-rose-500 text-white"
                  }`}
                >
                  {partner.status === "approved"
                    ? lang === "ar"
                      ? "حساب مفعّل"
                      : "Compte Actif"
                    : partner.status === "pending"
                      ? lang === "ar"
                        ? "بانتظار موافقة الإدارة"
                        : "En attente de validation"
                      : partner.status}
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-black sm:text-3xl">{partner.storeName}</h1>
              <p className="mt-1 text-xs text-slate-400">
                {lang === "ar"
                  ? "شارك رابط متجرك أو رابط أي منتج على فيسبوك، إنستغرام، تيك توك وواتساب — كل طلبية تُسجّل باسمك تلقائياً."
                  : "Partagez votre lien sur Facebook, Instagram, TikTok & WhatsApp — chaque commande est attribuée automatiquement à votre compte."}
              </p>
            </div>

            {/* Store Link Box */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 lg:min-w-[360px]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                {lang === "ar" ? "رابط متجرك الشخصي" : "Votre lien boutique personnel"}
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl bg-slate-950/80 px-3.5 py-2.5 font-mono text-sm font-bold text-white">
                <span className="truncate">{displayStoreUrl}</span>
                <button
                  type="button"
                  onClick={() => copyText("store_link", liveStoreUrl)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  {copiedId === "store_link" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === "store_link" ? "Copié" : "Copier"}
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {partner.status === "approved" && (
                  <Link
                    href={`/${partner.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {lang === "ar" ? "زيارة متجري" : "Ouvrir ma boutique"}
                  </Link>
                )}
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Découvrez ma boutique ${partner.storeName} avec paiement à la livraison partout en Tunisie : ${liveStoreUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Financial KPIs (Ledger-derived) */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>{lang === "ar" ? "أرباح معلّقة" : "Commissions en attente"}</span>
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-black text-amber-600">
              {formatTND(balances.pendingMillimes, lang)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {lang === "ar" ? "تُصبح مستحقة عند تحصيل الدفع" : "Validées dès paiement reçu"}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
              <span>{lang === "ar" ? "الرصيد المستحق للسحب" : "Solde disponible (à retirer)"}</span>
              <Wallet className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-700">
              {formatTND(balances.remainingMillimes, lang)}
            </div>
            <div className="mt-1 text-[11px] text-emerald-700/80">
              {partner.payoutMethod} • {partner.payoutAccount || "Non configuré"}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>{lang === "ar" ? "إجمالي الأرباح المدفوعة" : "Total déjà payé"}</span>
              <Check className="h-4 w-4 text-sky-600" />
            </div>
            <div className="mt-2 text-2xl font-black text-slate-900">
              {formatTND(balances.paidMillimes, lang)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {payouts.length} {lang === "ar" ? "عملية سحب" : "paiement(s) reçu(s)"}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>{lang === "ar" ? "طلبيات متجرك" : "Commandes apportées"}</span>
              <ShoppingBag className="h-4 w-4 text-slate-700" />
            </div>
            <div className="mt-2 text-2xl font-black text-slate-900">{stats.totalOrders}</div>
            <div className="mt-1 flex flex-wrap gap-2 text-[11px]">
              <span className="font-bold text-emerald-700">{stats.deliveredOrders} livrées</span>
              <span className="text-slate-300">•</span>
              <span className="font-bold text-rose-600">{stats.cancelledOrders} annulées/retours</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {[
            { id: "products", labelFr: "Produits, Commissions & Pubs", labelAr: "المنتجات، العمولات والإعلانات", icon: Megaphone },
            { id: "orders", labelFr: `Mes Commandes (${orders.length})`, labelAr: `طلبياتي (${orders.length})`, icon: Package },
            { id: "payouts", labelFr: `Historique Retraits (${payouts.length})`, labelAr: `سجل السحوبات (${payouts.length})`, icon: Wallet },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as "products" | "orders" | "payouts")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition cursor-pointer ${
                  tab === item.id
                    ? "bg-slate-900 text-amber-400 shadow"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {lang === "ar" ? item.labelAr : item.labelFr}
              </button>
            );
          })}
        </div>

        {/* TAB 1: PRODUCTS + COMMISSIONS + AD CREATIVES */}
        {tab === "products" && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {products.map((p) => {
              const directProductLink = `${origin}/product/${p.slug}?ref=${partner.slug}`;
              return (
                <div
                  key={p.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col gap-4"
                >
                  <div className="flex gap-4">
                    <img
                      src={p.images[0]}
                      alt={p.nameFr}
                      className="h-24 w-24 shrink-0 rounded-xl object-cover bg-slate-100"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {lang === "ar" ? p.categoryNameAr : p.categoryNameFr}
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            p.stockAvailable > 0 ? "text-emerald-700" : "text-rose-600"
                          }`}
                        >
                          {p.stockAvailable > 0 ? `Stock: ${p.stockAvailable}` : "Rupture"}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-extrabold text-slate-900">
                        {lang === "ar" ? p.nameAr : p.nameFr}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <div className="text-xs text-slate-500">
                          {lang === "ar" ? "سعر البيع:" : "Prix client :"}{" "}
                          <strong className="text-slate-900">{formatTND(p.salePriceMillimes, lang)}</strong>
                        </div>
                        <div className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800">
                          {lang === "ar" ? "عمولتك:" : "Votre commission :"}{" "}
                          +{formatTND(p.calculatedUnitCommissionMillimes, lang)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Direct Product Share Link */}
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 border border-slate-200">
                    <span className="truncate font-mono text-[11px] text-slate-600">
                      {directProductLink}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(`link_${p.id}`, directProductLink)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-amber-400 hover:bg-slate-800 cursor-pointer"
                    >
                      {copiedId === `link_${p.id}` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedId === `link_${p.id}` ? "Copié" : "Lien produit"}
                    </button>
                  </div>

                  {/* Ready Ad Creatives */}
                  {p.adCreatives.length > 0 && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                        <ImageIcon className="h-3.5 w-3.5 text-amber-600" />
                        {lang === "ar" ? "مواد إعلانية جاهزة للنشر" : "Créatifs publicitaires prêts à poster"}
                      </div>
                      {p.adCreatives.map((ad) => (
                        <div key={ad.id} className="rounded-xl bg-amber-50/60 border border-amber-200/70 p-3 text-xs">
                          <div className="flex items-center justify-between gap-2 font-bold text-amber-950">
                            <span>{lang === "ar" ? ad.titleAr : ad.titleFr}</span>
                            <a
                              href={ad.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-amber-700 underline"
                            >
                              {lang === "ar" ? "تحميل الصورة" : "Ouvrir média"}
                            </a>
                          </div>
                          <p className="mt-1.5 text-slate-700 italic">
                            &ldquo;{lang === "ar" ? ad.captionAr : ad.captionFr}&rdquo;
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                `ad_${ad.id}`,
                                `${lang === "ar" ? ad.captionAr : ad.captionFr}\n👉 ${directProductLink}`
                              )
                            }
                            className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white border border-amber-300 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                          >
                            {copiedId === `ad_${ad.id}` ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                            {lang === "ar" ? "نسخ النص + رابطك" : "Copier texte + mon lien"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: PARTNER ORDERS (PRIVACY PROTECTED) */}
        {tab === "orders" && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-start font-bold">Commande</th>
                  <th className="px-4 py-3 text-start font-bold">Client (Masqué)</th>
                  <th className="px-4 py-3 text-start font-bold">Produits</th>
                  <th className="px-4 py-3 text-start font-bold">Statut</th>
                  <th className="px-4 py-3 text-start font-bold">Commission</th>
                  <th className="px-4 py-3 text-start font-bold">État Gain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const meta = ORDER_STATUS_META[o.status];
                  const gov = getGovernorate(o.governorateCode);
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-slate-900">{o.orderNumber}</div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(o.createdAt).toLocaleDateString("fr-TN")}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{o.customerFirstName}</div>
                        <div className="text-[11px] text-slate-500">
                          {o.customerPhoneMasked} • {lang === "ar" ? gov.nameAr : gov.nameFr}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">{o.itemsSummary}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.colorClass}`}>
                          {lang === "ar" ? meta.labelAr : meta.labelFr}
                        </span>
                        {o.cancellationReason && (
                          <div className="mt-1 text-[10px] text-rose-600">{o.cancellationReason}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-black text-slate-900">
                        {formatTND(o.partnerCommissionMillimes, lang)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                            o.commissionState === "eligible"
                              ? "bg-emerald-100 text-emerald-800"
                              : o.commissionState === "voided"
                                ? "bg-rose-100 text-rose-700 line-through"
                                : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {o.commissionState === "eligible"
                            ? lang === "ar"
                              ? "مستحقة"
                              : "Acquise"
                            : o.commissionState === "voided"
                              ? lang === "ar"
                                ? "ملغاة"
                                : "Annulée"
                              : lang === "ar"
                                ? "معلّقة"
                                : "En attente"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                      {lang === "ar"
                        ? "لا توجد طلبيات بعد — شارك رابطك للبدء!"
                        : "Aucune commande pour le moment — partagez votre lien pour démarrer !"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: PAYOUTS HISTORY */}
        {tab === "payouts" && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-start font-bold">Date</th>
                  <th className="px-4 py-3 text-start font-bold">Méthode</th>
                  <th className="px-4 py-3 text-start font-bold">Référence</th>
                  <th className="px-4 py-3 text-start font-bold">Montant</th>
                  <th className="px-4 py-3 text-start font-bold">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payouts.map((pay) => (
                  <tr key={pay.id}>
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(pay.paidAt).toLocaleDateString("fr-TN")}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{pay.method}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{pay.reference}</td>
                    <td className="px-4 py-3 font-black text-emerald-700">
                      +{formatTND(pay.amountMillimes, lang)}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{pay.note || "—"}</td>
                  </tr>
                ))}
                {payouts.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                      {lang === "ar" ? "لا توجد عمليات سحب مسجلة بعد." : "Aucun retrait enregistré pour l'instant."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
