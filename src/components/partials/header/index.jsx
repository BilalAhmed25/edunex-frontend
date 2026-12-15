import React from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Profile from "./Tools/Profile";
import useWidth from "@/hooks/useWidth";
import useSidebar from "@/hooks/useSidebar";
import useMobileMenu from "@/hooks/useMobileMenu";
import useDarkMode from "@/hooks/useDarkMode";
import { usePageHeader } from "@/context/HeaderContext";
import BrandLogo from "@/assets/images/logo/logo.jpeg";
import BrandLogoLight from "@/assets/images/logo/logo-light.png";

const Header = () => {
    const { width, breakpoints } = useWidth();
    const [collapsed] = useSidebar();
    const [mobileMenu, setMobileMenu] = useMobileMenu();
    const [isDark] = useDarkMode();
    const { headerConfig } = usePageHeader();
    const location = useLocation();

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
    const pageIcon = headerConfig?.icon || "ph:squares-four-duotone";

    return (
        <header className="fixed top-0 left-0 right-0 z-[1001] h-[68px] w-full bg-white/75 dark:bg-[#111111]/75 backdrop-blur-xl border-b border-slate-200/75 dark:border-[#2f3336]/80 shadow-[0_4px_24px_-12px_rgba(15,23,42,0.12)] transition-all duration-200">
            <div className="h-full w-full flex items-center justify-between">
                {/* Brand Logo Segment — exact same width & right border as Sidebar on xl+ */}
                <div
                    className={`h-full flex items-center shrink-0 transition-all duration-200 border-r border-slate-200/75 dark:border-[#2f3336]/80 ${
                        width >= breakpoints.xl
                            ? collapsed
                                ? "w-[72px] justify-center px-2"
                                : "w-[280px] px-6"
                            : "px-4 sm:px-6 border-r-0 md:border-r"
                    }`}
                >
                    <Link to="/dashboard" className="flex items-center shrink-0">
                        <img
                            src={isDark ? BrandLogoLight : BrandLogo}
                            alt="Edunex"
                            className={
                                width >= breakpoints.xl && collapsed
                                    ? "h-9 w-9 object-cover object-left"
                                    : "h-11 sm:h-12 w-auto object-contain"
                            }
                        />
                    </Link>
                </div>

                {/* Main Header Content Area (aligned with content-wrapper) */}
                <div className="flex-1 h-full px-4 sm:px-6 flex items-center justify-between gap-4 min-w-0">
                    {/* Current Page Title & Icon (lifted from PageHeader) */}
                    <div className="hidden md:flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 flex-none flex items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 text-white shadow-sm shadow-primary-500/25">
                            <Icon icon={pageIcon} className="text-lg" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight truncate mb-0">
                                {pageTitle}
                            </h1>
                        </div>
                    </div>

                    {/* Right: Page Filters/Children + Page Action Button + Profile Dropdown + Mobile Drawer Trigger */}
                    <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0 ml-auto">
                    {headerConfig?.children && (
                        <div className="hidden lg:flex items-center gap-2.5">
                            {headerConfig.children}
                        </div>
                    )}

                    {headerConfig?.buttonText && (
                        <Button
                            text={headerConfig.buttonText}
                            icon={headerConfig.buttonIcon || "heroicons-outline:plus"}
                            className="btn-primary px-4 py-2 rounded-lg text-xs"
                            onClick={headerConfig.onButtonClick}
                        />
                    )}

                    <Profile />

                    {width < breakpoints.xl && (
                        <button
                            type="button"
                            onClick={() => setMobileMenu(!mobileMenu)}
                            title="Menu"
                            className="inline-flex items-center justify-center h-9 w-9 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors shrink-0"
                        >
                            <Icon icon="ph:list-bold" className="text-xl" />
                        </button>
                    )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
