import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import BrandLogo from "@/assets/images/logo/logo.png";

const TermsPage = () => {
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
                            Terms &amp; Conditions
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                            Effective Date: December 2026 &middot; Edunex Institutional Management Platform
                        </p>
                    </div>

                    <section className="space-y-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                            1. Authorized Institutional Access
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            Access to Edunex is granted exclusively to authorized administrators, faculty, staff, students, and guardians of registered educational institutions. Account credentials are personal and must not be shared with unauthorized individuals.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                            2. Acceptable Use &amp; Data Integrity
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            Users are responsible for maintaining the accuracy of academic records, attendance logs, fee vouchers, payroll entries, and student profiles entered under their role permissions. Misuse, unauthorized data extraction, or tampering with system records is strictly prohibited.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                            3. Role-Based Governance
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            Each institution&apos;s administrator manages user roles, permissions, and account status. Edunex reserves the right to suspend accounts that violate institutional policies or security standards.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                            4. Service Availability &amp; Updates
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            We continuously improve Edunex with feature updates, security patches, and scheduled maintenance. Institutions will be notified in advance of any planned downtime affecting core academic or billing operations.
                        </p>
                    </section>
                </div>
            </main>

            <footer className="py-5 text-center text-xs text-slate-400">
                Copyright &copy; {new Date().getFullYear()} Edunex. All rights reserved. &middot;{" "}
                <Link to="/privacy" className="text-primary-600 dark:text-primary-400 hover:underline">
                    Privacy Policy
                </Link>
            </footer>
        </div>
    );
};

export default TermsPage;
