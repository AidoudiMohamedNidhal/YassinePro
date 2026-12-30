"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Sparkles, Store } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLang } from "@/components/LanguageContext";

export default function PartnerRegisterPage() {
  const { lang } = useLang();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Tunis");
  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [payoutMethod, setPayoutMethod] = useState<"D17" | "Virement bancaire" | "Espèces">("D17");
  const [payoutAccount, setPayoutAccount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);

  const cleanSlugPreview = slug.toLowerCase().replace(/[^a-z0-9_-]/g, "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/partners/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          phone,
          city,
          storeName,
          slug: cleanSlugPreview,
          payoutMethod,
          payoutAccount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de l'inscription.");
      } else {
        setCreatedSlug(data.partner.slug);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {createdSlug ? (
          <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-lg">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-2xl font-black text-slate-900">
              {lang === "ar" ? "تم تسجيل طلبك كشريك بنجاح!" : "Demande Partenaire enregistrée !"}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {lang === "ar"
                ? `بعد موافقة إدارة KUZAN، سيصبح متجرك نشطاً مباشرة على الرابط: kuzan.tn/${createdSlug}`
                : `Dès validation par l'équipe KUZAN, votre boutique personnelle sera active sur : kuzan.tn/${createdSlug}`}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/login"
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-amber-400 hover:bg-slate-800"
              >
                {lang === "ar" ? "تسجيل الدخول" : "Se connecter"}
              </Link>
              <Link
                href="/"
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100"
              >
                {lang === "ar" ? "العودة للمتجر" : "Retour à la boutique"}
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-9 shadow-sm">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" />
              KUZAN PARTNERS — 100% Gratuit • Sans Stock
            </div>
            <h1 className="mt-3 text-2xl font-black text-slate-900 sm:text-3xl">
              {lang === "ar" ? "أنشئ متجرك الشخصي مع KUZAN" : "Ouvrez votre boutique partenaire KUZAN"}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {lang === "ar"
                ? "اختر اسم رابط متجرك، شارك المنتجات على مواقع التواصل، واربح عمولة على كل طلبية ناجحة."
                : "Choisissez votre lien personnalisé, partagez nos produits sur Facebook/Instagram/TikTok/WhatsApp et gagnez des commissions sur chaque vente livrée."}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "الاسم الكامل *" : "Nom complet *"}
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Yasmine Ben Salem"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "رقم الهاتف *" : "Téléphone *"}
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="22 123 456"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Email *</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yasmine@gmail.com"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "كلمة السر *" : "Mot de passe *"}
                  </label>
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 caractères"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "اسم متجرك *" : "Nom de votre boutique *"}
                  </label>
                  <input
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Yasmine Shop TN"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "رابط متجرك الشخصي *" : "Lien de votre boutique *"}
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-300 bg-slate-50 px-3">
                    <span className="font-mono text-xs text-slate-500">kuzan.tn/</span>
                    <input
                      required
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="yasmine"
                      className="w-full bg-transparent py-2.5 ps-1 font-mono text-sm font-bold text-slate-900 focus:outline-none"
                    />
                  </div>
                  {cleanSlugPreview && (
                    <p className="mt-1 flex items-center gap-1 font-mono text-[11px] font-bold text-emerald-700">
                      <Store className="h-3 w-3" /> kuzan.tn/{cleanSlugPreview}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "المدينة" : "Ville"}
                  </label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "طريقة استلام الأرباح" : "Méthode de retrait"}
                  </label>
                  <select
                    value={payoutMethod}
                    onChange={(e) => setPayoutMethod(e.target.value as "D17" | "Virement bancaire" | "Espèces")}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="D17">D17 (La Poste)</option>
                    <option value="Virement bancaire">Virement bancaire (RIB)</option>
                    <option value="Espèces">Espèces (Bureau KUZAN)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "رقم D17 أو RIB" : "N° D17 / RIB"}
                  </label>
                  <input
                    value={payoutAccount}
                    onChange={(e) => setPayoutAccount(e.target.value)}
                    placeholder="22 123 456 / RIB..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-lg hover:bg-emerald-700 cursor-pointer"
              >
                {loading
                  ? lang === "ar"
                    ? "جاري إرسال الطلب..."
                    : "Envoi en cours..."
                  : lang === "ar"
                    ? "إرسال طلب الانضمام كشريك"
                    : "Soumettre ma demande Partenaire"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
