import type { ReactNode } from "react";
import { usePermissions } from "hooks/usePermissions";

type Props = {
  permission?: string;
  anyOf?: readonly string[];
  module?: string;
  action?: "view" | "create" | "edit" | "delete";
  children: ReactNode;
};

/** Hide a button or block when the current staff role lacks access. */
export default function Can({ permission, anyOf, module, action, children }: Props) {
  const { can, canAny, section } = usePermissions();
  const allowed = permission
    ? can(permission)
    : anyOf
      ? canAny(anyOf)
      : module && action
        ? section(module)[action]
        : false;
  if (!allowed) return null;
  return <>{children}</>;
}
