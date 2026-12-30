import React, { useEffect, useState } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import { get, put } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import IdCardDesignerCanvas from "@/components/design/IdCardDesignerCanvas";

const FOLDERS = [
    {
        id: "student",
        title: "Students",
        subtitle: "Student ID Cards",
        icon: "ph:student-duotone",
        accentText: "text-primary-600 dark:text-primary-400",
        accentBorder: "hover:border-primary-400 dark:hover:border-primary-500/60",
    },
    {
        id: "staff",
        title: "Staff",
        subtitle: "Staff ID Cards",
        icon: "ph:chalkboard-teacher-duotone",
        accentText: "text-emerald-600 dark:text-emerald-400",
        accentBorder: "hover:border-emerald-400 dark:hover:border-emerald-500/60",
    },
];

const DualSideThumb = ({
    frontUrl,
    frontOverlay,
    backUrl,
    backOverlay,
    fallbackIcon = "ph:identification-card-duotone",
}) => (
    <div className="w-full h-full grid grid-cols-2 gap-1.5 p-2.5 bg-slate-100 dark:bg-slate-900/90">
        {[
            { label: "Front", url: frontUrl, overlay: frontOverlay },
            { label: "Back", url: backUrl, overlay: backOverlay },
        ].map((side) => (
            <div
                key={side.label}
                className="relative rounded-lg overflow-hidden bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-center shadow-sm"
            >
                {side.url || side.overlay ? (
                    <div className="relative w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                        {side.url && (
                            <img
                                src={side.url}
                                alt={`${side.label} side`}
                                className="absolute inset-0 w-full h-full object-contain"
                            />
                        )}
                        {side.overlay && (
                            <img
                                src={side.overlay}
                                alt={`${side.label} overlay`}
                                className="absolute inset-0 w-full h-full object-contain z-10"
                            />
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center gap-1 text-slate-300 dark:text-slate-600 p-2">
                        <Icon icon={fallbackIcon} className="w-6 h-6" />
                        <span className="text-[9px] font-semibold uppercase tracking-wide">
                            No {side.label}
                        </span>
                    </div>
                )}
                <span className="absolute bottom-1 left-1 z-20 px-1.5 py-0.5 rounded bg-slate-900/65 text-white text-[9px] font-semibold backdrop-blur-sm">
                    {side.label}
                </span>
            </div>
        ))}
    </div>
);

const normalizeClientBucket = (raw) => {
    const designs = Array.isArray(raw?.designs) ? raw.designs : [];
    return {
        activeDesignId: raw?.activeDesignId || null,
        designs,
        template: raw?.template || null,
    };
};

const IdCardDesigner = () => {
    const [loading, setLoading] = useState(true);
    const [activatingId, setActivatingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [store, setStore] = useState({
        student: { activeDesignId: null, designs: [], template: null },
        staff: { activeDesignId: null, designs: [], template: null },
    });
    const [activeFolder, setActiveFolder] = useState(null); // null | "student" | "staff"
    const [editorOpen, setEditorOpen] = useState(false);
    const [openedDesign, setOpenedDesign] = useState(null);

    const fetchTemplates = async () => {
        try {
            setLoading(true);
            const res = await get("/design/id-cards/templates");
            const data = res?.data || res || {};
            setStore({
                student: normalizeClientBucket(data.student),
                staff: normalizeClientBucket(data.staff),
            });
        } catch (err) {
            toast.error("Failed to load ID card designs");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTemplates();
    }, []);

    const currentBucket = activeFolder ? store[activeFolder] : null;
    const currentFolderMeta = FOLDERS.find((f) => f.id === activeFolder) || null;
    const designs = currentBucket?.designs || [];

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

    const handleBackToFolderGallery = () => {
        setEditorOpen(false);
        setOpenedDesign(null);
        fetchTemplates();
    };

    const handleBackToFolders = () => {
        setEditorOpen(false);
        setOpenedDesign(null);
        setActiveFolder(null);
    };

    const handleActivateDesign = async (e, designId) => {
        e.stopPropagation();
        if (!activeFolder || activatingId) return;
        try {
            setActivatingId(designId);
            const res = await put(`/design/id-cards/templates/${activeFolder}/activate`, { designId });
            const data = res?.data || res || {};
            if (data.bucket) {
                setStore((prev) => ({
                    ...prev,
                    [activeFolder]: normalizeClientBucket(data.bucket),
                }));
            }
            toast.success(data.message || "Active ID card updated");
        } catch (err) {
            toast.error(err?.response?.data || "Failed to activate design");
        } finally {
            setActivatingId(null);
        }
    };

    const handleDeleteDesign = async (e, designItem) => {
        e.stopPropagation();
        if (!activeFolder || deletingId) return;
        if (!window.confirm(`Delete "${designItem.name || "Untitled ID Card"}" and all its versions?`)) {
            return;
        }
        try {
            setDeletingId(designItem.id);
            const res = await put(`/design/id-cards/templates/${activeFolder}`, {
                designId: designItem.id,
                deleteDesign: true,
                template: null,
            });
            const data = res?.data || res || {};
            if (data.bucket) {
                setStore((prev) => ({
                    ...prev,
                    [activeFolder]: normalizeClientBucket(data.bucket),
                }));
            }
            toast.success(data.message || "ID card design deleted");
        } catch (err) {
            toast.error(err?.response?.data || "Failed to delete design");
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className={editorOpen ? "animate-fade-in" : "space-y-4 animate-fade-in"}>
            <PageHeader
                icon="ph:identification-badge-duotone"
                title="ID Card Designer"
                description="Design front & back ID cards for Students and Staff with per-card version history and drafts."
            />

            {loading ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
                    <Icon icon="ph:spinner-gap-bold" className="w-8 h-8 animate-spin text-primary-500" />
                    <span className="text-sm font-medium">Loading ID card folders...</span>
                </div>
            ) : editorOpen && activeFolder ? (
                <IdCardDesignerCanvas
                    folderType={activeFolder}
                    onBack={handleBackToFolderGallery}
                    design={openedDesign}
                    isActiveDesign={
                        Boolean(openedDesign?.id) &&
                        Boolean(openedDesign?.template) &&
                        openedDesign.id === currentBucket?.activeDesignId
                    }
                    defaultDesignName={`${activeFolder === "staff" ? "Staff" : "Student"} ID Card ${designs.length + 1}`}
                    onBucketUpdated={(nextBucket) => {
                        setStore((prev) => ({
                            ...prev,
                            [activeFolder]: normalizeClientBucket(nextBucket),
                        }));
                    }}
                    onDeleted={(nextBucket) => {
                        if (nextBucket) {
                            setStore((prev) => ({
                                ...prev,
                                [activeFolder]: normalizeClientBucket(nextBucket),
                            }));
                        }
                        setEditorOpen(false);
                        setOpenedDesign(null);
                    }}
                />
            ) : !activeFolder ? (
                /* Level 1: Two Folders (Students & Staff) */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl">
                    {FOLDERS.map((folder) => {
                        const bucket = store[folder.id];
                        const folderDesigns = bucket.designs || [];
                        const activeDesign =
                            folderDesigns.find((d) => d.id === bucket.activeDesignId) ||
                            folderDesigns.find((d) => d.template) ||
                            null;
                        const activeTpl = activeDesign?.template || bucket.template;
                        const hasAnyDraft = folderDesigns.some((d) => Boolean(d.draft));
                        const latestDate = activeTpl?.publishedAt || activeTpl?.updatedAt;

                        return (
                            <button
                                key={folder.id}
                                type="button"
                                onClick={() => setActiveFolder(folder.id)}
                                className={`group text-left rounded-2xl border border-slate-200/80 dark:border-slate-800 ${folder.accentBorder} bg-white dark:bg-[#14161F] overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg`}
                            >
                                {/* Folder Preview Header */}
                                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-slate-200/70 dark:border-slate-800">
                                    {activeTpl?.front?.backgroundUrl || activeTpl?.front?.overlayUrl || activeTpl?.back?.backgroundUrl || activeTpl?.back?.overlayUrl ? (
                                        <DualSideThumb
                                            frontUrl={activeTpl?.front?.backgroundUrl}
                                            frontOverlay={activeTpl?.front?.overlayUrl}
                                            backUrl={activeTpl?.back?.backgroundUrl}
                                            backOverlay={activeTpl?.back?.overlayUrl}
                                            fallbackIcon={folder.icon}
                                        />
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-slate-50 dark:bg-slate-900/70">
                                            <Icon
                                                icon="ph:folder-duotone"
                                                className={`w-12 h-12 ${folder.accentText} group-hover:scale-105 transition-transform`}
                                            />
                                            <span className="text-xs font-medium text-slate-400">
                                                No published design yet
                                            </span>
                                        </div>
                                    )}

                                    {/* Top-left Draft Pill */}
                                    {hasAnyDraft && (
                                        <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5">
                                            <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide bg-sky-500/75 text-white backdrop-blur-md border border-white/30 shadow-sm inline-flex items-center gap-1.5">
                                                <Icon icon="ph:note-pencil-bold" className="w-3.5 h-3.5" />
                                                Draft
                                            </span>
                                        </div>
                                    )}

                                    {/* Top-right Design Count */}
                                    <div className="absolute top-2.5 right-2.5 z-20">
                                        <span className="px-3 py-1 rounded-lg text-xs font-bold bg-white/80 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 backdrop-blur-md border border-white/60 dark:border-slate-700 shadow-sm">
                                            {folderDesigns.length} {folderDesigns.length === 1 ? "Card" : "Cards"}
                                        </span>
                                    </div>
                                </div>

                                {/* Folder Info */}
                                <div className="p-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5">
                                            <Icon icon={folder.icon} className={`w-7 h-7 shrink-0 ${folder.accentText}`} />
                                            <div>
                                                <div className="text-sm font-bold text-slate-900 dark:text-white">
                                                    {folder.subtitle}
                                                </div>
                                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    {latestDate
                                                        ? `${activeDesign?.name || folder.subtitle} · v${activeTpl.version || 1} · ${moment(latestDate).format("DD MMM YYYY, hh:mm A")}`
                                                        : "Click to open folder & create design"}
                                                </div>
                                            </div>
                                        </div>
                                        <Icon
                                            icon="ph:caret-right-bold"
                                            className="w-4 h-4 text-slate-400 group-hover:text-primary-500 group-hover:translate-x-0.5 transition-all shrink-0"
                                        />
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>
            ) : (
                /* Level 2: Inside Selected Folder — One Tile Per Independent ID Card Design */
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Icon icon={currentFolderMeta?.icon} className={`w-6 h-6 shrink-0 ${currentFolderMeta?.accentText}`} />
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0 leading-tight">
                                    {currentFolderMeta?.subtitle}
                                </h3>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-0">
                                    {designs.length} {designs.length === 1 ? "design" : "designs"} · Open any card to view &amp; restore its version history
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleBackToFolders}
                            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors"
                        >
                            <Icon icon="ph:arrow-left-bold" className="w-4 h-4" />
                            <span>All Folders</span>
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {/* Create New Independent ID Card Design */}
                        <button
                            type="button"
                            onClick={handleCreateNew}
                            className="group text-left rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-primary-500 dark:hover:border-primary-400 bg-white/70 dark:bg-[#14161F]/70 hover:bg-primary-50/30 dark:hover:bg-primary-500/5 transition-all flex flex-col items-center justify-center p-6 min-h-[220px] gap-2.5"
                        >
                            <div className="w-12 h-12 rounded-2xl bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                                <Icon icon="ph:plus-bold" className="w-6 h-6" />
                            </div>
                            <div className="text-sm font-bold text-slate-800 dark:text-slate-100 text-center">
                                New {currentFolderMeta?.title === "Staff" ? "Staff" : "Student"} ID Card
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                                Create an independent front &amp; back card design
                            </div>
                        </button>

                        {/* One Tile Per Independent ID Card Design (All versions nested inside) */}
                        {designs.map((designItem) => {
                            const isActive =
                                Boolean(designItem.template) &&
                                designItem.id === currentBucket?.activeDesignId;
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
                                    className={`group cursor-pointer text-left rounded-2xl border overflow-hidden bg-white dark:bg-[#14161F] transition-all hover:-translate-y-0.5 hover:shadow-md ${isActive
                                        ? "border-emerald-300 dark:border-emerald-500/40"
                                        : designItem.draft && !designItem.template
                                            ? "border-sky-300 dark:border-sky-500/40"
                                            : "border-slate-200/80 dark:border-slate-800 hover:border-primary-300 dark:hover:border-primary-500/40"
                                        }`}
                                >
                                    <div className="relative aspect-[16/11] w-full overflow-hidden">
                                        <DualSideThumb
                                            frontUrl={previewSource?.front?.backgroundUrl}
                                            frontOverlay={previewSource?.front?.overlayUrl}
                                            backUrl={previewSource?.back?.backgroundUrl}
                                            backOverlay={previewSource?.back?.overlayUrl}
                                            fallbackIcon={currentFolderMeta?.icon}
                                        />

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
                                                {designItem.name || "Untitled ID Card"}
                                            </div>
                                            {designItem.template && !isActive && (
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
                                                {displayDate
                                                    ? moment(displayDate).format("DD MMM YYYY, hh:mm A")
                                                    : "Draft"}
                                            </span>
                                            <span className="text-slate-400 shrink-0 tabular-nums">
                                                {Number(previewSource?.widthIn || 2.125).toFixed(2)}" × {Number(previewSource?.heightIn || 3.375).toFixed(2)}"
                                            </span>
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

export default IdCardDesigner;
