"use client";

import React, { useMemo, useState } from "react";
import {
  Cake,
  Check,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Loader2,
  Megaphone,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import type { CustomerView } from "@/lib/types";

interface AdminWhatsappCenterProps {
  customers: CustomerView[];
  isAr: boolean;
  cloudApiConfigured: boolean;
}

type CampaignMode = "offer" | "birthday";
type OfferAudience = "all" | "close_to_free" | "free_ready" | "birthday_month";

const OFFER_TEMPLATES = [
  {
    id: "weekend",
    labelAr: "عرض الويك إند 🔥",
    labelEn: "Weekend Offer 🔥",
    ar: `أهلاً يا {name}! 🍫✨\nعرض خاص لعملاء Kixol المميزين في مجاز مول ٦ أكتوبر!\nاستمتع بكيك الطبقات الطازة بالصوص المفضل ليك — ومعاك {stamps}/9 أختام (فاضلك {remaining} بس وتاخد واحدة مجاناً 🎁).\nمستنيينك النهاردة من ٨م لـ ٢ص! كودك: {code}`,
    en: `Hey {name}! 🍫✨\nSpecial offer for our Kixol Club family at Majaz Mall, 6th of October!\nTreat yourself to our fresh 14-layer cake today — you already have {stamps}/9 stamps (only {remaining} left for a FREE cake 🎁).\nSee you tonight 8 PM – 2 AM! Code: {code}`,
  },
  {
    id: "new_flavor",
    labelAr: "نكهة جديدة ✨",
    labelEn: "New Drop ✨",
    ar: `يا {name}، نزلنا طعم جديد في Kixol لازم تجربه! 🍰🔥\nاطلب أونلاين أو شرفنا في فرع مجاز مول وورّينا بار كودك ({code}) عشان نضيفلك ختم جديد في كارت الـ 9+1 مجاناً!`,
    en: `Hi {name}! Something delicious just dropped at Kixol 🍰🔥\nReserve online or visit us at Majaz Mall and flash your QR ({code}) to earn another stamp toward your FREE cake!`,
  },
  {
    id: "family",
    labelAr: "عرض سايز العيلة 👨‍👩‍👧‍👦",
    labelEn: "Family Size 👨‍👩‍👧‍👦",
    ar: `أهلاً يا {name}! 💛\nعندك لمّة أو مناسبة قريب؟ احجز صينية سايز العيلة من Kixol قبلها بيوم وزوّد كل الصوصات والبارات الإكسترا اللي تحبها!\nاحجز دلوقتي من الموقع وشرفنا في مجاز مول 🍫`,
    en: `Hi {name}! 💛\nPlanning a gathering? Pre-order a Kixol Family Size Tray 24h ahead and stack on all your favorite extra sauces & bars!\nReserve on our website anytime 🍫`,
  },
  {
    id: "miss_you",
    labelAr: "وحشتنا 💛",
    labelEn: "We Miss You 💛",
    ar: `وحشتنا يا {name}! 🍫\nبطاقة الولاء بتاعتك في Kixol ({code}) فيها {stamps} أختام — فاضلك {remaining} بس على الكيك المجاني!\nمستنيينك في مجاز مول ٦ أكتوبر 😍`,
    en: `We miss you, {name}! 🍫\nYour Kixol Loyalty Pass ({code}) has {stamps}/9 stamps — only {remaining} more until your FREE Layer Cake!\nCome visit us at Majaz Mall 😍`,
  },
];

const DEFAULT_BIRTHDAY_AR = `🎂🎉 كل سنة وأنت طيب يا {name}! 🥳\nبمناسبة عيد ميلادك، عيلة Sweet Kixol بتقدملك هدية خاصة:\n🎁 *خصم 50% على طلبك النهاردة!*\nورّي البار كود بتاعك ({code}) في فرع مجاز مول ٦ أكتوبر أو فعّل الخصم مباشرة وأنت بتحجز أونلاين 🍫💛`;

const DEFAULT_BIRTHDAY_EN = `🎂🎉 Happy Birthday, {name}! 🥳\nTo celebrate your special day, Sweet Kixol has a gift waiting for you:\n🎁 *50% OFF your order today!*\nShow your personal QR ({code}) at Majaz Mall, 6th of October or apply it directly online 🍫💛`;

function toWaPhone(raw: string): string {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("0020") && digits.length === 14) {
    digits = digits.slice(2);
  } else if (digits.startsWith("01") && digits.length === 11) {
    digits = "2" + digits;
  } else if (digits.length === 10 && digits.startsWith("1")) {
    digits = "20" + digits;
  }
  return digits;
}

function interpolateMessage(template: string, c: CustomerView): string {
  const remaining = Math.max(0, (c.stampsForFree || 9) - c.stamps);
  return template
    .replaceAll("{name}", c.name)
    .replaceAll("{code}", c.memberCode)
    .replaceAll("{stamps}", String(c.stamps))
    .replaceAll("{remaining}", String(remaining));
}

export function AdminWhatsappCenter({
  customers,
  isAr,
  cloudApiConfigured,
}: AdminWhatsappCenterProps) {
  const [mode, setMode] = useState<CampaignMode>("offer");
  const [audience, setAudience] = useState<OfferAudience>("all");
  const [offerText, setOfferText] = useState(
    isAr ? OFFER_TEMPLATES[0].ar : OFFER_TEMPLATES[0].en
  );
  const [birthdayText, setBirthdayText] = useState(
    isAr ? DEFAULT_BIRTHDAY_AR : DEFAULT_BIRTHDAY_EN
  );
  const [birthdayScope, setBirthdayScope] = useState<"today" | "upcoming30">(
    "today"
  );

  // Track sent customer IDs for the current session so owner can sweep through all clients cleanly
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});
  const [copiedNumbers, setCopiedNumbers] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudResult, setCloudResult] = useState<string>("");

  const todayBirthdays = useMemo(
    () => customers.filter((c) => c.isBirthdayToday),
    [customers]
  );

  const upcomingBirthdays = useMemo(
    () =>
      [...customers]
        .filter((c) => c.daysUntilBirthday <= 30)
        .sort((a, b) => a.daysUntilBirthday - b.daysUntilBirthday),
    [customers]
  );

  const offerRecipients = useMemo(() => {
    const currentMonth = String(new Date().getMonth() + 1).padStart(2, "0");
    switch (audience) {
      case "close_to_free":
        return customers.filter((c) => c.stamps >= 6);
      case "free_ready":
        return customers.filter((c) => c.freeRewardsAvailable > 0);
      case "birthday_month":
        return customers.filter((c) => c.birthDate.slice(5, 7) === currentMonth);
      default:
        return customers;
    }
  }, [customers, audience]);

  const activeRecipients =
    mode === "offer"
      ? offerRecipients
      : birthdayScope === "today"
        ? todayBirthdays
        : upcomingBirthdays;

  const activeTemplate = mode === "offer" ? offerText : birthdayText;
  const sentCount = activeRecipients.filter((c) => sentIds[c.id]).length;
  const nextUnsent = activeRecipients.find((c) => !sentIds[c.id]) ?? null;

  const openWhatsappForClient = (client: CustomerView) => {
    const waDigits = toWaPhone(client.phone);
    const msg = interpolateMessage(activeTemplate, client);
    const url = `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setSentIds((prev) => ({ ...prev, [client.id]: true }));
  };

  const handleCopyAllNumbers = async () => {
    const nums = activeRecipients
      .map((c) => `+${toWaPhone(c.phone)}`)
      .join("\n");
    await navigator.clipboard.writeText(nums);
    setCopiedNumbers(true);
    setTimeout(() => setCopiedNumbers(false), 2000);
  };

  const handleExportCsv = () => {
    const headers = [
      "Name",
      "Phone",
      "WhatsApp",
      "MemberCode",
      "BirthDate",
      "Stamps",
      "FreeRewards",
    ];
    const rows = activeRecipients.map((c) => [
      `"${c.name.replaceAll('"', '""')}"`,
      c.phone,
      `+${toWaPhone(c.phone)}`,
      c.memberCode,
      c.birthDate,
      String(c.stamps),
      String(c.freeRewardsAvailable),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kixol-clients-${mode}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCloudSendAll = async () => {
    if (activeRecipients.length === 0) return;
    setCloudBusy(true);
    setCloudResult("");
    try {
      const payload = activeRecipients.map((c) => ({
        phone: c.phone,
        name: c.name,
        message: interpolateMessage(activeTemplate, c),
      }));
      const res = await fetch("/api/admin/whatsapp-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipients: payload }),
      });
      const data = await res.json();
      setCloudResult(
        isAr
          ? data.messageAr || data.errorAr || data.message || data.error
          : data.message || data.error
      );
      if (res.ok) {
        const nextMap: Record<string, boolean> = { ...sentIds };
        activeRecipients.forEach((c) => {
          nextMap[c.id] = true;
        });
        setSentIds(nextMap);
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const previewClient: CustomerView = activeRecipients[0] ?? {
    id: "preview",
    memberCode: "KXL-123456",
    name: isAr ? "أحمد" : "Ahmed",
    phone: "01012345678",
    birthDate: new Date().toISOString().slice(0, 10),
    stamps: 7,
    totalPurchases: 7,
    freeRewardsAvailable: 0,
    freeRewardsRedeemed: 0,
    birthdayDiscountRedeemedYear: null,
    purchases: [],
    createdAt: new Date().toISOString(),
    isBirthdayToday: true,
    birthdayDiscountEligible: true,
    daysUntilBirthday: 0,
    stampsForFree: 9,
    birthdayDiscountPercent: 50,
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher: Offer Broadcast vs Birthday 50% Wishes */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            setMode("offer");
            setSentIds({});
          }}
          className={`flex items-center gap-3.5 rounded-3xl border-2 p-4 text-start transition ${
            mode === "offer"
              ? "border-[#25D366] bg-emerald-50/80 shadow-sm"
              : "border-[#EAD8C5] bg-[#FFFBF4] hover:border-[#C67D3B]"
          }`}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-sm">
            <Megaphone className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-black text-[#632713]">
              {isAr
                ? "إرسال عرض لكل العملاء عبر واتساب"
                : "Send Offer to All Clients (WhatsApp)"}
            </p>
            <p className="mt-0.5 text-xs text-[#7D5540]">
              {isAr
                ? `ابعت عروض Kixol مخصصة بالاسم والأختام لـ ${customers.length} عميل`
                : `Send personalized Kixol offers to all ${customers.length} registered clients`}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode("birthday");
            setSentIds({});
          }}
          className={`flex items-center gap-3.5 rounded-3xl border-2 p-4 text-start transition ${
            mode === "birthday"
              ? "border-[#C67D3B] bg-[#FDD6B7]/35 shadow-sm"
              : "border-[#EAD8C5] bg-[#FFFBF4] hover:border-[#C67D3B]"
          }`}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#332300] text-[#FDD6B7] shadow-sm">
            <Cake className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-black text-[#632713]">
              {isAr
                ? `تهنئة عيد الميلاد + خصم 50% (${todayBirthdays.length} اليوم)`
                : `Birthday 50% Wishes (${todayBirthdays.length} Today)`}
            </p>
            <p className="mt-0.5 text-xs text-[#7D5540]">
              {isAr
                ? "ابعت هدية خصم 50% تلقائياً على واتساب لكل عميل عيد ميلاده اليوم أو قريب"
                : "Send personalized 50% OFF birthday vouchers directly on WhatsApp"}
            </p>
          </div>
        </button>
      </div>

      {/* Composer + Live WhatsApp Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-4">
          {mode === "offer" ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-[#632713]">
                  {isAr ? "١. اختر الجمهور المستهدف:" : "1. Target Audience:"}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    {
                      id: "all" as const,
                      ar: `كل العملاء (${customers.length})`,
                      en: `All (${customers.length})`,
                    },
                    {
                      id: "close_to_free" as const,
                      ar: "قريبين من المجاني (6+)",
                      en: "Close to Free (6+)",
                    },
                    {
                      id: "free_ready" as const,
                      ar: "عندهم هدية مجانية",
                      en: "Free Cake Ready",
                    },
                    {
                      id: "birthday_month" as const,
                      ar: "مواليد هذا الشهر",
                      en: "This Month Birthdays",
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAudience(opt.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                        audience === opt.id
                          ? "bg-[#632713] text-[#FFF6E9]"
                          : "border border-[#EAD8C5] bg-white text-[#632713]"
                      }`}
                    >
                      {isAr ? opt.ar : opt.en}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-extrabold text-[#7D5540]">
                  {isAr ? "٢. قوالب عروض جاهزة (اضغط للتعبئة):" : "2. Ready Offer Templates:"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {OFFER_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setOfferText(isAr ? tpl.ar : tpl.en)}
                      className="rounded-full border border-[#EAD8C5] bg-[#FFF6E9] px-3 py-1 text-[11px] font-bold text-[#632713] hover:border-[#632713]"
                    >
                      {isAr ? tpl.labelAr : tpl.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                  {isAr ? "٣. نص رسالة العرض:" : "3. Offer Message Text:"}
                </label>
                <textarea
                  rows={5}
                  value={offerText}
                  onChange={(e) => setOfferText(e.target.value)}
                  className="w-full rounded-2xl border border-[#EAD8C5] bg-white p-3.5 text-xs leading-relaxed font-semibold text-[#632713]"
                />
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-[#632713]">
                  {isAr ? "١. اختر قائمة أعياد الميلاد:" : "1. Birthday List:"}
                </h3>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBirthdayScope("today")}
                    className={`rounded-full px-3.5 py-1 text-xs font-extrabold ${
                      birthdayScope === "today"
                        ? "bg-[#332300] text-[#FDD6B7]"
                        : "border border-[#EAD8C5] bg-white text-[#632713]"
                    }`}
                  >
                    {isAr
                      ? `اليوم (${todayBirthdays.length})`
                      : `Today (${todayBirthdays.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBirthdayScope("upcoming30")}
                    className={`rounded-full px-3.5 py-1 text-xs font-extrabold ${
                      birthdayScope === "upcoming30"
                        ? "bg-[#332300] text-[#FDD6B7]"
                        : "border border-[#EAD8C5] bg-white text-[#632713]"
                    }`}
                  >
                    {isAr
                      ? `خلال ٣٠ يوم (${upcomingBirthdays.length})`
                      : `Next 30 Days (${upcomingBirthdays.length})`}
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-extrabold text-[#632713]">
                    {isAr
                      ? "٢. رسالة تهنئة عيد الميلاد + خصم 50%:"
                      : "2. Birthday 50% OFF Message:"}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setBirthdayText(
                        isAr ? DEFAULT_BIRTHDAY_AR : DEFAULT_BIRTHDAY_EN
                      )
                    }
                    className="text-[11px] font-bold text-[#C67D3B] hover:underline"
                  >
                    {isAr ? "استعادة النص الافتراضي" : "Reset default"}
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={birthdayText}
                  onChange={(e) => setBirthdayText(e.target.value)}
                  className="w-full rounded-2xl border border-[#EAD8C5] bg-white p-3.5 text-xs leading-relaxed font-semibold text-[#632713]"
                />
              </div>
            </>
          )}

          {/* Merge tag chips */}
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-[#7D5540]">
            <span>{isAr ? "متغيرات تلقائية:" : "Auto variables:"}</span>
            {["{name}", "{code}", "{stamps}", "{remaining}"].map((tag) => (
              <span
                key={tag}
                dir="ltr"
                className="rounded-md bg-[#FFF6E9] border border-[#EAD8C5] px-2 py-0.5 font-mono text-[#632713]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Right: WhatsApp Live Preview & Quick Send Controls */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#632713]">
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                <span>{isAr ? "معاينة رسالة واتساب" : "WhatsApp Live Preview"}</span>
              </span>
              <span className="rounded-full bg-[#FFF6E9] border border-[#EAD8C5] px-2.5 py-0.5 text-[10px] font-black text-[#632713]">
                {sentCount} / {activeRecipients.length}{" "}
                {isAr ? "تم إرسالها" : "Sent"}
              </span>
            </div>

            <div className="rounded-2xl bg-[#E7FFDB] border border-[#25D366]/30 p-4 text-xs leading-relaxed text-[#111B21] whitespace-pre-line shadow-inner">
              {interpolateMessage(activeTemplate, previewClient)}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#EAD8C5]">
            {nextUnsent ? (
              <button
                type="button"
                onClick={() => openWhatsappForClient(nextUnsent)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3.5 text-sm font-black text-white shadow-md transition hover:brightness-95"
              >
                <Send className="h-4 w-4" />
                <span>
                  {isAr
                    ? `إرسال للعميل التالي: ${nextUnsent.name}`
                    : `Send Next via WhatsApp: ${nextUnsent.name}`}
                </span>
              </button>
            ) : activeRecipients.length > 0 ? (
              <div className="flex items-center justify-between rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-black text-emerald-800">
                <span>
                  {isAr
                    ? "✓ تم الإرسال لكل العملاء في القائمة!"
                    : "✓ Sent to every client in this list!"}
                </span>
                <button
                  type="button"
                  onClick={() => setSentIds({})}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] text-[#632713] border border-emerald-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{isAr ? "إعادة" : "Reset"}</span>
                </button>
              </div>
            ) : (
              <p className="rounded-2xl bg-[#FFF6E9] px-4 py-3 text-center text-xs font-bold text-[#7D5540]">
                {mode === "birthday"
                  ? isAr
                    ? "لا يوجد عملاء عيد ميلادهم في هذا النطاق — جرب 'خلال ٣٠ يوم'"
                    : "No clients match this birthday filter — try 'Next 30 Days'"
                  : isAr
                    ? "لا يوجد عملاء مسجلون في هذا الفلتر حالياً"
                    : "No registered clients in this audience yet"}
              </p>
            )}

            {cloudApiConfigured && activeRecipients.length > 0 && (
              <button
                type="button"
                disabled={cloudBusy}
                onClick={handleCloudSendAll}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#332300] px-5 py-2.5 text-xs font-black text-[#FDD6B7] hover:bg-[#632713] disabled:opacity-60"
              >
                {cloudBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>
                  {isAr
                    ? `إرسال تلقائي للكل عبر WhatsApp Cloud API (${activeRecipients.length})`
                    : `Auto-Send All via Cloud API (${activeRecipients.length})`}
                </span>
              </button>
            )}

            {cloudResult && (
              <p className="text-center text-xs font-bold text-emerald-700">
                {cloudResult}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={activeRecipients.length === 0}
                onClick={handleCopyAllNumbers}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#EAD8C5] bg-white px-3 py-2 text-[11px] font-extrabold text-[#632713] hover:border-[#632713] disabled:opacity-50"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>
                  {copiedNumbers
                    ? isAr
                      ? "تم النسخ ✓"
                      : "Copied ✓"
                    : isAr
                      ? "نسخ كل الأرقام"
                      : "Copy Numbers"}
                </span>
              </button>
              <button
                type="button"
                disabled={activeRecipients.length === 0}
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#EAD8C5] bg-white px-3 py-2 text-[11px] font-extrabold text-[#632713] hover:border-[#632713] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isAr ? "تصدير CSV" : "Export CSV"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Recipient List with Individual 1-Click WhatsApp Send Buttons */}
      <div className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-black text-[#632713]">
            <Users className="h-4 w-4 text-[#C67D3B]" />
            <span>
              {isAr
                ? `قائمة المستلمين (${activeRecipients.length})`
                : `Recipient Queue (${activeRecipients.length})`}
            </span>
          </h3>
          {sentCount > 0 && (
            <button
              type="button"
              onClick={() => setSentIds({})}
              className="text-xs font-bold text-[#7D5540] hover:text-[#632713]"
            >
              {isAr ? "تصفير علامات الإرسال" : "Reset sent marks"}
            </button>
          )}
        </div>

        {activeRecipients.length === 0 ? (
          <p className="py-6 text-center text-xs font-bold text-[#7D5540]">
            {isAr ? "القائمة فارغة لهذا الاختيار" : "No clients in this list"}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-80 overflow-y-auto">
            {activeRecipients.map((c) => {
              const isSent = Boolean(sentIds[c.id]);
              return (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs transition ${
                    isSent
                      ? "border-emerald-200 bg-emerald-50/60"
                      : "border-[#EAD8C5] bg-white"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-black text-[#632713]">
                      {c.isBirthdayToday ? "🎂 " : ""}
                      {c.name}
                    </p>
                    <p className="text-[11px] text-[#7D5540]">
                      <span dir="ltr" className="font-mono">
                        {c.phone}
                      </span>{" "}
                      • <span dir="ltr">{c.stamps}/9</span>
                      {c.freeRewardsAvailable > 0 && (
                        <span className="ms-1 text-emerald-700 font-bold">
                          • <Gift className="inline h-3 w-3" /> {c.freeRewardsAvailable}
                        </span>
                      )}
                      {mode === "birthday" && !c.isBirthdayToday && (
                        <span className="ms-1 text-[#C67D3B] font-bold">
                          •{" "}
                          {isAr
                            ? `بعد ${c.daysUntilBirthday} يوم`
                            : `in ${c.daysUntilBirthday}d`}
                        </span>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openWhatsappForClient(c)}
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-black transition ${
                      isSent
                        ? "bg-emerald-700 text-white"
                        : "bg-[#25D366] text-white hover:brightness-95"
                    }`}
                  >
                    {isSent ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>{isAr ? "تم" : "Sent"}</span>
                      </>
                    ) : (
                      <>
                        <MessageCircle className="h-3 w-3" />
                        <span>{isAr ? "واتساب" : "Send"}</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
