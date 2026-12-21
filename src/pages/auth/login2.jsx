import React from "react";
import { Link } from "react-router-dom";
import LoginForm from "./common/login-form";
import BrandLogo from "@/assets/images/logo/logo.png";
import BrandLogoLight from "@/assets/images/logo/logo-light.png";
import LoginCollage from "@/assets/images/auth/edunex-login-collage.png";
import useDarkMode from "@/hooks/useDarkMode";

const LoginPage = () => {
    const [isDark] = useDarkMode();

    return (
        <div className="min-h-screen w-full flex flex-col lg:flex-row bg-white dark:bg-[#111111]">
            {/* Left Showcase Column (Desktop) */}
            <div className="hidden lg:flex lg:w-[52%] xl:w-[54%] relative flex-col justify-between p-8 xl:p-12 bg-gradient-to-br from-white via-[#f7f4ff] to-[#eef8ff] dark:from-[#0d0f14] dark:via-[#0d0f14] dark:to-[#111420] border-r border-slate-200/80 dark:border-[#24272c] overflow-hidden">
                {/* Top-Left Edunex Brand Mark */}
                <div className="relative z-10">
                    <Link to="/" className="inline-flex items-center">
                        <img
                            src={isDark ? BrandLogoLight : BrandLogo}
                            alt="Edunex"
                            className="h-14 w-auto object-contain"
                        />
                    </Link>
                </div>

                {/* Collage PNG shifted up & right to leave clean room at bottom-left */}
                <div className="flex-1 flex items-start justify-end pl-16 xl:pl-24 -mt-4 xl:-mt-6">
                    <img
                        src={LoginCollage}
                        alt="Edunex Campus & Classroom Workspace"
                        className="w-full max-w-[660px] 2xl:max-w-[760px] max-h-[72vh] h-auto object-contain select-none mix-blend-multiply dark:mix-blend-normal"
                    />
                </div>

                {/* Bottom-Left Stacked Headline */}
                <div className="relative z-10 lg:-mt-36 xl:-mt-44 pb-1">
                    <h2 className="text-4xl xl:text-[52px] font-bold text-slate-900 dark:text-white leading-[1.08] tracking-tight mb-0">
                        Manage
                        <br />
                        every
                        <br />
                        campus
                        <br />
                        <span className="bg-gradient-to-r from-primary-600 via-indigo-600 to-secondary-500 bg-clip-text text-transparent">
                            you lead.
                        </span>
                    </h2>
                </div>
            </div>

            {/* Right Login Column */}
            <div className="flex-1 flex flex-col px-6 py-8 sm:px-12 xl:px-16 bg-gradient-to-br from-[#faf8ff] via-white to-[#f0f9ff] dark:from-[#111111] dark:via-[#111111] dark:to-[#131620]">
                {/* Mobile Top-Left Brand Logo */}
                <div className="flex justify-start lg:hidden pb-4">
                    <Link to="/" className="inline-flex items-center">
                        <img
                            src={isDark ? BrandLogoLight : BrandLogo}
                            alt="Edunex"
                            className="h-14 w-auto object-contain"
                        />
                    </Link>
                </div>

                <div className="flex-1 flex items-center justify-center">
                    <div className="w-full space-y-6">
                        <div>
                            <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-1">
                                Staff &amp; Admin Login
                            </h1>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                                Enter your institutional credentials to access your campus workspace.
                            </p>
                        </div>

                        <LoginForm />

                        <div className="pt-2">
                            <Link
                                to="/portal/login"
                                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-[#2a2d34] bg-white/80 dark:bg-[#16181f] hover:border-primary-400 dark:hover:border-primary-500 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-primary-600 dark:hover:text-primary-400 transition-all"
                            >
                                <span>Student or Parent? Sign in to the Student &amp; Parent Portal &rarr;</span>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Bottom-Most Terms & Privacy Footer */}
                <div className="pt-5 border-t border-slate-200/80 dark:border-[#24272c] flex flex-col items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-3">
                        <Link
                            to="/terms"
                            className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors font-medium"
                        >
                            Terms &amp; Conditions
                        </Link>
                        <span>&middot;</span>
                        <Link
                            to="/privacy"
                            className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors font-medium"
                        >
                            Privacy Policy
                        </Link>
                    </div>
                    <span className="text-slate-400 dark:text-slate-500">
                        &copy; {new Date().getFullYear()} Edunex
                    </span>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
