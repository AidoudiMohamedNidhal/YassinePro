"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  Download,
  ExternalLink,
  MessageCircle,
  Plus,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Tag,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLang } from "@/components/LanguageContext";
import {
  CANCELLATION_REASONS,
  formatTND,
  getGovernorate,
  ORDER_STATUS_META,
} from "@/lib/tunisian-data";
import type {
  Category,
  Expense,
  Offer,
  Order,
  OrderStatus,
  Partner,
  Payout,
  Product,
  SessionUser,
  Supplier,
} from "@/lib/types";

type PartnerWithBalances = Partner & {
  ownerName: string;
  email: string;
  ordersCount: number;
  balances: {
    pendingMillimes: number;
    eligibleMillimes: number;
    paidMillimes: number;
    remainingMillimes: number;
  };
};

interface AdminOverviewData {
  session: SessionUser;
  financeAllowed: boolean;
  analytics: {
    totalOrders: number;
    newOrdersCount: number;
    paidOrdersCount: number;
    cancelledOrReturnedCount: number;
    deliveryRate: number;
    realizedRevenueMillimes: number;
    pipelineRevenueMillimes: number;
    realizedCommissionsMillimes: number;
    totalExpensesMillimes: number;
    netRealizedProfitMillimes: number;
    pendingPartnersCount: number;
    approvedPartnersCount: number;
    topProducts: { productId: string; nameFr: string; units: number; revenueMillimes: number }[];
    topPartners: {
      partnerId: string;
      slug: string;
      storeName: string;
      status: string;
      totalOrders: number;
      deliveredOrders: number;
      eligibleMillimes: number;
      remainingMillimes: number;
    }[];
  };
  orders: Order[];
  products: Product[];
  categories: Category[];
  suppliers: Supplier[];
  partners: PartnerWithBalances[];
  offers: Offer[];
  payouts: Payout[];
  expenses: Expense[];
  staff: { id: string; email: string; fullName: string; role: string; phone: string }[];
}

const ALL_STATUSES: OrderStatus[] = [
  "nouvelle_commande",
  "a_confirmer",
  "confirmee",
  "transmise_fournisseur",
  "en_livraison",
  "livree",
  "paiement_recu",
  "pas_de_reponse",
  "annulee",
  "retournee",
];

export default function AdminDashboardPage() {
  const { lang } = useLang();
  const router = useRouter();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"orders" | "partners" | "products" | "offers" | "finance">("orders");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [toast, setToast] = useState<string | null>(null);

  // New Product form
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [npNameFr, setNpNameFr] = useState("");
  const [npNameAr, setNpNameAr] = useState("");
  const [npCost, setNpCost] = useState("60");
  const [npSale, setNpSale] = useState("119");
  const [npComm, setNpComm] = useState("15");
  const [npStock, setNpStock] = useState("30");
  const [npCat, setNpCat] = useState("");
  const [npSup, setNpSup] = useState("");

  // Payout form
  const [payoutPartnerId, setPayoutPartnerId] = useState("");
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutMethod, setPayoutMethod] = useState<"D17" | "Virement bancaire" | "Espèces">("D17");
  const [payoutRef, setPayoutRef] = useState("");

  // Expense form
  const [expLabel, setExpLabel] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expCategory, setExpCategory] = useState("ads");

  // New Offer form
  const [offTitleFr, setOffTitleFr] = useState("");
  const [offCode, setOffCode] = useState("");
  const [offDiscount, setOffDiscount] = useState("15");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (!res.ok) {
      router.push("/login");
      return;
    }
    const json = (await res.json()) as AdminOverviewData;
    setData(json);
    if (!npCat && json.categories[0]) setNpCat(json.categories[0].id);
    if (!npSup && json.suppliers[0]) setNpSup(json.suppliers[0].id);
    setLoading(false);
  }, [router, npCat, npSup]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleOrderStatusChange(orderId: string, newStatus: OrderStatus) {
    let cancellationReason: string | undefined;
    if (newStatus === "annulee" || newStatus === "retournee") {
      const reason = window.prompt(
        `Raison (${CANCELLATION_REASONS.map((r) => r.fr).join(" / ")}) :`,
        CANCELLATION_REASONS[0].fr
      );
      if (reason === null) return;
      cancellationReason = reason;
    }
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus, cancellationReason }),
    });
    if (res.ok) {
      showToast(`Statut mis à jour → ${ORDER_STATUS_META[newStatus].labelFr}`);
      loadOverview();
    }
  }

  async function handlePartnerStatus(partnerId: string, status: "approved" | "suspended" | "rejected") {
    const res = await fetch("/api/admin/partners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partnerId, status }),
    });
    if (res.ok) {
      showToast(`Partenaire mis à jour (${status})`);
      loadOverview();
    }
  }

  async function handleRecordPayout(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/partners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerId: payoutPartnerId,
        amountTnd: Number(payoutAmount),
        method: payoutMethod,
        reference: payoutRef,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Erreur paiement");
    } else {
      showToast("Paiement partenaire enregistré et solde mis à jour !");
      setPayoutAmount("");
      setPayoutRef("");
      loadOverview();
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nameFr: npNameFr,
        nameAr: npNameAr || npNameFr,
        costPriceTnd: Number(npCost),
        salePriceTnd: Number(npSale),
        commissionType: "fixed",
        commissionValue: Number(npComm),
        stockAvailable: Number(npStock),
        categoryId: npCat,
        supplierId: npSup,
      }),
    });
    if (res.ok) {
      showToast("Nouveau produit ajouté au catalogue !");
      setNpNameFr("");
      setNpNameAr("");
      setShowNewProduct(false);
      loadOverview();
    }
  }

  async function handleQuickStockAdjust(product: Product, delta: number) {
    const nextStock = Math.max(0, product.stockAvailable + delta);
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: product.id, stockAvailable: nextStock }),
    });
    if (res.ok) {
      showToast(`Stock ${product.sku} → ${nextStock}`);
      loadOverview();
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resource: "expense",
        category: expCategory,
        label: expLabel,
        amountTnd: Number(expAmount),
      }),
    });
    if (res.ok) {
      showToast("Dépense enregistrée !");
      setExpLabel("");
      setExpAmount("");
      loadOverview();
    }
  }

  async function handleAddOffer(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resource: "offer",
        type: "promo_code",
        titleFr: offTitleFr,
        titleAr: offTitleFr,
        promoCode: offCode,
        discountPercent: Number(offDiscount),
      }),
    });
    if (res.ok) {
      showToast("Offre promo ajoutée !");
      setOffTitleFr("");
      setOffCode("");
      loadOverview();
    }
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="p-10 text-center text-sm text-slate-500">Chargement KUZAN ADMIN...</div>
      </div>
    );
  }

  const { session, financeAllowed, analytics, orders, products, suppliers, partners, offers, expenses, staff } = data;
  const filteredOrders =
    statusFilter === "all" ? orders : orders.filter((o) => o.status === statusFilter);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      {toast && (
        <div className="fixed bottom-5 end-5 z-50 rounded-xl bg-slate-900 px-4 py-3 text-xs font-extrabold text-amber-400 shadow-2xl border border-amber-500/30">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 space-y-6">
        {/* Top Admin Header */}
        <div className="flex flex-col gap-4 rounded-3xl bg-slate-950 p-6 text-white shadow-xl sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
              <ShieldCheck className="h-4 w-4" />
              KUZAN ADMIN • {session.fullName} ({session.role})
            </div>
            <h1 className="mt-2 text-2xl font-black">
              {lang === "ar" ? "لوحة الإدارة المركزية" : "Centre de Contrôle KUZAN"}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="/api/admin/export"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-500 shadow"
            >
              <Download className="h-4 w-4" />
              {lang === "ar" ? "تصدير Excel (.xlsx)" : "Exporter Excel (.xlsx)"}
            </a>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-[11px] font-bold text-slate-500">Commandes totales</div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">{analytics.totalOrders}</div>
            <div className="mt-1 text-[11px] font-semibold text-sky-700">
              {analytics.newOrdersCount} nouvelle(s) • Taux livr: {analytics.deliveryRate}%
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-[11px] font-bold text-slate-500">CA Encaissé (Paiement reçu)</div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">
              {formatTND(analytics.realizedRevenueMillimes, lang)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              Pipeline actif: {formatTND(analytics.pipelineRevenueMillimes, lang)}
            </div>
          </div>

          {financeAllowed && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
              <div className="text-[11px] font-bold text-emerald-800">Profit Net Réel</div>
              <div className="mt-1.5 text-2xl font-black text-emerald-700">
                {formatTND(analytics.netRealizedProfitMillimes, lang)}
              </div>
              <div className="mt-1 text-[11px] text-emerald-700/80">
                Après achats, commissions & dépenses
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-[11px] font-bold text-slate-500">Partenaires Actifs</div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">
              {analytics.approvedPartnersCount}
            </div>
            <div className="mt-1 text-[11px] font-bold text-amber-600">
              {analytics.pendingPartnersCount} en attente d&apos;approbation
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-[11px] font-bold text-slate-500">Annulées / Retournées</div>
            <div className="mt-1.5 text-2xl font-black text-rose-600">
              {analytics.cancelledOrReturnedCount}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">Protection Anti-Faux COD active</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {[
            { id: "orders", label: `Commandes (${orders.length})`, icon: ShoppingCart },
            { id: "partners", label: `Partenaires & Paiements (${partners.length})`, icon: Users },
            { id: "products", label: `Produits & Stock (${products.length})`, icon: Boxes },
            { id: "offers", label: `Offres & Packs (${offers.length})`, icon: Tag },
            ...(financeAllowed ? [{ id: "finance", label: "Finances, Dépenses & Classements", icon: BarChart3 }] : []),
          ].map((tItem) => {
            const Icon = tItem.icon;
            return (
              <button
                key={tItem.id}
                type="button"
                onClick={() => setTab(tItem.id as typeof tab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition cursor-pointer ${
                  tab === tItem.id
                    ? "bg-slate-900 text-amber-400 shadow"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tItem.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: ORDERS & ANTI-FAKE COD SHIELD */}
        {tab === "orders" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  statusFilter === "all" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"
                }`}
              >
                Toutes ({orders.length})
              </button>
              {ALL_STATUSES.map((st) => {
                const count = orders.filter((o) => o.status === st).length;
                if (count === 0) return null;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      statusFilter === st ? "bg-amber-500 text-slate-950" : "bg-white border border-slate-200 text-slate-600"
                    }`}
                  >
                    {ORDER_STATUS_META[st].labelFr} ({count})
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const meta = ORDER_STATUS_META[order.status];
                const gov = getGovernorate(order.governorateCode);
                const waConfirmMsg = encodeURIComponent(
                  `Bonjour ${order.customerName}, c'est l'équipe KUZAN STORE 🇹🇳. Nous confirmons votre commande ${order.orderNumber} (${order.items.map((i) => `${i.quantity}x ${i.productNameFr}`).join(", ")}) vers ${gov.nameFr} - ${order.city}. Total à la livraison : ${formatTND(order.totalMillimes)}. Merci de répondre OUI pour expédier.`
                );

                return (
                  <div
                    key={order.id}
                    className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-sm ${
                      order.riskFlags.length > 0 ? "border-rose-300 ring-1 ring-rose-200" : "border-slate-200"
                    }`}
                  >
                    {/* Risk Alerts Banner */}
                    {order.riskFlags.length > 0 && (
                      <div className="mb-3 space-y-1">
                        {order.riskFlags.map((flag, i) => (
                          <div
                            key={i}
                            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold ${
                              flag.severity === "danger"
                                ? "bg-rose-100 text-rose-900"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            {lang === "ar" ? flag.messageAr : flag.messageFr}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-black text-slate-900">
                            {order.orderNumber}
                          </span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${meta.colorClass}`}>
                            {meta.labelFr}
                          </span>
                          {order.partnerSlug ? (
                            <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                              Partenaire: {order.partnerSlug} (+{formatTND(order.partnerCommissionMillimes)})
                            </span>
                          ) : (
                            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                              Vente Directe
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">
                            {new Date(order.createdAt).toLocaleString("fr-TN")}
                          </span>
                        </div>

                        <div className="text-xs text-slate-700">
                          <strong>{order.customerName}</strong> •{" "}
                          <span className="font-mono font-bold text-slate-900">{order.customerPhone}</span> •{" "}
                          {gov.nameFr} ({order.city}) — {order.address}
                        </div>

                        <div className="text-xs text-slate-600">
                          {order.items.map((i) => `${i.quantity}x ${i.productNameFr}`).join(" + ")}{" "}
                          <span className="mx-1 text-slate-300">|</span>
                          <strong>COD: {formatTND(order.totalMillimes)}</strong>{" "}
                          <span className="text-[11px] text-slate-400">
                            (Livr. {formatTND(order.deliveryFeeMillimes)})
                          </span>
                          {financeAllowed && (
                            <span className="ms-2 font-bold text-emerald-700">
                              Profit net: {formatTND(order.netProfitMillimes)}
                            </span>
                          )}
                        </div>
                        {order.cancellationReason && (
                          <div className="text-[11px] font-bold text-rose-600">
                            Raison : {order.cancellationReason}
                          </div>
                        )}
                      </div>

                      {/* Order Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <a
                          href={`https://wa.me/216${order.customerPhoneNormalized}?text=${waConfirmMsg}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Confirmer WA
                        </a>

                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                          }
                          className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:border-amber-500 focus:outline-none"
                        >
                          {ALL_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_META[st].labelFr}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: PARTNERS & PAYOUTS */}
        {tab === "partners" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-3">
              {partners.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-black text-slate-900">{p.storeName}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                            p.status === "approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : p.status === "pending"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {p.ownerName} • {p.phone} • {p.city} •{" "}
                        <Link href={`/${p.slug}`} className="font-mono font-bold text-amber-700 hover:underline">
                          kuzan.tn/{p.slug} <ExternalLink className="inline h-3 w-3" />
                        </Link>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        Retrait : {p.payoutMethod} ({p.payoutAccount || "—"})
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {p.status !== "approved" && (
                        <button
                          type="button"
                          onClick={() => handlePartnerStatus(p.id, "approved")}
                          className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Approuver
                        </button>
                      )}
                      {p.status === "approved" && (
                        <button
                          type="button"
                          onClick={() => handlePartnerStatus(p.id, "suspended")}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          Suspendre
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500">En attente</div>
                      <div className="font-extrabold text-amber-600">{formatTND(p.balances.pendingMillimes)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Éligible total</div>
                      <div className="font-extrabold text-slate-800">{formatTND(p.balances.eligibleMillimes)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Déjà payé</div>
                      <div className="font-extrabold text-sky-700">{formatTND(p.balances.paidMillimes)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Reste à payer</div>
                      <div className="font-black text-emerald-700">{formatTND(p.balances.remainingMillimes)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Record Payout Panel */}
            {financeAllowed && (
              <div className="lg:col-span-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-2 text-sm font-black text-slate-900">
                    <Wallet className="h-4 w-4 text-emerald-600" />
                    Enregistrer un paiement Partenaire
                  </div>
                  <form onSubmit={handleRecordPayout} className="mt-4 space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Partenaire</label>
                      <select
                        required
                        value={payoutPartnerId}
                        onChange={(e) => setPayoutPartnerId(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                      >
                        <option value="">Choisir un partenaire...</option>
                        {partners.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.storeName} (Reste: {formatTND(p.balances.remainingMillimes)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Montant (DT)</label>
                      <input
                        required
                        type="number"
                        step="0.5"
                        min="1"
                        value={payoutAmount}
                        onChange={(e) => setPayoutAmount(e.target.value)}
                        placeholder="Ex: 33"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Méthode</label>
                      <select
                        value={payoutMethod}
                        onChange={(e) => setPayoutMethod(e.target.value as typeof payoutMethod)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="D17">D17</option>
                        <option value="Virement bancaire">Virement bancaire</option>
                        <option value="Espèces">Espèces</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Référence / Reçu</label>
                      <input
                        required
                        value={payoutRef}
                        onChange={(e) => setPayoutRef(e.target.value)}
                        placeholder="D17-2026-8841"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold text-amber-400 hover:bg-slate-800 cursor-pointer"
                    >
                      Valider le paiement
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PRODUCTS, STOCK & SUPPLIERS */}
        {tab === "products" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-black text-slate-900">Catalogue & Stock Multi-Fournisseurs</h2>
              <button
                type="button"
                onClick={() => setShowNewProduct(!showNewProduct)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-amber-400 hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Nouveau produit
              </button>
            </div>

            {showNewProduct && (
              <form
                onSubmit={handleCreateProduct}
                className="grid grid-cols-1 gap-3 rounded-2xl border border-amber-200 bg-amber-50/50 p-5 sm:grid-cols-4"
              >
                <input
                  required
                  value={npNameFr}
                  onChange={(e) => setNpNameFr(e.target.value)}
                  placeholder="Nom (FR) *"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  value={npNameAr}
                  onChange={(e) => setNpNameAr(e.target.value)}
                  placeholder="الاسم بالعربية"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  type="number"
                  value={npCost}
                  onChange={(e) => setNpCost(e.target.value)}
                  placeholder="Prix Achat (DT)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  type="number"
                  value={npSale}
                  onChange={(e) => setNpSale(e.target.value)}
                  placeholder="Prix Vente (DT)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  type="number"
                  value={npComm}
                  onChange={(e) => setNpComm(e.target.value)}
                  placeholder="Commission Partenaire (DT)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  type="number"
                  value={npStock}
                  onChange={(e) => setNpStock(e.target.value)}
                  placeholder="Stock initial"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <select
                  value={npSup}
                  onChange={(e) => setNpSup(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      Fournisseur: {s.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Enregistrer produit
                </button>
              </form>
            )}

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-start text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 text-start font-bold">Produit / SKU</th>
                    <th className="px-4 py-3 text-start font-bold">Fournisseur</th>
                    {financeAllowed && <th className="px-4 py-3 text-start font-bold">Achat</th>}
                    <th className="px-4 py-3 text-start font-bold">Vente</th>
                    <th className="px-4 py-3 text-start font-bold">Commission</th>
                    <th className="px-4 py-3 text-start font-bold">Stock (Dispo / Réservé)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => {
                    const sup = suppliers.find((s) => s.id === p.supplierId);
                    return (
                      <tr key={p.id}>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{p.nameFr}</div>
                          <div className="font-mono text-[10px] text-slate-400">{p.sku}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{sup?.name || "—"}</td>
                        {financeAllowed && (
                          <td className="px-4 py-3 font-semibold text-slate-500">
                            {formatTND(p.costPriceMillimes)}
                          </td>
                        )}
                        <td className="px-4 py-3 font-black text-slate-900">
                          {formatTND(p.salePriceMillimes)}
                        </td>
                        <td className="px-4 py-3 font-bold text-emerald-700">
                          {p.commissionType === "fixed"
                            ? formatTND(p.commissionValue)
                            : `${p.commissionValue}%`}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleQuickStockAdjust(p, -1)}
                              className="h-6 w-6 rounded bg-slate-100 font-bold hover:bg-slate-200 cursor-pointer"
                            >
                              -
                            </button>
                            <span className="font-extrabold text-slate-900">{p.stockAvailable}</span>
                            <button
                              type="button"
                              onClick={() => handleQuickStockAdjust(p, 5)}
                              className="h-6 px-1.5 rounded bg-slate-100 font-bold hover:bg-slate-200 cursor-pointer"
                            >
                              +5
                            </button>
                            <span className="text-[10px] text-amber-700">
                              (Rés: {p.stockReserved})
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: OFFERS & PROMOS */}
        {tab === "offers" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-3">
              {offers.map((o) => (
                <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-900">
                      {o.type}
                    </span>
                    <h3 className="mt-1 text-sm font-extrabold text-slate-900">{o.titleFr}</h3>
                    <p className="text-xs text-slate-500">{o.descriptionFr}</p>
                    {o.partnerCommissionOverrideMillimes && (
                      <div className="mt-1 text-xs font-bold text-emerald-700">
                        Commission spéciale partenaire : {formatTND(o.partnerCommissionOverrideMillimes)}
                      </div>
                    )}
                  </div>
                  {o.promoCode && (
                    <span className="rounded-xl bg-slate-900 px-3 py-1.5 font-mono text-xs font-black text-amber-400">
                      {o.promoCode} (-{o.discountPercent}%)
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-black text-slate-900">Créer un Code Promo</h3>
                <form onSubmit={handleAddOffer} className="mt-3 space-y-3">
                  <input
                    required
                    value={offTitleFr}
                    onChange={(e) => setOffTitleFr(e.target.value)}
                    placeholder="Titre (ex: Promo Ramadan -15%)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    value={offCode}
                    onChange={(e) => setOffCode(e.target.value)}
                    placeholder="CODE (ex: RAMADAN15)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs uppercase font-mono"
                  />
                  <input
                    required
                    type="number"
                    min="5"
                    max="60"
                    value={offDiscount}
                    onChange={(e) => setOffDiscount(e.target.value)}
                    placeholder="Remise %"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold text-amber-400 cursor-pointer"
                  >
                    Activer le code promo
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: FINANCE, EXPENSES, RANKINGS & STAFF */}
        {tab === "finance" && financeAllowed && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Top Products & Top Partners */}
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-sm font-black text-slate-900">
                  <TrendingUp className="h-4 w-4 text-amber-600" />
                  Top Produits (Ventes actives)
                </div>
                <div className="mt-3 space-y-2.5">
                  {analytics.topProducts.map((tp, idx) => (
                    <div key={tp.productId} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                      <div className="font-bold text-slate-800">
                        #{idx + 1} {tp.nameFr}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">{tp.units} vendus</span>
                        <span className="font-black text-slate-900">{formatTND(tp.revenueMillimes)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-sm font-black text-slate-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Classement des Meilleurs Partenaires
                </div>
                <div className="mt-3 space-y-2.5">
                  {analytics.topPartners.map((tp, idx) => (
                    <div key={tp.partnerId} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                      <div>
                        <span className="font-black text-slate-900">#{idx + 1} {tp.storeName}</span>{" "}
                        <span className="font-mono text-[11px] text-slate-400">/{tp.slug}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-600">{tp.deliveredOrders}/{tp.totalOrders} livrées</span>
                        <span className="font-black text-emerald-700">{formatTND(tp.eligibleMillimes)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-sm font-black text-slate-900">Comptes Administratifs & Permissions</div>
                <div className="mt-3 space-y-2 text-xs">
                  {staff.map((st) => (
                    <div key={st.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2">
                      <div>
                        <strong>{st.fullName}</strong> <span className="text-slate-400">({st.email})</span>
                      </div>
                      <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                        {st.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Expenses */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-sm font-black text-slate-900">
                  <Receipt className="h-4 w-4 text-rose-600" />
                  Dépenses ({formatTND(analytics.totalExpensesMillimes)})
                </div>
                <form onSubmit={handleAddExpense} className="mt-3 space-y-2.5">
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="ads">Publicité / Ads</option>
                    <option value="delivery_loss">Frais retour livraison</option>
                    <option value="packaging">Emballage & Logistique</option>
                    <option value="software">Hébergement & Outils</option>
                    <option value="salaries">Équipe & Salaires</option>
                    <option value="other">Autre</option>
                  </select>
                  <input
                    required
                    value={expLabel}
                    onChange={(e) => setExpLabel(e.target.value)}
                    placeholder="Libellé de la dépense"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    type="number"
                    step="0.5"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="Montant (DT)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold text-amber-400 cursor-pointer"
                  >
                    Ajouter la dépense
                  </button>
                </form>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  {expenses.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-slate-800">{ex.label}</div>
                        <div className="text-[10px] text-slate-400">{ex.incurredOn} • {ex.category}</div>
                      </div>
                      <span className="font-extrabold text-rose-600">
                        -{formatTND(ex.amountMillimes)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
