"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Cake,
  Menu,
  QrCode,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";

export function Navbar() {
  const pathname = usePathname();
  const {
    lang,
    toggleLang,
    customer,
    cartCount,
    setCartOpen,
    setBirthdayModalOpen,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAr = lang === "ar";
  const hasNotification = Boolean(
    customer &&
      (customer.birthdayDiscountEligible || customer.freeRewardsAvailable > 0)
  );

  const navLinks = [
    {
      href: "/",
      label: customer
        ? isAr
          ? "بار كود الولاء"
          : "My QR Card"
        : isAr
          ? "دخول / بار كود 9+1"
          : "QR Sign In",
      icon: QrCode,
      active: pathname === "/" || pathname === "/card" || pathname === "/join",
    },
    {
      href: "/menu",
      label: isAr ? "المنيو" : "Menu",
      icon: Cake,
      active: pathname === "/menu",
    },
    {
      href: "/family",
      label: isAr ? "سايز العيلة" : "Family Size",
      icon: Users,
      active: pathname === "/family",
      highlight: true,
    },
  ];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#EAD8C5] bg-[#FFF6E9]">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5 sm:px-6">
        {/* Kixol Wordmark Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 transition-transform hover:scale-[1.02]"
        >
          <div className="h-11 w-24 overflow-hidden flex items-center">
            <img
              src="/images/kixol-logo.png"
              alt="Kixol"
              className="h-20 w-auto object-contain mix-blend-multiply -mx-1"
            />
          </div>
          <span className="hidden text-xs font-semibold tracking-wide text-[#7D5540] md:inline-block border-s border-[#EAD8C5] ps-2.5">
            {isAr ? "قطمة واحدة، ابتسامة كبيرة" : "One Bite, Big Smile"}
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold transition-all ${
                  item.active
                    ? "bg-[#632713] text-[#FFF6E9] shadow-sm"
                    : item.highlight
                      ? "bg-[#FDD6B7]/55 text-[#632713] hover:bg-[#FDD6B7]"
                      : "text-[#632713] hover:bg-[#632713]/8"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Notification Bell for Birthday 50% / Free Reward */}
          {customer && (
            <button
              type="button"
              onClick={() => {
                if (customer.birthdayDiscountEligible) {
                  setBirthdayModalOpen(true);
                } else {
                  window.location.href = "/card";
                }
              }}
              aria-label={isAr ? "الإشعارات" : "Notifications"}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#EAD8C5] bg-[#FFFBF4] text-[#632713] transition hover:border-[#632713]"
            >
              <Bell className="h-4 w-4" />
              {hasNotification && (
                <span className="absolute -top-0.5 -end-0.5 flex h-3.5 w-3.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C67D3B] opacity-75" />
                  <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-[#C67D3B] border-2 border-[#FFF6E9]" />
                </span>
              )}
            </button>
          )}

          {/* Reservation Cart Button */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex items-center gap-1.5 rounded-full border border-[#EAD8C5] bg-[#FFFBF4] px-3.5 py-2 text-sm font-bold text-[#632713] transition hover:border-[#632713] hover:bg-white"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">
              {isAr ? "سلة الحجز" : "Reserve"}
            </span>
            {cartCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#632713] px-1.5 text-xs font-extrabold text-[#FFF6E9]">
                {cartCount}
              </span>
            )}
          </button>

          {/* Language Toggle */}
          <button
            type="button"
            onClick={toggleLang}
            className="rounded-full border border-[#EAD8C5] bg-[#FFFBF4] px-3 py-2 text-xs font-extrabold text-[#632713] transition hover:border-[#632713]"
          >
            {isAr ? "EN" : "عربي"}
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EAD8C5] bg-[#FFFBF4] text-[#632713] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-[#EAD8C5] bg-[#FFFBF4] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                    item.active
                      ? "bg-[#632713] text-[#FFF6E9]"
                      : "text-[#632713] hover:bg-[#FFF6E9]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
