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
import BrandLogo from "@/assets/images/logo/logo.jpeg";

const MobileMenu = ({ className = "custom-class" }) => {
  const scrollableNodeRef = useRef();
  const [scroll, setScroll] = useState(false);

  // Get user from auth slice
  const { user } = useSelector((state) => state.auth);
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
          <Link to="/dashboard">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <div className={`logo-icon rounded-lg overflow-hidden ${isDark || isSemiDark ? "bg-white px-1.5 py-1" : ""}`}>
                <img src={BrandLogo} alt="Edunex" className="h-[38px] w-auto object-contain" />
              </div>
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

