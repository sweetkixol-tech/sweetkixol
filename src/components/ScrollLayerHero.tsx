"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  MotionValue,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowDown,
  Check,
  Clock,
  MapPin,
  Plus,
  QrCode,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { BRAND, LAYER_IMAGES, PRODUCTS } from "@/lib/menu";

interface HeroLayerSpec {
  id: string;
  src: string;
  alt: string;
  zIndex: number;
  widthClass: string;
  startY: number;
  endY: number;
  startRotate: number;
  cascadeStart: number;
  cascadeEnd: number;
  flipX?: boolean;
  isCrown?: boolean;
  isUnderCrown?: boolean;
}

// Fallback flavors if catalog hasn't finished hydrating
const DEFAULT_HERO_FLAVORS = PRODUCTS.filter((p) => Boolean(p.toppingLayerImage));

function buildHeroLayers(
  crownImg: string,
  underCrownImg?: string
): HeroLayerSpec[] {
  const baseLayers: HeroLayerSpec[] = [
    // TIER 1 (الدور الأول)
    {
      id: "t1-powder-1",
      src: LAYER_IMAGES.biscuitPowder,
      alt: "Tier 1 Bottom Biscuit Powder",
      zIndex: 1,
      widthClass: "w-[74%]",
      startY: 162,
      endY: 94,
      startRotate: 0.7,
      cascadeStart: 0.0,
      cascadeEnd: 0.56,
    },
    {
      id: "t1-whole",
      src: LAYER_IMAGES.darkWholeBiscuit,
      alt: "Tier 1 Whole Light Brown Biscuit",
      zIndex: 2,
      widthClass: "w-[68%]",
      startY: 141,
      endY: 83,
      startRotate: -0.9,
      cascadeStart: 0.02,
      cascadeEnd: 0.58,
    },
    {
      id: "t1-powder-2",
      src: LAYER_IMAGES.biscuitPowder,
      alt: "Tier 1 Top Biscuit Powder",
      zIndex: 3,
      widthClass: "w-[74%]",
      startY: 121,
      endY: 73,
      startRotate: 0.8,
      cascadeStart: 0.04,
      cascadeEnd: 0.6,
      flipX: true,
    },
    {
      id: "t1-cream",
      src: LAYER_IMAGES.cheesecakeCream,
      alt: "Tier 1 Fluffy Cheesecake Cream",
      zIndex: 4,
      widthClass: "w-[75%]",
      startY: 92,
      endY: 55,
      startRotate: -1.0,
      cascadeStart: 0.06,
      cascadeEnd: 0.63,
    },

    // TIER 2 (الدور الثاني)
    {
      id: "t2-powder-1",
      src: LAYER_IMAGES.biscuitPowder,
      alt: "Tier 2 Bottom Biscuit Powder",
      zIndex: 5,
      widthClass: "w-[74%]",
      startY: 58,
      endY: 37,
      startRotate: 0.7,
      cascadeStart: 0.1,
      cascadeEnd: 0.68,
    },
    {
      id: "t2-whole",
      src: LAYER_IMAGES.darkWholeBiscuit,
      alt: "Tier 2 Whole Light Brown Biscuit",
      zIndex: 6,
      widthClass: "w-[68%]",
      startY: 37,
      endY: 26,
      startRotate: -0.9,
      cascadeStart: 0.12,
      cascadeEnd: 0.7,
    },
    {
      id: "t2-powder-2",
      src: LAYER_IMAGES.biscuitPowder,
      alt: "Tier 2 Top Biscuit Powder",
      zIndex: 7,
      widthClass: "w-[74%]",
      startY: 17,
      endY: 16,
      startRotate: 0.8,
      cascadeStart: 0.14,
      cascadeEnd: 0.72,
      flipX: true,
    },
    {
      id: "t2-cream",
      src: LAYER_IMAGES.cheesecakeCream,
      alt: "Tier 2 Fluffy Cheesecake Cream",
      zIndex: 8,
      widthClass: "w-[75%]",
      startY: -12,
      endY: -2,
      startRotate: -1.0,
      cascadeStart: 0.16,
      cascadeEnd: 0.75,
    },

    // TIER 3 (الدور الثالث)
    {
      id: "t3-powder-1",
      src: LAYER_IMAGES.biscuitPowder,
      alt: "Tier 3 Bottom Biscuit Powder",
      zIndex: 9,
      widthClass: "w-[74%]",
      startY: -46,
      endY: -20,
      startRotate: 0.7,
      cascadeStart: 0.2,
      cascadeEnd: 0.8,
    },
    {
      id: "t3-whole",
      src: LAYER_IMAGES.darkWholeBiscuit,
      alt: "Tier 3 Whole Light Brown Biscuit",
      zIndex: 10,
      widthClass: "w-[68%]",
      startY: -67,
      endY: -31,
      startRotate: -0.9,
      cascadeStart: 0.22,
      cascadeEnd: 0.82,
    },
    {
      id: "t3-powder-2",
      src: LAYER_IMAGES.biscuitPowder,
      alt: "Tier 3 Top Biscuit Powder",
      zIndex: 11,
      widthClass: "w-[74%]",
      startY: -87,
      endY: -41,
      startRotate: 0.8,
      cascadeStart: 0.24,
      cascadeEnd: 0.84,
      flipX: true,
    },
    {
      id: "t3-cream",
      src: LAYER_IMAGES.cheesecakeCream,
      alt: "Tier 3 Fluffy Cheesecake Cream",
      zIndex: 12,
      widthClass: "w-[75%]",
      startY: -116,
      endY: -59,
      startRotate: -1.0,
      cascadeStart: 0.26,
      cascadeEnd: 0.86,
    },

    // LAYER 13: Coarsely Cracked Brown Coffee Joy Biscuits
    {
      id: "coffee-joy",
      src: LAYER_IMAGES.coffeeJoyCracked,
      alt: "Coarsely Cracked Coffee Joy Biscuits",
      zIndex: 13,
      widthClass: "w-[71%]",
      startY: -150,
      endY: -81,
      startRotate: 1.3,
      cascadeStart: 0.32,
      cascadeEnd: 0.9,
    },
  ];

  if (underCrownImg) {
    // LAYER 14: Wide Liquid Belgian Chocolate Pour underneath KitKat / Kinder Bueno bars
    baseLayers.push({
      id: "under-topping-belgian",
      src: underCrownImg,
      alt: "Liquid Belgian Chocolate Base",
      zIndex: 14,
      widthClass: "w-[74%]",
      startY: -164,
      endY: -94,
      startRotate: -1.1,
      cascadeStart: 0.34,
      cascadeEnd: 0.92,
      isUnderCrown: true,
    });
    // LAYER 15: KitKat / Kinder Bueno Bar Crown nestled cleanly on Belgian Chocolate
    baseLayers.push({
      id: "topping-crown",
      src: crownImg,
      alt: "Kixol Signature Bar Topping",
      zIndex: 15,
      widthClass: "w-[56%]",
      startY: -195,
      endY: -120,
      startRotate: -1.6,
      cascadeStart: 0.38,
      cascadeEnd: 0.95,
      isCrown: true,
    });
  } else {
    // LAYER 14: Rectangular Liquid Sauce Crown
    baseLayers.push({
      id: "topping-crown",
      src: crownImg,
      alt: "Kixol Signature Topping",
      zIndex: 14,
      widthClass: "w-[71%]",
      startY: -186,
      endY: -104,
      startRotate: -1.8,
      cascadeStart: 0.36,
      cascadeEnd: 0.94,
      isCrown: true,
    });
  }

  return baseLayers;
}

function HeroLayerSlice({
  spec,
  progress,
  crownKey,
}: {
  spec: HeroLayerSpec;
  progress: MotionValue<number>;
  crownKey?: string;
}) {
  const y = useTransform(
    progress,
    [spec.cascadeStart, spec.cascadeEnd],
    [spec.startY, spec.endY]
  );
  const rotate = useTransform(
    progress,
    [spec.cascadeStart, spec.cascadeEnd],
    [spec.startRotate, 0]
  );

  return (
    <motion.div
      style={{ y, rotate, zIndex: spec.zIndex, willChange: "transform" }}
      className={`pointer-events-none absolute ${spec.widthClass} flex items-center justify-center`}
    >
      {spec.isCrown ? (
        <AnimatePresence mode="wait">
          <motion.img
            key={crownKey}
            src={spec.src}
            alt={spec.alt}
            decoding="async"
            fetchPriority="high"
            initial={{ opacity: 0, y: -32, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 200, damping: 22 }}
            className="w-full h-auto drop-shadow-[0_14px_20px_rgba(99,39,19,0.28)]"
          />
        </AnimatePresence>
      ) : spec.isUnderCrown ? (
        <motion.img
          src={spec.src}
          alt={spec.alt}
          decoding="async"
          fetchPriority="high"
          initial={{ opacity: 0, y: -20, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 185, damping: 20 }}
          className="w-full h-auto drop-shadow-[0_12px_18px_rgba(99,39,19,0.26)]"
        />
      ) : (
        <img
          src={spec.src}
          alt={spec.alt}
          decoding="async"
          fetchPriority="high"
          className={`w-full h-auto drop-shadow-[0_8px_14px_rgba(99,39,19,0.20)] ${
            spec.flipX ? "-scale-x-100" : ""
          }`}
        />
      )}
    </motion.div>
  );
}

export function ScrollLayerHero() {
  const { lang, products, customer, addToCart, setQuickQrOpen } = useApp();
  const isAr = lang === "ar";

  const heroFlavors = useMemo(() => {
    const live = products.filter((p) => Boolean(p.toppingLayerImage));
    return live.length > 0 ? live : DEFAULT_HERO_FLAVORS;
  }, [products]);

  const sectionRef = useRef<HTMLElement | null>(null);
  // Default to Pagmen Belgian Chocolate Sauce (index 0 in heroFlavors)
  const [selectedFlavorIdx, setSelectedFlavorIdx] = useState(0);
  const [addedHero, setAddedHero] = useState(false);

  const activeFlavor = heroFlavors[selectedFlavorIdx] ?? heroFlavors[0];

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  // Snappy cinema spring (100% GPU — zero React scroll re-renders, crisp on mobile swipes!)
  const smooth = useSpring(scrollYProgress, {
    stiffness: 155,
    damping: 26,
    mass: 0.34,
  });

  const layers = useMemo(
    () =>
      buildHeroLayers(
        activeFlavor.toppingLayerImage ?? LAYER_IMAGES.toppings.pagmen,
        activeFlavor.underToppingLayerImage
      ),
    [activeFlavor.toppingLayerImage, activeFlavor.underToppingLayerImage]
  );

  // Subtle background brand watermark parallax
  const watermarkY = useTransform(smooth, [0, 1], [-18, 24]);
  const watermarkScale = useTransform(smooth, [0, 1], [1, 1.06]);

  // Center cake scale & warm halo (completes smoothly by 85% scroll so customer sees assembled cake before menu)
  const cakeScale = useTransform(smooth, [0, 0.85], [0.93, 1.04]);
  const haloScale = useTransform(smooth, [0, 0.85], [0.88, 1.14]);
  const shadowScale = useTransform(smooth, [0, 0.85], [0.76, 1.06]);
  const progressScaleX = useTransform(smooth, [0, 0.85], [0.06, 1]);

  // Brisk Editorial Ingredient Chapters (Cross-fade cleanly in 1 short swipe!)
  // Act 1 (0% -> 40%): Foundation & Fluffy Cream ×3
  const act1Opacity = useTransform(smooth, [0, 0.28, 0.42], [1, 1, 0]);
  const act1Y = useTransform(smooth, [0, 0.42], [0, -18]);

  // Act 2 (34% -> 76%): Cracked Coffee Joy & Rectangular Liquid Sauce Pour
  const act2Opacity = useTransform(smooth, [0.34, 0.46, 0.66, 0.78], [0, 1, 1, 0]);
  const act2Y = useTransform(smooth, [0.34, 0.46, 0.78], [18, 0, -16]);

  // Act 3 (70% -> 100%): Assembled Brand Finale ("ONE BITE, BIG SMILE")
  const act3Opacity = useTransform(smooth, [0.7, 0.84], [0, 1]);
  const act3Y = useTransform(smooth, [0.7, 0.84], [16, 0]);

  const scrollCueOpacity = useTransform(smooth, [0, 0.22], [1, 0]);

  const handleQuickOrderHero = () => {
    if (activeFlavor.isOutOfStock) return;
    addToCart(activeFlavor, "small", [], { openDrawer: false });
    setAddedHero(true);
    setTimeout(() => setAddedHero(false), 1200);
  };

  return (
    <section
      ref={sectionRef}
      className="relative h-[148vh] sm:h-[168vh] bg-[#FFF6E9] border-b border-[#EAD8C5]"
    >
      {/* Full-Bleed Sticky Brand Stage (No cramped AI box!) */}
      <div className="sticky top-[57px] flex h-[calc(100vh-57px)] flex-col justify-between overflow-hidden pb-16 lg:pb-4">
        {/* Giant Architectural Kixol Brand Watermark with Parallax */}
        <motion.div
          style={{
            y: watermarkY,
            scale: watermarkScale,
            willChange: "transform",
          }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
        >
          <img
            src="/images/kixol-logo.png"
            alt=""
            className="w-[115vw] max-w-[960px] opacity-[0.055] mix-blend-multiply"
          />
        </motion.div>

        {/* Warm Ambient Biscuit-Caramel Radial Glow behind Center Cake */}
        <motion.div
          style={{ scale: haloScale, willChange: "transform" }}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 start-1/2 -translate-x-1/2 -translate-y-1/2 h-[340px] w-[340px] sm:h-[520px] sm:w-[520px] rounded-full bg-[radial-gradient(circle,rgba(253,214,183,0.78)_0%,rgba(234,200,165,0.28)_48%,transparent_72%)]"
        />

        {/* TOP EDITORIAL BRAND MASTHEAD */}
        <div className="relative z-20 mx-auto flex w-full max-w-6xl flex-col items-center px-3 pt-3 sm:px-6 sm:pt-5 text-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs font-extrabold tracking-wide text-[#7D5540]">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#EAD8C5] bg-[#FFFBF4]/90 px-2.5 py-0.5 text-[#632713]">
              <MapPin className="h-3 w-3 text-[#C67D3B]" />
              {isAr ? "مجاز مول • ٦ أكتوبر" : "MAJAZ MALL • 6TH OF OCTOBER"}
            </span>
            <span className="hidden sm:inline text-[#C67D3B]">•</span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-[#C67D3B]" />
              {isAr ? "يومياً ٨م – ٢ص" : "DAILY 8 PM – 2 AM"}
            </span>
            <span className="hidden sm:inline text-[#C67D3B]">•</span>
            <span className="hidden sm:inline uppercase tracking-[0.2em] text-[#632713]">
              ONE BITE, BIG SMILE
            </span>
          </div>

          <h1 className="mt-1.5 sm:mt-2 text-2xl sm:text-4xl lg:text-[46px] font-black leading-[1.12] tracking-tight text-[#632713]">
            {isAr ? (
              <>
                هندسة الطبقات الأصلية من{" "}
                <span className="text-[#C67D3B]">Kixol</span>
              </>
            ) : (
              <>
                The Art of{" "}
                <span className="text-[#C67D3B]">14 Real Layers</span> by Kixol
              </>
            )}
          </h1>

          {/* Sleek Hairline Scroll Story Progress Bar */}
          <div className="mt-2 flex items-center gap-2.5">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#7D5540]">
              {isAr ? "تفكيك" : "Exploded"}
            </span>
            <div className="h-1.5 w-28 sm:w-44 overflow-hidden rounded-full bg-[#EAD8C5]">
              <motion.div
                style={{
                  scaleX: progressScaleX,
                  transformOrigin: isAr ? "right" : "left",
                  willChange: "transform",
                }}
                className="h-full w-full rounded-full bg-gradient-to-r from-[#632713] to-[#C67D3B]"
              />
            </div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#632713]">
              {isAr ? "مُجمّعة" : "Assembled"}
            </span>
          </div>
        </div>

        {/* CENTER 3-COLUMN EDITORIAL SHOWCASE (Bold Ingredient Stories Left/Right + Floating 14-Layer Cake Center!) */}
        <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center px-3 sm:px-6 lg:grid-cols-12">
          {/* LEFT EDITORIAL STORY COLUMN (Desktop) */}
          <div className="hidden lg:block lg:col-span-3 relative h-[320px]">
            {/* ACT 1 LEFT: Loose Powder + Whole Light Biscuit */}
            <motion.div
              style={{
                opacity: act1Opacity,
                y: act1Y,
                willChange: "transform, opacity",
              }}
              className="absolute inset-0 flex flex-col justify-center space-y-2 text-start"
            >
              <span className="font-mono text-xs font-black tracking-[0.2em] text-[#C67D3B]">
                01 / {isAr ? "الأساس المقرمش" : "THE BASE"}
              </span>
              <h2 className="text-2xl font-black leading-tight text-[#632713]">
                {isAr
                  ? "بسكوت باودر تحت وفوق البسكوتة السليمة"
                  : "Loose Powder Hugging Whole Biscuits"}
              </h2>
              <p className="text-xs leading-relaxed text-[#7D5540]">
                {isAr
                  ? "بسكوت سليم بني فاتح محضون بطبقتين بسكوت باودر ناعم من تحت ومن فوق — بيتكرر ٣ مرات لتوازن مثالي في كل قطمة."
                  : "Crisp light-brown whole biscuits cushioned above & below with airy biscuit powder — repeated 3 full times."}
              </p>
              <div className="h-[2px] w-16 bg-gradient-to-r from-[#632713] to-transparent pt-0.5" />
            </motion.div>

            {/* ACT 2 LEFT: Cracked Coffee Joy */}
            <motion.div
              style={{
                opacity: act2Opacity,
                y: act2Y,
                willChange: "transform, opacity",
              }}
              className="absolute inset-0 flex flex-col justify-center space-y-2 text-start"
            >
              <span className="font-mono text-xs font-black tracking-[0.2em] text-[#C67D3B]">
                03 / {isAr ? "القرمشة المميزة" : "THE CRUNCH"}
              </span>
              <h2 className="text-2xl font-black leading-tight text-[#632713]">
                {isAr
                  ? "بسكوت كوفي جوي مكسر مش مطحون"
                  : "Hand-Cracked Coffee Joy Shards"}
              </h2>
              <p className="text-xs leading-relaxed text-[#7D5540]">
                {isAr
                  ? "قطع بسكوت كوفي جوي بني مقرمش متكسّر بإيدينا بحبيبات السكر ونكهة القهوة الدافئة قبل طبقة الصوص مباشرة."
                  : "Irregular snapped shards of crispy roasted coffee biscuits dusted with sugar crystals — never ground to dust."}
              </p>
              <div className="h-[2px] w-16 bg-gradient-to-r from-[#C67D3B] to-transparent" />
            </motion.div>

            {/* ACT 3 LEFT: Brand Finale */}
            <motion.div
              style={{
                opacity: act3Opacity,
                y: act3Y,
                willChange: "transform, opacity",
              }}
              className="absolute inset-0 flex flex-col justify-center space-y-2.5 text-start"
            >
              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#632713] px-3 py-1 text-[10px] font-black text-[#FDD6B7]">
                <Sparkles className="h-3 w-3" />
                {isAr ? "اكتملت الـ ١٤ طبقة" : "14 LAYERS UNITED"}
              </span>
              <h2 className="text-3xl font-black leading-tight text-[#632713]">
                {isAr ? "قطمة واحدة، ابتسامة كبيرة" : "One Bite, Big Smile."}
              </h2>
              <p className="text-xs leading-relaxed text-[#7D5540]">
                {isAr
                  ? "اطلب نكهتك المفضلة الآن أو سجّل في نادي ولاء Kixol لجمع ٩ أختام والحصول على الـ ١٠ مجاناً + ٥٠٪ خصم في عيد ميلادك."
                  : "Order your favorite flavor right here, or grab your personal Loyalty QR for Buy 9 Get 1 Free + 50% OFF on your birthday."}
              </p>
            </motion.div>
          </div>

          {/* CENTER FLOATING 14-LAYER CAKE STAGE (Clean Full-Bleed Cream Studio!) */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center relative">
            {/* Mobile Compact Dynamic Editorial Ingredient Banner (Replaces desktop side columns cleanly!) */}
            <div className="relative h-11 w-full max-w-xs sm:max-w-md lg:hidden mb-3">
              <motion.div
                style={{ opacity: act1Opacity }}
                className="absolute inset-0 flex flex-col items-center justify-center text-center"
              >
                <span className="text-[10px] font-black tracking-widest text-[#C67D3B]">
                  {isAr
                    ? "01–02 • ٣ أدوار متكررة"
                    : "01–02 • ×3 REPEATING TIERS"}
                </span>
                <p className="text-xs sm:text-sm font-black text-[#632713]">
                  {isAr
                    ? "باودر + بسكوت سليم + باودر + كريمة فلافي تشيز كيك"
                    : "Loose Powder + Whole Biscuit + Fluffy Cheesecake Cream"}
                </p>
              </motion.div>

              <motion.div
                style={{ opacity: act2Opacity }}
                className="absolute inset-0 flex flex-col items-center justify-center text-center"
              >
                <span className="text-[10px] font-black tracking-widest text-[#C67D3B]">
                  {isAr ? "03–04 • اللمسة الأخيرة" : "03–04 • THE FINALE"}
                </span>
                <p className="text-xs sm:text-sm font-black text-[#632713]">
                  {isAr
                    ? activeFlavor.underToppingLayerImage
                      ? `كوفي جوي مكسر + ${activeFlavor.toppingAr}`
                      : `كوفي جوي مكسر + ${activeFlavor.toppingAr} سايح`
                    : activeFlavor.underToppingLayerImage
                      ? `Cracked Coffee Joy + ${activeFlavor.toppingEn}`
                      : `Cracked Coffee Joy + Liquid ${activeFlavor.toppingEn}`}
                </p>
              </motion.div>

              <motion.div
                style={{ opacity: act3Opacity }}
                className="absolute inset-0 flex flex-col items-center justify-center text-center"
              >
                <span className="text-[10px] font-black tracking-widest text-[#C67D3B]">
                  ONE BITE, BIG SMILE
                </span>
                <p className="text-xs sm:text-sm font-black text-[#632713]">
                  {isAr
                    ? "✨ اكتملت الـ ١٤ طبقة — جاهزة للأكل!"
                    : "✨ All 14 Layers United — Ready to Taste!"}
                </p>
              </motion.div>
            </div>

            {/* 14-Layer Floating Cake */}
            <div className="w-full flex justify-center scale-[0.68] sm:scale-[0.86] lg:scale-[0.96] mt-2 -mb-8 sm:mt-4 sm:-mb-2 lg:mt-5 lg:mb-0">
              <motion.div
                style={{ scale: cakeScale, willChange: "transform" }}
                className="relative flex h-[360px] sm:h-[400px] w-full max-w-[430px] items-center justify-center select-none"
              >
                {/* Warm Soft Cocoa Ground Shadow on Cream Studio Surface */}
                <motion.div
                  style={{ scale: shadowScale, willChange: "transform" }}
                  className="pointer-events-none absolute bottom-10 h-7 w-[64%] rounded-full bg-[#632713]/25 blur-xl"
                />

                {layers.map((spec) => (
                  <HeroLayerSlice
                    key={spec.id}
                    spec={spec}
                    progress={smooth}
                    crownKey={spec.isCrown ? activeFlavor.id : undefined}
                  />
                ))}
              </motion.div>
            </div>
          </div>

          {/* RIGHT EDITORIAL STORY COLUMN (Desktop) */}
          <div className="hidden lg:block lg:col-span-3 relative h-[320px]">
            {/* ACT 1 RIGHT: Fluffy Whipped Cheesecake Cream ×3 */}
            <motion.div
              style={{
                opacity: act1Opacity,
                y: act1Y,
                willChange: "transform, opacity",
              }}
              className="absolute inset-0 flex flex-col justify-center space-y-2 text-start"
            >
              <span className="font-mono text-xs font-black tracking-[0.2em] text-[#C67D3B]">
                02 / {isAr ? "الكريمة الفلافي ×٣" : "THE CLOUD ×3"}
              </span>
              <h2 className="text-2xl font-black leading-tight text-[#632713]">
                {isAr
                  ? "كريمة تشيز كيك فلافي مخفوقة"
                  : "Airy Cloud-Fluffy Cheesecake Cream"}
              </h2>
              <p className="text-xs leading-relaxed text-[#7D5540]">
                {isAr
                  ? "قوام هوائي فلافي خفيف جداً بطعم كريمي غني داخل على تشيز كيك — يغلف كل دور من الأدوار التلاتة."
                  : "Feather-light, pillowy whipped cream cheese mousse layered generously across all 3 repeating tiers."}
              </p>
              <div className="h-[2px] w-16 bg-gradient-to-r from-[#C67D3B] to-transparent" />
            </motion.div>

            {/* ACT 2 RIGHT: Rectangular Molten Liquid Topping */}
            <motion.div
              style={{
                opacity: act2Opacity,
                y: act2Y,
                willChange: "transform, opacity",
              }}
              className="absolute inset-0 flex flex-col justify-center space-y-2 text-start"
            >
              <span className="font-mono text-xs font-black tracking-[0.2em] text-[#C67D3B]">
                04 / {isAr ? "التوبينج الأخير" : "THE POUR"}
              </span>
              <h2 className="text-2xl font-black leading-tight text-[#632713]">
                {isAr ? activeFlavor.toppingAr : activeFlavor.toppingEn}
              </h2>
              <p className="text-xs leading-relaxed text-[#7D5540]">
                {isAr
                  ? activeFlavor.underToppingLayerImage
                    ? "طبقة شوكولاتة بلجيكي دافئة سايحة بيتحط فوقها قطع الشوكولاتة المقرمشة طازة لحظة طلبك في مجاز مول."
                    : "صوص دافئ سائل سايح بيتصب طازة على الوش لحظة طلبك في فرع مجاز مول."
                  : activeFlavor.underToppingLayerImage
                    ? "Warm molten Belgian chocolate poured fresh first, then crowned with crispy chocolate bar chunks right before pickup."
                    : "Warm molten liquid sauce poured fresh to order right before pickup at Majaz Mall."}
              </p>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FDD6B7]/75 px-3 py-1 text-xs font-black text-[#632713]">
                {activeFlavor.smallPrice} {isAr ? BRAND.currencyAr : BRAND.currency}{" "}
                <span className="opacity-70 font-bold">
                  ({isAr ? "صغير" : "Small"})
                </span>
              </span>
            </motion.div>

            {/* ACT 3 RIGHT: Loyalty Perks Highlight */}
            <motion.div
              style={{
                opacity: act3Opacity,
                y: act3Y,
                willChange: "transform, opacity",
              }}
              className="absolute inset-0 flex flex-col justify-center space-y-3 text-start"
            >
              <div className="rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] p-3.5 shadow-sm">
                <p dir="ltr" className="text-lg font-black text-[#632713]">
                  9 + 1 FREE
                </p>
                <p className="text-[11px] font-bold text-[#7D5540]">
                  {isAr
                    ? "اجمع ٩ مشتريات ببار كودك وخد الـ ١٠ مجاناً"
                    : "Collect 9 stamps via your personal QR & get 1 FREE"}
                </p>
              </div>
              <div className="rounded-2xl border border-[#C67D3B]/40 bg-[#FDD6B7]/35 p-3.5 shadow-sm">
                <p dir="ltr" className="text-lg font-black text-[#632713]">
                  50% BIRTHDAY
                </p>
                <p className="text-[11px] font-bold text-[#7D5540]">
                  {isAr
                    ? "إشعار خصم ٥٠٪ تلقائي يوم تاريخ ميلادك"
                    : "Automatic 50% OFF notification on your birthday"}
                </p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* BOTTOM ACTION DOCK: Interactive Flavor Bar + 1-Tap Order + Loyalty QR */}
        <div className="relative z-20 mx-auto w-full max-w-4xl px-3 sm:px-6 pb-1 sm:pb-2">
          <div className="rounded-3xl border border-[#EAD8C5] bg-[#FFFBF4]/95 p-2.5 sm:p-3.5 shadow-xl shadow-[#632713]/8 backdrop-blur-md">
            {/* Interactive Real Menu Flavor Selector */}
            <div className="flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto pb-2 border-b border-[#EAD8C5]/80 no-scrollbar">
              {heroFlavors.map((flavor, idx) => {
                const active = idx === selectedFlavorIdx;
                return (
                  <motion.button
                    key={flavor.id}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setSelectedFlavorIdx(idx)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                      active
                        ? "bg-[#632713] text-[#FFF6E9] shadow-sm"
                        : "bg-[#FFF6E9] text-[#632713] border border-[#EAD8C5] hover:border-[#632713]"
                    }`}
                  >
                    {isAr
                      ? flavor.toppingAr
                          .replace("شوكولاتة بلجيكي + ", "")
                          .replace("صوص شوكولاتة ", "")
                          .replace("صوص ", "")
                          .replace("شوكولاتة ", "")
                      : flavor.toppingEn
                          .replace("Belgian Choco + ", "")
                          .replace(" Chocolate Sauce", "")
                          .replace(" Sauce", "")
                          .replace(" Bar", "")}
                    <span
                      className={`ms-1 text-[10px] ${
                        active ? "text-[#FDD6B7]" : "text-[#C67D3B]"
                      }`}
                    >
                      {flavor.isOutOfStock
                        ? isAr
                          ? "نفذ"
                          : "Out"
                        : flavor.smallPrice}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Action Row: Order Selected Flavor + Loyalty QR + Scroll Cue */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-1 items-center gap-2 min-w-0">
                <motion.button
                  type="button"
                  disabled={Boolean(activeFlavor.isOutOfStock)}
                  whileTap={activeFlavor.isOutOfStock ? undefined : { scale: 0.96 }}
                  onClick={handleQuickOrderHero}
                  className={`flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-black shadow-md transition ${
                    activeFlavor.isOutOfStock
                      ? "bg-[#EAD8C5] text-[#7D5540] cursor-not-allowed shadow-none"
                      : addedHero
                        ? "bg-emerald-700 text-white"
                        : "bg-[#632713] text-[#FFF6E9] hover:bg-[#491B0C]"
                  }`}
                >
                  {activeFlavor.isOutOfStock ? (
                    <span>{isAr ? "نفذت الكمية مؤقتاً" : "Temporarily Out of Stock"}</span>
                  ) : addedHero ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{isAr ? "تمت الإضافة للسلة!" : "Added to Bag!"}</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4 shrink-0" />
                      <span className="truncate">
                        {isAr
                          ? `اطلب ${activeFlavor.toppingAr.replace("صوص ", "")} • ${activeFlavor.smallPrice} ج.م`
                          : `Order ${activeFlavor.toppingEn.replace(" Sauce", "")} • ${activeFlavor.smallPrice} EGP`}
                      </span>
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                    </>
                  )}
                </motion.button>

                {customer ? (
                  <button
                    type="button"
                    onClick={() => setQuickQrOpen(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#632713]/25 bg-[#FFF6E9] px-3.5 sm:px-4 py-2.5 text-xs font-extrabold text-[#632713] hover:border-[#632713]"
                  >
                    <QrCode className="h-4 w-4" />
                    <span className="hidden sm:inline">
                      {isAr ? "بار كودي" : "My QR"}
                    </span>
                  </button>
                ) : (
                  <Link
                    href="/"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#632713]/25 bg-[#FFF6E9] px-3.5 sm:px-4 py-2.5 text-xs font-extrabold text-[#632713] hover:border-[#632713]"
                  >
                    <QrCode className="h-4 w-4" />
                    <span>{isAr ? "بار كود 9+1" : "Join 9+1"}</span>
                  </Link>
                )}
              </div>

              <motion.a
                href="#menu"
                style={{ opacity: scrollCueOpacity }}
                className="hidden md:inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7D5540] hover:text-[#632713]"
              >
                <span>{isAr ? "اسحب لتجميع الطبقات" : "Scroll to assemble"}</span>
                <motion.span
                  animate={{ y: [0, 4, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </motion.span>
              </motion.a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
