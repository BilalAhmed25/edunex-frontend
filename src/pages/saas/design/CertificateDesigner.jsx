import React, { useEffect, useState } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import { get, put } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import CertificateDesignerModal from "@/components/courses/CertificateDesignerModal";

const normalizeCertClientStore = (data) => ({
    activeDesignId: data?.activeDesignId || null,
    designs: Array.isArray(data?.designs) ? data.designs : [],
    template: data?.template || null,
});

const CertificateDesigner = () => {
    const [loading, setLoading] = useState(true);
    const [activatingId, setActivatingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [store, setStore] = useState({
        activeDesignId: null,
        designs: [],
        template: null,
    });
    const [editorOpen, setEditorOpen] = useState(false);
    const [openedDesign, setOpenedDesign] = useState(null);

    const fetchTemplate = async () => {
        try {
            setLoading(true);
            const res = await get("/courses/certificates/template");
            const data = res?.data || res || {};
            setStore(normalizeCertClientStore(data));
        } catch (err) {
            toast.error("Failed to load certificate designs");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTemplate();
    }, []);

    const designs = store.designs || [];

    const handleOpenDesign = (designItem) => {
        setOpenedDesign({ ...designItem, _openedAt: Date.now() });
        setEditorOpen(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleCreateNew = () => {
        setOpenedDesign({ _isNew: true, _openedAt: Date.now() });
        setEditorOpen(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleBackToGallery = () => {
        setEditorOpen(false);
        setOpenedDesign(null);
        fetchTemplate();
    };

    const handleActivateDesign = async (e, designId) => {
        e.stopPropagation();
        if (activatingId) return;
        try {
            setActivatingId(designId);
            const res = await put("/courses/certificates/template/activate", { designId });
            const data = res?.data || res || {};
            if (data.store) {
                setStore(normalizeCertClientStore(data.store));
            }
            toast.success(data.message || "Active certificate design updated");
        } catch (err) {
            toast.error(err?.response?.data || "Failed to activate certificate design");
        } finally {
            setActivatingId(null);
        }
    };

    const handleDeleteDesign = async (e, designItem) => {
        e.stopPropagation();
        if (deletingId) return;
        if (!window.confirm(`Delete "${designItem.name || "Untitled Certificate"}" and all its versions?`)) {
            return;
        }
        try {
            setDeletingId(designItem.id);
            const res = await put("/courses/certificates/template", {
                designId: designItem.id,
                deleteDesign: true,
                template: null,
            });
            const data = res?.data || res || {};
            if (data.store) {
                setStore(normalizeCertClientStore(data.store));
            }
            toast.success(data.message || "Certificate design deleted");
        } catch (err) {
            toast.error(err?.response?.data || "Failed to delete certificate design");
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className={editorOpen ? "animate-fade-in" : "space-y-3 animate-fade-in"}>
            <PageHeader
                icon="ph:certificate-duotone"
                title="Certificate Designer"
                description="Create independent certificate designs, manage per-card version history, and choose the active design for issuing certificates."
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
                    design={openedDesign}
                    isActiveDesign={
                        Boolean(openedDesign?.id) &&
                        Boolean(openedDesign?.template?.backgroundUrl) &&
                        openedDesign.id === store.activeDesignId
                    }
                    defaultDesignName={`Certificate Design ${designs.length + 1}`}
                    onStoreUpdated={(nextStore) => {
                        setStore(normalizeCertClientStore(nextStore));
                    }}
                    onDeleted={(nextStore) => {
                        if (nextStore) setStore(normalizeCertClientStore(nextStore));
                        setEditorOpen(false);
                        setOpenedDesign(null);
                    }}
                />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {/* Create New Independent Certificate Design */}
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
                            Create a separate certificate with its own version history
                        </div>
                    </button>

                    {/* One Tile Per Independent Certificate Design (All previous versions nested inside) */}
                    {designs.map((designItem) => {
                        const isActive =
                            Boolean(designItem.template?.backgroundUrl) &&
                            designItem.id === store.activeDesignId;
                        const previewSource = designItem.template || designItem.draft;
                        const prevHistoryCount = Array.isArray(designItem.history)
                            ? designItem.history.filter(
                                  (h) =>
                                      h &&
                                      (!designItem.template ||
                                          (designItem.template.version
                                              ? Number(h.version) !== Number(designItem.template.version)
                                              : h.publishedAt !== designItem.template.publishedAt))
                              ).length
                            : 0;
                        const versionCount = designItem.template ? 1 + prevHistoryCount : prevHistoryCount;
                        const latestVerNum = designItem.template?.version || versionCount;
                        const displayDate =
                            designItem.template?.publishedAt ||
                            designItem.draft?.updatedAt ||
                            designItem.updatedAt;

                        return (
                            <div
                                key={designItem.id}
                                onClick={() => handleOpenDesign(designItem)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        handleOpenDesign(designItem);
                                    }
                                }}
                                className={`group cursor-pointer text-left rounded-2xl border overflow-hidden bg-white dark:bg-[#14161F] transition-all hover:-translate-y-0.5 hover:shadow-md ${
                                    isActive
                                        ? "border-emerald-300 dark:border-emerald-500/40"
                                        : designItem.draft && !designItem.template
                                            ? "border-sky-300 dark:border-sky-500/40"
                                            : "border-slate-200/80 dark:border-slate-800 hover:border-primary-300 dark:hover:border-primary-500/40"
                                }`}
                            >
                                <div className="relative aspect-[16/11] w-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                                    {previewSource?.backgroundUrl ? (
                                        <img
                                            src={previewSource.backgroundUrl}
                                            alt={designItem.name || "Certificate Design"}
                                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Icon icon="ph:certificate-duotone" className="w-10 h-10 text-slate-300" />
                                        </div>
                                    )}

                                    <div className="absolute top-2.5 left-2.5 z-20 flex flex-wrap items-center gap-1.5">
                                        {isActive && (
                                            <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide bg-emerald-500/75 text-white backdrop-blur-md border border-white/30 shadow-sm inline-flex items-center gap-1.5">
                                                <Icon icon="ph:check-circle-fill" className="w-3.5 h-3.5" />
                                                Active
                                            </span>
                                        )}
                                        {designItem.draft && (
                                            <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide bg-sky-500/75 text-white backdrop-blur-md border border-white/30 shadow-sm inline-flex items-center gap-1.5">
                                                <Icon icon="ph:note-pencil-bold" className="w-3.5 h-3.5" />
                                                Draft
                                            </span>
                                        )}
                                    </div>

                                    {!isActive && (
                                        <button
                                            type="button"
                                            onClick={(e) => handleDeleteDesign(e, designItem)}
                                            disabled={deletingId === designItem.id}
                                            title="Delete non-active design"
                                            className="absolute top-2.5 right-2.5 z-20 h-7 w-7 rounded-lg bg-white/85 dark:bg-slate-900/85 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/70 dark:border-rose-500/30 backdrop-blur-md inline-flex items-center justify-center shadow-sm transition-colors disabled:opacity-50"
                                        >
                                            <Icon icon="ph:trash-bold" className="w-3.5 h-3.5" />
                                        </button>
                                    )}

                                    <div className="absolute inset-0 z-10 bg-slate-900/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <span className="px-3 py-1.5 rounded-xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-md text-xs font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5 shadow-lg">
                                            <Icon icon="ph:pencil-simple-bold" className="w-3.5 h-3.5 text-primary-600" />
                                            Open Design
                                        </span>
                                    </div>
                                </div>

                                <div className="p-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                            {designItem.name || "Untitled Certificate"}
                                        </div>
                                        {designItem.template?.backgroundUrl && !isActive && (
                                            <button
                                                type="button"
                                                onClick={(e) => handleActivateDesign(e, designItem.id)}
                                                disabled={activatingId === designItem.id}
                                                className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-[10px] font-bold shrink-0 transition-colors"
                                            >
                                                {activatingId === designItem.id ? "..." : "Mark as Active"}
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                        <span className="truncate">
                                            {displayDate ? moment(displayDate).format("DD MMM YYYY, hh:mm A") : "Draft"}
                                        </span>
                                        <span className="text-slate-400 shrink-0 tabular-nums">
                                            {Number(previewSource?.widthIn || 11.69).toFixed(2)}" × {Number(previewSource?.heightIn || 8.27).toFixed(2)}"
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default CertificateDesigner;
