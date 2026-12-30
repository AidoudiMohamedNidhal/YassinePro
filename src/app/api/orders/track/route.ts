import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { normalizeTunisianPhone } from "@/lib/tunisian-data";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();
  if (!query) {
    return NextResponse.json({ orders: [] });
  }

  const db = readDb();
  const normalizedPhone = normalizeTunisianPhone(query);
  const upperQuery = query.toUpperCase();

  const matches = db.orders
    .filter(
      (o) =>
        o.orderNumber.toUpperCase() === upperQuery ||
        (normalizedPhone.length === 8 && o.customerPhoneNormalized === normalizedPhone)
    )
    .map((o) => ({
      orderNumber: o.orderNumber,
      status: o.status,
      customerName: o.customerName,
      governorateCode: o.governorateCode,
      city: o.city,
      items: o.items.map((i) => ({
        productNameFr: i.productNameFr,
        productNameAr: i.productNameAr,
        quantity: i.quantity,
        lineTotalMillimes: i.lineTotalMillimes,
      })),
      totalMillimes: o.totalMillimes,
      deliveryFeeMillimes: o.deliveryFeeMillimes,
      partnerStoreName: o.partnerStoreName,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
      history: o.history.map((h) => ({
        toStatus: h.toStatus,
        createdAt: h.createdAt,
      })),
    }));

  return NextResponse.json({ orders: matches });
}
