import React, { useEffect, useMemo, useRef, useState } from "react";
import moment from "moment";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "react-toastify";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { put } from "@/lib/apiClient";

// Canonical 96 DPI helper (1 CSS inch = 96px)
export const CERT_DPI = 96;
export const CERT_STAGE_W = 1123;
export const CERT_STAGE_H = 794;

// International page sizes (portrait base dimensions in inches)
export const PAGE_SIZE_PRESETS = [
    { id: "a4", label: "A4 (210 × 297 mm)", shortW: 8.27, longH: 11.69 },
    { id: "letter", label: "US Letter (8.5 × 11 in)", shortW: 8.5, longH: 11.0 },
    { id: "legal", label: "US Legal (8.5 × 14 in)", shortW: 8.5, longH: 14.0 },
    { id: "a5", label: "A5 (148 × 210 mm)", shortW: 5.83, longH: 8.27 },
    { id: "a3", label: "A3 (297 × 420 mm)", shortW: 11.69, longH: 16.54 },
    { id: "b5", label: "B5 ISO (176 × 250 mm)", shortW: 6.93, longH: 9.84 },
    { id: "custom", label: "Custom Size (Inches)", shortW: 8.5, longH: 11.0 },
];

const getPresetDims = (sizeId, orient) => {
    const preset = PAGE_SIZE_PRESETS.find((p) => p.id === sizeId) || PAGE_SIZE_PRESETS[0];
    return orient === "portrait"
        ? { widthIn: preset.shortW, heightIn: preset.longH }
        : { widthIn: preset.longH, heightIn: preset.shortW };
};

export const DEFAULT_CERT_FIELDS = [
    {
        key: "studentName",
        label: "Student Name",
        sample: "Ayesha Siddiqui",
        enabled: true,
        x: 50,
        y: 44,
        fontSize: 42,
        color: "#1e1b4b",
        fontWeight: "700",
        fontFamily: "Georgia, serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
    {
        key: "relationAndFather",
        label: "Son/Daughter of + Father",
        sample: "Daughter of Muhammad Tariq",
        enabled: true,
        x: 50,
        y: 51.5,
        fontSize: 19,
        color: "#334155",
        fontWeight: "500",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
    {
        key: "fatherName",
        label: "Father's Name Only",
        sample: "Muhammad Tariq",
        enabled: false,
        x: 50,
        y: 52,
        fontSize: 19,
        color: "#334155",
        fontWeight: "600",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
    {
        key: "courseTitle",
        label: "Course Title",
        sample: "Advance CIT",
        enabled: true,
        x: 50,
        y: 61,
        fontSize: 28,
        color: "#3730a3",
        fontWeight: "700",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
    {
        key: "courseCode",
        label: "Course Code",
        sample: "CIT-101",
        enabled: false,
        x: 50,
        y: 65.5,
        fontSize: 14,
        color: "#64748b",
        fontWeight: "600",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: true,
        italic: false,
    },
    {
        key: "batchName",
        label: "Batch Name",
        sample: "Batch: AN-CIT-B1",
        enabled: true,
        x: 36,
        y: 68,
        fontSize: 14,
        color: "#475569",
        fontWeight: "600",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
    {
        key: "sessionDates",
        label: "Session Dates",
        sample: "01 Aug 2026 — 30 Oct 2026",
        enabled: true,
        x: 64,
        y: 68,
        fontSize: 14,
        color: "#475569",
        fontWeight: "600",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
    {
        key: "courseDuration",
        label: "Course Duration",
        sample: "Duration: 3 Months",
        enabled: false,
        x: 50,
        y: 71.5,
        fontSize: 14,
        color: "#475569",
        fontWeight: "500",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
    {
        key: "grade",
        label: "Grade / Distinction",
        sample: "Grade: A+ (Distinction)",
        enabled: true,
        x: 50,
        y: 73,
        fontSize: 15,
        color: "#b45309",
        fontWeight: "700",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
    {
        key: "remarks",
        label: "Remarks / Citation",
        sample: "Awarded for outstanding performance and dedication",
        enabled: false,
        x: 50,
        y: 77,
        fontSize: 13,
        color: "#475569",
        fontWeight: "400",
        fontFamily: "Georgia, serif",
        align: "center",
        uppercase: false,
        italic: true,
    },
    {
        key: "certificateNumber",
        label: "Certificate Number",
        sample: "CERT-2026-000001",
        enabled: true,
        x: 16,
        y: 12,
        fontSize: 13,
        color: "#475569",
        fontWeight: "600",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "left",
        uppercase: true,
        italic: false,
    },
    {
        key: "issueDate",
        label: "Issue Date",
        sample: "29 December 2026",
        enabled: true,
        x: 84,
        y: 12,
        fontSize: 13,
        color: "#475569",
        fontWeight: "600",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "right",
        uppercase: false,
        italic: false,
    },
    {
        key: "instructorName",
        label: "Course Instructor",
        sample: "Anshrah Feroz",
        enabled: true,
        x: 22,
        y: 86,
        fontSize: 15,
        color: "#1e293b",
        fontWeight: "600",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
    {
        key: "authorizedSignatory",
        label: "Authorized Signatory",
        sample: "Mohammad Umar Farooq",
        enabled: true,
        x: 78,
        y: 86,
        fontSize: 15,
        color: "#1e293b",
        fontWeight: "600",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
    {
        key: "qrCode",
        label: "Verification QR Code",
        sample: "QR",
        enabled: true,
        x: 50,
        y: 85,
        fontSize: 14,
        qrSize: 96,
        color: "#1e1b4b",
        fontWeight: "600",
        fontFamily: "'Google Sans Flex', sans-serif",
        align: "center",
        uppercase: false,
        italic: false,
    },
];

const FONT_FAMILIES = [
    { label: "Georgia (Classic Serif)", value: "Georgia, serif" },
    { label: "Google Sans (Modern)", value: "'Google Sans Flex', system-ui, sans-serif" },
    { label: "Times New Roman", value: "'Times New Roman', Times, serif" },
    { label: "Garamond / Palatino", value: "'Palatino Linotype', 'Book Antiqua', Palatino, serif" },
    { label: "Monospace", value: "'Courier New', Courier, monospace" },
];

const QUICK_COLORS = [
    "#1e1b4b",
    "#0f172a",
    "#334155",
    "#3730a3",
    "#b45309",
    "#92400e",
    "#065f46",
    "#991b1b",
    "#ffffff",
];

const mergeWithDefaultFields = (savedFields) => {
    if (!Array.isArray(savedFields) || savedFields.length === 0) {
        return DEFAULT_CERT_FIELDS.map((f) => ({ ...f }));
    }
    const savedMap = new Map(savedFields.map((f) => [f.key, f]));
    return DEFAULT_CERT_FIELDS.map((def) => {
        const match = savedMap.get(def.key);
        return match ? { ...def, ...match } : { ...def, enabled: false };
    });
};

const buildNormalizedPayload = ({ backgroundUrl, pageSize, widthIn, heightIn, fields }) => {
    const safeW = Math.max(2, Math.min(36, Number(widthIn) || 11.69));
    const safeH = Math.max(2, Math.min(36, Number(heightIn) || 8.27));
    const finalW = Number(safeW.toFixed(2));
    const finalH = Number(safeH.toFixed(2));
    return {
        backgroundUrl: backgroundUrl || null,
        pageSize: pageSize || "a4",
        orientation: finalW >= finalH ? "landscape" : "portrait",
        widthIn: finalW,
        heightIn: finalH,
        fields: (fields || []).map(({ sample, ...rest }) => rest),
    };
};

const CertificateDesignerModal = ({
    isOpen = false,
    onClose,
    initialTemplate,
    initialDraft = null,
    onSaved,
    onDraftSaved,
    inline = false,
}) => {
    const active = inline || isOpen;
    const [backgroundUrl, setBackgroundUrl] = useState(null);
    const [pageSize, setPageSize] = useState("a4");
    const [orientation, setOrientation] = useState("landscape");
    const [widthIn, setWidthIn] = useState(11.69);
    const [heightIn, setHeightIn] = useState(8.27);
    const [fields, setFields] = useState(() => DEFAULT_CERT_FIELDS.map((f) => ({ ...f })));
    const [selectedKey, setSelectedKey] = useState("studentName");
    const [saving, setSaving] = useState(false);
    const [savingDraft, setSavingDraft] = useState(false);
    const [discardingDraft, setDiscardingDraft] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [showCenterGuide, setShowCenterGuide] = useState(false);
    const [hasDraft, setHasDraft] = useState(Boolean(initialDraft));
    const [lastDraftSavedAt, setLastDraftSavedAt] = useState(initialDraft?.updatedAt || null);

    const fileInputRef = useRef(null);
    const stageWrapRef = useRef(null);
    const stageRef = useRef(null);
    const dragRef = useRef(null);
    const hasHydratedRef = useRef(false);
    const lastSavedSnapshotRef = useRef("");
    const [stageScale, setStageScale] = useState(0.65);
    const [zoomMode, setZoomMode] = useState("fit");

    const safeWidthIn = Math.max(2, Math.min(36, Number(widthIn) || 11.69));
    const safeHeightIn = Math.max(2, Math.min(36, Number(heightIn) || 8.27));
    const stageW = Math.round(safeWidthIn * CERT_DPI);
    const stageH = Math.round(safeHeightIn * CERT_DPI);
    const effectiveScale = zoomMode === "fit" ? stageScale : Number(zoomMode);
    const zoomPercent = Math.round(effectiveScale * 100);

    const handleZoomStep = (delta) => {
        const base = zoomMode === "fit" ? stageScale : Number(zoomMode);
        const next = Math.max(0.25, Math.min(2, Math.round((base + delta) * 20) / 20));
        setZoomMode(next);
    };

    const hydrateFromSource = (source, isDraftSource) => {
        const bg = source?.backgroundUrl || null;
        const initSize = source?.pageSize || "a4";
        const initOrient = source?.orientation || "landscape";
        const defaultDims = getPresetDims(initSize, initOrient);
        const initW = Number(source?.widthIn) > 0 ? Number(source.widthIn) : defaultDims.widthIn;
        const initH = Number(source?.heightIn) > 0 ? Number(source.heightIn) : defaultDims.heightIn;
        const merged = mergeWithDefaultFields(source?.fields);

        setBackgroundUrl(bg);
        setPageSize(initSize);
        setOrientation(initOrient);
        setWidthIn(initW);
        setHeightIn(initH);
        setFields(merged);
        const firstEnabled = merged.find((f) => f.enabled);
        setSelectedKey(firstEnabled ? firstEnabled.key : "studentName");
        setHasDraft(Boolean(isDraftSource));
        setLastDraftSavedAt(isDraftSource ? source?.updatedAt || null : null);

        lastSavedSnapshotRef.current = JSON.stringify(
            buildNormalizedPayload({
                backgroundUrl: bg,
                pageSize: initSize,
                widthIn: initW,
                heightIn: initH,
                fields: merged,
            })
        );
        hasHydratedRef.current = true;
    };

    useEffect(() => {
        if (!active) {
            hasHydratedRef.current = false;
            return;
        }
        if (hasHydratedRef.current) return;
        const source = initialDraft || initialTemplate || null;
        hydrateFromSource(source, Boolean(initialDraft));
    }, [active, initialDraft, initialTemplate]);

    const currentPayload = useMemo(
        () => buildNormalizedPayload({ backgroundUrl, pageSize, widthIn, heightIn, fields }),
        [backgroundUrl, pageSize, widthIn, heightIn, fields]
    );
    const currentSerialized = useMemo(() => JSON.stringify(currentPayload), [currentPayload]);
    const isDirty = hasHydratedRef.current && currentSerialized !== lastSavedSnapshotRef.current;

    useEffect(() => {
        if (!active) return;
        const el = stageWrapRef.current;
        if (!el) return;
        const updateScale = () => {
            const w = el.clientWidth;
            if (w > 0) {
                const maxStagePreviewH = 680;
                const scaleByW = w / stageW;
                const scaleByH = maxStagePreviewH / stageH;
                setStageScale(Math.min(1, scaleByW, scaleByH));
            }
        };
        updateScale();
        const ro = new ResizeObserver(updateScale);
        ro.observe(el);
        return () => ro.disconnect();
    }, [active, stageW, stageH]);

    const handlePageSizeChange = (nextSize) => {
        setPageSize(nextSize);
        if (nextSize !== "custom") {
            const dims = getPresetDims(nextSize, orientation);
            setWidthIn(dims.widthIn);
            setHeightIn(dims.heightIn);
        }
    };

    const handleOrientationChange = (nextOrient) => {
        setOrientation(nextOrient);
        if (pageSize !== "custom") {
            const dims = getPresetDims(pageSize, nextOrient);
            setWidthIn(dims.widthIn);
            setHeightIn(dims.heightIn);
        } else {
            const w = Number(widthIn) || 11.69;
            const h = Number(heightIn) || 8.27;
            const shouldSwap = (nextOrient === "landscape" && w < h) || (nextOrient === "portrait" && w > h);
            if (shouldSwap) {
                setWidthIn(h);
                setHeightIn(w);
            }
        }
    };

    const selectedField = fields.find((f) => f.key === selectedKey) || fields[0];

    const updateField = (key, patch) => {
        setFields((prev) => prev.map((f) => (f.key === key ? { ...f, ...patch } : f)));
    };

    const handleBackgroundUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            toast.error("Please select a valid image file (PNG, JPG, or WebP).");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            setBackgroundUrl(reader.result);
        };
        reader.readAsDataURL(file);
        e.target.value = "";
    };

    const handleFieldPointerDown = (e, field) => {
        e.preventDefault();
        e.stopPropagation();
        setSelectedKey(field.key);
        const rect = stageRef.current?.getBoundingClientRect();
        if (!rect) return;
        dragRef.current = {
            key: field.key,
            startClientX: e.clientX,
            startClientY: e.clientY,
            origX: Number(field.x),
            origY: Number(field.y),
            rectW: rect.width,
            rectH: rect.height,
        };
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handleFieldPointerMove = (e) => {
        if (!dragRef.current) return;
        const { key, startClientX, startClientY, origX, origY, rectW, rectH } = dragRef.current;
        const dxPct = ((e.clientX - startClientX) / rectW) * 100;
        const dyPct = ((e.clientY - startClientY) / rectH) * 100;
        let nextX = Math.max(0, Math.min(100, origX + dxPct));
        const nextY = Math.max(0, Math.min(100, origY + dyPct));

        // Magnetic center snap when within 1% of horizontal center
        if (Math.abs(nextX - 50) < 1) {
            nextX = 50;
            setShowCenterGuide(true);
        } else {
            setShowCenterGuide(false);
        }

        updateField(key, {
            x: Math.round(nextX * 10) / 10,
            y: Math.round(nextY * 10) / 10,
        });
    };

    const handleFieldPointerUp = () => {
        dragRef.current = null;
        setShowCenterGuide(false);
    };

    const handleSaveDraft = async ({ silent = false } = {}) => {
        if (saving || savingDraft || resetting || discardingDraft) return;
        if (silent && currentSerialized === lastSavedSnapshotRef.current) return;
        const payloadToSave = currentPayload;
        const serializedAtStart = currentSerialized;
        try {
            setSavingDraft(true);
            const res = await put("/courses/certificates/template/draft", { draft: payloadToSave });
            const savedDraft = res?.data?.draft || null;
            if (savedDraft) {
                const normalizedSaved = buildNormalizedPayload({
                    backgroundUrl: savedDraft.backgroundUrl,
                    pageSize: savedDraft.pageSize,
                    widthIn: savedDraft.widthIn,
                    heightIn: savedDraft.heightIn,
                    fields: mergeWithDefaultFields(savedDraft.fields),
                });
                // Update lastSavedSnapshotRef so autosave won't re-trigger if no further changes happened
                lastSavedSnapshotRef.current = JSON.stringify(normalizedSaved);
                // If user uploaded a new base64 image, swap to permanent Cloudinary URL so future autosaves stay fast
                if (
                    savedDraft.backgroundUrl &&
                    savedDraft.backgroundUrl !== payloadToSave.backgroundUrl &&
                    serializedAtStart === currentSerialized
                ) {
                    setBackgroundUrl(savedDraft.backgroundUrl);
                }
                setHasDraft(true);
                setLastDraftSavedAt(savedDraft.updatedAt || new Date().toISOString());
                onDraftSaved?.(savedDraft);
            }
            if (!silent) {
                toast.success("Draft saved");
            }
        } catch (err) {
            if (!silent) {
                toast.error(err?.response?.data || "Failed to save draft");
            }
        } finally {
            setSavingDraft(false);
        }
    };

    // 5-second debounced autosave — only runs when there are actual unsaved changes
    useEffect(() => {
        if (!active || !hasHydratedRef.current || !isDirty || saving || savingDraft || resetting || discardingDraft) {
            return;
        }
        const timer = setTimeout(() => {
            handleSaveDraft({ silent: true });
        }, 5000);
        return () => clearTimeout(timer);
    }, [active, isDirty, currentSerialized, saving, savingDraft, resetting, discardingDraft]);

    const handleDiscardDraft = async () => {
        if (!window.confirm("Discard the unpublished draft and revert to the last published certificate design?")) {
            return;
        }
        try {
            setDiscardingDraft(true);
            await put("/courses/certificates/template/draft", { draft: null });
            toast.success("Draft discarded");
            onDraftSaved?.(null);
            hydrateFromSource(initialTemplate || null, false);
        } catch (err) {
            toast.error("Failed to discard draft");
        } finally {
            setDiscardingDraft(false);
        }
    };

    const handleSave = async () => {
        if (!backgroundUrl) {
            toast.warning("Please upload a certificate background image before publishing.");
            return;
        }
        try {
            setSaving(true);
            const res = await put("/courses/certificates/template", { template: currentPayload });
            const publishedTemplate = res?.data?.template || null;
            const nextHistory = Array.isArray(res?.data?.history) ? res.data.history : undefined;
            if (publishedTemplate) {
                const normalizedPublished = buildNormalizedPayload({
                    backgroundUrl: publishedTemplate.backgroundUrl,
                    pageSize: publishedTemplate.pageSize,
                    widthIn: publishedTemplate.widthIn,
                    heightIn: publishedTemplate.heightIn,
                    fields: mergeWithDefaultFields(publishedTemplate.fields),
                });
                lastSavedSnapshotRef.current = JSON.stringify(normalizedPublished);
                if (publishedTemplate.backgroundUrl && publishedTemplate.backgroundUrl !== backgroundUrl) {
                    setBackgroundUrl(publishedTemplate.backgroundUrl);
                }
            }
            setHasDraft(false);
            setLastDraftSavedAt(null);
            toast.success(res?.data?.message || "Certificate design published!");
            onSaved?.(publishedTemplate, nextHistory);
            onDraftSaved?.(null);
            onClose?.();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to publish certificate design");
        } finally {
            setSaving(false);
        }
    };

    const handleResetToDefault = async () => {
        if (!window.confirm("Clear the active certificate design? Publishing new certificates will be paused until a new design is saved. Already published certificates will keep their saved design.")) {
            return;
        }
        try {
            setResetting(true);
            await put("/courses/certificates/template", { template: null });
            toast.success("Certificate design cleared. Save a new design before issuing future certificates.");
            onSaved?.(null);
            onDraftSaved?.(null);
            hydrateFromSource(null, false);
            onClose?.();
        } catch (err) {
            toast.error("Failed to clear certificate design");
        } finally {
            setResetting(false);
        }
    };

    const getTransformForAlign = (align) => {
        if (align === "left") return "translate(0%, -50%)";
        if (align === "right") return "translate(-100%, -50%)";
        return "translate(-50%, -50%)";
    };

    const workspaceContent = (
            <div className="space-y-4">
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleBackgroundUpload}
                    className="hidden"
                />

                {/* Page Size, Orientation & Background Controls */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2">
                            <Icon icon="ph:ruler-duotone" className="w-4 h-4 text-primary-500 shrink-0" />
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                Page Size
                            </span>
                            <select
                                value={pageSize}
                                onChange={(e) => handlePageSizeChange(e.target.value)}
                                className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                            >
                                {PAGE_SIZE_PRESETS.map((preset) => (
                                    <option key={preset.id} value={preset.id}>
                                        {preset.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Orientation Toggle */}
                        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-0.5">
                            {[
                                { id: "landscape", label: "Landscape", icon: "ph:rectangle-bold" },
                                { id: "portrait", label: "Portrait", icon: "ph:device-tablet-bold" },
                            ].map((o) => {
                                const isActive =
                                    pageSize === "custom"
                                        ? (o.id === "landscape" ? safeWidthIn >= safeHeightIn : safeHeightIn > safeWidthIn)
                                        : orientation === o.id;
                                return (
                                    <button
                                        key={o.id}
                                        type="button"
                                        onClick={() => handleOrientationChange(o.id)}
                                        className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                                            isActive
                                                ? "bg-primary-600 text-white shadow-sm"
                                                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                                        }`}
                                    >
                                        <Icon icon={o.icon} className="w-3.5 h-3.5" />
                                        <span>{o.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Custom Dimensions (in Inches) */}
                        {pageSize === "custom" && (
                            <div className="flex flex-wrap items-center gap-2">
                                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                                    <span className="font-medium">W (in)</span>
                                    <input
                                        type="number"
                                        min="2"
                                        max="36"
                                        step="0.01"
                                        value={widthIn}
                                        onChange={(e) => setWidthIn(e.target.value)}
                                        className="w-20 h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                    />
                                </label>
                                <span className="text-xs text-slate-400">×</span>
                                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                                    <span className="font-medium">H (in)</span>
                                    <input
                                        type="number"
                                        min="2"
                                        max="36"
                                        step="0.01"
                                        value={heightIn}
                                        onChange={(e) => setHeightIn(e.target.value)}
                                        className="w-20 h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                    />
                                </label>
                            </div>
                        )}

                        {/* Page Zoom Controls */}
                        <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-0.5 h-9">
                            <button
                                type="button"
                                onClick={() => handleZoomStep(-0.15)}
                                disabled={effectiveScale <= 0.25}
                                title="Zoom Out"
                                className="h-8 w-8 rounded-md inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                            >
                                <Icon icon="ph:magnifying-glass-minus-bold" className="w-4 h-4" />
                            </button>
                            <select
                                value={
                                    zoomMode === "fit"
                                        ? "fit"
                                        : [0.5, 0.75, 1, 1.25, 1.5, 2].includes(Number(zoomMode))
                                            ? String(zoomMode)
                                            : "custom-zoom"
                                }
                                onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === "fit") setZoomMode("fit");
                                    else if (val !== "custom-zoom") setZoomMode(Number(val));
                                }}
                                aria-label="Page Zoom"
                                className="h-8 px-1.5 bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer tabular-nums"
                            >
                                <option value="fit">Fit ({Math.round(stageScale * 100)}%)</option>
                                {zoomMode !== "fit" && ![0.5, 0.75, 1, 1.25, 1.5, 2].includes(Number(zoomMode)) && (
                                    <option value="custom-zoom">{zoomPercent}%</option>
                                )}
                                <option value="0.5">50%</option>
                                <option value="0.75">75%</option>
                                <option value="1">100%</option>
                                <option value="1.25">125%</option>
                                <option value="1.5">150%</option>
                                <option value="2">200%</option>
                            </select>
                            <button
                                type="button"
                                onClick={() => handleZoomStep(0.15)}
                                disabled={effectiveScale >= 2}
                                title="Zoom In"
                                className="h-8 w-8 rounded-md inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                            >
                                <Icon icon="ph:magnifying-glass-plus-bold" className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="h-9 px-3.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                            <Icon icon="ph:upload-simple-bold" className="w-4 h-4" />
                            <span>{backgroundUrl ? "Change Background" : "Upload Background"}</span>
                        </button>
                        {initialTemplate?.backgroundUrl && (
                            <button
                                type="button"
                                onClick={handleResetToDefault}
                                disabled={resetting || saving}
                                className="h-9 px-3 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                            >
                                <Icon icon="ph:trash-bold" className="w-3.5 h-3.5" />
                                <span>{resetting ? "Clearing..." : "Clear Design"}</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Designer Workspace: Left Canvas + Right Inspector */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                    {/* Left: Interactive Certificate Canvas */}
                    <div className="xl:col-span-8 space-y-2">
                        <div
                            ref={stageWrapRef}
                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 overflow-auto custom-scrollbar"
                            style={{
                                height:
                                    zoomMode === "fit"
                                        ? Math.round(stageH * stageScale)
                                        : Math.min(680, Math.max(360, Math.round(stageH * effectiveScale) + 24)),
                            }}
                        >
                            <div
                                className="min-w-full min-h-full flex items-center justify-center p-2"
                                style={{
                                    width: Math.round(stageW * effectiveScale) + 16,
                                    height: Math.round(stageH * effectiveScale) + 16,
                                }}
                            >
                                <div
                                    style={{
                                        width: Math.round(stageW * effectiveScale),
                                        height: Math.round(stageH * effectiveScale),
                                        position: "relative",
                                        flexShrink: 0,
                                    }}
                                >
                                    <div
                                        ref={stageRef}
                                        className="relative bg-white select-none overflow-hidden shadow-sm"
                                        style={{
                                            width: stageW,
                                            height: stageH,
                                            transform: `scale(${effectiveScale})`,
                                            transformOrigin: "top left",
                                            flexShrink: 0,
                                        }}
                                        onClick={() => {}}
                                    >
                                {backgroundUrl ? (
                                    <img
                                        src={backgroundUrl}
                                        alt="Certificate Background"
                                        draggable={false}
                                        className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                                    />
                                ) : (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-10 bg-gradient-to-br from-slate-50 to-slate-100 border-4 border-dashed border-slate-300 m-6 rounded-2xl">
                                        <Icon icon="ph:image-duotone" className="w-20 h-20 text-slate-300 mb-3" />
                                        <h4 className="text-xl font-bold text-slate-700 mb-1">
                                            Upload Your Certificate Background
                                        </h4>
                                        <p className="text-sm text-slate-500 max-w-md mb-5">
                                            Upload a high-resolution PNG or JPG matching your selected {safeWidthIn.toFixed(2)}" × {safeHeightIn.toFixed(2)}" page size.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold inline-flex items-center gap-2"
                                        >
                                            <Icon icon="ph:upload-simple-bold" className="w-4 h-4" />
                                            Choose Background Image
                                        </button>
                                    </div>
                                )}

                                {/* Magnetic Center Snap Guide */}
                                {showCenterGuide && (
                                    <div
                                        className="absolute top-0 bottom-0 left-1/2 w-[2px] bg-primary-500/70 pointer-events-none z-30"
                                        style={{ transform: "translateX(-50%)" }}
                                    />
                                )}

                                {/* Draggable Fields */}
                                {backgroundUrl &&
                                    fields
                                        .filter((f) => f.enabled)
                                        .map((f) => {
                                            const isSelected = f.key === selectedKey;
                                            return (
                                                <div
                                                    key={f.key}
                                                    onPointerDown={(e) => handleFieldPointerDown(e, f)}
                                                    onPointerMove={handleFieldPointerMove}
                                                    onPointerUp={handleFieldPointerUp}
                                                    onPointerCancel={handleFieldPointerUp}
                                                    style={{
                                                        position: "absolute",
                                                        left: `${f.x}%`,
                                                        top: `${f.y}%`,
                                                        transform: getTransformForAlign(f.align),
                                                        cursor: "move",
                                                        touchAction: "none",
                                                        zIndex: isSelected ? 20 : 10,
                                                    }}
                                                    className={`group rounded transition-shadow ${
                                                        isSelected
                                                            ? "ring-2 ring-primary-500 bg-primary-500/10"
                                                            : "hover:ring-1 hover:ring-primary-400/70"
                                                    }`}
                                                >
                                                    {f.key === "qrCode" ? (
                                                        <div className="p-1">
                                                            <QRCodeSVG
                                                                value="CERT-PREVIEW-SAMPLE"
                                                                size={Number(f.qrSize || 96)}
                                                                level="M"
                                                                bgColor="transparent"
                                                                fgColor={f.color || "#1e1b4b"}
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div
                                                            className="px-2 py-0.5 whitespace-nowrap"
                                                            style={{
                                                                fontSize: `${f.fontSize}px`,
                                                                color: f.color,
                                                                fontWeight: f.fontWeight,
                                                                fontFamily: f.fontFamily,
                                                                textAlign: f.align,
                                                                textTransform: f.uppercase ? "uppercase" : "none",
                                                                fontStyle: f.italic ? "italic" : "normal",
                                                                lineHeight: 1.2,
                                                            }}
                                                        >
                                                            {f.sample}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                            <span>
                                {safeWidthIn.toFixed(2)}" × {safeHeightIn.toFixed(2)}" ({Math.round(safeWidthIn * 25.4)} × {Math.round(safeHeightIn * 25.4)} mm) · Zoom {zoomPercent}%
                            </span>
                            <span>Tip: Drag near the middle to snap horizontally to center (50%)</span>
                        </div>
                    </div>

                    {/* Right: Fields List + Selected Field Style Inspector */}
                    <div className="xl:col-span-4 space-y-3">
                        {/* Selected Field Inspector */}
                        {selectedField && (
                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14161F] p-3.5 space-y-3">
                                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                                    <div className="min-w-0">
                                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                            {selectedField.label}
                                        </div>
                                        <div className="text-[11px] text-slate-400">
                                            Position &amp; Typography
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => updateField(selectedField.key, { x: 50 })}
                                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary-50 hover:text-primary-600 text-[11px] font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 whitespace-nowrap"
                                        title="Center horizontally (X = 50%)"
                                    >
                                        <Icon icon="ph:align-center-horizontal-bold" className="w-3.5 h-3.5" />
                                        Center X
                                    </button>
                                </div>

                                {/* X / Y Coordinates */}
                                <div className="grid grid-cols-2 gap-2.5">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                            X Position (%)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.5"
                                            min="0"
                                            max="100"
                                            value={selectedField.x}
                                            onChange={(e) =>
                                                updateField(selectedField.key, {
                                                    x: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                                })
                                            }
                                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                            Y Position (%)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.5"
                                            min="0"
                                            max="100"
                                            value={selectedField.y}
                                            onChange={(e) =>
                                                updateField(selectedField.key, {
                                                    y: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                                })
                                            }
                                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100"
                                        />
                                    </div>
                                </div>

                                {/* Font Size or QR Size */}
                                {selectedField.key === "qrCode" ? (
                                    <div>
                                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                                            <span>QR Code Size</span>
                                            <span className="text-slate-800 dark:text-slate-200">{selectedField.qrSize || 96} px</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="48"
                                            max="180"
                                            value={selectedField.qrSize || 96}
                                            onChange={(e) =>
                                                updateField(selectedField.key, { qrSize: Number(e.target.value) })
                                            }
                                            className="w-full accent-primary-600"
                                        />
                                    </div>
                                ) : (
                                    <>
                                        <div>
                                            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                                                <span>Font Size</span>
                                                <span className="text-slate-800 dark:text-slate-200">{selectedField.fontSize} px</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="range"
                                                    min="10"
                                                    max="72"
                                                    value={selectedField.fontSize}
                                                    onChange={(e) =>
                                                        updateField(selectedField.key, { fontSize: Number(e.target.value) })
                                                    }
                                                    className="flex-1 accent-primary-600"
                                                />
                                                <input
                                                    type="number"
                                                    min="8"
                                                    max="120"
                                                    value={selectedField.fontSize}
                                                    onChange={(e) =>
                                                        updateField(selectedField.key, {
                                                            fontSize: Math.max(8, Math.min(120, Number(e.target.value) || 14)),
                                                        })
                                                    }
                                                    className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-center"
                                                />
                                            </div>
                                        </div>

                                        {/* Font Family */}
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                                Font Family
                                            </label>
                                            <select
                                                value={selectedField.fontFamily}
                                                onChange={(e) =>
                                                    updateField(selectedField.key, { fontFamily: e.target.value })
                                                }
                                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100"
                                            >
                                                {FONT_FAMILIES.map((ff) => (
                                                    <option key={ff.value} value={ff.value}>
                                                        {ff.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Weight, Align, Case */}
                                        <div className="grid grid-cols-2 gap-2.5">
                                            <div>
                                                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                                    Weight
                                                </label>
                                                <select
                                                    value={selectedField.fontWeight}
                                                    onChange={(e) =>
                                                        updateField(selectedField.key, { fontWeight: e.target.value })
                                                    }
                                                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100"
                                                >
                                                    <option value="400">Regular</option>
                                                    <option value="500">Medium</option>
                                                    <option value="600">Semibold</option>
                                                    <option value="700">Bold</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                                    Anchor Align
                                                </label>
                                                <div className="grid grid-cols-3 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-900 p-0.5">
                                                    {["left", "center", "right"].map((al) => (
                                                        <button
                                                            key={al}
                                                            type="button"
                                                            onClick={() => updateField(selectedField.key, { align: al })}
                                                            className={`py-1 rounded text-[11px] font-semibold capitalize ${
                                                                selectedField.align === al
                                                                    ? "bg-primary-600 text-white"
                                                                    : "text-slate-500 hover:text-slate-800"
                                                            }`}
                                                        >
                                                            {al[0].toUpperCase()}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateField(selectedField.key, { uppercase: !selectedField.uppercase })
                                                }
                                                className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                                                    selectedField.uppercase
                                                        ? "bg-primary-50 border-primary-400 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
                                                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                                                }`}
                                            >
                                                UPPERCASE
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateField(selectedField.key, { italic: !selectedField.italic })
                                                }
                                                className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold italic transition-colors ${
                                                    selectedField.italic
                                                        ? "bg-primary-50 border-primary-400 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
                                                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                                                }`}
                                            >
                                                Italic
                                            </button>
                                        </div>
                                    </>
                                )}

                                {/* Color Picker + Swatches */}
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                        {selectedField.key === "qrCode" ? "QR Foreground Color" : "Text Color"}
                                    </label>
                                    <div className="flex items-center gap-2 mb-2">
                                        <input
                                            type="color"
                                            value={selectedField.color || "#1e1b4b"}
                                            onChange={(e) =>
                                                updateField(selectedField.key, { color: e.target.value })
                                            }
                                            className="h-8 w-10 rounded border border-slate-200 cursor-pointer bg-transparent p-0.5"
                                        />
                                        <input
                                            type="text"
                                            value={selectedField.color || "#1e1b4b"}
                                            onChange={(e) =>
                                                updateField(selectedField.key, { color: e.target.value })
                                            }
                                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
                                        />
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {QUICK_COLORS.map((c) => (
                                            <button
                                                key={c}
                                                type="button"
                                                onClick={() => updateField(selectedField.key, { color: c })}
                                                className={`h-5 w-5 rounded-full border ${
                                                    selectedField.color === c
                                                        ? "ring-2 ring-primary-500 ring-offset-1"
                                                        : "border-slate-300"
                                                }`}
                                                style={{ backgroundColor: c }}
                                                title={c}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Fields Toggle List */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14161F] p-3 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                    Certificate Fields
                                </span>
                                <span className="text-[11px] text-slate-400">
                                    {fields.filter((f) => f.enabled).length} active
                                </span>
                            </div>
                            <div className="max-h-[210px] overflow-y-auto pr-1 custom-scrollbar space-y-1">
                                {fields.map((f) => {
                                    const isSelected = f.key === selectedKey;
                                    return (
                                        <div
                                            key={f.key}
                                            onClick={() => setSelectedKey(f.key)}
                                            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer text-xs transition-colors ${
                                                isSelected
                                                    ? "bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 font-semibold"
                                                    : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200"
                                            }`}
                                        >
                                            <span className="truncate">{f.label}</span>
                                            <input
                                                type="checkbox"
                                                checked={Boolean(f.enabled)}
                                                onClick={(e) => e.stopPropagation()}
                                                onChange={(e) => {
                                                    updateField(f.key, { enabled: e.target.checked });
                                                    if (e.target.checked) setSelectedKey(f.key);
                                                }}
                                                className="h-4 w-4 rounded accent-primary-600 cursor-pointer shrink-0"
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Actions & Autosave Status */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        {savingDraft ? (
                            <>
                                <Icon icon="ph:spinner-gap-bold" className="w-4 h-4 animate-spin text-primary-500 shrink-0" />
                                <span className="font-medium text-primary-600 dark:text-primary-400">Auto-saving draft...</span>
                            </>
                        ) : isDirty ? (
                            <>
                                <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                                <span>Unsaved changes · auto-saves in 5s</span>
                            </>
                        ) : hasDraft ? (
                            <>
                                <Icon icon="ph:cloud-check-duotone" className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                                <span>
                                    Draft saved
                                    {lastDraftSavedAt ? ` at ${moment(lastDraftSavedAt).format("hh:mm:ss A")}` : ""}
                                    {" · "}Not published yet
                                </span>
                            </>
                        ) : initialTemplate?.backgroundUrl ? (
                            <>
                                <Icon icon="ph:check-circle-duotone" className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span>All changes published</span>
                            </>
                        ) : (
                            <span>Upload a background and position fields to get started</span>
                        )}
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                        {!inline && (
                            <Button
                                text="Cancel"
                                className="btn-light h-10 pl-5 pr-5 w-full sm:w-auto justify-center"
                                onClick={onClose}
                                disabled={saving}
                            />
                        )}
                        {hasDraft && (
                            <button
                                type="button"
                                onClick={handleDiscardDraft}
                                disabled={discardingDraft || saving || savingDraft}
                                className="h-10 pl-4 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors w-full sm:w-auto"
                            >
                                <Icon icon="ph:arrow-u-up-left-bold" className="w-4 h-4" />
                                <span>{discardingDraft ? "Discarding..." : "Discard Draft"}</span>
                            </button>
                        )}
                        <Button
                            text={savingDraft ? "Saving Draft..." : "Save Draft"}
                            icon="ph:note-pencil-bold"
                            className="btn-outline-primary h-10 pl-4 pr-4 w-full sm:w-auto justify-center whitespace-nowrap"
                            onClick={() => handleSaveDraft({ silent: false })}
                            disabled={!isDirty || savingDraft || saving || resetting || discardingDraft}
                        />
                        <Button
                            text={saving ? "Publishing..." : "Publish Design"}
                            icon="ph:check-circle-bold"
                            className="btn-primary h-10 pl-6 pr-6 w-full sm:w-auto justify-center whitespace-nowrap"
                            onClick={handleSave}
                            isLoading={saving}
                            disabled={saving || resetting || discardingDraft}
                        />
                    </div>
                </div>
            </div>
    );

    if (inline) {
        return workspaceContent;
    }

    return (
        <Modal
            title="Certificate Visual Designer (A4 Landscape)"
            activeModal={isOpen}
            onClose={onClose}
            className="max-w-7xl"
        >
            {workspaceContent}
        </Modal>
    );
};

export default CertificateDesignerModal;
