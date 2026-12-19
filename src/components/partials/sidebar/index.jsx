import React, { useRef, useEffect, useState } from "react";
import Navmenu from "./Navmenu";
import { getNavigationByAccess } from "@/configs/navigation";
import { useSelector } from "react-redux";
import SimpleBar from "simplebar-react";
import useSidebar from "@/hooks/useSidebar";
import useSemiDark from "@/hooks/useSemiDark";
import Icon from "@/components/ui/Icon";
import { get } from "@/lib/apiClient";
import clsx from "clsx";

const Sidebar = () => {
    const scrollableNodeRef = useRef();
    const [scroll, setScroll] = useState(false);
    const [school, setSchool] = useState(null);

    // Get user from auth slice
    const { user } = useSelector((state) => state.auth);
    // Get navigation array based on access, fallback to empty array if no access defined
    const menuItems = getNavigationByAccess(user?.Access || [], user);

    useEffect(() => {
        if (!user?.SchoolID) return;
        let mounted = true;
        get("/users/school/profile")
            .then((res) => {
                if (mounted && (res?.data || res)) {
                    setSchool(res.data || res);
                }
            })
            .catch(() => {});
        return () => {
            mounted = false;
        };
    }, [user?.SchoolID]);

    useEffect(() => {
        const handleScroll = () => {
            if (scrollableNodeRef.current.scrollTop > 0) {
                setScroll(true);
            } else {
                setScroll(false);
            }
        };
        scrollableNodeRef.current.addEventListener("scroll", handleScroll);
    }, [scrollableNodeRef]);

    const [collapsed, setMenuCollapsed] = useSidebar();
    const [menuHover, setMenuHover] = useState(false);

    // semi dark option
    const [isSemiDark] = useSemiDark();

    return (
        <div className={isSemiDark ? "dark" : ""}>
            <div
                className={clsx(
                    " sidebar-wrapper bg-gradient-to-t from-[#ECEBF7] to-[#F5F3FC] dark:from-[#111111] dark:to-[#111111] border-r border-slate-200/80 dark:border-[#2f3336]  ",
                    {
                        "w-[72px] close_sidebar": collapsed,
                        "w-[280px]": !collapsed,
                        "sidebar-hovered": menuHover,
                    }
                )}
                onMouseEnter={() => {
                    setMenuHover(true);
                }}
                onMouseLeave={() => {
                    setMenuHover(false);
                }}
            >
                <div
                    className={`h-[40px] absolute top-0 z-[1] w-full transition-all duration-200 pointer-events-none ${scroll ? " opacity-100" : " opacity-0"
                        }`}
                ></div>

                <SimpleBar
                    className="sidebar-menu h-full pt-3"
                    scrollableNodeProps={{ ref: scrollableNodeRef }}
                >
                    {user?.SchoolID && !school ? (
                        <div
                            className={`mx-4 mb-3 rounded-xl bg-white/95 dark:bg-[#181b22] border border-slate-200/80 dark:border-[#2f3336] p-2.5 flex items-center gap-2.5 animate-pulse ${
                                collapsed && !menuHover ? "justify-center mx-3 px-2" : ""
                            }`}
                            aria-label="Loading institute profile"
                        >
                            <div className="h-9 w-9 rounded-lg bg-slate-200 dark:bg-slate-700 shrink-0" />
                            {(!collapsed || menuHover) && (
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <div className="h-3.5 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
                                    <div className="h-2.5 w-1/2 rounded bg-slate-200/80 dark:bg-slate-700/70" />
                                </div>
                            )}
                        </div>
                    ) : school ? (
                        <div
                            className={`mx-4 mb-3 rounded-xl bg-white/95 dark:bg-[#181b22] border border-slate-200/80 dark:border-[#2f3336] p-2.5 flex items-center gap-2.5 ${
                                collapsed && !menuHover ? "justify-center mx-3 px-2" : ""
                            }`}
                        >
                            {school.LogoUrl ? (
                                <img
                                    src={school.LogoUrl}
                                    alt={school.Name || "Institute"}
                                    className="h-9 w-9 rounded-lg object-contain bg-white border border-slate-100 dark:border-slate-700 p-0.5 shrink-0"
                                />
                            ) : (
                                <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary-600 to-secondary-500 text-white flex items-center justify-center shrink-0">
                                    <Icon icon="ph:buildings-duotone" className="w-5 h-5" />
                                </div>
                            )}

                            {(!collapsed || menuHover) && (
                                <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                        {school.Name || "Institute"}
                                    </div>
                                    {school.Address && (
                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0">
                                            {school.Address}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ) : null}

                    <Navmenu menus={menuItems} />
                </SimpleBar>
            </div>
        </div>
    );
};

export default Sidebar;
