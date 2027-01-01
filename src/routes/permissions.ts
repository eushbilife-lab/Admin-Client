export type StaffUser = {
  role?: string;
  roleSlug?: string;
  permissionCodes?: string[];
} | null;

function sectionAccess(code: string): string[] {
  return [
    `${code}.view`,
    `${code}.create`,
    `${code}.edit`,
    `${code}.delete`,
    `${code}.manage`,
  ];
}

export const PATH_PERMISSIONS: Record<string, readonly string[]> = {
  "/dashboard": sectionAccess("dashboard"),
  "/analytics": sectionAccess("analytics"),
  "/queue": sectionAccess("queue"),
  "/app": sectionAccess("app_desk"),
  "/scans": sectionAccess("scans"),
  "/products": sectionAccess("catalog"),
  "/catalog-2": sectionAccess("catalog"),
  "/add-product": ["catalog.create", "catalog.manage"],
  "/add-catalog-2": ["catalog.create", "catalog.manage"],
  "/update-product/:id": ["catalog.edit", "catalog.manage"],
  "/update-catalog-2/:id": ["catalog.edit", "catalog.manage"],
  "/update-draftProduct/:id": ["queue.edit", "queue.manage", "catalog.edit"],
  "/ingredients": sectionAccess("ingredients"),
  "/brands": sectionAccess("brands"),
  "/processing-levels": sectionAccess("processing_levels"),
  "/recipes": sectionAccess("recipes"),
  "/recipes/new": ["recipes.create", "recipes.manage"],
  "/recipes/:id": sectionAccess("recipes"),
  "/filters": sectionAccess("recipes"),
  "/diet-plans": sectionAccess("diet_plans"),
  "/diet-plans/documents/:id": sectionAccess("diet_plans"),
  "/meal-plans": sectionAccess("meal_plans"),
  "/meal-plans/new": ["meal_plans.create", "meal_plans.manage"],
  "/meal-plans/:id": sectionAccess("meal_plans"),
  "/food-intake": sectionAccess("food_intake"),
  "/food-intake/new": ["food_intake.create", "food_intake.manage"],
  "/food-intake/:id": sectionAccess("food_intake"),
  "/exercise-intake": sectionAccess("exercise_intake"),
  "/exercise-intake/new": ["exercise_intake.create", "exercise_intake.manage"],
  "/exercise-intake/:id": sectionAccess("exercise_intake"),
  "/store/sections": sectionAccess("store"),
  "/store/supplement-types": sectionAccess("store"),
  "/store/assessment-questions": sectionAccess("store"),
  "/store/assessment-catalog": sectionAccess("store"),
  "/store/products": sectionAccess("store"),
  "/store/products/new": ["store.create", "store.manage"],
  "/store/products/:id": sectionAccess("store"),
  "/store/banners": sectionAccess("store"),
  "/store/banners/new": ["store.create", "store.manage"],
  "/store/banners/:id": sectionAccess("store"),
  "/store/orders": sectionAccess("orders"),
  "/store/preprocessing": sectionAccess("orders"),
  "/store/orders/:id": sectionAccess("orders"),
  "/store/promos": sectionAccess("store"),
  "/store/payments": sectionAccess("payments"),
  "/store/payments/:id": sectionAccess("payments"),
  "/nutrient": sectionAccess("science"),
  "/rda": sectionAccess("science"),
  "/formulas": sectionAccess("science"),
  "/scores": sectionAccess("science"),
  "/add-score": ["science.create", "science.manage"],
  "/update-score/:id": ["science.edit", "science.manage"],
  "/servings": sectionAccess("science"),
  "/dynamics": sectionAccess("brands"),
  "/exercises": sectionAccess("science"),
  "/lifestyle": sectionAccess("lifestyle"),
  "/activity-level": sectionAccess("lifestyle"),
  "/goals": sectionAccess("lifestyle"),
  "/additional-goals": sectionAccess("lifestyle"),
  "/food-interest": sectionAccess("lifestyle"),
  "/diets": sectionAccess("lifestyle"),
  "/temporary-concerns": sectionAccess("lifestyle"),
  "/health-issues": sectionAccess("lifestyle"),
  "/addictives": sectionAccess("lifestyle"),
  "/biggest-differences": sectionAccess("lifestyle"),
  "/allergies": sectionAccess("safety"),
  "/food-intolerance": sectionAccess("safety"),
  "/level1": sectionAccess("taxonomy"),
  "/add-level1": ["taxonomy.create", "taxonomy.manage"],
  "/update-level1/:id": ["taxonomy.edit", "taxonomy.manage"],
  "/level2": sectionAccess("taxonomy"),
  "/add-level2": ["taxonomy.create", "taxonomy.manage"],
  "/update-level2/:id": ["taxonomy.edit", "taxonomy.manage"],
  "/level3": sectionAccess("taxonomy"),
  "/add-level3": ["taxonomy.create", "taxonomy.manage"],
  "/update-level3/:id": ["taxonomy.edit", "taxonomy.manage"],
  "/level4": sectionAccess("taxonomy"),
  "/add-level4": ["taxonomy.create", "taxonomy.manage"],
  "/update-level4/:id": ["taxonomy.edit", "taxonomy.manage"],
  "/users": sectionAccess("users"),
  "/profiles": sectionAccess("users"),
  "/members/:id": sectionAccess("users"),
  "/update-users/:id": ["users.edit", "users.manage"],
  "/users/assessment-results": sectionAccess("users"),
  "/users/assessment-results/:id": sectionAccess("users"),
  "/dietitians": sectionAccess("dietitians"),
  "/nutritionist-requests": sectionAccess("dietitians"),
  "/roles": sectionAccess("roles"),
  "/add-role": ["roles.create", "roles.manage"],
  "/update-role/:id": ["roles.edit", "roles.manage"],
  "/subscriptions": sectionAccess("subscriptions"),
  "/reviews": sectionAccess("reviews"),
  "/app-reviews": sectionAccess("reviews"),
  "/contacts": sectionAccess("support"),
  "/inbox": sectionAccess("dashboard"),
  "/notifications": sectionAccess("notifications"),
  "/notifications/care": sectionAccess("notifications"),
  "/add-Notifications": ["notifications.create", "notifications.manage"],
  "/add-notifications": ["notifications.create", "notifications.manage"],
  "/update-notifications/:id": ["notifications.edit", "notifications.manage"],
  "/legal": sectionAccess("legal"),
  "/settings": sectionAccess("settings"),
};

const SUPER_SLUGS = new Set(["super-admin", "super_admin"]);

function matchPath(pattern: string, pathname: string) {
  if (pattern === pathname) return true;
  if (!pattern.includes(":")) {
    return pathname === pattern || pathname.startsWith(`${pattern}/`);
  }
  const re = new RegExp(
    `^${pattern.replace(/:[^/]+/g, "[^/]+")}$`
  );
  return re.test(pathname);
}

export function permissionsForPath(pathname: string): readonly string[] | null {
  const clean = pathname.split("?")[0] || "/";
  if (PATH_PERMISSIONS[clean]) return PATH_PERMISSIONS[clean];
  const keys = Object.keys(PATH_PERMISSIONS).sort((a, b) => b.length - a.length);
  const hit = keys.find((key) => matchPath(key, clean));
  return hit ? PATH_PERMISSIONS[hit] : null;
}

export function isSuperAdmin(user: StaffUser) {
  const slug = String(user?.roleSlug || user?.role || "");
  if (SUPER_SLUGS.has(slug)) return true;
  const codes = user?.permissionCodes;
  // Old sessions stored role "admin" before permissionCodes existed.
  if (slug === "admin" && (!Array.isArray(codes) || codes.length === 0)) return true;
  return false;
}

export function grantsPermission(
  permissionCodes: string[] | null | undefined,
  required: readonly string[]
) {
  const mine = permissionCodes ?? [];
  if (!required.length) return true;
  return required.some((code) => {
    if (mine.includes(code)) return true;
    const dot = code.lastIndexOf(".");
    if (dot < 0) return false;
    const action = code.slice(dot + 1);
    if (action === "view" || action === "create" || action === "edit" || action === "delete") {
      return mine.includes(`${code.slice(0, dot)}.manage`);
    }
    return false;
  });
}

export function hasPermission(user: StaffUser, code: string) {
  if (isSuperAdmin(user)) return true;
  return grantsPermission(user?.permissionCodes, [code]);
}

export function hasAnyPermission(user: StaffUser, codes: readonly string[]) {
  if (isSuperAdmin(user)) return true;
  return grantsPermission(user?.permissionCodes, codes);
}

export function canAccessPath(pathname: string, user: StaffUser) {
  if (isSuperAdmin(user)) return true;
  const needed = permissionsForPath(pathname);
  if (!needed) return false;
  return hasAnyPermission(user, needed);
}

export function moduleForPath(pathname: string) {
  const needed = permissionsForPath(pathname);
  const code = needed?.[0] || "";
  const dot = code.lastIndexOf(".");
  return dot > 0 ? code.slice(0, dot) : "";
}

export function sectionAccessFor(user: StaffUser, module: string) {
  return {
    view: hasPermission(user, `${module}.view`),
    create: hasPermission(user, `${module}.create`),
    edit: hasPermission(user, `${module}.edit`),
    delete: hasPermission(user, `${module}.delete`),
  };
}

export function isAdminRole(role?: string) {
  const slug = String(role || "");
  return SUPER_SLUGS.has(slug) || slug === "admin";
}
