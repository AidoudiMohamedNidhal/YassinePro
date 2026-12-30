"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck, Store, UserCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLang } from "@/components/LanguageContext";

const DEMO_ACCOUNTS = [
  {
    labelFr: "Super Admin KUZAN",
    labelAr: "الإدارة العامة KUZAN",
    email: "admin@kuzan.tn",
    pass: "kuzan2026",
    dest: "/admin",
    icon: ShieldCheck,
    badge: "Direction",
  },
  {
    labelFr: "Confirmateur (Call Center)",
    labelAr: "فريق التأكيد (صلاحيات محدودة)",
    email: "confirm@kuzan.tn",
    pass: "kuzan2026",
    dest: "/admin",
    icon: UserCheck,
    badge: "Staff",
  },
  {
    labelFr: "Partenaire — Mohamed (kuzan.tn/mohamed)",
    labelAr: "شريك — محمد (kuzan.tn/mohamed)",
    email: "mohamed@partner.tn",
    pass: "partner123",
    dest: "/partner",
    icon: Store,
    badge: "Partner",
  },
  {
    labelFr: "Partenaire — Sara (kuzan.tn/sara)",
    labelAr: "شريكة — سارة (kuzan.tn/sara)",
    email: "sara@partner.tn",
    pass: "partner123",
    dest: "/partner",
    icon: Store,
    badge: "Partner",
  },
];

export default function LoginPage() {
  const { lang } = useLang();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitLogin(eEmail: string, ePassword: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: eEmail, password: ePassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Identifiants invalides.");
        return;
      }
      if (data.user.role === "partner") {
        router.push("/partner");
      } else {
        router.push("/admin");
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {/* Login Form */}
          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-amber-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-2xl font-black text-slate-900">
              {lang === "ar" ? "تسجيل الدخول — KUZAN" : "Connexion KUZAN"}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {lang === "ar"
                ? "فضاء الشركاء ولوحة الإدارة المركزية"
                : "Accès Espace Partenaires & Administration Centrale"}
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitLogin(email, password);
              }}
              className="mt-6 space-y-4"
            >
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@kuzan.tn"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === "ar" ? "كلمة السر" : "Mot de passe"}
                </label>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-slate-900 py-3 text-sm font-extrabold text-amber-400 hover:bg-slate-800 cursor-pointer"
              >
                {loading
                  ? lang === "ar"
                    ? "جاري الدخول..."
                    : "Connexion..."
                  : lang === "ar"
                    ? "دخول"
                    : "Se connecter"}
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-slate-500">
              {lang === "ar" ? "ليس لديك حساب شريك؟ " : "Pas encore partenaire KUZAN ? "}
              <Link href="/partners/register" className="font-bold text-emerald-700 hover:underline">
                {lang === "ar" ? "سجّل الآن مجاناً" : "Créer ma boutique gratuitement"}
              </Link>
            </div>
          </div>

          {/* Demo Quick-Access Panel */}
          <div className="rounded-3xl bg-slate-900 p-7 text-white shadow-xl">
            <span className="inline-flex rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-bold text-amber-300">
              MVP DEMO — 1-CLICK ACCESS
            </span>
            <h2 className="mt-3 text-xl font-black">
              {lang === "ar" ? "جرّب كل الصلاحيات فوراً" : "Testez tous les rôles en 1 clic"}
            </h2>
            <p className="mt-1.5 text-xs text-slate-400">
              {lang === "ar"
                ? "اختر حساباً لتجربة لوحة الإدارة أو فريق التأكيد أو فضاء الشريك."
                : "Cliquez sur un compte ci-dessous pour explorer KUZAN ADMIN, Confirmateur ou KUZAN PARTNERS."}
            </p>

            <div className="mt-5 space-y-2.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => submitLogin(acc.email, acc.pass)}
                    className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-start hover:bg-white/15 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-extrabold text-white">
                          {lang === "ar" ? acc.labelAr : acc.labelFr}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">{acc.email}</div>
                      </div>
                    </div>
                    <span className="rounded-lg bg-white/10 px-2 py-1 text-[10px] font-bold text-emerald-300">
                      {acc.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
