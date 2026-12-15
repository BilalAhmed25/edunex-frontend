import React from "react";
import useDarkMode from "@/hooks/useDarkMode";
import { Link } from "react-router-dom";
import useWidth from "@/hooks/useWidth";

import BrandLogo from "@/assets/images/logo/logo.jpeg";
const Logo = () => {
  const [isDark] = useDarkMode();
  const { width, breakpoints } = useWidth();

  return (
    <div>
      <Link to="/dashboard">
        <div className={`flex items-center rounded-lg overflow-hidden ${isDark ? "bg-white px-1.5 py-0.5" : ""}`}>
          <img
            src={BrandLogo}
            alt="Edunex"
            className={width >= breakpoints.xl ? "h-[36px] w-auto object-contain" : "h-[34px] w-auto object-contain"}
          />
        </div>
      </Link>
    </div>
  );

};

export default Logo;
