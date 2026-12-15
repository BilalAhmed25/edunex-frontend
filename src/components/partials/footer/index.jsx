import React from "react";

const Footer = ({ className = "custom-class" }) => {
    return (
        <footer className={className}>
            <div className="site-footer px-3 sm:px-6 bg-transparent text-gray-500 dark:text-gray-400 py-3">
                <div className="grid grid-cols-1">
                    <div className="text-center ltr:md:text-start rtl:md:text-right text-xs">
                        Copyright &copy; 2026 Edunex, All rights Reserved
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
