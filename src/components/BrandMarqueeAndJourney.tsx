"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Cake,
  CalendarClock,
  QrCode,
  Sparkles,
} from "lucide-react";
import { useApp } from "./AppProvider";

export function BrandMarqueeAndJourney() {
  const { lang, customer, setQuickQrOpen } = useApp();
  const isAr = lang === "ar";
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const marqueeItems = isAr
    ? [
        "ONE BITE, BIG SMILE",
        "٣ أدوار بسكوت وكريمة فلافي",
        "كوفي جوي مكسر بإيدينا",
        "صوص بلجيكي سائل سايح",
        "٩ مشتريات = ١ مجاناً",
        "خصم ٥٠٪ يوم عيد ميلادك",
        "سايز العيلة قبلها بيوم + إكسترا",
        "مجاز مول • ٦ أكتوبر",
      ]
    : [
        "ONE BITE, BIG SMILE",
        "3 TIERS FLUFFY CHEESECAKE CREAM",
        "HAND-CRACKED COFFEE JOY",
        "MOLTEN BELGIAN CHOCOLATE POUR",
        "BUY 9 GET 1 FREE",
        "50% OFF ON YOUR BIRTHDAY",
        "FAMILY SIZE 24H PRE-ORDER + EXTRAS",
        "MAJAZ MALL • 6TH OF OCTOBER",
      ];

  return (
    <div>
      {/* Smooth Infinite Kixol Brand Ticker */}
      <div
        dir="ltr"
        className="overflow-hidden border-b border-[#491B0C] bg-[#632713] py-2.5 text-[#FDD6B7] select-none"
      >
        <div className="kixol-marquee flex w-max items-center gap-8 whitespace-nowrap text-xs font-black tracking-widest uppercase">
          {[...marqueeItems, ...marqueeItems].map((text, idx) => (
            <span key={idx} className="inline-flex items-center gap-3">
              <Sparkles className="h-3.5 w-3.5 text-[#FDD6B7]/70" />
              <span>{text}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Guided Customer Journey Interactive Cards */}
      <section className="mx-auto max-w-6xl px-3 pt-8 pb-2 sm:px-6 sm:pt-10">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Step 1: Pick Flavor & Reserve */}
          <motion.a
            href="#menu"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 150, damping: 20 }}
            whileHover={{ y: -4 }}
            className="group flex items-center justify-between gap-3 rounded-2xl sm:rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-4 shadow-xs transition hover:border-[#632713] hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FDD6B7]/65 text-[#632713]">
                <Cake className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-black tracking-widest text-[#C67D3B]">
                  {isAr ? "٠١ • المنيو" : "01 • MENU"}
                </p>
                <h3 className="text-sm font-black text-[#632713]">
                  {isAr ? "اختار التوبينج واحجز" : "Pick Topping & Reserve"}
                </h3>
                <p className="text-[11px] text-[#7D5540]">
                  {isAr ? "صغير ١٧٠+ • وسط ٢٣٠+" : "Small 170+ • Medium 230+"}
                </p>
              </div>
            </div>
            <ArrowIcon className="h-4 w-4 text-[#C67D3B] transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 shrink-0" />
          </motion.a>

          {/* Step 2: Loyalty QR 9+1 & 50% Birthday */}
          {customer ? (
            <motion.button
              type="button"
              onClick={() => setQuickQrOpen(true)}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                type: "spring",
                stiffness: 150,
                damping: 20,
                delay: 0.06,
              }}
              whileHover={{ y: -4 }}
              className="group flex items-center justify-between gap-3 rounded-2xl sm:rounded-3xl border border-[#632713]/20 bg-[#632713] p-4 text-start text-[#FFF6E9] shadow-md transition hover:bg-[#491B0C]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FDD6B7] text-[#332300]">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black tracking-widest text-[#FDD6B7]">
                    {isAr ? "٠٢ • بطاقة الولاء" : "02 • YOUR QR PASS"}
                  </p>
                  <h3 className="text-sm font-black">
                    {isAr ? "افتح بار كودك الآن" : "Flash My Loyalty QR"}
                  </h3>
                  <p className="text-[11px] text-[#FDD6B7]/90">
                    {isAr
                      ? `أختامك: ${customer.stamps}/9 • خصم ٥٠٪ عيد ميلادك`
                      : `Stamps: ${customer.stamps}/9 • 50% Birthday`}
                  </p>
                </div>
              </div>
              <ArrowIcon className="h-4 w-4 text-[#FDD6B7] shrink-0" />
            </motion.button>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                type: "spring",
                stiffness: 150,
                damping: 20,
                delay: 0.06,
              }}
              whileHover={{ y: -4 }}
            >
              <Link
                href="/join"
                className="group flex h-full items-center justify-between gap-3 rounded-2xl sm:rounded-3xl border border-[#632713]/20 bg-[#632713] p-4 text-[#FFF6E9] shadow-md transition hover:bg-[#491B0C]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FDD6B7] text-[#332300]">
                    <QrCode className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black tracking-widest text-[#FDD6B7]">
                      {isAr ? "٠٢ • نادي الولاء" : "02 • LOYALTY QR"}
                    </p>
                    <h3 className="text-sm font-black">
                      {isAr ? "سجّل وخذ بار كودك" : "Get Your Personal QR"}
                    </h3>
                    <p className="text-[11px] text-[#FDD6B7]/90">
                      {isAr
                        ? "٩ مرات = ١ فري + ٥٠٪ عيد ميلادك"
                        : "Buy 9 Get 1 FREE + 50% Birthday"}
                    </p>
                  </div>
                </div>
                <ArrowIcon className="h-4 w-4 text-[#FDD6B7] shrink-0" />
              </Link>
            </motion.div>
          )}

          {/* Step 3: Family Size 24h Pre-Order + Extras */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              type: "spring",
              stiffness: 150,
              damping: 20,
              delay: 0.12,
            }}
            whileHover={{ y: -4 }}
          >
            <Link
              href="/family"
              className="group flex h-full items-center justify-between gap-3 rounded-2xl sm:rounded-3xl border border-[#C67D3B]/45 bg-[#FDD6B7]/35 p-4 shadow-xs transition hover:border-[#632713] hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#332300] text-[#FDD6B7]">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black tracking-widest text-[#632713]">
                    {isAr ? "٠٣ • سايز العيلة" : "03 • FAMILY SIZE"}
                  </p>
                  <h3 className="text-sm font-black text-[#632713]">
                    {isAr ? "احجز قبلها بيوم + إكسترا" : "24h Pre-Order + Extras"}
                  </h3>
                  <p className="text-[11px] text-[#7D5540]">
                    {isAr ? "تكفي ٦–١٢ فرد للمّات" : "Serves 6–12 for gatherings"}
                  </p>
                </div>
              </div>
              <ArrowIcon className="h-4 w-4 text-[#632713] shrink-0" />
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
