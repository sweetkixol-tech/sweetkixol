"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Ban,
  Cake,
  Check,
  ClipboardList,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Gift,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  Package,
  Phone,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Save,
  ScanLine,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { QrCameraScanner } from "@/components/QrCameraScanner";
import { AdminProductModal } from "./AdminProductModal";
import { AdminWhatsappCenter } from "./AdminWhatsappCenter";
import { BRAND, hasRealProductPhoto } from "@/lib/menu";
import { formatEgyptianDate } from "@/lib/dates";
import type {
  AdminAuditLog,
  AdminUser,
  CustomerView,
  ExtraAddon,
  ProductItem,
  Reservation,
  StaticPhotoAsset,
} from "@/lib/types";

export type AdminTab =
  | "products"
  | "photos"
  | "scanner"
  | "whatsapp"
  | "reservations"
  | "settings";

interface SupabaseStatusInfo {
  configured: boolean;
  connected: boolean;
  schemaReady: boolean;
  projectUrl: string;
  storageMode: "supabase" | "local_fallback";
  message: string;
}

interface SessionAdmin {
  adminId: string;
  phone: string;
  name: string;
  role: string;
  storageMode: "supabase" | "local_fallback";
}

export function AdminDashboardClient({
  initialTab = "products",
}: {
  initialTab?: AdminTab;
}) {
  const { lang, refreshCatalog } = useApp();
  const isAr = lang === "ar";

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [admin, setAdmin] = useState<SessionAdmin | null>(null);
  const [supabaseStatus, setSupabaseStatus] =
    useState<SupabaseStatusInfo | null>(null);

  // Hardened Phone + Security Passcode Login state
  const [phoneInput, setPhoneInput] = useState("");
  const [passcodeInput, setPasscodeInput] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<AdminTab>(initialTab);

  // Live Dashboard Data
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [extras, setExtras] = useState<ExtraAddon[]>([]);
  const [staticProductPhotos, setStaticProductPhotos] = useState<
    StaticPhotoAsset[]
  >([]);
  const [staticLayerPhotos, setStaticLayerPhotos] = useState<
    StaticPhotoAsset[]
  >([]);
  const [customers, setCustomers] = useState<CustomerView[]>([]);
  const [birthdaysToday, setBirthdaysToday] = useState<CustomerView[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [adminPhones, setAdminPhones] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalPurchases: 0,
    pendingFreeRewards: 0,
    birthdaysTodayCount: 0,
  });

  // Inline Price Drafts for Products & Extras
  const [priceDrafts, setPriceDrafts] = useState<
    Record<string, { smallPrice: number; mediumPrice: number; toppingPrice: number }>
  >({});
  const [savedProductId, setSavedProductId] = useState<string | null>(null);
  const [extraPriceDrafts, setExtraPriceDrafts] = useState<
    Record<string, number>
  >({});
  const [savedExtraId, setSavedExtraId] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [productStockFilter, setProductStockFilter] = useState<
    "all" | "in_stock" | "out_of_stock" | "hidden"
  >("all");
  const [assignedPhotoFeedback, setAssignedPhotoFeedback] = useState<
    string | null
  >(null);

  // Add Extra Form
  const [newExtra, setNewExtra] = useState({
    nameAr: "",
    nameEn: "",
    price: 25,
    category: "sauce" as ExtraAddon["category"],
  });
  const [addingExtra, setAddingExtra] = useState(false);

  // Product Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [modalInitialImage, setModalInitialImage] = useState<
    string | undefined
  >(undefined);

  // Static Gallery Upload
  const galleryFileRef = useRef<HTMLInputElement | null>(null);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [galleryNotice, setGalleryNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  // QR Scanner & Loyalty State
  const [manualQuery, setManualQuery] = useState("");
  const [scannedCustomer, setScannedCustomer] = useState<CustomerView | null>(
    null
  );
  const [scanNotice, setScanNotice] = useState<{
    type: "success" | "error" | "reward";
    text: string;
  } | null>(null);
  const [selectedItemLabel, setSelectedItemLabel] = useState("");
  const [purchaseQty, setPurchaseQty] = useState(1);
  const [actionBusy, setActionBusy] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [storeOriginInput, setStoreOriginInput] = useState("");
  const [storeJoinUrl, setStoreJoinUrl] = useState("");
  const [storeQrDataUrl, setStoreQrDataUrl] = useState("");

  // Reservations Filter
  const [resFilter, setResFilter] = useState<"all" | "family" | "standard">(
    "all"
  );

  // Admin Phone Management, Security & SQL Helper
  const [newAdminPhone, setNewAdminPhone] = useState("");
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminPasscode, setNewAdminPasscode] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<AdminUser["role"]>("manager");
  const [phoneMsg, setPhoneMsg] = useState("");
  const [sqlCopied, setSqlCopied] = useState(false);

  // Security Center State
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [activeSessionsCount, setActiveSessionsCount] = useState(1);
  const [cloudApiConfigured, setCloudApiConfigured] = useState(false);
  const [currentPasscode, setCurrentPasscode] = useState("");
  const [nextPasscode, setNextPasscode] = useState("");
  const [securityMsg, setSecurityMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadAllAdminData = useCallback(async () => {
    try {
      const [prodRes, photoRes, custRes, resRes, phonesRes, secRes] =
        await Promise.all([
          fetch("/api/admin/products", { cache: "no-store" }),
          fetch("/api/admin/static-photos", { cache: "no-store" }),
          fetch("/api/customers?all=1", { cache: "no-store" }),
          fetch("/api/reservations?all=1", { cache: "no-store" }),
          fetch("/api/admin/phones", { cache: "no-store" }),
          fetch("/api/admin/security", { cache: "no-store" }),
        ]);

      if (prodRes.ok) {
        const d = await prodRes.json();
        const prods: ProductItem[] = d.products || [];
        const exs: ExtraAddon[] = d.extraToppings || [];
        setProducts(prods);
        setExtras(exs);
        const drafts: Record<
          string,
          { smallPrice: number; mediumPrice: number; toppingPrice: number }
        > = {};
        prods.forEach((p) => {
          drafts[p.id] = {
            smallPrice: p.smallPrice,
            mediumPrice: p.mediumPrice,
            toppingPrice: p.toppingPrice,
          };
        });
        setPriceDrafts(drafts);

        const exDrafts: Record<string, number> = {};
        exs.forEach((e) => {
          exDrafts[e.id] = e.price;
        });
        setExtraPriceDrafts(exDrafts);

        if (prods.length > 0) {
          setSelectedItemLabel(
            (prev) => prev || `${prods[0].nameEn} (Small - ${prods[0].smallPrice} EGP)`
          );
        }
      }

      if (photoRes.ok) {
        const p = await photoRes.json();
        setStaticProductPhotos(p.products || []);
        setStaticLayerPhotos(p.layers || []);
      }

      if (custRes.ok) {
        const c = await custRes.json();
        setCustomers(c.customers || []);
        setBirthdaysToday(c.birthdaysToday || []);
        if (c.stats) setStats(c.stats);
      }

      if (resRes.ok) {
        const r = await resRes.json();
        setReservations(r.reservations || []);
      }

      if (phonesRes.ok) {
        const ph = await phonesRes.json();
        setAdminPhones(ph.admins || []);
      }

      if (secRes.ok) {
        const sec = await secRes.json();
        setAuditLogs(sec.auditLogs || []);
        setActiveSessionsCount(sec.activeSessionsCount || 1);
        setCloudApiConfigured(Boolean(sec.cloudApiConfigured));
      }
    } catch {
      // Ignore transient refresh failure
    }
  }, []);

  // Check active HttpOnly admin phone session on mount
  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((res) => res.json())
      .then(async (data) => {
        if (data.supabaseStatus) setSupabaseStatus(data.supabaseStatus);
        if (data.authenticated && data.admin) {
          setAdmin(data.admin);
          await loadAllAdminData();
        }
      })
      .finally(() => setCheckingAuth(false));
  }, [loadAllAdminData]);

  // Initialize editable Store Domain for Counter QR Standee
  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("kixol_store_origin");
    const envOrigin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
    const initialOrigin = saved || envOrigin || window.location.origin;
    setStoreOriginInput(initialOrigin);
  }, []);

  // Re-generate crisp pure-black Store Counter QR pointing directly to root QR login screen
  useEffect(() => {
    const cleanOrigin = storeOriginInput.trim().replace(/\/+$/, "");
    if (!cleanOrigin) return;
    const url = cleanOrigin;
    setStoreJoinUrl(url);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("kixol_store_origin", cleanOrigin);
      } catch {
        // Ignore storage error
      }
    }
    QRCode.toDataURL(url, {
      width: 600,
      margin: 3,
      color: { dark: "#000000", light: "#FFFFFF" },
      errorCorrectionLevel: "M",
    })
      .then(setStoreQrDataUrl)
      .catch(() => {});
  }, [storeOriginInput]);

  // High-Res Print-Ready Kixol Counter Standee Poster Generator (1200x1600 PNG)
  const handleDownloadCounterStandee = async () => {
    if (!storeQrDataUrl) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Espresso Outer Frame
    ctx.fillStyle = "#332300";
    ctx.fillRect(0, 0, 1200, 1600);

    // Cream Poster Card
    ctx.fillStyle = "#FFF6E9";
    ctx.beginPath();
    ctx.roundRect(56, 56, 1088, 1488, 52);
    ctx.fill();

    // Kixol Logo
    const logoImg = new Image();
    logoImg.src = "/images/kixol-logo.png";
    await new Promise((r) => {
      logoImg.onload = r;
      logoImg.onerror = r;
    });
    if (logoImg.naturalWidth > 0) {
      ctx.drawImage(logoImg, (1200 - 200) / 2, 92, 200, 200);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#632713";
    ctx.font = "900 46px Cairo, sans-serif";
    ctx.fillText("امسح البار كود وسجّل في نادي ولاء Kixol", 600, 355);

    ctx.fillStyle = "#C67D3B";
    ctx.font = "800 30px Cairo, sans-serif";
    ctx.fillText("SCAN TO GET YOUR PERSONAL LOYALTY QR", 600, 408);

    // Pure White QR Card
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#EAD8C5";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(240, 456, 720, 720, 44);
    ctx.fill();
    ctx.stroke();

    const qrImg = new Image();
    qrImg.src = storeQrDataUrl;
    await new Promise((r) => {
      qrImg.onload = r;
      qrImg.onerror = r;
    });
    ctx.drawImage(qrImg, 285, 501, 630, 630);

    // Perks Banner
    ctx.fillStyle = "#632713";
    ctx.beginPath();
    ctx.roundRect(120, 1220, 960, 152, 34);
    ctx.fill();

    ctx.fillStyle = "#FDD6B7";
    ctx.font = "900 36px Cairo, sans-serif";
    ctx.fillText("🎁 ٩ مشتريات = ١ كيك مجاناً  •  🎂 خصم ٥٠٪ يوم عيد ميلادك", 600, 1286);

    ctx.fillStyle = "#FFF6E9";
    ctx.font = "700 26px Cairo, sans-serif";
    ctx.fillText("Buy 9 Get 1 FREE • Automatic 50% OFF on Your Birthday", 600, 1340);

    // Footer Location + URL
    ctx.fillStyle = "#7D5540";
    ctx.font = "700 24px Cairo, sans-serif";
    ctx.fillText("Sweet Kixol • Majaz Mall, 6th of October", 600, 1445);
    ctx.font = "600 22px monospace";
    ctx.fillText(storeJoinUrl, 600, 1492, 1020);

    const link = document.createElement("a");
    link.download = "Kixol-Counter-Standee-QR.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handlePhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setLoginBusy(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneInput, passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(isAr ? data.errorAr || data.error : data.error);
        return;
      }
      setAdmin(data.admin);
      setPasscodeInput("");
      if (data.supabaseStatus) setSupabaseStatus(data.supabaseStatus);
      await loadAllAdminData();
    } catch {
      setAuthError(isAr ? "خطأ في الاتصال بالسيرفر" : "Connection error");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAdmin(null);
    setPhoneInput("");
    setPasscodeInput("");
  };

  // Inline Quick Price Save
  const handleSaveInlinePrice = async (productId: string) => {
    const draft = priceDrafts[productId];
    if (!draft) return;
    const res = await fetch(
      `/api/admin/products/${encodeURIComponent(productId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      }
    );
    if (res.ok) {
      const { product } = await res.json();
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? product : p))
      );
      setSavedProductId(productId);
      setTimeout(() => setSavedProductId(null), 1500);
      await refreshCatalog();
    }
  };

  const handleToggleProductActive = async (product: ProductItem) => {
    const nextActive = product.isActive === false;
    const res = await fetch(
      `/api/admin/products/${encodeURIComponent(product.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      }
    );
    if (res.ok) {
      const { product: updated } = await res.json();
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? updated : p))
      );
      await refreshCatalog();
    }
  };

  const handleToggleProductOutOfStock = async (product: ProductItem) => {
    const nextOutOfStock = !Boolean(product.isOutOfStock);
    const res = await fetch(
      `/api/admin/products/${encodeURIComponent(product.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOutOfStock: nextOutOfStock }),
      }
    );
    if (res.ok) {
      const { product: updated } = await res.json();
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? updated : p))
      );
      await refreshCatalog();
    }
  };

  const handleToggleExtraOutOfStock = async (extra: ExtraAddon) => {
    const nextOutOfStock = !Boolean(extra.isOutOfStock);
    const res = await fetch(
      `/api/admin/extras/${encodeURIComponent(extra.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOutOfStock: nextOutOfStock }),
      }
    );
    if (res.ok) {
      const { extra: updated } = await res.json();
      setExtras((prev) => prev.map((e) => (e.id === extra.id ? updated : e)));
      await refreshCatalog();
    }
  };

  const handleAssignPhotoToProduct = async (
    photoUrl: string,
    productId: string
  ) => {
    if (!productId) return;
    const res = await fetch(
      `/api/admin/products/${encodeURIComponent(productId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: photoUrl, defaultView: "photo" }),
      }
    );
    if (res.ok) {
      const { product: updated } = await res.json();
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? updated : p))
      );
      setAssignedPhotoFeedback(photoUrl);
      setTimeout(() => setAssignedPhotoFeedback(null), 2200);
      await refreshCatalog();
    }
  };

  const handleDeleteProduct = async (product: ProductItem) => {
    if (
      !window.confirm(
        isAr
          ? `هل متأكد من حذف "${product.nameAr}"؟`
          : `Delete "${product.nameEn}" permanently?`
      )
    ) {
      return;
    }
    const res = await fetch(
      `/api/admin/products/${encodeURIComponent(product.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      await refreshCatalog();
    }
  };

  // Extras CRUD
  const handleSaveExtraPrice = async (extraId: string) => {
    const price = extraPriceDrafts[extraId];
    if (price === undefined) return;
    const res = await fetch(`/api/admin/extras/${encodeURIComponent(extraId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ price }),
    });
    if (res.ok) {
      const { extra } = await res.json();
      setExtras((prev) => prev.map((e) => (e.id === extraId ? extra : e)));
      setSavedExtraId(extraId);
      setTimeout(() => setSavedExtraId(null), 1400);
      await refreshCatalog();
    }
  };

  const handleAddExtra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExtra.nameAr.trim() || !newExtra.nameEn.trim()) return;
    setAddingExtra(true);
    try {
      const res = await fetch("/api/admin/extras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newExtra),
      });
      if (res.ok) {
        const { extra } = await res.json();
        setExtras((prev) => [...prev, extra]);
        setExtraPriceDrafts((prev) => ({ ...prev, [extra.id]: extra.price }));
        setNewExtra({ nameAr: "", nameEn: "", price: 25, category: "sauce" });
        await refreshCatalog();
      }
    } finally {
      setAddingExtra(false);
    }
  };

  const handleDeleteExtra = async (id: string) => {
    const res = await fetch(`/api/admin/extras/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setExtras((prev) => prev.filter((e) => e.id !== id));
      await refreshCatalog();
    }
  };

  // Static Photo Direct Upload
  const handleGalleryUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGalleryUploading(true);
    setGalleryNotice(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "products");
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setGalleryNotice({
          type: "error",
          text: isAr ? data.errorAr || data.error : data.error,
        });
        return;
      }
      const asset: StaticPhotoAsset = {
        url: data.url,
        filename: data.filename,
        folder: "products",
        sizeBytes: data.sizeBytes,
        modifiedAt: data.modifiedAt,
      };
      setStaticProductPhotos((prev) => [asset, ...prev]);
      setGalleryNotice({
        type: "success",
        text: isAr
          ? `تم حفظ الصورة محلياً في public/images/products/${data.filename} (بدون Supabase Storage)`
          : `Saved locally to public/images/products/${data.filename} (zero Supabase Storage used)`,
      });
    } finally {
      setGalleryUploading(false);
      if (galleryFileRef.current) galleryFileRef.current.value = "";
    }
  };

  // QR Scanner & Loyalty Handlers
  const lookupScannedCustomer = useCallback(
    async (rawCode: string) => {
      const cleaned = rawCode.trim();
      if (!cleaned) return;
      setScanNotice(null);
      try {
        const res = await fetch(
          `/api/customers?lookup=${encodeURIComponent(cleaned)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok) {
          setScannedCustomer(null);
          setScanNotice({
            type: "error",
            text: isAr
              ? `لم يتم العثور على عميل بالكود (${cleaned})`
              : `No customer found for (${cleaned})`,
          });
          return;
        }
        setScannedCustomer(data.customer);
        setManualQuery(data.customer.memberCode);
      } catch {
        setScanNotice({
          type: "error",
          text: isAr ? "تعذر البحث عن العميل" : "Lookup failed",
        });
      }
    },
    [isAr]
  );

  const handleLogPurchase = async () => {
    if (!scannedCustomer) return;
    setActionBusy(true);
    setScanNotice(null);
    try {
      const res = await fetch(
        `/api/customers/${encodeURIComponent(scannedCustomer.memberCode)}/purchase`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            itemSummary: selectedItemLabel || "Kixol Layer Cake",
            quantity: purchaseQty,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setScanNotice({
          type: "error",
          text: isAr ? data.errorAr || data.error : data.error,
        });
        return;
      }
      setScannedCustomer(data.customer);
      setPurchaseQty(1);
      await loadAllAdminData();

      if (data.unlockedFreeReward) {
        import("canvas-confetti").then((m) =>
          m.default({
            particleCount: 90,
            spread: 75,
            colors: ["#632713", "#FDD6B7", "#C67D3B", "#10B981"],
          })
        );
        setScanNotice({
          type: "reward",
          text: isAr ? data.messageAr : data.message,
        });
      } else {
        setScanNotice({
          type: "success",
          text: isAr ? data.messageAr : data.message,
        });
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleRedeem = async (action: "free_cake" | "birthday_50") => {
    if (!scannedCustomer) return;
    setActionBusy(true);
    setScanNotice(null);
    try {
      const res = await fetch(
        `/api/customers/${encodeURIComponent(scannedCustomer.memberCode)}/redeem`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setScanNotice({
          type: "error",
          text: isAr ? data.errorAr || data.error : data.error,
        });
        return;
      }
      setScannedCustomer(data.customer);
      await loadAllAdminData();
      setScanNotice({
        type: "reward",
        text: isAr ? data.messageAr : data.message,
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleUpdateReservationStatus = async (
    id: string,
    status: Reservation["status"]
  ) => {
    const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );
    }
  };

  // Admin Phone Numbers & Security Handlers
  const handleAddAdminPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneMsg("");
    const res = await fetch("/api/admin/phones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: newAdminPhone,
        name: newAdminName,
        role: newAdminRole,
        passcode: newAdminPasscode || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPhoneMsg(isAr ? data.errorAr || data.error : data.error);
      return;
    }
    setAdminPhones((prev) => [...prev, data.admin]);
    setNewAdminPhone("");
    setNewAdminName("");
    setNewAdminPasscode("");
    setPhoneMsg(
      isAr ? "تمت إضافة رقم الإدارة بنجاح!" : "Admin phone number added!"
    );
  };

  const handleDeleteAdminPhone = async (id: string) => {
    const res = await fetch(`/api/admin/phones/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAdminPhones((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const handleChangePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMsg(null);
    const res = await fetch("/api/admin/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change_passcode",
        currentPasscode,
        newPasscode: nextPasscode,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSecurityMsg({
        type: "error",
        text: isAr ? data.errorAr || data.error : data.error,
      });
      return;
    }
    setCurrentPasscode("");
    setNextPasscode("");
    setSecurityMsg({
      type: "success",
      text: isAr ? data.messageAr : data.message,
    });
    await loadAllAdminData();
  };

  const handleRevokeOtherSessions = async () => {
    setSecurityMsg(null);
    const res = await fetch("/api/admin/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "revoke_all_sessions",
        keepCurrent: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSecurityMsg({
        type: "success",
        text: isAr ? data.messageAr : data.message,
      });
      await loadAllAdminData();
    }
  };

  const handleDeleteCustomer = async (c: CustomerView) => {
    if (
      !window.confirm(
        isAr
          ? `حذف العميل "${c.name}" (${c.memberCode}) نهائياً؟`
          : `Delete customer "${c.name}" (${c.memberCode}) permanently?`
      )
    ) {
      return;
    }
    const res = await fetch(
      `/api/customers/${encodeURIComponent(c.memberCode)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      if (scannedCustomer?.id === c.id) setScannedCustomer(null);
      await loadAllAdminData();
    }
  };

  const handleCopySql = async () => {
    const res = await fetch("/api/admin/sql");
    if (!res.ok) return;
    const { sql } = await res.json();
    await navigator.clipboard.writeText(sql);
    setSqlCopied(true);
    setTimeout(() => setSqlCopied(false), 2500);
  };

  if (checkingAuth) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#EAD8C5] border-t-[#632713]" />
      </div>
    );
  }

  // ============================================================================
  // HARDENED ADMIN LOGIN GATE (Authorized Phone + Security Passcode + Lockout)
  // ============================================================================
  if (!admin) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-3xl border-2 border-[#EAD8C5] bg-[#FFFBF4] p-7 text-center shadow-xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#332300] text-[#FDD6B7] shadow-md">
            <Lock className="h-8 w-8" />
          </div>

          <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-[#FDD6B7]/65 px-3 py-1 text-[11px] font-black text-[#632713]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {isAr ? "بوابة إدارة محمية" : "PROTECTED OWNER PORTAL"}
          </span>

          <h1 className="mt-3 text-2xl font-black text-[#632713]">
            {isAr ? "لوحة تحكم وإدارة Kixol" : "Kixol Admin Dashboard"}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#7D5540]">
            {isAr
              ? "دخول مخصص لإدارة Kixol برقم التليفون المصرح له + رمز الأمان السري."
              : "Restricted to authorized Kixol management via registered phone number and security passcode."}
          </p>

          <form
            onSubmit={handlePhoneLogin}
            className="mt-6 space-y-4 text-start"
          >
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-[#632713]">
                {isAr ? "رقم تليفون الإدارة *" : "Authorized Phone Number *"}
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#C67D3B]" />
                <input
                  type="tel"
                  dir="ltr"
                  required
                  autoFocus
                  autoComplete="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full rounded-2xl border-2 border-[#EAD8C5] bg-white py-3 ps-10 pe-4 text-center font-mono text-base font-black tracking-wider text-[#632713] outline-none focus:border-[#632713]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-[#632713]">
                {isAr ? "رمز الأمان السري *" : "Admin Security Passcode *"}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#C67D3B]" />
                <input
                  type="password"
                  dir="ltr"
                  required
                  autoComplete="current-password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-2xl border-2 border-[#EAD8C5] bg-white py-3 ps-10 pe-4 text-center font-mono text-base font-black tracking-[0.3em] text-[#632713] outline-none focus:border-[#632713]"
                />
              </div>
            </div>

            {authError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-center text-xs font-bold text-red-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#632713] py-3.5 text-sm font-black text-[#FFF6E9] shadow-md transition hover:bg-[#491B0C] disabled:opacity-60"
            >
              {loginBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isAr ? "تسجيل دخول آمن للإدارة" : "Secure Admin Sign In"}
              </span>
            </button>

            <p className="text-center text-[10px] font-semibold text-[#7D5540]/80">
              {isAr
                ? "محمي بقفل تلقائي بعد ٥ محاولات خاطئة وجلسات HttpOnly مشفرة."
                : "Protected by 5-attempt lockout, CSRF verification & HttpOnly sessions."}
            </p>
          </form>
        </div>
      </div>
    );
  }

  const filteredReservations =
    resFilter === "all"
      ? reservations
      : reservations.filter((r) => r.type === resFilter);

  const filteredMembers = customers.filter((c) => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.memberCode.toLowerCase().includes(q)
    );
  });

  const pendingFamilyCount = reservations.filter(
    (r) =>
      r.type === "family" &&
      r.status !== "completed" &&
      r.status !== "cancelled"
  ).length;

  const outOfStockCount = products.filter((p) => Boolean(p.isOutOfStock)).length;

  const filteredProducts = products.filter((p) => {
    if (productStockFilter === "in_stock" && (p.isOutOfStock || p.isActive === false))
      return false;
    if (productStockFilter === "out_of_stock" && !p.isOutOfStock) return false;
    if (productStockFilter === "hidden" && p.isActive !== false) return false;
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nameAr.toLowerCase().includes(q) ||
      p.nameEn.toLowerCase().includes(q) ||
      p.toppingAr.toLowerCase().includes(q) ||
      p.toppingEn.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-8 space-y-6">
      {/* Top Admin Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-4 sm:p-5 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-black text-[#632713] sm:text-2xl">
              {isAr ? "لوحة إدارة Kixol" : "Kixol Admin Control"}
            </h1>
            {supabaseStatus && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                  supabaseStatus.schemaReady
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                    : "bg-amber-100 text-amber-900 border border-amber-300"
                }`}
              >
                <Database className="h-3 w-3" />
                <span>
                  {supabaseStatus.schemaReady
                    ? isAr
                      ? "Supabase متصل لايف"
                      : "Supabase Live"
                    : isAr
                      ? "Supabase جاهز للربط (SQL)"
                      : "Supabase Ready (Run SQL)"}
                </span>
              </span>
            )}
          </div>
          <p className="mt-1 text-xs font-semibold text-[#7D5540]">
            {admin.name} • <span dir="ltr">{admin.phone}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadAllAdminData}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD8C5] bg-white px-3.5 py-2 text-xs font-extrabold text-[#632713] hover:border-[#632713]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isAr ? "تحديث" : "Refresh"}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-extrabold text-red-700 hover:bg-red-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{isAr ? "خروج" : "Logout"}</span>
          </button>
        </div>
      </div>

      {/* 1-Tap Owner Quick Actions Strip (Fast Mobile & Kiosk Operations) */}
      <div className="no-print grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setTab("scanner")}
          className="flex items-center gap-2.5 rounded-2xl border border-[#632713]/20 bg-[#632713] px-3.5 py-3 text-start text-[#FFF6E9] shadow-sm transition hover:bg-[#491B0C]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDD6B7] text-[#332300]">
            <ScanLine className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-black">
              {isAr ? "مسح بار كود عميل" : "Scan Customer QR"}
            </p>
            <p className="truncate text-[10px] text-[#FDD6B7]">
              {isAr ? "تسجيل شراء +1 ختم" : "Log purchase stamp"}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab("products");
            setEditingProduct(null);
            setModalInitialImage(undefined);
            setModalOpen(true);
          }}
          className="flex items-center gap-2.5 rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] px-3.5 py-3 text-start text-[#632713] transition hover:border-[#632713]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDD6B7]/70 text-[#632713]">
            <Plus className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-black">
              {isAr ? "إضافة صنف جديد" : "Add New Flavor"}
            </p>
            <p className="truncate text-[10px] text-[#7D5540]">
              {isAr ? "تعديل الأسعار والمخزون" : "Manage menu & stock"}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("photos")}
          className="flex items-center gap-2.5 rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] px-3.5 py-3 text-start text-[#632713] transition hover:border-[#632713]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF6E9] border border-[#EAD8C5] text-[#C67D3B]">
            <Upload className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-black">
              {isAr ? "رفع صور حقيقية" : "Upload Real Photos"}
            </p>
            <p className="truncate text-[10px] text-[#7D5540]">
              {isAr
                ? `${staticProductPhotos.length} صورة مرفوعة`
                : `${staticProductPhotos.length} photos uploaded`}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("whatsapp")}
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-start text-emerald-950 transition hover:border-emerald-400"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#25D366] text-white">
            <MessageCircle className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-black">
              {isAr ? "عروض واتساب وأعياد الميلاد" : "WhatsApp Offers"}
            </p>
            <p className="truncate text-[10px] text-emerald-800">
              {birthdaysToday.length > 0
                ? isAr
                  ? `🎂 ${birthdaysToday.length} عيد ميلاد اليوم!`
                  : `🎂 ${birthdaysToday.length} birthday today!`
                : isAr
                  ? `${customers.length} عميل جاهز`
                  : `${customers.length} clients ready`}
            </p>
          </div>
        </button>
      </div>

      {/* KPI Strip (Clickable shortcuts) */}
      <div className="no-print grid grid-cols-2 gap-3 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => {
            setTab("products");
            setProductStockFilter("all");
          }}
          className="rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] p-4 text-start hover:border-[#632713] transition"
        >
          <p className="text-[11px] font-bold text-[#7D5540]">
            {isAr ? "المتوفر بالمنيو" : "In Stock"}
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-700">
            {products.filter((p) => p.isActive !== false && !p.isOutOfStock).length}
            <span className="text-xs font-bold text-[#7D5540]">
              {" "}
              / {products.length}
            </span>
          </p>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("products");
            setProductStockFilter("out_of_stock");
          }}
          className={`rounded-2xl border p-4 text-start transition ${
            outOfStockCount > 0
              ? "border-amber-300 bg-amber-50 hover:border-amber-500"
              : "border-[#EAD8C5] bg-[#FFFBF4] hover:border-[#632713]"
          }`}
        >
          <p className="text-[11px] font-bold text-[#7D5540]">
            {isAr ? "نفذت الكمية" : "Out of Stock"}
          </p>
          <p className="mt-1 text-2xl font-black text-amber-800">
            {outOfStockCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setTab("scanner")}
          className="rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] p-4 text-start hover:border-[#632713] transition"
        >
          <p className="text-[11px] font-bold text-[#7D5540]">
            {isAr ? "أعضاء بار كود الولاء" : "QR Members"}
          </p>
          <p className="mt-1 text-2xl font-black text-[#632713]">
            {stats.totalCustomers}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setTab("whatsapp")}
          className="rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] p-4 text-start hover:border-[#632713] transition"
        >
          <p className="text-[11px] font-bold text-[#7D5540]">
            {isAr ? "أعياد ميلاد اليوم (50%)" : "Birthdays (50%)"}
          </p>
          <p className="mt-1 text-2xl font-black text-[#C67D3B]">
            {stats.birthdaysTodayCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setTab("reservations")}
          className="col-span-2 lg:col-span-1 rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] p-4 text-start hover:border-[#632713] transition"
        >
          <p className="text-[11px] font-bold text-[#7D5540]">
            {isAr ? "طلبات سايز العيلة" : "Family Orders"}
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-700">
            {pendingFamilyCount}
          </p>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="no-print flex gap-2 overflow-x-auto border-b border-[#EAD8C5] pb-3 no-scrollbar">
        {[
          {
            id: "products" as const,
            icon: Package,
            ar: `المنتجات والأسعار (${products.length})`,
            en: `Products & Prices (${products.length})`,
          },
          {
            id: "photos" as const,
            icon: ImageIcon,
            ar: `الصور الثابتة (${staticProductPhotos.length})`,
            en: `Static Photos (${staticProductPhotos.length})`,
          },
          {
            id: "scanner" as const,
            icon: ScanLine,
            ar: `البار كود والولاء (${customers.length})`,
            en: `QR & Loyalty (${customers.length})`,
          },
          {
            id: "whatsapp" as const,
            icon: Megaphone,
            ar: `عروض وواتساب (${birthdaysToday.length > 0 ? `🎂 ${birthdaysToday.length}` : customers.length})`,
            en: `WhatsApp Offers (${birthdaysToday.length > 0 ? `🎂 ${birthdaysToday.length}` : customers.length})`,
          },
          {
            id: "reservations" as const,
            icon: ClipboardList,
            ar: `الحجوزات (${reservations.length})`,
            en: `Reservations (${reservations.length})`,
          },
          {
            id: "settings" as const,
            icon: ShieldCheck,
            ar: "الأمان و Supabase",
            en: "Security & Supabase",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs sm:text-sm font-extrabold transition ${
                tab === item.id
                  ? "bg-[#632713] text-[#FFF6E9] shadow-sm"
                  : "border border-[#EAD8C5] bg-[#FFFBF4] text-[#632713] hover:border-[#632713]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{isAr ? item.ar : item.en}</span>
            </button>
          );
        })}
      </div>

      {/* ====================================================================
          TAB 1: PRODUCTS, INLINE PRICES & EXTRA TOPPINGS CONTROL
      ==================================================================== */}
      {tab === "products" && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-[#632713]">
                {isAr
                  ? "التحكم في منتجات المنيو والأسعار"
                  : "Menu Products & Prices Control"}
              </h2>
              <p className="text-xs text-[#7D5540]">
                {isAr
                  ? "أي تعديل في الأسعار أو إضافة منتج جديد يظهر فوراً في صفحة المنيو والـ Hero."
                  : "Price changes and new products appear instantly on the storefront menu."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setModalInitialImage(undefined);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#632713] px-5 py-2.5 text-xs sm:text-sm font-black text-[#FFF6E9] shadow-md hover:bg-[#491B0C]"
            >
              <Plus className="h-4 w-4" />
              <span>{isAr ? "إضافة منتج جديد" : "Add New Product"}</span>
            </button>
          </div>

          {/* Search & Stock Filter Bar */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", ar: `الكل (${products.length})`, en: `All (${products.length})` },
                  {
                    id: "in_stock",
                    ar: `متوفر (${products.filter((p) => !p.isOutOfStock && p.isActive !== false).length})`,
                    en: `In Stock (${products.filter((p) => !p.isOutOfStock && p.isActive !== false).length})`,
                  },
                  {
                    id: "out_of_stock",
                    ar: `نفذت الكمية (${outOfStockCount})`,
                    en: `Out of Stock (${outOfStockCount})`,
                  },
                  {
                    id: "hidden",
                    ar: `مخفي (${products.filter((p) => p.isActive === false).length})`,
                    en: `Hidden (${products.filter((p) => p.isActive === false).length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setProductStockFilter(f.id)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold transition ${
                    productStockFilter === f.id
                      ? "bg-[#332300] text-[#FDD6B7]"
                      : "border border-[#EAD8C5] bg-[#FFFBF4] text-[#632713] hover:border-[#632713]"
                  }`}
                >
                  {isAr ? f.ar : f.en}
                </button>
              ))}
            </div>
            <div className="relative sm:w-60">
              <Search className="pointer-events-none absolute top-1/2 start-3 h-3.5 w-3.5 -translate-y-1/2 text-[#C67D3B]" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder={isAr ? "بحث في المنتجات..." : "Filter products..."}
                className="w-full rounded-full border border-[#EAD8C5] bg-white py-1.5 ps-8 pe-3 text-xs font-bold text-[#632713]"
              />
            </div>
          </div>

          {/* Products List with 1-Tap Stock Control & Inline Price Editing */}
          <div className="space-y-3">
            {filteredProducts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D9BEA4] bg-[#FFFBF4] p-8 text-center text-xs font-bold text-[#7D5540]">
                {isAr ? "لا توجد منتجات مطابقة لهذا الفلتر." : "No products match this filter."}
              </div>
            ) : (
              filteredProducts.map((product) => {
                const draft = priceDrafts[product.id] ?? {
                  smallPrice: product.smallPrice,
                  mediumPrice: product.mediumPrice,
                  toppingPrice: product.toppingPrice,
                };
                const dirty =
                  draft.smallPrice !== product.smallPrice ||
                  draft.mediumPrice !== product.mediumPrice ||
                  draft.toppingPrice !== product.toppingPrice;
                const isHidden = product.isActive === false;
                const isOutOfStock = Boolean(product.isOutOfStock);
                const hasRealPhoto = hasRealProductPhoto(product);

                return (
                  <div
                    key={product.id}
                    className={`flex flex-col gap-4 rounded-3xl border p-4 lg:flex-row lg:items-center lg:justify-between transition ${
                      isHidden
                        ? "border-dashed border-[#D9BEA4] bg-[#FFFBF4]/60 opacity-75"
                        : isOutOfStock
                          ? "border-amber-300 bg-amber-50/50"
                          : "border-[#EAD8C5] bg-[#FFFBF4]"
                    }`}
                  >
                    {/* Thumbnail & Meta */}
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {hasRealPhoto ? (
                        <img
                          src={product.image}
                          alt={product.nameEn}
                          className="h-16 w-16 shrink-0 rounded-2xl border border-[#EAD8C5] object-cover bg-[#FFF6E9]"
                        />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-[#EAD8C5] bg-gradient-to-b from-[#FFF9F0] to-[#EED5BA] p-1.5 text-center">
                          <img
                            src={
                              product.toppingLayerImage ||
                              "/images/layers/layer-coffee-joy-cracked.png"
                            }
                            alt={product.nameEn}
                            className="h-9 w-full object-contain"
                          />
                          <span className="mt-0.5 text-[8px] font-black text-[#632713]">
                            {isAr ? "طبقات" : "Layers"}
                          </span>
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-[#FDD6B7]/70 px-2 py-0.5 text-[10px] font-black text-[#632713]">
                            {product.category}
                          </span>
                          {!hasRealPhoto && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFF6E9] border border-[#EAD8C5] px-2 py-0.5 text-[10px] font-extrabold text-[#7D5540]">
                              <Layers className="h-2.5 w-2.5" />
                              {isAr ? "طبقات فقط" : "Layers Only"}
                            </span>
                          )}
                          {isOutOfStock && (
                            <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-black text-amber-950">
                              {isAr ? "نفذت الكمية" : "Out of Stock"}
                            </span>
                          )}
                          {isHidden && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-black text-red-700">
                              {isAr ? "مخفي" : "Hidden"}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-0.5 truncate text-sm sm:text-base font-black text-[#632713]">
                          {isAr ? product.nameAr : product.nameEn}
                        </h3>
                        <p className="truncate text-[11px] text-[#7D5540]">
                          {isAr ? product.toppingAr : product.toppingEn}
                        </p>
                      </div>
                    </div>

                    {/* Quick 1-Tap Stock + Inline Price Controls */}
                    <div className="flex flex-wrap items-end gap-2">
                      {/* 1-Tap Out of Stock / In Stock Toggle */}
                      <button
                        type="button"
                        onClick={() => handleToggleProductOutOfStock(product)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-black transition ${
                          isOutOfStock
                            ? "border border-amber-400 bg-amber-100 text-amber-950 hover:bg-emerald-50 hover:border-emerald-400 hover:text-emerald-800"
                            : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-amber-50 hover:border-amber-400 hover:text-amber-900"
                        }`}
                      >
                        {isOutOfStock ? (
                          <>
                            <Ban className="h-3.5 w-3.5" />
                            <span>{isAr ? "نفذت الكمية" : "Out of Stock"}</span>
                          </>
                        ) : (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>{isAr ? "متوفر" : "In Stock"}</span>
                          </>
                        )}
                      </button>

                      <div className="w-[72px]">
                        <label className="block text-[10px] font-extrabold text-[#7D5540]">
                          {isAr ? "صغير S" : "Small"}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draft.smallPrice}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [product.id]: {
                                ...draft,
                                smallPrice: Number(e.target.value),
                              },
                            }))
                          }
                          className="mt-0.5 w-full rounded-xl border border-[#EAD8C5] bg-white px-2.5 py-1.5 text-xs font-black text-[#632713]"
                        />
                      </div>
                      <div className="w-[72px]">
                        <label className="block text-[10px] font-extrabold text-[#7D5540]">
                          {isAr ? "وسط M" : "Medium"}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draft.mediumPrice}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [product.id]: {
                                ...draft,
                                mediumPrice: Number(e.target.value),
                              },
                            }))
                          }
                          className="mt-0.5 w-full rounded-xl border border-[#EAD8C5] bg-white px-2.5 py-1.5 text-xs font-black text-[#632713]"
                        />
                      </div>
                      <div className="w-[68px]">
                        <label className="block text-[10px] font-extrabold text-[#7D5540]">
                          {isAr ? "توبينج +" : "Top +"}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draft.toppingPrice}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [product.id]: {
                                ...draft,
                                toppingPrice: Number(e.target.value),
                              },
                            }))
                          }
                          className="mt-0.5 w-full rounded-xl border border-[#EAD8C5] bg-white px-2.5 py-1.5 text-xs font-black text-[#632713]"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSaveInlinePrice(product.id)}
                        className={`inline-flex h-8 items-center gap-1 rounded-xl px-3 text-xs font-black transition ${
                          savedProductId === product.id
                            ? "bg-emerald-700 text-white"
                            : dirty
                              ? "bg-[#632713] text-[#FFF6E9] shadow-sm"
                              : "border border-[#EAD8C5] bg-white text-[#632713] hover:border-[#632713]"
                        }`}
                      >
                        {savedProductId === product.id ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {savedProductId === product.id
                            ? isAr
                              ? "تم"
                              : "Saved"
                            : isAr
                              ? "حفظ"
                              : "Save"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(product);
                          setModalOpen(true);
                        }}
                        title={isAr ? "تعديل كامل / إضافة صورة" : "Full Edit / Add Photo"}
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#EAD8C5] bg-white text-[#632713] hover:border-[#632713]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleProductActive(product)}
                        title={isHidden ? "Show in menu" : "Hide from menu"}
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#EAD8C5] bg-white text-[#632713] hover:border-[#632713]"
                      >
                        {isHidden ? (
                          <EyeOff className="h-3.5 w-3.5 text-red-600" />
                        ) : (
                          <Eye className="h-3.5 w-3.5 text-emerald-700" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(product)}
                        title={isAr ? "حذف" : "Delete"}
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Extra Toppings & Add-ons Section */}
          <div className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-4">
            <h3 className="text-base font-black text-[#632713]">
              {isAr
                ? "أسعار الإضافات الإكسترا (Extra Toppings)"
                : "Extra Toppings & Add-on Prices"}
            </h3>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {extras.map((ex) => {
                const exOut = Boolean(ex.isOutOfStock);
                return (
                  <div
                    key={ex.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 ${
                      exOut
                        ? "border-amber-300 bg-amber-50/50"
                        : "border-[#EAD8C5] bg-white"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-black text-[#632713]">
                        {isAr ? ex.nameAr : ex.nameEn}
                      </p>
                      <p className="text-[10px] font-bold text-[#7D5540]">
                        {ex.category}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleExtraOutOfStock(ex)}
                        title={exOut ? "Mark In Stock" : "Mark Out of Stock"}
                        className={`rounded-lg px-2 py-1 text-[10px] font-black transition ${
                          exOut
                            ? "border border-amber-400 bg-amber-100 text-amber-950"
                            : "border border-emerald-300 bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {exOut
                          ? isAr
                            ? "نفذ"
                            : "Out"
                          : isAr
                            ? "متوفر"
                            : "In"}
                      </button>
                      <input
                        type="number"
                        min={0}
                        value={extraPriceDrafts[ex.id] ?? ex.price}
                        onChange={(e) =>
                          setExtraPriceDrafts((prev) => ({
                            ...prev,
                            [ex.id]: Number(e.target.value),
                          }))
                        }
                        className="w-14 rounded-lg border border-[#EAD8C5] px-2 py-1 text-xs font-black text-[#632713]"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveExtraPrice(ex.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-black ${
                          savedExtraId === ex.id
                            ? "bg-emerald-700 text-white"
                            : "bg-[#632713] text-[#FFF6E9]"
                        }`}
                      >
                        {savedExtraId === ex.id ? "✓" : isAr ? "حفظ" : "Save"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExtra(ex.id)}
                        className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Add New Extra */}
            <form
              onSubmit={handleAddExtra}
              className="grid grid-cols-1 gap-2 border-t border-[#EAD8C5] pt-4 sm:grid-cols-12"
            >
              <input
                type="text"
                required
                value={newExtra.nameAr}
                onChange={(e) =>
                  setNewExtra({ ...newExtra, nameAr: e.target.value })
                }
                placeholder={isAr ? "اسم الإضافة عربي" : "Arabic name"}
                className="sm:col-span-4 rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
              />
              <input
                type="text"
                required
                value={newExtra.nameEn}
                onChange={(e) =>
                  setNewExtra({ ...newExtra, nameEn: e.target.value })
                }
                placeholder={isAr ? "اسم الإضافة إنجليزي" : "English name"}
                className="sm:col-span-4 rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
              />
              <input
                type="number"
                min={0}
                required
                value={newExtra.price}
                onChange={(e) =>
                  setNewExtra({ ...newExtra, price: Number(e.target.value) })
                }
                className="sm:col-span-2 rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-black text-[#632713]"
              />
              <button
                type="submit"
                disabled={addingExtra}
                className="sm:col-span-2 rounded-xl bg-[#332300] px-3 py-2 text-xs font-black text-[#FDD6B7] hover:bg-[#632713]"
              >
                + {isAr ? "إضافة" : "Add"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: LOCAL STATIC PHOTO LIBRARY & UPLOAD (ZERO SUPABASE STORAGE!)
      ==================================================================== */}
      {tab === "photos" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-dashed border-[#C67D3B]/60 bg-[#FFFBF4] p-5">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800">
                <Check className="h-3 w-3" />
                {isAr
                  ? "ملفات ثابتة محلية فقط • لا يتم رفع صور على Supabase"
                  : "100% Local Static Photos • Zero Supabase Storage"}
              </span>
              <h2 className="mt-2 text-lg font-black text-[#632713]">
                {isAr
                  ? "مكتبة الصور الثابتة ورفع صور جديدة"
                  : "Static Photo Library & Local Upload"}
              </h2>
              <p className="mt-0.5 text-xs text-[#7D5540]">
                {isAr
                  ? "ارفع صورة منتج جديدة هنا ليتم حفظها في public/images/products واستخدمها فوراً لإنشاء منتج جديد."
                  : "Upload a photo directly to local public/images/products/ and turn any static photo into a new menu product in 1 click."}
              </p>
            </div>

            <div>
              <input
                ref={galleryFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleGalleryUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={galleryUploading}
                onClick={() => galleryFileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-full bg-[#632713] px-5 py-3 text-xs sm:text-sm font-black text-[#FFF6E9] shadow-md hover:bg-[#491B0C] disabled:opacity-60"
              >
                {galleryUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>
                  {galleryUploading
                    ? isAr
                      ? "جاري الرفع..."
                      : "Uploading..."
                    : isAr
                      ? "رفع صورة جديدة للصور الثابتة"
                      : "Upload New Static Photo"}
                </span>
              </button>
            </div>
          </div>

          {galleryNotice && (
            <div
              className={`rounded-2xl border px-4 py-3 text-xs font-extrabold ${
                galleryNotice.type === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-emerald-300 bg-emerald-50 text-emerald-900"
              }`}
            >
              {galleryNotice.text}
            </div>
          )}

          {staticProductPhotos.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-[#D9BEA4] bg-[#FFFBF4] px-6 py-12 text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#332300] text-[#FDD6B7]">
                <Layers className="h-7 w-7" />
              </div>
              <h3 className="text-base font-black text-[#632713]">
                {isAr
                  ? "لا توجد صور منتجات ثابتة مرفوعة حالياً"
                  : "No Real Product Photos Uploaded Yet"}
              </h3>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-[#7D5540]">
                {isAr
                  ? "حالياً يظهر للعملاء عرض الـ ١٤ طبقة المتحركة فقط بشكل نظيف واحترافي. بمجرد رفع صورك الحقيقية هنا وربطها بالمنتجات ستظهر تلقائياً للعملاء!"
                  : "Customers currently see only the animated 14-layer view cleanly. As soon as you upload your real product photos here and assign them to any flavor, they will appear automatically!"}
              </p>
              <button
                type="button"
                disabled={galleryUploading}
                onClick={() => galleryFileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-full bg-[#632713] px-5 py-2.5 text-xs font-black text-[#FFF6E9] hover:bg-[#491B0C]"
              >
                <Upload className="h-4 w-4" />
                <span>{isAr ? "ارفع أول صورة حقيقية الآن" : "Upload First Real Photo"}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {staticProductPhotos.map((asset) => (
                <div
                  key={asset.filename}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] shadow-xs"
                >
                  <div className="aspect-square w-full overflow-hidden bg-[#FFF6E9]">
                    <img
                      src={asset.url}
                      alt={asset.filename}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-3 space-y-2">
                    <p
                      dir="ltr"
                      className="truncate font-mono text-[11px] font-bold text-[#632713]"
                    >
                      {asset.filename}
                    </p>
                    <p className="text-[10px] text-[#7D5540]">
                      {Math.round(asset.sizeBytes / 1024)} KB
                    </p>
                    <div className="mt-auto flex flex-col gap-1.5 pt-1">
                      {/* 1-Click Assign to Existing Product */}
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const pid = e.target.value;
                          if (pid) {
                            handleAssignPhotoToProduct(asset.url, pid);
                            e.target.value = "";
                          }
                        }}
                        className="w-full rounded-full border border-[#C67D3B]/60 bg-white px-2.5 py-1.5 text-[10px] font-extrabold text-[#632713]"
                      >
                        <option value="">
                          {assignedPhotoFeedback === asset.url
                            ? isAr
                              ? "✓ تم الربط بالمنتج!"
                              : "✓ Assigned!"
                            : isAr
                              ? "ربط بمنتج حالي..."
                              : "Assign to product..."}
                        </option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {isAr ? p.nameAr : p.nameEn}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(null);
                          setModalInitialImage(asset.url);
                          setModalOpen(true);
                        }}
                        className="inline-flex w-full items-center justify-center gap-1 rounded-full bg-[#632713] px-3 py-1.5 text-[11px] font-black text-[#FFF6E9] hover:bg-[#491B0C]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>
                          {isAr ? "منتج جديد بالصورة" : "New Product w/ Photo"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(asset.url);
                          setCopiedPath(asset.url);
                          setTimeout(() => setCopiedPath(null), 1500);
                        }}
                        className="inline-flex w-full items-center justify-center gap-1 rounded-full border border-[#EAD8C5] bg-white px-3 py-1 text-[10px] font-bold text-[#632713]"
                      >
                        <Copy className="h-3 w-3" />
                        <span>
                          {copiedPath === asset.url
                            ? isAr
                              ? "تم النسخ"
                              : "Copied!"
                            : isAr
                              ? "نسخ المسار"
                              : "Copy Path"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 3: QR SCANNER, 9+1 LOYALTY CLUB, BIRTHDAYS & PRINTABLE STANDEE
      ==================================================================== */}
      {tab === "scanner" && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Camera + Manual Code Lookup */}
            <div className="lg:col-span-5 space-y-4">
              <QrCameraScanner
                onScan={(code) => lookupScannedCustomer(code)}
                isAr={isAr}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  lookupScannedCustomer(manualQuery);
                }}
                className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-3"
              >
                <label className="block text-xs font-black text-[#632713]">
                  {isAr
                    ? "أو ابحث بكود البار كود / رقم تليفون العميل:"
                    : "Or lookup by Member Code / Phone:"}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualQuery}
                    onChange={(e) => setManualQuery(e.target.value)}
                    placeholder="KXL-884219 / 010..."
                    className="flex-1 rounded-xl border border-[#EAD8C5] bg-white px-3.5 py-2.5 text-sm font-bold text-[#632713]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#632713] px-4 py-2.5 text-xs font-extrabold text-[#FFF6E9]"
                  >
                    <Search className="h-4 w-4" />
                    <span>{isAr ? "بحث" : "Find"}</span>
                  </button>
                </div>

                {customers.length > 0 && (
                  <div className="border-t border-[#EAD8C5] pt-2">
                    <p className="mb-2 text-[11px] font-bold text-[#7D5540]">
                      {isAr ? "اختيار سريع:" : "Quick Check-in:"}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {customers.slice(0, 6).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => lookupScannedCustomer(c.memberCode)}
                          className="rounded-full border border-[#EAD8C5] bg-[#FFF6E9] px-3 py-1 text-[11px] font-extrabold text-[#632713] hover:border-[#632713]"
                        >
                          {c.isBirthdayToday ? "🎂 " : ""}
                          {c.name} ({c.stamps}/9)
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            </div>

            {/* Right: Scanned Customer Card & Purchase Stamp Logger */}
            <div className="lg:col-span-7">
              {scanNotice && (
                <div
                  className={`mb-4 rounded-2xl border px-4 py-3 text-sm font-extrabold ${
                    scanNotice.type === "error"
                      ? "border-red-200 bg-red-50 text-red-700"
                      : scanNotice.type === "reward"
                        ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                        : "border-[#C67D3B] bg-[#FDD6B7]/40 text-[#632713]"
                  }`}
                >
                  {scanNotice.text}
                </div>
              )}

              {!scannedCustomer ? (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#D9BEA4] bg-[#FFFBF4] p-8 text-center">
                  <QrCode className="h-14 w-14 text-[#C67D3B]/60" />
                  <h3 className="mt-4 text-lg font-black text-[#632713]">
                    {isAr
                      ? "امسح بار كود العميل لتسجيل الشراء"
                      : "Scan Customer QR to Stamp Purchase"}
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-[#7D5540]">
                    {isAr
                      ? "كل ٩ مشتريات يفتح للعميل كيك مجاني، ويوم عيد ميلاده بيظهر إشعار خصم ٥٠٪."
                      : "Every 9 stamps unlock 1 FREE Layer Cake — plus automatic 50% OFF alerts on birthdays."}
                  </p>
                </div>
              ) : (
                <div className="rounded-3xl border-2 border-[#632713]/20 bg-[#FFFBF4] p-6 shadow-md space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAD8C5] pb-4">
                    <div>
                      <span className="font-mono text-xs font-black text-[#C67D3B]">
                        {scannedCustomer.memberCode}
                      </span>
                      <h2 className="text-2xl font-black text-[#632713]">
                        {scannedCustomer.name}
                      </h2>
                      <p className="text-xs text-[#7D5540]">
                        <span dir="ltr">{scannedCustomer.phone}</span> • 🎂{" "}
                        <span dir="ltr">{formatEgyptianDate(scannedCustomer.birthDate)}</span>
                      </p>
                    </div>
                    <div className="text-end">
                      <span
                        dir="ltr"
                        className="inline-block rounded-full bg-[#332300] px-3.5 py-1 text-sm font-black text-[#FDD6B7]"
                      >
                        {scannedCustomer.stamps} / {scannedCustomer.stampsForFree}
                      </span>
                      <p className="mt-1 text-[11px] font-bold text-[#7D5540]">
                        {isAr
                          ? `إجمالي المشتريات: ${scannedCustomer.totalPurchases}`
                          : `Lifetime: ${scannedCustomer.totalPurchases}`}
                      </p>
                    </div>
                  </div>

                  {scannedCustomer.birthdayDiscountEligible && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#C67D3B] bg-[#332300] p-4 text-[#FFF6E9]">
                      <div className="flex items-center gap-3">
                        <Cake className="h-7 w-7 text-[#FDD6B7] shrink-0" />
                        <div>
                          <p className="text-sm font-black text-[#FDD6B7]">
                            {isAr
                              ? "🎂 عيد ميلاد العميل النهاردة — خصم 50%!"
                              : "🎂 BIRTHDAY TODAY — 50% OFF ELIGIBLE!"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => handleRedeem("birthday_50")}
                        className="rounded-full bg-[#FDD6B7] px-4 py-2 text-xs font-black text-[#332300]"
                      >
                        {isAr ? "تطبيق خصم 50%" : "Apply 50% OFF"}
                      </button>
                    </div>
                  )}

                  {scannedCustomer.freeRewardsAvailable > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-emerald-600/40 bg-emerald-50 p-4">
                      <div className="flex items-center gap-3">
                        <Gift className="h-7 w-7 text-emerald-700 shrink-0" />
                        <p className="text-sm font-black text-emerald-950">
                          {isAr
                            ? `🎁 متاح ${scannedCustomer.freeRewardsAvailable} كيك مجاني!`
                            : `🎁 ${scannedCustomer.freeRewardsAvailable} FREE Cake(s) ready!`}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => handleRedeem("free_cake")}
                        className="rounded-full bg-emerald-700 px-4 py-2 text-xs font-black text-white"
                      >
                        {isAr ? "صرف الكيك المجاني" : "Redeem FREE Cake"}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-9 gap-1.5">
                    {Array.from({ length: 9 }).map((_, idx) => {
                      const filled = idx < scannedCustomer.stamps;
                      return (
                        <div
                          key={idx}
                          className={`flex h-10 items-center justify-center rounded-xl text-xs font-black ${
                            filled
                              ? "bg-[#632713] text-[#FDD6B7]"
                              : "bg-[#FFF6E9] border border-dashed border-[#D9BEA4] text-[#7D5540]/60"
                          }`}
                        >
                          {filled ? <Check className="h-4 w-4" /> : idx + 1}
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl bg-[#FFF6E9] border border-[#EAD8C5] p-4 space-y-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <select
                        value={selectedItemLabel}
                        onChange={(e) => setSelectedItemLabel(e.target.value)}
                        className="sm:col-span-2 rounded-xl border border-[#EAD8C5] bg-white px-3 py-2.5 text-xs font-bold text-[#632713]"
                      >
                        {products.flatMap((p) => [
                          <option
                            key={`${p.id}-s`}
                            value={`${p.nameEn} (Small - ${p.smallPrice} EGP)`}
                          >
                            {isAr ? p.nameAr : p.nameEn} — S ({p.smallPrice})
                          </option>,
                          <option
                            key={`${p.id}-m`}
                            value={`${p.nameEn} (Medium - ${p.mediumPrice} EGP)`}
                          >
                            {isAr ? p.nameAr : p.nameEn} — M ({p.mediumPrice})
                          </option>,
                        ])}
                      </select>
                      <select
                        value={purchaseQty}
                        onChange={(e) => setPurchaseQty(Number(e.target.value))}
                        className="rounded-xl border border-[#EAD8C5] bg-white px-3 py-2.5 text-xs font-bold text-[#632713]"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {isAr ? `عدد ${n}` : `Qty ${n}`}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleLogPurchase}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#632713] py-3 text-sm font-black text-[#FFF6E9] hover:bg-[#491B0C] disabled:opacity-60"
                    >
                      <Plus className="h-4 w-4" />
                      <span>
                        {isAr
                          ? `تسجيل شراء (+${purchaseQty} ختم)`
                          : `Log Purchase (+${purchaseQty} Stamp)`}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Members Directory + Printable Store QR Standee */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-base font-black text-[#632713]">
                  <Users className="h-4 w-4 text-[#C67D3B]" />
                  <span>
                    {isAr
                      ? `أعضاء نادي الولاء (${customers.length})`
                      : `Loyalty Members (${customers.length})`}
                  </span>
                </h3>
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder={isAr ? "بحث بالاسم أو التليفون..." : "Search members..."}
                  className="rounded-full border border-[#EAD8C5] bg-white px-3.5 py-1.5 text-xs font-bold text-[#632713]"
                />
              </div>

              {birthdaysToday.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#332300] px-4 py-2.5 text-xs font-bold text-[#FDD6B7]">
                  <span>
                    🎂{" "}
                    {isAr
                      ? "أعياد ميلاد اليوم (50% OFF):"
                      : "Birthdays Today (50% OFF):"}{" "}
                    {birthdaysToday.map((b) => b.name).join(" • ")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab("whatsapp")}
                    className="inline-flex items-center gap-1 rounded-full bg-[#25D366] px-3 py-1 text-[11px] font-black text-white"
                  >
                    <MessageCircle className="h-3 w-3" />
                    <span>
                      {isAr ? "إرسال تهنئة واتساب" : "Send Birthday WhatsApp"}
                    </span>
                  </button>
                </div>
              )}

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {filteredMembers.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EAD8C5] bg-white px-4 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-black text-[#632713]">
                        {c.isBirthdayToday ? "🎂 " : ""}
                        {c.name}{" "}
                        <span className="font-mono text-[#C67D3B]">
                          ({c.memberCode})
                        </span>
                      </p>
                      <p className="text-[11px] text-[#7D5540]">
                        <span dir="ltr">{c.phone}</span> • 🎂{" "}
                        <span dir="ltr">{formatEgyptianDate(c.birthDate)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        dir="ltr"
                        className="rounded-full bg-[#FFF6E9] border border-[#EAD8C5] px-2.5 py-0.5 font-black text-[#632713]"
                      >
                        {c.stamps}/9
                      </span>
                      {c.freeRewardsAvailable > 0 && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-black text-emerald-800">
                          🎁 {c.freeRewardsAvailable}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => lookupScannedCustomer(c.memberCode)}
                        className="rounded-full bg-[#632713] px-3 py-1 text-[11px] font-black text-[#FFF6E9]"
                      >
                        {isAr ? "مسح / فتح" : "Open"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomer(c)}
                        title={isAr ? "حذف العميل" : "Delete Member"}
                        className="rounded-full bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Printable Counter Standee QR */}
            <div className="lg:col-span-4 rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 text-center space-y-3">
              <h3 className="text-sm font-black text-[#632713]">
                {isAr ? "بار كود الكاشير للعملاء (الدخول المباشر)" : "Store Counter QR (Direct Login)"}
              </h3>

              {/* Editable Live Domain Input so Owner never prints localhost by mistake */}
              <div className="text-start">
                <label className="mb-1 block text-[10px] font-extrabold text-[#7D5540]">
                  {isAr ? "رابط الموقع الحقيقي للطباعة:" : "Live Website Domain for Print:"}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={storeOriginInput}
                  onChange={(e) => setStoreOriginInput(e.target.value)}
                  placeholder="https://sweetkixol.com"
                  className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-1.5 font-mono text-[11px] font-bold text-[#632713]"
                />
                {/localhost|127\.0\.0\.1/i.test(storeJoinUrl) && (
                  <p className="mt-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-1 text-[10px] font-bold text-amber-900">
                    {isAr
                      ? "⚠️ الرابط حالياً localhost — اكتب دومين الموقع الحقيقي قبل الطباعة!"
                      : "⚠️ Currently localhost — enter your live domain above before printing!"}
                  </p>
                )}
              </div>

              {storeQrDataUrl && (
                <img
                  src={storeQrDataUrl}
                  alt="Kixol Join QR"
                  className="mx-auto h-44 w-44 rounded-2xl border border-[#EAD8C5] bg-white p-2"
                />
              )}
              <p dir="ltr" className="truncate font-mono text-[10px] text-[#7D5540]">
                {storeJoinUrl}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {storeQrDataUrl && (
                  <button
                    type="button"
                    onClick={handleDownloadCounterStandee}
                    className="inline-flex items-center gap-1 rounded-full bg-[#632713] px-3.5 py-1.5 text-xs font-extrabold text-[#FFF6E9] hover:bg-[#491B0C]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isAr ? "تحميل بوستر الكاشير" : "Standee PNG"}</span>
                  </button>
                )}
                {storeQrDataUrl && (
                  <a
                    href={storeQrDataUrl}
                    download="kixol-store-qr-raw.png"
                    className="inline-flex items-center gap-1 rounded-full border border-[#EAD8C5] bg-white px-3 py-1.5 text-xs font-extrabold text-[#632713]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isAr ? "QR فقط" : "Raw QR"}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 rounded-full border border-[#EAD8C5] bg-white px-3 py-1.5 text-xs font-extrabold text-[#632713]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{isAr ? "طباعة" : "Print"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 3B: WHATSAPP OFFERS BROADCAST & BIRTHDAY 50% WISHES
      ==================================================================== */}
      {tab === "whatsapp" && (
        <AdminWhatsappCenter
          customers={customers}
          isAr={isAr}
          cloudApiConfigured={cloudApiConfigured}
        />
      )}

      {/* ====================================================================
          TAB 4: RESERVATIONS & FAMILY SIZE PRE-ORDERS
      ==================================================================== */}
      {tab === "reservations" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(["all", "family", "standard"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setResFilter(f)}
                className={`rounded-full px-4 py-1.5 text-xs font-extrabold ${
                  resFilter === f
                    ? "bg-[#332300] text-[#FDD6B7]"
                    : "border border-[#EAD8C5] bg-[#FFFBF4] text-[#632713]"
                }`}
              >
                {f === "all"
                  ? isAr
                    ? "الكل"
                    : "All"
                  : f === "family"
                    ? isAr
                      ? "سايز العيلة (قبلها بيوم)"
                      : "Family Size (24h)"
                    : isAr
                      ? "حجوزات عادية"
                      : "Standard"}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredReservations.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#EAD8C5] bg-[#FFFBF4] p-10 text-center text-sm font-bold text-[#7D5540]">
                {isAr ? "لا توجد حجوزات في هذا القسم حالياً" : "No reservations yet"}
              </div>
            ) : (
              filteredReservations.map((r) => (
                <div
                  key={r.id}
                  className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black text-[#C67D3B]">
                          {r.reservationCode}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                            r.type === "family"
                              ? "bg-[#332300] text-[#FDD6B7]"
                              : "bg-[#FDD6B7]/70 text-[#632713]"
                          }`}
                        >
                          {r.type === "family"
                            ? isAr
                              ? "سايز العيلة"
                              : "Family Size"
                            : isAr
                              ? "طلب عادي"
                              : "Standard"}
                        </span>
                        <span className="text-xs font-extrabold text-[#632713]">
                          📅 {r.pickupDate} • {r.pickupTime}
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-black text-[#632713]">
                        {r.customerName} —{" "}
                        <span dir="ltr" className="font-mono text-sm">
                          {r.customerPhone}
                        </span>
                      </h3>
                    </div>

                    <div className="text-end">
                      <p className="text-lg font-black text-[#632713]">
                        {r.totalPrice} {isAr ? BRAND.currencyAr : BRAND.currency}
                      </p>
                      {r.birthdayDiscountApplied && (
                        <span className="text-[11px] font-black text-emerald-700">
                          🎂 -50% (-{r.discountAmount})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white border border-[#EAD8C5] p-3 text-xs space-y-1">
                    {r.items.map((it, idx) => (
                      <p key={idx} className="font-bold text-[#632713]">
                        • {it.quantity}× {isAr ? it.nameAr : it.nameEn} ({it.size})
                      </p>
                    ))}
                    {r.extras.map((ex, idx) => (
                      <p key={idx} className="text-[#7D5540]">
                        + {ex.quantity}× {isAr ? ex.nameAr : ex.nameEn}
                      </p>
                    ))}
                    {r.notes && (
                      <p className="pt-1 italic text-[#7D5540]">📝 {r.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          "pending",
                          "confirmed",
                          "ready",
                          "completed",
                          "cancelled",
                        ] as const
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleUpdateReservationStatus(r.id, st)}
                          className={`rounded-full px-3 py-1 text-[11px] font-extrabold capitalize transition ${
                            r.status === st
                              ? "bg-[#632713] text-[#FFF6E9]"
                              : "border border-[#EAD8C5] bg-white text-[#632713] hover:border-[#632713]"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    <a
                      href={`https://wa.me/2${r.customerPhone.replace(/^2/, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-[#25D366] px-3.5 py-1.5 text-xs font-extrabold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 5: SECURITY CENTER, ADMIN PHONES & SUPABASE CONNECTION STATUS
      ==================================================================== */}
      {tab === "settings" && (
        <div className="space-y-6">
          {/* Security Controls Row: Change Passcode + Active Sessions */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleChangePasscode}
              className="lg:col-span-7 rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-3.5"
            >
              <h2 className="flex items-center gap-2 text-base font-black text-[#632713]">
                <KeyRound className="h-4 w-4 text-[#C67D3B]" />
                <span>
                  {isAr
                    ? "تغيير رمز الأمان السري للإدارة"
                    : "Change Admin Security Passcode"}
                </span>
              </h2>
              <p className="text-xs text-[#7D5540]">
                {isAr
                  ? "الرمز مشفر بـ scrypt + salt عشوائي ولا يُخزن أبداً كنص صريح."
                  : "Passcodes are salted scrypt-hashed server-side and verified with constant-time comparison."}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="password"
                  required
                  value={currentPasscode}
                  onChange={(e) => setCurrentPasscode(e.target.value)}
                  placeholder={isAr ? "رمز الأمان الحالي" : "Current Passcode"}
                  className="rounded-xl border border-[#EAD8C5] bg-white px-3.5 py-2.5 text-xs font-bold text-[#632713]"
                />
                <input
                  type="password"
                  required
                  minLength={4}
                  value={nextPasscode}
                  onChange={(e) => setNextPasscode(e.target.value)}
                  placeholder={
                    isAr ? "رمز الأمان الجديد (4+ أرقام/حروف)" : "New Passcode (4+ chars)"
                  }
                  className="rounded-xl border border-[#EAD8C5] bg-white px-3.5 py-2.5 text-xs font-bold text-[#632713]"
                />
              </div>
              {securityMsg && (
                <p
                  className={`rounded-xl px-3 py-2 text-xs font-bold ${
                    securityMsg.type === "error"
                      ? "bg-red-50 text-red-700 border border-red-200"
                      : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  }`}
                >
                  {securityMsg.text}
                </p>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#632713] px-5 py-2 text-xs font-black text-[#FFF6E9] hover:bg-[#491B0C]"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{isAr ? "تحديث رمز الأمان" : "Update Security Passcode"}</span>
              </button>
            </form>

            <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-black text-[#632713]">
                  <ShieldAlert className="h-4 w-4 text-[#C67D3B]" />
                  <span>
                    {isAr ? "حماية الجلسات والأجهزة" : "Session & Lockout Shield"}
                  </span>
                </h2>
                <p className="mt-1 text-xs text-[#7D5540]">
                  {isAr
                    ? `الجلسات النشطة حالياً: ${activeSessionsCount} • قفل تلقائي ١٥ دقيقة بعد ٥ محاولات خاطئة • حماية CSRF مفعّلة.`
                    : `Active sessions: ${activeSessionsCount} • 5-attempt / 15-min lockout • Strict HttpOnly cookies & Same-Origin CSRF active.`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRevokeOtherSessions}
                className="w-full rounded-full border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-black text-red-700 hover:bg-red-100"
              >
                {isAr
                  ? "تسجيل خروج كل الأجهزة الأخرى"
                  : "Log Out All Other Devices"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Authorized Admin Phones */}
            <div className="lg:col-span-7 rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-4">
              <h2 className="flex items-center gap-2 text-base font-black text-[#632713]">
                <Phone className="h-4 w-4 text-[#C67D3B]" />
                <span>
                  {isAr
                    ? "أرقام التليفون المصرح لها بدخول الإدارة"
                    : "Authorized Admin Phone Numbers"}
                </span>
              </h2>

              <div className="space-y-2">
                {adminPhones.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-[#EAD8C5] bg-white px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-black text-[#632713]">
                        {u.name}{" "}
                        <span className="rounded-full bg-[#FDD6B7]/70 px-2 py-0.5 text-[10px] font-black text-[#632713]">
                          {u.role}
                        </span>
                      </p>
                      <p dir="ltr" className="font-mono text-xs text-[#7D5540]">
                        {u.phone}
                      </p>
                    </div>
                    {u.id !== admin.adminId && (
                      <button
                        type="button"
                        onClick={() => handleDeleteAdminPhone(u.id)}
                        className="rounded-xl bg-red-50 p-2 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAdminPhone}
                className="space-y-2.5 border-t border-[#EAD8C5] pt-4"
              >
                <p className="text-xs font-extrabold text-[#632713]">
                  {isAr
                    ? "إضافة رقم مدير / كاشير جديد برمز أمان خاص:"
                    : "Add New Admin / Staff Phone + Passcode:"}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={newAdminPhone}
                    onChange={(e) => setNewAdminPhone(e.target.value)}
                    placeholder="010xxxxxxxx"
                    className="rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-mono font-bold text-[#632713]"
                  />
                  <input
                    type="text"
                    required
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder={
                      isAr ? "الاسم (مثلاً: كاشير شيفت مسائي)" : "Staff Name"
                    }
                    className="rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
                  />
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={newAdminPasscode}
                    onChange={(e) => setNewAdminPasscode(e.target.value)}
                    placeholder={
                      isAr ? "رمز الأمان السري (4+)" : "Security Passcode (4+)"
                    }
                    className="rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
                  />
                  <select
                    value={newAdminRole}
                    onChange={(e) =>
                      setNewAdminRole(e.target.value as AdminUser["role"])
                    }
                    className="rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
                  >
                    <option value="owner">Owner</option>
                    <option value="manager">Manager</option>
                    <option value="cashier">Cashier</option>
                  </select>
                </div>
                {phoneMsg && (
                  <p className="text-xs font-bold text-[#C67D3B]">{phoneMsg}</p>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#632713] px-5 py-2 text-xs font-black text-[#FFF6E9]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isAr ? "إضافة رقم جديد" : "Add Authorized Phone"}</span>
                </button>
              </form>
            </div>

            {/* Supabase Connection & Security Audit Log */}
            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-4">
                <h2 className="flex items-center gap-2 text-base font-black text-[#632713]">
                  <Database className="h-4 w-4 text-[#C67D3B]" />
                  <span>{isAr ? "حالة ربط Supabase" : "Supabase Connection"}</span>
                </h2>

                {supabaseStatus && (
                  <div className="space-y-2.5 text-xs">
                    <div className="rounded-2xl border border-[#EAD8C5] bg-white p-3.5 space-y-1.5">
                      <p className="font-bold text-[#7D5540]">Project URL:</p>
                      <p
                        dir="ltr"
                        className="break-all font-mono text-[11px] font-black text-[#632713]"
                      >
                        {supabaseStatus.projectUrl || "Not set"}
                      </p>
                      <p className="pt-1 font-bold text-[#7D5540]">Status:</p>
                      <p
                        className={`font-black ${
                          supabaseStatus.schemaReady
                            ? "text-emerald-700"
                            : "text-amber-700"
                        }`}
                      >
                        {supabaseStatus.message}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-900">
                      <p className="font-black">
                        {isAr
                          ? "✓ سياسة الصور: محلية وثابتة فقط"
                          : "✓ Photo Storage Policy: Local Static Only"}
                      </p>
                      <p className="mt-0.5 text-[11px]">
                        {isAr
                          ? "جميع صور المنتجات تُحفظ محلياً في public/images/ ولا يتم استخدام Supabase Storage نهائياً."
                          : "All product images stay locally in public/images/ — Supabase stores only lightweight URLs, prices, QR loyalty, and reservations."}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopySql}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#332300] px-4 py-2.5 text-xs font-black text-[#FDD6B7] hover:bg-[#632713]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>
                        {sqlCopied
                          ? isAr
                            ? "تم نسخ كود SQL بنجاح!"
                            : "SQL Migration Copied!"
                          : isAr
                            ? "نسخ كود إنشاء جداول Supabase (SQL)"
                            : "Copy Supabase Schema SQL"}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {auditLogs.length > 0 && (
                <div className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-3">
                  <h3 className="text-xs font-black text-[#632713]">
                    {isAr ? "سجل الأمان وآخر عمليات الدخول" : "Security Audit Log"}
                  </h3>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {auditLogs.slice(0, 12).map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <p
                            className={`truncate font-extrabold ${
                              log.action === "login_failed"
                                ? "text-red-700"
                                : "text-[#632713]"
                            }`}
                          >
                            {log.action} • {log.adminPhone}
                          </p>
                          <p className="truncate text-[10px] text-[#7D5540]">
                            {log.details}
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] text-[#7D5540]">
                          {new Date(log.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <AdminProductModal
        open={modalOpen}
        isAr={isAr}
        editingProduct={editingProduct}
        initialStaticImage={modalInitialImage}
        staticProductPhotos={staticProductPhotos}
        staticLayerPhotos={staticLayerPhotos}
        onUploadedPhoto={(asset) =>
          setStaticProductPhotos((prev) => [asset, ...prev])
        }
        onSaved={async (saved) => {
          setProducts((prev) => {
            const exists = prev.some((p) => p.id === saved.id);
            return exists
              ? prev.map((p) => (p.id === saved.id ? saved : p))
              : [...prev, saved];
          });
          setPriceDrafts((prev) => ({
            ...prev,
            [saved.id]: {
              smallPrice: saved.smallPrice,
              mediumPrice: saved.mediumPrice,
              toppingPrice: saved.toppingPrice,
            },
          }));
          await refreshCatalog();
        }}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
