import type { Metadata } from "next";
import { Cairo, DM_Sans, Fredoka } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { BirthdayBannerAndModal } from "@/components/BirthdayBannerAndModal";
import { CartDrawer } from "@/components/CartDrawer";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { Footer } from "@/components/Footer";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-cairo",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
});

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fredoka",
});

export const metadata: Metadata = {
  title: "Kixol | Sweet Kixol — Layer Cake, Loyalty Club & Family Pre-Orders",
  description:
    "Sweet Kixol — One Bite, Big Smile. Order signature Spanish Layer Cake with custom toppings, join the 9+1 Loyalty QR Club with 50% birthday discount, and pre-order Family Size trays at Majaz Mall, 6th of October.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${dmSans.variable} ${fredoka.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col bg-[#FFF6E9] text-[#632713]">
        <AppProvider>
          <BirthdayBannerAndModal />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileBottomNav />
          <CartDrawer />
        </AppProvider>
      </body>
    </html>
  );
}
