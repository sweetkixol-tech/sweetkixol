import { promises as fs } from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import type { NextRequest } from "next/server";
import type {
  AdminAuditLog,
  AdminUser,
  Customer,
  CustomerView,
  DatabaseSchema,
  ExtraAddon,
  ProductItem,
  PurchaseLog,
  Reservation,
  StoreSettings,
} from "./types";
import {
  getDaysUntilBirthday,
  getTomorrowDateString,
  isBirthdayToday,
  normalizePhone,
} from "./dates";
import { EXTRA_TOPPINGS, PRODUCTS, hasRealProductPhoto } from "./menu";
import {
  ADMIN_SESSION_TTL_MS,
  DEFAULT_ADMIN_PASSCODE,
  generateSessionToken,
  hashAdminPasscode,
  hashSessionToken,
  normalizeAdminPhone,
  normalizeAsciiDigits,
  readAdminTokenFromRequest,
  signFallbackSessionToken,
  verifyAdminPasscode,
  verifyFallbackSessionToken,
} from "./admin-auth";
import { createServerDataClient } from "@/utils/supabase/server";

const IS_SERVERLESS_RO =
  process.env.VERCEL === "1" ||
  Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
  process.env.NETLIFY === "true";

const DB_DIR = IS_SERVERLESS_RO
  ? path.join(os.tmpdir(), "kixol-data")
  : path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "kixol-db.json");

let writeQueue: Promise<unknown> = Promise.resolve();
let memoryDbCache: DatabaseSchema | null = null;
const revokedFallbackHashes = new Set<string>();

export type StorageMode = "supabase" | "local_fallback";

export interface AuthenticatedAdmin {
  adminId: string;
  phone: string;
  name: string;
  role: "owner" | "manager" | "cashier";
  tokenHash: string;
  storageMode: StorageMode;
}

// ============================================================================
// SUPABASE ERROR DETECTION (graceful fallback if schema not migrated yet)
// ============================================================================
function isMissingSchemaError(
  err: { code?: string; message?: string } | null | undefined
): boolean {
  if (!err) return false;
  const code = String(err.code || "");
  const msg = String(err.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "42883" ||
    code === "PGRST205" ||
    code === "PGRST202" ||
    (code === "PGRST116" && msg.includes("does not exist")) ||
    msg.includes("could not find the table") ||
    msg.includes("could not find the function") ||
    msg.includes("schema cache") ||
    (msg.includes("relation") && msg.includes("does not exist")) ||
    msg.includes("fetch failed") ||
    msg.includes("network") ||
    msg.includes("econnreset") ||
    msg.includes("timeout")
  );
}

// ============================================================================
// LOCAL JSON FALLBACK (used automatically until Supabase SQL schema is applied)
// ============================================================================
function createSeedDatabase(): DatabaseSchema {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const tomorrow = getTomorrowDateString(now);

  return {
    settings: {
      staffPin: "1234",
      stampsForFree: 9,
      birthdayDiscountPercent: 50,
    },
    adminUsers: [
      {
        id: "adm_owner_kixol",
        phone: "01140951093",
        name: "Kixol Owner",
        role: "owner",
        passcodeHash: hashAdminPasscode(DEFAULT_ADMIN_PASSCODE),
        isActive: true,
        createdAt: now.toISOString(),
      },
    ],
    adminSessions: [],
    auditLogs: [],
    products: PRODUCTS.map((p, idx) => ({
      ...p,
      defaultView: p.defaultView ?? "layers",
      isActive: p.isActive ?? true,
      sortOrder: idx + 1,
    })),
    extraToppings: EXTRA_TOPPINGS.map((ex, idx) => ({
      ...ex,
      isActive: ex.isActive ?? true,
      sortOrder: idx + 1,
    })),
    customers: [
      {
        id: "cust_demo_sara",
        memberCode: "KXL-884219",
        name: "سارة محمود",
        phone: "01012345678",
        email: "sara.mahmoud@example.com",
        birthDate: `1999-${mm}-${dd}`,
        stamps: 8,
        totalPurchases: 8,
        freeRewardsAvailable: 0,
        freeRewardsRedeemed: 0,
        birthdayDiscountRedeemedYear: null,
        purchases: [
          {
            id: "pur_seed_1",
            timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 3).toISOString(),
            type: "purchase",
            itemSummary: "Kinder Bueno Layer Cake (Medium)",
            stampsAfter: 8,
            freeRewardsAfter: 0,
          },
          {
            id: "pur_seed_2",
            timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 7).toISOString(),
            type: "purchase",
            itemSummary: "Lotus Biscoff Layer Cake (Small)",
            stampsAfter: 7,
            freeRewardsAfter: 0,
          },
        ],
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 30).toISOString(),
      },
      {
        id: "cust_demo_omar",
        memberCode: "KXL-519034",
        name: "Omar Hassan",
        phone: "01198765432",
        email: "omar.hassan@example.com",
        birthDate: "1997-06-15",
        stamps: 3,
        totalPurchases: 12,
        freeRewardsAvailable: 1,
        freeRewardsRedeemed: 0,
        birthdayDiscountRedeemedYear: null,
        purchases: [
          {
            id: "pur_seed_3",
            timestamp: new Date(now.getTime() - 1000 * 60 * 60 * 12).toISOString(),
            type: "purchase",
            itemSummary: "Pagmen Chocolate Layer Cake (Medium)",
            stampsAfter: 3,
            freeRewardsAfter: 1,
          },
        ],
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 45).toISOString(),
      },
    ],
    reservations: [
      {
        id: "res_seed_family_1",
        reservationCode: "KXL-FAM-301",
        type: "family",
        customerId: "cust_demo_omar",
        memberCode: "KXL-519034",
        customerName: "Omar Hassan",
        customerPhone: "01198765432",
        customerEmail: "omar.hassan@example.com",
        pickupDate: tomorrow,
        pickupTime: "9:30 PM",
        items: [
          {
            productId: "family-classic",
            nameEn: "Family Size Tray — Half Lotus Biscoff / Half Nutella",
            nameAr: "صينية سايز العيلة — نص لوتس بيسكوف / نص نوتيلا",
            size: "Serves 6 – 8",
            unitPrice: 715,
            quantity: 1,
          },
        ],
        extras: [
          {
            id: "extra-kinder-bueno",
            nameEn: "Extra Kinder Bueno Bar",
            nameAr: "إكسترا بار كيندر بوينو",
            price: 35,
            quantity: 2,
          },
          {
            id: "extra-lotus",
            nameEn: "Extra Lotus Biscoff Sauce",
            nameAr: "إكسترا صوص لوتس بيسكوف",
            price: 20,
            quantity: 1,
          },
        ],
        subtotal: 805,
        birthdayDiscountApplied: false,
        discountAmount: 0,
        totalPrice: 805,
        notes: "Family gathering — please include extra wooden spoons",
        status: "confirmed",
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 4).toISOString(),
      },
    ],
  };
}

export async function readDatabase(): Promise<DatabaseSchema> {
  try {
    await fs.mkdir(DB_DIR, { recursive: true });
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const seed = createSeedDatabase();
    const hydrated: DatabaseSchema = {
      settings: parsed.settings ?? seed.settings,
      products:
        Array.isArray(parsed.products) && parsed.products.length > 0
          ? parsed.products.map((p) => ({
              ...p,
              image: hasRealProductPhoto(p) ? p.image : "",
              defaultView: hasRealProductPhoto(p) ? p.defaultView ?? "layers" : "layers",
              isOutOfStock: Boolean(p.isOutOfStock),
            }))
          : seed.products,
      extraToppings:
        Array.isArray(parsed.extraToppings) && parsed.extraToppings.length > 0
          ? parsed.extraToppings.map((e) => ({
              ...e,
              isOutOfStock: Boolean(e.isOutOfStock),
            }))
          : seed.extraToppings,
      adminUsers:
        Array.isArray(parsed.adminUsers) && parsed.adminUsers.length > 0
          ? parsed.adminUsers
          : seed.adminUsers,
      adminSessions: Array.isArray(parsed.adminSessions)
        ? parsed.adminSessions
        : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      reservations: Array.isArray(parsed.reservations)
        ? parsed.reservations
        : [],
    };
    memoryDbCache = hydrated;
    return hydrated;
  } catch {
    if (memoryDbCache) {
      return memoryDbCache;
    }
    const seeded = createSeedDatabase();
    memoryDbCache = seeded;
    await writeDatabaseUnlocked(seeded);
    return seeded;
  }
}

async function writeDatabaseUnlocked(data: DatabaseSchema): Promise<void> {
  memoryDbCache = data;
  try {
    await fs.mkdir(DB_DIR, { recursive: true });
    const tmpPath = `${DB_PATH}.${crypto.randomBytes(4).toString("hex")}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf-8");
    await fs.rename(tmpPath, DB_PATH);
  } catch (err) {
    // Gracefully stay in-memory on strictly read-only runtimes instead of crashing requests
    console.warn(
      "[kixol-db] Fallback file write skipped (in-memory cache active):",
      err instanceof Error ? err.message : String(err)
    );
  }
}

export function mutateDatabase<T>(
  mutator: (db: DatabaseSchema) => Promise<T> | T
): Promise<T> {
  const run = async (): Promise<T> => {
    const db = await readDatabase();
    const result = await mutator(db);
    await writeDatabaseUnlocked(db);
    return result;
  };
  const next = writeQueue.then(run, run);
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

// ============================================================================
// ROW MAPPERS (Postgres snake_case <-> TypeScript camelCase)
// ============================================================================
const PRODUCT_OUT_TAG = "|OUT_OF_STOCK";
const EXTRA_OUT_TAG = " [OUT_OF_STOCK]";

function isMissingColumnError(
  err: { code?: string; message?: string } | null | undefined,
  col: string
): boolean {
  if (!err) return false;
  const code = String(err.code || "");
  const msg = String(err.message || "").toLowerCase();
  return (
    code === "PGRST204" ||
    code === "42703" ||
    (msg.includes(col.toLowerCase()) &&
      (msg.includes("schema cache") || msg.includes("does not exist")))
  );
}

function mapProductRow(row: Record<string, unknown>): ProductItem {
  const rawImg = row.image ? String(row.image).trim() : "";
  const cleanImg = hasRealProductPhoto({ image: rawImg }) ? rawImg : "";
  const rawAccent = row.layer_accent ? String(row.layer_accent) : "#632713";
  const hasAccentOutTag = rawAccent.includes(PRODUCT_OUT_TAG);
  const cleanAccent = rawAccent.replace(PRODUCT_OUT_TAG, "").trim() || "#632713";
  return {
    id: String(row.id),
    slug: String(row.slug),
    category: (row.category as ProductItem["category"]) || "sauce",
    nameEn: String(row.name_en ?? ""),
    nameAr: String(row.name_ar ?? ""),
    toppingEn: String(row.topping_en ?? ""),
    toppingAr: String(row.topping_ar ?? ""),
    toppingPrice: Number(row.topping_price ?? 0),
    smallPrice: Number(row.small_price ?? 0),
    mediumPrice: Number(row.medium_price ?? 0),
    descriptionEn: String(row.description_en ?? ""),
    descriptionAr: String(row.description_ar ?? ""),
    badgeEn: row.badge_en ? String(row.badge_en) : undefined,
    badgeAr: row.badge_ar ? String(row.badge_ar) : undefined,
    image: cleanImg,
    underToppingLayerImage: row.under_topping_layer_image
      ? String(row.under_topping_layer_image)
      : undefined,
    toppingLayerImage: row.topping_layer_image
      ? String(row.topping_layer_image)
      : undefined,
    layerAccent: cleanAccent,
    defaultView: cleanImg && row.default_view === "photo" ? "photo" : "layers",
    isActive: row.is_active !== false,
    isOutOfStock: Boolean(row.is_out_of_stock) || hasAccentOutTag,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapExtraRow(row: Record<string, unknown>): ExtraAddon {
  const rawDescEn = String(row.description_en ?? "");
  const hasDescOutTag = rawDescEn.includes(EXTRA_OUT_TAG.trim());
  const cleanDescEn = rawDescEn.replace(/\s*\[OUT_OF_STOCK\]/g, "").trim();
  return {
    id: String(row.id),
    nameEn: String(row.name_en ?? ""),
    nameAr: String(row.name_ar ?? ""),
    descriptionEn: cleanDescEn,
    descriptionAr: String(row.description_ar ?? ""),
    price: Number(row.price ?? 0),
    category: (row.category as ExtraAddon["category"]) || "sauce",
    isActive: row.is_active !== false,
    isOutOfStock: Boolean(row.is_out_of_stock) || hasDescOutTag,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapPurchaseLogRow(row: Record<string, unknown>): PurchaseLog {
  return {
    id: String(row.id),
    timestamp: String(row.created_at ?? new Date().toISOString()),
    type: (row.type as PurchaseLog["type"]) || "purchase",
    itemSummary: String(row.item_summary ?? ""),
    note: row.note ? String(row.note) : undefined,
    stampsAfter: Number(row.stamps_after ?? 0),
    freeRewardsAfter: Number(row.free_rewards_after ?? 0),
  };
}

function mapCustomerRow(
  row: Record<string, unknown>,
  logs: PurchaseLog[] = []
): Customer {
  return {
    id: String(row.id),
    memberCode: String(row.member_code),
    name: String(row.name),
    phone: String(row.phone),
    email: row.email ? String(row.email) : "",
    birthDate: String(row.birth_date).slice(0, 10),
    stamps: Number(row.stamps ?? 0),
    totalPurchases: Number(row.total_purchases ?? 0),
    freeRewardsAvailable: Number(row.free_rewards_available ?? 0),
    freeRewardsRedeemed: Number(row.free_rewards_redeemed ?? 0),
    birthdayDiscountRedeemedYear:
      row.birthday_discount_redeemed_year != null
        ? Number(row.birthday_discount_redeemed_year)
        : null,
    purchases: logs,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapReservationRow(row: Record<string, unknown>): Reservation {
  return {
    id: String(row.id),
    reservationCode: String(row.reservation_code),
    type: row.type === "family" ? "family" : "standard",
    customerId: row.customer_id ? String(row.customer_id) : null,
    memberCode: row.member_code ? String(row.member_code) : null,
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerEmail: String(row.customer_email ?? ""),
    pickupDate: String(row.pickup_date).slice(0, 10),
    pickupTime: String(row.pickup_time),
    items: Array.isArray(row.items) ? (row.items as Reservation["items"]) : [],
    extras: Array.isArray(row.extras)
      ? (row.extras as Reservation["extras"])
      : [],
    subtotal: Number(row.subtotal ?? 0),
    birthdayDiscountApplied: Boolean(row.birthday_discount_applied),
    discountAmount: Number(row.discount_amount ?? 0),
    totalPrice: Number(row.total_price ?? 0),
    notes: String(row.notes ?? ""),
    status: (row.status as Reservation["status"]) || "pending",
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

// ============================================================================
// UTILITY HELPERS
// ============================================================================
export function toCustomerView(
  customer: Customer,
  stampsForFree = 9,
  birthdayDiscountPercent = 50
): CustomerView {
  const now = new Date();
  const currentYear = now.getFullYear();
  const bdayToday = isBirthdayToday(customer.birthDate, now);
  const eligible =
    bdayToday && customer.birthdayDiscountRedeemedYear !== currentYear;

  return {
    ...customer,
    isBirthdayToday: bdayToday,
    birthdayDiscountEligible: eligible,
    daysUntilBirthday: getDaysUntilBirthday(customer.birthDate, now),
    stampsForFree,
    birthdayDiscountPercent,
  };
}

export function generateMemberCode(existingCodes: Set<string>): string {
  for (let i = 0; i < 30; i++) {
    const num = Math.floor(100000 + Math.random() * 900000);
    const code = `KXL-${num}`;
    if (!existingCodes.has(code)) return code;
  }
  return `KXL-${Date.now().toString().slice(-6)}`;
}

export function generateReservationCode(
  type: "standard" | "family",
  existingCount: number
): string {
  const prefix = type === "family" ? "KXL-FAM" : "KXL-ORD";
  const seq = 101 + existingCount + Math.floor(Math.random() * 90);
  return `${prefix}-${seq}`;
}

export function findCustomerByIdentifier(
  customers: Customer[],
  rawInput: string
): Customer | undefined {
  const cleaned = normalizeAsciiDigits(rawInput).trim();
  if (!cleaned) return undefined;
  const upper = cleaned.toUpperCase();
  const lower = cleaned.toLowerCase();
  const digits = normalizeAdminPhone(cleaned);

  let extractedCode = upper;
  const codeMatch = upper.match(/KXL[\s-]?(\d{5,8})/);
  if (codeMatch) {
    extractedCode = `KXL-${codeMatch[1]}`;
  } else if (/^\d{6}$/.test(cleaned)) {
    extractedCode = `KXL-${cleaned}`;
  }

  return customers.find(
    (c) =>
      c.memberCode.toUpperCase() === extractedCode ||
      c.id === cleaned ||
      (Boolean(c.email) && c.email!.toLowerCase() === lower) ||
      (digits.length >= 6 && normalizeAdminPhone(c.phone) === digits)
  );
}

export function verifyStaffPin(
  pinHeader: string | null | undefined,
  db: DatabaseSchema
): boolean {
  if (!pinHeader) return false;
  return pinHeader.trim() === db.settings.staffPin;
}

export function sortReservationsNewest(
  reservations: Reservation[]
): Reservation[] {
  return [...reservations].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

// ============================================================================
// SUPABASE HEALTH & CONNECTION STATUS
// ============================================================================
export async function getSupabaseConnectionStatus(): Promise<{
  configured: boolean;
  connected: boolean;
  schemaReady: boolean;
  projectUrl: string;
  storageMode: StorageMode;
  message: string;
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabase = createServerDataClient();
  if (!supabase || !url) {
    return {
      configured: false,
      connected: false,
      schemaReady: false,
      projectUrl: "",
      storageMode: "local_fallback",
      message: "Missing NEXT_PUBLIC_SUPABASE_URL or publishable key",
    };
  }

  try {
    // Use real SELECT (not HEAD) because PostgREST/supabase-js HEAD can return 204 even when table is absent
    const { error } = await supabase.from("products").select("id").limit(1);

    if (!error) {
      return {
        configured: true,
        connected: true,
        schemaReady: true,
        projectUrl: url,
        storageMode: "supabase",
        message: "Connected to Supabase Postgres (live schema active)",
      };
    }

    if (isMissingSchemaError(error)) {
      return {
        configured: true,
        connected: true,
        schemaReady: false,
        projectUrl: url,
        storageMode: "local_fallback",
        message:
          "Connected to Supabase project, awaiting SQL migration (running seamlessly on local fallback until SQL runs)",
      };
    }

    return {
      configured: true,
      connected: false,
      schemaReady: false,
      projectUrl: url,
      storageMode: "local_fallback",
      message: error.message || "Supabase query error",
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      schemaReady: false,
      projectUrl: url,
      storageMode: "local_fallback",
      message: err instanceof Error ? err.message : "Network error reaching Supabase",
    };
  }
}

// ============================================================================
// HARDENED ADMIN AUTH (Phone + Salted Scrypt Passcode + Audit Trail)
// ============================================================================
export async function loginAdminWithPhoneAndPasscode(
  rawPhone: string,
  rawPasscode: string,
  clientIp = "local"
): Promise<{
  ok: boolean;
  token?: string;
  expiresAt?: Date;
  admin?: Omit<AuthenticatedAdmin, "tokenHash">;
  error?: string;
  errorAr?: string;
}> {
  const phone = normalizeAdminPhone(rawPhone);
  const passcode = normalizeAsciiDigits(rawPasscode).trim();

  if (phone.length < 8) {
    return {
      ok: false,
      error: "Please enter a valid admin phone number",
      errorAr: "من فضلك ادخل رقم تليفون صحيح للإدارة",
    };
  }
  if (passcode.length < 4) {
    return {
      ok: false,
      error: "Please enter your admin security passcode",
      errorAr: "من فضلك ادخل رمز أمان الإدارة",
    };
  }

  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + ADMIN_SESSION_TTL_MS);

  const supabase = createServerDataClient();
  if (supabase) {
    try {
      const { data: authRows, error: authErr } = await supabase.rpc(
        "kixol_admin_get_auth",
        { p_phone: phone }
      );

      if (!authErr && Array.isArray(authRows)) {
        if (authRows.length === 0) {
          return {
            ok: false,
            error: "Invalid phone number or security passcode",
            errorAr: "رقم التليفون أو رمز الأمان غير صحيح",
          };
        }
        const row = authRows[0] as {
          admin_id: string;
          phone: string;
          name: string;
          role: string;
          passcode_hash: string | null;
        };

        if (!verifyAdminPasscode(passcode, row.passcode_hash)) {
          return {
            ok: false,
            error: "Invalid phone number or security passcode",
            errorAr: "رقم التليفون أو رمز الأمان غير صحيح",
          };
        }

        const { error: sessErr } = await supabase.rpc("kixol_admin_login", {
          p_phone: phone,
          p_token_hash: tokenHash,
          p_expires_at: expiresAt.toISOString(),
        });

        if (!sessErr) {
          return {
            ok: true,
            token: rawToken,
            expiresAt,
            admin: {
              adminId: row.admin_id,
              phone: row.phone || phone,
              name: row.name || "Kixol Admin",
              role: (row.role as AuthenticatedAdmin["role"]) || "owner",
              storageMode: "supabase",
            },
          };
        }
      }
    } catch {
      // Fall back to local JSON when Supabase schema is not yet applied
    }
  }

  // Local / Serverless fallback authentication with salted scrypt + signed stateless HMAC token
  const localResult = await mutateDatabase((db) => {
    const user = db.adminUsers.find(
      (u) => u.isActive && normalizeAdminPhone(u.phone) === phone
    );

    if (!user || !verifyAdminPasscode(passcode, user.passcodeHash)) {
      db.auditLogs = db.auditLogs || [];
      db.auditLogs.unshift({
        id: `aud_${crypto.randomBytes(4).toString("hex")}`,
        timestamp: new Date().toISOString(),
        adminPhone: phone,
        adminName: user?.name || "Unknown",
        action: "login_failed",
        details: "Failed admin login attempt",
        ip: clientIp,
      });
      db.auditLogs = db.auditLogs.slice(0, 60);
      return null;
    }

    // Upgrade legacy row without stored scrypt hash on first valid login
    if (!user.passcodeHash) {
      user.passcodeHash = hashAdminPasscode(passcode);
    }

    const signedFallbackToken = signFallbackSessionToken(
      {
        adminId: user.id,
        phone: user.phone,
        name: user.name,
        role: user.role,
      },
      expiresAt
    );
    const signedTokenHash = hashSessionToken(signedFallbackToken);

    const nowMs = Date.now();
    db.adminSessions = db.adminSessions.filter(
      (s) => new Date(s.expiresAt).getTime() > nowMs
    );
    db.adminSessions.push({
      tokenHash: signedTokenHash,
      adminId: user.id,
      phone: user.phone,
      name: user.name,
      expiresAt: expiresAt.toISOString(),
      createdAt: new Date().toISOString(),
    });

    db.auditLogs = db.auditLogs || [];
    db.auditLogs.unshift({
      id: `aud_${crypto.randomBytes(4).toString("hex")}`,
      timestamp: new Date().toISOString(),
      adminPhone: user.phone,
      adminName: user.name,
      action: "login_success",
      details: "Signed into Kixol Admin",
      ip: clientIp,
    });
    db.auditLogs = db.auditLogs.slice(0, 60);
    return { user, signedFallbackToken };
  });

  if (!localResult) {
    return {
      ok: false,
      error: "Invalid phone number or security passcode",
      errorAr: "رقم التليفون أو رمز الأمان غير صحيح",
    };
  }

  return {
    ok: true,
    token: localResult.signedFallbackToken,
    expiresAt,
    admin: {
      adminId: localResult.user.id,
      phone: localResult.user.phone,
      name: localResult.user.name,
      role: localResult.user.role,
      storageMode: "local_fallback",
    },
  };
}

export async function recordAdminAuditEvent(
  admin: AuthenticatedAdmin,
  action: string,
  details: string,
  ip = "local"
): Promise<void> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      try {
        await supabase.from("admin_audit_logs").insert({
          id: `aud_${crypto.randomBytes(4).toString("hex")}`,
          admin_phone: admin.phone,
          admin_name: admin.name,
          action,
          details,
          ip,
        });
        return;
      } catch {
        // Ignore if table optional
      }
    }
  }

  await mutateDatabase((db) => {
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.unshift({
      id: `aud_${crypto.randomBytes(4).toString("hex")}`,
      timestamp: new Date().toISOString(),
      adminPhone: admin.phone,
      adminName: admin.name,
      action,
      details,
      ip,
    });
    db.auditLogs = db.auditLogs.slice(0, 60);
  });
}

export async function getAdminAuditLogs(admin: AuthenticatedAdmin): Promise<{
  auditLogs: AdminAuditLog[];
  activeSessionsCount: number;
}> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      try {
        const [logsRes, sessRes] = await Promise.all([
          supabase
            .from("admin_audit_logs")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(30),
          supabase
            .from("admin_sessions")
            .select("token_hash")
            .gt("expires_at", new Date().toISOString()),
        ]);
        if (!logsRes.error) {
          return {
            auditLogs: (logsRes.data || []).map((r) => ({
              id: String(r.id),
              timestamp: String(r.created_at),
              adminPhone: String(r.admin_phone),
              adminName: String(r.admin_name),
              action: String(r.action),
              details: String(r.details),
              ip: r.ip ? String(r.ip) : undefined,
            })),
            activeSessionsCount: sessRes.data?.length || 1,
          };
        }
      } catch {
        // Fallback
      }
    }
  }

  const db = await readDatabase();
  const nowMs = Date.now();
  const activeSessionsCount = db.adminSessions.filter(
    (s) => new Date(s.expiresAt).getTime() > nowMs
  ).length;
  return {
    auditLogs: (db.auditLogs || []).slice(0, 30),
    activeSessionsCount: Math.max(1, activeSessionsCount),
  };
}

export async function changeAdminPasscode(
  currentPasscode: string,
  newPasscode: string,
  admin: AuthenticatedAdmin
): Promise<{ ok: boolean; error?: string; errorAr?: string }> {
  const nextHash = hashAdminPasscode(newPasscode);

  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const { data: userRow } = await supabase
        .from("admin_users")
        .select("id, passcode_hash")
        .eq("id", admin.adminId)
        .maybeSingle();

      if (
        !userRow ||
        !verifyAdminPasscode(
          currentPasscode,
          userRow.passcode_hash as string | null
        )
      ) {
        return {
          ok: false,
          error: "Current security passcode is incorrect",
          errorAr: "رمز الأمان الحالي غير صحيح",
        };
      }

      const { error } = await supabase
        .from("admin_users")
        .update({ passcode_hash: nextHash })
        .eq("id", admin.adminId);
      if (error) {
        return { ok: false, error: error.message };
      }
      await recordAdminAuditEvent(
        admin,
        "passcode_changed",
        "Updated admin security passcode"
      );
      return { ok: true };
    }
  }

  return mutateDatabase((db) => {
    const user = db.adminUsers.find((u) => u.id === admin.adminId);
    if (!user || !verifyAdminPasscode(currentPasscode, user.passcodeHash)) {
      return {
        ok: false,
        error: "Current security passcode is incorrect",
        errorAr: "رمز الأمان الحالي غير صحيح",
      };
    }
    user.passcodeHash = nextHash;
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.unshift({
      id: `aud_${crypto.randomBytes(4).toString("hex")}`,
      timestamp: new Date().toISOString(),
      adminPhone: admin.phone,
      adminName: admin.name,
      action: "passcode_changed",
      details: "Updated admin security passcode",
    });
    return { ok: true };
  });
}

export async function revokeAllAdminSessions(
  admin: AuthenticatedAdmin,
  keepCurrent = true
): Promise<number> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      let query = supabase.from("admin_sessions").delete();
      if (keepCurrent) {
        query = query.neq("token_hash", admin.tokenHash);
      } else {
        query = query.not("token_hash", "is", null);
      }
      await query;
      await recordAdminAuditEvent(
        admin,
        "sessions_revoked",
        keepCurrent
          ? "Logged out all other admin devices"
          : "Revoked all admin sessions"
      );
      return 1;
    }
  }

  return mutateDatabase((db) => {
    const before = db.adminSessions.length;
    db.adminSessions = keepCurrent
      ? db.adminSessions.filter((s) => s.tokenHash === admin.tokenHash)
      : [];
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.unshift({
      id: `aud_${crypto.randomBytes(4).toString("hex")}`,
      timestamp: new Date().toISOString(),
      adminPhone: admin.phone,
      adminName: admin.name,
      action: "sessions_revoked",
      details: keepCurrent
        ? "Logged out all other admin devices"
        : "Revoked all admin sessions",
    });
    return Math.max(0, before - db.adminSessions.length);
  });
}

export async function deleteCustomerRecord(
  codeOrId: string,
  admin: AuthenticatedAdmin
): Promise<boolean> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const target = await lookupCustomerRecord(codeOrId, admin.tokenHash);
      if (!target) return false;
      const { error } = await supabase
        .from("customers")
        .delete()
        .eq("id", target.id);
      if (error) throw new Error(error.message);
      await recordAdminAuditEvent(
        admin,
        "customer_deleted",
        `Deleted member ${target.name} (${target.memberCode})`
      );
      return true;
    }
  }

  return mutateDatabase((db) => {
    const found = findCustomerByIdentifier(db.customers, codeOrId);
    if (!found) return false;
    db.customers = db.customers.filter((c) => c.id !== found.id);
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.unshift({
      id: `aud_${crypto.randomBytes(4).toString("hex")}`,
      timestamp: new Date().toISOString(),
      adminPhone: admin.phone,
      adminName: admin.name,
      action: "customer_deleted",
      details: `Deleted member ${found.name} (${found.memberCode})`,
    });
    return true;
  });
}

export async function getAuthenticatedAdmin(
  request?: NextRequest
): Promise<AuthenticatedAdmin | null> {
  const rawToken = await readAdminTokenFromRequest(request);
  if (!rawToken) {
    console.warn("[admin-auth] Missing kixol_admin_session cookie");
    return null;
  }
  const tokenHash = hashSessionToken(rawToken);

  const supabase = createServerDataClient({ "x-kixol-admin-token": tokenHash });
  if (supabase) {
    try {
      const { data, error } = await supabase.rpc("kixol_admin_me", {
        p_token_hash: tokenHash,
      });

      if (!error) {
        if (Array.isArray(data) && data.length > 0 && data[0].ok) {
          return {
            adminId: String(data[0].admin_id),
            phone: String(data[0].phone),
            name: String(data[0].name),
            role: (data[0].role as AuthenticatedAdmin["role"]) || "owner",
            tokenHash,
            storageMode: "supabase",
          };
        }
        return null;
      }

      if (!isMissingSchemaError(error)) {
        console.warn("[admin-auth] Supabase RPC error:", error.code, error.message);
      }
    } catch (err) {
      console.warn(
        "[admin-auth] Supabase RPC threw:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  const db = await readDatabase();
  const nowMs = Date.now();
  const session = db.adminSessions.find(
    (s) => s.tokenHash === tokenHash && new Date(s.expiresAt).getTime() > nowMs
  );
  if (session) {
    const user = db.adminUsers.find(
      (u) => u.id === session.adminId && u.isActive
    );
    if (!user) return null;

    return {
      adminId: user.id,
      phone: user.phone,
      name: user.name,
      role: user.role,
      tokenHash,
      storageMode: "local_fallback",
    };
  }

  // Stateless HMAC verification for ephemeral serverless containers (Vercel / Netlify)
  if (!revokedFallbackHashes.has(tokenHash)) {
    const verified = verifyFallbackSessionToken(rawToken);
    if (verified) {
      const matchedUser = db.adminUsers.find(
        (u) =>
          u.isActive &&
          (u.id === verified.adminId ||
            normalizeAdminPhone(u.phone) === normalizeAdminPhone(verified.phone))
      );
      return {
        adminId: matchedUser?.id || verified.adminId,
        phone: matchedUser?.phone || verified.phone,
        name: matchedUser?.name || verified.name,
        role: matchedUser?.role || verified.role,
        tokenHash,
        storageMode: "local_fallback",
      };
    }
  }

  return null;
}

export async function logoutAdmin(request?: NextRequest): Promise<void> {
  const rawToken = await readAdminTokenFromRequest(request);
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  revokedFallbackHashes.add(tokenHash);

  const supabase = createServerDataClient({ "x-kixol-admin-token": tokenHash });
  if (supabase) {
    try {
      await supabase.rpc("kixol_admin_logout", { p_token_hash: tokenHash });
    } catch {
      // Ignore
    }
  }

  await mutateDatabase((db) => {
    db.adminSessions = db.adminSessions.filter((s) => s.tokenHash !== tokenHash);
  });
}

// ============================================================================
// CATALOG: PRODUCTS, EXTRAS & SETTINGS
// ============================================================================
export async function getCatalogData(options?: {
  includeInactive?: boolean;
  adminTokenHash?: string;
}): Promise<{
  products: ProductItem[];
  extraToppings: ExtraAddon[];
  settings: StoreSettings;
  storageMode: StorageMode;
}> {
  const headers = options?.adminTokenHash
    ? { "x-kixol-admin-token": options.adminTokenHash }
    : undefined;
  const supabase = createServerDataClient(headers);

  if (supabase) {
    try {
      let prodQuery = supabase
        .from("products")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (!options?.includeInactive) {
        prodQuery = prodQuery.eq("is_active", true);
      }

      let extraQuery = supabase
        .from("extra_toppings")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (!options?.includeInactive) {
        extraQuery = extraQuery.eq("is_active", true);
      }

      const [prodRes, extraRes, setRes] = await Promise.all([
        prodQuery,
        extraQuery,
        supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
      ]);

      if (!prodRes.error && !extraRes.error) {
        const products = (prodRes.data || []).map((r) =>
          mapProductRow(r as Record<string, unknown>)
        );
        const extraToppings = (extraRes.data || []).map((r) =>
          mapExtraRow(r as Record<string, unknown>)
        );
        const settings: StoreSettings = {
          staffPin: "1234",
          stampsForFree: Number(setRes.data?.stamps_for_free ?? 9),
          birthdayDiscountPercent: Number(
            setRes.data?.birthday_discount_percent ?? 50
          ),
        };
        return {
          products,
          extraToppings,
          settings,
          storageMode: "supabase",
        };
      }

      if (!isMissingSchemaError(prodRes.error || extraRes.error)) {
        console.warn("[getCatalogData] Supabase error:", prodRes.error?.message || extraRes.error?.message);
      }
    } catch {
      // Fall back to local
    }
  }

  const db = await readDatabase();
  const products = [...db.products]
    .filter((p) => (options?.includeInactive ? true : p.isActive !== false))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const extraToppings = [...db.extraToppings]
    .filter((e) => (options?.includeInactive ? true : e.isActive !== false))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  return {
    products,
    extraToppings,
    settings: db.settings,
    storageMode: "local_fallback",
  };
}

export async function createProductRecord(
  input: Omit<ProductItem, "id" | "slug"> & { id?: string; slug?: string },
  admin: AuthenticatedAdmin
): Promise<ProductItem> {
  const baseSlug =
    (input.slug || input.nameEn || input.nameAr || "item")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `kixol-${Date.now().toString(36)}`;
  const uniqueSuffix = crypto.randomBytes(2).toString("hex");
  const id = input.id || `${baseSlug}-${uniqueSuffix}`;
  const slug = input.slug || id;

  const product: ProductItem = {
    id,
    slug,
    category: input.category || "sauce",
    nameEn: input.nameEn.trim(),
    nameAr: input.nameAr.trim(),
    toppingEn: input.toppingEn.trim(),
    toppingAr: input.toppingAr.trim(),
    toppingPrice: Math.max(0, Math.round(Number(input.toppingPrice) || 0)),
    smallPrice: Math.max(0, Math.round(Number(input.smallPrice) || 0)),
    mediumPrice: Math.max(0, Math.round(Number(input.mediumPrice) || 0)),
    descriptionEn: (input.descriptionEn || "").trim(),
    descriptionAr: (input.descriptionAr || "").trim(),
    badgeEn: input.badgeEn?.trim() || undefined,
    badgeAr: input.badgeAr?.trim() || undefined,
    image: input.image?.trim() || "",
    underToppingLayerImage: input.underToppingLayerImage?.trim() || undefined,
    toppingLayerImage: input.toppingLayerImage?.trim() || undefined,
    layerAccent: input.layerAccent || "#632713",
    defaultView:
      input.image?.trim() && input.defaultView === "photo" ? "photo" : "layers",
    isActive: input.isActive !== false,
    isOutOfStock: Boolean(input.isOutOfStock),
    sortOrder: Number(input.sortOrder ?? 99),
  };

  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const insertPayload: Record<string, unknown> = {
        id: product.id,
        slug: product.slug,
        category: product.category,
        name_en: product.nameEn,
        name_ar: product.nameAr,
        topping_en: product.toppingEn,
        topping_ar: product.toppingAr,
        topping_price: product.toppingPrice,
        small_price: product.smallPrice,
        medium_price: product.mediumPrice,
        description_en: product.descriptionEn,
        description_ar: product.descriptionAr,
        badge_en: product.badgeEn ?? null,
        badge_ar: product.badgeAr ?? null,
        image: product.image,
        under_topping_layer_image: product.underToppingLayerImage ?? null,
        topping_layer_image: product.toppingLayerImage ?? null,
        layer_accent: product.layerAccent ?? "#632713",
        default_view: product.defaultView ?? "layers",
        is_active: product.isActive !== false,
        is_out_of_stock: Boolean(product.isOutOfStock),
        sort_order: product.sortOrder ?? 99,
      };

      let { data, error } = await supabase
        .from("products")
        .insert(insertPayload)
        .select("*")
        .single();

      if (error && isMissingColumnError(error, "is_out_of_stock")) {
        delete insertPayload.is_out_of_stock;
        const baseAccent = String(insertPayload.layer_accent || "#632713").replace(
          PRODUCT_OUT_TAG,
          ""
        );
        insertPayload.layer_accent = product.isOutOfStock
          ? `${baseAccent}${PRODUCT_OUT_TAG}`
          : baseAccent;
        const retry = await supabase
          .from("products")
          .insert(insertPayload)
          .select("*")
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        throw new Error(error.message);
      }
      return mapProductRow(data as Record<string, unknown>);
    }
  }

  return mutateDatabase((db) => {
    const nextOrder =
      product.sortOrder === 99 ? db.products.length + 1 : product.sortOrder;
    const saved = { ...product, sortOrder: nextOrder };
    db.products.push(saved);
    return saved;
  });
}

export async function updateProductRecord(
  id: string,
  patch: Partial<ProductItem>,
  admin: AuthenticatedAdmin
): Promise<ProductItem | null> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.category !== undefined) dbPatch.category = patch.category;
      if (patch.nameEn !== undefined) dbPatch.name_en = patch.nameEn.trim();
      if (patch.nameAr !== undefined) dbPatch.name_ar = patch.nameAr.trim();
      if (patch.toppingEn !== undefined) dbPatch.topping_en = patch.toppingEn.trim();
      if (patch.toppingAr !== undefined) dbPatch.topping_ar = patch.toppingAr.trim();
      if (patch.toppingPrice !== undefined)
        dbPatch.topping_price = Math.max(0, Math.round(Number(patch.toppingPrice) || 0));
      if (patch.smallPrice !== undefined)
        dbPatch.small_price = Math.max(0, Math.round(Number(patch.smallPrice) || 0));
      if (patch.mediumPrice !== undefined)
        dbPatch.medium_price = Math.max(0, Math.round(Number(patch.mediumPrice) || 0));
      if (patch.descriptionEn !== undefined)
        dbPatch.description_en = patch.descriptionEn.trim();
      if (patch.descriptionAr !== undefined)
        dbPatch.description_ar = patch.descriptionAr.trim();
      if (patch.badgeEn !== undefined) dbPatch.badge_en = patch.badgeEn.trim() || null;
      if (patch.badgeAr !== undefined) dbPatch.badge_ar = patch.badgeAr.trim() || null;
      if (patch.image !== undefined) dbPatch.image = patch.image;
      if (patch.underToppingLayerImage !== undefined)
        dbPatch.under_topping_layer_image = patch.underToppingLayerImage || null;
      if (patch.toppingLayerImage !== undefined)
        dbPatch.topping_layer_image = patch.toppingLayerImage || null;
      if (patch.layerAccent !== undefined) dbPatch.layer_accent = patch.layerAccent;
      if (patch.defaultView !== undefined) dbPatch.default_view = patch.defaultView;
      if (patch.isActive !== undefined) dbPatch.is_active = Boolean(patch.isActive);
      if (patch.isOutOfStock !== undefined)
        dbPatch.is_out_of_stock = Boolean(patch.isOutOfStock);
      if (patch.sortOrder !== undefined) dbPatch.sort_order = Number(patch.sortOrder);

      let { data, error } = await supabase
        .from("products")
        .update(dbPatch)
        .eq("id", id)
        .select("*")
        .maybeSingle();

      if (error && isMissingColumnError(error, "is_out_of_stock")) {
        const wantOutOfStock = Boolean(patch.isOutOfStock);
        delete dbPatch.is_out_of_stock;
        const { data: currRow } = await supabase
          .from("products")
          .select("layer_accent")
          .eq("id", id)
          .maybeSingle();
        const currAccent = String(
          dbPatch.layer_accent ?? currRow?.layer_accent ?? "#632713"
        )
          .replace(PRODUCT_OUT_TAG, "")
          .trim() || "#632713";
        dbPatch.layer_accent = wantOutOfStock
          ? `${currAccent}${PRODUCT_OUT_TAG}`
          : currAccent;

        const retry = await supabase
          .from("products")
          .update(dbPatch)
          .eq("id", id)
          .select("*")
          .maybeSingle();
        data = retry.data;
        error = retry.error;
      }

      if (error) throw new Error(error.message);
      return data ? mapProductRow(data as Record<string, unknown>) : null;
    }
  }

  return mutateDatabase((db) => {
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const current = db.products[idx];
    const updated: ProductItem = {
      ...current,
      ...patch,
      id: current.id,
      slug: current.slug,
      smallPrice:
        patch.smallPrice !== undefined
          ? Math.max(0, Math.round(Number(patch.smallPrice) || 0))
          : current.smallPrice,
      mediumPrice:
        patch.mediumPrice !== undefined
          ? Math.max(0, Math.round(Number(patch.mediumPrice) || 0))
          : current.mediumPrice,
      toppingPrice:
        patch.toppingPrice !== undefined
          ? Math.max(0, Math.round(Number(patch.toppingPrice) || 0))
          : current.toppingPrice,
    };
    db.products[idx] = updated;
    return updated;
  });
}

export async function deleteProductRecord(
  id: string,
  admin: AuthenticatedAdmin
): Promise<boolean> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return true;
    }
  }

  return mutateDatabase((db) => {
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== id);
    return db.products.length < before;
  });
}

export async function createExtraRecord(
  input: Omit<ExtraAddon, "id"> & { id?: string },
  admin: AuthenticatedAdmin
): Promise<ExtraAddon> {
  const id = input.id || `extra-${crypto.randomBytes(3).toString("hex")}`;
  const extra: ExtraAddon = {
    id,
    nameEn: input.nameEn.trim(),
    nameAr: input.nameAr.trim(),
    descriptionEn: (input.descriptionEn || "").trim(),
    descriptionAr: (input.descriptionAr || "").trim(),
    price: Math.max(0, Math.round(Number(input.price) || 0)),
    category: input.category || "sauce",
    isActive: input.isActive !== false,
    isOutOfStock: Boolean(input.isOutOfStock),
    sortOrder: Number(input.sortOrder ?? 99),
  };

  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const extraInsert: Record<string, unknown> = {
        id: extra.id,
        name_en: extra.nameEn,
        name_ar: extra.nameAr,
        description_en: extra.descriptionEn,
        description_ar: extra.descriptionAr,
        price: extra.price,
        category: extra.category,
        is_active: extra.isActive !== false,
        is_out_of_stock: Boolean(extra.isOutOfStock),
        sort_order: extra.sortOrder ?? 99,
      };
      let { data, error } = await supabase
        .from("extra_toppings")
        .insert(extraInsert)
        .select("*")
        .single();
      if (error && isMissingColumnError(error, "is_out_of_stock")) {
        delete extraInsert.is_out_of_stock;
        const cleanDesc = String(extraInsert.description_en || "").replace(
          /\s*\[OUT_OF_STOCK\]/g,
          ""
        );
        extraInsert.description_en = extra.isOutOfStock
          ? `${cleanDesc}${EXTRA_OUT_TAG}`.trim()
          : cleanDesc;
        const retry = await supabase
          .from("extra_toppings")
          .insert(extraInsert)
          .select("*")
          .single();
        data = retry.data;
        error = retry.error;
      }
      if (error) throw new Error(error.message);
      return mapExtraRow(data as Record<string, unknown>);
    }
  }

  return mutateDatabase((db) => {
    const saved = { ...extra, sortOrder: db.extraToppings.length + 1 };
    db.extraToppings.push(saved);
    return saved;
  });
}

export async function updateExtraRecord(
  id: string,
  patch: Partial<ExtraAddon>,
  admin: AuthenticatedAdmin
): Promise<ExtraAddon | null> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.nameEn !== undefined) dbPatch.name_en = patch.nameEn.trim();
      if (patch.nameAr !== undefined) dbPatch.name_ar = patch.nameAr.trim();
      if (patch.descriptionEn !== undefined)
        dbPatch.description_en = patch.descriptionEn.trim();
      if (patch.descriptionAr !== undefined)
        dbPatch.description_ar = patch.descriptionAr.trim();
      if (patch.price !== undefined)
        dbPatch.price = Math.max(0, Math.round(Number(patch.price) || 0));
      if (patch.category !== undefined) dbPatch.category = patch.category;
      if (patch.isActive !== undefined) dbPatch.is_active = Boolean(patch.isActive);
      if (patch.isOutOfStock !== undefined)
        dbPatch.is_out_of_stock = Boolean(patch.isOutOfStock);
      if (patch.sortOrder !== undefined) dbPatch.sort_order = Number(patch.sortOrder);

      let { data, error } = await supabase
        .from("extra_toppings")
        .update(dbPatch)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error && isMissingColumnError(error, "is_out_of_stock")) {
        const wantOut = Boolean(patch.isOutOfStock);
        delete dbPatch.is_out_of_stock;
        const { data: currEx } = await supabase
          .from("extra_toppings")
          .select("description_en")
          .eq("id", id)
          .maybeSingle();
        const baseDesc = String(
          dbPatch.description_en ?? currEx?.description_en ?? ""
        )
          .replace(/\s*\[OUT_OF_STOCK\]/g, "")
          .trim();
        dbPatch.description_en = wantOut
          ? `${baseDesc}${EXTRA_OUT_TAG}`.trim()
          : baseDesc;
        const retry = await supabase
          .from("extra_toppings")
          .update(dbPatch)
          .eq("id", id)
          .select("*")
          .maybeSingle();
        data = retry.data;
        error = retry.error;
      }
      if (error) throw new Error(error.message);
      return data ? mapExtraRow(data as Record<string, unknown>) : null;
    }
  }

  return mutateDatabase((db) => {
    const idx = db.extraToppings.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    db.extraToppings[idx] = {
      ...db.extraToppings[idx],
      ...patch,
      id: db.extraToppings[idx].id,
      price:
        patch.price !== undefined
          ? Math.max(0, Math.round(Number(patch.price) || 0))
          : db.extraToppings[idx].price,
    };
    return db.extraToppings[idx];
  });
}

export async function deleteExtraRecord(
  id: string,
  admin: AuthenticatedAdmin
): Promise<boolean> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const { error } = await supabase.from("extra_toppings").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return true;
    }
  }

  return mutateDatabase((db) => {
    const before = db.extraToppings.length;
    db.extraToppings = db.extraToppings.filter((e) => e.id !== id);
    return db.extraToppings.length < before;
  });
}

// ============================================================================
// ADMIN PHONES MANAGEMENT
// ============================================================================
export async function listAdminPhoneUsers(
  admin: AuthenticatedAdmin
): Promise<AdminUser[]> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const { data, error } = await supabase
        .from("admin_users")
        .select("*")
        .order("created_at", { ascending: true });
      if (!error && data) {
        return data.map((row) => ({
          id: String(row.id),
          phone: String(row.phone),
          name: String(row.name),
          role: (row.role as AdminUser["role"]) || "manager",
          isActive: row.is_active !== false,
          createdAt: String(row.created_at),
        }));
      }
    }
  }

  const db = await readDatabase();
  // Never leak passcodeHash to client
  return db.adminUsers.map((u) => ({
    id: u.id,
    phone: u.phone,
    name: u.name,
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt,
  }));
}

export async function addAdminPhoneUser(
  input: {
    phone: string;
    name: string;
    role?: AdminUser["role"];
    passcode?: string;
  },
  admin: AuthenticatedAdmin
): Promise<AdminUser> {
  const cleanPhone = normalizeAdminPhone(input.phone);
  if (cleanPhone.length < 8) {
    throw new Error("Invalid phone number");
  }
  const passcodeRaw = (input.passcode || DEFAULT_ADMIN_PASSCODE).trim();
  if (passcodeRaw.length < 4) {
    throw new Error("Security passcode must be at least 4 characters");
  }
  const passcodeHash = hashAdminPasscode(passcodeRaw);

  const newUser: AdminUser = {
    id: `adm_${crypto.randomBytes(4).toString("hex")}`,
    phone: cleanPhone,
    name: input.name.trim() || "Kixol Staff",
    role: input.role || "manager",
    passcodeHash,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const { data, error } = await supabase
        .from("admin_users")
        .insert({
          id: newUser.id,
          phone: newUser.phone,
          name: newUser.name,
          role: newUser.role,
          passcode_hash: passcodeHash,
          is_active: true,
        })
        .select("id, phone, name, role, is_active, created_at")
        .single();
      if (error) throw new Error(error.message);
      return {
        id: String(data.id),
        phone: String(data.phone),
        name: String(data.name),
        role: (data.role as AdminUser["role"]) || "manager",
        isActive: data.is_active !== false,
        createdAt: String(data.created_at),
      };
    }
  }

  return mutateDatabase((db) => {
    const exists = db.adminUsers.find(
      (u) => normalizeAdminPhone(u.phone) === cleanPhone
    );
    if (exists) {
      throw new Error("Phone number already registered as admin");
    }
    db.adminUsers.push(newUser);
    return {
      id: newUser.id,
      phone: newUser.phone,
      name: newUser.name,
      role: newUser.role,
      isActive: newUser.isActive,
      createdAt: newUser.createdAt,
    };
  });
}

export async function removeAdminPhoneUser(
  id: string,
  admin: AuthenticatedAdmin
): Promise<boolean> {
  if (id === admin.adminId) {
    throw new Error("Cannot delete your own active admin account");
  }
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const { error } = await supabase.from("admin_users").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return true;
    }
  }

  return mutateDatabase((db) => {
    const before = db.adminUsers.length;
    db.adminUsers = db.adminUsers.filter((u) => u.id !== id);
    db.adminSessions = db.adminSessions.filter((s) => s.adminId !== id);
    return db.adminUsers.length < before;
  });
}

// ============================================================================
// QR LOYALTY CUSTOMERS (Supabase first -> Local Fallback)
// ============================================================================
function extractCleanLookupKey(rawInput: string): string {
  const cleaned = normalizeAsciiDigits(rawInput).trim();
  const upper = cleaned.toUpperCase();
  const codeMatch = upper.match(/KXL[\s-]?(\d{5,8})/);
  if (codeMatch) return `KXL-${codeMatch[1]}`;
  if (/^\d{6}$/.test(cleaned)) return `KXL-${cleaned}`;
  if (cleaned.includes("@")) return cleaned.toLowerCase();
  const digits = normalizeAdminPhone(cleaned);
  if (digits.length >= 8 && !/[a-zA-Z]/.test(cleaned)) return digits;
  return cleaned;
}

export async function lookupCustomerRecord(
  rawIdentifier: string,
  adminTokenHash?: string
): Promise<CustomerView | null> {
  const lookupKey = extractCleanLookupKey(rawIdentifier);
  if (!lookupKey) return null;

  const headers: Record<string, string> = {
    "x-kixol-customer-lookup": lookupKey,
  };
  if (adminTokenHash) headers["x-kixol-admin-token"] = adminTokenHash;

  const supabase = createServerDataClient(headers);
  if (supabase) {
    try {
      // 1. Primary path: SECURITY DEFINER normalized lookup RPC (immune to phone format & header quirks)
      const { data: rpcRows, error: rpcErr } = await supabase.rpc(
        "kixol_lookup_customer",
        { p_query: lookupKey }
      );

      if (!rpcErr && Array.isArray(rpcRows)) {
        if (rpcRows.length === 0) return null;
        const custRow = rpcRows[0] as Record<string, unknown>;
        const logClient = createServerDataClient({
          "x-kixol-customer-lookup": String(custRow.member_code),
          ...(adminTokenHash ? { "x-kixol-admin-token": adminTokenHash } : {}),
        });
        const [logsRes, setRes] = await Promise.all([
          logClient
            ? logClient
                .from("purchase_logs")
                .select("*")
                .eq("customer_id", String(custRow.id))
                .order("created_at", { ascending: false })
                .limit(50)
            : Promise.resolve({ data: [] }),
          supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
        ]);
        const logs = (logsRes.data || []).map((r) =>
          mapPurchaseLogRow(r as Record<string, unknown>)
        );
        return toCustomerView(
          mapCustomerRow(custRow, logs),
          Number(setRes.data?.stamps_for_free ?? 9),
          Number(setRes.data?.birthday_discount_percent ?? 50)
        );
      }

      // 2. Backwards-compatible fallback when older Supabase schema is active without kixol_lookup_customer RPC
      const phoneVariants =
        /^01\d{9}$/.test(lookupKey)
          ? `,phone.eq.2${lookupKey},phone.eq.+2${lookupKey}`
          : "";
      const [custRes, setRes] = await Promise.all([
        supabase
          .from("customers")
          .select("*")
          .or(
            `member_code.ilike.${lookupKey},phone.eq.${lookupKey}${phoneVariants},email.ilike.${lookupKey},id.eq.${lookupKey}`
          )
          .limit(1)
          .maybeSingle(),
        supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
      ]);

      if (!custRes.error) {
        if (!custRes.data) return null;
        const { data: logsData } = await supabase
          .from("purchase_logs")
          .select("*")
          .eq("customer_id", custRes.data.id)
          .order("created_at", { ascending: false })
          .limit(50);

        const logs = (logsData || []).map((r) =>
          mapPurchaseLogRow(r as Record<string, unknown>)
        );
        const customer = mapCustomerRow(
          custRes.data as Record<string, unknown>,
          logs
        );
        return toCustomerView(
          customer,
          Number(setRes.data?.stamps_for_free ?? 9),
          Number(setRes.data?.birthday_discount_percent ?? 50)
        );
      }

      if (!isMissingSchemaError(custRes.error)) {
        console.warn("[lookupCustomerRecord] Supabase error:", custRes.error.message);
      }
    } catch {
      // Fallback
    }
  }

  const db = await readDatabase();
  const found = findCustomerByIdentifier(db.customers, rawIdentifier);
  if (!found) return null;
  return toCustomerView(
    found,
    db.settings.stampsForFree,
    db.settings.birthdayDiscountPercent
  );
}

export async function listAllCustomersAdmin(admin: AuthenticatedAdmin): Promise<{
  customers: CustomerView[];
  birthdaysToday: CustomerView[];
  stats: {
    totalCustomers: number;
    totalPurchases: number;
    pendingFreeRewards: number;
    birthdaysTodayCount: number;
  };
}> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const [custRes, logsRes, setRes] = await Promise.all([
        supabase
          .from("customers")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("purchase_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(500),
        supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
      ]);

      if (!custRes.error) {
        const logsByCustomer = new Map<string, PurchaseLog[]>();
        for (const row of logsRes.data || []) {
          const cid = String(row.customer_id);
          const arr = logsByCustomer.get(cid) || [];
          if (arr.length < 30) {
            arr.push(mapPurchaseLogRow(row as Record<string, unknown>));
            logsByCustomer.set(cid, arr);
          }
        }
        const stampsForFree = Number(setRes.data?.stamps_for_free ?? 9);
        const bdayPct = Number(setRes.data?.birthday_discount_percent ?? 50);

        const views = (custRes.data || []).map((row) =>
          toCustomerView(
            mapCustomerRow(
              row as Record<string, unknown>,
              logsByCustomer.get(String(row.id)) || []
            ),
            stampsForFree,
            bdayPct
          )
        );
        const birthdaysToday = views.filter((c) => c.isBirthdayToday);
        return {
          customers: views,
          birthdaysToday,
          stats: {
            totalCustomers: views.length,
            totalPurchases: views.reduce((acc, c) => acc + c.totalPurchases, 0),
            pendingFreeRewards: views.reduce(
              (acc, c) => acc + c.freeRewardsAvailable,
              0
            ),
            birthdaysTodayCount: birthdaysToday.length,
          },
        };
      }
    }
  }

  const db = await readDatabase();
  const views = db.customers
    .map((c) =>
      toCustomerView(
        c,
        db.settings.stampsForFree,
        db.settings.birthdayDiscountPercent
      )
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  const birthdaysToday = views.filter((c) => c.isBirthdayToday);
  return {
    customers: views,
    birthdaysToday,
    stats: {
      totalCustomers: views.length,
      totalPurchases: views.reduce((acc, c) => acc + c.totalPurchases, 0),
      pendingFreeRewards: views.reduce(
        (acc, c) => acc + c.freeRewardsAvailable,
        0
      ),
      birthdaysTodayCount: birthdaysToday.length,
    },
  };
}

export async function registerCustomerRecord(input: {
  name: string;
  phone: string;
  email?: string;
  birthDate: string;
}): Promise<{ alreadyRegistered: boolean; customer: CustomerView }> {
  const phone = normalizeAdminPhone(input.phone);
  const email = String(input.email ?? "").trim().toLowerCase();
  const name = input.name.trim();
  const birthDate = input.birthDate.trim();

  // Check Supabase first
  const lookupPhoneClient = createServerDataClient({
    "x-kixol-customer-lookup": phone,
  });
  if (lookupPhoneClient) {
    try {
      const existingByPhone = await lookupCustomerRecord(phone);
      if (existingByPhone) {
        return { alreadyRegistered: true, customer: existingByPhone };
      }
      if (email) {
        const existingByEmail = await lookupCustomerRecord(email);
        if (existingByEmail) {
          return { alreadyRegistered: true, customer: existingByEmail };
        }
      }

      const memberCode = `KXL-${Math.floor(100000 + Math.random() * 900000)}`;
      const id = `cust_${crypto.randomBytes(6).toString("hex")}`;
      const insertClient = createServerDataClient({
        "x-kixol-customer-lookup": memberCode,
      });

      if (insertClient) {
        const { data, error } = await insertClient
          .from("customers")
          .insert({
            id,
            member_code: memberCode,
            name,
            phone,
            email,
            birth_date: birthDate,
          })
          .select("*")
          .single();

        if (!error && data) {
          const { data: setRow } = await insertClient
            .from("store_settings")
            .select("*")
            .eq("id", 1)
            .maybeSingle();
          return {
            alreadyRegistered: false,
            customer: toCustomerView(
              mapCustomerRow(data as Record<string, unknown>, []),
              Number(setRow?.stamps_for_free ?? 9),
              Number(setRow?.birthday_discount_percent ?? 50)
            ),
          };
        }

        if (error && !isMissingSchemaError(error)) {
          throw new Error(error.message);
        }
      }
    } catch (err) {
      if (err instanceof Error && !err.message.toLowerCase().includes("relation")) {
        // Fall through only on missing schema
      }
    }
  }

  // Local fallback
  const result = await mutateDatabase((db) => {
    const existingByPhone = db.customers.find(
      (c) => normalizeAdminPhone(c.phone) === phone
    );
    if (existingByPhone) {
      return {
        alreadyRegistered: true,
        customer: toCustomerView(
          existingByPhone,
          db.settings.stampsForFree,
          db.settings.birthdayDiscountPercent
        ),
      };
    }
    if (email) {
      const existingByEmail = db.customers.find(
        (c) => Boolean(c.email) && c.email!.toLowerCase() === email
      );
      if (existingByEmail) {
        return {
          alreadyRegistered: true,
          customer: toCustomerView(
            existingByEmail,
            db.settings.stampsForFree,
            db.settings.birthdayDiscountPercent
          ),
        };
      }
    }

    const existingCodes = new Set(db.customers.map((c) => c.memberCode));
    const newCustomer: Customer = {
      id: `cust_${crypto.randomBytes(6).toString("hex")}`,
      memberCode: generateMemberCode(existingCodes),
      name,
      phone,
      email,
      birthDate,
      stamps: 0,
      totalPurchases: 0,
      freeRewardsAvailable: 0,
      freeRewardsRedeemed: 0,
      birthdayDiscountRedeemedYear: null,
      purchases: [],
      createdAt: new Date().toISOString(),
    };
    db.customers.push(newCustomer);
    return {
      alreadyRegistered: false,
      customer: toCustomerView(
        newCustomer,
        db.settings.stampsForFree,
        db.settings.birthdayDiscountPercent
      ),
    };
  });

  return result;
}

export async function logCustomerPurchaseAdmin(
  code: string,
  payload: { itemSummary: string; note?: string; quantity: number },
  admin: AuthenticatedAdmin
): Promise<
  | { status: 404 }
  | { status: 200; newlyUnlockedFree: number; customer: CustomerView }
> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const existing = await lookupCustomerRecord(code, admin.tokenHash);
      if (!existing) return { status: 404 };

      const stampsForFree = existing.stampsForFree || 9;
      let stamps = existing.stamps;
      let totalPurchases = existing.totalPurchases;
      let freeAvail = existing.freeRewardsAvailable;
      let newlyUnlockedFree = 0;

      for (let i = 0; i < payload.quantity; i++) {
        totalPurchases += 1;
        stamps += 1;
        if (stamps >= stampsForFree) {
          freeAvail += 1;
          stamps = 0;
          newlyUnlockedFree += 1;
        }
      }

      const { error: updErr } = await supabase
        .from("customers")
        .update({
          stamps,
          total_purchases: totalPurchases,
          free_rewards_available: freeAvail,
        })
        .eq("id", existing.id);
      if (updErr) throw new Error(updErr.message);

      await supabase.from("purchase_logs").insert({
        id: `pur_${crypto.randomBytes(5).toString("hex")}`,
        customer_id: existing.id,
        type: "purchase",
        item_summary:
          payload.quantity > 1
            ? `${payload.itemSummary} (×${payload.quantity})`
            : payload.itemSummary,
        note: payload.note || null,
        stamps_after: stamps,
        free_rewards_after: freeAvail,
      });

      const refreshed = await lookupCustomerRecord(existing.memberCode, admin.tokenHash);
      if (!refreshed) return { status: 404 };
      return { status: 200, newlyUnlockedFree, customer: refreshed };
    }
  }

  return mutateDatabase((db) => {
    const customer = findCustomerByIdentifier(db.customers, code);
    if (!customer) return { status: 404 as const };

    const stampsForFree = db.settings.stampsForFree || 9;
    let newlyUnlockedFree = 0;
    for (let i = 0; i < payload.quantity; i++) {
      customer.totalPurchases += 1;
      customer.stamps += 1;
      if (customer.stamps >= stampsForFree) {
        customer.freeRewardsAvailable += 1;
        customer.stamps = 0;
        newlyUnlockedFree += 1;
      }
    }

    customer.purchases.unshift({
      id: `pur_${crypto.randomBytes(5).toString("hex")}`,
      timestamp: new Date().toISOString(),
      type: "purchase",
      itemSummary:
        payload.quantity > 1
          ? `${payload.itemSummary} (×${payload.quantity})`
          : payload.itemSummary,
      note: payload.note || undefined,
      stampsAfter: customer.stamps,
      freeRewardsAfter: customer.freeRewardsAvailable,
    });
    if (customer.purchases.length > 50) {
      customer.purchases = customer.purchases.slice(0, 50);
    }

    return {
      status: 200 as const,
      newlyUnlockedFree,
      customer: toCustomerView(
        customer,
        db.settings.stampsForFree,
        db.settings.birthdayDiscountPercent
      ),
    };
  });
}

export async function redeemCustomerRewardAdmin(
  code: string,
  payload: { action: "free_cake" | "birthday_50"; note?: string },
  admin: AuthenticatedAdmin
): Promise<
  | { status: 404 }
  | { status: 400; error: string; errorAr: string }
  | { status: 200; message: string; messageAr: string; customer: CustomerView }
> {
  const now = new Date();
  const currentYear = now.getFullYear();

  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const existing = await lookupCustomerRecord(code, admin.tokenHash);
      if (!existing) return { status: 404 };

      if (payload.action === "free_cake") {
        if (existing.freeRewardsAvailable < 1) {
          return {
            status: 400,
            error: "No free cake reward available yet",
            errorAr: "العميل لم يكمل ٩ مشتريات بعد لاستحقاق هدية مجانية",
          };
        }
        const nextAvail = existing.freeRewardsAvailable - 1;
        const nextRedeemed = existing.freeRewardsRedeemed + 1;
        await supabase
          .from("customers")
          .update({
            free_rewards_available: nextAvail,
            free_rewards_redeemed: nextRedeemed,
          })
          .eq("id", existing.id);

        await supabase.from("purchase_logs").insert({
          id: `red_${crypto.randomBytes(5).toString("hex")}`,
          customer_id: existing.id,
          type: "free_redeem",
          item_summary: "FREE Layer Cake Reward (9 Stamps)",
          note: payload.note || null,
          stamps_after: existing.stamps,
          free_rewards_after: nextAvail,
        });

        const refreshed = await lookupCustomerRecord(existing.memberCode, admin.tokenHash);
        return {
          status: 200,
          message: "Free Layer Cake reward redeemed!",
          messageAr: "تم صرف الهدية المجانية (كيك مجاني) للعميل بنجاح!",
          customer: refreshed!,
        };
      }

      if (!isBirthdayToday(existing.birthDate, now)) {
        return {
          status: 400,
          error: "Birthday 50% discount is only valid on the customer's birthday",
          errorAr: "خصم عيد الميلاد ٥٠٪ متاح فقط في يوم عيد ميلاد العميل",
        };
      }
      if (existing.birthdayDiscountRedeemedYear === currentYear) {
        return {
          status: 400,
          error: "Birthday 50% discount was already redeemed this year",
          errorAr: "تم استخدام خصم عيد الميلاد ٥٠٪ بالفعل هذا العام",
        };
      }

      await supabase
        .from("customers")
        .update({ birthday_discount_redeemed_year: currentYear })
        .eq("id", existing.id);
      await supabase.from("purchase_logs").insert({
        id: `bday_${crypto.randomBytes(5).toString("hex")}`,
        customer_id: existing.id,
        type: "birthday_discount",
        item_summary: "Birthday 50% OFF Discount Applied",
        note: payload.note || null,
        stamps_after: existing.stamps,
        free_rewards_after: existing.freeRewardsAvailable,
      });

      const refreshed = await lookupCustomerRecord(existing.memberCode, admin.tokenHash);
      return {
        status: 200,
        message: "Birthday 50% discount applied!",
        messageAr: "تم تطبيق خصم عيد الميلاد ٥٠٪ بنجاح! كل سنة والعميل طيب 🎂",
        customer: refreshed!,
      };
    }
  }

  return mutateDatabase((db) => {
    const customer = findCustomerByIdentifier(db.customers, code);
    if (!customer) return { status: 404 as const };

    if (payload.action === "free_cake") {
      if (customer.freeRewardsAvailable < 1) {
        return {
          status: 400 as const,
          error: "No free cake reward available yet",
          errorAr: "العميل لم يكمل ٩ مشتريات بعد لاستحقاق هدية مجانية",
        };
      }
      customer.freeRewardsAvailable -= 1;
      customer.freeRewardsRedeemed += 1;
      customer.purchases.unshift({
        id: `red_${crypto.randomBytes(5).toString("hex")}`,
        timestamp: now.toISOString(),
        type: "free_redeem",
        itemSummary: "FREE Layer Cake Reward (9 Stamps)",
        note: payload.note || undefined,
        stampsAfter: customer.stamps,
        freeRewardsAfter: customer.freeRewardsAvailable,
      });
      return {
        status: 200 as const,
        message: "Free Layer Cake reward redeemed!",
        messageAr: "تم صرف الهدية المجانية (كيك مجاني) للعميل بنجاح!",
        customer: toCustomerView(
          customer,
          db.settings.stampsForFree,
          db.settings.birthdayDiscountPercent
        ),
      };
    }

    if (!isBirthdayToday(customer.birthDate, now)) {
      return {
        status: 400 as const,
        error: "Birthday 50% discount is only valid on the customer's birthday",
        errorAr: "خصم عيد الميلاد ٥٠٪ متاح فقط في يوم عيد ميلاد العميل",
      };
    }
    if (customer.birthdayDiscountRedeemedYear === currentYear) {
      return {
        status: 400 as const,
        error: "Birthday 50% discount was already redeemed this year",
        errorAr: "تم استخدام خصم عيد الميلاد ٥٠٪ بالفعل هذا العام",
      };
    }

    customer.birthdayDiscountRedeemedYear = currentYear;
    customer.purchases.unshift({
      id: `bday_${crypto.randomBytes(5).toString("hex")}`,
      timestamp: now.toISOString(),
      type: "birthday_discount",
      itemSummary: "Birthday 50% OFF Discount Applied",
      note: payload.note || undefined,
      stampsAfter: customer.stamps,
      freeRewardsAfter: customer.freeRewardsAvailable,
    });
    return {
      status: 200 as const,
      message: "Birthday 50% discount applied!",
      messageAr: "تم تطبيق خصم عيد الميلاد ٥٠٪ بنجاح! كل سنة والعميل طيب 🎂",
      customer: toCustomerView(
        customer,
        db.settings.stampsForFree,
        db.settings.birthdayDiscountPercent
      ),
    };
  });
}

// ============================================================================
// RESERVATIONS & FAMILY SIZE PRE-ORDERS
// ============================================================================
export async function listReservationsData(options: {
  admin?: AuthenticatedAdmin | null;
  phone?: string | null;
  memberCode?: string | null;
}): Promise<Reservation[]> {
  if (options.admin?.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": options.admin.tokenHash,
    });
    if (supabase) {
      const { data, error } = await supabase
        .from("reservations")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        return data.map((r) => mapReservationRow(r as Record<string, unknown>));
      }
    }
  } else if (!options.admin && (options.phone || options.memberCode)) {
    const lookupKey = options.memberCode
      ? options.memberCode.trim().toUpperCase()
      : normalizeAdminPhone(options.phone || "");
    const supabase = createServerDataClient({ "x-kixol-res-lookup": lookupKey });
    if (supabase) {
      const { data, error } = await supabase
        .from("reservations")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        return data.map((r) => mapReservationRow(r as Record<string, unknown>));
      }
    }
  }

  const db = await readDatabase();
  if (options.admin) {
    return sortReservationsNewest(db.reservations);
  }
  if (options.memberCode || options.phone) {
    const normalized = options.phone ? normalizePhone(options.phone) : "";
    const filtered = db.reservations.filter((r) => {
      if (
        options.memberCode &&
        r.memberCode?.toUpperCase() === options.memberCode.toUpperCase()
      ) {
        return true;
      }
      if (normalized && normalizePhone(r.customerPhone) === normalized) {
        return true;
      }
      return false;
    });
    return sortReservationsNewest(filtered);
  }
  return [];
}

export async function createReservationRecord(input: {
  type: "standard" | "family";
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  memberCode: string | null;
  pickupDate: string;
  pickupTime: string;
  items: Reservation["items"];
  extras: Reservation["extras"];
  subtotal: number;
  notes: string;
  applyBirthdayDiscount: boolean;
}): Promise<Reservation> {
  const now = new Date();
  const cleanPhone = normalizeAdminPhone(input.customerPhone);
  const id = `res_${crypto.randomBytes(6).toString("hex")}`;
  const reservationCode = generateReservationCode(
    input.type,
    Math.floor(Math.random() * 500)
  );

  // Try Supabase first
  const supabase = createServerDataClient();
  if (supabase) {
    try {
      const matchedCustomer = input.memberCode
        ? await lookupCustomerRecord(input.memberCode)
        : await lookupCustomerRecord(cleanPhone);

      let birthdayDiscountApplied = false;
      let discountAmount = 0;

      if (
        input.applyBirthdayDiscount &&
        matchedCustomer &&
        matchedCustomer.birthdayDiscountEligible
      ) {
        birthdayDiscountApplied = true;
        discountAmount = Math.round(
          (input.subtotal * (matchedCustomer.birthdayDiscountPercent || 50)) / 100
        );
      }

      const resClient = createServerDataClient({
        "x-kixol-res-lookup": cleanPhone,
        ...(matchedCustomer
          ? { "x-kixol-customer-lookup": matchedCustomer.memberCode }
          : {}),
      });

      if (resClient) {
        const { data, error } = await resClient
          .from("reservations")
          .insert({
            id,
            reservation_code: reservationCode,
            type: input.type,
            customer_id: matchedCustomer?.id ?? null,
            member_code: matchedCustomer?.memberCode ?? input.memberCode,
            customer_name: input.customerName,
            customer_phone: cleanPhone,
            customer_email: input.customerEmail,
            pickup_date: input.pickupDate,
            pickup_time: input.pickupTime,
            items: input.items,
            extras: input.extras,
            subtotal: input.subtotal,
            birthday_discount_applied: birthdayDiscountApplied,
            discount_amount: discountAmount,
            total_price: Math.max(0, input.subtotal - discountAmount),
            notes: input.notes,
            status: "pending",
          })
          .select("*")
          .single();

        if (!error && data) {
          if (birthdayDiscountApplied && matchedCustomer) {
            await resClient
              .from("customers")
              .update({ birthday_discount_redeemed_year: now.getFullYear() })
              .eq("id", matchedCustomer.id);
            await resClient.from("purchase_logs").insert({
              id: `bday_${crypto.randomBytes(5).toString("hex")}`,
              customer_id: matchedCustomer.id,
              type: "birthday_discount",
              item_summary: `Birthday 50% OFF on ${
                input.type === "family" ? "Family Size Pre-Order" : "Online Reservation"
              }`,
              stamps_after: matchedCustomer.stamps,
              free_rewards_after: matchedCustomer.freeRewardsAvailable,
            });
          }
          return mapReservationRow(data as Record<string, unknown>);
        }

        if (error && !isMissingSchemaError(error)) {
          throw new Error(error.message);
        }
      }
    } catch {
      // Fall back to local
    }
  }

  return mutateDatabase((db) => {
    const matchedCustomer = input.memberCode
      ? findCustomerByIdentifier(db.customers, input.memberCode)
      : findCustomerByIdentifier(db.customers, cleanPhone);

    let birthdayDiscountApplied = false;
    let discountAmount = 0;

    if (
      input.applyBirthdayDiscount &&
      matchedCustomer &&
      isBirthdayToday(matchedCustomer.birthDate, now) &&
      matchedCustomer.birthdayDiscountRedeemedYear !== now.getFullYear()
    ) {
      birthdayDiscountApplied = true;
      discountAmount = Math.round(
        (input.subtotal * (db.settings.birthdayDiscountPercent || 50)) / 100
      );
      matchedCustomer.birthdayDiscountRedeemedYear = now.getFullYear();
      matchedCustomer.purchases.unshift({
        id: `bday_${crypto.randomBytes(5).toString("hex")}`,
        timestamp: now.toISOString(),
        type: "birthday_discount",
        itemSummary: `Birthday 50% OFF on ${
          input.type === "family" ? "Family Size Pre-Order" : "Online Reservation"
        }`,
        stampsAfter: matchedCustomer.stamps,
        freeRewardsAfter: matchedCustomer.freeRewardsAvailable,
      });
    }

    const reservation: Reservation = {
      id,
      reservationCode: generateReservationCode(
        input.type,
        db.reservations.length
      ),
      type: input.type,
      customerId: matchedCustomer?.id ?? null,
      memberCode: matchedCustomer?.memberCode ?? input.memberCode,
      customerName: input.customerName,
      customerPhone: cleanPhone,
      customerEmail: input.customerEmail,
      pickupDate: input.pickupDate,
      pickupTime: input.pickupTime,
      items: input.items,
      extras: input.extras,
      subtotal: input.subtotal,
      birthdayDiscountApplied,
      discountAmount,
      totalPrice: Math.max(0, input.subtotal - discountAmount),
      notes: input.notes,
      status: "pending",
      createdAt: now.toISOString(),
    };

    db.reservations.unshift(reservation);
    return reservation;
  });
}

export async function updateReservationStatusAdmin(
  id: string,
  status: Reservation["status"],
  admin: AuthenticatedAdmin
): Promise<Reservation | null> {
  if (admin.storageMode === "supabase") {
    const supabase = createServerDataClient({
      "x-kixol-admin-token": admin.tokenHash,
    });
    if (supabase) {
      const { data, error } = await supabase
        .from("reservations")
        .update({ status })
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapReservationRow(data as Record<string, unknown>) : null;
    }
  }

  return mutateDatabase((db) => {
    const target = db.reservations.find((r) => r.id === id);
    if (!target) return null;
    target.status = status;
    return target;
  });
}
