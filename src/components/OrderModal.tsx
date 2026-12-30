"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle, ShieldCheck, Tag, Truck, X } from "lucide-react";
import { useLang } from "./LanguageContext";
import { t } from "@/lib/i18n";
import { formatTND, TUNISIAN_GOVERNORATES } from "@/lib/tunisian-data";
import type { Offer, PublicProduct } from "@/lib/types";

interface OrderFormProps {
  product: PublicProduct;
  offers: Offer[];
  partnerSlug?: string;
  partnerStoreName?: string;
  onClose?: () => void;
  embedded?: boolean;
}

export function CodOrderForm({
  product,
  offers,
  partnerSlug,
  partnerStoreName,
  onClose,
  embedded = false,
}: OrderFormProps) {
  const { lang } = useLang();
  const text = t(lang);

  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [governorateCode, setGovernorateCode] = useState("TUN");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<Offer | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successOrder, setSuccessOrder] = useState<{
    orderNumber: string;
    totalMillimes: number;
    appliedOfferTitle?: string;
  } | null>(null);

  const gov = useMemo(
    () => TUNISIAN_GOVERNORATES.find((g) => g.code === governorateCode) ?? TUNISIAN_GOVERNORATES[0],
    [governorateCode]
  );

  const productBundle = useMemo(
    () =>
      offers.find(
        (o) =>
          o.isActive &&
          (o.type === "buy_x_price" || o.type === "flash_sale") &&
          o.productId === product.id &&
          o.bundlePriceMillimes
      ),
    [offers, product.id]
  );

  const pricing = useMemo(() => {
    const base = product.salePriceMillimes * quantity;
    let subtotal = base;
    let discount = 0;
    let bundleApplied = false;

    if (productBundle && productBundle.bundlePriceMillimes && quantity >= productBundle.minQuantity) {
      const sets = Math.floor(quantity / productBundle.minQuantity);
      const rem = quantity % productBundle.minQuantity;
      subtotal = sets * productBundle.bundlePriceMillimes + rem * product.salePriceMillimes;
      discount = Math.max(0, base - subtotal);
      bundleApplied = true;
    }

    if (appliedPromo?.discountPercent) {
      const promoDisc = Math.round((subtotal * appliedPromo.discountPercent) / 100);
      discount += promoDisc;
      subtotal = Math.max(0, subtotal - promoDisc);
    }

    return {
      subtotal,
      discount,
      delivery: gov.deliveryFeeMillimes,
      total: subtotal + gov.deliveryFeeMillimes,
      bundleApplied,
    };
  }, [product.salePriceMillimes, quantity, productBundle, appliedPromo, gov.deliveryFeeMillimes]);

  function handleApplyPromo() {
    const clean = promoCode.trim().toUpperCase();
    const found = offers.find(
      (o) => o.isActive && o.type === "promo_code" && o.promoCode?.toUpperCase() === clean
    );
    if (found) {
      setAppliedPromo(found);
      setPromoMsg(lang === "ar" ? `تم تطبيق كود ${clean} (-${found.discountPercent}%)` : `Code ${clean} appliqué (-${found.discountPercent}%)`);
    } else {
      setAppliedPromo(null);
      setPromoMsg(lang === "ar" ? "كود خصم غير صالح" : "Code promo invalide");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          quantity,
          customerName,
          customerPhone,
          governorateCode,
          city,
          address,
          promoCode: appliedPromo?.promoCode || undefined,
          partnerSlug,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de l'enregistrement.");
      } else {
        setSuccessOrder(data.order);
      }
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  }

  const whatsappNum = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "21650123456";
  const whatsappText = encodeURIComponent(
    successOrder
      ? `Bonjour KUZAN STORE, je viens de passer la commande ${successOrder.orderNumber} (${quantity}x ${product.nameFr}) — Total: ${formatTND(successOrder.totalMillimes)}.`
      : `Bonjour KUZAN STORE, je souhaite commander ${quantity}x ${product.nameFr}${partnerSlug ? ` (via boutique ${partnerSlug})` : ""}.`
  );

  if (successOrder) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-lg">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h3 className="text-xl font-extrabold text-slate-900">{text.orderSuccessTitle}</h3>
        <p className="mt-2 text-sm text-slate-600">{text.orderSuccessMsg}</p>

        <div className="mt-4 rounded-xl bg-slate-50 p-4 border border-slate-200">
          <div className="text-xs uppercase tracking-wider text-slate-500">{text.orderNumberLabel}</div>
          <div className="mt-1 font-mono text-lg font-black text-slate-900">
            {successOrder.orderNumber}
          </div>
          <div className="mt-2 text-sm font-bold text-emerald-700">
            {text.totalToPay}: {formatTND(successOrder.totalMillimes, lang)}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <a
            href={`https://wa.me/${whatsappNum}?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
          <Link
            href={`/track?q=${encodeURIComponent(successOrder.orderNumber)}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            {text.trackYourOrder}
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {lang === "ar" ? "إغلاق" : "Fermer"}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm" : "rounded-2xl bg-white p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto"}>
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
            <Truck className="h-3 w-3" />
            {text.codTitle}
          </span>
          <h3 className="mt-1.5 text-lg font-extrabold text-slate-900">
            {lang === "ar" ? product.nameAr : product.nameFr}
          </h3>
          {partnerStoreName && (
            <p className="text-xs font-medium text-emerald-700">
              {lang === "ar" ? `عبر متجر الشريك: ${partnerStoreName}` : `Via boutique partenaire : ${partnerStoreName}`}
            </p>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Bundle quick selector */}
      {productBundle && productBundle.bundlePriceMillimes && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <Tag className="h-4 w-4 text-amber-600" />
              {lang === "ar" ? productBundle.titleAr : productBundle.titleFr}
            </div>
            <button
              type="button"
              onClick={() => setQuantity(productBundle.minQuantity)}
              className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
            >
              {lang === "ar" ? `اختر ${productBundle.minQuantity}` : `Prendre ${productBundle.minQuantity}`}
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">{text.fullName} *</label>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={lang === "ar" ? "أحمد بن علي" : "Ahmed Ben Ali"}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">{text.phone} *</label>
            <input
              required
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="22 334 455"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">{text.governorate} *</label>
            <select
              value={governorateCode}
              onChange={(e) => setGovernorateCode(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
            >
              {TUNISIAN_GOVERNORATES.map((g) => (
                <option key={g.code} value={g.code}>
                  {lang === "ar" ? g.nameAr : g.nameFr} (+{formatTND(g.deliveryFeeMillimes, lang)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">{text.city} *</label>
            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={lang === "ar" ? "المرسى، أريانة..." : "La Marsa, Ennasr..."}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">{text.address} *</label>
          <input
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={lang === "ar" ? "الشارع، رقم العمارة، علامة قريبة..." : "Rue, immeuble, point de repère..."}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">{text.quantity}</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 font-bold hover:bg-slate-100 cursor-pointer"
              >
                -
              </button>
              <span className="flex h-10 min-w-12 items-center justify-center rounded-xl bg-slate-100 font-extrabold text-slate-900">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stockAvailable, q + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 font-bold hover:bg-slate-100 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">{text.promoCode}</label>
            <div className="flex gap-1.5">
              <input
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="KUZAN10"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase focus:border-amber-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="shrink-0 rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700 cursor-pointer"
              >
                {text.apply}
              </button>
            </div>
            {promoMsg && <p className="mt-1 text-[11px] font-semibold text-amber-700">{promoMsg}</p>}
          </div>
        </div>

        {/* Summary Box */}
        <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>{text.subtotal} ({quantity}x)</span>
            <span className="font-semibold">{formatTND(pricing.subtotal, lang)}</span>
          </div>
          {pricing.discount > 0 && (
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>{text.discount}</span>
              <span>-{formatTND(pricing.discount, lang)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-600">
            <span>
              {text.deliveryFee} ({lang === "ar" ? gov.nameAr : gov.nameFr} • {gov.estimatedDays})
            </span>
            <span className="font-semibold">{formatTND(pricing.delivery, lang)}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-black text-slate-900">
            <span>{text.totalToPay}</span>
            <span className="text-amber-600">{formatTND(pricing.total, lang)}</span>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || product.stockAvailable <= 0}
          className="w-full rounded-xl bg-slate-900 py-3.5 text-sm font-extrabold text-amber-400 shadow-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer transition"
        >
          {loading
            ? lang === "ar"
              ? "جاري تسجيل الطلبية..."
              : "Enregistrement en cours..."
            : `${text.confirmOrderBtn} — ${formatTND(pricing.total, lang)}`}
        </button>

        <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            {lang === "ar" ? "فحص المنتج قبل الدفع" : "Paiement sécurisé à la livraison"}
          </span>
          <a
            href={`https://wa.me/${whatsappNum}?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            {text.whatsappOrder}
          </a>
        </div>
      </form>
    </div>
  );
}
