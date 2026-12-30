"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Ban,
  Camera,
  Check,
  Layers,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { ItemLayersVisual } from "./ItemLayersVisual";
import { BRAND, EXTRA_TOPPING_LAYER_MAP, hasRealProductPhoto } from "@/lib/menu";
import type { ProductItem, SizeId } from "@/lib/types";

interface ProductQuickSheetProps {
  product: ProductItem | null;
  initialSize: SizeId;
  onClose: () => void;
}

export function ProductQuickSheet({
  product,
  initialSize,
  onClose,
}: ProductQuickSheetProps) {
  const { lang, extraToppings, addToCart } = useApp();
  const isAr = lang === "ar";

  const [size, setSize] = useState<SizeId>(initialSize);
  const [quantity, setQuantity] = useState(1);
  const [visualMode, setVisualMode] = useState<"layers" | "photo">("layers");
  const [selectedExtras, setSelectedExtras] = useState<Record<string, number>>(
    {}
  );

  useEffect(() => {
    setSize(initialSize);
    setQuantity(1);
    const hasPhoto = hasRealProductPhoto(product);
    setVisualMode(hasPhoto && product?.defaultView === "photo" ? "photo" : "layers");
    setSelectedExtras({});
  }, [product, initialSize]);

  if (!product) return null;

  const hasPhoto = hasRealProductPhoto(product);
  const isOutOfStock = Boolean(product.isOutOfStock);

  const basePrice =
    size === "small" ? product.smallPrice : product.mediumPrice;

  const quickExtras = extraToppings.slice(0, 8);

  const extrasList = quickExtras
    .filter((ex) => (selectedExtras[ex.id] || 0) > 0)
    .map((ex) => ({
      id: ex.id,
      nameEn: ex.nameEn,
      nameAr: ex.nameAr,
      price: ex.price,
      quantity: selectedExtras[ex.id],
    }));

  // Map selected extra toppings to their real transparent PNG cutouts so they drop onto the stack live!
  const extraLayerImages = extrasList
    .map((ex) => EXTRA_TOPPING_LAYER_MAP[ex.id])
    .filter(Boolean);

  const extrasPerUnit = extrasList.reduce(
    (sum, ex) => sum + ex.price * ex.quantity,
    0
  );
  const lineTotal = (basePrice + extrasPerUnit) * quantity;

  const toggleExtra = (id: string) => {
    setSelectedExtras((prev) => {
      if (prev[id]) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      setVisualMode("layers");
      return { ...prev, [id]: 1 };
    });
  };

  const handleAdd = (openDrawer: boolean) => {
    if (isOutOfStock) return;
    addToCart(product, size, extrasList, { quantity, openDrawer });
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#332300]/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 70, opacity: 0.85, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[2rem] sm:rounded-[2rem] border border-[#EAD8C5] bg-[#FFF6E9] shadow-2xl"
      >
        {/* Drag Handle (Mobile) */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <span className="h-1.5 w-12 rounded-full bg-[#D9BEA4]" />
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 end-4 z-50 flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF6E9]/95 text-[#632713] shadow border border-[#EAD8C5] hover:bg-[#632713] hover:text-[#FFF6E9]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Interactive Animated Exploded Layers Stage / Cup Photo Header */}
          <div className="relative h-72 sm:h-[340px] w-full bg-[#F7E7D4]">
            <AnimatePresence mode="wait">
              {visualMode === "layers" || !hasPhoto ? (
                <motion.div
                  key="sheet-layers"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full w-full"
                >
                  <ItemLayersVisual
                    product={product}
                    isAr={isAr}
                    expanded
                    compact={false}
                    showLabels
                    extraLayerImages={extraLayerImages}
                  />
                </motion.div>
              ) : (
                <motion.img
                  key="sheet-photo"
                  src={product.image}
                  alt={isAr ? product.nameAr : product.nameEn}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full w-full object-cover"
                />
              )}
            </AnimatePresence>

            {/* Switcher Pill inside Sheet — ONLY shown when a real static photo has been uploaded */}
            {hasPhoto && (
              <div className="absolute bottom-3 start-4 z-50 inline-flex rounded-full border border-[#EAD8C5] bg-[#FFFBF4]/95 p-0.5 shadow-sm">
                <button
                  type="button"
                  onClick={() => setVisualMode("layers")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                    visualMode === "layers"
                      ? "bg-[#332300] text-[#FDD6B7]"
                      : "text-[#632713]"
                  }`}
                >
                  <Layers className="h-3 w-3" />
                  <span>{isAr ? "الطبقات المتحركة" : "Exploded Layers"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisualMode("photo")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                    visualMode === "photo"
                      ? "bg-[#332300] text-[#FDD6B7]"
                      : "text-[#632713]"
                  }`}
                >
                  <Camera className="h-3 w-3" />
                  <span>{isAr ? "صورة العلبة" : "Cup Photo"}</span>
                </button>
              </div>
            )}
          </div>

          <div className="p-5 space-y-5">
            {isOutOfStock && (
              <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-extrabold text-amber-950">
                <Ban className="h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  {isAr
                    ? "هذا الصنف نفذت كميته مؤقتاً — سيعود قريباً في فرع مجاز مول!"
                    : "This flavor is temporarily out of stock — back soon at Majaz Mall!"}
                </span>
              </div>
            )}
            {/* Title & Description */}
            <div>
              <p className="text-xs font-extrabold text-[#C67D3B]">
                {isAr ? product.toppingAr : product.toppingEn}
              </p>
              <h3 className="mt-0.5 text-xl font-black text-[#632713]">
                {isAr ? product.nameAr : product.nameEn}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#7D5540]">
                {isAr ? product.descriptionAr : product.descriptionEn}
              </p>
            </div>

            {/* Choose Size */}
            <div>
              <p className="mb-2 text-xs font-extrabold text-[#632713]">
                {isAr ? "١. اختر الحجم:" : "1. Choose Size:"}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {(["small", "medium"] as const).map((sz) => {
                  const active = size === sz;
                  const price =
                    sz === "small" ? product.smallPrice : product.mediumPrice;
                  return (
                    <motion.button
                      key={sz}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setSize(sz)}
                      className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-start transition ${
                        active
                          ? "border-[#632713] bg-[#632713] text-[#FFF6E9]"
                          : "border-[#EAD8C5] bg-[#FFFBF4] text-[#632713]"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-extrabold">
                          {sz === "small"
                            ? isAr
                              ? "صغير Small"
                              : "Small"
                            : isAr
                              ? "وسط Medium"
                              : "Medium"}
                        </p>
                        <p className="text-[11px] opacity-80">
                          {sz === "small"
                            ? isAr
                              ? "فرد واحد"
                              : "Solo treat"
                            : isAr
                              ? "حجم أكبر"
                              : "Generous cup"}
                        </p>
                      </div>
                      <span className="text-sm font-black">
                        {price} {isAr ? "ج.م" : "EGP"}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Optional Extra Toppings (Drops live onto the animated layer stack!) */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-extrabold text-[#632713]">
                  {isAr
                    ? "٢. زوّد طبقة إكسترا (بتنزل مباشرة فوق الطبقات!):"
                    : "2. Drop Extra Topping Layers (Live Preview!):"}
                </p>
                {extrasList.length > 0 && (
                  <span className="text-[11px] font-black text-[#C67D3B]">
                    +{extrasPerUnit} {isAr ? "ج.م" : "EGP"}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {quickExtras.map((extra) => {
                  const active = Boolean(selectedExtras[extra.id]);
                  const extraOut = Boolean(extra.isOutOfStock);
                  return (
                    <motion.button
                      key={extra.id}
                      type="button"
                      disabled={extraOut || isOutOfStock}
                      whileTap={extraOut || isOutOfStock ? undefined : { scale: 0.95 }}
                      onClick={() => !extraOut && toggleExtra(extra.id)}
                      className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-start text-xs font-bold transition ${
                        extraOut
                          ? "border-dashed border-[#D9BEA4] bg-[#FFF6E9]/60 text-[#7D5540]/60 cursor-not-allowed"
                          : active
                            ? "border-[#632713] bg-[#FDD6B7]/55 text-[#632713] shadow-xs"
                            : "border-[#EAD8C5] bg-white text-[#632713]"
                      }`}
                    >
                      <span className="line-clamp-1">
                        {isAr
                          ? extra.nameAr.replace("إكسترا ", "")
                          : extra.nameEn.replace("Extra ", "")}
                      </span>
                      <span className="shrink-0 flex items-center gap-1 font-black text-[#C67D3B]">
                        {extraOut ? (
                          <span className="text-[10px] text-[#7D5540]">
                            {isAr ? "نفذ" : "Out"}
                          </span>
                        ) : active ? (
                          <Check className="h-3.5 w-3.5 text-[#632713]" />
                        ) : (
                          `+${extra.price}`
                        )}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Loyalty motivation micro-note */}
            <div className="flex items-center gap-2 rounded-2xl bg-[#332300] px-3.5 py-2.5 text-[11px] font-bold text-[#FDD6B7]">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>
                {isAr
                  ? "لا تنسَ مسح بار كود الولاء عند الاستلام لتجميع ٩ أختام والحصول على الـ ١٠ مجاناً!"
                  : "Show your Loyalty QR at pickup to collect stamps toward 9+1 FREE!"}
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Bottom CTA */}
        <div className="border-t border-[#EAD8C5] bg-[#FFFBF4] px-5 py-3.5">
          {isOutOfStock ? (
            <button
              type="button"
              disabled
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-dashed border-[#C67D3B]/60 bg-[#FFF6E9] px-4 text-sm font-black text-[#7D5540] cursor-not-allowed"
            >
              <Ban className="h-4 w-4 text-[#C67D3B]" />
              <span>{isAr ? "نفذت الكمية مؤقتاً" : "Currently Out of Stock"}</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <div className="inline-flex h-12 items-center gap-2.5 rounded-full border border-[#EAD8C5] bg-white px-3">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-1 text-[#632713]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-5 text-center text-sm font-black text-[#632713]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(15, q + 1))}
                  className="p-1 text-[#632713]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => handleAdd(false)}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#632713] px-4 text-sm font-black text-[#FFF6E9] shadow-md transition hover:bg-[#491B0C]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>
                  {isAr
                    ? `أضف للحجز • ${lineTotal} ${BRAND.currencyAr}`
                    : `Add to Order • ${lineTotal} ${BRAND.currency}`}
                </span>
              </motion.button>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
