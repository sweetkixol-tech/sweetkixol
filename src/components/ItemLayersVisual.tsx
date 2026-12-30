"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LAYER_IMAGES } from "@/lib/menu";
import type { ProductItem } from "@/lib/types";

interface ItemLayersVisualProps {
  product: ProductItem;
  isAr: boolean;
  expanded?: boolean;
  compact?: boolean;
  extraLayerImages?: string[];
  showLabels?: boolean;
}

const SILKY_SPRING = {
  type: "spring" as const,
  stiffness: 120,
  damping: 20,
  mass: 0.6,
};

export function ItemLayersVisual({
  product,
  isAr,
  expanded = false,
  compact = true,
  extraLayerImages = [],
  showLabels = false,
}: ItemLayersVisualProps) {
  const underToppingImg = product.underToppingLayerImage;
  const toppingImg = product.toppingLayerImage;
  const hasUnderTopping = Boolean(underToppingImg);
  const hasToppingCrown = Boolean(toppingImg);

  // Authentic Kixol anatomy:
  // 3 repeating tiers of [Loose Biscuit Powder -> Whole Light-Brown Biscuit -> Loose Biscuit Powder -> Fluffy Cheesecake Cream]
  // + Coarsely Cracked Brown Coffee Joy Biscuits
  // + Optional Liquid Belgian Chocolate Sauce (under KitKat / Kinder Bueno bars!)
  // + Optional Rectangular Liquid Sauce / Bar Topping Crown
  const u = compact ? (expanded ? 1.1 : 1) : expanded ? 1.06 : 0.96;
  const centerShift = hasToppingCrown
    ? hasUnderTopping
      ? compact
        ? 10
        : 14
      : 0
    : compact
      ? 10
      : 14;

  const yTier1 = (compact ? 45 : 64) * u + centerShift;
  const yTier2 = (compact ? 17 : 25) * u + centerShift;
  const yTier3 = (compact ? -11 : -14) * u + centerShift;
  const yCoffeeJoy = (compact ? -37 : -49) * u + centerShift;
  const yUnderTopping = (compact ? -51 : -67) * u + centerShift;
  const yTopping = hasUnderTopping
    ? (compact ? -72 : -94) * u + centerShift
    : (compact ? -57 : -76) * u;

  const subGap = compact ? (expanded ? 6.2 : 5) : expanded ? 7.8 : 6.5;

  const widthTier = compact ? "w-[64%]" : "w-[55%] sm:w-[50%]";
  const widthUnderTopping = compact ? "w-[66%]" : "w-[57%] sm:w-[52%]";
  const widthTop = hasUnderTopping
    ? compact
      ? "w-[54%]"
      : "w-[45%] sm:w-[41%]"
    : compact
      ? "w-[64%]"
      : "w-[55%] sm:w-[50%]";

  const imgLoading = compact ? "lazy" : "eager";

  const tiers = [
    { id: "tier-1", centerY: yTier1, zBase: 10, floatClass: "kixol-float-a" },
    { id: "tier-2", centerY: yTier2, zBase: 20, floatClass: "kixol-float-b" },
    { id: "tier-3", centerY: yTier3, zBase: 30, floatClass: "kixol-float-a" },
  ];

  return (
    <div className="relative isolate flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#FFF9F0] via-[#F7E7D4] to-[#EED5BA] select-none">
      {/* Subtle Kixol brand watermark behind every product stage */}
      <img
        src="/images/kixol-logo.png"
        alt=""
        aria-hidden="true"
        loading={imgLoading}
        decoding="async"
        className="pointer-events-none absolute top-1/2 start-1/2 -translate-x-1/2 -translate-y-1/2 w-[78%] opacity-[0.06] mix-blend-multiply"
      />

      {/* Soft warm spotlight radial */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.65)_0%,rgba(253,214,183,0.12)_55%,transparent_78%)]" />

      {/* Natural soft cocoa contact shadow */}
      <motion.div
        animate={{
          scale: expanded ? 0.88 : 1,
          opacity: expanded ? 0.22 : 0.3,
        }}
        transition={SILKY_SPRING}
        className="pointer-events-none absolute bottom-[8%] h-4 w-[56%] rounded-full bg-[#632713] blur-md"
      />

      {/* 3 REPEATING TIERS: Consolidated single drop-shadow per tier + pure CSS float for 60fps mobile */}
      {tiers.map((tier) => (
        <motion.div
          key={tier.id}
          animate={{ y: tier.centerY }}
          transition={SILKY_SPRING}
          style={{ zIndex: tier.zBase }}
          className={`absolute ${widthTier} flex items-center justify-center`}
        >
          <div
            className={`relative flex w-full items-center justify-center drop-shadow-[0_6px_8px_rgba(99,39,19,0.22)] ${tier.floatClass}`}
          >
            {/* Sub-layer 1: Loose Biscuit Powder BELOW whole biscuit */}
            <img
              src={LAYER_IMAGES.biscuitPowder}
              alt="Loose biscuit powder below"
              loading={imgLoading}
              decoding="async"
              style={{
                transform: `translate3d(0, ${subGap * 1.95}px, 0)`,
                transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="absolute w-full h-auto z-[1]"
            />
            {/* Sub-layer 2: Whole Lighter-Brown Biscuits */}
            <img
              src={LAYER_IMAGES.darkWholeBiscuit}
              alt="Whole light brown biscuits"
              loading={imgLoading}
              decoding="async"
              style={{
                transform: `translate3d(0, ${subGap * 1.1}px, 0)`,
                transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="absolute w-[92%] h-auto z-[2]"
            />
            {/* Sub-layer 3: Loose Biscuit Powder ABOVE whole biscuit */}
            <img
              src={LAYER_IMAGES.biscuitPowder}
              alt="Loose biscuit powder above"
              loading={imgLoading}
              decoding="async"
              style={{
                transform: `translate3d(0, ${subGap * 0.22}px, 0) scaleX(-1)`,
                transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="absolute w-full h-auto z-[3]"
            />
            {/* Sub-layer 4: Ultra-Fluffy Whipped Cheesecake Cream */}
            <img
              src={LAYER_IMAGES.cheesecakeCream}
              alt="Fluffy whipped cheesecake cream"
              loading={imgLoading}
              decoding="async"
              style={{
                transform: `translate3d(0, ${-subGap * 1.05}px, 0)`,
                transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="relative w-full h-auto z-[4]"
            />
          </div>
        </motion.div>
      ))}

      {/* LAYER 13: Coarsely Cracked Brown Coffee Joy Biscuits */}
      <motion.div
        animate={{ y: yCoffeeJoy }}
        transition={SILKY_SPRING}
        style={{ zIndex: 40 }}
        className={`absolute ${widthTier} flex items-center justify-center`}
      >
        <img
          src={LAYER_IMAGES.coffeeJoyCracked}
          alt="Cracked Coffee Joy biscuits"
          loading={imgLoading}
          decoding="async"
          className="w-full h-auto drop-shadow-[0_8px_10px_rgba(99,39,19,0.26)] kixol-float-c"
        />
      </motion.div>

      {/* LAYER 13.5: Liquid Belgian Chocolate Base underneath KitKat & Kinder Bueno bars */}
      {hasUnderTopping && underToppingImg && (
        <motion.div
          animate={{ y: yUnderTopping }}
          transition={SILKY_SPRING}
          style={{ zIndex: 43 }}
          className={`absolute ${widthUnderTopping} flex items-center justify-center`}
        >
          <img
            src={underToppingImg}
            alt="Liquid Belgian Chocolate Base"
            loading={imgLoading}
            decoding="async"
            className="w-full h-auto drop-shadow-[0_8px_10px_rgba(99,39,19,0.26)] kixol-float-b"
          />
        </motion.div>
      )}

      {/* LAYER 14: Rectangular Liquid Sauce / Bar Topping Crown */}
      {hasToppingCrown && toppingImg && (
        <motion.div
          animate={{ y: yTopping }}
          transition={SILKY_SPRING}
          style={{ zIndex: 45 }}
          className={`absolute ${widthTop} flex items-center justify-center`}
        >
          <img
            src={toppingImg}
            alt={product.toppingEn}
            loading={imgLoading}
            decoding="async"
            className="w-full h-auto drop-shadow-[0_10px_14px_rgba(99,39,19,0.28)] kixol-float-c"
          />
        </motion.div>
      )}

      {/* LIVE DROPPING BONUS EXTRA LAYERS (Inside ProductQuickSheet!) */}
      <AnimatePresence>
        {extraLayerImages.map((imgSrc, idx) => (
          <motion.div
            key={`${imgSrc}-${idx}`}
            initial={{ opacity: 0, y: -130, scale: 0.78, rotate: -4 }}
            animate={{
              opacity: 1,
              y: (hasToppingCrown ? yTopping - 18 : yCoffeeJoy - 24) - idx * 12,
              scale: 0.88,
              rotate: idx % 2 === 0 ? 1.5 : -1.5,
            }}
            exit={{ opacity: 0, y: -95, scale: 0.75 }}
            transition={{ type: "spring", stiffness: 170, damping: 18 }}
            style={{ zIndex: 55 + idx }}
            className="absolute w-[52%] sm:w-[46%] flex items-center justify-center pointer-events-none"
          >
            <img
              src={imgSrc}
              alt="Added Extra Topping"
              decoding="async"
              className="w-full h-auto drop-shadow-[0_10px_14px_rgba(99,39,19,0.3)]"
            />
          </motion.div>
        ))}
      </AnimatePresence>

      {/* DEDICATED TOP-LEVEL LABELS OVERLAY (Always above ALL cake tiers!) */}
      {showLabels && (
        <div className="pointer-events-none absolute inset-0 z-[80]">
          {hasToppingCrown && extraLayerImages.length === 0 && (
            <span
              className={`absolute ${
                compact ? "top-[10%] start-2" : "top-[9%] start-3"
              } rounded-full bg-[#632713] px-2.5 py-0.5 text-[9px] sm:text-[10.5px] font-black text-[#FFF6E9] shadow-md`}
            >
              {isAr ? product.toppingAr : product.toppingEn}
            </span>
          )}

          <span
            className={`absolute ${
              compact ? "top-[31%] end-2" : "top-[32%] end-3"
            } rounded-full bg-[#332300] px-2.5 py-0.5 text-[9px] sm:text-[10.5px] font-black text-[#FDD6B7] shadow-md`}
          >
            {isAr ? "كوفي جوي مكسر" : "Cracked Coffee Joy"}
          </span>

          <span
            className={`absolute ${
              compact ? "top-[51%] start-2" : "top-[52%] start-3"
            } rounded-full border border-[#EAD8C5] bg-[#FFFBF4]/95 px-2.5 py-0.5 text-[9px] sm:text-[10.5px] font-black text-[#632713] shadow-sm`}
          >
            {isAr ? "كريمة فلافي ×٣" : "Fluffy Cream ×3"}
          </span>

          <span
            className={`absolute ${
              compact ? "top-[72%] end-2" : "top-[74%] end-3"
            } rounded-full border border-[#EAD8C5] bg-[#FFFBF4]/95 px-2.5 py-0.5 text-[9px] sm:text-[10.5px] font-black text-[#632713] shadow-sm`}
          >
            {isAr ? "باودر + بسكوت سليم + باودر" : "Powder + Biscuit + Powder"}
          </span>
        </div>
      )}
    </div>
  );
}
