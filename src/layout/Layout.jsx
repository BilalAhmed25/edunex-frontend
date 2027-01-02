import React, { useEffect, Suspense, Fragment, useRef } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import Header from "@/components/partials/header";
import Sidebar from "@/components/partials/sidebar";
import useWidth from "@/hooks/useWidth";
import useSidebar from "@/hooks/useSidebar";
import useContentWidth from "@/hooks/useContentWidth";
import useMenulayout from "@/hooks/useMenulayout";
import useMenuHidden from "@/hooks/useMenuHidden";
import Footer from "@/components/partials/footer";
import MobileMenu from "../components/partials/sidebar/MobileMenu";
import useMobileMenu from "@/hooks/useMobileMenu";
import { toast } from "@/components/ui/NotificationCenter";
import { useSelector } from "react-redux";
import Loading from "@/components/Loading";
import { motion, AnimatePresence } from "framer-motion";
import useDarkmode from "@/hooks/useDarkMode";
import { getModuleIdByPath, checkAccess } from "@/configs/navigation";
import { post } from "@/lib/apiClient";
import { HeaderProvider } from "@/context/HeaderContext";

const Layout = () => {
    const [isDark] = useDarkmode();
    const { width, breakpoints } = useWidth();
    const [collapsed, setMenuCollapsed] = useSidebar();
    const navigate = useNavigate();
    const location = useLocation();
    const { isAuth, user } = useSelector((state) => state.auth);

    // content width
    const [contentWidth] = useContentWidth();
    const [menuType] = useMenulayout();
    const [menuHidden] = useMenuHidden();
    // mobile menu
    const [mobileMenu, setMobileMenu] = useMobileMenu();
    const nodeRef = useRef(null);

    const roleNorm = String(user?.RoleName || "").trim().toLowerCase().replace(/\s+/g, "");
    const isSuperAdmin = Boolean(isAuth && user && (roleNorm === "superadmin" || Number(user.RoleID) === 1));

    useEffect(() => {
        if (!isAuth || !user) {
            const isPortalPath =
                location.pathname.startsWith("/student") ||
                location.pathname.startsWith("/parent");
            navigate(isPortalPath ? "/portal/login" : "/", {
                state: { from: location.pathname },
                replace: true,
            });
            return;
        }
        if (isSuperAdmin) {
            navigate("/superadmin/institutes", { replace: true });
        }
    }, [isAuth, user, isSuperAdmin, navigate, location.pathname]);

    // Granular Route Guard
    useEffect(() => {
        if (isAuth && user && location.pathname !== "/404") {
            const moduleId = getModuleIdByPath(location.pathname);
            // If the module requires access and the user doesn't have it, redirect to dashboard
            if (moduleId && !checkAccess(moduleId, user.Access, user)) {
                toast.error("Unauthorized Access: You do not have permission for this module.");
                navigate("/dashboard");
            }
        }
    }, [location.pathname, isAuth, user, navigate]);

    // Lightweight page-view telemetry for Master Admin traffic analytics
    useEffect(() => {
        if (isAuth && user?.SchoolID && user?.RoleName !== "SuperAdmin") {
            post("/activity/pageview", { path: location.pathname }).catch(() => { });
        }
    }, [location.pathname, isAuth, user?.SchoolID, user?.RoleName]);

    // Automatically decide sidebar collapse state based on screen width
    useEffect(() => {
        if (width >= 1400) {
            setMenuCollapsed(false);
        } else if (width >= breakpoints.xl) {
            setMenuCollapsed(true);
        }
    }, [width, breakpoints.xl, setMenuCollapsed]);

    // Guard: render nothing before redirect fires (prevents dashboard flash)
    if (!isAuth || !user || isSuperAdmin) return null;

    const switchHeaderClass = () => {
        if (menuType === "horizontal" || menuHidden) {
            return "ltr:ml-0 rtl:mr-0";
        } else if (collapsed) {
            return "ltr:ml-[72px] rtl:mr-[72px]";
        } else {
            return "ltr:ml-[280px] rtl:mr-[280px]";
        }
    };

    return (
        <HeaderProvider>
            <Header />
            {menuType === "vertical" && width >= breakpoints.xl && !menuHidden && (
                <Sidebar />
            )}

            <MobileMenu
                className={`${width < breakpoints.xl
                    ? mobileMenu
                        ? "left-0 opacity-100 z-[9999]"
                        : "left-[-300px] opacity-0 z-[9999] pointer-events-none"
                    : "hidden"
                    }`}
            />
            {/* mobile menu overlay*/}
            {width < breakpoints.xl && mobileMenu && (
                <div
                    className="overlay bg-white/30 dark:bg-black/60 backdrop-blur-sm opacity-100 fixed inset-0 z-[9998]"
                    onClick={() => setMobileMenu(false)}
                ></div>
            )}

            <div className={`content-wrapper min-h-[100dvh] flex flex-col pt-[68px] transition-all duration-150 ${width >= breakpoints.xl ? switchHeaderClass() : ""}`}>
                <div className="page-content flex-1">
                    <div className={contentWidth === "boxed" ? "container mx-auto" : "w-full"}>
                        <Suspense fallback={<Loading />}>
                            <motion.div
                                key={location.pathname}
                                initial="pageInitial"
                                animate="pageAnimate"
                                exit="pageExit"
                                variants={{
                                    pageInitial: {
                                        opacity: 0,
                                    },
                                    pageAnimate: {
                                        opacity: 1,
                                    },
                                    pageExit: {
                                        opacity: 0,
                                    },
                                }}
                                transition={{
                                    type: "tween",
                                    ease: "easeInOut",
                                    duration: 0.5,
                                }}
                            >
                                {<Outlet />}
                            </motion.div>
                        </Suspense>
                    </div>
                </div>

                <Footer className="mt-auto" />
            </div>
        </HeaderProvider>
    );
};

export default Layout;
