"use client";

import React from "react";
import Link from "next/link";
import {
  Clock,
  FileText,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { BRAND } from "@/lib/menu";

export function Footer() {
  const { lang } = useApp();
  const isAr = lang === "ar";

  return (
    <footer className="no-print mt-16 bg-[#332300] text-[#FFF9EF]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Brand Column */}
          <div>
            <div className="inline-flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF6E9] p-1.5 shadow">
                <img
                  src="/images/kixol-logo.png"
                  alt="Kixol"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-lg font-black tracking-tight text-[#FFF9EF]">
                  Sweet Kixol
                </p>
                <p className="text-xs text-[#FDD6B7]">
                  {isAr ? BRAND.taglineAr : BRAND.taglineEn}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#FFF9EF]/80">
              {isAr
                ? "كيك الطبقات الأصلي لأول مرة في مصر — ٣ أدوار بسكوت باودر وبسكوت سليم وكريمة تشيز كيك فلافي مع كوفي جوي مكسر والتوبينج المفضل."
                : "The world's best desserts, first time in Egypt. 3 repeating tiers of biscuits & fluffy cheesecake cream topped with Coffee Joy & your signature sauce."}
            </p>
          </div>

          {/* Visit & Hours */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#FDD6B7]">
              {isAr ? "زورنا في فرعنا" : "Visit Kixol"}
            </h3>
            <a
              href={BRAND.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2.5 text-sm text-[#FFF9EF]/85 hover:text-[#FDD6B7] transition"
            >
              <MapPin className="h-4 w-4 text-[#FDD6B7] mt-0.5 shrink-0" />
              <span>{isAr ? BRAND.locationAr : BRAND.locationEn}</span>
            </a>
            <div className="flex items-start gap-2.5 text-sm text-[#FFF9EF]/85">
              <Clock className="h-4 w-4 text-[#FDD6B7] mt-0.5 shrink-0" />
              <span>{isAr ? BRAND.hoursAr : BRAND.hoursEn}</span>
            </div>
            <a
              href={`tel:${BRAND.phone}`}
              className="flex items-center gap-2.5 text-sm text-[#FFF9EF]/85 hover:text-[#FDD6B7] transition"
            >
              <Phone className="h-4 w-4 text-[#FDD6B7] shrink-0" />
              <span dir="ltr">{BRAND.phone}</span>
            </a>
          </div>

          {/* Quick Links & Socials */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#FDD6B7]">
              {isAr ? "روابط سريعة وتواصل" : "Connect & Links"}
            </h3>
            <div className="flex flex-wrap gap-2">
              <a
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FDD6B7]/50 px-3.5 py-1.5 text-xs font-bold text-[#FFF9EF] transition hover:bg-[#FDD6B7] hover:text-[#332300]"
              >
                <Instagram className="h-3.5 w-3.5" />
                <span>Instagram</span>
              </a>
              <a
                href={BRAND.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FDD6B7]/50 px-3.5 py-1.5 text-xs font-bold text-[#FFF9EF] transition hover:bg-[#FDD6B7] hover:text-[#332300]"
              >
                <span>TikTok {BRAND.tiktokHandle}</span>
              </a>
              <a
                href={BRAND.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FDD6B7]/50 px-3.5 py-1.5 text-xs font-bold text-[#FFF9EF] transition hover:bg-[#FDD6B7] hover:text-[#332300]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
              <a
                href={BRAND.menuPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FDD6B7]/50 px-3.5 py-1.5 text-xs font-bold text-[#FFF9EF] transition hover:bg-[#FDD6B7] hover:text-[#332300]"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{isAr ? "منيو PDF" : "Menu PDF"}</span>
              </a>
            </div>
            <div className="pt-2 flex flex-wrap gap-4 text-xs text-[#FFF9EF]/70">
              <Link href="/" className="hover:text-[#FDD6B7]">
                {isAr ? "دخول / بار كود الولاء" : "QR Loyalty Sign In"}
              </Link>
              <Link href="/menu" className="hover:text-[#FDD6B7]">
                {isAr ? "المنيو والأسعار" : "Menu & Prices"}
              </Link>
              <Link href="/family" className="hover:text-[#FDD6B7]">
                {isAr ? "حجز سايز العيلة" : "Family Pre-Order"}
              </Link>
              <Link href="/admin" className="hover:text-[#FDD6B7] opacity-60 hover:opacity-100 transition">
                {isAr ? "إدارة المحل" : "Owner Portal"}
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-[#FDD6B7]/15 pt-5 text-center text-xs text-[#FFF9EF]/60">
          © {new Date().getFullYear()} Sweet Kixol Egypt — Majaz Mall, 6th of
          October. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
