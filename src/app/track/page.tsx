"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, PackageSearch, Search, XCircle } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLang } from "@/components/LanguageContext";
import { t } from "@/lib/i18n";
import {
  formatTND,
  getGovernorate,
  ORDER_PIPELINE_STEPS,
  ORDER_STATUS_META,
} from "@/lib/tunisian-data";
import type { OrderStatus } from "@/lib/types";

interface TrackedOrder {
  orderNumber: string;
  status: OrderStatus;
  customerName: string;
  governorateCode: string;
  city: string;
  items: { productNameFr: string; productNameAr: string; quantity: number; lineTotalMillimes: number }[];
  totalMillimes: number;
  partnerStoreName?: string;
  createdAt: string;
  history: { toStatus: OrderStatus; createdAt: string }[];
}

function TrackContent() {
  const { lang } = useLang();
  const text = t(lang);
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState<TrackedOrder[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  async function runSearch(q: string) {
    if (!q.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/orders/track?q=${encodeURIComponent(q.trim())}`);
      const data = await res.json();
      setResults(data.orders || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQ) {
      runSearch(initialQ);
    }
  }, [initialQ]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl bg-slate-900 p-7 text-white shadow-xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
          <PackageSearch className="h-4 w-4" />
          KUZAN TRACKING
        </div>
        <h1 className="mt-3 text-2xl font-black sm:text-3xl">{text.trackYourOrder}</h1>
        <p className="mt-1.5 text-sm text-slate-300">
          {lang === "ar"
            ? "أدخل رقم الطلبية أو رقم الهاتف لمتابعة حالة التوصيل لحظة بلحظة."
            : "Saisissez votre numéro de commande ou votre numéro de téléphone pour suivre votre colis en temps réel."}
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="mt-5 flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={text.trackPlaceholder}
            className="flex-1 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <Search className="h-4 w-4" />
            {text.searchBtn}
          </button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-400">
          <span>{lang === "ar" ? "أمثلة للتجربة:" : "Exemples de test :"}</span>
          {["KZN-20261225-1004", "KZN-20261220-1001", "58112334"].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setQuery(sample);
                runSearch(sample);
              }}
              className="rounded bg-white/10 px-2 py-0.5 font-mono text-amber-300 hover:bg-white/20 cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {searched && results.length === 0 && !loading && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          {lang === "ar"
            ? "لم يتم العثور على طلبية مطابقة لهذا الرقم."
            : "Aucune commande trouvée pour cette recherche."}
        </div>
      )}

      <div className="mt-8 space-y-5">
        {results.map((order) => {
          const meta = ORDER_STATUS_META[order.status];
          const gov = getGovernorate(order.governorateCode);
          const isFailed = meta.stepIndex < 0;

          return (
            <div
              key={order.orderNumber}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="font-mono text-lg font-black text-slate-900">
                    {order.orderNumber}
                  </div>
                  <div className="text-xs text-slate-500">
                    {order.customerName} • {lang === "ar" ? gov.nameAr : gov.nameFr}, {order.city}
                  </div>
                </div>
                <span className={`rounded-full border px-3 py-1 text-xs font-extrabold ${meta.colorClass}`}>
                  {lang === "ar" ? meta.labelAr : meta.labelFr}
                </span>
              </div>

              {/* Pipeline Visualizer */}
              {isFailed ? (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3.5 text-xs font-bold text-rose-800">
                  <XCircle className="h-5 w-5 shrink-0" />
                  {lang === "ar" ? meta.labelAr : meta.labelFr}
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-7">
                  {ORDER_PIPELINE_STEPS.map((step, idx) => {
                    const done = idx <= meta.stepIndex;
                    const stepMeta = ORDER_STATUS_META[step];
                    return (
                      <div
                        key={step}
                        className={`rounded-xl border p-2.5 text-center text-[11px] font-bold ${
                          done
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-slate-100 bg-slate-50 text-slate-400"
                        }`}
                      >
                        <div className="mb-1 flex justify-center">
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Clock className="h-4 w-4 text-slate-300" />
                          )}
                        </div>
                        {lang === "ar" ? stepMeta.labelAr : stepMeta.labelFr}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm">
                <div className="text-slate-700 font-semibold">
                  {order.items
                    .map((i) => `${i.quantity}x ${lang === "ar" ? i.productNameAr : i.productNameFr}`)
                    .join(", ")}
                </div>
                <div className="font-black text-slate-900">
                  Total COD: <span className="text-amber-600">{formatTND(order.totalMillimes, lang)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}

export default function TrackPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Chargement...</div>}>
        <TrackContent />
      </Suspense>
    </div>
  );
}
