import React, { useEffect, useMemo, useRef, useState } from "react";
import moment from "moment";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "react-toastify";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import CanvasDesignerToolbar from "@/components/design/CanvasDesignerToolbar";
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

const filterPreviousCertVersions = (rawHistory, currentTpl) => {
    if (!Array.isArray(rawHistory)) return [];
    if (!currentTpl) return rawHistory.filter(Boolean);
    return rawHistory.filter(
        (h) =>
            h &&
            (currentTpl.version
                ? Number(h.version) !== Number(currentTpl.version)
                : h.publishedAt !== currentTpl.publishedAt)
    );
};

const CertificateDesignerModal = ({
    isOpen = false,
    onClose,
    onBack = null,
    design = null,
    isActiveDesign = false,
    defaultDesignName = "",
    onStoreUpdated,
    onDeleted,
    inline = false,
}) => {
    const active = inline || isOpen;
    const [designId, setDesignId] = useState(design?.id || null);
    const [designName, setDesignName] = useState(design?.name || defaultDesignName || "Course Certificate");
    const [publishedTemplate, setPublishedTemplate] = useState(design?.template || null);
    const [versionHistory, setVersionHistory] = useState(() =>
        filterPreviousCertVersions(design?.history, design?.template)
    );
    const [isActive, setIsActive] = useState(Boolean(isActiveDesign));
    const [activating, setActivating] = useState(false);
    const [deletingVersionKey, setDeletingVersionKey] = useState(null);
    const [restoredVersionNum, setRestoredVersionNum] = useState(null);
    const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);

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
    const [hasDraft, setHasDraft] = useState(Boolean(design?.draft));
    const [lastDraftSavedAt, setLastDraftSavedAt] = useState(design?.draft?.updatedAt || null);
    const [activeDockPanel, setActiveDockPanel] = useState(null);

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

    const hydrateFromSource = (source, isDraftSource, { markDirty = false } = {}) => {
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
        if (!markDirty) {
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
        }
        hasHydratedRef.current = true;
    };

    useEffect(() => {
        if (!active) {
            hasHydratedRef.current = false;
            return;
        }
        const nextId = design?.id || null;
        const nextName = design?.name || defaultDesignName || "Course Certificate";
        const nextTpl = design?.template || null;
        const nextHist = filterPreviousCertVersions(design?.history, nextTpl);

        setDesignId(nextId);
        setDesignName(nextName);
        setPublishedTemplate(nextTpl);
        setVersionHistory(nextHist);
        setIsActive(Boolean(isActiveDesign));
        setRestoredVersionNum(null);
        setHistoryDrawerOpen(false);
        setActiveDockPanel(null);

        if (!design || design._isNew) {
            hydrateFromSource(null, false);
        } else if (design.draft) {
            hydrateFromSource(design.draft, true);
        } else {
            hydrateFromSource(nextTpl, false);
        }
    }, [active, design]);

    useEffect(() => {
        setIsActive(Boolean(isActiveDesign));
    }, [isActiveDesign]);

    const handleRestoreVersion = (versionItem, versionNum) => {
        hydrateFromSource(versionItem, hasDraft, { markDirty: true });
        setRestoredVersionNum(versionNum);
        setHistoryDrawerOpen(false);
        toast.info(`Restored v${versionNum} onto canvas. Click "Publish Design" to publish it.`);
    };

    const handleDeleteVersion = async (e, ver, verNum) => {
        e.stopPropagation();
        if (!designId || deletingVersionKey) return;
        if (!window.confirm(`Permanently delete version v${verNum}?`)) return;
        const key = `${verNum}-${ver.publishedAt || ""}`;
        try {
            setDeletingVersionKey(key);
            const res = await put("/courses/certificates/template/versions/delete", {
                designId,
                version: ver.version ?? verNum,
                publishedAt: ver.publishedAt,
            });
            const data = res?.data || res || {};
            const nextHist = filterPreviousCertVersions(data.history, publishedTemplate);
            setVersionHistory(nextHist);
            if (restoredVersionNum === verNum) setRestoredVersionNum(null);
            if (data.store) onStoreUpdated?.(data.store);
            toast.success(`Deleted version v${verNum}`);
        } catch (err) {
            toast.error(err?.response?.data || "Failed to delete version");
        } finally {
            setDeletingVersionKey(null);
        }
    };

    const handleMarkAsActive = async () => {
        if (!designId || !publishedTemplate || activating) return;
        try {
            setActivating(true);
            const res = await put("/courses/certificates/template/activate", { designId });
            const data = res?.data || res || {};
            setIsActive(true);
            if (data.store) onStoreUpdated?.(data.store);
            toast.success(data.message || `"${designName}" is now Active!`);
        } catch (err) {
            toast.error(err?.response?.data || "Failed to mark certificate design as active");
        } finally {
            setActivating(false);
        }
    };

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
            const h = el.clientHeight;
            if (w > 0 && h > 0) {
                const scaleByW = w / stageW;
                const scaleByH = h / stageH;
                setStageScale(Math.min(1.5, scaleByW, scaleByH));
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

    // Keyboard arrow-key fine nudging for the selected field (0.25%, Shift = 1%)
    useEffect(() => {
        if (!active) return;
        const handleKeyDown = (e) => {
            if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
            const tag = document.activeElement?.tagName;
            if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.activeElement?.isContentEditable) {
                return;
            }
            if (!selectedField || !selectedField.enabled) return;
            e.preventDefault();
            const step = e.shiftKey ? 1 : 0.25;
            const curX = Number(selectedField.x) || 0;
            const curY = Number(selectedField.y) || 0;
            let nextX = curX;
            let nextY = curY;
            if (e.key === "ArrowLeft") nextX = Math.max(0, Math.min(100, curX - step));
            if (e.key === "ArrowRight") nextX = Math.max(0, Math.min(100, curX + step));
            if (e.key === "ArrowUp") nextY = Math.max(0, Math.min(100, curY - step));
            if (e.key === "ArrowDown") nextY = Math.max(0, Math.min(100, curY + step));
            updateField(selectedField.key, {
                x: Number(nextX.toFixed(2)),
                y: Number(nextY.toFixed(2)),
            });
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [active, selectedField]);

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
            const res = await put("/courses/certificates/template/draft", {
                designId,
                name: designName.trim() || "Course Certificate",
                draft: payloadToSave,
            });
            const data = res?.data || res || {};
            const savedDraft = data.draft || null;
            if (data.designId) setDesignId(data.designId);
            if (data.store) onStoreUpdated?.(data.store);
            if (savedDraft) {
                const normalizedSaved = buildNormalizedPayload({
                    backgroundUrl: savedDraft.backgroundUrl,
                    pageSize: savedDraft.pageSize,
                    widthIn: savedDraft.widthIn,
                    heightIn: savedDraft.heightIn,
                    fields: mergeWithDefaultFields(savedDraft.fields),
                });
                lastSavedSnapshotRef.current = JSON.stringify(normalizedSaved);
                if (
                    savedDraft.backgroundUrl &&
                    savedDraft.backgroundUrl !== payloadToSave.backgroundUrl &&
                    serializedAtStart === currentSerialized
                ) {
                    setBackgroundUrl(savedDraft.backgroundUrl);
                }
                setHasDraft(true);
                setLastDraftSavedAt(savedDraft.updatedAt || new Date().toISOString());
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
        if (!window.confirm("Discard the unpublished draft and revert to the last published version?")) {
            return;
        }
        try {
            setDiscardingDraft(true);
            const res = await put("/courses/certificates/template/draft", { designId, draft: null });
            const data = res?.data || res || {};
            if (data.store) onStoreUpdated?.(data.store);
            toast.success("Draft discarded");
            setRestoredVersionNum(null);
            if (!publishedTemplate) {
                onBack?.();
            } else {
                hydrateFromSource(publishedTemplate, false);
            }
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
            const res = await put("/courses/certificates/template", {
                designId,
                name: designName.trim() || "Course Certificate",
                template: currentPayload,
            });
            const data = res?.data || res || {};
            const savedTpl = data.template || null;
            const savedDesign = data.design || null;
            const nextHistory = filterPreviousCertVersions(data.history, savedTpl);
            if (savedDesign?.id) {
                setDesignId(savedDesign.id);
                if (data.store?.activeDesignId) {
                    setIsActive(data.store.activeDesignId === savedDesign.id);
                }
            }
            if (savedDesign?.name) setDesignName(savedDesign.name);
            if (savedTpl) {
                const normalizedPublished = buildNormalizedPayload({
                    backgroundUrl: savedTpl.backgroundUrl,
                    pageSize: savedTpl.pageSize,
                    widthIn: savedTpl.widthIn,
                    heightIn: savedTpl.heightIn,
                    fields: mergeWithDefaultFields(savedTpl.fields),
                });
                lastSavedSnapshotRef.current = JSON.stringify(normalizedPublished);
                if (savedTpl.backgroundUrl && savedTpl.backgroundUrl !== backgroundUrl) {
                    setBackgroundUrl(savedTpl.backgroundUrl);
                }
                setPublishedTemplate(savedTpl);
                setVersionHistory(nextHistory);
            }
            setHasDraft(false);
            setLastDraftSavedAt(null);
            setRestoredVersionNum(null);
            toast.success(data.message || "Certificate design published!");
            if (data.store) onStoreUpdated?.(data.store);
            onClose?.();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to publish certificate design");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteDesign = async () => {
        if (!designId) {
            onBack?.();
            return;
        }
        if (!window.confirm(`Delete "${designName}" and its version history? Already issued certificates will keep their saved design.`)) {
            return;
        }
        try {
            setResetting(true);
            const res = await put("/courses/certificates/template", {
                designId,
                deleteDesign: true,
                template: null,
            });
            const data = res?.data || res || {};
            toast.success(`"${designName}" deleted.`);
            if (data.store) onStoreUpdated?.(data.store);
            onDeleted?.(data.store);
            onClose?.();
        } catch (err) {
            toast.error("Failed to delete certificate design");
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
        <div className="flex flex-col gap-3 m-0">
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleBackgroundUpload}
                className="hidden"
            />

            {/* Top Bar (Cardless, No Margin): Back, Version/Published Status, Autosave & Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 m-0">
                <div className="flex flex-wrap items-center gap-2.5">
                    {onBack && (
                        <button
                            type="button"
                            onClick={onBack}
                            title="Back to Designs & Versions"
                            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                            <Icon icon="ph:arrow-left-bold" className="w-4 h-4" />
                            <span>Back</span>
                        </button>
                    )}
                    {/* Editable Certificate Design Name */}
                    <input
                        type="text"
                        value={designName}
                        onChange={(e) => setDesignName(e.target.value)}
                        placeholder="Certificate Design Name"
                        title="Rename this certificate design"
                        className="h-9 w-44 sm:w-52 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                    />

                    {restoredVersionNum && (
                        <span className="h-9 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold border bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30 whitespace-nowrap">
                            <Icon icon="ph:clock-counter-clockwise-duotone" className="w-4 h-4" />
                            Restored v{restoredVersionNum}
                        </span>
                    )}

                    {/* Active Badge or Mark as Active Button */}
                    {publishedTemplate?.backgroundUrl && (
                        isActive ? (
                            <span className="h-9 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 whitespace-nowrap">
                                <Icon icon="ph:check-circle-fill" className="w-4 h-4 shrink-0" />
                                <span>Active · v{publishedTemplate.version || 1}</span>
                            </span>
                        ) : (
                            <button
                                type="button"
                                onClick={handleMarkAsActive}
                                disabled={activating || saving}
                                className="h-9 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:text-emerald-300 dark:border-emerald-500/40 whitespace-nowrap transition-colors"
                            >
                                <Icon icon="ph:check-circle-bold" className="w-4 h-4 shrink-0" />
                                <span>{activating ? "Activating..." : "Mark as Active"}</span>
                            </button>
                        )
                    )}

                    {/* Clickable Previous Version History Toggle */}
                    {versionHistory.length > 0 ? (
                        <button
                            type="button"
                            onClick={() => setHistoryDrawerOpen((v) => !v)}
                            title="View & Restore Previous Versions"
                            className={`h-9 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors ${historyDrawerOpen
                                ? "bg-primary-600 text-white border-primary-600 shadow-sm"
                                : "bg-white dark:bg-[#14161F] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                                }`}
                        >
                            <Icon icon="ph:clock-counter-clockwise-bold" className="w-4 h-4 shrink-0" />
                            <span>History ({versionHistory.length})</span>
                            <Icon
                                icon={historyDrawerOpen ? "ph:caret-up-bold" : "ph:caret-down-bold"}
                                className="w-3 h-3 shrink-0"
                            />
                        </button>
                    ) : !publishedTemplate?.backgroundUrl ? (
                        <span className="h-9 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold border bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 whitespace-nowrap">
                            <Icon icon="ph:warning-circle-duotone" className="w-4 h-4 shrink-0" />
                            <span>Unpublished</span>
                        </span>
                    ) : null}

                    {hasDraft && (
                        <span className="h-9 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold border bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30 whitespace-nowrap">
                            <Icon icon="ph:note-pencil-duotone" className="w-4 h-4" />
                            Draft
                        </span>
                    )}

                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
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
                        ) : publishedTemplate?.backgroundUrl ? (
                            <>
                                <Icon icon="ph:check-circle-duotone" className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span>All changes published</span>
                            </>
                        ) : (
                            <span>Upload a background and position fields to get started</span>
                        )}
                    </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
                    {!inline && (
                        <Button
                            text="Cancel"
                            className="btn-light h-9 pl-4 pr-4 w-full sm:w-auto justify-center"
                            onClick={onClose}
                            disabled={saving}
                        />
                    )}
                    {hasDraft && (
                        <button
                            type="button"
                            onClick={handleDiscardDraft}
                            disabled={discardingDraft || saving || savingDraft}
                            className="h-9 pl-3.5 pr-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors w-full sm:w-auto"
                        >
                            <Icon icon="ph:arrow-u-up-left-bold" className="w-4 h-4" />
                            <span>{discardingDraft ? "Discarding..." : "Discard Draft"}</span>
                        </button>
                    )}
                    <Button
                        text={savingDraft ? "Saving Draft..." : "Save Draft"}
                        icon="ph:note-pencil-bold"
                        className="btn-outline-primary h-9 pl-4 pr-4 text-xs w-full sm:w-auto justify-center whitespace-nowrap"
                        onClick={() => handleSaveDraft({ silent: false })}
                        disabled={!isDirty || savingDraft || saving || resetting || discardingDraft}
                    />
                    <Button
                        text={saving ? "Publishing..." : "Publish Design"}
                        icon="ph:check-circle-bold"
                        className="btn-primary h-9 pl-5 pr-5 text-xs w-full sm:w-auto justify-center whitespace-nowrap"
                        onClick={handleSave}
                        isLoading={saving}
                        disabled={saving || resetting || discardingDraft}
                    />
                </div>
            </div>

            {/* Full-Height Interactive Certificate Canvas with Floating Glass Toolbar Overlay */}
            <div className="relative">
                <div
                    ref={stageWrapRef}
                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 overflow-auto custom-scrollbar ${inline ? "h-[calc(100vh-148px)] min-h-[460px]" : "h-[72vh] min-h-[420px]"}`}
                >
                    <div
                        className="min-w-full min-h-full flex items-center justify-center p-0"
                        style={{
                            width: Math.round(stageW * effectiveScale),
                            height: Math.round(stageH * effectiveScale),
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
                                onClick={() => { }}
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
                                                        width: f.key !== "qrCode" && Number(f.maxWidth) > 0 ? `${f.maxWidth}%` : undefined,
                                                        transform: getTransformForAlign(f.align),
                                                        cursor: "move",
                                                        touchAction: "none",
                                                        zIndex: isSelected ? 20 : 10,
                                                    }}
                                                    className={`group rounded transition-shadow ${isSelected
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
                                                            className={`px-2 py-0.5 ${Number(f.maxWidth) > 0 ? "w-full whitespace-normal break-words" : "whitespace-nowrap"}`}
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

                {/* Floating Glassmorphism Version History Drawer (Previous Versions with Live Mini Field Previews) */}
                {historyDrawerOpen && versionHistory.length > 0 && (
                    <div className="absolute top-3 right-3 bottom-20 z-30 w-72 sm:w-80 max-w-[calc(100%-24px)] rounded-2xl bg-white/90 dark:bg-[#14161F]/90 backdrop-blur-2xl border border-white/70 dark:border-slate-700/70 shadow-[0_20px_50px_rgba(15,23,42,0.22)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/70 dark:border-slate-700/70">
                            <div className="flex items-center gap-2">
                                <Icon icon="ph:clock-counter-clockwise-duotone" className="w-4 h-4 text-primary-500" />
                                <span className="text-xs font-bold text-slate-900 dark:text-white">
                                    Previous Versions ({versionHistory.length})
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setHistoryDrawerOpen(false)}
                                className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                <Icon icon="ph:x-bold" className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        {restoredVersionNum && publishedTemplate && (
                            <div className="px-3 pt-2.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        hydrateFromSource(publishedTemplate, false);
                                        setRestoredVersionNum(null);
                                        setHistoryDrawerOpen(false);
                                        toast.info(`Returned to current published v${publishedTemplate.version || 1}`);
                                    }}
                                    className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 inline-flex items-center justify-center gap-1.5"
                                >
                                    <Icon icon="ph:arrow-u-up-left-bold" className="w-3.5 h-3.5" />
                                    <span>Back to Current (v{publishedTemplate.version || 1})</span>
                                </button>
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
                            {versionHistory.map((ver, idx) => {
                                const verNum = ver.version || versionHistory.length - idx;
                                const isRestored = restoredVersionNum === verNum;
                                const pubDate = ver.publishedAt || ver.updatedAt;
                                const vW = Math.round(Math.max(2, Math.min(36, Number(ver.widthIn) || 11.69)) * CERT_DPI);
                                const vH = Math.round(Math.max(2, Math.min(36, Number(ver.heightIn) || 8.27)) * CERT_DPI);
                                const thumbScale = Math.min(240 / vW, 132 / vH);
                                const mergedFields = mergeWithDefaultFields(ver.fields);
                                const verKey = `${verNum}-${pubDate || ""}`;

                                return (
                                    <div
                                        key={`${verNum}-${pubDate || idx}`}
                                        onClick={() => handleRestoreVersion(ver, verNum)}
                                        role="button"
                                        tabIndex={0}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                e.preventDefault();
                                                handleRestoreVersion(ver, verNum);
                                            }
                                        }}
                                        className={`group cursor-pointer w-full text-left rounded-xl border p-2.5 transition-all bg-white/80 dark:bg-slate-900/70 hover:border-primary-400 dark:hover:border-primary-500/60 hover:shadow-sm ${isRestored
                                            ? "border-violet-400 ring-1 ring-violet-400/30"
                                            : "border-slate-200/80 dark:border-slate-700/80"
                                            }`}
                                    >
                                        <div className="h-32 mb-2 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center">
                                            {ver.backgroundUrl ? (
                                                <div
                                                    style={{
                                                        width: Math.round(vW * thumbScale),
                                                        height: Math.round(vH * thumbScale),
                                                        position: "relative",
                                                        overflow: "hidden",
                                                    }}
                                                >
                                                    <div
                                                        className="relative bg-white overflow-hidden"
                                                        style={{
                                                            width: vW,
                                                            height: vH,
                                                            transform: `scale(${thumbScale})`,
                                                            transformOrigin: "top left",
                                                        }}
                                                    >
                                                        <img
                                                            src={ver.backgroundUrl}
                                                            alt={`v${verNum}`}
                                                            className="absolute inset-0 w-full h-full object-fill"
                                                        />
                                                        {mergedFields
                                                            .filter((f) => f.enabled)
                                                            .map((f) => (
                                                                <div
                                                                    key={f.key}
                                                                    style={{
                                                                        position: "absolute",
                                                                        left: `${f.x}%`,
                                                                        top: `${f.y}%`,
                                                                        width: f.key !== "qrCode" && Number(f.maxWidth) > 0 ? `${f.maxWidth}%` : undefined,
                                                                        transform: getTransformForAlign(f.align),
                                                                    }}
                                                                >
                                                                    {f.key === "qrCode" ? (
                                                                        <div
                                                                            className="bg-slate-800/80 rounded-sm"
                                                                            style={{ width: Number(f.qrSize || 96), height: Number(f.qrSize || 96) }}
                                                                        />
                                                                    ) : (
                                                                        <div
                                                                            className={Number(f.maxWidth) > 0 ? "w-full whitespace-normal break-words" : "whitespace-nowrap"}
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
                                                            ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                <Icon icon="ph:certificate-duotone" className="w-8 h-8 text-slate-300" />
                                            )}
                                        </div>

                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-1.5">
                                                <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">
                                                    v{verNum}
                                                </span>
                                                {isRestored && (
                                                    <span className="px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-700 dark:text-violet-300 text-[10px] font-bold">
                                                        Loaded
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[10px] font-semibold text-primary-600 dark:text-primary-400 opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-0.5">
                                                    <Icon icon="ph:arrow-counter-clockwise-bold" className="w-3 h-3" />
                                                    Restore
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={(e) => handleDeleteVersion(e, ver, verNum)}
                                                    disabled={deletingVersionKey === verKey}
                                                    title={`Delete version v${verNum}`}
                                                    className="h-6 w-6 rounded-md inline-flex items-center justify-center text-rose-500 hover:bg-rose-500/15 hover:text-rose-600 disabled:opacity-40 transition-colors"
                                                >
                                                    <Icon icon="ph:trash-bold" className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                                            <span className="truncate">
                                                {pubDate ? moment(pubDate).format("DD MMM YYYY, hh:mm A") : "Published"}
                                            </span>
                                            <span className="shrink-0 tabular-nums">
                                                {Number(ver.widthIn || 11.69).toFixed(2)}" × {Number(ver.heightIn || 8.27).toFixed(2)}"
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Reusable Floating Glassmorphism Canvas Toolbar */}
                <CanvasDesignerToolbar
                    activePanel={activeDockPanel}
                    onActivePanelChange={setActiveDockPanel}
                    pageSize={pageSize}
                    pageSizePresets={PAGE_SIZE_PRESETS}
                    orientation={orientation}
                    widthIn={widthIn}
                    heightIn={heightIn}
                    safeWidthIn={safeWidthIn}
                    safeHeightIn={safeHeightIn}
                    onPageSizeChange={handlePageSizeChange}
                    onOrientationChange={handleOrientationChange}
                    onWidthInChange={setWidthIn}
                    onHeightInChange={setHeightIn}
                    zoomMode={zoomMode}
                    zoomPercent={zoomPercent}
                    effectiveScale={effectiveScale}
                    onZoomModeChange={setZoomMode}
                    onZoomStep={handleZoomStep}
                    hasBackground={Boolean(backgroundUrl)}
                    onUploadBackground={() => fileInputRef.current?.click()}
                    fieldsLabel="Certificate Fields"
                    fields={fields}
                    selectedKey={selectedKey}
                    selectedField={selectedField}
                    onSelectField={setSelectedKey}
                    onUpdateField={updateField}
                    fontFamilies={FONT_FAMILIES}
                    quickColors={QUICK_COLORS}
                    canClear={Boolean(designId) && !isActive}
                    clearing={resetting}
                    disabled={saving}
                    onClearDesign={handleDeleteDesign}
                />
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
