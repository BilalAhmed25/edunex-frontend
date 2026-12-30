import React, { useEffect, useMemo, useRef, useState } from "react";
import moment from "moment";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "react-toastify";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import CanvasDesignerToolbar from "@/components/design/CanvasDesignerToolbar";
import { put } from "@/lib/apiClient";

// Crisp working DPI for physical ID cards (CR80 2.125" × 3.375" => 319 × 506 px stage)
export const ID_CARD_DPI = 150;

export const ID_CARD_SIZE_PRESETS = [
    { id: "cr80", label: "CR80 Standard ID (54 × 85.6 mm)", shortW: 2.125, longH: 3.375 },
    { id: "cr79", label: "CR79 Adhesive Card (52 × 84 mm)", shortW: 2.051, longH: 3.303 },
    { id: "cr100", label: "CR100 Event Badge (67 × 98.5 mm)", shortW: 2.63, longH: 3.88 },
    { id: "a7", label: "A7 Lanyard Badge (74 × 105 mm)", shortW: 2.91, longH: 4.13 },
    { id: "custom", label: "Custom Size (Inches)", shortW: null, longH: null },
];

const getPresetDims = (sizeId, orientation) => {
    const preset = ID_CARD_SIZE_PRESETS.find((p) => p.id === sizeId) || ID_CARD_SIZE_PRESETS[0];
    if (!preset.shortW || !preset.longH) return { widthIn: 2.125, heightIn: 3.375 };
    return orientation === "landscape"
        ? { widthIn: preset.longH, heightIn: preset.shortW }
        : { widthIn: preset.shortW, heightIn: preset.longH };
};

const FONT_FAMILIES = [
    { label: "Google Sans (Modern)", value: "'Google Sans Flex', system-ui, sans-serif" },
    { label: "Georgia (Classic Serif)", value: "Georgia, serif" },
    { label: "Times New Roman", value: "'Times New Roman', Times, serif" },
    { label: "Garamond / Palatino", value: "'Palatino Linotype', 'Book Antiqua', Palatino, serif" },
    { label: "Monospace", value: "'Courier New', Courier, monospace" },
];

const QUICK_COLORS = [
    "#0f172a",
    "#1e1b4b",
    "#334155",
    "#4f46e5",
    "#0369a1",
    "#065f46",
    "#b45309",
    "#991b1b",
    "#ffffff",
];

const STUDENT_FIELDS_DEF = [
    { key: "photo", label: "Student Photo", sample: "PHOTO", frontDefault: true, backDefault: false, x: 50, y: 31, photoSize: 92, photoShape: "circle", color: "#4f46e5", fontSize: 12, fontWeight: "600", align: "center" },
    { key: "studentName", label: "Student Name", sample: "Aayan Ahmed", frontDefault: true, backDefault: false, x: 50, y: 49, fontSize: 18, color: "#0f172a", fontWeight: "700", align: "center" },
    { key: "fatherName", label: "Father / Guardian Name", sample: "S/O Muhammad Ahmed", frontDefault: true, backDefault: false, x: 50, y: 56, fontSize: 12, color: "#475569", fontWeight: "500", align: "center" },
    { key: "grNumber", label: "GR Number", sample: "GR #: 2026-0142", frontDefault: true, backDefault: false, x: 50, y: 65, fontSize: 12, color: "#1e293b", fontWeight: "600", align: "center" },
    { key: "rollNumber", label: "Roll Number", sample: "Roll #: 14", frontDefault: false, backDefault: false, x: 50, y: 70, fontSize: 12, color: "#1e293b", fontWeight: "600", align: "center" },
    { key: "className", label: "Class / Course", sample: "Advance CIT", frontDefault: true, backDefault: false, x: 50, y: 72, fontSize: 13, color: "#4f46e5", fontWeight: "700", align: "center" },
    { key: "sectionOrBatch", label: "Section / Batch", sample: "AN-CIT-B1", frontDefault: true, backDefault: false, x: 50, y: 79, fontSize: 11, color: "#475569", fontWeight: "600", align: "center" },
    { key: "bloodGroup", label: "Blood Group", sample: "Blood Group: B+", frontDefault: false, backDefault: true, x: 50, y: 20, fontSize: 12, color: "#991b1b", fontWeight: "700", align: "center" },
    { key: "validThru", label: "Valid Thru", sample: "Valid Thru: Dec 2027", frontDefault: true, backDefault: false, x: 50, y: 88, fontSize: 11, color: "#64748b", fontWeight: "600", align: "center" },
    { key: "schoolName", label: "Institute Name", sample: "Aurex Tech Academy", frontDefault: false, backDefault: true, x: 50, y: 12, fontSize: 14, color: "#1e1b4b", fontWeight: "700", align: "center" },
    { key: "emergencyContact", label: "Emergency Contact", sample: "Emergency: +92 300 1234567", frontDefault: false, backDefault: true, x: 50, y: 31, fontSize: 11, color: "#0f172a", fontWeight: "600", align: "center" },
    { key: "cnicOrBForm", label: "B-Form / CNIC", sample: "B-Form: 42101-1234567-1", frontDefault: false, backDefault: true, x: 50, y: 39, fontSize: 11, color: "#334155", fontWeight: "500", align: "center" },
    { key: "address", label: "Home Address", sample: "Gulshan-e-Iqbal, Karachi", frontDefault: false, backDefault: true, x: 50, y: 47, fontSize: 11, color: "#475569", fontWeight: "400", align: "center" },
    { key: "schoolPhone", label: "Institute Phone", sample: "Tel: +92 21 34567890", frontDefault: false, backDefault: true, x: 50, y: 58, fontSize: 11, color: "#334155", fontWeight: "600", align: "center" },
    { key: "schoolAddress", label: "Institute Address", sample: "Main Campus, Shahrah-e-Faisal", frontDefault: false, backDefault: true, x: 50, y: 65, fontSize: 10, color: "#64748b", fontWeight: "400", align: "center" },
    { key: "instructions", label: "Lost Card Note", sample: "If found, please return to Admin Office", frontDefault: false, backDefault: true, x: 50, y: 92, fontSize: 9, color: "#64748b", fontWeight: "500", align: "center", italic: true },
    { key: "qrCode", label: "Verification QR Code", sample: "QR", frontDefault: false, backDefault: true, x: 50, y: 79, qrSize: 72, color: "#0f172a", fontSize: 12, fontWeight: "600", align: "center" },
];

const STAFF_FIELDS_DEF = [
    { key: "photo", label: "Staff Photo", sample: "PHOTO", frontDefault: true, backDefault: false, x: 50, y: 31, photoSize: 92, photoShape: "circle", color: "#4f46e5", fontSize: 12, fontWeight: "600", align: "center" },
    { key: "staffName", label: "Staff Name", sample: "Anshrah Feroz", frontDefault: true, backDefault: false, x: 50, y: 49, fontSize: 18, color: "#0f172a", fontWeight: "700", align: "center" },
    { key: "designation", label: "Designation", sample: "CIT Instructor", frontDefault: true, backDefault: false, x: 50, y: 57, fontSize: 13, color: "#4f46e5", fontWeight: "700", align: "center" },
    { key: "department", label: "Department", sample: "Computer Science", frontDefault: true, backDefault: false, x: 50, y: 64, fontSize: 12, color: "#475569", fontWeight: "500", align: "center" },
    { key: "employeeId", label: "Employee ID", sample: "EMP #: STF-0018", frontDefault: true, backDefault: false, x: 50, y: 73, fontSize: 12, color: "#1e293b", fontWeight: "600", align: "center" },
    { key: "joiningDate", label: "Joining Date", sample: "Joined: 01 Jun 2026", frontDefault: false, backDefault: true, x: 50, y: 20, fontSize: 11, color: "#334155", fontWeight: "600", align: "center" },
    { key: "bloodGroup", label: "Blood Group", sample: "Blood Group: O+", frontDefault: false, backDefault: true, x: 50, y: 28, fontSize: 12, color: "#991b1b", fontWeight: "700", align: "center" },
    { key: "validThru", label: "Valid Thru", sample: "Valid Thru: Dec 2027", frontDefault: true, backDefault: false, x: 50, y: 88, fontSize: 11, color: "#64748b", fontWeight: "600", align: "center" },
    { key: "schoolName", label: "Institute Name", sample: "Aurex Tech Academy", frontDefault: false, backDefault: true, x: 50, y: 12, fontSize: 14, color: "#1e1b4b", fontWeight: "700", align: "center" },
    { key: "phone", label: "Phone Number", sample: "+92 300 9876543", frontDefault: false, backDefault: true, x: 50, y: 36, fontSize: 11, color: "#0f172a", fontWeight: "600", align: "center" },
    { key: "email", label: "Email Address", sample: "anshrah@aurex.edu.pk", frontDefault: false, backDefault: false, x: 50, y: 42, fontSize: 10, color: "#334155", fontWeight: "500", align: "center" },
    { key: "cnic", label: "CNIC Number", sample: "CNIC: 42101-7654321-2", frontDefault: false, backDefault: true, x: 50, y: 44, fontSize: 11, color: "#334155", fontWeight: "500", align: "center" },
    { key: "emergencyContact", label: "Emergency Contact", sample: "Emergency: +92 321 5554433", frontDefault: false, backDefault: true, x: 50, y: 52, fontSize: 11, color: "#0f172a", fontWeight: "600", align: "center" },
    { key: "address", label: "Address", sample: "PECHS Block 6, Karachi", frontDefault: false, backDefault: false, x: 50, y: 58, fontSize: 10, color: "#475569", fontWeight: "400", align: "center" },
    { key: "schoolPhone", label: "Institute Phone", sample: "Tel: +92 21 34567890", frontDefault: false, backDefault: true, x: 50, y: 61, fontSize: 11, color: "#334155", fontWeight: "600", align: "center" },
    { key: "instructions", label: "Lost Card Note", sample: "Property of Institute. Return if found.", frontDefault: false, backDefault: true, x: 50, y: 92, fontSize: 9, color: "#64748b", fontWeight: "500", align: "center", italic: true },
    { key: "qrCode", label: "Verification QR Code", sample: "QR", frontDefault: false, backDefault: true, x: 50, y: 78, qrSize: 72, color: "#0f172a", fontSize: 12, fontWeight: "600", align: "center" },
];

const getDefaultFieldsFor = (folderType, side) => {
    const defs = folderType === "staff" ? STAFF_FIELDS_DEF : STUDENT_FIELDS_DEF;
    return defs.map(({ frontDefault, backDefault, ...rest }) => {
        const basePhotoSize = rest.photoSize || 92;
        return {
            fontFamily: "'Google Sans Flex', system-ui, sans-serif",
            uppercase: false,
            italic: false,
            qrSize: 72,
            photoSize: basePhotoSize,
            photoWidth: rest.photoWidth || basePhotoSize,
            photoHeight: rest.photoHeight || basePhotoSize,
            photoShape: "circle",
            photoBorder: true,
            photoBehindOverlay: true,
            ...rest,
            enabled: side === "back" ? Boolean(backDefault) : Boolean(frontDefault),
        };
    });
};

const mergeSideFields = (folderType, side, savedFields) => {
    const defaults = getDefaultFieldsFor(folderType, side);
    if (!Array.isArray(savedFields) || savedFields.length === 0) return defaults;
    const map = new Map(savedFields.map((f) => [f.key, f]));
    return defaults.map((def) => {
        const match = map.get(def.key);
        return match ? { ...def, ...match } : { ...def, enabled: false };
    });
};

const DEFAULT_OVERLAY_BOX = { x: 50, y: 50, width: 100, height: 100 };

const normalizeOverlayBox = (box) => ({
    x: Number.isFinite(Number(box?.x)) ? Number(box.x) : 50,
    y: Number.isFinite(Number(box?.y)) ? Number(box.y) : 50,
    width: Number.isFinite(Number(box?.width)) ? Math.max(5, Math.min(200, Number(box.width))) : 100,
    height: Number.isFinite(Number(box?.height)) ? Math.max(5, Math.min(200, Number(box.height))) : 100,
});

const buildNormalizedPayload = ({ pageSize, widthIn, heightIn, front, back }) => {
    const safeW = Math.max(1, Math.min(12, Number(widthIn) || 2.125));
    const safeH = Math.max(1, Math.min(12, Number(heightIn) || 3.375));
    const finalW = Number(safeW.toFixed(3));
    const finalH = Number(safeH.toFixed(3));
    const stripSample = (arr) => (arr || []).map(({ sample, ...rest }) => rest);
    return {
        pageSize: pageSize || "cr80",
        orientation: finalW >= finalH ? "landscape" : "portrait",
        widthIn: finalW,
        heightIn: finalH,
        front: {
            backgroundUrl: front?.backgroundUrl || null,
            overlayUrl: front?.overlayUrl || null,
            overlayBox: normalizeOverlayBox(front?.overlayBox),
            fields: stripSample(front?.fields),
        },
        back: {
            backgroundUrl: back?.backgroundUrl || null,
            overlayUrl: back?.overlayUrl || null,
            overlayBox: normalizeOverlayBox(back?.overlayBox),
            fields: stripSample(back?.fields),
        },
    };
};

const IdCardDesignerCanvas = ({
    folderType = "student", // "student" | "staff"
    onBack,
    design = null, // { id, name, template, draft, history } | null (new independent card)
    isActiveDesign = false,
    defaultDesignName = "",
    onBucketUpdated,
    onDeleted,
}) => {
    const isStaff = folderType === "staff";
    const folderLabel = isStaff ? "Staff" : "Students";

    const filterPreviousVersions = (rawHistory, currentTpl) => {
        if (!Array.isArray(rawHistory)) return [];
        if (!currentTpl) return rawHistory;
        return rawHistory.filter(
            (h) =>
                h &&
                (currentTpl.version
                    ? Number(h.version) !== Number(currentTpl.version)
                    : h.publishedAt !== currentTpl.publishedAt)
        );
    };

    const [designId, setDesignId] = useState(design?.id || null);
    const [designName, setDesignName] = useState(
        design?.name || defaultDesignName || `${isStaff ? "Staff" : "Student"} ID Card`
    );
    const [publishedTemplate, setPublishedTemplate] = useState(design?.template || null);
    const [versionHistory, setVersionHistory] = useState(() =>
        filterPreviousVersions(design?.history, design?.template)
    );
    const [isActive, setIsActive] = useState(Boolean(isActiveDesign));
    const [activating, setActivating] = useState(false);
    const [deletingVersionKey, setDeletingVersionKey] = useState(null);
    const [restoredVersionNum, setRestoredVersionNum] = useState(null);
    const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);

    const [activeSide, setActiveSide] = useState("front"); // "front" | "back"
    const [pageSize, setPageSize] = useState("cr80");
    const [orientation, setOrientation] = useState("portrait");
    const [widthIn, setWidthIn] = useState(2.125);
    const [heightIn, setHeightIn] = useState(3.375);

    const [frontBg, setFrontBg] = useState(null);
    const [backBg, setBackBg] = useState(null);
    const [frontOverlay, setFrontOverlay] = useState(null);
    const [backOverlay, setBackOverlay] = useState(null);
    const [frontOverlayBox, setFrontOverlayBox] = useState(() => ({ ...DEFAULT_OVERLAY_BOX }));
    const [backOverlayBox, setBackOverlayBox] = useState(() => ({ ...DEFAULT_OVERLAY_BOX }));
    const [editingOverlay, setEditingOverlay] = useState(false);
    const [frontFields, setFrontFields] = useState(() => getDefaultFieldsFor(folderType, "front"));
    const [backFields, setBackFields] = useState(() => getDefaultFieldsFor(folderType, "back"));

    const [selectedKey, setSelectedKey] = useState(isStaff ? "staffName" : "studentName");
    const [saving, setSaving] = useState(false);
    const [savingDraft, setSavingDraft] = useState(false);
    const [discardingDraft, setDiscardingDraft] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [showCenterGuide, setShowCenterGuide] = useState(false);
    const [hasDraft, setHasDraft] = useState(Boolean(design?.draft));
    const [lastDraftSavedAt, setLastDraftSavedAt] = useState(design?.draft?.updatedAt || null);
    const [activeDockPanel, setActiveDockPanel] = useState(null);

    const fileInputRef = useRef(null);
    const overlayInputRef = useRef(null);
    const stageWrapRef = useRef(null);
    const stageRef = useRef(null);
    const dragRef = useRef(null);
    const resizeRef = useRef(null);
    const hasHydratedRef = useRef(false);
    const lastSavedSnapshotRef = useRef("");
    const [stageScale, setStageScale] = useState(1);
    const [zoomMode, setZoomMode] = useState("fit");

    const safeWidthIn = Math.max(1, Math.min(12, Number(widthIn) || 2.125));
    const safeHeightIn = Math.max(1, Math.min(12, Number(heightIn) || 3.375));
    const stageW = Math.round(safeWidthIn * ID_CARD_DPI);
    const stageH = Math.round(safeHeightIn * ID_CARD_DPI);
    const effectiveScale = zoomMode === "fit" ? stageScale : Number(zoomMode);
    const zoomPercent = Math.round(effectiveScale * 100);

    const currentBg = activeSide === "front" ? frontBg : backBg;
    const currentOverlay = activeSide === "front" ? frontOverlay : backOverlay;
    const currentOverlayBox = activeSide === "front" ? frontOverlayBox : backOverlayBox;
    const setCurrentOverlayBox = activeSide === "front" ? setFrontOverlayBox : setBackOverlayBox;
    const currentHasArt = Boolean(currentBg || currentOverlay);
    const currentFields = activeSide === "front" ? frontFields : backFields;
    const setCurrentFields = activeSide === "front" ? setFrontFields : setBackFields;

    const handleZoomStep = (delta) => {
        const base = zoomMode === "fit" ? stageScale : Number(zoomMode);
        const next = Math.max(0.25, Math.min(2, Math.round((base + delta) * 20) / 20));
        setZoomMode(next);
    };

    const hydrateFromSource = (source, isDraftSource, { markDirty = false } = {}) => {
        const initSize = source?.pageSize || "cr80";
        const initOrient = source?.orientation || "portrait";
        const defaultDims = getPresetDims(initSize, initOrient);
        const initW = Number(source?.widthIn) > 0 ? Number(source.widthIn) : defaultDims.widthIn;
        const initH = Number(source?.heightIn) > 0 ? Number(source.heightIn) : defaultDims.heightIn;

        const fBg = source?.front?.backgroundUrl || null;
        const bBg = source?.back?.backgroundUrl || null;
        const fOverlay = source?.front?.overlayUrl || null;
        const bOverlay = source?.back?.overlayUrl || null;
        const fOvBox = normalizeOverlayBox(source?.front?.overlayBox);
        const bOvBox = normalizeOverlayBox(source?.back?.overlayBox);
        const fFields = mergeSideFields(folderType, "front", source?.front?.fields);
        const bFields = mergeSideFields(folderType, "back", source?.back?.fields);

        setPageSize(initSize);
        setOrientation(initOrient);
        setWidthIn(initW);
        setHeightIn(initH);
        setFrontBg(fBg);
        setBackBg(bBg);
        setFrontOverlay(fOverlay);
        setBackOverlay(bOverlay);
        setFrontOverlayBox(fOvBox);
        setBackOverlayBox(bOvBox);
        setEditingOverlay(false);
        setFrontFields(fFields);
        setBackFields(bFields);
        setActiveSide("front");
        const firstEnabled = fFields.find((f) => f.enabled);
        setSelectedKey(firstEnabled ? firstEnabled.key : fFields[0]?.key || "photo");
        if (!markDirty) {
            setHasDraft(Boolean(isDraftSource));
            setLastDraftSavedAt(isDraftSource ? source?.updatedAt || null : null);
            lastSavedSnapshotRef.current = JSON.stringify(
                buildNormalizedPayload({
                    pageSize: initSize,
                    widthIn: initW,
                    heightIn: initH,
                    front: { backgroundUrl: fBg, overlayUrl: fOverlay, overlayBox: fOvBox, fields: fFields },
                    back: { backgroundUrl: bBg, overlayUrl: bOverlay, overlayBox: bOvBox, fields: bFields },
                })
            );
        }
        hasHydratedRef.current = true;
    };

    useEffect(() => {
        const nextId = design?.id || null;
        const nextName = design?.name || defaultDesignName || `${isStaff ? "Staff" : "Student"} ID Card`;
        const nextTpl = design?.template || null;
        const nextHist = filterPreviousVersions(design?.history, nextTpl);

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
    }, [design, folderType]);

    useEffect(() => {
        setIsActive(Boolean(isActiveDesign));
    }, [isActiveDesign]);

    const handleMarkAsActive = async () => {
        if (!designId || !publishedTemplate || activating) return;
        try {
            setActivating(true);
            const res = await put(`/design/id-cards/templates/${folderType}/activate`, { designId });
            const data = res?.data || res || {};
            setIsActive(true);
            if (data.bucket) onBucketUpdated?.(data.bucket);
            toast.success(data.message || `"${designName}" is now Active!`);
        } catch (err) {
            toast.error(err?.response?.data || "Failed to mark design as active");
        } finally {
            setActivating(false);
        }
    };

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
            const res = await put(`/design/id-cards/templates/${folderType}/versions/delete`, {
                designId,
                version: ver.version ?? verNum,
                publishedAt: ver.publishedAt,
            });
            const data = res?.data || res || {};
            const nextHist = filterPreviousVersions(data.history, publishedTemplate);
            setVersionHistory(nextHist);
            if (restoredVersionNum === verNum) setRestoredVersionNum(null);
            if (data.bucket) onBucketUpdated?.(data.bucket);
            toast.success(`Deleted version v${verNum}`);
        } catch (err) {
            toast.error(err?.response?.data || "Failed to delete version");
        } finally {
            setDeletingVersionKey(null);
        }
    };

    // When switching side, ensure selectedKey points to an enabled field on that side
    const handleSideSwitch = (nextSide) => {
        setActiveSide(nextSide);
        setEditingOverlay(false);
        const list = nextSide === "front" ? frontFields : backFields;
        const currentStillEnabled = list.find((f) => f.key === selectedKey && f.enabled);
        if (!currentStillEnabled) {
            const firstEnabled = list.find((f) => f.enabled) || list[0];
            if (firstEnabled) setSelectedKey(firstEnabled.key);
        }
    };

    const currentPayload = useMemo(
        () =>
            buildNormalizedPayload({
                pageSize,
                widthIn,
                heightIn,
                front: { backgroundUrl: frontBg, overlayUrl: frontOverlay, overlayBox: frontOverlayBox, fields: frontFields },
                back: { backgroundUrl: backBg, overlayUrl: backOverlay, overlayBox: backOverlayBox, fields: backFields },
            }),
        [pageSize, widthIn, heightIn, frontBg, frontOverlay, frontOverlayBox, frontFields, backBg, backOverlay, backOverlayBox, backFields]
    );
    const currentSerialized = useMemo(() => JSON.stringify(currentPayload), [currentPayload]);
    const isDirty = hasHydratedRef.current && currentSerialized !== lastSavedSnapshotRef.current;

    useEffect(() => {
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
    }, [stageW, stageH]);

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
            const w = safeWidthIn;
            const h = safeHeightIn;
            if ((nextOrient === "landscape" && h > w) || (nextOrient === "portrait" && w > h)) {
                setWidthIn(h);
                setHeightIn(w);
            }
        }
    };

    const selectedField = useMemo(
        () => currentFields.find((f) => f.key === selectedKey) || currentFields[0],
        [currentFields, selectedKey]
    );

    const updateField = (key, patch) => {
        setCurrentFields((prev) => prev.map((f) => (f.key === key ? { ...f, ...patch } : f)));
    };

    // Keyboard arrow-key fine nudging for the overlay (when editing) or selected field (0.25%, Shift = 1%)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
            const tag = document.activeElement?.tagName;
            if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.activeElement?.isContentEditable) {
                return;
            }
            const step = e.shiftKey ? 1 : 0.25;
            if (editingOverlay && currentOverlay) {
                e.preventDefault();
                setCurrentOverlayBox((prev) => {
                    let nextX = Number(prev.x) || 50;
                    let nextY = Number(prev.y) || 50;
                    if (e.key === "ArrowLeft") nextX = Math.max(-50, Math.min(150, nextX - step));
                    if (e.key === "ArrowRight") nextX = Math.max(-50, Math.min(150, nextX + step));
                    if (e.key === "ArrowUp") nextY = Math.max(-50, Math.min(150, nextY - step));
                    if (e.key === "ArrowDown") nextY = Math.max(-50, Math.min(150, nextY + step));
                    return { ...prev, x: Number(nextX.toFixed(2)), y: Number(nextY.toFixed(2)) };
                });
                return;
            }
            if (!selectedField || !selectedField.enabled) return;
            e.preventDefault();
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
    }, [selectedField, activeSide, editingOverlay, currentOverlay]);

    const handleBackgroundUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            toast.error("Please select an image file (PNG, JPG, WebP)");
            return;
        }
        if (file.size > 15 * 1024 * 1024) {
            toast.error("Image must be smaller than 15 MB");
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (activeSide === "front") {
                setFrontBg(reader.result);
            } else {
                setBackBg(reader.result);
            }
            toast.success(`${activeSide === "front" ? "Front" : "Back"} background loaded!`);
        };
        reader.readAsDataURL(file);
        e.target.value = "";
    };

    const handleOverlayUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            toast.error("Please select a transparent PNG or WebP overlay image");
            return;
        }
        if (file.size > 15 * 1024 * 1024) {
            toast.error("Overlay image must be smaller than 15 MB");
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (activeSide === "front") {
                setFrontOverlay(reader.result);
                setFrontOverlayBox({ ...DEFAULT_OVERLAY_BOX });
            } else {
                setBackOverlay(reader.result);
                setBackOverlayBox({ ...DEFAULT_OVERLAY_BOX });
            }
            setEditingOverlay(true);
            toast.success(`${activeSide === "front" ? "Front" : "Back"} foreground overlay loaded! Drag or resize handles to adjust.`);
        };
        reader.readAsDataURL(file);
        e.target.value = "";
    };

    const handleRemoveOverlay = () => {
        if (activeSide === "front") {
            setFrontOverlay(null);
            setFrontOverlayBox({ ...DEFAULT_OVERLAY_BOX });
        } else {
            setBackOverlay(null);
            setBackOverlayBox({ ...DEFAULT_OVERLAY_BOX });
        }
        setEditingOverlay(false);
        toast.info(`${activeSide === "front" ? "Front" : "Back"} foreground overlay removed`);
    };

    // Drag overlay to reposition
    const handleOverlayPointerDown = (e) => {
        if (!editingOverlay) return;
        e.stopPropagation();
        e.preventDefault();
        const stageEl = stageRef.current;
        if (!stageEl) return;
        const rect = stageEl.getBoundingClientRect();
        dragRef.current = {
            isOverlay: true,
            startX: e.clientX,
            startY: e.clientY,
            origX: Number(currentOverlayBox.x),
            origY: Number(currentOverlayBox.y),
            rectW: rect.width,
            rectH: rect.height,
        };
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    // Mouse resize handles for Overlay, Photo, QR Code, and Text Box Width
    const handleResizePointerDown = (e, targetType, handle, item) => {
        e.stopPropagation();
        e.preventDefault();
        const stageEl = stageRef.current;
        if (!stageEl) return;
        const rect = stageEl.getBoundingClientRect();
        const scaleX = rect.width / stageW;
        const scaleY = rect.height / stageH;
        resizeRef.current = {
            targetType, // "overlay" | "photo" | "qr" | "text"
            handle,     // "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w"
            key: item?.key,
            startX: e.clientX,
            startY: e.clientY,
            rectW: rect.width,
            rectH: rect.height,
            scaleX,
            scaleY,
            origW:
                targetType === "overlay"
                    ? Number(currentOverlayBox.width)
                    : targetType === "photo"
                        ? Number(item.photoWidth ?? item.photoSize ?? 92)
                        : targetType === "qr"
                            ? Number(item.qrSize || 72)
                            : Number(item.maxWidth) > 0
                                ? Number(item.maxWidth)
                                : Math.min(95, Math.max(25, Math.round(((e.currentTarget.parentElement?.getBoundingClientRect().width || 100) / rect.width) * 100))),
            origH:
                targetType === "overlay"
                    ? Number(currentOverlayBox.height)
                    : targetType === "photo"
                        ? Number(item.photoHeight ?? item.photoSize ?? 92)
                        : Number(item?.qrSize || 72),
            align: item?.align || "center",
        };
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handleResizePointerMove = (e) => {
        const r = resizeRef.current;
        if (!r) return;
        e.stopPropagation();
        const dx = e.clientX - r.startX;
        const dy = e.clientY - r.startY;
        const hSign = r.handle.includes("e") ? 1 : r.handle.includes("w") ? -1 : 0;
        const vSign = r.handle.includes("s") ? 1 : r.handle.includes("n") ? -1 : 0;

        if (r.targetType === "overlay") {
            const dxPct = (dx / r.rectW) * 100;
            const dyPct = (dy / r.rectH) * 100;
            const nextW = hSign !== 0 ? Math.max(5, Math.min(200, r.origW + hSign * dxPct * 2)) : r.origW;
            const nextH = vSign !== 0 ? Math.max(5, Math.min(200, r.origH + vSign * dyPct * 2)) : r.origH;
            setCurrentOverlayBox((prev) => ({
                ...prev,
                width: Number(nextW.toFixed(2)),
                height: Number(nextH.toFixed(2)),
            }));
            return;
        }

        if (r.targetType === "photo") {
            const dxStage = dx / r.scaleX;
            const dyStage = dy / r.scaleY;
            const nextW = hSign !== 0 ? Math.max(24, Math.min(400, Math.round(r.origW + hSign * dxStage * 2))) : r.origW;
            const nextH = vSign !== 0 ? Math.max(24, Math.min(450, Math.round(r.origH + vSign * dyStage * 2))) : r.origH;
            updateField(r.key, { photoWidth: nextW, photoHeight: nextH, photoSize: nextW });
            return;
        }

        if (r.targetType === "qr") {
            const dxStage = dx / r.scaleX;
            const dyStage = dy / r.scaleY;
            const delta = Math.abs(dxStage) >= Math.abs(dyStage) ? hSign * dxStage : vSign * dyStage;
            const nextSize = Math.max(36, Math.min(200, Math.round(r.origW + delta * 2)));
            updateField(r.key, { qrSize: nextSize });
            return;
        }

        if (r.targetType === "text") {
            const dxPct = (dx / r.rectW) * 100;
            const mult = r.align === "center" ? 2 : 1;
            const nextW = Math.max(10, Math.min(100, Math.round(r.origW + hSign * dxPct * mult)));
            updateField(r.key, { maxWidth: nextW });
        }
    };

    const handleResizePointerUp = (e) => {
        if (resizeRef.current) {
            e.stopPropagation();
            resizeRef.current = null;
        }
    };

    const handleFieldPointerDown = (e, field) => {
        e.stopPropagation();
        e.preventDefault();
        setEditingOverlay(false);
        setSelectedKey(field.key);
        const stageEl = stageRef.current;
        if (!stageEl) return;
        const rect = stageEl.getBoundingClientRect();
        dragRef.current = {
            isOverlay: false,
            key: field.key,
            startX: e.clientX,
            startY: e.clientY,
            origX: Number(field.x),
            origY: Number(field.y),
            rectW: rect.width,
            rectH: rect.height,
        };
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handleFieldPointerMove = (e) => {
        if (!dragRef.current) return;
        const { isOverlay, key, startX, startY, origX, origY, rectW, rectH } = dragRef.current;
        const dxPct = ((e.clientX - startX) / rectW) * 100;
        const dyPct = ((e.clientY - startY) / rectH) * 100;

        if (isOverlay) {
            let nextX = Math.max(-50, Math.min(150, origX + dxPct));
            const nextY = Math.max(-50, Math.min(150, origY + dyPct));
            if (Math.abs(nextX - 50) <= 1.2) {
                nextX = 50;
                setShowCenterGuide(true);
            } else {
                setShowCenterGuide(false);
            }
            setCurrentOverlayBox((prev) => ({
                ...prev,
                x: Number(nextX.toFixed(2)),
                y: Number(nextY.toFixed(2)),
            }));
            return;
        }

        let nextX = Math.max(2, Math.min(98, origX + dxPct));
        const nextY = Math.max(2, Math.min(98, origY + dyPct));

        if (Math.abs(nextX - 50) <= 1.2) {
            nextX = 50;
            setShowCenterGuide(true);
        } else {
            setShowCenterGuide(false);
        }

        updateField(key, {
            x: Number(nextX.toFixed(2)),
            y: Number(nextY.toFixed(2)),
        });
    };

    const handleFieldPointerUp = () => {
        dragRef.current = null;
        setShowCenterGuide(false);
    };

    const handleSaveDraft = async ({ silent = false } = {}) => {
        if (!isDirty || saving || savingDraft || resetting || discardingDraft) return;
        const payloadToSave = currentPayload;
        const snapshotAtSave = currentSerialized;
        try {
            setSavingDraft(true);
            const res = await put(`/design/id-cards/templates/${folderType}/draft`, {
                designId,
                name: designName.trim() || `${isStaff ? "Staff" : "Student"} ID Card`,
                draft: payloadToSave,
            });
            const data = res?.data || res || {};
            const savedDraft = data.draft || null;
            if (data.designId) setDesignId(data.designId);
            if (data.bucket) onBucketUpdated?.(data.bucket);
            if (savedDraft) {
                const nextFrontBg = savedDraft.front?.backgroundUrl || null;
                const nextBackBg = savedDraft.back?.backgroundUrl || null;
                const nextFrontOv = savedDraft.front?.overlayUrl || null;
                const nextBackOv = savedDraft.back?.overlayUrl || null;
                setFrontBg(nextFrontBg);
                setBackBg(nextBackBg);
                setFrontOverlay(nextFrontOv);
                setBackOverlay(nextBackOv);
                setHasDraft(true);
                setLastDraftSavedAt(savedDraft.updatedAt || new Date().toISOString());
                lastSavedSnapshotRef.current = JSON.stringify(
                    buildNormalizedPayload({
                        pageSize: savedDraft.pageSize || pageSize,
                        widthIn: savedDraft.widthIn || safeWidthIn,
                        heightIn: savedDraft.heightIn || safeHeightIn,
                        front: { backgroundUrl: nextFrontBg, overlayUrl: nextFrontOv, overlayBox: frontOverlayBox, fields: frontFields },
                        back: { backgroundUrl: nextBackBg, overlayUrl: nextBackOv, overlayBox: backOverlayBox, fields: backFields },
                    })
                );
            } else {
                lastSavedSnapshotRef.current = snapshotAtSave;
            }
            if (!silent) toast.success("Draft saved");
        } catch (err) {
            if (!silent) {
                toast.error(err?.response?.data || err?.message || "Failed to save draft");
            }
        } finally {
            setSavingDraft(false);
        }
    };

    // 5-second dirty-checked autosave
    useEffect(() => {
        if (!isDirty || saving || savingDraft || resetting || discardingDraft) return;
        const timer = setTimeout(() => {
            handleSaveDraft({ silent: true });
        }, 5000);
        return () => clearTimeout(timer);
    }, [isDirty, currentSerialized, saving, savingDraft, resetting, discardingDraft]);

    const handleDiscardDraft = async () => {
        try {
            setDiscardingDraft(true);
            const res = await put(`/design/id-cards/templates/${folderType}/draft`, {
                designId,
                draft: null,
            });
            const data = res?.data || res || {};
            if (data.bucket) onBucketUpdated?.(data.bucket);
            toast.success("Draft discarded");
            setRestoredVersionNum(null);
            if (!publishedTemplate) {
                // Draft-only card removed -> return to folder
                onBack?.();
            } else {
                hydrateFromSource(publishedTemplate, false);
            }
        } catch (err) {
            toast.error(err?.response?.data || err?.message || "Failed to discard draft");
        } finally {
            setDiscardingDraft(false);
        }
    };

    const handlePublish = async () => {
        if (!frontBg && !frontOverlay) {
            toast.error("Please upload at least a Front background or foreground overlay before publishing");
            setActiveSide("front");
            return;
        }
        try {
            setSaving(true);
            const res = await put(`/design/id-cards/templates/${folderType}`, {
                designId,
                name: designName.trim() || `${isStaff ? "Staff" : "Student"} ID Card`,
                template: currentPayload,
            });
            const data = res?.data || res || {};
            const saved = data.template || null;
            const savedDesign = data.design || null;
            const nextHistory = filterPreviousVersions(data.history, saved);
            toast.success(data.message || "ID card design published!");
            if (savedDesign?.id) {
                setDesignId(savedDesign.id);
                if (data.bucket?.activeDesignId) {
                    setIsActive(data.bucket.activeDesignId === savedDesign.id);
                }
            }
            if (savedDesign?.name) setDesignName(savedDesign.name);
            if (saved) {
                const nextFrontBg = saved.front?.backgroundUrl || null;
                const nextBackBg = saved.back?.backgroundUrl || null;
                const nextFrontOv = saved.front?.overlayUrl || null;
                const nextBackOv = saved.back?.overlayUrl || null;
                setFrontBg(nextFrontBg);
                setBackBg(nextBackBg);
                setFrontOverlay(nextFrontOv);
                setBackOverlay(nextBackOv);
                setPublishedTemplate(saved);
                setVersionHistory(nextHistory);
                setHasDraft(false);
                setLastDraftSavedAt(null);
                setRestoredVersionNum(null);
                lastSavedSnapshotRef.current = JSON.stringify(
                    buildNormalizedPayload({
                        pageSize: saved.pageSize || pageSize,
                        widthIn: saved.widthIn || safeWidthIn,
                        heightIn: saved.heightIn || safeHeightIn,
                        front: { backgroundUrl: nextFrontBg, overlayUrl: nextFrontOv, overlayBox: frontOverlayBox, fields: frontFields },
                        back: { backgroundUrl: nextBackBg, overlayUrl: nextBackOv, overlayBox: backOverlayBox, fields: backFields },
                    })
                );
            }
            if (data.bucket) onBucketUpdated?.(data.bucket);
        } catch (err) {
            toast.error(err?.response?.data || err?.message || "Failed to publish ID card design");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteDesign = async () => {
        if (!designId) {
            onBack?.();
            return;
        }
        try {
            setResetting(true);
            const res = await put(`/design/id-cards/templates/${folderType}`, {
                designId,
                deleteDesign: true,
                template: null,
            });
            const data = res?.data || res || {};
            toast.success(`"${designName}" deleted.`);
            if (data.bucket) onBucketUpdated?.(data.bucket);
            onDeleted?.(data.bucket);
        } catch (err) {
            toast.error("Failed to delete ID card design");
        } finally {
            setResetting(false);
        }
    };

    const getTransformForAlign = (align) => {
        if (align === "left") return "translate(0%, -50%)";
        if (align === "right") return "translate(-100%, -50%)";
        return "translate(-50%, -50%)";
    };

    const getPhotoRadiusClass = (shape) => {
        if (shape === "square") return "rounded-none";
        if (shape === "rounded") return "rounded-xl";
        return "rounded-full";
    };

    return (
        <div className="flex flex-col gap-3 m-0">
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleBackgroundUpload}
                className="hidden"
            />
            <input
                ref={overlayInputRef}
                type="file"
                accept="image/png,image/webp,image/*"
                onChange={handleOverlayUpload}
                className="hidden"
            />

            {/* Cardless Top Bar (Zero Margin) */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 m-0">
                <div className="flex flex-wrap items-center gap-2.5">
                    {onBack && (
                        <button
                            type="button"
                            onClick={onBack}
                            title={`Back to ${folderLabel} ID Cards`}
                            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                            <Icon icon="ph:arrow-left-bold" className="w-4 h-4" />
                            <span>Back</span>
                        </button>
                    )}

                    {/* Editable Card Design Name */}
                    <input
                        type="text"
                        value={designName}
                        onChange={(e) => setDesignName(e.target.value)}
                        placeholder={`${isStaff ? "Staff" : "Student"} ID Card Name`}
                        title="Rename this ID card design"
                        className="h-9 w-40 sm:w-48 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                    />

                    {/* Front / Back Switcher */}
                    <div className="inline-flex h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] p-0.5">
                        {[
                            { id: "front", label: "Front", hasBg: Boolean(frontBg || frontOverlay) },
                            { id: "back", label: "Back", hasBg: Boolean(backBg || backOverlay) },
                        ].map((side) => (
                            <button
                                key={side.id}
                                type="button"
                                onClick={() => handleSideSwitch(side.id)}
                                className={`px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${activeSide === side.id
                                    ? "bg-primary-600 text-white shadow-sm"
                                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                                    }`}
                            >
                                <span>{side.label}</span>
                                <span
                                    className={`h-1.5 w-1.5 rounded-full ${side.hasBg
                                        ? activeSide === side.id
                                            ? "bg-emerald-300"
                                            : "bg-emerald-500"
                                        : activeSide === side.id
                                            ? "bg-white/40"
                                            : "bg-slate-300 dark:bg-slate-600"
                                        }`}
                                />
                            </button>
                        ))}
                    </div>

                    {restoredVersionNum && (
                        <span className="h-9 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold border bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30 whitespace-nowrap">
                            <Icon icon="ph:clock-counter-clockwise-duotone" className="w-4 h-4" />
                            Restored v{restoredVersionNum}
                        </span>
                    )}

                    {/* Active Badge or Mark as Active Button */}
                    {publishedTemplate && (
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
                    ) : !publishedTemplate ? (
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
                        ) : publishedTemplate ? (
                            <>
                                <Icon icon="ph:check-circle-duotone" className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <span>All changes published</span>
                            </>
                        ) : (
                            <span>Upload front &amp; back backgrounds to get started</span>
                        )}
                    </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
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
                        onClick={handlePublish}
                        isLoading={saving}
                        disabled={saving || resetting || discardingDraft}
                    />
                </div>
            </div>

            {/* Full-Height Interactive ID Card Canvas with Floating Glass Toolbar Overlay */}
            <div className="relative">
                <div
                    ref={stageWrapRef}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 overflow-auto custom-scrollbar h-[calc(100vh-148px)] min-h-[460px]"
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
                                className="relative bg-white select-none overflow-hidden shadow-md rounded-lg"
                                style={{
                                    width: stageW,
                                    height: stageH,
                                    transform: `scale(${effectiveScale})`,
                                    transformOrigin: "top left",
                                    flexShrink: 0,
                                }}
                            >
                                {/* Layer 1: Base Background */}
                                {currentBg && (
                                    <img
                                        src={currentBg}
                                        alt={`${folderLabel} ID Card ${activeSide} Background`}
                                        draggable={false}
                                        className="absolute inset-0 w-full h-full object-fill pointer-events-none z-0"
                                    />
                                )}

                                {/* Empty State when neither Background nor Overlay is uploaded */}
                                {!currentHasArt && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-gradient-to-br from-slate-50 to-slate-100 border-2 border-dashed border-slate-300 m-3 rounded-xl">
                                        <Icon
                                            icon={activeSide === "front" ? "ph:identification-card-duotone" : "ph:cards-duotone"}
                                            className="w-9 h-9 text-slate-300 mb-1.5"
                                        />
                                        <h4 className="text-xs font-bold text-slate-700 mb-0.5">
                                            Upload {activeSide === "front" ? "Front" : "Back"} Background
                                        </h4>
                                        <p className="text-[9px] text-slate-500 max-w-[200px] mb-3">
                                            {safeWidthIn.toFixed(2)}" × {safeHeightIn.toFixed(2)}" ({orientation})
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="px-2.5 py-1.5 rounded-md bg-primary-600 hover:bg-primary-700 text-white text-[10px] font-semibold inline-flex items-center gap-1"
                                        >
                                            <Icon icon="ph:upload-simple-bold" className="w-3 h-3" />
                                            Upload {activeSide === "front" ? "Front" : "Back"}
                                        </button>
                                    </div>
                                )}

                                {/* Layer 3: Foreground Overlay (Transparent PNG sits ABOVE behind-overlay photo & BELOW text/QR) */}
                                {currentOverlay && (
                                    <div
                                        onPointerDown={handleOverlayPointerDown}
                                        onPointerMove={handleFieldPointerMove}
                                        onPointerUp={handleFieldPointerUp}
                                        onPointerCancel={handleFieldPointerUp}
                                        style={{
                                            position: "absolute",
                                            left: `${currentOverlayBox.x}%`,
                                            top: `${currentOverlayBox.y}%`,
                                            width: `${currentOverlayBox.width}%`,
                                            height: `${currentOverlayBox.height}%`,
                                            transform: "translate(-50%, -50%)",
                                            zIndex: editingOverlay ? 28 : 12,
                                            cursor: editingOverlay ? "move" : "default",
                                            pointerEvents: editingOverlay ? "auto" : "none",
                                            touchAction: "none",
                                        }}
                                        className={editingOverlay ? "ring-2 ring-dashed ring-violet-500 bg-violet-500/5" : ""}
                                    >
                                        <img
                                            src={currentOverlay}
                                            alt={`${folderLabel} ID Card ${activeSide} Foreground Overlay`}
                                            draggable={false}
                                            className="w-full h-full object-fill pointer-events-none"
                                        />
                                        {editingOverlay &&
                                            [
                                                { h: "nw", pos: "-top-1.5 -left-1.5", cur: "nwse-resize" },
                                                { h: "ne", pos: "-top-1.5 -right-1.5", cur: "nesw-resize" },
                                                { h: "sw", pos: "-bottom-1.5 -left-1.5", cur: "nesw-resize" },
                                                { h: "se", pos: "-bottom-1.5 -right-1.5", cur: "nwse-resize" },
                                                { h: "n", pos: "-top-1.5 left-1/2 -translate-x-1/2", cur: "ns-resize" },
                                                { h: "s", pos: "-bottom-1.5 left-1/2 -translate-x-1/2", cur: "ns-resize" },
                                                { h: "w", pos: "top-1/2 -left-1.5 -translate-y-1/2", cur: "ew-resize" },
                                                { h: "e", pos: "top-1/2 -right-1.5 -translate-y-1/2", cur: "ew-resize" },
                                            ].map((hd) => (
                                                <div
                                                    key={hd.h}
                                                    onPointerDown={(e) => handleResizePointerDown(e, "overlay", hd.h)}
                                                    onPointerMove={handleResizePointerMove}
                                                    onPointerUp={handleResizePointerUp}
                                                    onPointerCancel={handleResizePointerUp}
                                                    style={{ cursor: hd.cur }}
                                                    className={`absolute ${hd.pos} w-3 h-3 rounded-full bg-white border-2 border-violet-600 shadow z-30`}
                                                />
                                            ))}
                                    </div>
                                )}

                                {/* Magnetic Center Snap Guide */}
                                {showCenterGuide && (
                                    <div
                                        className="absolute top-0 bottom-0 left-1/2 w-[2px] bg-primary-500/70 pointer-events-none z-30"
                                        style={{ transform: "translateX(-50%)" }}
                                    />
                                )}

                                {/* Layer 2 (Behind-Overlay Photo at z-5) & Layer 4 (Text/QR/Above-Overlay Photo at z-18/25) */}
                                {currentHasArt &&
                                    currentFields
                                        .filter((f) => f.enabled)
                                        .map((f) => {
                                            const isSelected = f.key === selectedKey;
                                            const isBehindPhoto = f.key === "photo" && f.photoBehindOverlay !== false;
                                            const fieldZ = isBehindPhoto ? 5 : isSelected ? 25 : 18;
                                            const photoW = Number(f.photoWidth ?? f.photoSize ?? 92);
                                            const photoH = Number(f.photoHeight ?? f.photoSize ?? 92);
                                            const showBorder = f.photoBorder !== false;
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
                                                        width: f.key !== "photo" && f.key !== "qrCode" && Number(f.maxWidth) > 0 ? `${f.maxWidth}%` : undefined,
                                                        transform: getTransformForAlign(f.align),
                                                        cursor: "move",
                                                        touchAction: "none",
                                                        zIndex: fieldZ,
                                                    }}
                                                    className={`group rounded transition-shadow ${isSelected
                                                        ? "ring-2 ring-primary-500 bg-primary-500/10"
                                                        : "hover:ring-1 hover:ring-primary-400/70"
                                                        }`}
                                                >
                                                    {f.key === "qrCode" ? (
                                                        <div className="p-0.5">
                                                            <QRCodeSVG
                                                                value={`${folderType.toUpperCase()}-ID-PREVIEW`}
                                                                size={Number(f.qrSize || 72)}
                                                                level="M"
                                                                bgColor="transparent"
                                                                fgColor={f.color || "#0f172a"}
                                                            />
                                                        </div>
                                                    ) : f.key === "photo" ? (
                                                        <div
                                                            className={`flex flex-col items-center justify-center bg-slate-200/90 overflow-hidden ${showBorder ? "border-2" : "border-0"} ${getPhotoRadiusClass(f.photoShape)}`}
                                                            style={{
                                                                width: photoW,
                                                                height: photoH,
                                                                borderColor: showBorder ? (f.color || "#4f46e5") : "transparent",
                                                            }}
                                                        >
                                                            <Icon
                                                                icon={isStaff ? "ph:user-tie-duotone" : "ph:user-duotone"}
                                                                className="w-1/2 h-1/2 text-slate-500"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div
                                                            className={`px-1.5 py-0.5 ${Number(f.maxWidth) > 0 ? "w-full whitespace-normal break-words" : "whitespace-nowrap"}`}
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

                                                    {/* Mouse Drag Resize Handles for Selected Field */}
                                                    {isSelected && !editingOverlay && (
                                                        <>
                                                            {f.key === "photo" &&
                                                                [
                                                                    { h: "nw", pos: "-top-1.5 -left-1.5", cur: "nwse-resize" },
                                                                    { h: "ne", pos: "-top-1.5 -right-1.5", cur: "nesw-resize" },
                                                                    { h: "sw", pos: "-bottom-1.5 -left-1.5", cur: "nesw-resize" },
                                                                    { h: "se", pos: "-bottom-1.5 -right-1.5", cur: "nwse-resize" },
                                                                    { h: "n", pos: "-top-1.5 left-1/2 -translate-x-1/2", cur: "ns-resize" },
                                                                    { h: "s", pos: "-bottom-1.5 left-1/2 -translate-x-1/2", cur: "ns-resize" },
                                                                    { h: "w", pos: "top-1/2 -left-1.5 -translate-y-1/2", cur: "ew-resize" },
                                                                    { h: "e", pos: "top-1/2 -right-1.5 -translate-y-1/2", cur: "ew-resize" },
                                                                ].map((hd) => (
                                                                    <div
                                                                        key={hd.h}
                                                                        onPointerDown={(e) => handleResizePointerDown(e, "photo", hd.h, f)}
                                                                        onPointerMove={handleResizePointerMove}
                                                                        onPointerUp={handleResizePointerUp}
                                                                        onPointerCancel={handleResizePointerUp}
                                                                        style={{ cursor: hd.cur }}
                                                                        className={`absolute ${hd.pos} w-2.5 h-2.5 rounded-full bg-white border-2 border-primary-600 shadow z-30`}
                                                                    />
                                                                ))}
                                                            {f.key === "qrCode" &&
                                                                [
                                                                    { h: "nw", pos: "-top-1.5 -left-1.5", cur: "nwse-resize" },
                                                                    { h: "ne", pos: "-top-1.5 -right-1.5", cur: "nesw-resize" },
                                                                    { h: "sw", pos: "-bottom-1.5 -left-1.5", cur: "nesw-resize" },
                                                                    { h: "se", pos: "-bottom-1.5 -right-1.5", cur: "nwse-resize" },
                                                                ].map((hd) => (
                                                                    <div
                                                                        key={hd.h}
                                                                        onPointerDown={(e) => handleResizePointerDown(e, "qr", hd.h, f)}
                                                                        onPointerMove={handleResizePointerMove}
                                                                        onPointerUp={handleResizePointerUp}
                                                                        onPointerCancel={handleResizePointerUp}
                                                                        style={{ cursor: hd.cur }}
                                                                        className={`absolute ${hd.pos} w-2.5 h-2.5 rounded-full bg-white border-2 border-primary-600 shadow z-30`}
                                                                    />
                                                                ))}
                                                            {f.key !== "photo" && f.key !== "qrCode" &&
                                                                [
                                                                    { h: "w", pos: "top-1/2 -left-1.5 -translate-y-1/2", cur: "ew-resize" },
                                                                    { h: "e", pos: "top-1/2 -right-1.5 -translate-y-1/2", cur: "ew-resize" },
                                                                ].map((hd) => (
                                                                    <div
                                                                        key={hd.h}
                                                                        onPointerDown={(e) => handleResizePointerDown(e, "text", hd.h, f)}
                                                                        onPointerMove={handleResizePointerMove}
                                                                        onPointerUp={handleResizePointerUp}
                                                                        onPointerCancel={handleResizePointerUp}
                                                                        style={{ cursor: hd.cur }}
                                                                        title="Drag to set text wrap width"
                                                                        className={`absolute ${hd.pos} w-2 h-3.5 rounded-full bg-white border-2 border-primary-600 shadow z-30`}
                                                                    />
                                                                ))}
                                                        </>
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
                                const vW = Math.round(Math.max(1, Math.min(12, Number(ver.widthIn) || 2.125)) * ID_CARD_DPI);
                                const vH = Math.round(Math.max(1, Math.min(12, Number(ver.heightIn) || 3.375)) * ID_CARD_DPI);
                                const thumbScale = Math.min(115 / vW, 108 / vH);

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
                                        <div className="grid grid-cols-2 gap-1.5 h-28 mb-2">
                                            {[
                                                { label: "Front", side: ver.front, sideKey: "front" },
                                                { label: "Back", side: ver.back, sideKey: "back" },
                                            ].map((s) => {
                                                const ovBox = normalizeOverlayBox(s.side?.overlayBox);
                                                const sideFields = mergeSideFields(folderType, s.sideKey, s.side?.fields);
                                                return (
                                                    <div
                                                        key={s.label}
                                                        className="relative rounded-md overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center"
                                                    >
                                                        {s.side?.backgroundUrl || s.side?.overlayUrl ? (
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
                                                                    {s.side.backgroundUrl && (
                                                                        <img
                                                                            src={s.side.backgroundUrl}
                                                                            alt={s.label}
                                                                            className="absolute inset-0 w-full h-full object-fill z-0"
                                                                        />
                                                                    )}
                                                                    {s.side.overlayUrl && (
                                                                        <img
                                                                            src={s.side.overlayUrl}
                                                                            alt={`${s.label} overlay`}
                                                                            style={{
                                                                                position: "absolute",
                                                                                left: `${ovBox.x - ovBox.width / 2}%`,
                                                                                top: `${ovBox.y - ovBox.height / 2}%`,
                                                                                width: `${ovBox.width}%`,
                                                                                height: `${ovBox.height}%`,
                                                                            }}
                                                                            className="object-fill z-[12]"
                                                                        />
                                                                    )}
                                                                    {sideFields
                                                                        .filter((f) => f.enabled)
                                                                        .map((f) => {
                                                                            const isBehind = f.key === "photo" && f.photoBehindOverlay !== false;
                                                                            const pW = Number(f.photoWidth ?? f.photoSize ?? 92);
                                                                            const pH = Number(f.photoHeight ?? f.photoSize ?? 92);
                                                                            return (
                                                                                <div
                                                                                    key={f.key}
                                                                                    style={{
                                                                                        position: "absolute",
                                                                                        left: `${f.x}%`,
                                                                                        top: `${f.y}%`,
                                                                                        width: f.key !== "photo" && f.key !== "qrCode" && Number(f.maxWidth) > 0 ? `${f.maxWidth}%` : undefined,
                                                                                        transform: getTransformForAlign(f.align),
                                                                                        zIndex: isBehind ? 5 : 20,
                                                                                    }}
                                                                                >
                                                                                    {f.key === "qrCode" ? (
                                                                                        <div
                                                                                            className="bg-slate-800/80 rounded-sm"
                                                                                            style={{ width: Number(f.qrSize || 72), height: Number(f.qrSize || 72) }}
                                                                                        />
                                                                                    ) : f.key === "photo" ? (
                                                                                        <div
                                                                                            className={`bg-slate-300/90 ${getPhotoRadiusClass(f.photoShape)}`}
                                                                                            style={{ width: pW, height: pH }}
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
                                                                            );
                                                                        })}
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <span className="text-[9px] text-slate-400">No {s.label}</span>
                                                        )}
                                                    </div>
                                                );
                                            })}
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
                                                {Number(ver.widthIn || 2.125).toFixed(2)}" × {Number(ver.heightIn || 3.375).toFixed(2)}"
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
                    pageSizePresets={ID_CARD_SIZE_PRESETS}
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
                    hasBackground={Boolean(currentBg)}
                    onUploadBackground={() => fileInputRef.current?.click()}
                    fieldsLabel={`${activeSide === "front" ? "Front" : "Back"} Fields`}
                    fields={currentFields}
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
                    extraItems={[
                        { id: "div-overlay", type: "divider" },
                        {
                            id: "overlay",
                            panel: "overlay",
                            icon: "ph:stack-duotone",
                            title: currentOverlay
                                ? `Foreground Overlay Active (${activeSide})`
                                : `Upload Foreground Overlay PNG (${activeSide})`,
                            active: Boolean(currentOverlay),
                        },
                        {
                            id: "flip-side",
                            icon: "ph:arrows-left-right-bold",
                            title: `Flip to ${activeSide === "front" ? "Back" : "Front"} Side`,
                            active: activeSide === "back",
                            onClick: () => handleSideSwitch(activeSide === "front" ? "back" : "front"),
                        },
                    ]}
                    renderExtraPopover={(panel, close) => {
                        if (panel !== "overlay") return null;
                        return (
                            <>
                                <div className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-slate-700/70">
                                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                                        Foreground Overlay ({activeSide === "front" ? "Front" : "Back"})
                                    </span>
                                    <span className="text-[11px] font-semibold text-primary-600 dark:text-primary-400">
                                        {currentOverlay ? "Active" : "None"}
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mb-0">
                                    Upload a transparent PNG frame/mask. Photos set to <strong>Behind Overlay</strong> tuck cleanly behind it while text &amp; QR stay on top.
                                </p>
                                {currentOverlay && (
                                    <div className="space-y-2 pt-1">
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingOverlay((v) => !v);
                                                    close();
                                                }}
                                                className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${editingOverlay
                                                    ? "bg-violet-600 border-violet-600 text-white"
                                                    : "bg-violet-50 dark:bg-violet-500/15 border-violet-200 dark:border-violet-500/30 text-violet-700 dark:text-violet-300"
                                                    }`}
                                            >
                                                <Icon icon={editingOverlay ? "ph:lock-simple-bold" : "ph:arrows-out-cardinal-bold"} className="w-3.5 h-3.5" />
                                                <span>{editingOverlay ? "Lock Overlay" : "Move / Resize"}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setCurrentOverlayBox({ ...DEFAULT_OVERLAY_BOX })}
                                                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors"
                                            >
                                                <Icon icon="ph:corners-out-bold" className="w-3.5 h-3.5" />
                                                <span>Fit 100%</span>
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-4 gap-1.5">
                                            {[
                                                { k: "x", label: "X%" },
                                                { k: "y", label: "Y%" },
                                                { k: "width", label: "W%" },
                                                { k: "height", label: "H%" },
                                            ].map((dim) => (
                                                <div key={dim.k}>
                                                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                                        {dim.label}
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="1"
                                                        value={Math.round(Number(currentOverlayBox[dim.k]) || 0)}
                                                        onChange={(e) =>
                                                            setCurrentOverlayBox((prev) => ({
                                                                ...prev,
                                                                [dim.k]: Number(e.target.value) || 0,
                                                            }))
                                                        }
                                                        className="w-full px-1.5 py-1 rounded-md border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-[11px] text-center"
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                <div className="flex items-center gap-2 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            overlayInputRef.current?.click();
                                            close();
                                        }}
                                        className="flex-1 h-9 px-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                                    >
                                        <Icon icon="ph:upload-simple-bold" className="w-3.5 h-3.5" />
                                        <span>{currentOverlay ? "Replace PNG" : "Upload PNG"}</span>
                                    </button>
                                    {currentOverlay && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                handleRemoveOverlay();
                                                close();
                                            }}
                                            className="h-9 px-3 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                                        >
                                            <Icon icon="ph:trash-bold" className="w-3.5 h-3.5" />
                                            <span>Remove</span>
                                        </button>
                                    )}
                                </div>
                            </>
                        );
                    }}
                />
            </div>
        </div>
    );
};

export default IdCardDesignerCanvas;
