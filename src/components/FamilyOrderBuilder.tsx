"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { ItemLayersVisual } from "./ItemLayersVisual";
import {
  BRAND,
  FAMILY_BASE_TOPPINGS,
  FAMILY_TRAYS,
  PICKUP_TIME_SLOTS,
  PRODUCTS,
} from "@/lib/menu";
import {
  formatLocalDate,
  getTomorrowDateString,
  isAtLeastTomorrow,
} from "@/lib/dates";
import type { Reservation } from "@/lib/types";

export function FamilyOrderBuilder() {
  const { lang, extraToppings, customer, refreshCustomer } = useApp();
  const isAr = lang === "ar";

  const { tomorrowDate, quickDateChips } = useMemo(() => {
    const now = new Date();
    const d1 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const d2 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
    const d3 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3);
    return {
      tomorrowDate: getTomorrowDateString(now),
      quickDateChips: [
        {
          value: formatLocalDate(d1),
          labelAr: "غداً (أقرب ميعاد)",
          labelEn: "Tomorrow",
        },
        {
          value: formatLocalDate(d2),
          labelAr: "بعد غد",
          labelEn: "In 2 Days",
        },
        {
          value: formatLocalDate(d3),
          labelAr: "بعد ٣ أيام",
          labelEn: "In 3 Days",
        },
      ],
    };
  }, []);

  const [step, setStep] = useState<1 | 2>(1);
  const [selectedTrayId, setSelectedTrayId] = useState(FAMILY_TRAYS[0].id);
  const [selectedBaseId, setSelectedBaseId] = useState(
    FAMILY_BASE_TOPPINGS[1].id
  );
  const [quantity, setQuantity] = useState(1);
  const [pickupDate, setPickupDate] = useState(tomorrowDate);
  const [pickupTime, setPickupTime] = useState("9:00 PM");
  const [step1Error, setStep1Error] = useState("");

  // Step 2: Extras + Customer Info
  const [extraCategory, setExtraCategory] = useState<
    "all" | "sauce" | "bar" | "special"
  >("all");
  const [extraCounts, setExtraCounts] = useState<Record<string, number>>({});
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [applyBirthday, setApplyBirthday] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);

  useEffect(() => {
    if (customer) {
      setCustomerName((prev) => prev || customer.name);
      setCustomerPhone((prev) => prev || customer.phone);
      setApplyBirthday(customer.birthdayDiscountEligible);
    }
  }, [customer]);

  const selectedTray =
    FAMILY_TRAYS.find((t) => t.id === selectedTrayId) ?? FAMILY_TRAYS[0];
  const selectedBase =
    FAMILY_BASE_TOPPINGS.find((b) => b.id === selectedBaseId) ??
    FAMILY_BASE_TOPPINGS[0];

  const trayUnitPrice = selectedTray.price + selectedBase.price;
  const baseOrderTotal = trayUnitPrice * quantity;

  const filteredExtras =
    extraCategory === "all"
      ? extraToppings
      : extraToppings.filter((ex) => ex.category === extraCategory);

  const selectedExtrasList = extraToppings
    .filter((ex) => (extraCounts[ex.id] || 0) > 0)
    .map((ex) => ({
    id: ex.id,
    nameEn: ex.nameEn,
    nameAr: ex.nameAr,
    price: ex.price,
    quantity: extraCounts[ex.id],
  }));

  const extrasTotal = selectedExtrasList.reduce(
    (sum, ex) => sum + ex.price * ex.quantity,
    0
  );
  const subtotal = baseOrderTotal + extrasTotal;
  const birthdayDiscount =
    applyBirthday && customer?.birthdayDiscountEligible
      ? Math.round(subtotal * 0.5)
      : 0;
  const grandTotal = Math.max(0, subtotal - birthdayDiscount);

  const adjustExtra = (id: string, delta: number) => {
    setExtraCounts((prev) => {
      const next = Math.max(0, Math.min(15, (prev[id] || 0) + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const handleProceedToExtras = () => {
    setStep1Error("");
    if (!isAtLeastTomorrow(pickupDate)) {
      setStep1Error(
        isAr
          ? `لازم حجز سايز العيلة يكون قبلها بيوم على الأقل (أقرب تاريخ متاح: ${tomorrowDate})`
          : `Family Size must be reserved at least 1 day in advance (earliest date: ${tomorrowDate})`
      );
      return;
    }
    setStep(2);
    window.scrollTo({ top: 90, behavior: "smooth" });
  };

  const handleConfirmFamilyOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "family",
          customerName,
          customerPhone,
          customerEmail: "",
          memberCode: customer?.memberCode ?? null,
          pickupDate,
          pickupTime,
          notes,
          applyBirthdayDiscount:
            applyBirthday && Boolean(customer?.birthdayDiscountEligible),
          items: [
            {
              productId: selectedTray.id,
              nameEn: `${selectedTray.nameEn} — ${selectedBase.nameEn}`,
              nameAr: `${selectedTray.nameAr} — ${selectedBase.nameAr}`,
              size: selectedTray.servesEn,
              unitPrice: trayUnitPrice,
              quantity,
            },
          ],
          extras: selectedExtrasList,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(isAr ? data.errorAr || data.error : data.error);
        setSubmitting(false);
        return;
      }

      setConfirmed(data.reservation);
      if (applyBirthday) {
        await refreshCustomer();
      }
    } catch {
      setSubmitError(
        isAr ? "حدث خطأ أثناء إرسال الحجز" : "Network error submitting order"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const buildWhatsappLink = (r: Reservation) => {
    const lines = [
      `🍫 *Kixol Family Size Pre-Order (24h Advance)*`,
      `Code: *${r.reservationCode}*`,
      `Customer: ${r.customerName} (${r.customerPhone})`,
      `Pickup: *${r.pickupDate}* at *${r.pickupTime}*`,
      ``,
      `📦 Order:`,
      ...r.items.map(
        (it) =>
          `• ${it.quantity}x ${it.nameEn} — ${it.unitPrice * it.quantity} EGP`
      ),
      ...(r.extras.length > 0
        ? [
            ``,
            `✨ Added Extras:`,
            ...r.extras.map(
              (ex) =>
                `• +${ex.quantity}x ${ex.nameEn} (${ex.price * ex.quantity} EGP)`
            ),
          ]
        : []),
      ...(r.birthdayDiscountApplied
        ? [`🎂 Birthday 50% OFF: -${r.discountAmount} EGP`]
        : []),
      ``,
      `*Grand Total: ${r.totalPrice} EGP*`,
      ...(r.notes ? [`Notes: ${r.notes}`] : []),
    ];
    return `https://wa.me/${BRAND.whatsappInternational}?text=${encodeURIComponent(
      lines.join("\n")
    )}`;
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border-2 border-[#C67D3B] bg-[#FFFBF4] p-5 sm:p-8 shadow-xl text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h2 className="mt-4 text-2xl font-black text-[#632713] sm:text-3xl">
          {isAr
            ? "تم حجز سايز العيلة بنجاح!"
            : "Family Size Pre-Order Confirmed!"}
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-[#7D5540]">
          {isAr
            ? "طلبك جاهز في قائمة تجهيز سايز العيلة — هنجهزهولك طازج قبل ميعاد استلامك."
            : "Your Family Size tray is scheduled for fresh preparation ahead of your pickup."}
        </p>

        <div className="my-5 rounded-2xl bg-[#332300] p-4 text-[#FFF6E9]">
          <p className="text-xs font-semibold text-[#FDD6B7]">
            {isAr ? "رقم حجز سايز العيلة" : "Family Pre-Order Code"}
          </p>
          <p className="mt-1 font-mono text-3xl font-black tracking-widest">
            {confirmed.reservationCode}
          </p>
          <p className="mt-2 text-xs text-[#FFF9EF]/80">
            {isAr ? "موعد الاستلام:" : "Scheduled Pickup:"}{" "}
            <strong className="text-[#FDD6B7]">
              {confirmed.pickupDate} • {confirmed.pickupTime}
            </strong>
          </p>
        </div>

        <div className="rounded-2xl border border-[#EAD8C5] bg-[#FFF6E9] p-4 text-start text-sm space-y-2">
          {confirmed.items.map((item, idx) => (
            <div key={idx} className="flex justify-between gap-2 font-bold">
              <span>
                {item.quantity}× {isAr ? item.nameAr : item.nameEn}
              </span>
              <span>
                {item.unitPrice * item.quantity}{" "}
                {isAr ? BRAND.currencyAr : BRAND.currency}
              </span>
            </div>
          ))}
          {confirmed.extras.length > 0 && (
            <div className="border-t border-[#EAD8C5] pt-2 space-y-1">
              <p className="text-xs font-extrabold text-[#C67D3B]">
                {isAr ? "الإضافات الإكسترا:" : "Added Extras:"}
              </p>
              {confirmed.extras.map((ex) => (
                <div
                  key={ex.id}
                  className="flex justify-between text-xs text-[#7D5540]"
                >
                  <span>
                    +{ex.quantity}× {isAr ? ex.nameAr : ex.nameEn}
                  </span>
                  <span className="font-bold text-[#632713]">
                    {ex.price * ex.quantity} {isAr ? "ج.م" : "EGP"}
                  </span>
                </div>
              ))}
            </div>
          )}
          {confirmed.birthdayDiscountApplied && (
            <div className="flex justify-between text-xs font-extrabold text-emerald-700 border-t border-[#EAD8C5] pt-2">
              <span>{isAr ? "خصم عيد الميلاد 50%" : "Birthday 50% OFF"}</span>
              <span>-{confirmed.discountAmount} EGP</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#EAD8C5] pt-2.5 text-base font-black text-[#632713]">
            <span>{isAr ? "الإجمالي النهائي" : "Grand Total"}</span>
            <span>
              {confirmed.totalPrice} {isAr ? BRAND.currencyAr : BRAND.currency}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <a
            href={buildWhatsappLink(confirmed)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3.5 text-sm font-extrabold text-white shadow hover:brightness-95"
          >
            <MessageCircle className="h-4 w-4" />
            <span>
              {isAr
                ? "إرسال التأكيد على واتساب Kixol"
                : "Send on Kixol WhatsApp"}
            </span>
          </a>
          <button
            type="button"
            onClick={() => {
              setConfirmed(null);
              setStep(1);
              setExtraCounts({});
              setNotes("");
            }}
            className="rounded-full border border-[#EAD8C5] bg-white px-6 py-3.5 text-sm font-extrabold text-[#632713] hover:border-[#632713]"
          >
            {isAr ? "حجز صينية جديدة" : "Book Another Tray"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 2-Step Progress Indicator */}
      <div className="mx-auto grid max-w-2xl grid-cols-2 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => setStep(1)}
          className={`flex items-center gap-2.5 sm:gap-3 rounded-2xl border p-3 sm:p-3.5 text-start transition ${
            step === 1
              ? "border-[#632713] bg-[#632713] text-[#FFF6E9] shadow-md"
              : "border-[#EAD8C5] bg-[#FFFBF4] text-[#632713]"
          }`}
        >
          <span
            className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full text-xs sm:text-sm font-black ${
              step === 1
                ? "bg-[#FDD6B7] text-[#332300]"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {step > 1 ? <Check className="h-4 w-4" /> : "1"}
          </span>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold opacity-80">
              {isAr ? "الخطوة ١" : "Step 1"}
            </p>
            <p className="text-[11px] sm:text-sm font-extrabold truncate">
              {isAr ? "الطلب والميعاد" : "Order & Date"}
            </p>
          </div>
        </button>

        <div
          className={`flex items-center gap-2.5 sm:gap-3 rounded-2xl border p-3 sm:p-3.5 text-start transition ${
            step === 2
              ? "border-[#632713] bg-[#632713] text-[#FFF6E9] shadow-md"
              : "border-[#EAD8C5] bg-[#FFFBF4] text-[#7D5540]"
          }`}
        >
          <span
            className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full text-xs sm:text-sm font-black ${
              step === 2
                ? "bg-[#FDD6B7] text-[#332300]"
                : "bg-[#FFF6E9] text-[#7D5540]"
            }`}
          >
            2
          </span>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold opacity-80">
              {isAr ? "الخطوة ٢" : "Step 2"}
            </p>
            <p className="text-[11px] sm:text-sm font-extrabold truncate">
              {isAr ? "زوّد إكسترا وتأكيد" : "Add Extras"}
            </p>
          </div>
        </div>
      </div>

      {/* STEP 1: Select Family Size Order + Mandatory Tomorrow+ Date */}
      {step === 1 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Preview Visual (Live Animated Layers Showcase — no placeholder static photo!) */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] shadow-sm">
              <div className="relative aspect-[16/11] sm:aspect-4/3 w-full">
                <ItemLayersVisual
                  product={PRODUCTS[2]}
                  isAr={isAr}
                  expanded
                  compact
                  showLabels
                />
                <span className="absolute top-3 start-3 z-[85] rounded-full bg-[#332300] px-3 py-1 text-[10px] font-black text-[#FDD6B7] shadow">
                  {isAr ? "سايز العيلة • ٦–١٢ فرد" : "FAMILY SIZE • 6–12 SERVINGS"}
                </span>
              </div>
              <div className="p-4 sm:p-5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#332300] px-3 py-1 text-[11px] font-extrabold text-[#FDD6B7]">
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>
                    {isAr
                      ? "الحجز قبلها بيوم على الأقل"
                      : "Minimum 1 Day Advance Pre-Order"}
                  </span>
                </div>
                <h3 className="mt-2.5 text-lg sm:text-xl font-black text-[#632713]">
                  {isAr
                    ? "صينية العيلة من Kixol — لمة أحلى"
                    : "Kixol Family Size Sharing Tray"}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#7D5540]">
                  {isAr
                    ? "حدد حجم الصينية والنكهة وتاريخ الاستلام دلوقتي، وفي الخطوة الجاية زوّد كل الصوصات والبارات الإكسترا اللي تحبها!"
                    : "Lock in your tray size, flavor & pickup date first — then stack on extra sauces, bars & celebration packs in Step 2."}
                </p>
              </div>
            </div>
          </div>

          {/* Right Configuration Card */}
          <div className="lg:col-span-7 space-y-5 rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-4 sm:p-7">
            {/* 1. Choose Family Tray Size (2 columns side-by-side even on mobile!) */}
            <div>
              <h3 className="flex items-center gap-2 text-sm sm:text-base font-black text-[#632713]">
                <Users className="h-4 w-4 sm:h-5 sm:w-5 text-[#C67D3B]" />
                <span>
                  {isAr ? "١. اختر حجم صينية العيلة" : "1. Choose Family Tray Size"}
                </span>
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:gap-3">
                {FAMILY_TRAYS.map((tray) => {
                  const active = tray.id === selectedTrayId;
                  return (
                    <button
                      key={tray.id}
                      type="button"
                      onClick={() => setSelectedTrayId(tray.id)}
                      className={`flex flex-col justify-between rounded-2xl border-2 p-3 sm:p-4 text-start transition ${
                        active
                          ? "border-[#632713] bg-[#FFF6E9] shadow-sm"
                          : "border-[#EAD8C5] bg-white hover:border-[#C67D3B]"
                      }`}
                    >
                      <div>
                        <span className="inline-block rounded-full bg-[#632713] px-2.5 py-0.5 text-[11px] font-extrabold text-[#FFF6E9]">
                          {tray.price} {isAr ? "ج.م" : "EGP"}
                        </span>
                        <p className="mt-1.5 text-xs sm:text-sm font-black text-[#632713]">
                          {isAr ? tray.nameAr : tray.nameEn}
                        </p>
                        <p className="mt-0.5 text-[11px] font-bold text-[#C67D3B]">
                          {isAr ? tray.servesAr : tray.servesEn}
                        </p>
                      </div>
                      <p className="mt-1.5 hidden sm:block text-[11px] leading-relaxed text-[#7D5540]">
                        {isAr ? tray.descriptionAr : tray.descriptionEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Choose Main Topping Style (2 columns on mobile!) */}
            <div>
              <h3 className="text-sm sm:text-base font-black text-[#632713]">
                {isAr
                  ? "٢. اختار التوبينج الأساسي للصينية"
                  : "2. Choose Primary Tray Topping"}
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {FAMILY_BASE_TOPPINGS.map((base) => {
                  const active = base.id === selectedBaseId;
                  return (
                    <button
                      key={base.id}
                      type="button"
                      onClick={() => setSelectedBaseId(base.id)}
                      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 rounded-xl border px-3 py-2.5 text-start text-[11px] sm:text-xs font-bold transition ${
                        active
                          ? "border-[#632713] bg-[#632713] text-[#FFF6E9]"
                          : "border-[#EAD8C5] bg-white text-[#632713] hover:border-[#632713]"
                      }`}
                    >
                      <span className="leading-snug">
                        {isAr ? base.nameAr : base.nameEn}
                      </span>
                      <span
                        className={`shrink-0 font-black ${
                          active ? "text-[#FDD6B7]" : "text-[#C67D3B]"
                        }`}
                      >
                        {base.price === 0
                          ? isAr
                            ? "مشمول"
                            : "Included"
                          : `+${base.price}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Mandatory Date (Quick Date Chips + Calendar Min Tomorrow) */}
            <div className="rounded-2xl border border-[#C67D3B]/40 bg-[#FFF6E9] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-[#632713]">
                  <CalendarClock className="h-4 w-4 text-[#C67D3B]" />
                  <span>
                    {isAr
                      ? "٣. موعد الاستلام (قبلها بيوم على الأقل)"
                      : "3. Pickup Date (At Least 1 Day Ahead)"}
                  </span>
                </h3>
                <span className="rounded-full bg-[#FDD6B7] px-2.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold text-[#632713]">
                  {isAr ? `أقرب ميعاد: ${tomorrowDate}` : `Earliest: ${tomorrowDate}`}
                </span>
              </div>

              {/* Quick 1-Tap Future Date Pills */}
              <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
                {quickDateChips.map((chip) => {
                  const active = pickupDate === chip.value;
                  return (
                    <button
                      key={chip.value}
                      type="button"
                      onClick={() => {
                        setPickupDate(chip.value);
                        setStep1Error("");
                      }}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                        active
                          ? "bg-[#632713] text-[#FFF6E9]"
                          : "border border-[#EAD8C5] bg-white text-[#632713]"
                      }`}
                    >
                      {isAr ? chip.labelAr : chip.labelEn}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#7D5540]">
                    {isAr ? "أو اختر تاريخ محدد *" : "Custom Date *"}
                  </label>
                  <input
                    type="date"
                    min={tomorrowDate}
                    value={pickupDate}
                    onChange={(e) => {
                      setPickupDate(e.target.value);
                      setStep1Error("");
                    }}
                    className="w-full rounded-xl border border-[#EAD8C5] bg-white px-2.5 py-2 text-xs sm:text-sm font-bold text-[#632713]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#7D5540]">
                    {isAr ? "عدد الصواني" : "Trays Qty"}
                  </label>
                  <div className="flex h-[38px] sm:h-[42px] items-center justify-between rounded-xl border border-[#EAD8C5] bg-white px-3">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="p-1 text-[#632713]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="font-black text-[#632713]">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      className="p-1 text-[#632713]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Time Pills */}
              <div>
                <label className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#7D5540]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{isAr ? "وقت الاستلام:" : "Pickup Time:"}</span>
                </label>
                <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {PICKUP_TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setPickupTime(slot)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold transition ${
                        pickupTime === slot
                          ? "bg-[#332300] text-[#FDD6B7]"
                          : "border border-[#EAD8C5] bg-white text-[#632713]"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {step1Error && (
                <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-700">
                  {step1Error}
                </p>
              )}
            </div>

            {/* Step 1 Summary & CTA */}
            <div className="flex flex-col gap-3 border-t border-[#EAD8C5] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#7D5540]">
                  {isAr ? "سعر الطلب الأساسي" : "Base Family Order"}
                </p>
                <p className="text-2xl font-black text-[#632713]">
                  {baseOrderTotal} {isAr ? BRAND.currencyAr : BRAND.currency}
                </p>
              </div>
              <button
                type="button"
                onClick={handleProceedToExtras}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#632713] px-7 py-3.5 text-sm font-extrabold text-[#FFF6E9] shadow-md transition hover:bg-[#491B0C]"
              >
                <span>
                  {isAr
                    ? "تأكيد الطلب وإضافة حاجات إكسترا"
                    : "Lock Order & Add Extras"}
                </span>
                {isAr ? (
                  <ArrowLeft className="h-4 w-4" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Add Extras AFTER Locking In the Family Order (2 COLUMNS ON MOBILE!) */}
      {step === 2 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Extras Selector */}
          <div className="lg:col-span-7 space-y-4">
            {/* Confirmed Base Order Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#632713]/25 bg-[#332300] p-4 sm:p-5 text-[#FFF6E9]">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FDD6B7]/20 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FDD6B7]">
                  <Check className="h-3 w-3" />
                  {isAr ? "تم تحديد الطلب الأساسي" : "Base Family Order Locked"}
                </span>
                <h3 className="mt-1.5 text-sm sm:text-base font-black">
                  {quantity}×{" "}
                  {isAr
                    ? `${selectedTray.nameAr} — ${selectedBase.nameAr}`
                    : `${selectedTray.nameEn} — ${selectedBase.nameEn}`}
                </h3>
                <p className="mt-0.5 text-xs text-[#FDD6B7]">
                  {isAr ? "الاستلام يوم:" : "Pickup:"} {pickupDate} • {pickupTime}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-full border border-[#FDD6B7]/50 px-3.5 py-1.5 text-xs font-bold text-[#FDD6B7] hover:bg-[#FDD6B7] hover:text-[#332300]"
              >
                {isAr ? "تعديل الطلب" : "Edit Order"}
              </button>
            </div>

            {/* Extras Grid (2 Columns Side-by-Side on Mobile!) */}
            <div className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-4 sm:p-6">
              <div className="mb-3">
                <h3 className="flex items-center gap-2 text-base sm:text-lg font-black text-[#632713]">
                  <Sparkles className="h-5 w-5 text-[#C67D3B]" />
                  <span>
                    {isAr
                      ? "زوّد حاجات إكسترا على طلبك"
                      : "Add Extra Sauces, Bars & Add-ons"}
                  </span>
                </h3>
                <p className="text-xs text-[#7D5540]">
                  {isAr
                    ? "اختار الإضافات اللي تحبها وسيتم حسابها تلقائياً مع طلبك"
                    : "Tap + to add side sauce cups, extra bars, or celebration candles"}
                </p>
              </div>

              {/* Filter Pills */}
              <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {[
                  { id: "all" as const, ar: "الكل", en: "All" },
                  { id: "sauce" as const, ar: "صوصات", en: "Sauces" },
                  { id: "bar" as const, ar: "شوكولاتة بار", en: "Bars" },
                  { id: "special" as const, ar: "إضافات مميزة", en: "Special" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setExtraCategory(f.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-extrabold transition ${
                      extraCategory === f.id
                        ? "bg-[#632713] text-[#FFF6E9]"
                        : "border border-[#EAD8C5] bg-white text-[#632713]"
                    }`}
                  >
                    {isAr ? f.ar : f.en}
                  </button>
                ))}
              </div>

              {/* 2 COLUMNS SIDE-BY-SIDE EVEN ON MOBILE */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {filteredExtras.map((extra) => {
                  const qty = extraCounts[extra.id] || 0;
                  const extraOut = Boolean(extra.isOutOfStock);
                  return (
                    <div
                      key={extra.id}
                      className={`flex flex-col justify-between rounded-2xl border p-3 sm:p-3.5 transition ${
                        extraOut
                          ? "border-dashed border-[#D9BEA4] bg-[#FFF6E9]/60 opacity-65"
                          : qty > 0
                            ? "border-[#632713] bg-[#FFF6E9] shadow-xs"
                            : "border-[#EAD8C5] bg-white"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-block rounded-full bg-[#FDD6B7]/70 px-2 py-0.5 text-[10px] sm:text-xs font-black text-[#632713]">
                            +{extra.price} {isAr ? "ج.م" : "EGP"}
                          </span>
                          {extraOut && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black text-amber-900">
                              {isAr ? "نفذت الكمية" : "Out of Stock"}
                            </span>
                          )}
                        </div>
                        <h4 className="mt-1.5 text-xs sm:text-sm font-extrabold leading-snug text-[#632713]">
                          {isAr ? extra.nameAr : extra.nameEn}
                        </h4>
                        <p className="mt-0.5 hidden sm:block text-[11px] text-[#7D5540]">
                          {isAr ? extra.descriptionAr : extra.descriptionEn}
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-end">
                        {extraOut ? (
                          <span className="inline-flex w-full items-center justify-center rounded-full border border-dashed border-[#D9BEA4] py-1.5 text-[11px] font-bold text-[#7D5540]">
                            {isAr ? "غير متوفر حالياً" : "Unavailable"}
                          </span>
                        ) : qty > 0 ? (
                          <div className="inline-flex w-full sm:w-auto items-center justify-between sm:justify-center gap-2 rounded-full bg-[#632713] px-2.5 py-1 text-[#FFF6E9]">
                            <button
                              type="button"
                              onClick={() => adjustExtra(extra.id, -1)}
                              className="p-0.5 hover:text-[#FDD6B7]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-4 text-center text-xs font-black">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustExtra(extra.id, 1)}
                              className="p-0.5 hover:text-[#FDD6B7]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => adjustExtra(extra.id, 1)}
                            className="inline-flex w-full sm:w-auto items-center justify-center gap-1 rounded-full border border-[#632713]/25 px-3 py-1.5 text-[11px] sm:text-xs font-extrabold text-[#632713] hover:bg-[#632713] hover:text-[#FFF6E9]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>{isAr ? "إضافة" : "Add"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Customer Details & Final Confirmation */}
          <form
            onSubmit={handleConfirmFamilyOrder}
            className="lg:col-span-5 h-fit space-y-4 rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 sm:p-6 shadow-sm"
          >
            <h3 className="text-lg font-black text-[#632713]">
              {isAr ? "ملخص الحجز وبياناتك" : "Order Summary & Contact"}
            </h3>

            {/* Live Price Breakdown */}
            <div className="rounded-2xl bg-[#FFF6E9] border border-[#EAD8C5] p-4 space-y-2 text-sm">
              <div className="flex justify-between gap-2 font-bold">
                <span className="text-[#7D5540]">
                  {quantity}× {isAr ? selectedTray.nameAr : selectedTray.nameEn}
                </span>
                <span>
                  {baseOrderTotal} {isAr ? "ج.م" : "EGP"}
                </span>
              </div>

              {selectedExtrasList.length > 0 && (
                <div className="border-t border-[#EAD8C5] pt-2 space-y-1">
                  {selectedExtrasList.map((ex) => (
                    <div
                      key={ex.id}
                      className="flex justify-between text-xs text-[#7D5540]"
                    >
                      <span>
                        +{ex.quantity}× {isAr ? ex.nameAr : ex.nameEn}
                      </span>
                      <span className="font-bold text-[#632713]">
                        +{ex.price * ex.quantity} {isAr ? "ج.م" : "EGP"}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {birthdayDiscount > 0 && (
                <div className="flex justify-between border-t border-[#EAD8C5] pt-2 text-xs font-extrabold text-emerald-700">
                  <span>
                    {isAr ? "خصم عيد الميلاد 50%" : "Birthday 50% OFF"}
                  </span>
                  <span>-{birthdayDiscount} EGP</span>
                </div>
              )}

              <div className="flex justify-between border-t border-[#EAD8C5] pt-2.5 text-lg font-black text-[#632713]">
                <span>{isAr ? "الإجمالي النهائي" : "Grand Total"}</span>
                <span>
                  {grandTotal} {isAr ? BRAND.currencyAr : BRAND.currency}
                </span>
              </div>
            </div>

            {customer?.birthdayDiscountEligible && (
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 border-[#C67D3B] bg-[#FDD6B7]/45 p-3">
                <div className="flex items-center gap-2">
                  <Gift className="h-5 w-5 text-[#632713] shrink-0" />
                  <div>
                    <p className="text-xs font-black text-[#632713]">
                      {isAr
                        ? "استخدم خصم عيد ميلادك 50%!"
                        : "Apply Your 50% Birthday Gift!"}
                    </p>
                    <p className="text-[11px] text-[#7D5540]">
                      {isAr
                        ? `خصم ${Math.round(subtotal * 0.5)} ج.م`
                        : `Save ${Math.round(subtotal * 0.5)} EGP`}
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={applyBirthday}
                  onChange={(e) => setApplyBirthday(e.target.checked)}
                  className="h-5 w-5 accent-[#632713]"
                />
              </label>
            )}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#7D5540]">
                  {isAr ? "الاسم بالكامل *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={isAr ? "مثال: أحمد محمد" : "e.g., Ahmed Mohamed"}
                  className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3.5 py-2.5 text-sm text-[#632713]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#7D5540]">
                  {isAr ? "رقم التليفون / واتساب *" : "Phone / WhatsApp *"}
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3.5 py-2.5 text-sm text-[#632713]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#7D5540]">
                  {isAr
                    ? "ملاحظات خاصة (كتابة على البوكس أو طلب خاص)"
                    : "Special Notes (gift message, spoons, etc.)"}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isAr
                      ? "مثال: اكتبوا Happy Birthday على الكارت"
                      : "e.g., Please write Happy Birthday on the card"
                  }
                  className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3.5 py-2 text-sm text-[#632713]"
                />
              </div>
            </div>

            {submitError && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-700">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#632713] py-3.5 text-sm font-extrabold text-[#FFF6E9] shadow-md transition hover:bg-[#491B0C] disabled:opacity-60"
            >
              {submitting
                ? isAr
                  ? "جاري تأكيد حجز سايز العيلة..."
                  : "Confirming Family Pre-Order..."
                : isAr
                  ? `تأكيد حجز سايز العيلة (${grandTotal} ج.م)`
                  : `Confirm Family Pre-Order (${grandTotal} EGP)`}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
