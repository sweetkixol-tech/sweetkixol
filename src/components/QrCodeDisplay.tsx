"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Maximize2, Share2, X } from "lucide-react";

interface QrCodeDisplayProps {
  memberCode: string;
  customerName: string;
  isAr: boolean;
}

export function QrCodeDisplay({
  memberCode,
  customerName,
  isAr,
}: QrCodeDisplayProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const barcodeSvgRef = useRef<SVGSVGElement | null>(null);
  const fullscreenBarcodeRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && "share" in navigator);
  }, []);

  // Generate high-contrast pure black/white QR with proper ISO quiet zone (margin: 3)
  // Using Error Correction "M" keeps modules larger & 3x faster to scan in night outdoor lighting!
  useEffect(() => {
    let active = true;

    import("qrcode")
      .then((QRCode) =>
        QRCode.default.toDataURL(memberCode, {
          width: 480,
          margin: 3,
          color: {
            dark: "#000000",
            light: "#FFFFFF",
          },
          errorCorrectionLevel: "M",
        })
      )
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});

    import("jsbarcode")
      .then((mod) => {
        if (!active || !barcodeSvgRef.current) return;
        mod.default(barcodeSvgRef.current, memberCode, {
          format: "CODE128",
          lineColor: "#000000",
          background: "#FFFFFF",
          width: 1.85,
          height: 46,
          displayValue: true,
          fontSize: 13,
          fontOptions: "bold",
          margin: 8,
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [memberCode]);

  // Render fullscreen 1D barcode + keep phone screen awake while showing fullscreen QR
  useEffect(() => {
    if (!fullscreen) return;
    let active = true;
    let wakeLock: { release: () => Promise<void> } | null = null;

    import("jsbarcode")
      .then((mod) => {
        if (!active || !fullscreenBarcodeRef.current) return;
        mod.default(fullscreenBarcodeRef.current, memberCode, {
          format: "CODE128",
          lineColor: "#000000",
          background: "#FFFFFF",
          width: 2.1,
          height: 54,
          displayValue: false,
          margin: 6,
        });
      })
      .catch(() => {});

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

    return () => {
      active = false;
      wakeLock?.release().catch(() => {});
    };
  }, [fullscreen, memberCode]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(memberCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const buildPassBlob = async (): Promise<Blob | null> => {
    if (!qrDataUrl) return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1440;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Warm Espresso Card Background
    ctx.fillStyle = "#332300";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Inner Cream Card
    ctx.fillStyle = "#FFF6E9";
    ctx.beginPath();
    ctx.roundRect(56, 56, 968, 1328, 48);
    ctx.fill();

    // Load actual Kixol Logo cleanly
    const logoImg = new Image();
    logoImg.src = "/images/kixol-logo.png";
    await new Promise((resolve) => {
      logoImg.onload = resolve;
      logoImg.onerror = resolve;
    });
    if (logoImg.naturalWidth > 0) {
      const logoSize = 150;
      ctx.drawImage(logoImg, (canvas.width - logoSize) / 2, 92, logoSize, logoSize);
    } else {
      ctx.fillStyle = "#632713";
      ctx.textAlign = "center";
      ctx.font = "900 76px sans-serif";
      ctx.fillText("kixol", 540, 185);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#C67D3B";
    ctx.font = "800 28px Cairo, sans-serif";
    ctx.fillText(
      isAr ? "بطاقة نادي ولاء SWEET KIXOL" : "SWEET KIXOL LOYALTY PASS",
      540,
      276
    );

    // Customer name (auto-fit font for long names)
    ctx.fillStyle = "#332300";
    const nameFontSize = customerName.length > 22 ? 38 : 48;
    ctx.font = `900 ${nameFontSize}px Cairo, sans-serif`;
    ctx.fillText(customerName, 540, 354, 860);

    // Pure White High-Contrast QR Container
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#EAD8C5";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(210, 405, 660, 660, 40);
    ctx.fill();
    ctx.stroke();

    // Draw pure-black QR image
    const qrImg = new Image();
    qrImg.src = qrDataUrl;
    await new Promise((resolve) => {
      qrImg.onload = resolve;
      qrImg.onerror = resolve;
    });
    ctx.drawImage(qrImg, 250, 445, 580, 580);

    // Member Code Pill
    ctx.fillStyle = "#332300";
    ctx.beginPath();
    ctx.roundRect(300, 1106, 480, 86, 43);
    ctx.fill();

    ctx.fillStyle = "#FDD6B7";
    ctx.font = "900 46px monospace";
    ctx.fillText(memberCode, 540, 1165);

    // Bilingual Perks Footer
    ctx.fillStyle = "#632713";
    ctx.font = "800 28px Cairo, sans-serif";
    ctx.fillText(
      isAr
        ? "٩ مشتريات = ١ كيك مجاناً 🎁  •  خصم ٥٠٪ يوم عيد ميلادك 🎂"
        : "9 Purchases = 1 FREE Cake 🎁  •  50% OFF on Your Birthday 🎂",
      540,
      1262,
      880
    );

    ctx.fillStyle = "#7D5540";
    ctx.font = "700 24px Cairo, sans-serif";
    ctx.fillText(
      isAr
        ? "مجاز مول، ٦ أكتوبر • ورّي البار كود للكاشير في كل زيارة"
        : "Majaz Mall, 6th of October • Show to staff on every visit",
      540,
      1316,
      880
    );

    return new Promise((resolve) =>
      canvas.toBlob((blob) => resolve(blob), "image/png", 1)
    );
  };

  const handleSaveOrSharePass = async (preferShare = false) => {
    if (!qrDataUrl || saving) return;
    setSaving(true);
    try {
      const blob = await buildPassBlob();
      if (!blob) return;
      const filename = `Kixol-Loyalty-${memberCode}.png`;

      if (preferShare && typeof navigator !== "undefined" && navigator.share) {
        const file = new File([blob], filename, { type: "image/png" });
        const navWithCanShare = navigator as Navigator & {
          canShare?: (data: { files: File[] }) => boolean;
        };
        if (navWithCanShare.canShare?.({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `Kixol Pass • ${memberCode}`,
          });
          return;
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = filename;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      // User dismissed native share sheet
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex flex-col items-center rounded-3xl bg-white p-5 text-[#332300] shadow-inner">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR Code ${memberCode}`}
            className="h-52 w-52 sm:h-56 sm:w-56 rounded-2xl border border-[#EAD8C5] bg-white p-1"
          />
        ) : (
          <div className="flex h-52 w-52 items-center justify-center rounded-2xl bg-[#FFF6E9] text-xs font-bold text-[#7D5540]">
            {isAr ? "جاري إنشاء البار كود..." : "Generating QR..."}
          </div>
        )}

        {/* Scannable 1D Barcode Strip (Pure Black for Laser + Camera Scanners) */}
        <div className="mt-2.5 w-full flex justify-center overflow-hidden">
          <svg ref={barcodeSvgRef} className="max-w-full h-auto" />
        </div>

        {/* One-tap Copy Code */}
        <button
          type="button"
          onClick={handleCopyCode}
          className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#FFF6E9] border border-[#EAD8C5] px-3 py-1 text-[11px] font-black text-[#632713] hover:border-[#632713] transition"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-700" />
              <span className="text-emerald-700">
                {isAr ? "تم نسخ الكود!" : "Code Copied!"}
              </span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 text-[#C67D3B]" />
              <span className="font-mono" dir="ltr">
                {memberCode}
              </span>
            </>
          )}
        </button>

        <div className="mt-3 flex w-full gap-2">
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#632713] px-3 py-2.5 text-xs font-extrabold text-[#FFF6E9] transition hover:bg-[#491B0C]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>{isAr ? "تكبير للمسح" : "Fullscreen"}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveOrSharePass(false)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#EAD8C5] bg-[#FFF6E9] px-3 py-2.5 text-xs font-extrabold text-[#632713] transition hover:border-[#632713] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isAr ? "حفظ كصورة" : "Save Pass"}</span>
          </button>
          {canShare && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveOrSharePass(true)}
              aria-label={isAr ? "مشاركة البطاقة" : "Share Pass"}
              title={isAr ? "حفظ / مشاركة على الموبايل" : "Save / Share on Phone"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EAD8C5] bg-[#FFF6E9] text-[#632713] transition hover:border-[#632713]"
            >
              <Share2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* High-Brightness Fullscreen Scan Modal (Pure White + Wake Lock) */}
      {fullscreen && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white p-6 text-center">
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            aria-label="Close fullscreen QR"
            className="absolute top-5 end-5 flex h-11 w-11 items-center justify-center rounded-full bg-[#632713] text-[#FFF6E9]"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src="/images/kixol-logo.png"
            alt="Kixol"
            className="h-14 w-auto object-contain mb-2"
          />
          <p className="text-lg font-black text-[#632713]">{customerName}</p>
          <p className="text-xs font-bold text-[#7D5540] mb-4">
            {isAr
              ? "وجّه الشاشة لماسح الكاشير لتسجيل عملية الشراء (الشاشة مضيئة تلقائياً)"
              : "Show this screen to Kixol staff to log your purchase"}
          </p>
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt={memberCode}
              className="h-72 w-72 sm:h-80 sm:w-80 rounded-3xl border-2 border-black/10 bg-white p-2"
            />
          )}
          <div className="mt-2 flex justify-center">
            <svg ref={fullscreenBarcodeRef} className="max-w-[280px] h-auto" />
          </div>
          <p
            dir="ltr"
            className="mt-2 font-mono text-2xl font-black tracking-widest text-black"
          >
            {memberCode}
          </p>
        </div>
      )}
    </>
  );
}
