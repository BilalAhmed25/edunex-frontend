import React, { useEffect, useState } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import CertificateDesignerModal from "@/components/courses/CertificateDesignerModal";

const CertificateDesigner = () => {
    const [loading, setLoading] = useState(true);
    const [template, setTemplate] = useState(null);
    const [draft, setDraft] = useState(null);
    const [history, setHistory] = useState([]);

    const fetchTemplate = async () => {
        try {
            setLoading(true);
            const res = await get("/courses/certificates/template");
            const data = res?.data || res || {};
            setTemplate(data.template || null);
            setDraft(data.draft || null);
            setHistory(Array.isArray(data.history) ? data.history : []);
        } catch (err) {
            toast.error("Failed to load certificate template");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTemplate();
    }, []);

    const publishedAtStr = template?.publishedAt || template?.updatedAt || null;

    return (
        <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <PageHeader
                    icon="ph:certificate-duotone"
                    title="Certificate Designer"
                    description="Choose an international or custom page size, upload your certificate background, and position fields visually."
                />
                {!loading && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {draft && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30">
                                <Icon icon="ph:note-pencil-duotone" className="w-4 h-4" />
                                Unpublished Draft
                            </span>
                        )}
                        <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                                template?.backgroundUrl
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
                                    : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30"
                            }`}
                        >
                            <Icon
                                icon={template?.backgroundUrl ? "ph:check-circle-fill" : "ph:warning-circle-duotone"}
                                className="w-4 h-4"
                            />
                            {template?.backgroundUrl ? (
                                <span>
                                    Published{template.version ? ` v${template.version}` : ""}
                                    {publishedAtStr ? ` · ${moment(publishedAtStr).format("DD MMM YYYY, hh:mm A")}` : ""}
                                </span>
                            ) : (
                                "No Published Design"
                            )}
                        </span>
                    </div>
                )}
            </div>

            {loading ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
                    <Icon icon="ph:spinner-gap-bold" className="w-8 h-8 animate-spin text-primary-500" />
                    <span className="text-sm font-medium">Loading certificate studio...</span>
                </div>
            ) : (
                <CertificateDesignerModal
                    inline
                    initialTemplate={template}
                    initialDraft={draft}
                    onSaved={(savedTemplate, nextHistory) => {
                        setTemplate(savedTemplate);
                        setDraft(null);
                        if (Array.isArray(nextHistory)) setHistory(nextHistory);
                    }}
                    onDraftSaved={(savedDraft) => setDraft(savedDraft)}
                />
            )}

            {/* Published Design Version History */}
            {!loading && history.length > 0 && (
                <div className="rounded-2xl bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Icon icon="ph:clock-counter-clockwise-duotone" className="w-5 h-5 text-primary-500" />
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                Published Design Versions ({history.length})
                            </h4>
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            Certificates automatically use the published design matching their issue date.
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {history.map((item, idx) => {
                            const isActive =
                                template?.backgroundUrl &&
                                (item.publishedAt
                                    ? item.publishedAt === template.publishedAt
                                    : idx === 0);
                            const pubDate = item.publishedAt || item.updatedAt;
                            return (
                                <div
                                    key={item.publishedAt || item.version || idx}
                                    className={`rounded-xl border p-3 flex items-center gap-3 ${
                                        isActive
                                            ? "border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-500/5"
                                            : "border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#161820]"
                                    }`}
                                >
                                    {item.backgroundUrl ? (
                                        <img
                                            src={item.backgroundUrl}
                                            alt={`Design v${item.version || history.length - idx}`}
                                            className="w-16 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
                                        />
                                    ) : (
                                        <div className="w-16 h-12 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                                            <Icon icon="ph:certificate-duotone" className="w-6 h-6 text-slate-400" />
                                        </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                Version {item.version || history.length - idx}
                                            </span>
                                            {isActive && (
                                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                                                    Active
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                                            {pubDate ? moment(pubDate).format("DD MMM YYYY, hh:mm A") : "—"}
                                        </div>
                                        <div className="text-[10px] text-slate-400 mt-0.5">
                                            {Number(item.widthIn || 11.69).toFixed(2)}" × {Number(item.heightIn || 8.27).toFixed(2)}"
                                            {" · "}
                                            {item.orientation === "portrait" ? "Portrait" : "Landscape"}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default CertificateDesigner;
