import React, { useEffect, useState } from "react";
import moment from "moment";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import SkeletonTable from "@/components/skeleton/Table";
import { useParentPortal, ChildSwitcher } from "@/context/ParentPortalContext";
import CourseCertificateView from "@/components/courses/CourseCertificateView";

const ParentCertificates = () => {
    const { selectedChild } = useParentPortal();
    const [loading, setLoading] = useState(false);
    const [school, setSchool] = useState(null);
    const [certificates, setCertificates] = useState([]);
    const [activeCert, setActiveCert] = useState(null);

    useEffect(() => {
        if (!selectedChild?.ID) return;
        setLoading(true);
        get(`/parent/child/${selectedChild.ID}/certificates`)
            .then((res) => {
                const data = res?.data || res || {};
                setSchool(data.school || null);
                setCertificates(Array.isArray(data.certificates) ? data.certificates : []);
            })
            .catch(() => setCertificates([]))
            .finally(() => setLoading(false));
    }, [selectedChild?.ID]);

    return (
        <div className="space-y-6 animate-fade-in">
            <PageHeader
                icon="ph:certificate-duotone"
                title="Child Certificates"
                description="View and print published training & course completion certificates for your child."
            />

            <ChildSwitcher />

            {loading ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4">
                    <SkeletonTable count={4} />
                </div>
            ) : certificates.length === 0 ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-10 text-center">
                    <Icon icon="ph:certificate-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        No Certificates Published Yet
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                        Published course certificates for{" "}
                        {selectedChild ? `${selectedChild.FirstName} ${selectedChild.LastName}` : "your child"} will appear here.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {certificates.map((cert) => (
                        <div
                            key={cert.ID}
                            className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-primary-300 dark:hover:border-primary-500/40 transition-colors"
                        >
                            <div className="space-y-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-amber-500/15 to-indigo-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                            <Icon icon="ph:certificate-duotone" className="w-7 h-7" />
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="text-base font-bold text-slate-900 dark:text-white truncate mb-0">
                                                {cert.CourseTitle}
                                            </h4>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 mt-0.5">
                                                {cert.BatchName}
                                                {cert.CourseDuration ? ` • ${cert.CourseDuration}` : ""}
                                            </p>
                                        </div>
                                    </div>
                                    {cert.Grade && (
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 shrink-0">
                                            {cert.Grade}
                                        </span>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50/80 dark:bg-slate-900/50 rounded-xl p-3">
                                    <div>
                                        <div className="text-slate-400">Certificate #</div>
                                        <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                                            {cert.CertificateNumber}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-slate-400">Issue Date</div>
                                        <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                                            {cert.IssueDate ? moment(cert.IssueDate).format("DD MMM YYYY") : "—"}
                                        </div>
                                    </div>
                                </div>

                                {cert.Remarks && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400 italic mb-0">
                                        &ldquo;{cert.Remarks}&rdquo;
                                    </p>
                                )}
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                                <span className="text-[11px] text-slate-400">
                                    Published by {cert.PublishedByName || "Institute"}
                                </span>
                                <Button
                                    text="View & Print"
                                    icon="ph:printer-bold"
                                    className="btn-primary py-2 px-3.5 text-xs"
                                    onClick={() => setActiveCert(cert)}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <CourseCertificateView
                isOpen={Boolean(activeCert)}
                onClose={() => setActiveCert(null)}
                certificate={activeCert}
                school={school}
            />
        </div>
    );
};

export default ParentCertificates;
