import { Navigate } from "react-router-dom";
import { useAppSelector } from "redux/hooks";
import { canAccessPath } from "routes/permissions";

export default function RequirePermission({
  path,
  children,
}: {
  path: string;
  children: React.ReactNode;
}) {
  const user = useAppSelector((state) => state.auth.user);
  if (!canAccessPath(path, user)) {
    if (canAccessPath("/dashboard", user)) return <Navigate to="/dashboard" replace />;
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
