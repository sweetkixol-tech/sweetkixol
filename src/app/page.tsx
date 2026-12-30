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
  ScanLine,
  Sparkles,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ScrollLayerHero } from "@/components/ScrollLayerHero";
import { BrandMarqueeAndJourney } from "@/components/BrandMarqueeAndJourney";
import { MenuShowcase } from "@/components/MenuShowcase";
import { BRAND } from "@/lib/menu";

export default function HomePage() {
  const { lang, customer, setQuickQrOpen } = useApp();
  const isAr = lang === "ar";
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <div>
      {/* Returning Member 1-Tap Instant QR & Stamp Strip */}
      {customer && (
        <div className="border-b border-[#EAD8C5] bg-[#FFFBF4]">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-2.5 sm:px-6 sm:py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setQuickQrOpen(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#632713] text-[#FDD6B7] shadow-sm transition hover:scale-105"
              >
                <QrCode className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-xs sm:text-sm font-black text-[#632713]">
                  {isAr ? `أهلاً يا ${customer.name}!` : `Welcome, ${customer.name}!`}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="flex gap-0.5">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 w-2.5 sm:w-3 rounded-full ${
                          idx < customer.stamps
                            ? "bg-[#632713]"
                            : "bg-[#EAD8C5]"
                        }`}
                      />
                    ))}
                  </div>
                  <span
                    dir="ltr"
                    className="text-[10px] sm:text-xs font-black text-[#C67D3B]"
                  >
                    {customer.stamps}/{customer.stampsForFree}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setQuickQrOpen(true)}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#632713] px-3.5 sm:px-5 py-2 text-[11px] sm:text-xs font-extrabold text-[#FFF6E9] shadow-sm transition hover:bg-[#491B0C]"
            >
              <QrCode className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{isAr ? "افتح البار كود" : "Flash My QR"}</span>
            </button>
          </div>
        </div>
      )}

      {/* IMPRESSIVE FULL-BLEED KIXOL BRAND SCROLL HERO */}
      <ScrollLayerHero />

      {/* BRAND MARQUEE RIBBON + GUIDED CUSTOMER JOURNEY CARDS */}
      <BrandMarqueeAndJourney />

      {/* MENU SHOWCASE BY TOPPING (2 Columns on Mobile + Animated Separated Layers!) */}
      <MenuShowcase />

      {/* FAMILY SIZE DEDICATED SECTION */}
      <section className="mx-auto max-w-6xl px-3 py-8 sm:px-6 sm:py-10">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
          className="overflow-hidden rounded-3xl sm:rounded-[2rem] border-2 border-[#EAD8C5] bg-[#FFFBF4] shadow-lg"
        >
          <div className="grid grid-cols-1 items-center lg:grid-cols-12">
            <div className="lg:col-span-6 h-full overflow-hidden">
              <motion.img
                whileHover={{ scale: 1.04 }}
                transition={{ duration: 0.5 }}
                src="/images/products/family-tray.jpg"
                alt="Kixol Family Size Tray"
                loading="lazy"
                decoding="async"
                className="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[280px] w-full object-cover"
              />
            </div>
            <div className="lg:col-span-6 p-5 sm:p-10 space-y-3.5 sm:space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#332300] px-3 py-1 text-[11px] sm:text-xs font-extrabold text-[#FDD6B7]">
                <CalendarClock className="h-3.5 w-3.5" />
                <span>
                  {isAr
                    ? "الحجز المسبق قبلها بيوم على الأقل"
                    : "PRE-ORDER AT LEAST 1 DAY IN ADVANCE"}
                </span>
              </div>

              <h2 className="text-2xl font-black text-[#632713] sm:text-4xl">
                {isAr
                  ? "سايز العيلة للمّات والمناسبات"
                  : "Family Size Trays for Gatherings"}
              </h2>

              <p className="text-xs sm:text-sm leading-relaxed text-[#7D5540]">
                {isAr
                  ? "احجز صينية سايز العيلة قبلها بيوم، وبعد ما تحدد طلبك الأساسي زوّد كل الصوصات والبارات الإكسترا اللي تحبها في خطوة واحدة!"
                  : "Pre-order our freshly layered Family Tray at least 24 hours ahead — then add extra sauces, chocolate bars & celebration packs right after locking in your tray!"}
              </p>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-1">
                <div className="rounded-2xl border border-[#EAD8C5] bg-[#FFF6E9] p-3">
                  <p className="text-[11px] sm:text-xs font-bold text-[#7D5540]">
                    {isAr ? "صينية العيلة (٦–٨)" : "Family Tray (6–8)"}
                  </p>
                  <p className="mt-0.5 text-base sm:text-lg font-black text-[#632713]">
                    650 {isAr ? BRAND.currencyAr : BRAND.currency}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#EAD8C5] bg-[#FFF6E9] p-3">
                  <p className="text-[11px] sm:text-xs font-bold text-[#7D5540]">
                    {isAr ? "الجامبو (١٠–١٢)" : "Grand Tray (10–12)"}
                  </p>
                  <p className="mt-0.5 text-base sm:text-lg font-black text-[#632713]">
                    950 {isAr ? BRAND.currencyAr : BRAND.currency}
                  </p>
                </div>
              </div>

              <div className="pt-1">
                <Link
                  href="/family"
                  className="flex sm:inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#632713] px-6 py-3.5 text-xs sm:text-sm font-extrabold text-[#FFF6E9] shadow-md transition hover:bg-[#491B0C]"
                >
                  <Users className="h-4 w-4" />
                  <span>
                    {isAr
                      ? "احجز سايز العيلة وزوّد إكسترا الآن"
                      : "Pre-Order Family Size & Add Extras"}
                  </span>
                  <ArrowIcon className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* LOYALTY CLUB HOW IT WORKS SECTION */}
      <section className="mx-auto max-w-6xl px-3 py-8 sm:px-6 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
          className="rounded-3xl sm:rounded-[2rem] bg-[#332300] p-5 sm:p-11 text-[#FFF9EF] shadow-xl"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FDD6B7]/40 px-3 py-1 text-[11px] sm:text-xs font-extrabold text-[#FDD6B7]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isAr ? "نظام ولاء Kixol الذكي" : "KIXOL QR LOYALTY CLUB"}</span>
              </div>
              <h2 className="mt-2.5 text-2xl font-black sm:text-4xl">
                {isAr
                  ? "امسح البار كود، اجمع ٩ أختام وخد الـ ١٠ مجاناً!"
                  : "Scan, Collect 9 Stamps, Get Your 10th FREE!"}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={customer ? "/card" : "/join"}
                className="inline-flex items-center gap-2 rounded-full bg-[#FDD6B7] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#332300] transition hover:bg-[#FFF6E9]"
              >
                <QrCode className="h-4 w-4" />
                <span>
                  {customer
                    ? isAr
                      ? "افتح بطاقتي"
                      : "Open My Pass"
                    : isAr
                      ? "سجّل بياناتك الآن"
                      : "Register Now"}
                </span>
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: QrCode,
                titleAr: "سجّل بياناتك وخذ بار كودك",
                titleEn: "Register & Get Personal QR",
                descAr:
                  "امسح بار كود المحل واكتب اسمك ورقم تليفونك وتاريخ ميلادك — وهيطلعلك بار كود مخصوص بيك في ثواني.",
                descEn:
                  "Scan the kiosk QR, enter your name, phone & birthday — and immediately receive your dedicated QR pass.",
              },
              {
                step: "02",
                icon: ScanLine,
                titleAr: "مسح سريع عند كل زيارة",
                titleEn: "Quick Scan Every Visit",
                descAr:
                  "كل مرة تيجي تشتري اضغط «بار كودي» وورّيه للكاشير عشان يمسحه ويسجل عمليّة الشراء فوراً.",
                descEn:
                  "Tap 'My QR' on every visit — staff scans your personal code to stamp your loyalty card live.",
              },
              {
                step: "03",
                icon: Cake,
                titleAr: "كيك مجاني + خصم ٥٠٪ في عيد ميلادك",
                titleEn: "Free Cake + 50% Birthday Gift",
                descAr:
                  "بعد ٩ مرات شراء بتاخد واحدة مجاناً! وفي يوم عيد ميلادك بيظهرلك إشعار خاص بخصم ٥٠٪ على طلبك.",
                descEn:
                  "After 9 purchases, claim 1 Layer Cake FREE — plus get an automatic 50% OFF notification on your birthday!",
              },
            ].map((card, i) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.step}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.45 }}
                  whileHover={{ y: -4 }}
                  className="flex md:block items-start gap-3.5 rounded-2xl sm:rounded-3xl border border-[#FDD6B7]/20 bg-[#FFF9EF]/5 p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between shrink-0">
                    <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-[#FDD6B7] text-[#332300]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="hidden md:inline text-2xl font-black text-[#FDD6B7]/35">
                      {card.step}
                    </span>
                  </div>
                  <div>
                    <h3 className="md:mt-4 text-sm sm:text-base font-black text-[#FFF9EF]">
                      {isAr ? card.titleAr : card.titleEn}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#FFF9EF]/75">
                      {isAr ? card.descAr : card.descEn}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </section>
    </div>
  );
}
