import {
  MdDashboard,
  MdViewList,
  MdCategory,
  MdPeople,
  MdSecurity,
  MdScience,
  MdTune,
  MdStar,
  MdRateReview,
  MdSupportAgent,
  MdNotifications,
  MdHealthAndSafety,
  MdRestaurant,
  MdFreeBreakfast,
  MdTimer,
  MdInventory2,
  MdAccountTree,
  MdFactCheck,
  MdDirectionsWalk,
  MdFitnessCenter,
  MdFlag,
  MdSpa,
  MdNoMeals,
  MdEventNote,
  MdQrCodeScanner,
  MdPhoneIphone,
  MdInsights,
  MdMenuBook,
  MdFilterAlt,
  MdCalendarMonth,
  MdPayments,
  MdMedicalServices,
  MdSettings,
  MdStorefront,
  MdLocalOffer,
  MdShoppingBag,
  MdViewModule,
  MdDescription,
  MdChat,
  MdQuiz,
  MdListAlt,
} from "react-icons/md";
import type { IconType } from "react-icons";
import { canAccessPath } from "routes/permissions";

export type NavItem = {
  label: string;
  path: string;
  icon: IconType;
  /** Extra words for sidebar search (not shown). */
  keywords?: string;
  /** One-line hint under the label when searching / hovering title. */
  hint?: string;
  roles?: string[];
};

export type NavGroup = {
  id: string;
  label: string;
  /** Short purpose line shown under the group title. */
  blurb: string;
  items: NavItem[];
};

export const sidebarGroups: NavGroup[] = [
  {
    id: "home",
    label: "Home",
    blurb: "Daily work & live desks",
    items: [
      {
        label: "Overview",
        path: "/dashboard",
        icon: MdDashboard,
        keywords: "home dashboard kpis",
        hint: "Platform home",
      },
      {
        label: "Analytics",
        path: "/analytics",
        icon: MdInsights,
        roles: ["admin"],
        keywords: "charts reports metrics",
        hint: "Usage & trends",
      },
      {
        label: "Review queue",
        path: "/queue",
        icon: MdFactCheck,
        keywords: "pending drafts approve",
        hint: "Foods waiting review",
      },
      {
        label: "App desk",
        path: "/app",
        icon: MdPhoneIphone,
        keywords: "mobile app support",
        hint: "Mobile app tools",
      },
      {
        label: "Scan desk",
        path: "/scans",
        icon: MdQrCodeScanner,
        keywords: "barcode qr scan",
        hint: "Scan activity",
      },
    ],
  },
  {
    id: "foods",
    label: "Foods",
    blurb: "Catalog you sell & score",
    items: [
      {
        label: "Catalog",
        path: "/products",
        icon: MdViewList,
        keywords: "products foods text scan api",
        hint: "Typed foods and barcode scans",
      },
      {
        label: "Catalog 2",
        path: "/catalog-2",
        icon: MdViewList,
        keywords: "old form brand manufacturer ingredients certificates",
        hint: "Foods picked from catalog pages",
      },
      {
        label: "Ingredients",
        path: "/ingredients",
        icon: MdRestaurant,
        keywords: "components recipe parts",
        hint: "Ingredient library",
      },
      {
        label: "Brands & makers",
        path: "/brands",
        icon: MdInventory2,
        roles: ["admin"],
        keywords: "manufacturer brand company",
        hint: "Brand directory",
      },
      {
        label: "Processing levels",
        path: "/processing-levels",
        icon: MdTune,
        roles: ["admin"],
        keywords: "nova processing ultra processed culinary",
        hint: "NOVA processing classes",
      },
      {
        label: "Recipes",
        path: "/recipes",
        icon: MdMenuBook,
        roles: ["admin"],
        keywords: "cooking meals dishes",
        hint: "Recipe library",
      },
      {
        label: "Filters",
        path: "/filters",
        icon: MdFilterAlt,
        roles: ["admin"],
        keywords: "recipe filters calories meal ingredients cooking method",
        hint: "Recipe filter chips and images",
      },
      {
        label: "Diet plans",
        path: "/diet-plans",
        icon: MdRestaurant,
        roles: ["admin"],
        keywords:
          "diet plan image upload mobile gallery pdf keto pcos maintain gain templates",
        hint: "Gallery, generated PDFs, day templates",
      },
    ],
  },
  {
    id: "meal-plans",
    label: "Meal Plans",
    blurb: "A main heading and the subheadings inside it",
    items: [
      {
        label: "Meal Plans",
        path: "/meal-plans",
        icon: MdCalendarMonth,
        roles: ["admin"],
        keywords: "everyday favorites breakfast lunch heading image",
        hint: "Heading, subheadings, image, and description",
      },
    ],
  },
  {
    id: "food-intake",
    label: "Food Intake",
    blurb: "Meals you log by calories",
    items: [
      {
        label: "Food",
        path: "/food-intake",
        icon: MdFreeBreakfast,
        roles: ["admin"],
        keywords: "food intake calories breakfast lunch dinner snack ml g",
        hint: "Add, update, and list foods",
      },
    ],
  },
  {
    id: "exercise-intake",
    label: "Exercise",
    blurb: "Workouts you log by calories burned",
    items: [
      {
        label: "Exercise",
        path: "/exercise-intake",
        icon: MdTimer,
        roles: ["admin"],
        keywords: "exercise men women dumbbell band home gym office",
        hint: "Who, equipment, and place",
      },
    ],
  },
  {
    id: "store",
    label: "Store",
    blurb: "Mobile shop — sections, products, orders",
    items: [
      {
        label: "Sections",
        path: "/store/sections",
        icon: MdViewModule,
        roles: ["admin"],
        keywords: "supper foods supplements category chips",
        hint: "Shop sections (Supper Foods…)",
      },
      {
        label: "Supplement types",
        path: "/store/supplement-types",
        icon: MdCategory,
        roles: ["admin"],
        keywords: "vitamin mineral protein supplement type",
        hint: "Types used on the supplement form",
      },
      {
        label: "Assessment questions",
        path: "/store/assessment-questions",
        icon: MdQuiz,
        roles: ["admin"],
        keywords: "assessment quiz questions answers tags persona",
        hint: "Questions for the supplements assessment",
      },
      {
        label: "Assessment catalog",
        path: "/store/assessment-catalog",
        icon: MdListAlt,
        roles: ["admin"],
        keywords: "assessment recommend catalog buy market tags",
        hint: "Supplements the quiz can recommend",
      },
      {
        label: "Products",
        path: "/store/products",
        icon: MdStorefront,
        roles: ["admin"],
        keywords: "keto pcos gallzen sell",
        hint: "Sellable store products",
      },
      {
        label: "Banners",
        path: "/store/banners",
        icon: MdLocalOffer,
        roles: ["admin"],
        keywords: "carousel promo slide hero",
        hint: "Home carousel slides",
      },
      {
        label: "Orders",
        path: "/store/orders",
        icon: MdShoppingBag,
        roles: ["admin"],
        keywords: "checkout payment xpay cart fulfillment shipping",
        hint: "Customer orders & fulfillment",
      },
      {
        label: "Pre-processing",
        path: "/store/preprocessing",
        icon: MdFactCheck,
        roles: ["admin"],
        keywords: "duplicate correction hold confirmation payment review novus queue",
        hint: "Duplicate, correction, payment, confirmation, hold",
      },
      {
        label: "Payments",
        path: "/store/payments",
        icon: MdPayments,
        roles: ["admin"],
        keywords: "jazzcash xpay refund card postex intent",
        hint: "JazzCash / card + XPay refunds",
      },
      {
        label: "Promo codes",
        path: "/store/promos",
        icon: MdLocalOffer,
        roles: ["admin"],
        keywords: "coupon discount welcome cart apply",
        hint: "Mobile cart promo codes",
      },
    ],
  },
  {
    id: "science",
    label: "Science",
    blurb: "Nutrition rules & lifestyle tags",
    items: [
      {
        label: "Nutrients",
        path: "/nutrient",
        icon: MdRestaurant,
        roles: ["admin"],
        keywords: "vitamin mineral macros",
        hint: "Nutrient dictionary",
      },
      {
        label: "Daily values",
        path: "/rda",
        icon: MdScience,
        roles: ["admin"],
        keywords: "rda rdi allowance",
        hint: "RDA / daily values",
      },
      {
        label: "Formulas",
        path: "/formulas",
        icon: MdScience,
        roles: ["admin"],
        keywords: "bmi bmr pal macros clinical rda intake coefficients",
        hint: "Health calc coefficients",
      },
      {
        label: "Health scores",
        path: "/scores",
        icon: MdStar,
        roles: ["admin"],
        keywords: "nutri-score grading",
        hint: "Scoring models",
      },
      {
        label: "Serving sizes",
        path: "/servings",
        icon: MdTune,
        roles: ["admin"],
        keywords: "uom portion grams",
        hint: "Portion units",
      },
      {
        label: "Pack labels",
        path: "/dynamics",
        icon: MdTune,
        roles: ["admin"],
        keywords: "fopl dynamic label",
        hint: "On-pack labels",
      },
      {
        label: "Activity level",
        path: "/activity-level",
        icon: MdDirectionsWalk,
        roles: ["admin"],
        keywords: "lifestyle sedentary active",
        hint: "Activity tags",
      },
      {
        label: "Exercises",
        path: "/exercises",
        icon: MdFitnessCenter,
        roles: ["admin"],
        keywords: "workout fitness video",
        hint: "Exercise catalog",
      },
      {
        label: "Goal",
        path: "/goals",
        icon: MdFlag,
        roles: ["admin"],
        keywords: "weight loss muscle",
        hint: "User goals",
      },
      {
        label: "Additional goal",
        path: "/additional-goals",
        icon: MdFlag,
        roles: ["admin"],
        keywords: "secondary goal extra",
        hint: "Additional goals",
      },
      {
        label: "Food interest",
        path: "/food-interest",
        icon: MdSpa,
        roles: ["admin"],
        keywords: "preference taste",
        hint: "Food interests",
      },
      {
        label: "Diet",
        path: "/diets",
        icon: MdNoMeals,
        roles: ["admin"],
        keywords: "vegan keto halal",
        hint: "Diet types",
      },
      {
        label: "Temporary concern",
        path: "/temporary-concerns",
        icon: MdEventNote,
        roles: ["admin"],
        keywords: "pregnancy fasting",
        hint: "Short-term concerns",
      },
      {
        label: "Health issue",
        path: "/health-issues",
        icon: MdHealthAndSafety,
        roles: ["admin"],
        keywords: "condition disease",
        hint: "Health conditions",
      },
      {
        label: "Addictive",
        path: "/addictives",
        icon: MdLocalOffer,
        roles: ["admin"],
        keywords: "smoking sugar caffeine alcohol habit",
        hint: "Addictives catalog",
      },
      {
        label: "Biggest difference",
        path: "/biggest-differences",
        icon: MdStar,
        roles: ["admin"],
        keywords: "motivation outcome difference",
        hint: "Biggest difference options",
      },
    ],
  },
  {
    id: "safety",
    label: "Safety",
    blurb: "Allergens & intolerances",
    items: [
      {
        label: "Allergies",
        path: "/allergies",
        icon: MdHealthAndSafety,
        roles: ["admin"],
        keywords: "allergy peanut dairy gluten",
        hint: "Allergy list",
      },
      {
        label: "Intolerance",
        path: "/food-intolerance",
        icon: MdInventory2,
        roles: ["admin"],
        keywords: "lactose sensitivity",
        hint: "Food intolerances",
      },
    ],
  },
  {
    id: "taxonomy",
    label: "Taxonomy",
    blurb: "Aisle → category tree",
    items: [
      {
        label: "Aisles",
        path: "/level1",
        icon: MdAccountTree,
        roles: ["admin"],
        keywords: "level1 main category",
        hint: "Top-level aisles",
      },
      {
        label: "Categories",
        path: "/level2",
        icon: MdCategory,
        roles: ["admin"],
        keywords: "level2 group",
        hint: "Category groups",
      },
      {
        label: "Sub-categories",
        path: "/level3",
        icon: MdCategory,
        roles: ["admin"],
        keywords: "level3 sub",
        hint: "Sub-categories",
      },
      {
        label: "Nested groups",
        path: "/level4",
        icon: MdCategory,
        roles: ["admin"],
        keywords: "level4 nest",
        hint: "Deepest nesting",
      },
    ],
  },
  {
    id: "users",
    label: "Users",
    blurb: "Accounts, profiles, dietitians & staff",
    items: [
      {
        label: "Users",
        path: "/users",
        icon: MdPeople,
        roles: ["admin"],
        keywords: "members users customers households accounts",
        hint: "App user accounts",
      },
      {
        label: "Profiles",
        path: "/profiles",
        icon: MdHealthAndSafety,
        roles: ["admin"],
        keywords: "profiles nutrition bmi household family",
        hint: "Nutrition profiles",
      },
      {
        label: "Assessment results",
        path: "/users/assessment-results",
        icon: MdFactCheck,
        roles: ["admin"],
        keywords: "assessment quiz results supplements persona plan",
        hint: "Quiz plans per member",
      },

      {
        label: "Dietitians",
        path: "/dietitians",
        icon: MdMedicalServices,
        roles: ["admin"],
        keywords: "nutritionist coach",
        hint: "Dietitian accounts",
      },
      {
        label: "Consult inbox",
        path: "/nutritionist-requests",
        icon: MdChat,
        roles: ["admin"],
        keywords: "talk to nutritionist premium request consult",
        hint: "Member consult requests",
      },
      {
        label: "Roles & Permissions",
        path: "/roles",
        icon: MdSecurity,
        roles: ["admin"],
        keywords: "admin roles permissions staff",
        hint: "Roles, permissions, and staff",
      },
    ],
  },
  {
    id: "ops",
    label: "Ops",
    blurb: "Billing, support & settings",
    items: [
      {
        label: "Subscriptions",
        path: "/subscriptions",
        icon: MdPayments,
        roles: ["admin"],
        keywords: "billing plan pay",
        hint: "Member plans",
      },
      {
        label: "Reviews",
        path: "/app-reviews",
        icon: MdRateReview,
        roles: ["admin"],
        keywords: "reviews testimonials before after stars quote",
        hint: "Quote and before/after cards",
      },
      {
        label: "Product reviews",
        path: "/reviews",
        icon: MdRateReview,
        roles: ["admin"],
        keywords: "ratings feedback product",
        hint: "Product reviews",
      },
      {
        label: "Support",
        path: "/contacts",
        icon: MdSupportAgent,
        roles: ["admin"],
        keywords: "contact messages tickets",
        hint: "Inbox / contact us",
      },
      {
        label: "Activity",
        path: "/inbox",
        icon: MdNotifications,
        keywords: "inbox alerts activity user actions staff",
        hint: "What members and staff just did",
      },
      {
        label: "Notifications",
        path: "/notifications",
        icon: MdNotifications,
        roles: ["admin"],
        keywords: "push alerts broadcast",
        hint: "Push campaigns",
      },
      {
        label: "Care alerts",
        path: "/notifications/care",
        icon: MdHealthAndSafety,
        roles: ["admin"],
        keywords: "water calories protein carbs fat weight push inbox reminder short over stuck",
        hint: "Short water, short intake, extra macros, stuck weight",
      },
      {
        label: "Legal pages",
        path: "/legal",
        icon: MdDescription,
        roles: ["admin"],
        keywords: "privacy terms refund shipping help policy",
        hint: "Mobile legal / help CMS",
      },
      {
        label: "Settings",
        path: "/settings",
        icon: MdSettings,
        roles: ["admin"],
        keywords: "config preferences",
        hint: "App settings",
      },
    ],
  },
];

export function getSidebarGroups(userOrRole?: string | Record<string, any>): NavGroup[] {
  const user =
    typeof userOrRole === "string" || userOrRole == null
      ? { role: userOrRole }
      : userOrRole;
  return sidebarGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccessPath(item.path, user)),
    }))
    .filter((group) => group.items.length > 0);
}

/** Lightweight fuzzy score — higher is better. */
export function scoreNavMatch(query: string, item: NavItem, groupLabel: string) {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const hay = `${item.label} ${item.hint || ""} ${item.keywords || ""} ${groupLabel} ${item.path}`
    .toLowerCase()
    .replace(/\s+/g, " ");
  if (hay.includes(q)) return 100 - hay.indexOf(q);
  const parts = q.split(/\s+/).filter(Boolean);
  if (parts.every((p) => hay.includes(p))) return 60;
  // initials / starts-with boost
  const words = hay.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.some((w) => w.startsWith(q))) return 80;
  const initials = words.map((w) => w[0]).join("");
  if (initials.includes(q.replace(/\s/g, ""))) return 40;
  return 0;
}
