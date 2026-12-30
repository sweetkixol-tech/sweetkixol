import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/admin-auth";
import {
  getAuthenticatedAdmin,
  updateReservationStatusAdmin,
} from "@/lib/db";
import type { Reservation } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES: Reservation["status"][] = [
  "pending",
  "confirmed",
  "ready",
  "completed",
  "cancelled",
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let status: Reservation["status"] = "confirmed";

  try {
    const body = await request.json();
    if (ALLOWED_STATUSES.includes(body.status)) {
      status = body.status;
    } else {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const updated = await updateReservationStatusAdmin(id, status, admin);
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ reservation: updated });
}
