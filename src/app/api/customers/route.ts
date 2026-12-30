import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedAdmin,
  listAllCustomersAdmin,
  lookupCustomerRecord,
  registerCustomerRecord,
} from "@/lib/db";
import { normalizeAdminPhone, normalizeAsciiDigits } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lookup = searchParams.get("lookup");
  const all = searchParams.get("all");

  if (lookup) {
    const admin = await getAuthenticatedAdmin(request);
    // Normalize Arabic digits & extract KXL-XXXXXX cleanly if a URL or noisy barcode was scanned
    const normalized = normalizeAsciiDigits(lookup).trim();
    const codeMatch = normalized.match(/KXL[\s-]?([A-Z0-9]{4,12})/i);
    const cleanedLookup = codeMatch
      ? `KXL-${codeMatch[1].toUpperCase()}`
      : normalized;
    const found = await lookupCustomerRecord(cleanedLookup, admin?.tokenHash);
    if (!found) {
      return NextResponse.json(
        {
          error: "Customer not found",
          errorAr: "لم يتم العثور على عميل بهذه البيانات",
        },
        { status: 404 }
      );
    }
    return NextResponse.json({ customer: found });
  }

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

    const data = await listAllCustomersAdmin(admin);
    return NextResponse.json(data);
  }

  return NextResponse.json(
    { error: "Provide lookup or admin session" },
    { status: 400 }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const rawPhone = String(body.phone ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const birthDate = String(body.birthDate ?? "").trim();

    if (name.length < 2) {
      return NextResponse.json(
        {
          error: "Please enter your full name",
          errorAr: "من فضلك اكتب اسمك بالكامل",
        },
        { status: 400 }
      );
    }

    const phone = normalizeAdminPhone(rawPhone);
    if (phone.length < 8) {
      return NextResponse.json(
        {
          error: "Please enter a valid phone number",
          errorAr: "من فضلك ادخل رقم تليفون صحيح",
        },
        { status: 400 }
      );
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        {
          error: "Please enter a valid email address",
          errorAr: "من فضلك ادخل بريد إلكتروني صحيح",
        },
        { status: 400 }
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
      return NextResponse.json(
        {
          error: "Please enter your date of birth",
          errorAr: "من فضلك ادخل تاريخ ميلادك بشكل صحيح",
        },
        { status: 400 }
      );
    }

    const parsedDob = new Date(`${birthDate}T00:00:00Z`);
    if (
      Number.isNaN(parsedDob.getTime()) ||
      parsedDob.getUTCFullYear() < 1920 ||
      parsedDob.getTime() > Date.now()
    ) {
      return NextResponse.json(
        {
          error: "Please enter a valid past date of birth",
          errorAr: "من فضلك ادخل تاريخ ميلاد صحيح",
        },
        { status: 400 }
      );
    }

    const result = await registerCustomerRecord({
      name,
      phone,
      email,
      birthDate,
    });

    if (result.alreadyRegistered) {
      return NextResponse.json(
        {
          alreadyRegistered: true,
          customer: result.customer,
          message: "Welcome back! We found your Kixol Loyalty Card.",
          messageAr: "أهلاً بك من جديد! تم استرجاع بطاقة الولاء والبار كود الخاص بك.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        alreadyRegistered: false,
        customer: result.customer,
        message: "Welcome to Kixol Club! Your personal QR code is ready.",
        messageAr: "أهلاً بك في عائلة Kixol! تم إنشاء البار كود الخاص بك بنجاح.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload", errorAr: "بيانات غير صالحة" },
      { status: 400 }
    );
  }
}
