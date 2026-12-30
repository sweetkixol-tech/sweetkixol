import type {
  ExtraAddon,
  FamilyBaseTopping,
  FamilyTrayOption,
  ProductItem,
} from "./types";

export const BRAND = {
  name: "Kixol",
  wordmark: "kixol",
  taglineEn: "One Bite, Big Smile",
  taglineAr: "قطمة واحدة، ابتسامة كبيرة",
  subtitleEn: "The world's best desserts. First time in Egypt.",
  subtitleAr: "أطعم حلويات في العالم.. لأول مرة في مصر.",
  locationEn: "Majaz Mall, Mall of Egypt Rd., 6th of October, Giza",
  locationAr: "مجاز مول، طريق مول مصر، ٦ أكتوبر، الجيزة",
  hoursEn: "Daily | 8:00 PM – 2:00 AM (Thu–Sat until 3:00 AM)",
  hoursAr: "يومياً | ٨ مساءً – ٢ صباحاً (الخميس–السبت حتى ٣ صباحاً)",
  phone: "01140951093",
  whatsappInternational: "201140951093",
  whatsappUrl: "https://wa.me/201140951093",
  instagramUrl: "https://instagram.com/kixol.egy",
  instagramHandle: "@kixol.egy",
  tiktokUrl: "https://tiktok.com/@kixol.egy",
  tiktokHandle: "@kixol.egy",
  mapsUrl: "https://maps.app.goo.gl/3RxfZhmR1c1ypjKj9",
  menuPdfUrl: "/menu/Kixol-Final-Menu.pdf",
  currency: "EGP",
  currencyAr: "ج.م",
};

export const BASE_PRICES = {
  small: 170,
  medium: 230,
};

export const LAYER_IMAGES = {
  biscuitPowder: "/images/layers/layer-loose-powder.png",
  darkWholeBiscuit: "/images/layers/layer-light-whole-biscuit.png?v=coffeejoy",
  cheesecakeCream: "/images/layers/layer-fluffy-cream.png",
  coffeeJoyCracked: "/images/layers/layer-coffee-joy-cracked.png",
  heroToppings: "/images/layers/layer-4-toppings.png",
  toppings: {
    pagmen: "/images/layers/topping-pagmen.png",
    lotus: "/images/layers/topping-lotus.png",
    nutella: "/images/layers/topping-nutella.png",
    kinderSauce: "/images/layers/topping-kinder-sauce.png?v=morgan",
    kitkat: "/images/layers/topping-kitkat.png",
    kinderBueno: "/images/layers/topping-kinder-bueno.png",
  },
};

export const EXTRA_TOPPING_LAYER_MAP: Record<string, string> = {
  "extra-pagmen": LAYER_IMAGES.toppings.pagmen,
  "extra-lotus": LAYER_IMAGES.toppings.lotus,
  "extra-nutella": LAYER_IMAGES.toppings.nutella,
  "extra-kinder-sauce": LAYER_IMAGES.toppings.kinderSauce,
  "extra-kitkat": LAYER_IMAGES.toppings.kitkat,
  "extra-kinder-bueno": LAYER_IMAGES.toppings.kinderBueno,
};

export const REMOVED_PLACEHOLDER_PRODUCT_IMAGES = new Set([
  "/images/products/original-plain.jpg",
  "/images/products/pagmen-chocolate.jpg",
  "/images/products/lotus-biscoff.jpg",
  "/images/products/nutella-sauce.jpg",
  "/images/products/kinder-sauce.jpg",
  "/images/products/kitkat-bar.jpg",
  "/images/products/kinder-bueno.jpg",
  "/images/products/classic-ganache.jpg",
  "/images/products/hero-layer-cake.jpg",
  "/images/products/family-tray.jpg",
]);

/**
 * Returns true ONLY when a product has a real uploaded/assigned static photo
 * (otherwise customers see the animated 14-layer view exclusively).
 */
export function hasRealProductPhoto(product?: { image?: string | null } | null): boolean {
  const img = String(product?.image || "").trim();
  if (!img) return false;
  if (REMOVED_PLACEHOLDER_PRODUCT_IMAGES.has(img)) return false;
  return img.startsWith("/images/") || img.startsWith("/api/static-images/");
}

export const PRODUCTS: ProductItem[] = [
  {
    id: "original-plain",
    slug: "original-plain",
    category: "classic",
    nameEn: "Original Layer Cake",
    nameAr: "كيك الطبقات الأصلي (سادة)",
    toppingEn: "Cracked Coffee Joy",
    toppingAr: "بسكوت كوفي جوي مكسر",
    toppingPrice: 0,
    smallPrice: BASE_PRICES.small,
    mediumPrice: BASE_PRICES.medium,
    descriptionEn:
      "3 repeating tiers of loose biscuit powder, whole light-brown biscuits & ultra-fluffy cheesecake cream, topped with crispy cracked Coffee Joy.",
    descriptionAr:
      "٣ أدوار متكررة من البسكوت الباودر والبسكوت السليم وكريمة التشيز كيك الفلافي، متزينة ببسكوت كوفي جوي مكسر.",
    badgeEn: "Original Base",
    badgeAr: "الأصلي",
    image: "",
    layerAccent: "#632713",
  },
  {
    id: "pagmen-chocolate",
    slug: "pagmen-chocolate",
    category: "sauce",
    nameEn: "Pagmen Chocolate Layer Cake",
    nameAr: "كيك الطبقات بصوص شوكولاتة باجمن",
    toppingEn: "Pagmen Chocolate Sauce",
    toppingAr: "صوص شوكولاتة باجمن",
    toppingPrice: 30,
    smallPrice: BASE_PRICES.small + 30,
    mediumPrice: BASE_PRICES.medium + 30,
    descriptionEn:
      "3 tiers of biscuit powder, dark whole biscuits & cheesecake cream + crunchy cracked Coffee Joy finished with molten Pagmen Belgian chocolate.",
    descriptionAr:
      "٣ أدوار بسكوت باودر وبسكوت بني سليم وكريمة تشيز كيك + كوفي جوي مكسر، متغرقة بصوص شوكولاتة باجمن البلجيكية الدافئة.",
    badgeEn: "Choco Lover",
    badgeAr: "لعشاق الشوكولاتة",
    image: "",
    toppingLayerImage: LAYER_IMAGES.toppings.pagmen,
    layerAccent: "#4A1E10",
  },
  {
    id: "lotus-biscoff",
    slug: "lotus-biscoff",
    category: "sauce",
    nameEn: "Lotus Biscoff Layer Cake",
    nameAr: "كيك الطبقات بصوص اللوتس",
    toppingEn: "Lotus Biscoff Sauce",
    toppingAr: "صوص اللوتس بيسكوف",
    toppingPrice: 20,
    smallPrice: BASE_PRICES.small + 20,
    mediumPrice: BASE_PRICES.medium + 20,
    descriptionEn:
      "3 tiers of biscuit powder, dark biscuits & cheesecake cream + cracked Coffee Joy topped generously with caramelized Lotus Biscoff sauce.",
    descriptionAr:
      "٣ أدوار بسكوت باودر وبسكوت بني سليم وكريمة تشيز كيك + كوفي جوي مكسر، مع طبقة غنية من صوص اللوتس المكرمل.",
    badgeEn: "Best Seller",
    badgeAr: "الأكثر طلباً",
    image: "",
    toppingLayerImage: LAYER_IMAGES.toppings.lotus,
    layerAccent: "#C67D3B",
  },
  {
    id: "nutella",
    slug: "nutella",
    category: "sauce",
    nameEn: "Nutella Layer Cake",
    nameAr: "كيك الطبقات بالنوتيلا",
    toppingEn: "Nutella Sauce",
    toppingAr: "صوص نوتيلا",
    toppingPrice: 20,
    smallPrice: BASE_PRICES.small + 20,
    mediumPrice: BASE_PRICES.medium + 20,
    descriptionEn:
      "3 tiers of biscuit powder, dark biscuits & velvety cheesecake cream + crunchy Coffee Joy shards topped with silky hazelnut Nutella.",
    descriptionAr:
      "٣ أدوار بسكوت باودر وبسكوت بني سليم وكريمة تشيز كيك + كوفي جوي مكسر، متزينة بصوص النوتيلا الغني بالبندق.",
    image: "",
    toppingLayerImage: LAYER_IMAGES.toppings.nutella,
    layerAccent: "#5B2B15",
  },
  {
    id: "kinder-sauce",
    slug: "kinder-sauce",
    category: "sauce",
    nameEn: "Kinder Sauce Layer Cake",
    nameAr: "كيك الطبقات بصوص الكيندر",
    toppingEn: "Kinder Sauce",
    toppingAr: "صوص كيندر",
    toppingPrice: 30,
    smallPrice: BASE_PRICES.small + 30,
    mediumPrice: BASE_PRICES.medium + 30,
    descriptionEn:
      "3 tiers of biscuit powder, dark biscuits & cheesecake cream + cracked Coffee Joy drizzled with milky hazelnut Kinder cream sauce.",
    descriptionAr:
      "٣ أدوار بسكوت باودر وبسكوت بني سليم وكريمة تشيز كيك + كوفي جوي مكسر، مع صوص الكيندر الكريمي بالحليب والبندق.",
    badgeEn: "Fan Favorite",
    badgeAr: "المفضل للجميع",
    image: "",
    toppingLayerImage: LAYER_IMAGES.toppings.kinderSauce,
    layerAccent: "#D8B07D",
  },
  {
    id: "kitkat",
    slug: "kitkat",
    category: "bar",
    nameEn: "KitKat Crunch Layer Cake",
    nameAr: "كيك الطبقات بالكيت كات",
    toppingEn: "Belgian Choco + KitKat Bar",
    toppingAr: "شوكولاتة بلجيكي + كيت كات",
    toppingPrice: 35,
    smallPrice: BASE_PRICES.small + 35,
    mediumPrice: BASE_PRICES.medium + 35,
    descriptionEn:
      "3 tiers of biscuit powder, whole biscuits & fluffy cheesecake cream + cracked Coffee Joy drenched in liquid Belgian chocolate & crispy KitKat bars.",
    descriptionAr:
      "٣ أدوار بسكوت باودر وبسكوت سليم وكريمة فلافي + كوفي جوي مكسر، متغرقة شوكولاتة بلجيكي سائلة وفوقها أصابع كيت كات مقرمشة.",
    image: "",
    underToppingLayerImage: LAYER_IMAGES.toppings.pagmen,
    toppingLayerImage: LAYER_IMAGES.toppings.kitkat,
    layerAccent: "#7A2D18",
  },
  {
    id: "kinder-bueno",
    slug: "kinder-bueno",
    category: "bar",
    nameEn: "Kinder Bueno Layer Cake",
    nameAr: "كيك الطبقات بالكيندر بوينو",
    toppingEn: "Belgian Choco + Kinder Bueno",
    toppingAr: "شوكولاتة بلجيكي + كيندر بوينو",
    toppingPrice: 35,
    smallPrice: BASE_PRICES.small + 35,
    mediumPrice: BASE_PRICES.medium + 35,
    descriptionEn:
      "3 tiers of biscuit powder, whole biscuits & fluffy cheesecake cream + cracked Coffee Joy drenched in liquid Belgian chocolate & crisp Kinder Bueno bars.",
    descriptionAr:
      "٣ أدوار بسكوت باودر وبسكوت سليم وكريمة فلافي + كوفي جوي مكسر، متغرقة شوكولاتة بلجيكي سائلة وفوقها قطع كيندر بوينو المقرمشة.",
    badgeEn: "Signature Hit",
    badgeAr: "الأكثر مبيعاً",
    image: "",
    underToppingLayerImage: LAYER_IMAGES.toppings.pagmen,
    toppingLayerImage: LAYER_IMAGES.toppings.kinderBueno,
    layerAccent: "#9C5A2B",
  },
];

export const EXTRA_TOPPINGS: ExtraAddon[] = [
  {
    id: "extra-pagmen",
    nameEn: "Extra Pagmen Chocolate Sauce",
    nameAr: "إكسترا صوص شوكولاتة باجمن",
    descriptionEn: "Side cup of molten Belgian chocolate sauce",
    descriptionAr: "كب جانبي من صوص شوكولاتة باجمن الغني",
    price: 30,
    category: "sauce",
  },
  {
    id: "extra-lotus",
    nameEn: "Extra Lotus Biscoff Sauce",
    nameAr: "إكسترا صوص لوتس بيسكوف",
    descriptionEn: "Warm caramelized Lotus Biscoff drizzle cup",
    descriptionAr: "كب صوص لوتس بيسكوف مكرمل دافئ",
    price: 20,
    category: "sauce",
  },
  {
    id: "extra-nutella",
    nameEn: "Extra Nutella Sauce",
    nameAr: "إكسترا صوص نوتيلا",
    descriptionEn: "Creamy hazelnut Nutella dipping cup",
    descriptionAr: "كب صوص نوتيلا بالبندق",
    price: 20,
    category: "sauce",
  },
  {
    id: "extra-kinder-sauce",
    nameEn: "Extra Kinder Sauce",
    nameAr: "إكسترا صوص كيندر",
    descriptionEn: "Silky milky-hazelnut Kinder sauce cup",
    descriptionAr: "كب صوص كيندر الكريمي بالحليب والبندق",
    price: 30,
    category: "sauce",
  },
  {
    id: "extra-kitkat",
    nameEn: "Extra KitKat Bar",
    nameAr: "إكسترا بار كيت كات",
    descriptionEn: "Full crispy KitKat chocolate wafer bar",
    descriptionAr: "بار شوكولاتة كيت كات مقرمش كامل",
    price: 35,
    category: "bar",
  },
  {
    id: "extra-kinder-bueno",
    nameEn: "Extra Kinder Bueno Bar",
    nameAr: "إكسترا بار كيندر بوينو",
    descriptionEn: "Crispy hazelnut-cream Kinder Bueno bar",
    descriptionAr: "بار شوكولاتة كيندر بوينو مقرمش",
    price: 35,
    category: "bar",
  },
  {
    id: "extra-biscuit-crunch",
    nameEn: "Extra Crushed Biscuit Crunch",
    nameAr: "إكسترا بسكويت مطحون مقرمش",
    descriptionEn: "Signature golden biscuit crumble box",
    descriptionAr: "علبة إضافية من بسكويت كيسول المقرمش",
    price: 25,
    category: "special",
  },
  {
    id: "extra-cream-layer",
    nameEn: "Extra Velvety Cream Boost",
    nameAr: "إكسترا طبقة كريمة مضاعفة",
    descriptionEn: "Double velvety signature cream inside the tray",
    descriptionAr: "طبقة كريمة إضافية غنية داخل الصينية",
    price: 45,
    category: "special",
  },
  {
    id: "extra-celebration-kit",
    nameEn: "Celebration Pack (Candle + Note)",
    nameAr: "باكج الاحتفال (شمعة + كارت إهداء)",
    descriptionEn: "Gold birthday candle, wooden spoons & handwritten card",
    descriptionAr: "شمعة ذهبية للاحتفال مع معالق خشب وكارت إهداء",
    price: 30,
    category: "special",
  },
];

export const FAMILY_TRAYS: FamilyTrayOption[] = [
  {
    id: "family-classic",
    nameEn: "Family Size Tray",
    nameAr: "صينية سايز العيلة",
    servesEn: "Serves 6 – 8 persons",
    servesAr: "تكفي ٦ – ٨ أفراد",
    price: 650,
    descriptionEn:
      "Freshly layered Spanish Layer Cake in our Kixol Family Eco-Box. Prepared to order with 24h advance notice.",
    descriptionAr:
      "كيك الطبقات الإسباني الطازج في بوكس العيلة من كيسول. تُجهّز خصيصاً بالطلب قبلها بيوم على الأقل.",
  },
  {
    id: "family-grand",
    nameEn: "Grand Family Gathering Tray",
    nameAr: "صينية اللمة الكبيرة (جامبو)",
    servesEn: "Serves 10 – 12 persons",
    servesAr: "تكفي ١٠ – ١٢ فرد",
    price: 950,
    descriptionEn:
      "Our largest sharing tray for birthdays, family nights & celebrations — extra deep tiers of biscuits, fluffy cheesecake cream & Coffee Joy.",
    descriptionAr:
      "أكبر حجم للمناسبات وأعياد الميلاد ولمّة العيلة — طبقات عميقة وغنية من البسكوت والكريمة الفلافي وكوفي جوي مكسر.",
  },
];

export const FAMILY_BASE_TOPPINGS: FamilyBaseTopping[] = [
  {
    id: "classic",
    nameEn: "Original Plain (Cracked Coffee Joy)",
    nameAr: "أصلي سادة (كوفي جوي مكسر)",
    price: 0,
  },
  {
    id: "half-lotus-nutella",
    nameEn: "Half Lotus Biscoff / Half Nutella",
    nameAr: "نص لوتس بيسكوف / نص نوتيلا",
    price: 65,
  },
  {
    id: "half-kinder-pagmen",
    nameEn: "Half Kinder Sauce / Half Pagmen Chocolate",
    nameAr: "نص صوص كيندر / نص شوكولاتة باجمن",
    price: 85,
  },
  {
    id: "half-bueno-kitkat",
    nameEn: "Half Kinder Bueno / Half KitKat Bar",
    nameAr: "نص كيندر بوينو / نص كيت كات",
    price: 110,
  },
  {
    id: "four-seasons-mix",
    nameEn: "4-Flavor Party Mix (Lotus + Nutella + Kinder + Bueno)",
    nameAr: "ميكس ٤ نكهات (لوتس + نوتيلا + كيندر + بوينو)",
    price: 130,
  },
  {
    id: "all-lotus",
    nameEn: "Full Lotus Biscoff",
    nameAr: "لوتس بيسكوف بالكامل",
    price: 70,
  },
  {
    id: "all-kinder-bueno",
    nameEn: "Full Kinder Bueno Overload",
    nameAr: "كيندر بوينو بالكامل",
    price: 120,
  },
];

export const PICKUP_TIME_SLOTS = [
  "8:00 PM",
  "8:30 PM",
  "9:00 PM",
  "9:30 PM",
  "10:00 PM",
  "10:30 PM",
  "11:00 PM",
  "11:30 PM",
  "12:00 AM",
  "12:30 AM",
  "1:00 AM",
  "1:30 AM",
];
