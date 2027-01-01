import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useAppSelector } from "redux/hooks";
import {
  canAccessPath,
  hasAnyPermission,
  hasPermission,
  isSuperAdmin,
  moduleForPath,
  sectionAccessFor,
} from "routes/permissions";

export function usePermissions() {
  const user = useAppSelector((state) => state.auth.user);
  return useMemo(
    () => ({
      user,
      isSuperAdmin: isSuperAdmin(user),
      can: (code: string) => hasPermission(user, code),
      canAny: (list: readonly string[]) => hasAnyPermission(user, list),
      canPath: (path: string) => canAccessPath(path, user),
      section: (module: string) => sectionAccessFor(user, module),
    }),
    [user]
  );
}

/** Permissions for the module that owns the current page. */
export function useModuleAccess(module?: string) {
  const { pathname } = useLocation();
  const perms = usePermissions();
  const resolved = module || moduleForPath(pathname);
  return useMemo(
    () => ({
      ...perms,
      module: resolved,
      access: resolved ? perms.section(resolved) : { view: false, create: false, edit: false, delete: false },
    }),
    [perms, resolved]
  );
}
