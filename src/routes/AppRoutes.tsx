import { Suspense, useMemo } from "react";
import PrivateRoute from "./PrivateRoute";
import RequirePermission from "./RequirePermission";
import { public_routes, private_routes } from "routes";
import CircleLoader from "@core/basic-components/CircleLoader";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAppSelector } from "redux/hooks";

export default function AppRoutes() {
  const user = useAppSelector((state) => state.auth?.user);
  const routesAccess = useMemo(() => (user ? private_routes : []), [user]);

  return (
    <div className={user ? "app-routes app-routes--authed" : "app-routes"}>
      <Suspense fallback={<CircleLoader />}>
        <Routes>
          {public_routes.map(({ path, element }, i) => (
            <Route key={i} path={path} element={element} />
          ))}

          {routesAccess.map(({ path, element }, i) => (
            <Route
              key={i}
              path={path}
              element={
                <PrivateRoute path={path}>
                  <RequirePermission path={path}>{element}</RequirePermission>
                </PrivateRoute>
              }
            />
          ))}

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Suspense>
    </div>
  );
}
