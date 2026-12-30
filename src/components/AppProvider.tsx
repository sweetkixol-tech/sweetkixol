"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type {
  CustomerView,
  ExtraAddon,
  Lang,
  ProductItem,
  SizeId,
} from "@/lib/types";
import { EXTRA_TOPPINGS, PRODUCTS } from "@/lib/menu";

export interface CartItem {
  key: string;
  product: ProductItem;
  size: SizeId;
  unitPrice: number;
  quantity: number;
  extras: {
    id: string;
    nameEn: string;
    nameAr: string;
    price: number;
    quantity: number;
  }[];
}

export interface ToastNotice {
  id: number;
  textAr: string;
  textEn: string;
  action?: "open_cart" | "open_qr";
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  products: ProductItem[];
  extraToppings: ExtraAddon[];
  refreshCatalog: () => Promise<void>;
  customer: CustomerView | null;
  customerLoading: boolean;
  loginCustomer: (customer: CustomerView) => void;
  logoutCustomer: () => void;
  refreshCustomer: () => Promise<CustomerView | null>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (
    product: ProductItem,
    size: SizeId,
    extras?: CartItem["extras"],
    options?: { quantity?: number; openDrawer?: boolean }
  ) => void;
  updateCartQuantity: (key: string, delta: number) => void;
  removeCartItem: (key: string) => void;
  clearCart: () => void;
  birthdayModalOpen: boolean;
  setBirthdayModalOpen: (open: boolean) => void;
  quickQrOpen: boolean;
  setQuickQrOpen: (open: boolean) => void;
  toast: ToastNotice | null;
  showToast: (textAr: string, textEn: string, action?: ToastNotice["action"]) => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const STORAGE_CODE_KEY = "kixol_member_code";
const STORAGE_LANG_KEY = "kixol_lang";
const STORAGE_CART_KEY = "kixol_cart";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");
  const [products, setProducts] = useState<ProductItem[]>(PRODUCTS);
  const [extraToppings, setExtraToppings] =
    useState<ExtraAddon[]>(EXTRA_TOPPINGS);
  const [customer, setCustomer] = useState<CustomerView | null>(null);
  const [customerLoading, setCustomerLoading] = useState<boolean>(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setCartOpen] = useState<boolean>(false);
  const [birthdayModalOpen, setBirthdayModalOpen] = useState<boolean>(false);
  const [quickQrOpen, setQuickQrOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const birthdayShownForCodeRef = useRef<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFocusSyncRef = useRef<number>(0);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const showToast = useCallback(
    (textAr: string, textEn: string, action?: ToastNotice["action"]) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), textAr, textEn, action });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_LANG_KEY, next);
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "ar" ? "en" : "ar");
  }, [lang, setLang]);

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch("/api/catalog", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.products) && data.products.length > 0) {
        setProducts(data.products);
      }
      if (Array.isArray(data.extraToppings) && data.extraToppings.length > 0) {
        setExtraToppings(data.extraToppings);
      }
    } catch {
      // Keep current catalog fallback cleanly
    }
  }, []);

  const fetchCustomerByCode = useCallback(async (code: string) => {
    try {
      const res = await fetch(
        `/api/customers/${encodeURIComponent(code)}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        if (res.status === 404) {
          localStorage.removeItem(STORAGE_CODE_KEY);
          setCustomer(null);
        }
        return null;
      }
      const data = await res.json();
      if (data.customer) {
        setCustomer(data.customer);
        return data.customer as CustomerView;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const refreshCustomer = useCallback(async () => {
    if (typeof window === "undefined") return null;
    const saved = localStorage.getItem(STORAGE_CODE_KEY);
    if (!saved) return null;
    return fetchCustomerByCode(saved);
  }, [fetchCustomerByCode]);

  const loginCustomer = useCallback((c: CustomerView) => {
    setCustomer(c);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_CODE_KEY, c.memberCode);
    }
  }, []);

  const logoutCustomer = useCallback(() => {
    setCustomer(null);
    birthdayShownForCodeRef.current = null;
    setQuickQrOpen(false);
    if (typeof window !== "undefined") {
      localStorage.removeItem(STORAGE_CODE_KEY);
    }
  }, []);

  useEffect(() => {
    const savedLang = localStorage.getItem(STORAGE_LANG_KEY) as Lang | null;
    const initialLang: Lang = savedLang === "en" ? "en" : "ar";
    setLangState(initialLang);
    document.documentElement.lang = initialLang;
    document.documentElement.dir = initialLang === "ar" ? "rtl" : "ltr";

    try {
      const savedCart = localStorage.getItem(STORAGE_CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // Ignore corrupt cart storage
    }

    refreshCatalog();

    const savedCode = localStorage.getItem(STORAGE_CODE_KEY);
    if (savedCode) {
      fetchCustomerByCode(savedCode).finally(() => setCustomerLoading(false));
    } else {
      setCustomerLoading(false);
    }
  }, [fetchCustomerByCode, refreshCatalog]);

  useEffect(() => {
    const onFocus = () => {
      const now = Date.now();
      if (now - lastFocusSyncRef.current < 20000) return;
      lastFocusSyncRef.current = now;
      refreshCustomer();
      refreshCatalog();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refreshCustomer, refreshCatalog]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore
    }
  }, [cart]);

  useEffect(() => {
    if (
      customer &&
      customer.birthdayDiscountEligible &&
      birthdayShownForCodeRef.current !== customer.memberCode
    ) {
      birthdayShownForCodeRef.current = customer.memberCode;
      setBirthdayModalOpen(true);
    }
  }, [customer]);

  const addToCart = useCallback(
    (
      product: ProductItem,
      size: SizeId,
      extras: CartItem["extras"] = [],
      options?: { quantity?: number; openDrawer?: boolean }
    ) => {
      const qtyToAdd = Math.max(1, options?.quantity ?? 1);
      const unitPrice =
        size === "small" ? product.smallPrice : product.mediumPrice;
      const extrasKey = extras
        .map((e) => `${e.id}:${e.quantity}`)
        .sort()
        .join(",");
      const key = `${product.id}__${size}__${extrasKey}`;

      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: i.quantity + qtyToAdd } : i
          );
        }
        return [
          ...prev,
          {
            key,
            product,
            size,
            unitPrice,
            quantity: qtyToAdd,
            extras,
          },
        ];
      });

      if (options?.openDrawer) {
        setCartOpen(true);
      } else {
        showToast(
          `تمت إضافة ${product.nameAr} للسلة`,
          `Added ${product.nameEn} to your bag`,
          "open_cart"
        );
      }
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeCartItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => {
    const extrasSum = item.extras.reduce(
      (es, ex) => es + ex.price * ex.quantity,
      0
    );
    return sum + (item.unitPrice + extrasSum) * item.quantity;
  }, 0);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        products,
        extraToppings,
        refreshCatalog,
        customer,
        customerLoading,
        loginCustomer,
        logoutCustomer,
        refreshCustomer,
        cart,
        cartCount,
        cartSubtotal,
        isCartOpen,
        setCartOpen,
        addToCart,
        updateCartQuantity,
        removeCartItem,
        clearCart,
        birthdayModalOpen,
        setBirthdayModalOpen,
        quickQrOpen,
        setQuickQrOpen,
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
