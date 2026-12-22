"use client";
import { useState, useEffect } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { PoliciesPage } from "@/screens/branch/policies/page";
import { BranchesPage } from "@/screens/admin/branches/page";
import { InsurersPage } from "@/screens/admin/insurers/page";
import { CustomersPage } from "@/screens/branch/customers/page";
import { StaffPage } from "@/screens/branch/staff/page";
import { ReportsPage } from "@/screens/admin/reports/page";
import { OverviewPage } from "@/screens/admin/overview/page";
import { FinancePage } from "@/screens/branch/finance/page";
import { RenewalsPage } from "@/screens/branch/renewals/page";
import { BijuWorksPage } from "@/screens/admin/biju-works/page";
import AuthSwitch from "@/components/ui/auth-switch";
import { getStoredSession, clearStoredSession } from "@/lib/auth";
import { canAccessRoute } from "@/lib/permissions";

export default function App({ initialPath = "/overview" }) {
  const [currentPath, setCurrentPath] = useState(
    initialPath === "/" ? "/overview" : initialPath
  );
  const [user, setUser] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    const session = getStoredSession();
    setUser(session?.token && session?.user ? session.user : null);
    setSessionReady(true);

    const handlePopState = () => {
      setCurrentPath(window.location.pathname || "/branch/policies");
    };
    const handleAuthChange = () => {
      const session = getStoredSession();
      setUser(session?.token && session?.user ? session.user : null);
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("auth_session_changed", handleAuthChange);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("auth_session_changed", handleAuthChange);
    };
  }, []);

  const navigate = (path) => {
    setCurrentPath(path);
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", path);
    }
  };

  const handleLogout = () => {
    const loginPath = user?.userType === "ADMIN" ? "/auth/admin-login" : "/auth/branch-login";
    clearStoredSession();
    setUser(null);
    navigate(loginPath);
  };

  const handleLoginSuccess = (authenticatedUser) => {
    setUser(authenticatedUser);
    navigate("/overview");
  };

  const isLoginPath =
    currentPath === "/admin" ||
    currentPath === "/branch-login" ||
    currentPath === "/auth/admin-login" ||
    currentPath === "/(auth)/admin-login" ||
    currentPath === "/auth/branch-login" ||
    currentPath === "/(auth)/branch-login";

  const adminLoginRequired =
    currentPath === "/admin" ||
    currentPath.startsWith("/admin/") ||
    currentPath === "/admin/branches" ||
    currentPath === "/admin/rto-work" ||
    currentPath === "/admin/biju-works" ||
    currentPath === "/biju-works" ||
    currentPath === "/branches";

  useEffect(() => {
    if (sessionReady && !user && !isLoginPath) {
      navigate(adminLoginRequired ? "/auth/admin-login" : "/auth/branch-login");
    } else if (sessionReady && user && !canAccessRoute(user.userType, currentPath)) {
      navigate("/overview");
    }
  }, [sessionReady, user, currentPath, isLoginPath, adminLoginRequired]);

  useEffect(() => {
    const removedApiPaths = new Set([
      "/", "/dashboard", "/branch/dashboard", "/admin/dashboard",
      "/leads", "/branch/leads",
      "/claims", "/branch/claims",
      "/activities", "/branch/activities",
    ]);
    if (removedApiPaths.has(currentPath)) navigate("/overview");
  }, [currentPath, user]);

  if (!sessionReady) return null;

  if (!user && !isLoginPath) {
    return adminLoginRequired
      ? <AuthSwitch initialMode="admin" onSuccess={handleLoginSuccess} onNavigate={navigate} />
      : <AuthSwitch initialMode="branch" onSuccess={handleLoginSuccess} onNavigate={navigate} />;
  }

  if (currentPath === "/admin" || currentPath === "/auth/admin-login" || currentPath === "/(auth)/admin-login") {
    if (user) return null;
    return <AuthSwitch initialMode="admin" onSuccess={handleLoginSuccess} onNavigate={navigate} />;
  }

  if (currentPath === "/branch-login" || currentPath === "/auth/branch-login" || currentPath === "/(auth)/branch-login") {
    if (user) return null;
    return <AuthSwitch initialMode="branch" onSuccess={handleLoginSuccess} onNavigate={navigate} />;
  }

  if (user && !canAccessRoute(user.userType, currentPath)) return null;

  const renderContent = () => {
    const customerDetailMatch = currentPath.match(/^\/(?:branch\/)?customers\/([^/]+)$/);
    if (customerDetailMatch) {
      return <CustomersPage onNavigate={navigate} user={user} customerId={decodeURIComponent(customerDetailMatch[1])} />;
    }
    const policyDetailMatch = currentPath.match(/^\/(?:branch\/)?policies\/([^/]+)$/);
    if (policyDetailMatch) {
      return <PoliciesPage onNavigate={navigate} user={user} policyId={decodeURIComponent(policyDetailMatch[1])} />;
    }
    switch (currentPath) {
      case "/overview":
      case "/admin/overview":
        return <OverviewPage onNavigate={navigate} user={user} />;
      case "/policies":
      case "/branch/policies":
        return <PoliciesPage onNavigate={navigate} user={user} />;
      case "/branches":
      case "/admin/branches":
        return <BranchesPage onNavigate={navigate} />;
      case "/admin/rto-work":
      case "/admin/biju-works":
      case "/biju-works":
        return <BijuWorksPage />;
      case "/insurers":
      case "/admin/insurers":
        return <InsurersPage onNavigate={navigate} user={user} />;
      case "/customers":
      case "/branch/customers":
        return <CustomersPage onNavigate={navigate} user={user} />;
      case "/staff":
      case "/branch/staff":
      case "/staff-management":
        return <StaffPage onNavigate={navigate} user={user} />;
      case "/activities":
      case "/branch/activities":
        return <ActivitiesPage onNavigate={navigate} />;
      case "/reports":
      case "/admin/reports":
        return <ReportsPage onNavigate={navigate} user={user} />;
      case "/finance":
      case "/branch/finance":
        return <FinancePage onNavigate={navigate} />;
      case "/renewals":
      case "/branch/renewals":
        return <RenewalsPage onNavigate={navigate} />;
      default:
        return <OverviewPage onNavigate={navigate} user={user} />;
    }
  };

  return (
    <AppShell
      currentPath={currentPath}
      onNavigate={navigate}
      user={user}
      onLogout={handleLogout}
    >
      {renderContent()}
    </AppShell>
  );
}
