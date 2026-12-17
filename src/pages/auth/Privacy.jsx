import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import BrandLogo from "@/assets/images/logo/logo.png";

const PrivacyPage = () => {
    return (
        <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0B0D14] text-slate-800 dark:text-slate-200 flex flex-col">
            <header className="bg-white dark:bg-[#111111] border-b border-slate-200 dark:border-[#2f3336] px-6 py-4">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <Link to="/" className="flex items-center">
                        <img src={BrandLogo} alt="Edunex" className="h-9 w-auto object-contain" />
                    </Link>
                    <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        <Icon icon="ph:arrow-left-bold" className="w-4 h-4" />
                        <span>Back to Sign In</span>
                    </Link>
                </div>
            </header>

            <main className="flex-1 px-4 sm:px-6 py-10">
                <div className="max-w-3xl mx-auto bg-white dark:bg-[#111111] border border-slate-200 dark:border-[#2f3336] rounded-2xl p-6 sm:p-8 space-y-6">
                    <div className="border-b border-slate-200 dark:border-[#2f3336] pb-4">
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
                            Privacy Policy
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                            Effective Date: December 2026 &middot; Edunex Institutional Management Platform
                        </p>
                    </div>

                    <section className="space-y-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                            1. Information We Collect
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            Edunex stores only the academic, administrative, and contact data provided by your institution—such as student admission details, guardian contacts, staff profiles, attendance, academic grades, and fee records—solely to operate the school management workspace.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                            2. Data Isolation &amp; Security
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            All institutional records are strictly isolated per school/academy and protected with encrypted passwords, authenticated session tokens, and role-based access controls.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                            3. Communications &amp; Notifications
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            Email addresses and phone numbers are used only for institutional notifications, account security (such as password reset OTPs), fee vouchers, and official academic updates. We never sell or share institutional data with third-party advertisers.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                            4. Data Retention &amp; Inquiries
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            Institutions retain full ownership of their records. For data correction, export, or deletion requests, please contact your institution&apos;s administrator.
                        </p>
                    </section>
                </div>
            </main>

            <footer className="py-5 text-center text-xs text-slate-400">
                Copyright &copy; {new Date().getFullYear()} Edunex. All rights reserved. &middot;{" "}
                <Link to="/terms" className="text-primary-600 dark:text-primary-400 hover:underline">
                    Terms &amp; Conditions
                </Link>
            </footer>
        </div>
    );
};

export default PrivacyPage;
