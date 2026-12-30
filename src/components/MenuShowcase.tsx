"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Ban,
  Camera,
  Check,
  FileText,
  Layers,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { ProductQuickSheet } from "./ProductQuickSheet";
import { ItemLayersVisual } from "./ItemLayersVisual";
import { BRAND, hasRealProductPhoto } from "@/lib/menu";
import type { ProductItem, SizeId } from "@/lib/types";

export function MenuShowcase() {
  const { lang, products, addToCart } = useApp();
  const isAr = lang === "ar";

  const [globalSize, setGlobalSize] = useState<SizeId>("small");
  const [globalViewOverride, setGlobalViewOverride] = useState<
    "auto" | "layers" | "photo"
  >("auto");
  const [cardViewOverrides, setCardViewOverrides] = useState<
    Record<string, "layers" | "photo">
  >({});
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [category, setCategory] = useState<"all" | "classic" | "sauce" | "bar">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [cardSizes, setCardSizes] = useState<Record<string, SizeId>>({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [activeProduct, setActiveProduct] = useState<ProductItem | null>(null);

  const anyProductHasRealPhoto = products.some((p) => hasRealProductPhoto(p));

  const filtered = products.filter((p) => {
    if (category !== "all" && p.category !== category) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nameEn.toLowerCase().includes(q) ||
      p.nameAr.toLowerCase().includes(q) ||
      p.toppingEn.toLowerCase().includes(q) ||
      p.toppingAr.toLowerCase().includes(q)
    );
  });

  const minSmall =
    products.length > 0
      ? Math.min(...products.map((p) => p.smallPrice))
      : 170;
  const minMedium =
    products.length > 0
      ? Math.min(...products.map((p) => p.mediumPrice))
      : 230;

  const getSizeFor = (productId: string): SizeId =>
    cardSizes[productId] ?? globalSize;

  const getViewFor = (product: ProductItem): "layers" | "photo" => {
    // Strictly show animated layers ONLY until a real static photo is uploaded for this product
    if (!hasRealProductPhoto(product)) return "layers";
    if (cardViewOverrides[product.id]) return cardViewOverrides[product.id];
    if (globalViewOverride !== "auto") return globalViewOverride;
    return product.defaultView === "photo" ? "photo" : "layers";
  };

  const handleGlobalSize = (size: SizeId) => {
    setGlobalSize(size);
    setCardSizes({});
  };

  const handleGlobalView = (view: "layers" | "photo") => {
    setGlobalViewOverride(view);
    setCardViewOverrides({});
  };

  const toggleCardView = (e: React.MouseEvent, product: ProductItem) => {
    e.stopPropagation();
    const current = getViewFor(product);
    setCardViewOverrides((prev) => ({
      ...prev,
      [product.id]: current === "layers" ? "photo" : "layers",
    }));
  };

  const handleQuickAdd = (e: React.MouseEvent, product: ProductItem) => {
    e.stopPropagation();
    if (product.isOutOfStock) return;
    addToCart(product, getSizeFor(product.id), [], { openDrawer: false });
    setJustAddedId(product.id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1100);
  };

  return (
    <section id="menu" className="mx-auto max-w-6xl px-3 py-10 sm:px-6 sm:py-14">
      {/* Section Header */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#EAD8C5] pb-5"
      >
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FDD6B7]/60 px-3 py-1 text-[11px] sm:text-xs font-extrabold text-[#632713]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {isAr
                ? "منيو Kixol التفاعلي • كل منتج بطبقاته المنفصلة المتحركة"
                : "INTERACTIVE KIXOL MENU • ANIMATED EXPLODED LAYERS"}
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-[#632713] sm:text-4xl">
            {isAr ? "اختار التوبينج المفضل واحجز" : "Pick Your Topping & Reserve"}
          </h2>
          <p className="mt-1 max-w-xl text-xs sm:text-sm text-[#7D5540]">
            {anyProductHasRealPhoto
              ? isAr
                ? "شاهد طبقات كل نكهة منفصلة ومتحركة — اضغط على أي منتج لتخصيص الإضافات أو بدّل لصورة العلبة."
                : "Watch every flavor's layers float apart — tap any item to customize extras or switch to the cup photo."
              : isAr
                ? "شاهد طبقات كل نكهة منفصلة ومتحركة — اضغط على أي منتج لتخصيص الحجم والإضافات الإكسترا."
                : "Watch every flavor's layers float apart — tap any item to customize size and extra toppings."}
          </p>
        </div>

        {/* Size Switcher + Conditional Layers/Cup View Toggle + PDF */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Show Global Layers vs Cup Photo Toggle ONLY once at least one real photo is uploaded */}
          {anyProductHasRealPhoto && (
            <div className="inline-flex rounded-full border border-[#EAD8C5] bg-[#FFFBF4] p-1">
              <button
                type="button"
                onClick={() => handleGlobalView("layers")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold transition ${
                  globalViewOverride !== "photo"
                    ? "bg-[#332300] text-[#FDD6B7] shadow-xs"
                    : "text-[#632713]"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{isAr ? "الطبقات" : "Layers"}</span>
              </button>
              <button
                type="button"
                onClick={() => handleGlobalView("photo")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold transition ${
                  globalViewOverride === "photo"
                    ? "bg-[#332300] text-[#FDD6B7] shadow-xs"
                    : "text-[#632713]"
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{isAr ? "العلبة" : "Cup"}</span>
              </button>
            </div>
          )}

          <div className="inline-flex flex-1 sm:flex-none rounded-full border border-[#EAD8C5] bg-[#FFFBF4] p-1">
            <button
              type="button"
              onClick={() => handleGlobalSize("small")}
              className={`flex-1 sm:flex-none rounded-full px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-extrabold transition ${
                globalSize === "small"
                  ? "bg-[#632713] text-[#FFF6E9] shadow-sm"
                  : "text-[#632713] hover:bg-[#FFF6E9]"
              }`}
            >
              {isAr ? `صغير (${minSmall}+)` : `Small (${minSmall}+)`}
            </button>
            <button
              type="button"
              onClick={() => handleGlobalSize("medium")}
              className={`flex-1 sm:flex-none rounded-full px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-extrabold transition ${
                globalSize === "medium"
                  ? "bg-[#632713] text-[#FFF6E9] shadow-sm"
                  : "text-[#632713] hover:bg-[#FFF6E9]"
              }`}
            >
              {isAr ? `وسط (${minMedium}+)` : `Medium (${minMedium}+)`}
            </button>
          </div>

          <a
            href={BRAND.menuPdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-[#632713]/25 bg-[#FFFBF4] px-3 py-1.5 text-[11px] font-bold text-[#632713] transition hover:border-[#632713]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>PDF</span>
          </a>
        </div>
      </motion.div>

      {/* Scrollable Category Filter Pills + Quick Search */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {[
            {
              id: "all" as const,
              ar: `الكل (${products.length})`,
              en: `All (${products.length})`,
            },
            { id: "classic" as const, ar: "سادة أصلي", en: "Original" },
            { id: "sauce" as const, ar: "صوصات فاخرة", en: "Sauces" },
            { id: "bar" as const, ar: "شوكولاتة بار", en: "Choco Bars" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`shrink-0 rounded-full px-3.5 sm:px-4 py-1.5 text-xs font-extrabold transition ${
                category === tab.id
                  ? "bg-[#332300] text-[#FFF6E9]"
                  : "border border-[#EAD8C5] bg-[#FFFBF4] text-[#632713] hover:border-[#632713]"
              }`}
            >
              {isAr ? tab.ar : tab.en}
            </button>
          ))}
        </div>

        <div className="relative sm:w-56">
          <Search className="pointer-events-none absolute top-1/2 start-3 h-3.5 w-3.5 -translate-y-1/2 text-[#C67D3B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? "ابحث عن نكهة (لوتس، كيندر...)" : "Search flavor (Lotus, Kinder...)"}
            className="w-full rounded-full border border-[#EAD8C5] bg-[#FFFBF4] py-1.5 ps-8 pe-3 text-xs font-bold text-[#632713] placeholder:text-[#7D5540]/65 focus:border-[#632713] focus:outline-none"
          />
        </div>
      </div>

      {/* 2 COLUMNS ON MOBILE -> 2 ON TABLET -> 3 ON DESKTOP */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
        {filtered.map((product, index) => {
          const activeSize = getSizeFor(product.id);
          const price =
            activeSize === "small" ? product.smallPrice : product.mediumPrice;
          const added = justAddedId === product.id;
          const cardHasPhoto = hasRealProductPhoto(product);
          const viewMode = getViewFor(product);
          const isHovered = hoveredCardId === product.id;
          const isOutOfStock = Boolean(product.isOutOfStock);

          return (
            <motion.article
              key={product.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                type: "spring",
                stiffness: 150,
                damping: 20,
                delay: (index % 3) * 0.06,
              }}
              whileHover={isOutOfStock ? undefined : { y: -5 }}
              onMouseEnter={() => setHoveredCardId(product.id)}
              onMouseLeave={() => setHoveredCardId(null)}
              onClick={() => setActiveProduct(product)}
              className={`kixol-card-cv group cursor-pointer flex flex-col overflow-hidden rounded-2xl sm:rounded-3xl border bg-[#FFFBF4] shadow-sm transition-shadow duration-300 ${
                isOutOfStock
                  ? "border-dashed border-[#D9BEA4] opacity-90"
                  : "border-[#EAD8C5] hover:border-[#C67D3B] hover:shadow-xl hover:shadow-[#632713]/10"
              }`}
            >
              {/* Animated Separated Layers Stage OR Real Uploaded Cup Photo */}
              <div className="relative isolate aspect-square w-full overflow-hidden bg-[#FFF6E9]">
                <div className={`h-full w-full ${isOutOfStock ? "grayscale-[45%] opacity-75" : ""}`}>
                  <AnimatePresence mode="wait">
                    {viewMode === "layers" || !cardHasPhoto ? (
                      <motion.div
                        key="layers"
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{ duration: 0.25 }}
                        className="h-full w-full"
                      >
                        <ItemLayersVisual
                          product={product}
                          isAr={isAr}
                          expanded={isHovered && !isOutOfStock}
                          compact
                          showLabels={isHovered && !isOutOfStock}
                        />
                      </motion.div>
                    ) : (
                      <motion.img
                        key="photo"
                        src={product.image}
                        alt={isAr ? product.nameAr : product.nameEn}
                        loading="lazy"
                        decoding="async"
                        initial={{ opacity: 0, scale: 1.04 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.25 }}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </AnimatePresence>
                </div>

                {/* Out of Stock Ribbon Overlay */}
                {isOutOfStock && (
                  <div className="pointer-events-none absolute inset-0 z-[55] flex items-center justify-center bg-[#332300]/28 backdrop-blur-[1px]">
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/40 bg-[#332300]/92 px-3 py-1.5 text-[10px] sm:text-xs font-black tracking-wide text-[#FDD6B7] shadow-lg">
                      <Ban className="h-3.5 w-3.5 text-amber-300" />
                      <span>{isAr ? "نفذت الكمية مؤقتاً" : "Out of Stock"}</span>
                    </span>
                  </div>
                )}

                {/* Top Badge */}
                {!isOutOfStock && product.badgeEn && (
                  <span className="absolute top-2 start-2 sm:top-3 sm:start-3 z-50 rounded-full bg-[#632713] px-2 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] font-black text-[#FFF6E9] shadow-sm">
                    {isAr ? product.badgeAr : product.badgeEn}
                  </span>
                )}

                {/* Per-Card Toggle: ONLY shown once a real static photo is uploaded for this product */}
                {cardHasPhoto && (
                  <button
                    type="button"
                    onClick={(e) => toggleCardView(e, product)}
                    title={
                      viewMode === "layers"
                        ? isAr
                          ? "عرض صورة العلبة"
                          : "Show Cup Photo"
                        : isAr
                          ? "عرض الطبقات المتحركة"
                          : "Show Animated Layers"
                    }
                    className="absolute top-2 end-2 sm:top-3 sm:end-3 z-50 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-[#EAD8C5] bg-[#FFFBF4]/92 text-[#632713] shadow-sm transition hover:bg-[#632713] hover:text-[#FFF6E9]"
                  >
                    {viewMode === "layers" ? (
                      <Camera className="h-3.5 w-3.5" />
                    ) : (
                      <Layers className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}

                {/* Price Floating Pill */}
                <span className="absolute bottom-2 end-2 sm:bottom-3 sm:end-3 z-50 rounded-full bg-[#FFF6E9]/95 px-2 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-black text-[#632713] shadow-sm border border-[#EAD8C5]">
                  {price} {isAr ? BRAND.currencyAr : BRAND.currency}
                </span>

                {/* Layer Count Micro Pill */}
                <span className="absolute bottom-2 start-2 sm:bottom-3 sm:start-3 z-50 rounded-full border border-[#FDD6B7]/35 bg-[#332300]/92 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold text-[#FDD6B7] backdrop-blur-xs">
                  {isAr ? "٣ أدوار + كوفي جوي" : "3 Tiers + Coffee Joy"}
                </span>
              </div>

              {/* Card Body (Crisp 2-Column Mobile Design) */}
              <div className="flex flex-1 flex-col p-2.5 sm:p-5">
                <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-bold text-[#C67D3B]">
                  <span className="truncate">
                    {isAr ? product.toppingAr : product.toppingEn}
                  </span>
                  <span className="shrink-0">
                    {product.toppingPrice > 0
                      ? `+${product.toppingPrice}`
                      : isAr
                        ? "أساسي"
                        : "Base"}
                  </span>
                </div>

                <h3 className="mt-0.5 sm:mt-1 text-[13px] sm:text-lg font-black leading-snug text-[#632713] line-clamp-2">
                  {isAr ? product.nameAr : product.nameEn}
                </h3>

                <p className="hidden sm:block text-xs font-semibold text-[#7D5540]/85">
                  {isAr ? product.nameEn : product.nameAr}
                </p>

                <p className="mt-1.5 hidden sm:block flex-1 text-xs leading-relaxed text-[#7D5540]">
                  {isAr ? product.descriptionAr : product.descriptionEn}
                </p>

                <div className="mt-auto pt-2.5 sm:pt-4 space-y-2">
                  {/* Compact Per-card Size Selector */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="grid grid-cols-2 gap-1 rounded-xl sm:rounded-2xl bg-[#FFF6E9] p-1 border border-[#EAD8C5]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setCardSizes((prev) => ({
                          ...prev,
                          [product.id]: "small",
                        }))
                      }
                      className={`rounded-lg sm:rounded-xl py-1 sm:py-1.5 text-center transition ${
                        activeSize === "small"
                          ? "bg-[#632713] text-[#FFF6E9] shadow-xs"
                          : "text-[#632713] hover:bg-white/70"
                      }`}
                    >
                      <span className="block text-[9px] sm:text-[11px] font-bold opacity-85">
                        {isAr ? "صغير" : "S"}
                      </span>
                      <span className="block text-[11px] sm:text-sm font-black">
                        {product.smallPrice}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCardSizes((prev) => ({
                          ...prev,
                          [product.id]: "medium",
                        }))
                      }
                      className={`rounded-lg sm:rounded-xl py-1 sm:py-1.5 text-center transition ${
                        activeSize === "medium"
                          ? "bg-[#632713] text-[#FFF6E9] shadow-xs"
                          : "text-[#632713] hover:bg-white/70"
                      }`}
                    >
                      <span className="block text-[9px] sm:text-[11px] font-bold opacity-85">
                        {isAr ? "وسط" : "M"}
                      </span>
                      <span className="block text-[11px] sm:text-sm font-black">
                        {product.mediumPrice}
                      </span>
                    </button>
                  </div>

                  {/* Quick Add + Customize Row */}
                  <div className="flex items-center gap-1.5">
                    {isOutOfStock ? (
                      <div className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-dashed border-[#C67D3B]/50 bg-[#FFF6E9] px-3 py-2 sm:py-2.5 text-[11px] sm:text-xs font-extrabold text-[#7D5540]">
                        <Ban className="h-3.5 w-3.5 text-[#C67D3B]" />
                        <span>{isAr ? "نفذت الكمية" : "Out of Stock"}</span>
                      </div>
                    ) : (
                      <>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={(e) => handleQuickAdd(e, product)}
                          className={`flex flex-1 items-center justify-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-4 py-2 sm:py-2.5 text-[11px] sm:text-sm font-extrabold transition ${
                            added
                              ? "bg-emerald-700 text-white"
                              : "bg-[#632713] text-[#FFF6E9] hover:bg-[#491B0C]"
                          }`}
                        >
                          {added ? (
                            <>
                              <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              <span>{isAr ? "تمت الإضافة" : "Added"}</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              <span>{isAr ? "احجز" : "Reserve"}</span>
                            </>
                          )}
                        </motion.button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveProduct(product);
                          }}
                          aria-label={isAr ? "تخصيص إضافات" : "Customize extras"}
                          title={isAr ? "تخصيص وإضافات" : "Customize extras"}
                          className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-[#EAD8C5] bg-white text-[#632713] transition hover:border-[#632713]"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </motion.button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Product Customize Quick Sheet */}
      <ProductQuickSheet
        product={activeProduct}
        initialSize={activeProduct ? getSizeFor(activeProduct.id) : globalSize}
        onClose={() => setActiveProduct(null)}
      />
    </section>
  );
}
