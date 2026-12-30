import { NextResponse } from "next/server";
import { canManageFinance, getSessionUser, isStaffRole } from "@/lib/auth";
import { getAdminAnalytics, getPartnerBalances, readDb } from "@/lib/db";

export async function GET() {
  const session = await getSessionUser();
  if (!session || !isStaffRole(session.role)) {
    return NextResponse.json({ error: "Accès réservé à l'administration." }, { status: 403 });
  }

  const db = readDb();
  const financeAllowed = canManageFinance(session.role);
  const analytics = getAdminAnalytics(db);

  const partnersWithBalances = db.partners.map((p) => {
    const user = db.users.find((u) => u.id === p.userId);
    return {
      ...p,
      ownerName: user?.fullName ?? p.storeName,
      email: user?.email ?? "",
      balances: getPartnerBalances(db, p.id),
      ordersCount: db.orders.filter((o) => o.partnerId === p.id).length,
    };
  });

  // Confirmateurs see orders & products without cost/profit if restricted
  const products = financeAllowed
    ? db.products
    : db.products.map((p) => ({ ...p, costPriceMillimes: 0 }));

  const orders = financeAllowed
    ? db.orders
    : db.orders.map((o) => ({ ...o, costTotalMillimes: 0, netProfitMillimes: 0 }));

  const staff = db.users
    .filter((u) => u.role !== "partner")
    .map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt,
    }));

  return NextResponse.json({
    session,
    financeAllowed,
    analytics,
    orders,
    products,
    categories: db.categories,
    suppliers: db.suppliers,
    partners: partnersWithBalances,
    offers: db.offers,
    payouts: db.payouts,
    expenses: financeAllowed ? db.expenses : [],
    staff,
  });
}
