import type { Governorate, OrderStatus } from "./types";

export const TUNISIAN_GOVERNORATES: Governorate[] = [
  { code: "TUN", nameFr: "Tunis", nameAr: "تونس", deliveryFeeMillimes: 7000, estimatedDays: "24h" },
  { code: "ARI", nameFr: "Ariana", nameAr: "أريانة", deliveryFeeMillimes: 7000, estimatedDays: "24h" },
  { code: "BEN", nameFr: "Ben Arous", nameAr: "بن عروس", deliveryFeeMillimes: 7000, estimatedDays: "24h" },
  { code: "MAN", nameFr: "La Manouba", nameAr: "منوبة", deliveryFeeMillimes: 7000, estimatedDays: "24h" },
  { code: "NAB", nameFr: "Nabeul", nameAr: "نابل", deliveryFeeMillimes: 8000, estimatedDays: "24-48h" },
  { code: "ZAG", nameFr: "Zaghouan", nameAr: "زغوان", deliveryFeeMillimes: 8000, estimatedDays: "24-48h" },
  { code: "BIZ", nameFr: "Bizerte", nameAr: "بنزرت", deliveryFeeMillimes: 8000, estimatedDays: "24-48h" },
  { code: "BEJ", nameFr: "Béja", nameAr: "باجة", deliveryFeeMillimes: 8500, estimatedDays: "24-48h" },
  { code: "JEN", nameFr: "Jendouba", nameAr: "جندوبة", deliveryFeeMillimes: 8500, estimatedDays: "48h" },
  { code: "KEF", nameFr: "Le Kef", nameAr: "الكاف", deliveryFeeMillimes: 8500, estimatedDays: "48h" },
  { code: "SIL", nameFr: "Siliana", nameAr: "سليانة", deliveryFeeMillimes: 8500, estimatedDays: "48h" },
  { code: "SOU", nameFr: "Sousse", nameAr: "سوسة", deliveryFeeMillimes: 7500, estimatedDays: "24-48h" },
  { code: "MON", nameFr: "Monastir", nameAr: "المنستير", deliveryFeeMillimes: 7500, estimatedDays: "24-48h" },
  { code: "MAH", nameFr: "Mahdia", nameAr: "المهدية", deliveryFeeMillimes: 8000, estimatedDays: "24-48h" },
  { code: "SFA", nameFr: "Sfax", nameAr: "صفاقس", deliveryFeeMillimes: 8000, estimatedDays: "24-48h" },
  { code: "KAI", nameFr: "Kairouan", nameAr: "القيروان", deliveryFeeMillimes: 8000, estimatedDays: "24-48h" },
  { code: "KAS", nameFr: "Kasserine", nameAr: "القصرين", deliveryFeeMillimes: 9000, estimatedDays: "48h" },
  { code: "SID", nameFr: "Sidi Bouzid", nameAr: "سيدي بوزيد", deliveryFeeMillimes: 9000, estimatedDays: "48h" },
  { code: "GAB", nameFr: "Gabès", nameAr: "قابس", deliveryFeeMillimes: 9000, estimatedDays: "48h" },
  { code: "MED", nameFr: "Médenine", nameAr: "مدنين", deliveryFeeMillimes: 9500, estimatedDays: "48-72h" },
  { code: "TAT", nameFr: "Tataouine", nameAr: "تطاوين", deliveryFeeMillimes: 10000, estimatedDays: "48-72h" },
  { code: "GAF", nameFr: "Gafsa", nameAr: "قفصة", deliveryFeeMillimes: 9000, estimatedDays: "48h" },
  { code: "TOZ", nameFr: "Tozeur", nameAr: "توزر", deliveryFeeMillimes: 9500, estimatedDays: "48-72h" },
  { code: "KEB", nameFr: "Kébili", nameAr: "قبلي", deliveryFeeMillimes: 10000, estimatedDays: "48-72h" },
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { labelFr: string; labelAr: string; colorClass: string; stepIndex: number }
> = {
  nouvelle_commande: {
    labelFr: "Nouvelle commande",
    labelAr: "طلبية جديدة",
    colorClass: "bg-sky-100 text-sky-800 border-sky-200",
    stepIndex: 0,
  },
  a_confirmer: {
    labelFr: "À confirmer",
    labelAr: "قيد التأكيد",
    colorClass: "bg-amber-100 text-amber-800 border-amber-200",
    stepIndex: 1,
  },
  confirmee: {
    labelFr: "Confirmée",
    labelAr: "مؤكدة",
    colorClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    stepIndex: 2,
  },
  transmise_fournisseur: {
    labelFr: "Transmise au fournisseur",
    labelAr: "أُرسلت للمورد",
    colorClass: "bg-violet-100 text-violet-800 border-violet-200",
    stepIndex: 3,
  },
  en_livraison: {
    labelFr: "En livraison",
    labelAr: "في التوصيل",
    colorClass: "bg-blue-100 text-blue-800 border-blue-200",
    stepIndex: 4,
  },
  livree: {
    labelFr: "Livrée",
    labelAr: "تم التسليم",
    colorClass: "bg-teal-100 text-teal-800 border-teal-200",
    stepIndex: 5,
  },
  paiement_recu: {
    labelFr: "Paiement reçu",
    labelAr: "تم تحصيل المبلغ",
    colorClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    stepIndex: 6,
  },
  annulee: {
    labelFr: "Annulée",
    labelAr: "ملغاة",
    colorClass: "bg-rose-100 text-rose-800 border-rose-200",
    stepIndex: -1,
  },
  retournee: {
    labelFr: "Retournée",
    labelAr: "مرتجعة",
    colorClass: "bg-red-100 text-red-900 border-red-200",
    stepIndex: -1,
  },
  pas_de_reponse: {
    labelFr: "Pas de réponse",
    labelAr: "لا يوجد رد",
    colorClass: "bg-orange-100 text-orange-800 border-orange-200",
    stepIndex: -1,
  },
};

export const ORDER_PIPELINE_STEPS: OrderStatus[] = [
  "nouvelle_commande",
  "a_confirmer",
  "confirmee",
  "transmise_fournisseur",
  "en_livraison",
  "livree",
  "paiement_recu",
];

export const CANCELLATION_REASONS = [
  { code: "no_answer", fr: "Client injoignable après 3 tentatives", ar: "الحريف لا يرد بعد 3 محاولات" },
  { code: "changed_mind", fr: "Client a changé d'avis", ar: "الحريف غيّر رأيه" },
  { code: "fake_order", fr: "Numéro erroné / Commande fictive", ar: "رقم خاطئ / طلبية وهمية" },
  { code: "duplicate", fr: "Commande en double", ar: "طلبية مكررة" },
  { code: "refused_delivery", fr: "Refusé à la livraison", ar: "رفض الاستلام عند التوصيل" },
  { code: "out_of_stock", fr: "Rupture de stock", ar: "نفاد المخزون" },
];

export const RESERVED_SLUGS = new Set([
  "admin",
  "partner",
  "partners",
  "api",
  "login",
  "register",
  "track",
  "products",
  "product",
  "offers",
  "checkout",
  "cart",
  "about",
  "contact",
  "kuzan",
]);

export function formatTND(millimes: number, lang: "fr" | "ar" = "fr"): string {
  const value = (millimes / 1000).toFixed(3);
  return lang === "ar" ? `${value} د.ت` : `${value} DT`;
}

export function normalizeTunisianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("216") && digits.length >= 11) {
    return digits.slice(3, 11);
  }
  if (digits.startsWith("00216") && digits.length >= 13) {
    return digits.slice(5, 13);
  }
  return digits.slice(-8);
}

export function maskPhoneForPartner(normalized: string): string {
  if (normalized.length < 4) return "** *** ***";
  return `** *** ${normalized.slice(-3)}`;
}

export function getGovernorate(code: string): Governorate {
  return TUNISIAN_GOVERNORATES.find((g) => g.code === code) ?? TUNISIAN_GOVERNORATES[0];
}
