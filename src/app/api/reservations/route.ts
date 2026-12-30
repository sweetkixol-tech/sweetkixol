import { NextRequest, NextResponse } from "next/server";
import {
  createReservationRecord,
  getAuthenticatedAdmin,
  listReservationsData,
} from "@/lib/db";
import {
  getTodayDateString,
  getTomorrowDateString,
  isAtLeastTomorrow,
} from "@/lib/dates";
import { normalizeAdminPhone } from "@/lib/admin-auth";
import type { ReservationItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const all = searchParams.get("all");
  const phone = searchParams.get("phone");
  const memberCode = searchParams.get("memberCode");

  if (all === "1") {
    const admin = await getAuthenticatedAdmin(request);
    if (!admin) {
      return NextResponse.json(
        {
          error: "Admin phone login required",
          errorAr: "يرجى تسجيل الدخول برقم الإدارة أولاً",
        },
        { status: 401 }
      );
    }
    const reservations = await listReservationsData({ admin });
    return NextResponse.json({ reservations });
  }

  if (memberCode || phone) {
    const reservations = await listReservationsData({ phone, memberCode });
    return NextResponse.json({ reservations });
  }

  return NextResponse.json({ reservations: [] });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const type: "standard" | "family" =
      body.type === "family" ? "family" : "standard";
    const customerName = String(body.customerName ?? "").trim();
    const customerPhone = normalizeAdminPhone(String(body.customerPhone ?? ""));
    const customerEmail = String(body.customerEmail ?? "").trim().toLowerCase();
    const memberCode = body.memberCode ? String(body.memberCode).trim() : null;
    const pickupDate = String(body.pickupDate ?? "").trim();
    const pickupTime = String(body.pickupTime ?? "9:00 PM").trim();
    const notes = String(body.notes ?? "").trim();
    const applyBirthdayDiscount = Boolean(body.applyBirthdayDiscount);

    const rawItems = Array.isArray(body.items) ? body.items : [];
    const rawExtras = Array.isArray(body.extras) ? body.extras : [];

    if (customerName.length < 2) {
      return NextResponse.json(
        { error: "Name is required", errorAr: "الاسم مطلوب لتأكيد الحجز" },
        { status: 400 }
      );
    }
    if (customerPhone.length < 8) {
      return NextResponse.json(
        {
          error: "Valid phone number is required",
          errorAr: "رقم التليفون الصحيح مطلوب لتأكيد الحجز",
        },
        { status: 400 }
      );
    }
    if (rawItems.length === 0) {
      return NextResponse.json(
        {
          error: "Please select at least one item",
          errorAr: "اختر منتج واحد على الأقل",
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const todayStr = getTodayDateString(now);
    const tomorrowStr = getTomorrowDateString(now);

    if (type === "family") {
      if (!isAtLeastTomorrow(pickupDate, now)) {
        return NextResponse.json(
          {
            error: `Family Size orders must be booked at least 1 day in advance (earliest: ${tomorrowStr})`,
            errorAr: `حجز سايز العيلة لازم يكون قبلها بيوم على الأقل (أقرب ميعاد متاح: ${tomorrowStr})`,
          },
          { status: 400 }
        );
      }
    } else if (!pickupDate || pickupDate < todayStr) {
      return NextResponse.json(
        {
          error: "Please select a valid pickup date",
          errorAr: "اختر تاريخ استلام صحيح",
        },
        { status: 400 }
      );
    }

    const items: ReservationItem[] = rawItems.map(
      (it: Record<string, unknown>) => ({
        productId: String(it.productId ?? ""),
        nameEn: String(it.nameEn ?? ""),
        nameAr: String(it.nameAr ?? ""),
        size: String(it.size ?? ""),
        unitPrice: Math.max(0, Number(it.unitPrice) || 0),
        quantity: Math.max(
          1,
          Math.min(20, Math.floor(Number(it.quantity) || 1))
        ),
        extras: Array.isArray(it.extras)
          ? (it.extras as Record<string, unknown>[]).map((ex) => ({
              id: String(ex.id ?? ""),
              nameEn: String(ex.nameEn ?? ""),
              nameAr: String(ex.nameAr ?? ""),
              price: Math.max(0, Number(ex.price) || 0),
              quantity: Math.max(1, Math.floor(Number(ex.quantity) || 1)),
            }))
          : undefined,
      })
    );

    const extras = rawExtras
      .filter((ex: Record<string, unknown>) => Number(ex.quantity) > 0)
      .map((ex: Record<string, unknown>) => ({
        id: String(ex.id ?? ""),
        nameEn: String(ex.nameEn ?? ""),
        nameAr: String(ex.nameAr ?? ""),
        price: Math.max(0, Number(ex.price) || 0),
        quantity: Math.max(1, Math.min(20, Math.floor(Number(ex.quantity) || 1))),
      }));

    const itemsTotal = items.reduce((sum, item) => {
      const itemExtras = (item.extras ?? []).reduce(
        (s, e) => s + e.price * e.quantity,
        0
      );
      return sum + (item.unitPrice + itemExtras) * item.quantity;
    }, 0);

    const orderExtrasTotal = extras.reduce(
      (sum: number, ex: { price: number; quantity: number }) =>
        sum + ex.price * ex.quantity,
      0
    );

    const subtotal = itemsTotal + orderExtrasTotal;

    const created = await createReservationRecord({
      type,
      customerName,
      customerPhone,
      customerEmail,
      memberCode,
      pickupDate,
      pickupTime,
      items,
      extras,
      subtotal,
      notes,
      applyBirthdayDiscount,
    });

    return NextResponse.json(
      {
        reservation: created,
        message: "Reservation confirmed!",
        messageAr: "تم تسجيل حجزك بنجاح!",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        error: "Failed to process reservation",
        errorAr: "حدث خطأ أثناء تسجيل الحجز",
      },
      { status: 400 }
    );
  }
}
