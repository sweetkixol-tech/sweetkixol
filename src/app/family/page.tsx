"use client";

import React from "react";
import { CalendarClock, Users } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FamilyOrderBuilder } from "@/components/FamilyOrderBuilder";

export default function FamilyPage() {
  const { lang } = useApp();
  const isAr = lang === "ar";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FDD6B7]/75 px-4 py-1.5 text-xs font-extrabold text-[#632713]">
          <CalendarClock className="h-4 w-4" />
          <span>
            {isAr
              ? "حجز مسبق قبلها بيوم • سايز العيلة والمناسبات"
              : "24-HOUR ADVANCE PRE-ORDER • FAMILY & GATHERINGS"}
          </span>
        </div>
        <h1 className="mt-3 flex items-center justify-center gap-2.5 text-3xl font-black text-[#632713] sm:text-5xl">
          <Users className="h-8 w-8 text-[#C67D3B] hidden sm:inline" />
          <span>
            {isAr ? "احجز سايز العيلة من Kixol" : "Pre-Order Kixol Family Size"}
          </span>
        </h1>
        <p className="mx-auto mt-2.5 max-w-2xl text-sm text-[#7D5540] sm:text-base">
          {isAr
            ? "احجز صينية كيك الطبقات بحجم العيلة قبل موعد استلامك بيوم على الأقل، وبعد ما تحدد طلبك تقدر تزوّد كل الإضافات والصوصات الإكسترا اللي تحبها."
            : "Reserve our generously layered Family Size tray at least 1 day ahead. Once you lock in your tray & pickup date, add as many extra sauces, bars & celebration packs as you like."}
        </p>
      </div>

      <FamilyOrderBuilder />
    </div>
  );
}
