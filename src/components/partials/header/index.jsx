import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Icon from "@/components/ui/Icon";
import Profile from "./Tools/Profile";
import useWidth from "@/hooks/useWidth";
import useSidebar from "@/hooks/useSidebar";
import useMobileMenu from "@/hooks/useMobileMenu";
import useDarkMode from "@/hooks/useDarkMode";
import { usePageHeader } from "@/context/HeaderContext";
import { get } from "@/lib/apiClient";
import { setSchool } from "@/store/api/auth/authSlice";
import BrandLogo from "@/assets/images/logo/logo.png";
import BrandLogoLight from "@/assets/images/logo/logo-light.png";

const Header = () => {
    const { width, breakpoints } = useWidth();
    const [collapsed] = useSidebar();
    const [mobileMenu, setMobileMenu] = useMobileMenu();
    const [isDark] = useDarkMode();
    const { headerConfig } = usePageHeader();
    const location = useLocation();
    const dispatch = useDispatch();
    const { user, school } = useSelector((state) => state.auth);
    const [schoolLoaded, setSchoolLoaded] = useState(Boolean(!user?.SchoolID || school));

    // Only hydrate once from API if an older session doesn't have `school` cached in localStorage yet
    useEffect(() => {
        if (!user?.SchoolID) {
            setSchoolLoaded(true);
            return;
        }
        if (school && Number(school.ID) === Number(user.SchoolID)) {
            setSchoolLoaded(true);
            return;
        }
        let mounted = true;
        setSchoolLoaded(false);
        get("/users/school/profile")
            .then((res) => {
                if (!mounted) return;
                const data = res?.data || res || null;
                if (data) {
                    dispatch(
                        setSchool({
                            ID: data.ID || user.SchoolID,
                            Name: data.Name || "",
                            LogoUrl: data.LogoUrl || null,
                            HeaderPortraitUrl: data.HeaderPortraitUrl || null,
                            HeaderLandscapeUrl: data.HeaderLandscapeUrl || null,
                            Address: data.Address || null,
                            Phone: data.Phone || null,
                            Email: data.Email || null,
                        })
                    );
                }
                setSchoolLoaded(true);
            })
            .catch(() => {
                if (mounted) setSchoolLoaded(true);
            });
        return () => {
            mounted = false;
        };
    }, [user?.SchoolID, school?.ID, dispatch]);

    const fallbackTitle =
        location.pathname === "/dashboard"
            ? "Dashboard"
            : location.pathname
                  .split("/")
                  .filter(Boolean)
                  .pop()
                  ?.replace(/-/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase()) || "Dashboard";

    const pageTitle = headerConfig?.title || fallbackTitle;
    const pageDescription =
        headerConfig?.description ||
        (location.pathname === "/dashboard" ? "Overview & real-time insights" : "");
    const pageIcon = headerConfig?.icon || "ph:chart-pie-slice-duotone";
    const isCollapsedDesktop = width >= breakpoints.xl && collapsed;

    return (
        <header className="fixed top-0 left-0 right-0 z-[1001] h-[68px] w-full bg-[#F5F3FC] dark:bg-[#111111]/85 backdrop-blur-xl transition-all duration-200">
            <div className="h-full w-full flex items-center justify-between">
                {/* Brand Logo Segment — exact same width & right border as Sidebar on xl+ */}
                <div
                    className={`h-full flex items-center shrink-0 transition-all duration-200 border-r overflow-hidden ${
                        width >= breakpoints.xl
                            ? collapsed
                                ? "w-[72px] justify-center px-2 bg-[#F5F3FC] dark:bg-[#111111] border-slate-200/80 dark:border-[#2f3336]"
                                : "w-[280px] px-6 bg-[#F5F3FC] dark:bg-[#111111] border-slate-200/80 dark:border-[#2f3336]"
                            : "min-w-0 max-w-[210px] sm:max-w-[260px] px-3 sm:px-6 border-r-0 md:border-r border-slate-200/75 dark:border-[#2f3336]/80"
                    }`}
                >
                    <Link
                        to="/dashboard"
                        className="flex items-center gap-2.5 w-full min-w-0 overflow-hidden"
                        title={user?.SchoolID ? (school?.Name || "Institute") : "Edunex"}
                    >
                        {user?.SchoolID ? (
                            !schoolLoaded ? (
                                <div
                                    className={`rounded-lg bg-slate-200/80 dark:bg-slate-800 animate-pulse ${
                                        isCollapsedDesktop ? "h-9 w-9" : "h-10 w-44"
                                    }`}
                                />
                            ) : (
                                <>
                                    {school?.LogoUrl ? (
                                        <img
                                            src={school.LogoUrl}
                                            alt={school.Name || "Institute"}
                                            className={
                                                isCollapsedDesktop
                                                    ? "h-9 w-9 rounded-lg object-cover shrink-0 mix-blend-multiply dark:mix-blend-normal"
                                                    : "h-10 w-10 rounded-lg object-cover shrink-0 mix-blend-multiply dark:mix-blend-normal"
                                            }
                                        />
                                    ) : (
                                        <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary-600 to-secondary-500 text-white flex items-center justify-center shrink-0">
                                            <Icon icon="ph:buildings-duotone" className="w-5 h-5" />
                                        </div>
                                    )}
                                    {!isCollapsedDesktop && (
                                        <div className="min-w-0 flex-1 flex flex-col">
                                            <span className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
                                                {school?.Name || "Institute"}
                                            </span>
                                            <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500 leading-tight truncate mt-0.5">
                                                Powered by edunex
                                            </span>
                                        </div>
                                    )}
                                </>
                            )
                        ) : (
                            <img
                                src={isDark ? BrandLogoLight : BrandLogo}
                                alt="Edunex"
                                className={
                                    isCollapsedDesktop
                                        ? "h-9 w-9 object-cover object-left"
                                        : "h-11 sm:h-12 w-auto object-contain"
                                }
                            />
                        )}
                    </Link>
                </div>

                {/* Main Header Content Area (aligned with content-wrapper) */}
                <div className="flex-1 h-full px-3 sm:px-6 border-b border-slate-200/75 dark:border-[#2f3336]/80 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
                    {/* Current Page Title & Icon (lifted from PageHeader) */}
                    <div className="hidden md:flex items-center gap-3 min-w-0">
                        <Icon icon={pageIcon} className="w-8 h-8 text-primary-600 dark:text-primary-400 shrink-0" />
                        <div className="min-w-0">
                            <h1 className="text-lg font-semibold text-slate-900 dark:text-white leading-tight truncate mb-0">
                                {pageTitle}
                            </h1>
                            {pageDescription && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 leading-tight truncate mt-0 mb-0 max-w-md">
                                    {pageDescription}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Right: Profile Dropdown + Mobile Drawer Trigger */}
                    <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 ml-auto">
                        <Profile />

                        {width < breakpoints.xl && (
                            <button
                                type="button"
                                onClick={() => setMobileMenu(!mobileMenu)}
                                title="Menu"
                                className="inline-flex items-center justify-center h-9 w-9 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:text-primary-600 dark:hover:text-primary-400 transition-colors shrink-0"
                            >
                                <Icon icon="heroicons:bars-3-bottom-right-20-solid" className="w-6 h-6" />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
