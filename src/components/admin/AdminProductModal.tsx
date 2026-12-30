"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Image as ImageIcon,
  Layers,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { LAYER_IMAGES, hasRealProductPhoto } from "@/lib/menu";
import type { ProductItem, StaticPhotoAsset } from "@/lib/types";

interface AdminProductModalProps {
  open: boolean;
  isAr: boolean;
  editingProduct: ProductItem | null;
  initialStaticImage?: string;
  staticProductPhotos: StaticPhotoAsset[];
  staticLayerPhotos: StaticPhotoAsset[];
  onUploadedPhoto: (asset: StaticPhotoAsset) => void;
  onSaved: (product: ProductItem) => void;
  onClose: () => void;
}

const DEFAULT_FORM = {
  nameAr: "",
  nameEn: "",
  toppingAr: "",
  toppingEn: "",
  category: "sauce" as ProductItem["category"],
  smallPrice: 200,
  mediumPrice: 260,
  toppingPrice: 30,
  descriptionAr:
    "٣ أدوار بسكوت باودر وبسكوت سليم وكريمة تشيز كيك فلافي + كوفي جوي مكسر.",
  descriptionEn:
    "3 tiers of biscuit powder, whole biscuits & fluffy cheesecake cream + cracked Coffee Joy.",
  badgeAr: "",
  badgeEn: "",
  image: "",
  toppingLayerImage: "",
  underToppingLayerImage: "",
  layerAccent: "#632713",
  defaultView: "layers" as "layers" | "photo",
  isActive: true,
  isOutOfStock: false,
};

export function AdminProductModal({
  open,
  isAr,
  editingProduct,
  initialStaticImage,
  staticProductPhotos,
  staticLayerPhotos,
  onUploadedPhoto,
  onSaved,
  onClose,
}: AdminProductModalProps) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingProduct) {
      setForm({
        nameAr: editingProduct.nameAr,
        nameEn: editingProduct.nameEn,
        toppingAr: editingProduct.toppingAr,
        toppingEn: editingProduct.toppingEn,
        category: editingProduct.category,
        smallPrice: editingProduct.smallPrice,
        mediumPrice: editingProduct.mediumPrice,
        toppingPrice: editingProduct.toppingPrice,
        descriptionAr: editingProduct.descriptionAr,
        descriptionEn: editingProduct.descriptionEn,
        badgeAr: editingProduct.badgeAr || "",
        badgeEn: editingProduct.badgeEn || "",
        image: hasRealProductPhoto(editingProduct) ? editingProduct.image : "",
        toppingLayerImage: editingProduct.toppingLayerImage || "",
        underToppingLayerImage: editingProduct.underToppingLayerImage || "",
        layerAccent: editingProduct.layerAccent || "#632713",
        defaultView:
          hasRealProductPhoto(editingProduct) && editingProduct.defaultView === "photo"
            ? "photo"
            : "layers",
        isActive: editingProduct.isActive !== false,
        isOutOfStock: Boolean(editingProduct.isOutOfStock),
      });
    } else {
      setForm({
        ...DEFAULT_FORM,
        image: initialStaticImage || "",
        defaultView: initialStaticImage ? "photo" : "layers",
      });
    }
  }, [open, editingProduct, initialStaticImage, staticProductPhotos]);

  if (!open) return null;

  const toppingLayerChoices = staticLayerPhotos.filter((f) =>
    f.filename.toLowerCase().startsWith("topping-")
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "products");
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(isAr ? data.errorAr || data.error : data.error);
        return;
      }
      const asset: StaticPhotoAsset = {
        url: data.url,
        filename: data.filename,
        folder: "products",
        sizeBytes: data.sizeBytes,
        modifiedAt: data.modifiedAt,
      };
      onUploadedPhoto(asset);
      setForm((prev) => ({
        ...prev,
        image: data.url,
        defaultView: prev.toppingLayerImage ? prev.defaultView : "photo",
      }));
    } catch {
      setError(
        isAr ? "حدث خطأ أثناء رفع الصورة محلياً" : "Local static upload failed"
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const endpoint = editingProduct
        ? `/api/admin/products/${encodeURIComponent(editingProduct.id)}`
        : "/api/admin/products";
      const method = editingProduct ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          smallPrice: Number(form.smallPrice),
          mediumPrice: Number(form.mediumPrice),
          toppingPrice: Number(form.toppingPrice),
          badgeAr: form.badgeAr.trim() || undefined,
          badgeEn: form.badgeEn.trim() || undefined,
          toppingLayerImage: form.toppingLayerImage.trim() || undefined,
          underToppingLayerImage:
            form.underToppingLayerImage.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(isAr ? data.errorAr || data.error : data.error);
        return;
      }
      onSaved(data.product);
      onClose();
    } catch {
      setError(isAr ? "فشل حفظ المنتج" : "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#332300]/70 p-3 sm:p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#EAD8C5] bg-[#FFF6E9] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAD8C5] bg-[#FFFBF4] px-5 py-4">
          <div>
            <h2 className="text-lg font-black text-[#632713]">
              {editingProduct
                ? isAr
                  ? "تعديل منتج وسعر"
                  : "Edit Product & Prices"
                : isAr
                  ? "إضافة منتج جديد على الصور الثابتة"
                  : "Add New Product (Static Photos Only)"}
            </h2>
            <p className="text-[11px] font-bold text-[#7D5540]">
              {isAr
                ? "الصور تُحفظ محلياً في ملفات الموقع الثابتة — لا يتم رفع أي صور على Supabase"
                : "Photos stay strictly local static assets — zero uploads to Supabase Storage"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAD8C5] bg-white text-[#632713] hover:bg-[#632713] hover:text-[#FFF6E9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-5"
        >
          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-extrabold text-red-700">
              {error}
            </div>
          )}

          {/* Static Photo Preview + Upload + Gallery Picker */}
          <div className="rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-black text-[#632713]">
                <ImageIcon className="h-4 w-4 text-[#C67D3B]" />
                <span>
                  {isAr
                    ? "١. صورة المنتج الثابتة (اختر من المكتبة أو ارفع صورة جديدة)"
                    : "1. Static Product Photo (Pick Existing or Upload Locally)"}
                </span>
              </label>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#632713] px-3.5 py-1.5 text-xs font-extrabold text-[#FFF6E9] hover:bg-[#491B0C] disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {uploading
                      ? isAr
                        ? "جاري الحفظ..."
                        : "Saving..."
                      : isAr
                        ? "رفع صورة جديدة"
                        : "Upload Static Photo"}
                  </span>
                </button>
              </div>
            </div>

            {/* Active Photo Preview OR Layers-Only State */}
            {form.image ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EAD8C5] bg-[#FFF6E9] p-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={form.image}
                    alt="Selected static preview"
                    className="h-16 w-16 shrink-0 rounded-xl object-cover border border-[#EAD8C5] bg-white"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-black text-[#632713]">
                      {isAr ? "المسار الثابت المختار:" : "Selected Local Static Path:"}
                    </p>
                    <p
                      dir="ltr"
                      className="truncate font-mono text-[11px] text-[#7D5540]"
                    >
                      {form.image}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      image: "",
                      defaultView: "layers",
                    }))
                  }
                  className="shrink-0 rounded-full border border-[#EAD8C5] bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#7D5540] hover:border-red-300 hover:text-red-700"
                >
                  {isAr ? "إزالة الصورة" : "Use Layers Only"}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-[#C67D3B]/60 bg-[#FFF6E9] p-3 text-xs">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#332300] text-[#FDD6B7]">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-black text-[#632713]">
                    {isAr
                      ? "عرض الطبقات المتحركة فقط (بدون صورة ثابتة حالياً)"
                      : "Animated Layers Only (No Static Photo Yet)"}
                  </p>
                  <p className="text-[11px] text-[#7D5540]">
                    {isAr
                      ? "سيظهر للعميل شكل الـ ١٤ طبقة المتحركة فقط حتى ترفع صورة حقيقية من الزر أعلاه."
                      : "Customers will only see the animated 14-layer visual until you upload a real photo above."}
                  </p>
                </div>
              </div>
            )}

            {/* Static Photo Picker Grid */}
            {staticProductPhotos.length > 0 && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-40 overflow-y-auto p-1">
                {staticProductPhotos.map((asset) => {
                  const selected =
                    form.image === asset.url ||
                    form.image === `/images/products/${asset.filename}`;
                  return (
                    <button
                      key={asset.filename}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, image: asset.url }))
                      }
                      title={asset.filename}
                      className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${
                        selected
                          ? "border-[#632713] ring-2 ring-[#C67D3B]/50"
                          : "border-[#EAD8C5] hover:border-[#C67D3B]"
                      }`}
                    >
                      <img
                        src={asset.url}
                        alt={asset.filename}
                        className="h-full w-full object-cover"
                      />
                      {selected && (
                        <span className="absolute top-1 end-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#632713] text-[#FFF6E9]">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Names & Toppings */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "اسم المنتج (عربي) *" : "Product Name (Arabic) *"}
              </label>
              <input
                type="text"
                required
                value={form.nameAr}
                onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                placeholder="كيك الطبقات بالبستاشيو"
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-sm font-bold text-[#632713]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "اسم المنتج (إنجليزي) *" : "Product Name (English) *"}
              </label>
              <input
                type="text"
                required
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                placeholder="Pistachio Layer Cake"
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-sm font-bold text-[#632713]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "اسم التوبينج (عربي)" : "Topping Label (Arabic)"}
              </label>
              <input
                type="text"
                value={form.toppingAr}
                onChange={(e) =>
                  setForm({ ...form, toppingAr: e.target.value })
                }
                placeholder="صوص بستاشيو"
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-sm font-bold text-[#632713]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "اسم التوبينج (إنجليزي)" : "Topping Label (English)"}
              </label>
              <input
                type="text"
                value={form.toppingEn}
                onChange={(e) =>
                  setForm({ ...form, toppingEn: e.target.value })
                }
                placeholder="Pistachio Sauce"
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-sm font-bold text-[#632713]"
              />
            </div>
          </div>

          {/* Category & Prices */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "التصنيف" : "Category"}
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value as ProductItem["category"],
                  })
                }
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
              >
                <option value="classic">{isAr ? "سادة أصلي" : "Original"}</option>
                <option value="sauce">{isAr ? "صوصات" : "Sauce"}</option>
                <option value="bar">{isAr ? "شوكولاتة بار" : "Choco Bar"}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "سعر الصغير (ج.م) *" : "Small Price (EGP) *"}
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.smallPrice}
                onChange={(e) =>
                  setForm({ ...form, smallPrice: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-sm font-black text-[#632713]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "سعر الوسط (ج.م) *" : "Medium Price (EGP) *"}
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.mediumPrice}
                onChange={(e) =>
                  setForm({ ...form, mediumPrice: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-sm font-black text-[#632713]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "سعر التوبينج (+)" : "Topping (+)"}
              </label>
              <input
                type="number"
                min={0}
                value={form.toppingPrice}
                onChange={(e) =>
                  setForm({ ...form, toppingPrice: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-sm font-black text-[#632713]"
              />
            </div>
          </div>

          {/* Display Mode & Optional Exploded Layer */}
          <div className="rounded-2xl border border-[#EAD8C5] bg-[#FFFBF4] p-4 space-y-3">
            <p className="flex items-center gap-1.5 text-xs font-black text-[#632713]">
              <Layers className="h-4 w-4 text-[#C67D3B]" />
              <span>
                {isAr
                  ? "طريقة العرض الافتراضية على المنيو"
                  : "Default Storefront Card Display"}
              </span>
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={form.defaultView}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultView: e.target.value as "layers" | "photo",
                  })
                }
                className="rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
              >
                <option value="photo">
                  {isAr
                    ? "عرض الصورة الثابتة للمنتج أولاً (مناسب للمنتجات الجديدة)"
                    : "Show Static Product Photo First (Best for new items)"}
                </option>
                <option value="layers">
                  {isAr
                    ? "عرض الطبقات المتحركة أولاً (١٤ طبقة)"
                    : "Show Animated Exploded Layers First"}
                </option>
              </select>

              <select
                value={form.toppingLayerImage}
                onChange={(e) =>
                  setForm({ ...form, toppingLayerImage: e.target.value })
                }
                className="rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
              >
                <option value="">
                  {isAr ? "بدون طبقة توبينج علوية" : "No custom topping layer"}
                </option>
                {toppingLayerChoices.map((layer) => (
                  <option
                    key={layer.filename}
                    value={`/images/layers/${layer.filename}`}
                  >
                    {layer.filename}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#632713] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.underToppingLayerImage)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      underToppingLayerImage: e.target.checked
                        ? LAYER_IMAGES.toppings.pagmen
                        : "",
                    })
                  }
                  className="h-4 w-4 accent-[#632713]"
                />
                <span>
                  {isAr
                    ? "إضافة طبقة شوكولاتة بلجيكي سائلة تحت التوبينج"
                    : "Add liquid Belgian chocolate under topping"}
                </span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#632713] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#632713]"
                />
                <span>{isAr ? "ظاهر في المنيو" : "Visible in Menu"}</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isOutOfStock}
                  onChange={(e) =>
                    setForm({ ...form, isOutOfStock: e.target.checked })
                  }
                  className="h-4 w-4 accent-amber-700"
                />
                <span>
                  {isAr ? "عرض كـ «نفذت الكمية» (Out of Stock)" : "Mark as Out of Stock"}
                </span>
              </label>
            </div>
          </div>

          {/* Badges & Descriptions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "بادج اختياري (عربي)" : "Optional Badge (Arabic)"}
              </label>
              <input
                type="text"
                value={form.badgeAr}
                onChange={(e) => setForm({ ...form, badgeAr: e.target.value })}
                placeholder="جديد 🔥"
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "بادج اختياري (إنجليزي)" : "Optional Badge (English)"}
              </label>
              <input
                type="text"
                value={form.badgeEn}
                onChange={(e) => setForm({ ...form, badgeEn: e.target.value })}
                placeholder="New Drop"
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-bold text-[#632713]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "الوصف (عربي)" : "Description (Arabic)"}
              </label>
              <textarea
                rows={2}
                value={form.descriptionAr}
                onChange={(e) =>
                  setForm({ ...form, descriptionAr: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-semibold text-[#632713]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#632713]">
                {isAr ? "الوصف (إنجليزي)" : "Description (English)"}
              </label>
              <textarea
                rows={2}
                value={form.descriptionEn}
                onChange={(e) =>
                  setForm({ ...form, descriptionEn: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAD8C5] bg-white px-3 py-2 text-xs font-semibold text-[#632713]"
              />
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-2 border-t border-[#EAD8C5] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#EAD8C5] bg-white px-5 py-2.5 text-xs font-extrabold text-[#632713]"
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-[#632713] px-6 py-2.5 text-xs font-black text-[#FFF6E9] hover:bg-[#491B0C] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {editingProduct
                  ? isAr
                    ? "حفظ التعديلات"
                    : "Save Changes"
                  : isAr
                    ? "إضافة المنتج للمنيو"
                    : "Add Product to Menu"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
