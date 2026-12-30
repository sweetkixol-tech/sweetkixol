"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, ImageUp, ScanLine } from "lucide-react";

interface QrCameraScannerProps {
  onScan: (decodedText: string) => void;
  isAr: boolean;
}

function playScanBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(980, ctx.currentTime);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    setTimeout(() => ctx.close().catch(() => {}), 300);
  } catch {
    // Ignore audio context autoplay restriction
  }
  try {
    navigator.vibrate?.(70);
  } catch {
    // Ignore unsupported vibration
  }
}

function extractCustomerCode(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/KXL-[A-Z0-9]{4,12}/i);
  if (match) return match[0].toUpperCase();
  return trimmed;
}

export function QrCameraScanner({ onScan, isAr }: QrCameraScannerProps) {
  const [active, setActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [scanFlash, setScanFlash] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({
    code: "",
    at: 0,
  });

  const handleDecoded = (rawText: string) => {
    const cleaned = extractCustomerCode(rawText);
    const now = Date.now();
    if (
      cleaned === lastScannedRef.current.code &&
      now - lastScannedRef.current.at < 2500
    ) {
      return;
    }
    lastScannedRef.current = { code: cleaned, at: now };
    playScanBeep();
    setScanFlash(true);
    setTimeout(() => setScanFlash(false), 550);
    onScan(cleaned);
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // Ignore stop errors if already stopped
      }
      scannerRef.current = null;
    }
    setActive(false);
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError("");
    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import(
        "html5-qrcode"
      );
      setActive(true);

      // Give React a frame to mount the video container
      await new Promise((r) => setTimeout(r, 90));

      const scanner = new Html5Qrcode("kixol-qr-reader", {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.CODE_128,
        ],
        verbose: false,
      });
      scannerRef.current = scanner;

      const scanConfig = {
        fps: 12,
        qrbox: { width: 240, height: 240 },
        aspectRatio: 1,
      };

      try {
        await scanner.start(
          { facingMode: "environment" },
          scanConfig,
          (decodedText) => handleDecoded(decodedText),
          () => {}
        );
      } catch {
        // Fallback for laptops/iPads without rear facingMode support
        const cameras = await Html5Qrcode.getCameras();
        if (!cameras || cameras.length === 0) {
          throw new Error("No camera detected");
        }
        const preferred =
          cameras.find((c) => /back|rear|environment/i.test(c.label)) ||
          cameras[0];
        await scanner.start(
          preferred.id,
          scanConfig,
          (decodedText) => handleDecoded(decodedText),
          () => {}
        );
      }
    } catch {
      setActive(false);
      setCameraError(
        isAr
          ? "تعذر فتح الكاميرا (تأكد من السماح بالكاميرا وفتح الموقع عبر HTTPS، أو استخدم «مسح من صورة» أو البحث اليدوي)."
          : "Camera unavailable (allow camera permission on HTTPS, or use 'Scan Image' or manual lookup below)."
      );
    }
  };

  const handleScanImageFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError("");
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const fileScanner = new Html5Qrcode("kixol-qr-file-probe", {
        verbose: false,
      });
      const decoded = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      handleDecoded(decoded);
    } catch {
      setCameraError(
        isAr
          ? "لم نتمكن من قراءة بار كود واضح في هذه الصورة — جرب صورة أوضح أو اكتب الكود يدوياً."
          : "Could not detect a clear QR/barcode in that photo — try a clearer image or manual lookup."
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <ScanLine className="h-5 w-5 text-[#C67D3B]" />
          <h3 className="text-sm font-black text-[#632713]">
            {isAr
              ? "ماسح الكاميرا السريع (QR / Barcode)"
              : "Fast Camera QR / Barcode Scanner"}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleScanImageFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-full border border-[#EAD8C5] bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#632713] hover:border-[#632713]"
          >
            <ImageUp className="h-3.5 w-3.5" />
            <span>{isAr ? "من صورة" : "Image"}</span>
          </button>

          {active ? (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-extrabold text-white"
            >
              <CameraOff className="h-3.5 w-3.5" />
              <span>{isAr ? "إيقاف" : "Stop"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#632713] px-4 py-1.5 text-xs font-extrabold text-[#FFF6E9] hover:bg-[#491B0C]"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{isAr ? "فتح الكاميرا" : "Start Camera"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Hidden probe container for file QR decoding */}
      <div id="kixol-qr-file-probe" className="hidden" />

      {active ? (
        <div
          className={`relative overflow-hidden rounded-2xl border-2 bg-black transition-colors ${
            scanFlash ? "border-emerald-500 ring-4 ring-emerald-400/40" : "border-[#632713]"
          }`}
        >
          <div id="kixol-qr-reader" className="w-full min-h-[260px]" />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D9BEA4] bg-[#FFF6E9] py-9 px-4 text-center">
          <Camera className="h-10 w-10 text-[#C67D3B]" />
          <p className="mt-2.5 text-xs font-bold text-[#632713]">
            {isAr
              ? "اضغط «فتح الكاميرا» لمسح بار كود العميل (يدعم QR و 1D Barcode + صوت تأكيد فوري)"
              : "Tap 'Start Camera' to scan customer QR or 1D Barcode with instant beep feedback"}
          </p>
        </div>
      )}

      {cameraError && (
        <p className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-900">
          {cameraError}
        </p>
      )}
    </div>
  );
}
