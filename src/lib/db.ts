import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { hashPassword } from "./auth";
import {
  getGovernorate,
  maskPhoneForPartner,
  normalizeTunisianPhone,
  RESERVED_SLUGS,
} from "./tunisian-data";
import type {
  Category,
  CommissionLedgerEntry,
  Expense,
  KuzanDatabase,
  Offer,
  Order,
  OrderStatus,
  Partner,
  PartnerOrderView,
  PartnerProduct,
  Payout,
  Product,
  PublicProduct,
  RiskFlag,
  Supplier,
} from "./types";

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "kuzan-data")
  : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "kuzan-db.json");
let memoryFallbackDb: KuzanDatabase | null = null;

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

function createInitialSeed(): KuzanDatabase {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600000).toISOString();

  const users = [
    {
      id: "usr_superadmin",
      email: "admin@kuzan.tn",
      passwordHash: hashPassword("kuzan2026"),
      fullName: "Direction KUZAN",
      phone: "50123456",
      role: "super_admin" as const,
      isActive: true,
      createdAt: daysAgo(60),
    },
    {
      id: "usr_confirmateur",
      email: "confirm@kuzan.tn",
      passwordHash: hashPassword("kuzan2026"),
      fullName: "Amine (Confirmateur)",
      phone: "52111222",
      role: "confirmateur" as const,
      isActive: true,
      createdAt: daysAgo(45),
    },
    {
      id: "usr_mohamed",
      email: "mohamed@partner.tn",
      passwordHash: hashPassword("partner123"),
      fullName: "Mohamed Ben Ali",
      phone: "22334455",
      role: "partner" as const,
      isActive: true,
      createdAt: daysAgo(30),
    },
    {
      id: "usr_sara",
      email: "sara@partner.tn",
      passwordHash: hashPassword("partner123"),
      fullName: "Sara Trabelsi",
      phone: "98765432",
      role: "partner" as const,
      isActive: true,
      createdAt: daysAgo(22),
    },
    {
      id: "usr_ahmed",
      email: "ahmed@partner.tn",
      passwordHash: hashPassword("partner123"),
      fullName: "Ahmed Gharbi",
      phone: "55443322",
      role: "partner" as const,
      isActive: true,
      createdAt: daysAgo(1),
    },
  ];

  const partners: Partner[] = [
    {
      id: "prt_mohamed",
      userId: "usr_mohamed",
      slug: "mohamed",
      storeName: "Mohamed Tech & Style",
      bioFr: "Sélection exclusive d'accessoires high-tech et montres validés par KUZAN.",
      bioAr: "أفضل الإكسسوارات الذكية والساعات المختارة بعناية مع توصيل سريع.",
      phone: "22334455",
      city: "Tunis",
      payoutMethod: "D17",
      payoutAccount: "22334455",
      status: "approved",
      themeConfig: { accentColor: "#d97706" },
      approvedAt: daysAgo(29),
      createdAt: daysAgo(30),
    },
    {
      id: "prt_sara",
      userId: "usr_sara",
      slug: "sara",
      storeName: "Sara Beauty & Home",
      bioFr: "Beauté, maison et idées cadeaux avec paiement à la livraison partout en Tunisie.",
      bioAr: "منتجات التجميل والمنزل مع الدفع عند الاستلام في كامل الجمهورية.",
      phone: "98765432",
      city: "Sousse",
      payoutMethod: "Virement bancaire",
      payoutAccount: "TN59 1000 6035 1835 9847 8831",
      status: "approved",
      themeConfig: { accentColor: "#059669" },
      approvedAt: daysAgo(21),
      createdAt: daysAgo(22),
    },
    {
      id: "prt_ahmed",
      userId: "usr_ahmed",
      slug: "ahmed",
      storeName: "Ahmed Deals TN",
      bioFr: "Les meilleures offres du moment livrées en 24-48h.",
      bioAr: "أقوى العروض اليومية وتوصيل سريع في تونس.",
      phone: "55443322",
      city: "Sfax",
      payoutMethod: "D17",
      payoutAccount: "55443322",
      status: "pending",
      themeConfig: {},
      createdAt: daysAgo(1),
    },
  ];

  const suppliers: Supplier[] = [
    {
      id: "sup_atlas",
      name: "Atlas Import Tunis",
      contactName: "Karim Mansouri",
      phone: "71200300",
      city: "Ben Arous",
      isActive: true,
      createdAt: daysAgo(55),
    },
    {
      id: "sup_medina",
      name: "Medina Beauty & Home",
      contactName: "Nadia Jaziri",
      phone: "73400500",
      city: "Sousse",
      isActive: true,
      createdAt: daysAgo(40),
    },
  ];

  const categories: Category[] = [
    { id: "cat_tech", slug: "tech-audio", nameFr: "Tech & Audio", nameAr: "تكنولوجيا وصوتيات", sortOrder: 1, isActive: true },
    { id: "cat_watches", slug: "montres", nameFr: "Montres & Accessoires", nameAr: "ساعات وإكسسوارات", sortOrder: 2, isActive: true },
    { id: "cat_beauty", slug: "beaute", nameFr: "Beauté & Soin", nameAr: "الجمال والعناية", sortOrder: 3, isActive: true },
    { id: "cat_home", slug: "maison", nameFr: "Maison Intelligente", nameAr: "المنزل الذكي", sortOrder: 4, isActive: true },
  ];

  const products: Product[] = [
    {
      id: "prd_watch_ultra",
      sku: "KZN-WCH-001",
      slug: "kuzan-smartwatch-amoled-pro",
      categoryId: "cat_watches",
      supplierId: "sup_atlas",
      nameFr: "Montre Connectée KUZAN AMOLED Pro",
      nameAr: "ساعة ذكية KUZAN شاشة AMOLED برو",
      descriptionFr:
        "Écran AMOLED haute luminosité, appels Bluetooth HD, autonomie 7 jours, étanche IP68 avec 2 bracelets inclus (silicone + métal).",
      descriptionAr:
        "شاشة AMOLED عالية الوضوح، مكالمات بلوتوث، بطارية تدوم 7 أيام، مقاومة للماء IP68 مع سوارين إضافيين.",
      costPriceMillimes: 72000,
      salePriceMillimes: 129000,
      compareAtPriceMillimes: 165000,
      commissionType: "fixed",
      commissionValue: 18000,
      stockAvailable: 42,
      stockReserved: 3,
      images: [
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=80",
      ],
      adCreatives: [
        {
          id: "ad_1",
          type: "image",
          titleFr: "Visuel Facebook / Instagram (Carré 1:1)",
          titleAr: "تصميم إعلاني جاهز لفيسبوك وإنستغرام",
          url: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=1080&q=80",
          captionFr: "🔥 Montre AMOLED Pro + 2 bracelets à 129 DT seulement ! Paiement à la livraison partout en Tunisie 🇹🇳👇",
          captionAr: "🔥 ساعة AMOLED Pro مع سوارين بـ 129 دينار فقط! الدفع عند الاستلام في كامل الجمهورية 🇹🇳👇",
        },
        {
          id: "ad_2",
          type: "video",
          titleFr: "Script Vidéo TikTok / Reels (15s)",
          titleAr: "سكريبت فيديو تيك توك / ريلز جاهز",
          url: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1080&q=80",
          captionFr: "Hook: Tu cherches une montre classe sans payer 400 DT ? Regarde cet écran AMOLED...",
          captionAr: "الفكرة: ساعة أنيقة بشاشة AMOLED ومكالمات بلوتوث بسعر خيالي وتوصيل لباب الدار...",
        },
      ],
      isFeatured: true,
      isActive: true,
      createdAt: daysAgo(35),
    },
    {
      id: "prd_earbuds_anc",
      sku: "KZN-AUD-002",
      slug: "ecouteurs-kuzan-air-anc",
      categoryId: "cat_tech",
      supplierId: "sup_atlas",
      nameFr: "Écouteurs Sans Fil KUZAN Air ANC",
      nameAr: "سماعات لاسلكية KUZAN Air عازلة للضوضاء",
      descriptionFr:
        "Réduction active du bruit (ANC), basses profondes, boîtier de charge rapide USB-C avec 30h d'autonomie totale.",
      descriptionAr:
        "عزل ذكي للضوضاء، صوت نقي وقوي، علبة شحن سريع تدوم حتى 30 ساعة، متوافقة مع iPhone وAndroid.",
      costPriceMillimes: 45000,
      salePriceMillimes: 89000,
      compareAtPriceMillimes: 115000,
      commissionType: "fixed",
      commissionValue: 15000,
      stockAvailable: 68,
      stockReserved: 2,
      images: [
        "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80",
      ],
      adCreatives: [
        {
          id: "ad_3",
          type: "image",
          titleFr: "Story WhatsApp / Instagram",
          titleAr: "ستوري واتساب وإنستغرام",
          url: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1080&q=80",
          captionFr: "🎧 Son studio + réduction de bruit à 89 DT ! Livraison 24h-48h.",
          captionAr: "🎧 سماعات عازلة للضوضاء بـ 89 دينار فقط! التوصيل في 24-48 ساعة.",
        },
      ],
      isFeatured: true,
      isActive: true,
      createdAt: daysAgo(30),
    },
    {
      id: "prd_hair_styler",
      sku: "KZN-BTY-003",
      slug: "brosse-soufflante-5-en-1-pro",
      categoryId: "cat_beauty",
      supplierId: "sup_medina",
      nameFr: "Brosse Soufflante 5-en-1 SilkPro",
      nameAr: "مصفف الشعر الحراري 5 في 1 سيلك برو",
      descriptionFr:
        "Sèche, lisse et boucle sans abîmer les cheveux grâce à la technologie ionique. Livrée dans son coffret luxe.",
      descriptionAr:
        "تجفيف، تمليس وتجعيد بدون إتلاف الشعر بتقنية الأيونات. يأتي في علبة فاخرة مثالية كهدية.",
      costPriceMillimes: 84000,
      salePriceMillimes: 149000,
      compareAtPriceMillimes: 195000,
      commissionType: "fixed",
      commissionValue: 22000,
      stockAvailable: 25,
      stockReserved: 1,
      images: [
        "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?auto=format&fit=crop&w=900&q=80",
      ],
      adCreatives: [
        {
          id: "ad_4",
          type: "image",
          titleFr: "Post Avant/Après Beauté",
          titleAr: "منشور تجميل جاهز للنشر",
          url: "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?auto=format&fit=crop&w=1080&q=80",
          captionFr: "✨ Brushing salon à la maison en 10 minutes ! Coffret 5-en-1 à 149 DT.",
          captionAr: "✨ تسريحة الصالون في دارك في 10 دقائق! طقم 5 في 1 بـ 149 دينار.",
        },
      ],
      isFeatured: true,
      isActive: true,
      createdAt: daysAgo(25),
    },
    {
      id: "prd_coffee_portable",
      sku: "KZN-HOM-004",
      slug: "machine-expresso-portable-nomad",
      categoryId: "cat_home",
      supplierId: "sup_medina",
      nameFr: "Machine Expresso Portable Nomad USB-C",
      nameAr: "آلة إسبريسو محمولة Nomad بالشحن السريع",
      descriptionFr:
        "Préparez un vrai expresso crémeux au bureau, en voiture ou en voyage. Compatible capsules Nespresso et café moulu.",
      descriptionAr:
        "حضّر قهوة إسبريسو حقيقية في المكتب أو السيارة أو السفر. متوافقة مع كبسولات نسبريسو والقهوة المطحونة.",
      costPriceMillimes: 68000,
      salePriceMillimes: 119000,
      compareAtPriceMillimes: 145000,
      commissionType: "fixed",
      commissionValue: 16000,
      stockAvailable: 19,
      stockReserved: 0,
      images: [
        "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&q=80",
      ],
      adCreatives: [
        {
          id: "ad_5",
          type: "image",
          titleFr: "Visuel Lifestyle Café",
          titleAr: "صورة إعلانية لعشاق القهوة",
          url: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1080&q=80",
          captionFr: "☕ Ton expresso partout où tu vas ! Rechargeable USB-C — 119 DT seulement.",
          captionAr: "☕ قهوتك معاك وين ما تمشي! تشحن بالـ USB-C بـ 119 دينار فقط.",
        },
      ],
      isFeatured: true,
      isActive: true,
      createdAt: daysAgo(18),
    },
    {
      id: "prd_perfume_oud",
      sku: "KZN-BTY-005",
      slug: "coffret-parfum-oud-royal-100ml",
      categoryId: "cat_beauty",
      supplierId: "sup_medina",
      nameFr: "Coffret Parfum Oud Royal 100ml + Mini",
      nameAr: "طقم عطر عود رويال 100 مل + عطر جيب",
      descriptionFr:
        "Extrait de parfum longue tenue aux notes boisées d'oud, ambre et vanille. Livré avec vaporisateur de poche 15ml.",
      descriptionAr:
        "عطر فاخر ثابت طوال اليوم بنفحات العود والعنبر والفانيليا، مرفق بعبوة جيب 15 مل.",
      costPriceMillimes: 39000,
      salePriceMillimes: 79000,
      compareAtPriceMillimes: 99000,
      commissionType: "fixed",
      commissionValue: 14000,
      stockAvailable: 54,
      stockReserved: 1,
      images: [
        "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=80",
      ],
      adCreatives: [],
      isFeatured: false,
      isActive: true,
      createdAt: daysAgo(14),
    },
    {
      id: "prd_led_projector",
      sku: "KZN-HOM-006",
      slug: "mini-projecteur-cinema-hd-wifi",
      categoryId: "cat_home",
      supplierId: "sup_atlas",
      nameFr: "Mini Projecteur Cinéma HD WiFi",
      nameAr: "بروجيكتور سينما منزلي ذكي HD WiFi",
      descriptionFr:
        "Transformez n'importe quel mur en écran cinéma 120 pouces. WiFi intégré, HDMI, USB et haut-parleur stéréo.",
      descriptionAr:
        "حوّل أي جدار إلى شاشة سينما 120 بوصة. يدعم WiFi وHDMI وUSB مع مكبر صوت مدمج.",
      costPriceMillimes: 118000,
      salePriceMillimes: 189000,
      compareAtPriceMillimes: 240000,
      commissionType: "fixed",
      commissionValue: 25000,
      stockAvailable: 12,
      stockReserved: 0,
      images: [
        "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=900&q=80",
      ],
      adCreatives: [],
      isFeatured: false,
      isActive: true,
      createdAt: daysAgo(10),
    },
  ];

  const offers: Offer[] = [
    {
      id: "ofr_buy2_earbuds",
      type: "buy_x_price",
      titleFr: "Achetez 2 Écouteurs Air ANC à 159 DT",
      titleAr: "اشترِ 2 سماعات Air ANC بـ 159 د.ت فقط",
      descriptionFr: "Économisez 19 DT sur le lot de 2 ! Commission partenaire bonifiée à 35 DT le lot.",
      descriptionAr: "وفّر 19 دينار على العرض! عمولة شريك مميزة 35 د.ت على الباقة.",
      productId: "prd_earbuds_anc",
      minQuantity: 2,
      bundlePriceMillimes: 159000,
      partnerCommissionOverrideMillimes: 35000,
      isActive: true,
      createdAt: daysAgo(12),
    },
    {
      id: "ofr_promo_welcome",
      type: "promo_code",
      titleFr: "Code Promo Bienvenue -10%",
      titleAr: "كود خصم ترحيبي -10%",
      descriptionFr: "Utilisez le code KUZAN10 lors de votre commande pour profiter de 10% de remise immédiate.",
      descriptionAr: "استعمل الكود KUZAN10 عند الطلب للحصول على تخفيض فوري 10%.",
      minQuantity: 1,
      discountPercent: 10,
      promoCode: "KUZAN10",
      isActive: true,
      createdAt: daysAgo(20),
    },
    {
      id: "ofr_flash_watch",
      type: "flash_sale",
      titleFr: "Vente Flash — Pack Duo Montre AMOLED (2 pièces à 235 DT)",
      titleAr: "عرض فلاش — باقة ساعتين AMOLED بـ 235 د.ت",
      descriptionFr: "Offre limitée : 2 montres AMOLED Pro avec livraison prioritaire.",
      descriptionAr: "عرض محدود: ساعتان AMOLED Pro بسعر استثنائي وتوصيل سريع.",
      productId: "prd_watch_ultra",
      minQuantity: 2,
      bundlePriceMillimes: 235000,
      partnerCommissionOverrideMillimes: 40000,
      endsAt: new Date(now.getTime() + 4 * 86400000).toISOString(),
      isActive: true,
      createdAt: daysAgo(3),
    },
  ];

  const orders: Order[] = [
    {
      id: "ord_1001",
      orderNumber: "KZN-20261220-1001",
      partnerId: "prt_mohamed",
      partnerSlug: "mohamed",
      partnerStoreName: "Mohamed Tech & Style",
      status: "paiement_recu",
      customerName: "Youssef Khelifi",
      customerPhone: "28 451 902",
      customerPhoneNormalized: "28451902",
      governorateCode: "TUN",
      city: "La Marsa",
      address: "Avenue Habib Bourguiba, Imm. 12",
      items: [
        {
          productId: "prd_watch_ultra",
          productSlug: "kuzan-smartwatch-amoled-pro",
          productNameFr: "Montre Connectée KUZAN AMOLED Pro",
          productNameAr: "ساعة ذكية KUZAN شاشة AMOLED برو",
          quantity: 1,
          unitPriceMillimes: 129000,
          unitCostMillimes: 72000,
          unitCommissionMillimes: 18000,
          lineTotalMillimes: 129000,
        },
      ],
      subtotalMillimes: 129000,
      deliveryFeeMillimes: 7000,
      discountMillimes: 0,
      totalMillimes: 136000,
      partnerCommissionMillimes: 18000,
      costTotalMillimes: 72000,
      netProfitMillimes: 39000,
      riskFlags: [],
      history: [
        { toStatus: "nouvelle_commande", changedByName: "Système", createdAt: daysAgo(7) },
        { fromStatus: "nouvelle_commande", toStatus: "confirmee", changedByName: "Amine (Confirmateur)", createdAt: daysAgo(6) },
        { fromStatus: "confirmee", toStatus: "livree", changedByName: "Direction KUZAN", createdAt: daysAgo(5) },
        { fromStatus: "livree", toStatus: "paiement_recu", changedByName: "Direction KUZAN", note: "Encaissé transporteur", createdAt: daysAgo(4) },
      ],
      createdAt: daysAgo(7),
      updatedAt: daysAgo(4),
    },
    {
      id: "ord_1002",
      orderNumber: "KZN-20261222-1002",
      partnerId: "prt_mohamed",
      partnerSlug: "mohamed",
      partnerStoreName: "Mohamed Tech & Style",
      status: "paiement_recu",
      customerName: "Mehdi Ben Salah",
      customerPhone: "54 908 112",
      customerPhoneNormalized: "54908112",
      governorateCode: "ARI",
      city: "Ennasr 2",
      address: "Rue Hédi Nouira, Appt 4",
      items: [
        {
          productId: "prd_earbuds_anc",
          productSlug: "ecouteurs-kuzan-air-anc",
          productNameFr: "Écouteurs Sans Fil KUZAN Air ANC",
          productNameAr: "سماعات لاسلكية KUZAN Air عازلة للضوضاء",
          quantity: 2,
          unitPriceMillimes: 79500,
          unitCostMillimes: 45000,
          unitCommissionMillimes: 17500,
          lineTotalMillimes: 159000,
        },
      ],
      appliedOfferTitle: "Achetez 2 Écouteurs Air ANC à 159 DT",
      subtotalMillimes: 159000,
      deliveryFeeMillimes: 7000,
      discountMillimes: 19000,
      totalMillimes: 166000,
      partnerCommissionMillimes: 35000,
      costTotalMillimes: 90000,
      netProfitMillimes: 34000,
      riskFlags: [],
      history: [
        { toStatus: "nouvelle_commande", changedByName: "Système", createdAt: daysAgo(5) },
        { fromStatus: "nouvelle_commande", toStatus: "paiement_recu", changedByName: "Direction KUZAN", createdAt: daysAgo(2) },
      ],
      createdAt: daysAgo(5),
      updatedAt: daysAgo(2),
    },
    {
      id: "ord_1003",
      orderNumber: "KZN-20261224-1003",
      partnerId: "prt_sara",
      partnerSlug: "sara",
      partnerStoreName: "Sara Beauty & Home",
      status: "paiement_recu",
      customerName: "Ines Hammami",
      customerPhone: "92 310 448",
      customerPhoneNormalized: "92310448",
      governorateCode: "SOU",
      city: "Hammam Sousse",
      address: "Route Touristique, Résidence Yasmin",
      items: [
        {
          productId: "prd_hair_styler",
          productSlug: "brosse-soufflante-5-en-1-pro",
          productNameFr: "Brosse Soufflante 5-en-1 SilkPro",
          productNameAr: "مصفف الشعر الحراري 5 في 1 سيلك برو",
          quantity: 1,
          unitPriceMillimes: 149000,
          unitCostMillimes: 84000,
          unitCommissionMillimes: 22000,
          lineTotalMillimes: 149000,
        },
      ],
      subtotalMillimes: 149000,
      deliveryFeeMillimes: 7500,
      discountMillimes: 0,
      totalMillimes: 156500,
      partnerCommissionMillimes: 22000,
      costTotalMillimes: 84000,
      netProfitMillimes: 43000,
      riskFlags: [],
      history: [
        { toStatus: "nouvelle_commande", changedByName: "Système", createdAt: daysAgo(3) },
        { fromStatus: "nouvelle_commande", toStatus: "paiement_recu", changedByName: "Direction KUZAN", createdAt: daysAgo(1) },
      ],
      createdAt: daysAgo(3),
      updatedAt: daysAgo(1),
    },
    {
      id: "ord_1004",
      orderNumber: "KZN-20261225-1004",
      partnerId: "prt_mohamed",
      partnerSlug: "mohamed",
      partnerStoreName: "Mohamed Tech & Style",
      status: "en_livraison",
      customerName: "Bilel Maalej",
      customerPhone: "29 887 601",
      customerPhoneNormalized: "29887601",
      governorateCode: "SFA",
      city: "Sfax Ville",
      address: "Route Gremda Km 3",
      items: [
        {
          productId: "prd_watch_ultra",
          productSlug: "kuzan-smartwatch-amoled-pro",
          productNameFr: "Montre Connectée KUZAN AMOLED Pro",
          productNameAr: "ساعة ذكية KUZAN شاشة AMOLED برو",
          quantity: 1,
          unitPriceMillimes: 129000,
          unitCostMillimes: 72000,
          unitCommissionMillimes: 18000,
          lineTotalMillimes: 129000,
        },
      ],
      subtotalMillimes: 129000,
      deliveryFeeMillimes: 8000,
      discountMillimes: 0,
      totalMillimes: 137000,
      partnerCommissionMillimes: 18000,
      costTotalMillimes: 72000,
      netProfitMillimes: 39000,
      riskFlags: [],
      history: [
        { toStatus: "nouvelle_commande", changedByName: "Système", createdAt: daysAgo(2) },
        { fromStatus: "nouvelle_commande", toStatus: "confirmee", changedByName: "Amine (Confirmateur)", createdAt: daysAgo(2) },
        { fromStatus: "confirmee", toStatus: "en_livraison", changedByName: "Direction KUZAN", createdAt: daysAgo(1) },
      ],
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    },
    {
      id: "ord_1005",
      orderNumber: "KZN-20261226-1005",
      partnerId: "prt_sara",
      partnerSlug: "sara",
      partnerStoreName: "Sara Beauty & Home",
      status: "retournee",
      customerName: "Rami Bouazizi",
      customerPhone: "58 112 334",
      customerPhoneNormalized: "58112334",
      governorateCode: "NAB",
      city: "Hammamet",
      address: "Avenue des Nations Unies",
      items: [
        {
          productId: "prd_perfume_oud",
          productSlug: "coffret-parfum-oud-royal-100ml",
          productNameFr: "Coffret Parfum Oud Royal 100ml + Mini",
          productNameAr: "طقم عطر عود رويال 100 مل + عطر جيب",
          quantity: 1,
          unitPriceMillimes: 79000,
          unitCostMillimes: 39000,
          unitCommissionMillimes: 14000,
          lineTotalMillimes: 79000,
        },
      ],
      subtotalMillimes: 79000,
      deliveryFeeMillimes: 8000,
      discountMillimes: 0,
      totalMillimes: 87000,
      partnerCommissionMillimes: 14000,
      costTotalMillimes: 39000,
      netProfitMillimes: 0,
      riskFlags: [],
      cancellationReason: "Refusé à la livraison",
      history: [
        { toStatus: "nouvelle_commande", changedByName: "Système", createdAt: daysAgo(4) },
        { fromStatus: "nouvelle_commande", toStatus: "retournee", changedByName: "Direction KUZAN", note: "Refusé à la livraison", createdAt: daysAgo(1) },
      ],
      createdAt: daysAgo(4),
      updatedAt: daysAgo(1),
    },
    {
      id: "ord_1006",
      orderNumber: "KZN-20261227-1006",
      partnerId: "prt_sara",
      partnerSlug: "sara",
      partnerStoreName: "Sara Beauty & Home",
      status: "nouvelle_commande",
      customerName: "Rami B.",
      customerPhone: "58 112 334",
      customerPhoneNormalized: "58112334",
      governorateCode: "NAB",
      city: "Hammamet",
      address: "Centre ville Hammamet",
      items: [
        {
          productId: "prd_coffee_portable",
          productSlug: "machine-expresso-portable-nomad",
          productNameFr: "Machine Expresso Portable Nomad USB-C",
          productNameAr: "آلة إسبريسو محمولة Nomad بالشحن السريع",
          quantity: 1,
          unitPriceMillimes: 119000,
          unitCostMillimes: 68000,
          unitCommissionMillimes: 16000,
          lineTotalMillimes: 119000,
        },
      ],
      subtotalMillimes: 119000,
      deliveryFeeMillimes: 8000,
      discountMillimes: 0,
      totalMillimes: 127000,
      partnerCommissionMillimes: 16000,
      costTotalMillimes: 68000,
      netProfitMillimes: 35000,
      riskFlags: [
        {
          code: "PREVIOUS_RETURNED_OR_CANCELLED",
          severity: "danger",
          messageFr: "Alerte : 1 commande précédente annulée ou retournée sur ce numéro (KZN-20261226-1005).",
          messageAr: "تنبيه: توجد طلبية سابقة ملغاة أو مرتجعة لهذا الرقم (KZN-20261226-1005).",
        },
      ],
      history: [
        { toStatus: "nouvelle_commande", changedByName: "Système", createdAt: hoursAgo(3) },
      ],
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(3),
    },
  ];

  const ledger: CommissionLedgerEntry[] = [
    {
      id: "ldg_1",
      partnerId: "prt_mohamed",
      orderId: "ord_1001",
      orderNumber: "KZN-20261220-1001",
      type: "eligible",
      amountMillimes: 18000,
      note: "Paiement reçu — Commission acquise",
      createdByName: "Direction KUZAN",
      createdAt: daysAgo(4),
    },
    {
      id: "ldg_2",
      partnerId: "prt_mohamed",
      orderId: "ord_1002",
      orderNumber: "KZN-20261222-1002",
      type: "eligible",
      amountMillimes: 35000,
      note: "Paiement reçu — Commission Pack 2x",
      createdByName: "Direction KUZAN",
      createdAt: daysAgo(2),
    },
    {
      id: "ldg_3",
      partnerId: "prt_mohamed",
      orderId: "ord_1004",
      orderNumber: "KZN-20261225-1004",
      type: "pending",
      amountMillimes: 18000,
      note: "Commande en cours de livraison",
      createdByName: "Système",
      createdAt: daysAgo(2),
    },
    {
      id: "ldg_4",
      partnerId: "prt_mohamed",
      type: "payout",
      amountMillimes: 20000,
      note: "Avance D17 #D17-99412",
      createdByName: "Direction KUZAN",
      createdAt: daysAgo(1),
    },
    {
      id: "ldg_5",
      partnerId: "prt_sara",
      orderId: "ord_1003",
      orderNumber: "KZN-20261224-1003",
      type: "eligible",
      amountMillimes: 22000,
      note: "Paiement reçu — Commission acquise",
      createdByName: "Direction KUZAN",
      createdAt: daysAgo(1),
    },
    {
      id: "ldg_6",
      partnerId: "prt_sara",
      orderId: "ord_1005",
      orderNumber: "KZN-20261226-1005",
      type: "voided",
      amountMillimes: 14000,
      note: "Commande retournée — Commission annulée",
      createdByName: "Direction KUZAN",
      createdAt: daysAgo(1),
    },
    {
      id: "ldg_7",
      partnerId: "prt_sara",
      orderId: "ord_1006",
      orderNumber: "KZN-20261227-1006",
      type: "pending",
      amountMillimes: 16000,
      note: "Nouvelle commande en attente de confirmation",
      createdByName: "Système",
      createdAt: hoursAgo(3),
    },
  ];

  const payouts: Payout[] = [
    {
      id: "pay_1",
      partnerId: "prt_mohamed",
      amountMillimes: 20000,
      method: "D17",
      reference: "D17-99412",
      note: "Paiement hebdomadaire",
      paidByName: "Direction KUZAN",
      paidAt: daysAgo(1),
    },
  ];

  const expenses: Expense[] = [
    {
      id: "exp_1",
      category: "packaging",
      label: "Cartons & emballages sécurisés KUZAN (lot 200)",
      amountMillimes: 48000,
      incurredOn: daysAgo(10).slice(0, 10),
      createdAt: daysAgo(10),
    },
    {
      id: "exp_2",
      category: "delivery_loss",
      label: "Frais retour transporteur (KZN-20261226-1005)",
      amountMillimes: 8000,
      incurredOn: daysAgo(1).slice(0, 10),
      createdAt: daysAgo(1),
    },
  ];

  return {
    users,
    partners,
    suppliers,
    categories,
    products,
    offers,
    orders,
    ledger,
    payouts,
    expenses,
  };
}

export function readDb(): KuzanDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      const seed = memoryFallbackDb ?? createInitialSeed();
      writeDb(seed);
      return seed;
    }
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as KuzanDatabase;
    memoryFallbackDb = parsed;
    return parsed;
  } catch {
    if (!memoryFallbackDb) {
      memoryFallbackDb = createInitialSeed();
    }
    return memoryFallbackDb;
  }
}

export function writeDb(db: KuzanDatabase): void {
  memoryFallbackDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmpPath, DB_PATH);
  } catch {
    // Keep in-memory fallback active on read-only serverless filesystems
  }
}

// ----------------------------------------------------------------------------
// DOMAIN CALCULATIONS & SAFE PROJECTIONS
// ----------------------------------------------------------------------------

export function calculateUnitCommission(product: Product): number {
  if (product.commissionType === "percent") {
    return Math.round((product.salePriceMillimes * product.commissionValue) / 100);
  }
  return product.commissionValue;
}

export function toPublicProducts(db: KuzanDatabase): PublicProduct[] {
  const catMap = new Map(db.categories.map((c) => [c.id, c]));
  return db.products
    .filter((p) => p.isActive)
    .map((p) => {
      const cat = catMap.get(p.categoryId);
      return {
        id: p.id,
        sku: p.sku,
        slug: p.slug,
        categoryId: p.categoryId,
        nameFr: p.nameFr,
        nameAr: p.nameAr,
        descriptionFr: p.descriptionFr,
        descriptionAr: p.descriptionAr,
        salePriceMillimes: p.salePriceMillimes,
        compareAtPriceMillimes: p.compareAtPriceMillimes,
        stockAvailable: p.stockAvailable,
        stockReserved: p.stockReserved,
        images: p.images,
        isFeatured: p.isFeatured,
        isActive: p.isActive,
        createdAt: p.createdAt,
        categoryNameFr: cat?.nameFr ?? "",
        categoryNameAr: cat?.nameAr ?? "",
      };
    });
}

export function toPartnerProducts(db: KuzanDatabase): PartnerProduct[] {
  const catMap = new Map(db.categories.map((c) => [c.id, c]));
  return db.products
    .filter((p) => p.isActive)
    .map((p) => {
      const cat = catMap.get(p.categoryId);
      return {
        id: p.id,
        sku: p.sku,
        slug: p.slug,
        categoryId: p.categoryId,
        nameFr: p.nameFr,
        nameAr: p.nameAr,
        descriptionFr: p.descriptionFr,
        descriptionAr: p.descriptionAr,
        salePriceMillimes: p.salePriceMillimes,
        compareAtPriceMillimes: p.compareAtPriceMillimes,
        commissionType: p.commissionType,
        commissionValue: p.commissionValue,
        stockAvailable: p.stockAvailable,
        stockReserved: p.stockReserved,
        images: p.images,
        adCreatives: p.adCreatives,
        isFeatured: p.isFeatured,
        isActive: p.isActive,
        createdAt: p.createdAt,
        categoryNameFr: cat?.nameFr ?? "",
        categoryNameAr: cat?.nameAr ?? "",
        calculatedUnitCommissionMillimes: calculateUnitCommission(p),
      };
    });
}

export function getPartnerBalances(db: KuzanDatabase, partnerId: string) {
  const entries = db.ledger.filter((l) => l.partnerId === partnerId);
  let pendingMillimes = 0;
  let eligibleMillimes = 0;
  let paidMillimes = 0;
  let voidedMillimes = 0;

  for (const e of entries) {
    if (e.type === "pending") pendingMillimes += e.amountMillimes;
    else if (e.type === "eligible") eligibleMillimes += e.amountMillimes;
    else if (e.type === "payout") paidMillimes += e.amountMillimes;
    else if (e.type === "voided") voidedMillimes += e.amountMillimes;
  }

  const remainingMillimes = Math.max(0, eligibleMillimes - paidMillimes);

  return {
    pendingMillimes,
    eligibleMillimes,
    paidMillimes,
    remainingMillimes,
    voidedMillimes,
  };
}

export function getPartnerOrdersSafe(db: KuzanDatabase, partnerId: string): PartnerOrderView[] {
  return db.orders
    .filter((o) => o.partnerId === partnerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((o) => {
      const ledgerEntry = db.ledger.find((l) => l.orderId === o.id && l.partnerId === partnerId);
      const commissionState =
        ledgerEntry?.type === "eligible"
          ? "eligible"
          : ledgerEntry?.type === "voided"
            ? "voided"
            : "pending";
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        customerFirstName: o.customerName.split(" ")[0] || "Client",
        customerPhoneMasked: maskPhoneForPartner(o.customerPhoneNormalized),
        governorateCode: o.governorateCode,
        city: o.city,
        itemsSummary: o.items.map((i) => `${i.quantity}x ${i.productNameFr}`).join(", "),
        totalMillimes: o.totalMillimes,
        partnerCommissionMillimes: o.partnerCommissionMillimes,
        commissionState,
        cancellationReason: o.cancellationReason,
        createdAt: o.createdAt,
      };
    });
}

export function detectOrderRiskFlags(
  db: KuzanDatabase,
  phoneNormalized: string,
  totalMillimes: number
): RiskFlag[] {
  const flags: RiskFlag[] = [];
  const nowMs = Date.now();
  const recentWindowMs = 48 * 3600 * 1000;

  const matchingOrders = db.orders.filter((o) => o.customerPhoneNormalized === phoneNormalized);

  const recentDuplicates = matchingOrders.filter(
    (o) => nowMs - new Date(o.createdAt).getTime() <= recentWindowMs
  );
  if (recentDuplicates.length > 0) {
    flags.push({
      code: "DUPLICATE_RECENT_PHONE",
      severity: "warning",
      messageFr: `Numéro déjà utilisé dans les dernières 48h (${recentDuplicates[0].orderNumber}).`,
      messageAr: `رقم هاتف مكرر خلال آخر 48 ساعة (${recentDuplicates[0].orderNumber}).`,
    });
  }

  const badHistory = matchingOrders.filter((o) =>
    ["annulee", "retournee", "pas_de_reponse"].includes(o.status)
  );
  if (badHistory.length > 0) {
    flags.push({
      code: "PREVIOUS_RETURNED_OR_CANCELLED",
      severity: "danger",
      messageFr: `Alerte : ${badHistory.length} commande(s) précédente(s) annulée/retournée sur ce numéro (${badHistory[0].orderNumber}).`,
      messageAr: `تنبيه: توجد ${badHistory.length} طلبية سابقة ملغاة أو مرتجعة لهذا الرقم (${badHistory[0].orderNumber}).`,
    });
  }

  if (totalMillimes >= 250000) {
    flags.push({
      code: "HIGH_VALUE_COD",
      severity: "warning",
      messageFr: "Commande COD de montant élevé — Confirmation téléphonique stricte recommandée.",
      messageAr: "طلبية بمبلغ مرتفع — يُنصح بالتأكيد الهاتفي الدقيق قبل الشحن.",
    });
  }

  return flags;
}

export interface CreateOrderInput {
  productId: string;
  quantity: number;
  customerName: string;
  customerPhone: string;
  governorateCode: string;
  city: string;
  address: string;
  customerNote?: string;
  promoCode?: string;
  partnerSlug?: string;
}

export function createOrderInDb(input: CreateOrderInput): { order?: Order; error?: string } {
  const db = readDb();
  const product = db.products.find((p) => p.id === input.productId && p.isActive);
  if (!product) return { error: "Produit introuvable ou indisponible." };

  const qty = Math.max(1, Math.min(20, Math.floor(input.quantity || 1)));
  if (product.stockAvailable < qty) {
    return { error: "Stock insuffisant pour cette quantité." };
  }

  const phoneNorm = normalizeTunisianPhone(input.customerPhone);
  if (phoneNorm.length !== 8) {
    return { error: "Veuillez saisir un numéro de téléphone tunisien valide (8 chiffres)." };
  }

  const gov = getGovernorate(input.governorateCode);

  // Resolve partner if slug matches an approved partner
  const requestedPartnerSlug = input.partnerSlug?.toLowerCase();
  const partner = requestedPartnerSlug
    ? db.partners.find((p) => p.slug === requestedPartnerSlug && p.status === "approved")
    : undefined;

  // Pricing & Offers Engine
  const baseSubtotal = product.salePriceMillimes * qty;
  let finalSubtotal = baseSubtotal;
  let discountMillimes = 0;
  let appliedOfferTitle: string | undefined;
  let unitCommission = partner ? calculateUnitCommission(product) : 0;
  let totalCommission = partner ? unitCommission * qty : 0;

  // Check active Buy X / Flash Bundle offer on this product
  const matchingBundle = db.offers.find(
    (o) =>
      o.isActive &&
      (o.type === "buy_x_price" || o.type === "flash_sale") &&
      o.productId === product.id &&
      qty >= o.minQuantity &&
      o.bundlePriceMillimes
  );

  if (matchingBundle && matchingBundle.bundlePriceMillimes) {
    const sets = Math.floor(qty / matchingBundle.minQuantity);
    const remainder = qty % matchingBundle.minQuantity;
    finalSubtotal = sets * matchingBundle.bundlePriceMillimes + remainder * product.salePriceMillimes;
    discountMillimes = Math.max(0, baseSubtotal - finalSubtotal);
    appliedOfferTitle = matchingBundle.titleFr;

    if (partner && matchingBundle.partnerCommissionOverrideMillimes) {
      totalCommission =
        sets * matchingBundle.partnerCommissionOverrideMillimes + remainder * unitCommission;
      unitCommission = Math.round(totalCommission / qty);
    }
  }

  // Check promo code
  let promoCodeUsed: string | undefined;
  if (input.promoCode?.trim()) {
    const code = input.promoCode.trim().toUpperCase();
    const promo = db.offers.find(
      (o) => o.isActive && o.type === "promo_code" && o.promoCode?.toUpperCase() === code
    );
    if (promo && promo.discountPercent) {
      const promoDiscount = Math.round((finalSubtotal * promo.discountPercent) / 100);
      discountMillimes += promoDiscount;
      finalSubtotal = Math.max(0, finalSubtotal - promoDiscount);
      promoCodeUsed = code;
      if (!appliedOfferTitle) appliedOfferTitle = promo.titleFr;
    }
  }

  const totalMillimes = finalSubtotal + gov.deliveryFeeMillimes;
  const costTotalMillimes = product.costPriceMillimes * qty;
  const netProfitMillimes = finalSubtotal - costTotalMillimes - totalCommission;
  const riskFlags = detectOrderRiskFlags(db, phoneNorm, totalMillimes);

  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const seq = 1001 + db.orders.length;
  const orderNumber = `KZN-${datePart}-${seq}`;
  const nowIso = new Date().toISOString();

  const order: Order = {
    id: makeId("ord"),
    orderNumber,
    partnerId: partner?.id,
    partnerSlug: partner?.slug,
    partnerStoreName: partner?.storeName,
    status: "nouvelle_commande",
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    customerPhoneNormalized: phoneNorm,
    governorateCode: gov.code,
    city: input.city.trim(),
    address: input.address.trim(),
    customerNote: input.customerNote?.trim() || undefined,
    promoCodeUsed,
    appliedOfferTitle,
    items: [
      {
        productId: product.id,
        productSlug: product.slug,
        productNameFr: product.nameFr,
        productNameAr: product.nameAr,
        quantity: qty,
        unitPriceMillimes: Math.round(finalSubtotal / qty),
        unitCostMillimes: product.costPriceMillimes,
        unitCommissionMillimes: unitCommission,
        lineTotalMillimes: finalSubtotal,
      },
    ],
    subtotalMillimes: finalSubtotal,
    deliveryFeeMillimes: gov.deliveryFeeMillimes,
    discountMillimes,
    totalMillimes,
    partnerCommissionMillimes: totalCommission,
    costTotalMillimes,
    netProfitMillimes,
    riskFlags,
    history: [
      {
        toStatus: "nouvelle_commande",
        changedByName: partner ? `Boutique ${partner.slug}` : "KUZAN STORE",
        note: partner ? `Commande attribuée au partenaire ${partner.storeName}` : "Commande directe",
        createdAt: nowIso,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  // Reserve stock immediately
  product.stockAvailable -= qty;
  product.stockReserved += qty;

  db.orders.unshift(order);

  // Create pending commission entry in ledger if attributed to partner
  if (partner && totalCommission > 0) {
    db.ledger.unshift({
      id: makeId("ldg"),
      partnerId: partner.id,
      orderId: order.id,
      orderNumber: order.orderNumber,
      type: "pending",
      amountMillimes: totalCommission,
      note: `Commission en attente (${qty}x ${product.nameFr})`,
      createdByName: "Système",
      createdAt: nowIso,
    });
  }

  writeDb(db);
  return { order };
}

export function updateOrderStatusInDb(params: {
  orderId: string;
  newStatus: OrderStatus;
  changedByName: string;
  cancellationReason?: string;
  note?: string;
}): { order?: Order; error?: string } {
  const db = readDb();
  const order = db.orders.find((o) => o.id === params.orderId);
  if (!order) return { error: "Commande introuvable." };

  const prevStatus = order.status;
  if (prevStatus === params.newStatus && !params.note) {
    return { order };
  }

  const nowIso = new Date().toISOString();
  const wasFailed = ["annulee", "retournee"].includes(prevStatus);
  const isNowFailed = ["annulee", "retournee"].includes(params.newStatus);
  const wasDeliveredOrPaid = ["livree", "paiement_recu"].includes(prevStatus);
  const isNowDeliveredOrPaid = ["livree", "paiement_recu"].includes(params.newStatus);

  // Stock reconciliation
  for (const item of order.items) {
    const product = db.products.find((p) => p.id === item.productId);
    if (!product) continue;

    if (!wasFailed && isNowFailed) {
      // Restore stock on cancellation or return
      product.stockAvailable += item.quantity;
      product.stockReserved = Math.max(0, product.stockReserved - item.quantity);
    } else if (!wasDeliveredOrPaid && isNowDeliveredOrPaid) {
      // Finalize reserved stock once delivered/paid
      product.stockReserved = Math.max(0, product.stockReserved - item.quantity);
    }
  }

  // Commission Ledger automatic transition
  if (order.partnerId && order.partnerCommissionMillimes > 0) {
    const ledgerEntry = db.ledger.find(
      (l) => l.orderId === order.id && l.partnerId === order.partnerId && l.type !== "payout"
    );
    if (ledgerEntry) {
      if (params.newStatus === "paiement_recu") {
        ledgerEntry.type = "eligible";
        ledgerEntry.note = "Paiement reçu — Commission validée et éligible au retrait";
      } else if (isNowFailed) {
        ledgerEntry.type = "voided";
        ledgerEntry.note = `Commande ${params.newStatus} — Commission annulée`;
      } else {
        ledgerEntry.type = "pending";
      }
    }
  }

  if (isNowFailed) {
    order.netProfitMillimes = 0;
    if (params.cancellationReason) {
      order.cancellationReason = params.cancellationReason;
    }
  } else {
    order.netProfitMillimes =
      order.subtotalMillimes - order.costTotalMillimes - order.partnerCommissionMillimes;
  }

  order.status = params.newStatus;
  order.updatedAt = nowIso;
  if (params.note) {
    order.internalNotes = params.note;
  }
  order.history.push({
    fromStatus: prevStatus,
    toStatus: params.newStatus,
    changedByName: params.changedByName,
    note: params.cancellationReason || params.note,
    createdAt: nowIso,
  });

  writeDb(db);
  return { order };
}

export function registerPartnerInDb(input: {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  city: string;
  storeName: string;
  slug: string;
  payoutMethod: "D17" | "Virement bancaire" | "Espèces";
  payoutAccount: string;
}): { partner?: Partner; error?: string } {
  const db = readDb();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanSlug = input.slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");

  if (cleanSlug.length < 3 || RESERVED_SLUGS.has(cleanSlug)) {
    return { error: "Ce nom de boutique (slug) est invalide ou réservé." };
  }
  if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return { error: "Un compte existe déjà avec cet email." };
  }
  if (db.partners.some((p) => p.slug === cleanSlug)) {
    return { error: "Ce lien de boutique (kuzan.tn/" + cleanSlug + ") est déjà pris." };
  }

  const nowIso = new Date().toISOString();
  const userId = makeId("usr");
  db.users.push({
    id: userId,
    email: cleanEmail,
    passwordHash: hashPassword(input.password),
    fullName: input.fullName.trim(),
    phone: normalizeTunisianPhone(input.phone),
    role: "partner",
    isActive: true,
    createdAt: nowIso,
  });

  const partner: Partner = {
    id: makeId("prt"),
    userId,
    slug: cleanSlug,
    storeName: input.storeName.trim(),
    bioFr: `Boutique officielle de ${input.fullName.trim()} sur KUZAN STORE.`,
    bioAr: `المتجر الرسمي لـ ${input.fullName.trim()} على منصة KUZAN STORE.`,
    phone: normalizeTunisianPhone(input.phone),
    city: input.city.trim(),
    payoutMethod: input.payoutMethod,
    payoutAccount: input.payoutAccount.trim(),
    status: "pending",
    themeConfig: {},
    createdAt: nowIso,
  };

  db.partners.unshift(partner);
  writeDb(db);
  return { partner };
}

export function recordPayoutInDb(input: {
  partnerId: string;
  amountMillimes: number;
  method: "D17" | "Virement bancaire" | "Espèces";
  reference: string;
  note?: string;
  paidByName: string;
}): { payout?: Payout; error?: string } {
  const db = readDb();
  const partner = db.partners.find((p) => p.id === input.partnerId);
  if (!partner) return { error: "Partenaire introuvable." };

  const balances = getPartnerBalances(db, partner.id);
  if (input.amountMillimes <= 0) {
    return { error: "Le montant doit être supérieur à 0." };
  }
  if (input.amountMillimes > balances.remainingMillimes) {
    return { error: "Le montant dépasse le solde éligible restant de ce partenaire." };
  }

  const nowIso = new Date().toISOString();
  const payout: Payout = {
    id: makeId("pay"),
    partnerId: partner.id,
    amountMillimes: input.amountMillimes,
    method: input.method,
    reference: input.reference.trim() || `PAY-${Date.now().toString().slice(-6)}`,
    note: input.note?.trim(),
    paidByName: input.paidByName,
    paidAt: nowIso,
  };

  db.payouts.unshift(payout);
  db.ledger.unshift({
    id: makeId("ldg"),
    partnerId: partner.id,
    type: "payout",
    amountMillimes: input.amountMillimes,
    note: `Paiement ${input.method} (${payout.reference})`,
    createdByName: input.paidByName,
    createdAt: nowIso,
  });

  writeDb(db);
  return { payout };
}

export function getAdminAnalytics(db: KuzanDatabase) {
  const paidOrders = db.orders.filter((o) => o.status === "paiement_recu");
  const activeOrders = db.orders.filter(
    (o) => !["annulee", "retournee"].includes(o.status)
  );
  const cancelledOrReturned = db.orders.filter((o) =>
    ["annulee", "retournee"].includes(o.status)
  );

  const realizedRevenueMillimes = paidOrders.reduce((acc, o) => acc + o.subtotalMillimes, 0);
  const pipelineRevenueMillimes = activeOrders.reduce((acc, o) => acc + o.subtotalMillimes, 0);
  const realizedProductCostMillimes = paidOrders.reduce((acc, o) => acc + o.costTotalMillimes, 0);
  const realizedCommissionsMillimes = paidOrders.reduce(
    (acc, o) => acc + o.partnerCommissionMillimes,
    0
  );
  const totalExpensesMillimes = db.expenses.reduce((acc, e) => acc + e.amountMillimes, 0);
  const netRealizedProfitMillimes =
    realizedRevenueMillimes -
    realizedProductCostMillimes -
    realizedCommissionsMillimes -
    totalExpensesMillimes;

  // Top products
  const productPerf = new Map<string, { nameFr: string; units: number; revenueMillimes: number }>();
  for (const o of activeOrders) {
    for (const item of o.items) {
      const cur = productPerf.get(item.productId) ?? {
        nameFr: item.productNameFr,
        units: 0,
        revenueMillimes: 0,
      };
      cur.units += item.quantity;
      cur.revenueMillimes += item.lineTotalMillimes;
      productPerf.set(item.productId, cur);
    }
  }
  const topProducts = Array.from(productPerf.entries())
    .map(([productId, stats]) => ({ productId, ...stats }))
    .sort((a, b) => b.revenueMillimes - a.revenueMillimes)
    .slice(0, 5);

  // Top partners
  const topPartners = db.partners
    .map((p) => {
      const pOrders = db.orders.filter((o) => o.partnerId === p.id);
      const delivered = pOrders.filter((o) => ["livree", "paiement_recu"].includes(o.status));
      const balances = getPartnerBalances(db, p.id);
      return {
        partnerId: p.id,
        slug: p.slug,
        storeName: p.storeName,
        status: p.status,
        totalOrders: pOrders.length,
        deliveredOrders: delivered.length,
        ...balances,
      };
    })
    .sort((a, b) => b.eligibleMillimes - a.eligibleMillimes);

  const deliveryRate =
    db.orders.length > 0
      ? Math.round(
          (db.orders.filter((o) => ["livree", "paiement_recu"].includes(o.status)).length /
            db.orders.length) *
            100
        )
      : 0;

  return {
    totalOrders: db.orders.length,
    newOrdersCount: db.orders.filter((o) => o.status === "nouvelle_commande").length,
    paidOrdersCount: paidOrders.length,
    cancelledOrReturnedCount: cancelledOrReturned.length,
    deliveryRate,
    realizedRevenueMillimes,
    pipelineRevenueMillimes,
    realizedCommissionsMillimes,
    totalExpensesMillimes,
    netRealizedProfitMillimes,
    pendingPartnersCount: db.partners.filter((p) => p.status === "pending").length,
    approvedPartnersCount: db.partners.filter((p) => p.status === "approved").length,
    topProducts,
    topPartners,
  };
}

export { makeId };
