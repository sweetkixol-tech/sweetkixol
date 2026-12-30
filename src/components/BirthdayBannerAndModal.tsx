"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cake, Gift, QrCode, Sparkles, X } from "lucide-react";
import { useApp } from "./AppProvider";

export function BirthdayBannerAndModal() {
  const pathname = usePathname();
  const { lang, customer, birthdayModalOpen, setBirthdayModalOpen } = useApp();
  const isAr = lang === "ar";
  const isStaffRoute =
    pathname?.startsWith("/staff") || pathname?.startsWith("/admin");

  useEffect(() => {
    if (!birthdayModalOpen || isStaffRoute) return;
    let active = true;
    import("canvas-confetti").then((mod) => {
      if (!active) return;
      const confetti = mod.default;
      confetti({
        particleCount: 75,
        spread: 70,
        origin: { y: 0.55 },
        colors: ["#632713", "#FDD6B7", "#C67D3B", "#FFF6E9", "#E6A54B"],
      });
    });
    return () => {
      active = false;
    };
  }, [birthdayModalOpen, isStaffRoute]);

  if (!customer || !customer.birthdayDiscountEligible || isStaffRoute) return null;

  return (
    <>
      {/* Persistent Top Birthday Notification Bar */}
      <div className="no-print bg-gradient-to-r from-[#332300] via-[#632713] to-[#332300] text-[#FFF6E9] border-b border-[#FDD6B7]/30">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-bold">
            <Cake className="h-4 w-4 text-[#FDD6B7] shrink-0" />
            <span>
              {isAr
                ? `🎉 كل سنة وأنت طيب يا ${customer.name}! النهاردة عيد ميلادك — ليك خصم 50% على طلبك من Kixol!`
                : `🎉 Happy Birthday, ${customer.name}! You have a 50% OFF birthday gift waiting today at Kixol!`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBirthdayModalOpen(true)}
            className="rounded-full bg-[#FDD6B7] px-3 py-1 text-xs font-extrabold text-[#332300] transition hover:bg-[#FFF6E9]"
          >
            {isAr ? "اعرض هدية الـ 50%" : "View 50% Gift"}
          </button>
        </div>
      </div>

      {/* Celebratory Birthday 50% OFF Notification Modal */}
      {birthdayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#332300]/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#FDD6B7] bg-[#FFF6E9] p-6 text-center shadow-2xl">
            <button
              type="button"
              onClick={() => setBirthdayModalOpen(false)}
              aria-label="Close"
              className="absolute top-4 end-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#632713]/10 text-[#632713] transition hover:bg-[#632713] hover:text-[#FFF6E9]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#632713] text-[#FDD6B7] shadow-md">
              <Gift className="h-8 w-8" />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FDD6B7]/70 px-3 py-1 text-xs font-extrabold text-[#632713]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {isAr ? "إشعار عيد ميلاد خاص" : "SPECIAL BIRTHDAY NOTIFICATION"}
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-black text-[#632713]">
              {isAr
                ? `كل سنة وأنت طيب يا ${customer.name}!`
                : `Happy Birthday, ${customer.name}!`}
            </h2>

            <div className="my-4 rounded-2xl border border-dashed border-[#632713]/40 bg-[#FFFBF4] p-4">
              <p dir="ltr" className="text-4xl font-black tracking-tight text-[#632713]">
                50% OFF
              </p>
              <p className="mt-1 text-sm font-bold text-[#7D5540]">
                {isAr
                  ? "خصم ٥٠٪ على طلبك اليوم بمناسبة عيد ميلادك"
                  : "Enjoy 50% OFF your Kixol order today"}
              </p>
              <div className="mt-3 inline-block rounded-full bg-[#332300] px-4 py-1.5 text-xs font-extrabold tracking-widest text-[#FDD6B7]">
                BDAY50 • {customer.memberCode}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#7D5540]">
              {isAr
                ? "ورّي البار كود الخاص بك في فرع Kixol مجاز مول أو فعّل الخصم مباشرة في سلة الحجز أونلاين."
                : "Show your personal Kixol QR code at Majaz Mall or apply the 50% discount directly when reserving online."}
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/card"
                onClick={() => setBirthdayModalOpen(false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#632713] px-5 py-3 text-sm font-extrabold text-[#FFF6E9] transition hover:bg-[#491B0C]"
              >
                <QrCode className="h-4 w-4" />
                <span>{isAr ? "افتح البار كود" : "Open My QR"}</span>
              </Link>
              <button
                type="button"
                onClick={() => setBirthdayModalOpen(false)}
                className="flex-1 rounded-full border border-[#632713]/25 bg-white px-5 py-3 text-sm font-extrabold text-[#632713] transition hover:border-[#632713]"
              >
                {isAr ? "تصفح المنيو" : "Browse Menu"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
