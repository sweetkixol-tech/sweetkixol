"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Cake,
  Calendar,
  Check,
  Gift,
  History,
  LogOut,
  Phone,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  User,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { QrCodeDisplay } from "./QrCodeDisplay";
import { formatEgyptianDate } from "@/lib/dates";
import { BRAND } from "@/lib/menu";
import type { Reservation } from "@/lib/types";

interface LoyaltyPortalProps {
  fromQrScan?: boolean;
}

export function LoyaltyPortal({ fromQrScan = false }: LoyaltyPortalProps) {
  const {
    lang,
    customer,
    customerLoading,
    loginCustomer,
    logoutCustomer,
    refreshCustomer,
    setBirthdayModalOpen,
  } = useApp();

  const isAr = lang === "ar";
  // Default to Login ("Existing Member") as the first screen when scanning the QR!
  const [authTab, setAuthTab] = useState<"login" | "register">("login");

  // Registration Form State (Name, Phone & Egyptian Day / Month / Year Birthday)
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [dobDay, setDobDay] = useState("");
  const [dobMonth, setDobMonth] = useState("");
  const [dobYear, setDobYear] = useState("");

  // Returning Member Login State
  const [lookupInput, setLookupInput] = useState("");
  const [notFoundPhoneHint, setNotFoundPhoneHint] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [welcomeBanner, setWelcomeBanner] = useState("");
  const prevPurchasesRef = useRef<number | null>(null);

  const currentYear = new Date().getFullYear();
  const yearsList = Array.from({ length: currentYear - 1929 }, (_, i) =>
    String(currentYear - i)
  );
  const monthsList = isAr
    ? [
        { val: "01", label: "01 - يناير" },
        { val: "02", label: "02 - فبراير" },
        { val: "03", label: "03 - مارس" },
        { val: "04", label: "04 - أبريل" },
        { val: "05", label: "05 - مايو" },
        { val: "06", label: "06 - يونيو" },
        { val: "07", label: "07 - يوليو" },
        { val: "08", label: "08 - أغسطس" },
        { val: "09", label: "09 - سبتمبر" },
        { val: "10", label: "10 - أكتوبر" },
        { val: "11", label: "11 - نوفمبر" },
        { val: "12", label: "12 - ديسمبر" },
      ]
    : [
        { val: "01", label: "01 - Jan" },
        { val: "02", label: "02 - Feb" },
        { val: "03", label: "03 - Mar" },
        { val: "04", label: "04 - Apr" },
        { val: "05", label: "05 - May" },
        { val: "06", label: "06 - Jun" },
        { val: "07", label: "07 - Jul" },
        { val: "08", label: "08 - Aug" },
        { val: "09", label: "09 - Sep" },
        { val: "10", label: "10 - Oct" },
        { val: "11", label: "11 - Nov" },
        { val: "12", label: "12 - Dec" },
      ];

  const maxDaysInMonth =
    dobMonth && dobYear
      ? new Date(Number(dobYear), Number(dobMonth), 0).getDate()
      : dobMonth === "02"
        ? 29
        : ["04", "06", "09", "11"].includes(dobMonth)
          ? 30
          : 31;

  const effectiveDobDay =
    dobDay && Number(dobDay) > maxDaysInMonth
      ? String(maxDaysInMonth).padStart(2, "0")
      : dobDay;

  const birthDate =
    dobYear && dobMonth && effectiveDobDay
      ? `${dobYear}-${dobMonth}-${effectiveDobDay}`
      : "";

  // Customer Reservations
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [activeDetailsTab, setActiveDetailsTab] = useState<
    "history" | "reservations"
  >("history");

  const loadReservations = useCallback(async (memberCode: string, phoneNum: string) => {
    try {
      const res = await fetch(
        `/api/reservations?memberCode=${encodeURIComponent(
          memberCode
        )}&phone=${encodeURIComponent(phoneNum)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setReservations(data.reservations || []);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    if (customer) {
      loadReservations(customer.memberCode, customer.phone);
    } else {
      setReservations([]);
    }
  }, [customer, loadReservations]);

  // Live auto-refresh every 6s while customer has their QR pass open at the counter
  useEffect(() => {
    if (!customer) {
      prevPurchasesRef.current = null;
      return;
    }
    if (prevPurchasesRef.current === null) {
      prevPurchasesRef.current = customer.totalPurchases;
    } else if (customer.totalPurchases > prevPurchasesRef.current) {
      prevPurchasesRef.current = customer.totalPurchases;
      setWelcomeBanner(
        customer.freeRewardsAvailable > 0 && customer.stamps === 0
          ? isAr
            ? "🎉 مبروك! كملت ٩ أختام واستحقيت كيك مجاني من Kixol!"
            : "🎉 Congrats! You completed 9 stamps & unlocked a FREE Cake!"
          : isAr
            ? `✨ تم تسجيل عملية الشراء بنجاح! أختامك الآن ${customer.stamps}/${customer.stampsForFree}`
            : `✨ Purchase stamped live! Your card is now ${customer.stamps}/${customer.stampsForFree}`
      );
      import("canvas-confetti").then((m) =>
        m.default({
          particleCount: 70,
          spread: 70,
          origin: { y: 0.55 },
          colors: ["#632713", "#FDD6B7", "#C67D3B", "#10B981"],
        })
      );
    }

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshCustomer();
      }
    }, 6000);

    return () => clearInterval(timer);
  }, [
    customer?.memberCode,
    customer?.totalPurchases,
    customer?.stamps,
    customer?.stampsForFree,
    customer?.freeRewardsAvailable,
    isAr,
    refreshCustomer,
  ]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setWelcomeBanner("");
    setNotFoundPhoneHint("");

    if (!birthDate) {
      setError(
        isAr
          ? "من فضلك اختر اليوم والشهر والسنة لتاريخ ميلادك"
          : "Please select Day, Month, and Year for your date of birth"
      );
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, birthDate }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(isAr ? data.errorAr || data.error : data.error);
        setSubmitting(false);
        return;
      }

      loginCustomer(data.customer);
      setWelcomeBanner(isAr ? data.messageAr : data.message);
    } catch {
      setError(
        isAr ? "حدث خطأ في الاتصال بالخادم" : "Connection error, please try again"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent, overrideInput?: string) => {
    e.preventDefault();
    const query = (overrideInput ?? lookupInput).trim();
    if (!query) return;

    setError("");
    setWelcomeBanner("");
    setNotFoundPhoneHint("");
    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/customers?lookup=${encodeURIComponent(query)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(isAr ? data.errorAr || data.error : data.error);
        const onlyDigits = query.replace(/\D/g, "");
        if (onlyDigits.length >= 8) {
          setNotFoundPhoneHint(query);
        }
        setSubmitting(false);
        return;
      }
      loginCustomer(data.customer);
    } catch {
      setError(isAr ? "حدث خطأ في الاتصال" : "Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    const updated = await refreshCustomer();
    if (updated) {
      await loadReservations(updated.memberCode, updated.phone);
    }
    setRefreshing(false);
  };

  if (customerLoading) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-[#EAD8C5] border-t-[#632713]" />
        <p className="mt-4 text-sm font-bold text-[#7D5540]">
          {isAr ? "جاري تحميل بطاقة الولاء..." : "Loading your Kixol Pass..."}
        </p>
      </div>
    );
  }

  // LOGGED-IN PERSONAL QR LOYALTY PASS VIEW
  if (customer) {
    const stampsForFree = customer.stampsForFree || 9;
    const remainingStamps = Math.max(0, stampsForFree - customer.stamps);

    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 space-y-6">
        {welcomeBanner && (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-center text-sm font-extrabold text-emerald-800">
            {welcomeBanner}
          </div>
        )}

        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-[#632713] sm:text-3xl">
              {isAr ? "بطاقة ولاء Kixol الخاصة بك" : "Your Kixol Loyalty Pass"}
            </h1>
            <p className="text-xs sm:text-sm text-[#7D5540]">
              {isAr
                ? "ورّي البار كود ده للكاشير في كل زيارة عشان يسجل عملية الشراء ويضيفلك ختم جديد"
                : "Show this personal QR code to Kixol staff on every visit to stamp your card"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD8C5] bg-[#FFFBF4] px-4 py-2 text-xs font-extrabold text-[#632713] hover:border-[#632713]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span>{isAr ? "تحديث الأختام" : "Refresh"}</span>
            </button>
            <button
              type="button"
              onClick={logoutCustomer}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD8C5] bg-white px-3.5 py-2 text-xs font-bold text-[#7D5540] hover:border-red-300 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isAr ? "تبديل الحساب" : "Switch"}</span>
            </button>
          </div>
        </div>

        {/* Birthday 50% OFF Live Alert Card */}
        {customer.birthdayDiscountEligible ? (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border-2 border-[#C67D3B] bg-gradient-to-r from-[#332300] via-[#632713] to-[#491B0C] p-5 text-[#FFF6E9] shadow-xl">
            <div className="flex items-center gap-4 text-center sm:text-start">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FDD6B7] text-[#332300]">
                <Cake className="h-7 w-7" />
              </div>
              <div>
                <span className="inline-block rounded-full bg-[#FDD6B7]/25 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FDD6B7]">
                  {isAr ? "🎂 إشعار عيد ميلادك اليوم!" : "🎂 IT'S YOUR BIRTHDAY!"}
                </span>
                <h2 className="mt-1 text-xl font-black">
                  {isAr
                    ? `كل سنة وأنت طيب يا ${customer.name}! ليك خصم 50% النهاردة`
                    : `Happy Birthday ${customer.name}! Enjoy 50% OFF Today`}
                </h2>
                <p className="text-xs text-[#FFF9EF]/80">
                  {isAr
                    ? "ورّي البار كود للكاشير لتفعيل الخصم فوراً أو استخدمه في سلة الحجز"
                    : "Let staff scan your QR below or apply 50% OFF directly during online reservation"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBirthdayModalOpen(true)}
              className="shrink-0 rounded-full bg-[#FDD6B7] px-5 py-2.5 text-xs font-black text-[#332300] hover:bg-[#FFF6E9]"
            >
              {isAr ? "عرض قسيمة 50%" : "Show 50% Voucher"}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] px-4 py-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#632713]">
              <Cake className="h-4 w-4 text-[#C67D3B]" />
              <span>
                {customer.isBirthdayToday
                  ? isAr
                    ? "🎂 كل سنة وأنت طيب! تم استخدام هدية خصم عيد الميلاد 50% هذا العام."
                    : "🎂 Happy Birthday! Your 50% birthday gift for this year has been redeemed."
                  : isAr
                    ? `تاريخ ميلادك المسجل (${formatEgyptianDate(customer.birthDate)}) — فاضل ${customer.daysUntilBirthday} يوم على إشعار خصم 50%!`
                    : `Registered birthday (${formatEgyptianDate(customer.birthDate)}) — ${customer.daysUntilBirthday} days until your 50% OFF birthday alert!`}
              </span>
            </div>
            <span className="rounded-full bg-[#FDD6B7]/60 px-2.5 py-0.5 font-extrabold text-[#632713]">
              50% OFF
            </span>
          </div>
        )}

        {/* FREE CAKE REWARD READY BANNER */}
        {customer.freeRewardsAvailable > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-emerald-600/35 bg-emerald-50 p-5 shadow-sm">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                <Gift className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-black text-emerald-950">
                  {isAr
                    ? `🎉 مبروك! لديك ${customer.freeRewardsAvailable} كيك طبقات مجاني جاهز للاستلام!`
                    : `🎉 Congrats! You have ${customer.freeRewardsAvailable} FREE Layer Cake ready!`}
                </h2>
                <p className="text-xs font-semibold text-emerald-800">
                  {isAr
                    ? "كملت ٩ مشتريات في Kixol — ورّي البار كود للكاشير دلوقتي لاستلام هديتك المجانية"
                    : "You completed 9 purchases — show your QR code at Kixol Majaz Mall to claim your free cake!"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Main 2-Column Pass + Stamp Card */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Personal QR & Barcode Pass */}
          <div className="lg:col-span-5 rounded-[2rem] bg-[#332300] p-6 text-[#FFF9EF] shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF6E9] p-1">
                  <img
                    src="/images/kixol-logo.png"
                    alt="Kixol"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <p className="text-sm font-black">{customer.name}</p>
                  <p className="text-[11px] text-[#FDD6B7]" dir="ltr">
                    {customer.phone}
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-[#FDD6B7]/40 px-3 py-1 font-mono text-xs font-black text-[#FDD6B7]">
                {customer.memberCode}
              </span>
            </div>

            <QrCodeDisplay
              memberCode={customer.memberCode}
              customerName={customer.name}
              isAr={isAr}
            />

            <div className="mt-4 grid grid-cols-2 gap-2 text-center text-xs">
              <div className="rounded-2xl bg-[#FFF9EF]/8 p-2.5">
                <p className="text-[#FDD6B7]/80">
                  {isAr ? "إجمالي المشتريات" : "Total Visits"}
                </p>
                <p className="mt-0.5 text-lg font-black">
                  {customer.totalPurchases}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFF9EF]/8 p-2.5">
                <p className="text-[#FDD6B7]/80">
                  {isAr ? "الهدايا المتاحة" : "Free Cakes"}
                </p>
                <p className="mt-0.5 text-lg font-black text-[#FDD6B7]">
                  {customer.freeRewardsAvailable}
                </p>
              </div>
            </div>
          </div>

          {/* Right: 9-Stamp Loyalty Tracker & History */}
          <div className="lg:col-span-7 space-y-6">
            {/* 9 + 1 Stamp Grid */}
            <div className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-[#632713]">
                    {isAr
                      ? "كارت الأختام (٩ مشتريات = ١ مجاناً)"
                      : "Stamp Card (9 Purchases = 1 FREE)"}
                  </h2>
                  <p className="text-xs text-[#7D5540]">
                    {isAr
                      ? `فاضلك ${remainingStamps} عمليات شراء بس وتاخد الكيك الجاي مجاناً!`
                      : `Only ${remainingStamps} more purchases until your next FREE Layer Cake!`}
                  </p>
                </div>
                <span
                  dir="ltr"
                  className="rounded-full bg-[#632713] px-3.5 py-1 text-sm font-black text-[#FFF6E9]"
                >
                  {customer.stamps} / {stampsForFree}
                </span>
              </div>

              {/* 10-slot visual stamp board (1..9 + FREE) */}
              <div className="mt-5 grid grid-cols-5 gap-2.5 sm:gap-3">
                {Array.from({ length: stampsForFree }).map((_, idx) => {
                  const filled = idx < customer.stamps;
                  return (
                    <motion.div
                      key={idx}
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 260,
                        damping: 18,
                        delay: idx * 0.04,
                      }}
                      className={`flex aspect-square flex-col items-center justify-center rounded-2xl border-2 transition-colors ${
                        filled
                          ? "border-[#632713] bg-[#632713] text-[#FDD6B7] shadow-md"
                          : "border-dashed border-[#D9BEA4] bg-[#FFF6E9] text-[#7D5540]/60"
                      }`}
                    >
                      {filled ? (
                        <>
                          <Check className="h-6 w-6 stroke-[3]" />
                          <span className="text-[10px] font-black mt-0.5">
                            #{idx + 1}
                          </span>
                        </>
                      ) : (
                        <span className="text-sm font-black">{idx + 1}</span>
                      )}
                    </motion.div>
                  );
                })}

                {/* 10th FREE REWARD SLOT */}
                <div
                  className={`flex aspect-square flex-col items-center justify-center rounded-2xl border-2 ${
                    customer.freeRewardsAvailable > 0
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-lg animate-pulse"
                      : "border-[#C67D3B] bg-[#FDD6B7]/55 text-[#632713]"
                  }`}
                >
                  <Gift className="h-6 w-6" />
                  <span className="mt-0.5 text-[10px] font-black">
                    {isAr ? "مجاناً!" : "FREE!"}
                  </span>
                </div>
              </div>

              {/* Quick action links */}
              <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#EAD8C5] pt-4">
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#632713] px-4 py-2 text-xs font-extrabold text-[#FFF6E9] hover:bg-[#491B0C]"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>{isAr ? "تصفح المنيو واحجز" : "Browse Menu & Reserve"}</span>
                </Link>
                <Link
                  href="/family"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#632713]/25 bg-white px-4 py-2 text-xs font-extrabold text-[#632713] hover:border-[#632713]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isAr ? "احجز سايز العيلة" : "Pre-Order Family Size"}</span>
                </Link>
              </div>
            </div>

            {/* Purchase History & My Reservations Tabs */}
            <div className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5">
              <div className="flex gap-2 border-b border-[#EAD8C5] pb-3">
                <button
                  type="button"
                  onClick={() => setActiveDetailsTab("history")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                    activeDetailsTab === "history"
                      ? "bg-[#632713] text-[#FFF6E9]"
                      : "text-[#7D5540] hover:bg-[#FFF6E9]"
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  <span>
                    {isAr
                      ? `سجل المشتريات (${customer.purchases.length})`
                      : `Purchase Log (${customer.purchases.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDetailsTab("reservations")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                    activeDetailsTab === "reservations"
                      ? "bg-[#632713] text-[#FFF6E9]"
                      : "text-[#7D5540] hover:bg-[#FFF6E9]"
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>
                    {isAr
                      ? `حجوزاتي (${reservations.length})`
                      : `My Reservations (${reservations.length})`}
                  </span>
                </button>
              </div>

              {activeDetailsTab === "history" ? (
                <div className="mt-3 space-y-2 max-h-60 overflow-y-auto">
                  {customer.purchases.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#7D5540]">
                      {isAr
                        ? "لسه مفيش مشتريات مسجلة — ورّي البار كود للكاشير في أول زيارة ليك!"
                        : "No purchases logged yet — show your QR code on your next visit!"}
                    </p>
                  ) : (
                    customer.purchases.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-2xl bg-[#FFF6E9] px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-extrabold text-[#632713]">
                            {p.type === "free_redeem"
                              ? "🎁 "
                              : p.type === "birthday_discount"
                                ? "🎂 "
                                : "🍫 "}
                            {p.itemSummary}
                          </p>
                          <p className="text-[11px] text-[#7D5540]">
                            {new Date(p.timestamp).toLocaleString(
                              isAr ? "ar-EG" : "en-US",
                              {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }
                            )}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-white border border-[#EAD8C5] px-2.5 py-1 text-[11px] font-black text-[#632713]">
                          {p.stampsAfter}/{stampsForFree}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="mt-3 space-y-2.5 max-h-60 overflow-y-auto">
                  {reservations.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#7D5540]">
                      {isAr
                        ? "مفيش حجوزات أونلاين حالياً."
                        : "No online reservations yet."}
                    </p>
                  ) : (
                    reservations.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-2xl bg-[#FFF6E9] border border-[#EAD8C5] p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-black text-[#632713]">
                            {r.reservationCode}{" "}
                            {r.type === "family" && (
                              <span className="ms-1 rounded-full bg-[#332300] px-2 py-0.5 text-[10px] text-[#FDD6B7]">
                                {isAr ? "سايز العيلة" : "Family"}
                              </span>
                            )}
                          </span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#632713] border border-[#EAD8C5]">
                            {r.status}
                          </span>
                        </div>
                        <p className="text-[#7D5540]">
                          {r.pickupDate} • {r.pickupTime} —{" "}
                          <strong className="text-[#632713]">
                            {r.totalPrice} {isAr ? BRAND.currencyAr : BRAND.currency}
                          </strong>
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // NOT REGISTERED YET -> QR SCAN REGISTRATION / LOGIN VIEW
  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="text-center mb-7">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#632713] text-[#FDD6B7] shadow-lg">
          <QrCode className="h-8 w-8" />
        </div>
        {fromQrScan && (
          <span className="inline-block mb-2 rounded-full bg-[#FDD6B7] px-3.5 py-1 text-xs font-extrabold text-[#632713]">
            {isAr
              ? "✨ أهلاً بك من بار كود Kixol!"
              : "✨ Welcome via Kixol Store QR!"}
          </span>
        )}
        <h1 className="text-3xl font-black text-[#632713] sm:text-4xl">
          {authTab === "login"
            ? isAr
              ? "افتح بطاقة الولاء وبار كودك"
              : "Sign In & Open Your Loyalty QR"
            : isAr
              ? "سجّل بياناتك واحصل على بار كودك الخاص"
              : "Register & Get Your Personal QR"}
        </h1>
        <p className="mt-2 text-sm text-[#7D5540]">
          {isAr
            ? "بعد ٩ مرات شراء تاخد واحدة مجاناً 🎁 + إشعار خصم ٥٠٪ يوم عيد ميلادك 🎂"
            : "Buy 9, Get 1 FREE 🎁 + Automatic 50% OFF notification on your birthday 🎂"}
        </p>

        {/* Visual 3-Perks Strip for Instant Customer Clarity */}
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] px-2 py-2.5">
            <p dir="ltr" className="text-xs sm:text-sm font-black text-[#632713]">
              🎁 9 + 1
            </p>
            <p className="text-[10px] font-bold text-[#7D5540]">
              {isAr ? "الـ ١٠ مجاناً" : "10th Cake FREE"}
            </p>
          </div>
          <div className="rounded-2xl border border-[#C67D3B]/40 bg-[#FDD6B7]/35 px-2 py-2.5">
            <p dir="ltr" className="text-xs sm:text-sm font-black text-[#632713]">
              🎂 50% OFF
            </p>
            <p className="text-[10px] font-bold text-[#7D5540]">
              {isAr ? "يوم عيد ميلادك" : "On Your Birthday"}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] px-2 py-2.5">
            <p className="text-xs sm:text-sm font-black text-[#632713]">
              ⚡ {isAr ? "١٠ ثواني" : "10 Sec"}
            </p>
            <p className="text-[10px] font-bold text-[#7D5540]">
              {isAr ? "بدون إيميل" : "Phone Only"}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border-2 border-[#EAD8C5] bg-[#FFFBF4] p-6 sm:p-8 shadow-xl shadow-[#632713]/8">
        {/* Tabs — Login First, New Member Second */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#FFF6E9] p-1.5 border border-[#EAD8C5] mb-6">
          <button
            type="button"
            onClick={() => {
              setAuthTab("login");
              setError("");
              setNotFoundPhoneHint("");
            }}
            className={`rounded-xl py-2.5 text-xs sm:text-sm font-extrabold transition ${
              authTab === "login"
                ? "bg-[#632713] text-[#FFF6E9] shadow-xs"
                : "text-[#632713]"
            }`}
          >
            {isAr ? "تسجيل الدخول (مسجل بالفعل)" : "Existing Member"}
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab("register");
              setError("");
              setNotFoundPhoneHint("");
            }}
            className={`rounded-xl py-2.5 text-xs sm:text-sm font-extrabold transition ${
              authTab === "register"
                ? "bg-[#632713] text-[#FFF6E9] shadow-xs"
                : "text-[#632713]"
            }`}
          >
            {isAr ? "تسجيل عميل جديد" : "New Member"}
          </button>
        </div>

        {authTab === "login" ? (
          <form onSubmit={handleLookup} className="space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[#632713]">
                <Phone className="h-3.5 w-3.5 text-[#C67D3B]" />
                <span>
                  {isAr
                    ? "رقم التليفون أو كود العضوية (KXL-...)"
                    : "Phone Number or Member Code (KXL-...)"}
                </span>
              </label>
              <input
                type="text"
                dir="ltr"
                required
                autoFocus
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder={
                  isAr
                    ? "010xxxxxxxx أو KXL-123456"
                    : "010xxxxxxxx or KXL-123456"
                }
                className="w-full rounded-2xl border border-[#EAD8C5] bg-white px-4 py-3 text-sm font-bold text-[#632713] focus:border-[#632713] focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-700 space-y-2">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    if (notFoundPhoneHint) setPhone(notFoundPhoneHint);
                    setAuthTab("register");
                    setError("");
                    setNotFoundPhoneHint("");
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#632713] px-3.5 py-1.5 text-[11px] font-extrabold text-[#FFF6E9] hover:bg-[#491B0C]"
                >
                  {isAr
                    ? notFoundPhoneHint
                      ? `سجّل حساب جديد برقم ${notFoundPhoneHint} الآن`
                      : "سجّل كعميل جديد الآن"
                    : notFoundPhoneHint
                      ? `Register new pass with ${notFoundPhoneHint}`
                      : "Register as a New Member"}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#632713] py-4 text-sm font-black text-[#FFF6E9] shadow-lg shadow-[#632713]/20 transition hover:bg-[#491B0C] disabled:opacity-60"
            >
              {submitting
                ? isAr
                  ? "جاري فتح بطاقتك..."
                  : "Opening your pass..."
                : isAr
                  ? "دخول وفتح بار كود الولاء"
                  : "Sign In & Open My Loyalty QR"}
            </button>

            <div className="pt-2 text-center border-t border-[#EAD8C5]">
              <button
                type="button"
                onClick={() => {
                  const cleanDigits = lookupInput.replace(/\D/g, "");
                  if (cleanDigits.length >= 8) setPhone(lookupInput.trim());
                  setAuthTab("register");
                  setError("");
                  setNotFoundPhoneHint("");
                }}
                className="text-xs font-extrabold text-[#C67D3B] hover:text-[#632713] underline underline-offset-4"
              >
                {isAr
                  ? "أول مرة في Kixol؟ سجّل بياناتك وخذ بار كودك المخصوص في ١٠ ثواني"
                  : "First time at Kixol? Register & get your personal QR in 10 seconds"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[#632713]">
                <User className="h-3.5 w-3.5 text-[#C67D3B]" />
                <span>{isAr ? "الاسم بالكامل *" : "Full Name *"}</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isAr ? "اكتب اسمك هنا" : "Enter your full name"}
                className="w-full rounded-2xl border border-[#EAD8C5] bg-white px-4 py-3 text-sm font-semibold text-[#632713] focus:border-[#632713] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[#632713]">
                <Phone className="h-3.5 w-3.5 text-[#C67D3B]" />
                <span>{isAr ? "رقم التليفون *" : "Phone Number *"}</span>
              </label>
              <input
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                className="w-full rounded-2xl border border-[#EAD8C5] bg-white px-4 py-3 text-sm font-semibold text-[#632713] focus:border-[#632713] focus:outline-none"
              />
            </div>

            {/* Egyptian Day / Month / Year Birthday Selector (اليوم / الشهر / السنة) */}
            <div>
              <label className="mb-1.5 flex items-center justify-between gap-1.5 text-xs font-extrabold text-[#632713]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#C67D3B]" />
                  <span>
                    {isAr
                      ? "تاريخ الميلاد (يوم / شهر / سنة) *"
                      : "Date of Birth (Day / Month / Year) *"}
                  </span>
                </span>
                {birthDate && (
                  <span
                    dir="ltr"
                    className="rounded-full bg-[#FDD6B7]/60 px-2 py-0.5 font-mono text-[11px] font-black text-[#632713]"
                  >
                    {formatEgyptianDate(birthDate)}
                  </span>
                )}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {/* 1. DAY (اليوم) */}
                <div>
                  <span className="mb-1 block text-[10px] font-bold text-[#7D5540]">
                    {isAr ? "اليوم" : "Day"}
                  </span>
                  <select
                    required
                    aria-label={isAr ? "اليوم" : "Day"}
                    value={effectiveDobDay}
                    onChange={(e) => setDobDay(e.target.value)}
                    className="w-full rounded-2xl border border-[#EAD8C5] bg-white px-2.5 py-3 text-sm font-bold text-[#632713] focus:border-[#632713] focus:outline-none"
                  >
                    <option value="">{isAr ? "اليوم" : "DD"}</option>
                    {Array.from({ length: maxDaysInMonth }, (_, i) => {
                      const val = String(i + 1).padStart(2, "0");
                      return (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* 2. MONTH (الشهر — right behind Year!) */}
                <div>
                  <span className="mb-1 block text-[10px] font-bold text-[#7D5540]">
                    {isAr ? "الشهر" : "Month"}
                  </span>
                  <select
                    required
                    aria-label={isAr ? "الشهر" : "Month"}
                    value={dobMonth}
                    onChange={(e) => setDobMonth(e.target.value)}
                    className="w-full rounded-2xl border border-[#EAD8C5] bg-white px-2 py-3 text-sm font-bold text-[#632713] focus:border-[#632713] focus:outline-none"
                  >
                    <option value="">{isAr ? "الشهر" : "MM"}</option>
                    {monthsList.map((m) => (
                      <option key={m.val} value={m.val}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. YEAR (السنة) */}
                <div>
                  <span className="mb-1 block text-[10px] font-bold text-[#7D5540]">
                    {isAr ? "السنة" : "Year"}
                  </span>
                  <select
                    required
                    aria-label={isAr ? "السنة" : "Year"}
                    value={dobYear}
                    onChange={(e) => setDobYear(e.target.value)}
                    className="w-full rounded-2xl border border-[#EAD8C5] bg-white px-2.5 py-3 text-sm font-bold text-[#632713] focus:border-[#632713] focus:outline-none"
                  >
                    <option value="">{isAr ? "السنة" : "YYYY"}</option>
                    {yearsList.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="mt-1.5 text-[11px] font-semibold text-[#C67D3B]">
                {isAr
                  ? "🎂 يوم تاريخ ميلادك هيظهرلك إشعار بخصم 50% من Kixol!"
                  : "🎂 You'll get an automatic 50% OFF notification on your birthday!"}
              </p>
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#632713] py-4 text-sm font-black text-[#FFF6E9] shadow-lg shadow-[#632713]/20 transition hover:bg-[#491B0C] disabled:opacity-60"
            >
              {submitting
                ? isAr
                  ? "جاري إنشاء البار كود الخاص بك..."
                  : "Generating your personal QR..."
                : isAr
                  ? "سجّل الآن وأنشئ بار كودك المخصوص"
                  : "Register & Create My Personal QR"}
            </button>
          </form>
        )}
      </div>

      {/* Quick Storefront Shortcuts Below QR Login/Signup */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href="/menu"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD8C5] bg-[#FFFBF4] px-4 py-2 text-xs font-extrabold text-[#632713] shadow-xs transition hover:border-[#632713]"
        >
          <ShoppingBag className="h-3.5 w-3.5 text-[#C67D3B]" />
          <span>{isAr ? "تصفح المنيو والأسعار" : "Browse Menu & Prices"}</span>
        </Link>
        <Link
          href="/family"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD8C5] bg-[#FFFBF4] px-4 py-2 text-xs font-extrabold text-[#632713] shadow-xs transition hover:border-[#632713]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#C67D3B]" />
          <span>{isAr ? "احجز سايز العيلة" : "Pre-Order Family Size"}</span>
        </Link>
      </div>
    </div>
  );
}
