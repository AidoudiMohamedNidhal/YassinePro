import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser, isStaffRole, PARTNER_REF_COOKIE } from "@/lib/auth";
import { createOrderInDb, readDb } from "@/lib/db";

export async function GET() {
  const session = await getSessionUser();
  if (!session || !isStaffRole(session.role)) {
    return NextResponse.json({ error: "Accès non autorisé." }, { status: 403 });
  }
  const db = readDb();
  return NextResponse.json({ orders: db.orders });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const cookieStore = await cookies();
    const partnerSlugFromCookie = cookieStore.get(PARTNER_REF_COOKIE)?.value;
    const partnerSlug = body.partnerSlug || partnerSlugFromCookie || undefined;

    const result = createOrderInDb({
      productId: String(body.productId || ""),
      quantity: Number(body.quantity || 1),
      customerName: String(body.customerName || ""),
      customerPhone: String(body.customerPhone || ""),
      governorateCode: String(body.governorateCode || "TUN"),
      city: String(body.city || ""),
      address: String(body.address || ""),
      customerNote: body.customerNote ? String(body.customerNote) : undefined,
      promoCode: body.promoCode ? String(body.promoCode) : undefined,
      partnerSlug,
    });

    if (result.error || !result.order) {
      return NextResponse.json({ error: result.error || "Erreur création commande." }, { status: 400 });
    }

    // Return only public-safe order confirmation details (no cost/profit/internal flags)
    return NextResponse.json(
      {
        order: {
          orderNumber: result.order.orderNumber,
          status: result.order.status,
          subtotalMillimes: result.order.subtotalMillimes,
          deliveryFeeMillimes: result.order.deliveryFeeMillimes,
          discountMillimes: result.order.discountMillimes,
          totalMillimes: result.order.totalMillimes,
          appliedOfferTitle: result.order.appliedOfferTitle,
          partnerStoreName: result.order.partnerStoreName,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Données de commande invalides." }, { status: 400 });
  }
}
