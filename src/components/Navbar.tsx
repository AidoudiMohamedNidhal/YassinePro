"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Globe,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PackageSearch,
  ShieldCheck,
  Store,
  Users,
  X,
} from "lucide-react";
import { KuzanLogo } from "./KuzanLogo";
import { useLang } from "./LanguageContext";
import { t } from "@/lib/i18n";
import type { SessionUser } from "@/lib/types";

export function Navbar({ partnerBadge }: { partnerBadge?: string }) {
  const { lang, toggleLang } = useLang();
  const text = t(lang);
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null));
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  const isStaff = user && user.role !== "partner";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="shrink-0">
          <KuzanLogo subtitle={partnerBadge ? `Partenaire • ${partnerBadge}` : "Tunisie"} />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Store className="h-4 w-4 text-amber-600" />
            {text.navHome}
          </Link>
          <Link
            href="/track"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            <PackageSearch className="h-4 w-4 text-slate-500" />
            {text.navTrack}
          </Link>
          {!user && (
            <Link
              href="/partners/register"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <Users className="h-4 w-4" />
              {text.navBecomePartner}
            </Link>
          )}
          {user?.role === "partner" && (
            <Link
              href="/partner"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
            >
              <LayoutDashboard className="h-4 w-4" />
              {text.navPartnerPortal}
            </Link>
          )}
          {isStaff && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-bold text-amber-400 hover:bg-slate-800"
            >
              <ShieldCheck className="h-4 w-4" />
              {text.navAdmin}
            </Link>
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            title="Switch Language FR / AR"
          >
            <Globe className="h-3.5 w-3.5 text-amber-600" />
            {lang === "fr" ? "العربية" : "FR"}
          </button>

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {text.navLogout}
            </button>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              <LogIn className="h-3.5 w-3.5" />
              {text.navLogin}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden space-y-1.5">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            {text.navHome}
          </Link>
          <Link
            href="/track"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            {text.navTrack}
          </Link>
          <Link
            href="/partners/register"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            {text.navBecomePartner}
          </Link>
          {user?.role === "partner" && (
            <Link
              href="/partner"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800"
            >
              {text.navPartnerPortal}
            </Link>
          )}
          {isStaff && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg bg-slate-900 px-3 py-2 text-sm font-bold text-amber-400"
            >
              {text.navAdmin}
            </Link>
          )}
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-start rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50"
            >
              {text.navLogout} ({user.fullName})
            </button>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-bold text-white"
            >
              {text.navLogin}
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
