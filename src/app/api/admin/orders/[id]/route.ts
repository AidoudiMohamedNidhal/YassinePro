import { NextResponse } from "next/server";
import { getSessionUser, isStaffRole } from "@/lib/auth";
import { updateOrderStatusInDb } from "@/lib/db";
import type { OrderStatus } from "@/lib/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || !isStaffRole(session.role)) {
    return NextResponse.json({ error: "Accès non autorisé." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const newStatus = body.status as OrderStatus;
    const res = updateOrderStatusInDb({
      orderId: id,
      newStatus,
      changedByName: session.fullName,
      cancellationReason: body.cancellationReason,
      note: body.note,
    });

    if (res.error || !res.order) {
      return NextResponse.json({ error: res.error || "Erreur mise à jour." }, { status: 400 });
    }
    return NextResponse.json({ order: res.order });
  } catch {
    return NextResponse.json({ error: "Données invalides." }, { status: 400 });
  }
}
