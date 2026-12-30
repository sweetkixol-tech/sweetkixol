"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { BRAND, PICKUP_TIME_SLOTS, hasRealProductPhoto } from "@/lib/menu";
import { getTodayDateString } from "@/lib/dates";
import type { CustomerView, Reservation } from "@/lib/types";

export function CartDrawer() {
  const {
    lang,
    extraToppings,
    customer,
    loginCustomer,
    refreshCustomer,
    cart,
    cartSubtotal,
    isCartOpen,
    setCartOpen,
    updateCartQuantity,
    removeCartItem,
    clearCart,
    setQuickQrOpen,
  } = useApp();

  const isAr = lang === "ar";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pickupDate, setPickupDate] = useState(getTodayDateString());
  const [pickupTime, setPickupTime] = useState("9:00 PM");
  const [notes, setNotes] = useState("");
  const [selectedExtras, setSelectedExtras] = useState<Record<string, number>>(
    {}
  );
  const [applyBirthday, setApplyBirthday] = useState(false);

  // Seamless one-tap loyalty registration during checkout for guests
  const [joinClubWhileOrdering, setJoinClubWhileOrdering] = useState(false);
  const [birthDate, setBirthDate] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);
  const [newlyCreatedMember, setNewlyCreatedMember] =
    useState<CustomerView | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (customer) {
      setName((prev) => prev || customer.name);
      setPhone((prev) => prev || customer.phone);
      setApplyBirthday(customer.birthdayDiscountEligible);
      setJoinClubWhileOrdering(false);
    }
  }, [customer]);

  if (!isCartOpen) return null;

  const extrasList = extraToppings.filter(
    (e) => (selectedExtras[e.id] || 0) > 0
  ).map((e) => ({
    id: e.id,
    nameEn: e.nameEn,
    nameAr: e.nameAr,
    price: e.price,
    quantity: selectedExtras[e.id],
  }));

  const extrasTotal = extrasList.reduce(
    (sum, ex) => sum + ex.price * ex.quantity,
    0
  );
  const subtotal = cartSubtotal + extrasTotal;
  const discountAmount =
    applyBirthday && customer?.birthdayDiscountEligible
      ? Math.round(subtotal * 0.5)
      : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount);

  const adjustExtra = (id: string, delta: number) => {
    setSelectedExtras((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      let activeMemberCode = customer?.memberCode ?? null;
      let createdMember: CustomerView | null = null;

      // Optional one-tap Loyalty Club signup right inside reservation checkout (no email needed!)
      if (!customer && joinClubWhileOrdering) {
        const regRes = await fetch("/api/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            phone,
            birthDate,
          }),
        });
        const regData = await regRes.json();
        if (!regRes.ok) {
          setError(isAr ? regData.errorAr || regData.error : regData.error);
          setSubmitting(false);
          return;
        }
        createdMember = regData.customer as CustomerView;
        activeMemberCode = createdMember.memberCode;
        loginCustomer(createdMember);
        setNewlyCreatedMember(createdMember);
      }

      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "standard",
          customerName: name,
          customerPhone: phone,
          customerEmail: "",
          memberCode: activeMemberCode,
          pickupDate,
          pickupTime,
          notes,
          applyBirthdayDiscount:
            applyBirthday && Boolean(customer?.birthdayDiscountEligible),
          items: cart.map((item) => ({
            productId: item.product.id,
            nameEn: item.product.nameEn,
            nameAr: item.product.nameAr,
            size: item.size === "small" ? "Small" : "Medium",
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            extras: item.extras,
          })),
          extras: extrasList,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(isAr ? data.errorAr || data.error : data.error);
        setSubmitting(false);
        return;
      }

      setConfirmed(data.reservation);
      clearCart();
      setSelectedExtras({});
      if (applyBirthday) {
        await refreshCustomer();
      }
    } catch {
      setError(isAr ? "حدث خطأ في الاتصال بالخادم" : "Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const buildWhatsappText = (r: Reservation) => {
    const lines = [
      `🍫 *Kixol Order Reservation*`,
      `Code: *${r.reservationCode}*`,
      `Name: ${r.customerName}`,
      `Phone: ${r.customerPhone}`,
      `Pickup: ${r.pickupDate} at ${r.pickupTime}`,
      ``,
      ...r.items.map(
        (i) =>
          `• ${i.quantity}x ${i.nameEn} (${i.size}) — ${i.unitPrice * i.quantity} EGP`
      ),
      ...(r.extras.length > 0
        ? [
            `Extras:`,
            ...r.extras.map(
              (ex) =>
                `  + ${ex.quantity}x ${ex.nameEn} (${ex.price * ex.quantity} EGP)`
            ),
          ]
        : []),
      ...(r.birthdayDiscountApplied
        ? [`🎂 Birthday 50% OFF: -${r.discountAmount} EGP`]
        : []),
      `*Total: ${r.totalPrice} EGP*`,
    ];
    return `https://wa.me/${BRAND.whatsappInternational}?text=${encodeURIComponent(
      lines.join("\n")
    )}`;
  };

  const timeChips = [
    { value: "ASAP (30 min)", labelAr: "الآن (٣٠ د)", labelEn: "ASAP (30m)" },
    ...PICKUP_TIME_SLOTS.slice(0, 8).map((slot) => ({
      value: slot,
      labelAr: slot,
      labelEn: slot,
    })),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#332300]/55 backdrop-blur-xs"
      onClick={() => {
        setCartOpen(false);
        setConfirmed(null);
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-full w-full max-w-md flex-col bg-[#FFF6E9] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAD8C5] bg-[#FFFBF4] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#632713] text-[#FFF6E9]">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#632713]">
                {isAr ? "سلة الحجز السريع" : "Quick Reservation"}
              </h2>
              <p className="text-xs text-[#7D5540]">
                {isAr ? "الاستلام السريع من فرع مجاز مول" : "Express pickup at Majaz Mall"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCartOpen(false);
              setConfirmed(null);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAD8C5] text-[#632713] hover:bg-[#632713] hover:text-[#FFF6E9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4">
          {confirmed ? (
            <div className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 text-center space-y-4">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
              <div>
                <h3 className="text-xl font-black text-[#632713]">
                  {isAr ? "تم تأكيد حجزك بنجاح!" : "Reservation Confirmed!"}
                </h3>
                <p className="mt-1 text-xs text-[#7D5540]">
                  {isAr
                    ? "ورّي كود الحجز + بار كود الولاء عند الاستلام في مجاز مول."
                    : "Show your reservation code + Loyalty QR at Majaz Mall."}
                </p>
              </div>

              {/* 3-Step Visual Journey Tracker */}
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#FFF6E9] p-3 border border-[#EAD8C5] text-[10px] font-extrabold">
                <div className="flex flex-col items-center gap-1 text-emerald-700">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span>{isAr ? "تم الاستلام" : "Received"}</span>
                </div>
                <div className="flex flex-col items-center gap-1 text-[#C67D3B]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FDD6B7] text-[#632713]">
                    2
                  </span>
                  <span>{isAr ? "جاري التجهيز" : "Preparing"}</span>
                </div>
                <div className="flex flex-col items-center gap-1 text-[#7D5540]/70">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white border border-[#EAD8C5] text-[#7D5540]">
                    3
                  </span>
                  <span>{isAr ? "استلام مجاز مول" : "Pickup"}</span>
                </div>
              </div>

              {/* Reservation Code Box with Copy */}
              <div className="rounded-2xl bg-[#332300] px-4 py-3.5 text-[#FFF6E9]">
                <p className="text-[11px] text-[#FDD6B7]">
                  {isAr ? "كود الحجز" : "Reservation Code"}
                </p>
                <div className="mt-1 flex items-center justify-center gap-2">
                  <p className="font-mono text-2xl font-black tracking-wider">
                    {confirmed.reservationCode}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(confirmed.reservationCode)}
                    className="rounded-full bg-[#FFF6E9]/15 p-1.5 text-[#FDD6B7] hover:bg-[#FDD6B7] hover:text-[#332300]"
                    title="Copy"
                  >
                    {copiedCode ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Newly Created Loyalty Member Bonus Callout */}
              {newlyCreatedMember && (
                <div className="rounded-2xl border border-[#C67D3B] bg-[#FDD6B7]/40 p-3.5 text-center">
                  <p className="text-xs font-black text-[#632713]">
                    {isAr
                      ? `🎉 مبروك! تم إنشاء بار كود الولاء الخاص بك (${newlyCreatedMember.memberCode})`
                      : `🎉 Your Loyalty QR Pass (${newlyCreatedMember.memberCode}) is Ready!`}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmed(null);
                      setCartOpen(false);
                      setQuickQrOpen(true);
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#632713] px-4 py-1.5 text-xs font-extrabold text-[#FFF6E9]"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>{isAr ? "افتح بار كودك الآن" : "Open My QR Now"}</span>
                  </button>
                </div>
              )}

              <div className="space-y-1.5 text-start text-sm border-t border-[#EAD8C5] pt-3">
                <div className="flex justify-between">
                  <span className="text-[#7D5540]">
                    {isAr ? "الموعد" : "Pickup"}
                  </span>
                  <span className="font-bold">
                    {confirmed.pickupDate} • {confirmed.pickupTime}
                  </span>
                </div>
                {confirmed.birthdayDiscountApplied && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>
                      {isAr ? "خصم عيد الميلاد 50%" : "Birthday 50% OFF"}
                    </span>
                    <span>-{confirmed.discountAmount} EGP</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-black pt-1">
                  <span>{isAr ? "الإجمالي" : "Total"}</span>
                  <span>
                    {confirmed.totalPrice}{" "}
                    {isAr ? BRAND.currencyAr : BRAND.currency}
                  </span>
                </div>
              </div>

              <a
                href={buildWhatsappText(confirmed)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-sm font-extrabold text-white transition hover:brightness-95"
              >
                <MessageCircle className="h-4 w-4" />
                <span>
                  {isAr
                    ? "تأكيد سريع عبر واتساب Kixol"
                    : "Send via Kixol WhatsApp"}
                </span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setConfirmed(null);
                  setCartOpen(false);
                }}
                className="w-full rounded-full border border-[#EAD8C5] py-2.5 text-sm font-bold text-[#632713]"
              >
                {isAr ? "إغلاق" : "Done"}
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FDD6B7]/50 text-[#632713]">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-[#632713]">
                {isAr ? "سلة الحجز فارغة" : "Your reservation bag is empty"}
              </h3>
              <p className="mt-1 max-w-xs text-sm text-[#7D5540]">
                {isAr
                  ? "اختار التوبينج المفضل ليك من المنيو واضغط احجز، أو احجز صينية سايز العيلة!"
                  : "Pick your favorite Layer Cake topping from the menu, or pre-order a Family Size tray!"}
              </p>
              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="rounded-full bg-[#632713] px-5 py-2.5 text-xs font-extrabold text-[#FFF6E9]"
                >
                  {isAr ? "تصفح المنيو" : "Browse Menu"}
                </button>
                <Link
                  href="/family"
                  onClick={() => setCartOpen(false)}
                  className="rounded-full border border-[#632713]/25 bg-white px-4 py-2.5 text-xs font-extrabold text-[#632713]"
                >
                  {isAr ? "سايز العيلة" : "Family Size"}
                </Link>
              </div>
            </div>
          ) : (
            <form
              id="cart-checkout-form"
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {/* Loyalty Stamp Motivation Banner for Logged-In Members */}
              {customer && (
                <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#332300] px-3.5 py-2.5 text-[11px] font-bold text-[#FDD6B7]">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {customer.freeRewardsAvailable > 0
                        ? isAr
                          ? `🎉 لديك ${customer.freeRewardsAvailable} كيك مجاني جاهز للاستلام في الفرع!`
                          : `🎉 You have ${customer.freeRewardsAvailable} FREE cake ready at pickup!`
                        : isAr
                          ? `أختامك الحالية ${customer.stamps}/${customer.stampsForFree} — ورّي بار كودك عند الاستلام!`
                          : `Your stamps: ${customer.stamps}/${customer.stampsForFree} — flash QR at pickup!`}
                    </span>
                  </span>
                  <span dir="ltr" className="shrink-0 font-mono text-[10px] opacity-90">
                    {customer.memberCode}
                  </span>
                </div>
              )}

              {/* Cart Items */}
              <div className="space-y-2.5">
                {cart.map((item) => {
                  const perItemExtras = item.extras.reduce(
                    (s, ex) => s + ex.price * ex.quantity,
                    0
                  );
                  const lineTotal = (item.unitPrice + perItemExtras) * item.quantity;
                  const itemHasPhoto = hasRealProductPhoto(item.product);
                  return (
                    <div
                      key={item.key}
                      className="flex gap-3 rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] p-3"
                    >
                      {itemHasPhoto ? (
                        <img
                          src={item.product.image}
                          alt={item.product.nameEn}
                          className="h-16 w-16 rounded-xl object-cover shrink-0 border border-[#EAD8C5]"
                        />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#EAD8C5] bg-gradient-to-b from-[#FFF9F0] to-[#EED5BA] p-1.5">
                          <img
                            src={
                              item.product.toppingLayerImage ||
                              "/images/layers/layer-coffee-joy-cracked.png"
                            }
                            alt={item.product.nameEn}
                            className="max-h-full w-full object-contain"
                          />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-extrabold text-[#632713] leading-snug">
                            {isAr ? item.product.nameAr : item.product.nameEn}
                          </h4>
                          <button
                            type="button"
                            onClick={() => removeCartItem(item.key)}
                            className="text-[#7D5540] hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#7D5540]">
                          {item.size === "small"
                            ? isAr
                              ? "صغير Small"
                              : "Small"
                            : isAr
                              ? "وسط Medium"
                              : "Medium"}{" "}
                          • {item.unitPrice}{" "}
                          {isAr ? BRAND.currencyAr : BRAND.currency}
                        </p>
                        {item.extras.length > 0 && (
                          <p className="mt-0.5 text-[11px] font-bold text-[#C67D3B]">
                            +{" "}
                            {item.extras
                              .map((ex) => (isAr ? ex.nameAr : ex.nameEn))
                              .join("، ")}
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center gap-2 rounded-full border border-[#EAD8C5] bg-white px-2 py-0.5">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.key, -1)}
                              className="p-0.5 text-[#632713]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-4 text-center text-xs font-extrabold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.key, 1)}
                              className="p-0.5 text-[#632713]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-black text-[#632713]">
                            {lineTotal} {isAr ? BRAND.currencyAr : BRAND.currency}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Extra Add-ons (2-column compact pills!) */}
              <div className="rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] p-3.5">
                <p className="text-xs font-extrabold text-[#632713] mb-2">
                  {isAr ? "زوّد صوص أو بار إكسترا جانبي؟" : "Add Side Sauces or Bars?"}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {extraToppings.slice(0, 6).map((extra) => {
                    const qty = selectedExtras[extra.id] || 0;
                    const extraOut = Boolean(extra.isOutOfStock);
                    return (
                      <div
                        key={extra.id}
                        className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[11px] border ${
                          extraOut
                            ? "border-dashed border-[#D9BEA4] bg-[#FFF6E9]/60 opacity-60"
                            : qty > 0
                              ? "border-[#632713] bg-[#FDD6B7]/40"
                              : "border-[#EAD8C5] bg-[#FFF6E9]"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#632713] truncate">
                            {isAr
                              ? extra.nameAr.replace("إكسترا ", "")
                              : extra.nameEn.replace("Extra ", "")}
                          </p>
                          <p className="text-[10px] text-[#7D5540]">
                            {extraOut
                              ? isAr
                                ? "نفذ"
                                : "Out"
                              : `+${extra.price}`}
                          </p>
                        </div>
                        {!extraOut && (
                          <div className="flex items-center gap-1 shrink-0">
                            {qty > 0 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => adjustExtra(extra.id, -1)}
                                  className="flex h-5 w-5 items-center justify-center rounded-full bg-white border border-[#EAD8C5]"
                                >
                                  <Minus className="h-2.5 w-2.5" />
                                </button>
                                <span className="font-black text-[11px]">
                                  {qty}
                                </span>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => adjustExtra(extra.id, 1)}
                              className="flex h-5 w-5 items-center justify-center rounded-full bg-[#632713] text-[#FFF6E9]"
                            >
                              <Plus className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Birthday 50% Discount Toggle */}
              {customer?.birthdayDiscountEligible && (
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 border-[#C67D3B] bg-[#FDD6B7]/40 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Gift className="h-5 w-5 text-[#632713] shrink-0" />
                    <div>
                      <p className="text-xs font-black text-[#632713]">
                        {isAr
                          ? "تطبيق خصم عيد الميلاد 50% الآن!"
                          : "Apply Your 50% Birthday Gift!"}
                      </p>
                      <p className="text-[11px] text-[#7D5540]">
                        {isAr
                          ? `هتوفر ${Math.round(subtotal * 0.5)} ج.م على الطلب ده`
                          : `Save ${Math.round(subtotal * 0.5)} EGP on this order`}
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

              {/* Pickup Details with Quick Time Chips */}
              <div className="space-y-3 rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] p-4">
                <p className="text-xs font-extrabold text-[#632713]">
                  {isAr ? "وقت وبيانات الاستلام" : "Pickup Schedule & Details"}
                </p>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[#7D5540]">
                    <Calendar className="h-3 w-3" />
                    <span>{isAr ? "تاريخ الاستلام" : "Pickup Date"}</span>
                  </label>
                  <input
                    type="date"
                    required
                    min={getTodayDateString()}
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
                  />
                </div>

                {/* Quick Tappable Pickup Time Chips */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#7D5540]">
                    <Clock className="h-3 w-3" />
                    <span>{isAr ? "اختار وقت الاستلام السريع:" : "Quick Pickup Time:"}</span>
                  </label>
                  <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    {timeChips.map((chip) => {
                      const active = pickupTime === chip.value;
                      return (
                        <button
                          key={chip.value}
                          type="button"
                          onClick={() => setPickupTime(chip.value)}
                          className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold transition ${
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
                </div>

                <input
                  type="text"
                  required
                  placeholder={isAr ? "الاسم بالكامل *" : "Full Name *"}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2.5 text-sm text-[#632713] placeholder:text-[#7D5540]/60"
                />
                <input
                  type="tel"
                  required
                  placeholder={
                    isAr ? "رقم التليفون (مثال: 011...) *" : "Phone Number *"
                  }
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2.5 text-sm text-[#632713] placeholder:text-[#7D5540]/60"
                />
                <input
                  type="text"
                  placeholder={
                    isAr ? "ملاحظات إضافية (اختياري)" : "Order notes (optional)"
                  }
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2.5 text-sm text-[#632713] placeholder:text-[#7D5540]/60"
                />
              </div>

              {/* Seamless One-Tap Loyalty Club Registration inside Checkout (for guests) */}
              {!customer && (
                <div className="rounded-2xl border border-[#C67D3B]/45 bg-[#FFF6E9] p-3.5 space-y-2.5">
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={joinClubWhileOrdering}
                      onChange={(e) =>
                        setJoinClubWhileOrdering(e.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 accent-[#632713]"
                    />
                    <div>
                      <p className="flex items-center gap-1 text-xs font-black text-[#632713]">
                        <Sparkles className="h-3.5 w-3.5 text-[#C67D3B]" />
                        <span>
                          {isAr
                            ? "أنشئ بار كود الولاء بتاعي مع الحجز ده!"
                            : "Also create my Loyalty QR Pass!"}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#7D5540]">
                        {isAr
                          ? "بعد ٩ مشتريات تاخد واحدة فري + خصم ٥٠٪ يوم عيد ميلادك"
                          : "Buy 9 get 1 FREE + automatic 50% OFF birthday alert"}
                      </p>
                    </div>
                  </label>

                  {joinClubWhileOrdering && (
                    <div className="grid grid-cols-1 gap-2 pt-1">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-[#7D5540]">
                          {isAr ? "تاريخ الميلاد (لهدية 50%) *" : "Birthday (for 50% Gift) *"}
                        </label>
                        <input
                          type="date"
                          required
                          value={birthDate}
                          onChange={(e) => setBirthDate(e.target.value)}
                          className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-700">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Sticky Footer */}
        {!confirmed && cart.length > 0 && (
          <div className="border-t border-[#EAD8C5] bg-[#FFFBF4] px-5 py-4 space-y-2.5">
            {discountAmount > 0 && (
              <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
                <span>
                  {isAr ? "خصم عيد الميلاد (50%)" : "Birthday 50% OFF"}
                </span>
                <span>
                  -{discountAmount} {isAr ? BRAND.currencyAr : BRAND.currency}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#7D5540]">
                {isAr ? "الإجمالي النهائي" : "Total to Pay at Pickup"}
              </span>
              <span className="text-xl font-black text-[#632713]">
                {finalTotal} {isAr ? BRAND.currencyAr : BRAND.currency}
              </span>
            </div>
            <button
              type="submit"
              form="cart-checkout-form"
              disabled={submitting}
              className="w-full rounded-full bg-[#632713] py-3.5 text-sm font-extrabold text-[#FFF6E9] shadow-md transition hover:bg-[#491B0C] disabled:opacity-60"
            >
              {submitting
                ? isAr
                  ? "جاري تسجيل الحجز..."
                  : "Confirming..."
                : isAr
                  ? `تأكيد الحجز الآن (${finalTotal} ج.م)`
                  : `Confirm Reservation (${finalTotal} EGP)`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
