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
    const [editorOpen, setEditorOpen] = useState(false);
    const [openedVersion, setOpenedVersion] = useState(null);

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

    const handleOpenVersion = (item, versionNum) => {
        setOpenedVersion({ ...item, _openedVersionNum: versionNum, _isDraft: false, _openedAt: Date.now() });
        setEditorOpen(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleOpenDraft = () => {
        if (!draft) return;
        setOpenedVersion({ ...draft, _isDraft: true, _openedAt: Date.now() });
        setEditorOpen(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleCreateNew = () => {
        setOpenedVersion({ _isNew: true, _openedAt: Date.now() });
        setEditorOpen(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleBackToGallery = () => {
        setEditorOpen(false);
        setOpenedVersion(null);
        fetchTemplate();
    };

    // Ensure active template is always represented in the published list even if created before history tracking
    const publishedCards =
        history.length > 0
            ? history
            : template?.backgroundUrl
                ? [template]
                : [];

    return (
        <div className={editorOpen ? "animate-fade-in" : "space-y-3 animate-fade-in"}>
            <PageHeader
                icon="ph:certificate-duotone"
                title="Certificate Designer"
                description="Manage published and drafted certificate designs, or open any version to customize its layout."
            />

            {loading ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
                    <Icon icon="ph:spinner-gap-bold" className="w-8 h-8 animate-spin text-primary-500" />
                    <span className="text-sm font-medium">Loading certificate designs...</span>
                </div>
            ) : editorOpen ? (
                <CertificateDesignerModal
                    inline
                    onBack={handleBackToGallery}
                    initialTemplate={template}
                    initialDraft={draft}
                    selectedVersion={openedVersion}
                    onSaved={(savedTemplate, nextHistory) => {
                        setTemplate(savedTemplate);
                        setDraft(null);
                        setOpenedVersion(null);
                        if (Array.isArray(nextHistory)) setHistory(nextHistory);
                    }}
                    onDraftSaved={(savedDraft) => setDraft(savedDraft)}
                />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {/* Create New Design Card */}
                    <button
                        type="button"
                        onClick={handleCreateNew}
                        className="group text-left rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-primary-500 dark:hover:border-primary-400 bg-white/70 dark:bg-[#14161F]/70 hover:bg-primary-50/30 dark:hover:bg-primary-500/5 transition-all flex flex-col items-center justify-center p-6 min-h-[210px] gap-2.5"
                    >
                        <div className="w-12 h-12 rounded-2xl bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                            <Icon icon="ph:plus-bold" className="w-6 h-6" />
                        </div>
                        <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                            New Certificate Design
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                            Start fresh with a custom background &amp; page size
                        </div>
                    </button>

                    {/* Unpublished Draft Card */}
                    {draft && (
                        <button
                            type="button"
                            onClick={handleOpenDraft}
                            className="group text-left rounded-2xl border border-sky-300 dark:border-sky-500/40 overflow-hidden bg-white dark:bg-[#14161F] transition-all hover:-translate-y-0.5 hover:shadow-md"
                        >
                            <div className="relative aspect-[16/11] w-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                                {draft.backgroundUrl ? (
                                    <img
                                        src={draft.backgroundUrl}
                                        alt="Unpublished Draft"
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Icon icon="ph:note-pencil-duotone" className="w-10 h-10 text-sky-400" />
                                    </div>
                                )}

                                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-sky-600/90 text-white backdrop-blur-md inline-flex items-center gap-1">
                                        <Icon icon="ph:note-pencil-bold" className="w-3 h-3" />
                                        Draft
                                    </span>
                                </div>

                                <div className="absolute inset-0 bg-slate-900/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <span className="px-3 py-1.5 rounded-xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-md text-xs font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5 shadow-lg">
                                        <Icon icon="ph:pencil-simple-bold" className="w-3.5 h-3.5 text-sky-600" />
                                        Resume Draft
                                    </span>
                                </div>
                            </div>

                            <div className="p-3">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                    Unpublished Draft
                                </div>
                                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                    <span className="truncate">
                                        {draft.updatedAt ? moment(draft.updatedAt).format("DD MMM YYYY, hh:mm A") : "Saved recently"}
                                    </span>
                                    <span className="text-slate-400 shrink-0 tabular-nums">
                                        {Number(draft.widthIn || 11.69).toFixed(2)}" × {Number(draft.heightIn || 8.27).toFixed(2)}"
                                    </span>
                                </div>
                            </div>
                        </button>
                    )}

                    {/* Published Design Version Cards */}
                    {publishedCards.map((item, idx) => {
                        const versionNum = item.version || publishedCards.length - idx;
                        const isActive =
                            template?.backgroundUrl &&
                            (item.publishedAt
                                ? item.publishedAt === template.publishedAt
                                : idx === 0);
                        const pubDate = item.publishedAt || item.updatedAt;
                        return (
                            <button
                                key={item.publishedAt || item.version || idx}
                                type="button"
                                onClick={() => handleOpenVersion(item, versionNum)}
                                className={`group text-left rounded-2xl border overflow-hidden bg-white dark:bg-[#14161F] transition-all hover:-translate-y-0.5 hover:shadow-md ${
                                    isActive
                                        ? "border-emerald-300 dark:border-emerald-500/40"
                                        : "border-slate-200/80 dark:border-slate-800 hover:border-primary-300"
                                }`}
                            >
                                <div className="relative aspect-[16/11] w-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                                    {item.backgroundUrl ? (
                                        <img
                                            src={item.backgroundUrl}
                                            alt={`Design v${versionNum}`}
                                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Icon icon="ph:certificate-duotone" className="w-10 h-10 text-slate-300" />
                                        </div>
                                    )}

                                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/75 text-white backdrop-blur-md">
                                            v{versionNum}
                                        </span>
                                        {isActive && (
                                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-500/90 text-white backdrop-blur-md">
                                                Published · Active
                                            </span>
                                        )}
                                    </div>

                                    <div className="absolute inset-0 bg-slate-900/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <span className="px-3 py-1.5 rounded-xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-md text-xs font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5 shadow-lg">
                                            <Icon icon="ph:arrow-square-out-bold" className="w-3.5 h-3.5 text-primary-600" />
                                            Open Design
                                        </span>
                                    </div>
                                </div>

                                <div className="p-3">
                                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                        Published Version {versionNum}
                                    </div>
                                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                        <span className="truncate">
                                            {pubDate ? moment(pubDate).format("DD MMM YYYY, hh:mm A") : "—"}
                                        </span>
                                        <span className="text-slate-400 shrink-0 tabular-nums">
                                            {Number(item.widthIn || 11.69).toFixed(2)}" × {Number(item.heightIn || 8.27).toFixed(2)}"
                                        </span>
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default CertificateDesigner;
