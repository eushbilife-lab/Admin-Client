import { useLocation } from "react-router-dom";
import { usePermissions } from "hooks/usePermissions";
import { moduleForPath } from "routes/permissions";

/** Show children when the current page module allows delete. */
export default function SuperAdminBlock({
  children,
}: {
  children: React.ReactNode;
}) {
  const { pathname } = useLocation();
  const { isSuperAdmin, section } = usePermissions();
  const module = moduleForPath(pathname);
  if (isSuperAdmin || (module && section(module).delete)) return <>{children}</>;
  return null;
}
