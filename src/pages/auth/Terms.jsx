import React from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import BrandLogo from "@/assets/images/logo/logo.png";
import BrandLogoLight from "@/assets/images/logo/logo-light.png";
import useDarkMode from "@/hooks/useDarkMode";

const TermsPage = () => {
    const [isDark] = useDarkMode();

    const handleShare = async () => {
        const shareUrl = window.location.href;
        if (navigator.share) {
            try {
                await navigator.share({
                    title: "Edunex - Terms & Conditions",
                    url: shareUrl,
                });
                return;
            } catch {
                // fallback to clipboard if share is cancelled/unsupported
            }
        }
        try {
            await navigator.clipboard.writeText(shareUrl);
            toast.success("Link copied to clipboard");
        } catch {
            toast.error("Unable to copy link");
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-[#faf8ff] via-white to-[#f0f9ff] dark:from-[#111111] dark:via-[#111111] dark:to-[#131620] text-slate-800 dark:text-slate-200 flex flex-col">
            <header className="sticky top-0 z-30 w-full bg-white/70 dark:bg-[#111111]/70 backdrop-blur-md border-b border-slate-200/70 dark:border-[#2f3336] px-6 sm:px-10 py-2.5">
                <div className="w-full flex items-center justify-between">
                    <Link to="/" className="flex items-center">
                        <img
                            src={isDark ? BrandLogoLight : BrandLogo}
                            alt="Edunex"
                            className="h-12 w-auto object-contain"
                        />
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

            <main className="flex-1 w-full px-6 sm:px-10 py-8">
                <div className="w-full space-y-6">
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

                    <div className="pt-4 border-t border-slate-200/70 dark:border-[#2f3336] flex flex-wrap items-center gap-3 print:hidden">
                        <Button
                            text="Share"
                            icon="ph:share-network"
                            className="btn-outline-primary"
                            onClick={handleShare}
                        />
                        <Button
                            text="Print"
                            icon="ph:printer"
                            className="btn-primary"
                            onClick={handlePrint}
                        />
                    </div>
                </div>
            </main>

            <footer className="w-full px-6 sm:px-10 py-3 border-t border-slate-200/70 dark:border-[#24272c] text-center text-xs text-slate-500 dark:text-slate-400">
                Copyright &copy; {new Date().getFullYear()} Edunex. All rights reserved. &middot;{" "}
                <Link to="/privacy" className="text-primary-600 dark:text-primary-400 hover:underline">
                    Privacy Policy
                </Link>
            </footer>
        </div>
    );
};

export default TermsPage;
