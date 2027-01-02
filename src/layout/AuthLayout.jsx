import React, { Suspense } from "react";
import { Outlet, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Loading from "@/components/Loading";

const AuthLayout = () => {
  const { isAuth, user } = useSelector((state) => state.auth);
  const roleNorm = String(user?.RoleName || "").trim().toLowerCase().replace(/\s+/g, "");
  const isSuperAdmin = Boolean(isAuth && user && (roleNorm === "superadmin" || Number(user.RoleID) === 1));

  // Already logged in → send to appropriate workspace
  if (isSuperAdmin) return <Navigate to="/superadmin/institutes" replace />;
  if (isAuth) return <Navigate to="/dashboard" replace />;

  return (
    <div className="auth-wrapper">
      <div className="auth-page-height">
        <Suspense fallback={<Loading />}>
          {<Outlet />}
        </Suspense>
      </div>
    </div>
  );
};

export default AuthLayout;

