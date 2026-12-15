import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import LoginForm from "./common/login-form";
import Icon from "@/components/ui/Icon";
import LogoLight from "@/assets/images/logo/logo-light.png";

const LoginPage = () => {
    return (
        <div className="relative min-h-screen w-full flex flex-col bg-[#F5F6FA] dark:bg-[#0B0D14]">
            {/* Upper Brand Horizon Band */}
            <div className="relative h-[34dvh] min-h-[200px] sm:h-[42vh] sm:min-h-[270px] w-full overflow-hidden bg-gradient-to-br from-[#1C0B54] via-[#4C1D95] to-[#6D28D9]">
                {/* Soft cyan accent wash */}
                <div className="pointer-events-none absolute -top-20 right-1/4 h-72 w-72 rounded-full bg-secondary-400/25 blur-[95px]" />
                <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-primary-400/25 blur-[85px]" />

                {/* Subtle diagonal lines */}
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.07]"
                    style={{
                        backgroundImage:
                            "repeating-linear-gradient(135deg, rgba(255,255,255,0.6) 0px, rgba(255,255,255,0.6) 1px, transparent 1px, transparent 28px)",
                    }}
                />

                {/* Curved bottom separator */}
                <svg
                    className="pointer-events-none absolute bottom-0 left-0 w-full h-12 sm:h-16 text-[#F5F6FA] dark:text-[#0B0D14]"
                    viewBox="0 0 1440 80"
                    preserveAspectRatio="none"
                >
                    <path
                        fill="currentColor"
                        d="M0,48 C360,92 1080,0 1440,56 L1440,80 L0,80 Z"
                    />
                </svg>

                {/* Centered Brand Lockup */}
                <div className="relative z-10 flex flex-col items-center justify-center pt-6 sm:pt-12 px-4">
                    <Link to="/">
                        <img
                            src={LogoLight}
                            alt="Edunex"
                            className="h-16 w-auto object-contain drop-shadow-[0_4px_18px_rgba(0,0,0,0.28)]"
                        />
                    </Link>
                </div>
            </div>

            {/* Overlapping Sign-In Card */}
            <div className="relative z-20 flex-1 flex flex-col items-center justify-between sm:justify-start px-4 pb-5 sm:pb-10 -mt-20 sm:-mt-32">
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="w-full max-w-[440px]"
                >
                    <div className="rounded-2xl bg-white/90 dark:bg-[#14161F]/90 backdrop-blur-md border border-white/80 dark:border-slate-700/70 p-5 sm:p-9 shadow-[0_24px_60px_-15px_rgba(34,14,99,0.2)] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)]">
                        <div className="flex items-center gap-3.5 mb-5 sm:mb-7">
                            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-primary-500/15 dark:via-slate-900 dark:to-secondary-500/15 border border-primary-100 dark:border-primary-500/20 flex items-center justify-center text-primary-600 dark:text-primary-400 shrink-0">
                                <Icon icon="ph:sign-in-bold" className="text-2xl" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                                    Sign in
                                </h1>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                    Access your Edunex workspace
                                </p>
                            </div>
                        </div>

                        <LoginForm />
                    </div>

                    {/* Footer */}
                    <div className="mt-4 sm:mt-6 flex items-center justify-between px-2 text-xs text-slate-400">
                        <span>&copy; {new Date().getFullYear()} Edunex</span>
                        <div className="flex items-center gap-3">
                            <a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                                Privacy
                            </a>
                            <span>&middot;</span>
                            <a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                                Terms
                            </a>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default LoginPage;
