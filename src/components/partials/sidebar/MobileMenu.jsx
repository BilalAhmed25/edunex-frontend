import React, { useRef, useEffect, useState } from "react";
import Navmenu from "./Navmenu";
import { getNavigationByAccess } from "@/configs/navigation";
import { useSelector } from "react-redux";
import SimpleBar from "simplebar-react";
import useSemiDark from "@/hooks/useSemiDark";
import useDarkMode from "@/hooks/useDarkMode";
import { Link } from "react-router-dom";
import useMobileMenu from "@/hooks/useMobileMenu";
import Icon from "@/components/ui/Icon";

// import images
import BrandLogo from "@/assets/images/logo/logo.png";

const MobileMenu = ({ className = "custom-class" }) => {
  const scrollableNodeRef = useRef();
  const [scroll, setScroll] = useState(false);

  // Get user & cached school branding from auth slice (localStorage) — zero API calls on drawer open
  const { user, school } = useSelector((state) => state.auth);
  const schoolLoaded = Boolean(!user?.SchoolID || school);
  // Get navigation array based on access, fallback to empty array if no access defined
  const menuItems = getNavigationByAccess(user?.Access || [], user);

  useEffect(() => {
    const handleScroll = () => {
      if (scrollableNodeRef.current && scrollableNodeRef.current.scrollTop > 0) {
        setScroll(true);
      } else {
        setScroll(false);
      }
    };
    if (scrollableNodeRef.current) {
      scrollableNodeRef.current.addEventListener("scroll", handleScroll);
    }
    return () => {
      if (scrollableNodeRef.current) {
        scrollableNodeRef.current.removeEventListener("scroll", handleScroll);
      }
    };
  }, [scrollableNodeRef]);

  const [isSemiDark] = useSemiDark();
  const [isDark] = useDarkMode();
  const [mobileMenu, setMobileMenu] = useMobileMenu();

  return (
    <div className={isSemiDark ? "dark" : ""}>
      <div
        className={`${className} fixed top-0 bg-white dark:bg-[#111111] border-r dark:border-[#2f3336] shadow-lg h-full w-[280px] z-[9999] transition-all duration-300 ease-in-out`}
      >
        <div className="logo-segment flex justify-between items-center bg-white dark:bg-[#111111] z-[9] py-3 px-4 mb-2">
          <Link
            to="/dashboard"
            className="min-w-0 flex-1 pr-2 overflow-hidden"
            title={user?.SchoolID ? (school?.Name || "Institute") : "Edunex"}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {user?.SchoolID ? (
                !schoolLoaded ? (
                  <div className="h-9 w-40 rounded-lg bg-slate-200/80 dark:bg-slate-800 animate-pulse" />
                ) : (
                  <>
                    {school?.LogoUrl ? (
                      <img
                        src={school.LogoUrl}
                        alt={school.Name || "Institute"}
                        className="h-10 w-10 rounded-lg object-cover shrink-0 mix-blend-multiply dark:mix-blend-normal"
                      />
                    ) : (
                      <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary-600 to-secondary-500 text-white flex items-center justify-center shrink-0">
                        <Icon icon="ph:buildings-duotone" className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 flex flex-col">
                      <span className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
                        {school?.Name || "Institute"}
                      </span>
                      <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500 leading-tight truncate mt-0.5">
                        Powered by edunex
                      </span>
                    </div>
                  </>
                )
              ) : (
                <div className="logo-icon overflow-hidden">
                  <img src={BrandLogo} alt="Edunex" className="h-[38px] w-auto object-contain mix-blend-multiply dark:mix-blend-normal" />
                </div>
              )}
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenu(!mobileMenu)}
            className="cursor-pointer text-gray-900 dark:text-white text-2xl"
          >
            <Icon icon="heroicons:x-mark" />
          </button>
        </div>

        <div
          className={`h-[60px] absolute top-[80px] z-[1] w-full transition-all duration-200 pointer-events-none ${scroll ? " opacity-100" : " opacity-0"}`}
        ></div>
        <SimpleBar
          className="sidebar-menu h-[calc(100%-80px)]"
          scrollableNodeProps={{ ref: scrollableNodeRef }}
        >
          <Navmenu menus={menuItems} />
        </SimpleBar>
      </div>
    </div>
  );
};

export default MobileMenu;

