import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import useDarkMode from "@/hooks/useDarkMode";
import useSidebar from "@/hooks/useSidebar";
import useSemiDark from "@/hooks/useSemiDark";

// import images
import BrandLogo from "@/assets/images/logo/logo.jpeg";

const SidebarLogo = ({ menuHover }) => {
    const [isDark] = useDarkMode();
    const [collapsed, setMenuCollapsed] = useSidebar();
    // semi dark
    const [isSemiDark] = useSemiDark();

    const isExpanded = !collapsed || menuHover;

    return (
        <div className={` logo-segment flex justify-between items-center bg-white dark:bg-[#111111] z-[9] py-3 px-4 mb-2 ${menuHover ? "logo-hovered" : ""}`}>
            <Link to="/dashboard">
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <div
                        className={`logo-icon flex items-center overflow-hidden rounded-lg ${
                            isDark || isSemiDark ? "bg-white px-1.5 py-1" : ""
                        }`}
                    >
                        <img
                            src={BrandLogo}
                            alt="Edunex"
                            className={
                                isExpanded
                                    ? "h-[38px] w-auto object-contain"
                                    : "h-[36px] w-[36px] object-cover object-left"
                            }
                        />
                    </div>
                </div>
            </Link>

            {isExpanded && (
                <div
                    onClick={() => setMenuCollapsed(!collapsed)}
                    className={`h-4 w-4 cursor-pointer border-[1px] border-primary-600 dark:border-primary-400 rounded-full transition-all duration-150 ${collapsed ? "" : "ring-1 ring-inset ring-offset-[4px] ring-primary-600 dark:ring-primary-400 bg-primary-600 dark:bg-primary-400 dark:ring-offset-gray-800"}`}
                ></div>
            )}
        </div>
    );
};

export default SidebarLogo;
