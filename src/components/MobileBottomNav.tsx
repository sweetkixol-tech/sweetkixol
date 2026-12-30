"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Cake,
  CheckCircle2,
  Gift,
  QrCode,
  ScanLine,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { BRAND } from "@/lib/menu";

export function MobileBottomNav() {
  const pathname = usePathname();
  const {
    lang,
    customer,
    cartCount,
    cartSubtotal,
    isCartOpen,
    setCartOpen,
    quickQrOpen,
    setQuickQrOpen,
    refreshCustomer,
    toast,
    dismissToast,
  } = useApp();

  const isAr = lang === "ar";
  const isStaff =
    pathname?.startsWith("/staff") || pathname?.startsWith("/admin");
  const isLoyaltyRoute = pathname === "/join" || pathname === "/card";
  const [quickQrImg, setQuickQrImg] = useState("");
  const [pastHero, setPastHero] = useState(false);
  const [liveStampToast, setLiveStampToast] = useState("");
  const prevTotalPurchasesRef = useRef<number | null>(null);

  useEffect(() => {
    const checkScroll = () => {
      if (pathname !== "/") {
        setPastHero(true);
        return;
      }
      setPastHero(window.scrollY > window.innerHeight * 0.55);
    };
    checkScroll();
    window.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    return () => {
      window.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [pathname]);

  useEffect(() => {
    if (!quickQrOpen || !customer) return;
    let active = true;
    let wakeLock: { release: () => Promise<void> } | null = null;
    prevTotalPurchasesRef.current = customer.totalPurchases;

    // Dynamically import QR generator only when Quick QR modal opens (keeps initial bundle lean!)
    import("qrcode")
      .then((QRCode) =>
        QRCode.default.toDataURL(customer.memberCode, {
          width: 440,
          margin: 3,
          color: { dark: "#000000", light: "#FFFFFF" },
          errorCorrectionLevel: "M",
        })
      )
      .then((url) => {
        if (active) setQuickQrImg(url);
      })
      .catch(() => {});

    // Keep phone screen awake while waiting at kiosk
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
    };
    nav.wakeLock
      ?.request("screen")
      .then((lock) => {
        if (active) wakeLock = lock;
        else lock.release().catch(() => {});
      })
      .catch(() => {});

    // Live auto-poll every 5s while QR is shown at counter so new stamps pop instantly!
    const poll = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const updated = await refreshCustomer();
      if (
        updated &&
        prevTotalPurchasesRef.current !== null &&
        updated.totalPurchases > prevTotalPurchasesRef.current
      ) {
        prevTotalPurchasesRef.current = updated.totalPurchases;
        setLiveStampToast(
          updated.freeRewardsAvailable > 0 && updated.stamps === 0
            ? isAr
              ? "🎉 مبروك! كملت ٩ أختام ولك كيك مجاني!"
              : "🎉 Congrats! FREE Cake Unlocked!"
            : isAr
              ? `✨ تم تسجيل عملية الشراء! أختامك الآن ${updated.stamps}/${updated.stampsForFree}`
              : `✨ Stamp Added! Now ${updated.stamps}/${updated.stampsForFree}`
        );
        import("canvas-confetti").then((m) =>
          m.default({
            particleCount: 65,
            spread: 65,
            origin: { y: 0.6 },
            colors: ["#632713", "#FDD6B7", "#C67D3B", "#10B981"],
          })
        );
        setTimeout(() => setLiveStampToast(""), 4500);
      }
    }, 5000);

    return () => {
      active = false;
      clearInterval(poll);
      wakeLock?.release().catch(() => {});
    };
  }, [quickQrOpen, customer?.memberCode, isAr, refreshCustomer]);

  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const hasRewardBadge = Boolean(
    customer &&
      (customer.birthdayDiscountEligible || customer.freeRewardsAvailable > 0)
  );

  return (
    <>
      {/* Non-intrusive Toast Feedback */}
      {toast && !isCartOpen && (
        <div className="no-print fixed top-20 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-[#FDD6B7]/50 bg-[#332300] px-4 py-2.5 text-xs font-extrabold text-[#FFF6E9] shadow-xl">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{isAr ? toast.textAr : toast.textEn}</span>
            {toast.action === "open_cart" && (
              <button
                type="button"
                onClick={() => {
                  dismissToast();
                  setCartOpen(true);
                }}
                className="rounded-full bg-[#FDD6B7] px-3 py-1 text-[11px] font-black text-[#332300]"
              >
                {isAr ? "عرض السلة" : "View Bag"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating Sticky Cart Checkout Pill (hidden on admin & loyalty QR card pages so barcode/buttons are never covered) */}
      {!isStaff && !isLoyaltyRoute && !isCartOpen && cartCount > 0 && pastHero && (
        <div className="no-print fixed bottom-[72px] lg:bottom-6 inset-x-0 z-40 flex justify-center lg:justify-end px-3 lg:px-6 pointer-events-none">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="pointer-events-auto flex w-full max-w-md lg:w-auto lg:min-w-[290px] items-center justify-between gap-4 rounded-full border-2 border-[#FDD6B7]/60 bg-[#632713] px-4 py-3 text-[#FFF6E9] shadow-2xl shadow-[#332300]/35 transition hover:bg-[#491B0C] active:scale-[0.98]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-[#FDD6B7] px-2 text-xs font-black text-[#332300]">
                {cartCount}
              </span>
              <div className="text-start">
                <p className="text-xs font-black leading-tight">
                  {isAr ? "عرض السلة وتأكيد الحجز" : "View Bag & Reserve"}
                </p>
                {customer?.birthdayDiscountEligible && (
                  <p className="text-[10px] font-bold text-[#FDD6B7]">
                    {isAr ? "🎂 خصم 50% متاح لعيد ميلادك" : "🎂 50% Birthday Gift Ready"}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 font-black text-sm text-[#FDD6B7]">
              <span>
                {cartSubtotal} {isAr ? BRAND.currencyAr : BRAND.currency}
              </span>
              <ArrowIcon className="h-4 w-4" />
            </div>
          </button>
        </div>
      )}

      {/* Mobile Native-Style Bottom Tab Navigation */}
      {!isStaff && (
        <nav className="no-print fixed bottom-0 inset-x-0 z-40 border-t border-[#EAD8C5] bg-[#FFFBF4]/96 backdrop-blur-md lg:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-4 px-2 py-1.5">
            <Link
              href="/#menu"
              className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-extrabold transition ${
                pathname === "/"
                  ? "text-[#632713] bg-[#FDD6B7]/40"
                  : "text-[#7D5540]"
              }`}
            >
              <Cake className="h-5 w-5" />
              <span>{isAr ? "المنيو" : "Menu"}</span>
            </Link>

            <Link
              href="/family"
              className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-extrabold transition ${
                pathname === "/family"
                  ? "text-[#632713] bg-[#FDD6B7]/40"
                  : "text-[#7D5540]"
              }`}
            >
              <Users className="h-5 w-5" />
              <span>{isAr ? "سايز العيلة" : "Family"}</span>
            </Link>

            {customer ? (
              <button
                type="button"
                onClick={() => setQuickQrOpen(true)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-extrabold transition ${
                  pathname === "/card" || pathname === "/join"
                    ? "text-[#632713] bg-[#FDD6B7]/40"
                    : "text-[#632713]"
                }`}
              >
                <span className="relative">
                  <QrCode className="h-5 w-5" />
                  {hasRewardBadge && (
                    <span className="absolute -top-1 -end-1.5 h-2.5 w-2.5 rounded-full bg-[#C67D3B] ring-2 ring-[#FFFBF4]" />
                  )}
                </span>
                <span>{isAr ? "بار كودي" : "My QR"}</span>
              </button>
            ) : (
              <Link
                href="/join"
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-extrabold transition ${
                  pathname === "/join" || pathname === "/card"
                    ? "text-[#632713] bg-[#FDD6B7]/40"
                    : "text-[#7D5540]"
                }`}
              >
                <QrCode className="h-5 w-5" />
                <span>{isAr ? "بطاقة 9+1" : "Join QR"}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-extrabold text-[#7D5540] transition hover:text-[#632713]"
            >
              <span className="relative">
                <ShoppingBag className="h-5 w-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -end-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#632713] px-1 text-[9px] font-black text-[#FFF6E9]">
                    {cartCount}
                  </span>
                )}
              </span>
              <span>{isAr ? "السلة" : "Bag"}</span>
            </button>
          </div>
        </nav>
      )}

      {/* Global Instant Fullscreen Customer QR Pass Modal (1-tap at Kiosk!) */}
      {quickQrOpen && customer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#332300]/80 p-4 backdrop-blur-sm"
          onClick={() => setQuickQrOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm overflow-hidden rounded-[2rem] border-2 border-[#FDD6B7] bg-[#FFF6E9] p-6 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setQuickQrOpen(false)}
              aria-label="Close"
              className="absolute top-4 end-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#632713]/10 text-[#632713] hover:bg-[#632713] hover:text-[#FFF6E9]"
            >
              <X className="h-4 w-4" />
            </button>

            <img
              src="/images/kixol-logo.png"
              alt="Kixol"
              className="mx-auto h-12 w-auto object-contain mix-blend-multiply"
            />
            <p className="mt-1 text-base font-black text-[#632713]">
              {customer.name}
            </p>
            <p className="text-xs font-bold text-[#7D5540]">
              {isAr
                ? "ورّي البار كود ده للكاشير لتسجيل الشراء"
                : "Show this QR code at Kixol to stamp your visit"}
            </p>

            {/* Bright White High-Contrast QR Box */}
            <div className="my-4 inline-flex flex-col items-center rounded-3xl border border-[#EAD8C5] bg-white p-4 shadow-inner">
              {liveStampToast && (
                <div className="mb-2.5 w-full rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-black text-white shadow-sm">
                  {liveStampToast}
                </div>
              )}
              {quickQrImg ? (
                <img
                  src={quickQrImg}
                  alt={customer.memberCode}
                  className="h-56 w-56"
                />
              ) : (
                <div className="flex h-56 w-56 items-center justify-center text-xs text-[#7D5540]">
                  ...
                </div>
              )}
              <p
                dir="ltr"
                className="mt-2 font-mono text-lg font-black tracking-widest text-black"
              >
                {customer.memberCode}
              </p>
            </div>

            {/* Live Mini Stamp Progress */}
            <div className="rounded-2xl bg-[#332300] px-4 py-3 text-[#FFF6E9]">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-[#FDD6B7]">
                  {isAr ? "أختام الولاء" : "Loyalty Stamps"}
                </span>
                <span dir="ltr">
                  {customer.stamps} / {customer.stampsForFree}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-9 gap-1">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2 rounded-full ${
                      idx < customer.stamps ? "bg-[#FDD6B7]" : "bg-[#FFF6E9]/20"
                    }`}
                  />
                ))}
              </div>
              {customer.freeRewardsAvailable > 0 && (
                <p className="mt-2 flex items-center justify-center gap-1 text-xs font-black text-emerald-300">
                  <Gift className="h-3.5 w-3.5" />
                  <span>
                    {isAr
                      ? `لديك ${customer.freeRewardsAvailable} كيك مجاني جاهز!`
                      : `${customer.freeRewardsAvailable} FREE Cake Ready!`}
                  </span>
                </p>
              )}
              {customer.birthdayDiscountEligible && (
                <p className="mt-1 text-xs font-black text-[#FDD6B7]">
                  {isAr ? "🎂 خصم عيد ميلادك 50% فعال اليوم!" : "🎂 50% Birthday Gift Active Today!"}
                </p>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              <Link
                href="/card"
                onClick={() => setQuickQrOpen(false)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#632713] py-2.5 text-xs font-extrabold text-[#FFF6E9]"
              >
                <ScanLine className="h-3.5 w-3.5" />
                <span>{isAr ? "تفاصيل البطاقة والباركود" : "Full Card & Barcode"}</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
