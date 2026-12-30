import React from "react";
import Icon from "@/components/ui/Icon";
import FloatingGlassToolbar from "@/components/ui/FloatingGlassToolbar";

/**
 * Reusable canvas designer toolbar (built on FloatingGlassToolbar) for
 * Certificate Designer, ID Card Designer, and any future visual template editor.
 */
const CanvasDesignerToolbar = ({
    activePanel,
    onActivePanelChange,
    // Page size & orientation
    pageSize,
    pageSizePresets = [],
    orientation,
    widthIn,
    heightIn,
    safeWidthIn,
    safeHeightIn,
    onPageSizeChange,
    onOrientationChange,
    onWidthInChange,
    onHeightInChange,
    // Zoom
    zoomMode,
    zoomPercent,
    effectiveScale,
    onZoomModeChange,
    onZoomStep,
    // Background
    hasBackground,
    onUploadBackground,
    // Fields & selected field
    fieldsLabel = "Fields",
    fields = [],
    selectedKey,
    selectedField,
    onSelectField,
    onUpdateField,
    fontFamilies = [],
    quickColors = [],
    // Clear / reset
    canClear = false,
    clearing = false,
    disabled = false,
    onClearDesign,
    // Optional extra custom items/popovers
    extraItems = [],
    renderExtraPopover,
    positionClass,
}) => {
    const enabledCount = fields.filter((f) => f.enabled).length;
    const showPage = Boolean(pageSizePresets.length && onPageSizeChange);
    const showZoom = Boolean(onZoomModeChange && onZoomStep);
    const showUpload = Boolean(onUploadBackground);
    const showFields = fields.length > 0;
    const isQrField = selectedField?.key === "qrCode";
    const isPhotoField = selectedField?.key === "photo";
    const isVisualField = isQrField || isPhotoField;

    const items = [
        ...(showPage
            ? [
                {
                    id: "page",
                    panel: "page",
                    icon: "ph:ruler-duotone",
                    title: `Page Size & Orientation (${String(pageSize || "").toUpperCase()} · ${orientation})`,
                },
            ]
            : []),
        ...(showZoom
            ? [
                {
                    id: "zoom",
                    panel: "zoom",
                    icon: "ph:magnifying-glass-plus-duotone",
                    title: `Zoom (${zoomPercent}%)`,
                },
            ]
            : []),
        ...(showUpload
            ? [
                {
                    id: "upload",
                    icon: "ph:image-duotone",
                    title: hasBackground ? "Change Background Image" : "Upload Background Image",
                    onClick: onUploadBackground,
                },
            ]
            : []),
        ...((showPage || showZoom || showUpload) && showFields ? [{ id: "div-canvas", type: "divider" }] : []),
        ...(showFields
            ? [
                {
                    id: "fields",
                    panel: "fields",
                    icon: "ph:list-checks-duotone",
                    title: `${fieldsLabel} (${enabledCount} active)`,
                    badge: enabledCount,
                },
                { id: "div-fields", type: "divider" },
                {
                    id: "position",
                    panel: "position",
                    icon: "ph:crosshair-duotone",
                    title: `Position & Alignment${selectedField ? ` (${selectedField.label})` : ""}`,
                },
                {
                    id: "center-x",
                    icon: "ph:align-center-horizontal-bold",
                    title: "Center Horizontally (X = 50%)",
                    active: Number(selectedField?.x) === 50,
                    hidden: !selectedField,
                    onClick: () => selectedField && onUpdateField?.(selectedField.key, { x: 50 }),
                },
                {
                    id: "typography",
                    panel: "typography",
                    icon: isQrField
                        ? "ph:qr-code-duotone"
                        : isPhotoField
                            ? "ph:user-circle-duotone"
                            : "ph:text-aa-duotone",
                    title: isQrField
                        ? "QR Code Size"
                        : isPhotoField
                            ? "Photo Size & Shape"
                            : "Typography & Font Size",
                },
                {
                    id: "color",
                    panel: "color",
                    icon: "ph:palette-duotone",
                    title: isPhotoField ? "Border Color" : "Color",
                    colorDot: selectedField?.color,
                },
            ]
            : []),
        ...(selectedField && !isVisualField
            ? [
                { id: "div-text", type: "divider" },
                {
                    id: "bold",
                    icon: "ph:text-b-bold",
                    title: "Toggle Bold",
                    active: selectedField.fontWeight === "700",
                    onClick: () =>
                        onUpdateField?.(selectedField.key, {
                            fontWeight: selectedField.fontWeight === "700" ? "400" : "700",
                        }),
                },
                {
                    id: "italic",
                    icon: "ph:text-italic-bold",
                    title: "Toggle Italic",
                    active: Boolean(selectedField.italic),
                    onClick: () => onUpdateField?.(selectedField.key, { italic: !selectedField.italic }),
                },
                {
                    id: "uppercase",
                    icon: "ph:text-t-bold",
                    title: "Toggle Uppercase",
                    active: Boolean(selectedField.uppercase),
                    onClick: () => onUpdateField?.(selectedField.key, { uppercase: !selectedField.uppercase }),
                },
            ]
            : []),
        ...(selectedField
            ? [
                { id: "div-vis", type: "divider" },
                {
                    id: "visibility",
                    icon: selectedField.enabled ? "ph:eye-bold" : "ph:eye-slash-bold",
                    title: selectedField.enabled ? `Hide ${selectedField.label}` : `Show ${selectedField.label}`,
                    muted: !selectedField.enabled,
                    onClick: () => onUpdateField?.(selectedField.key, { enabled: !selectedField.enabled }),
                },
            ]
            : []),
        ...extraItems,
        ...(canClear && onClearDesign
            ? [
                { id: "div-clear", type: "divider" },
                {
                    id: "clear",
                    icon: "ph:trash-duotone",
                    title: clearing ? "Clearing Design..." : "Clear Published Design",
                    danger: true,
                    disabled: clearing || disabled,
                    onClick: onClearDesign,
                },
            ]
            : []),
    ];

    const renderPopover = (panel, close) => {
        if (panel === "page" && showPage) {
            return (
                <>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-slate-700/70">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                            Page Size &amp; Orientation
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {Number(safeWidthIn).toFixed(2)}" × {Number(safeHeightIn).toFixed(2)}"
                        </span>
                    </div>
                    <div className="space-y-2.5">
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                                Page Size
                            </label>
                            <select
                                value={pageSize}
                                onChange={(e) => onPageSizeChange(e.target.value)}
                                className="w-full h-9 px-2.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                            >
                                {pageSizePresets.map((preset) => (
                                    <option key={preset.id} value={preset.id}>
                                        {preset.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                                Orientation
                            </label>
                            <div className="grid grid-cols-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-900/70 p-0.5">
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
                                            onClick={() => onOrientationChange?.(o.id)}
                                            className={`py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${isActive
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
                        </div>

                        {pageSize === "custom" && (
                            <div className="grid grid-cols-2 gap-2.5">
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                                        Width (in)
                                    </label>
                                    <input
                                        type="number"
                                        min="2"
                                        max="36"
                                        step="0.01"
                                        value={widthIn}
                                        onChange={(e) => onWidthInChange?.(e.target.value)}
                                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                                        Height (in)
                                    </label>
                                    <input
                                        type="number"
                                        min="2"
                                        max="36"
                                        step="0.01"
                                        value={heightIn}
                                        onChange={(e) => onHeightInChange?.(e.target.value)}
                                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </>
            );
        }

        if (panel === "zoom" && showZoom) {
            return (
                <>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-slate-700/70">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                            Canvas Zoom
                        </span>
                        <button
                            type="button"
                            onClick={() => onZoomModeChange("fit")}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${zoomMode === "fit"
                                ? "bg-primary-600 text-white"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-primary-600"
                                }`}
                        >
                            Fit ({zoomPercent}%)
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => onZoomStep(-0.1)}
                            disabled={effectiveScale <= 0.25}
                            title="Zoom Out"
                            className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors shrink-0"
                        >
                            <Icon icon="ph:magnifying-glass-minus-bold" className="w-4 h-4" />
                        </button>
                        <input
                            type="range"
                            min={25}
                            max={200}
                            step={5}
                            value={zoomPercent}
                            onChange={(e) => onZoomModeChange(Number(e.target.value) / 100)}
                            aria-label="Page Zoom"
                            className="w-full accent-primary-600 cursor-pointer"
                        />
                        <button
                            type="button"
                            onClick={() => onZoomStep(0.1)}
                            disabled={effectiveScale >= 2}
                            title="Zoom In"
                            className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors shrink-0"
                        >
                            <Icon icon="ph:magnifying-glass-plus-bold" className="w-4 h-4" />
                        </button>
                    </div>
                </>
            );
        }

        if (panel === "fields" && showFields) {
            return (
                <>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-slate-700/70">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {fieldsLabel}
                        </span>
                        <span className="text-[11px] font-semibold text-primary-600 dark:text-primary-400">
                            {enabledCount} active
                        </span>
                    </div>
                    <div className="max-h-[250px] overflow-y-auto pr-1 custom-scrollbar space-y-1">
                        {fields.map((f) => {
                            const isSelected = f.key === selectedKey;
                            return (
                                <div
                                    key={f.key}
                                    onClick={() => onSelectField?.(f.key)}
                                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl cursor-pointer text-xs transition-colors ${isSelected
                                        ? "bg-primary-500/15 text-primary-700 dark:text-primary-300 font-semibold"
                                        : "hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200"
                                        }`}
                                >
                                    <span className="truncate">{f.label}</span>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(f.enabled)}
                                        onClick={(e) => e.stopPropagation()}
                                        onChange={(e) => {
                                            onUpdateField?.(f.key, { enabled: e.target.checked });
                                            if (e.target.checked) onSelectField?.(f.key);
                                        }}
                                        className="h-4 w-4 rounded accent-primary-600 cursor-pointer shrink-0"
                                    />
                                </div>
                            );
                        })}
                    </div>
                </>
            );
        }

        if (panel === "position" && selectedField) {
            return (
                <>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-slate-700/70">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {selectedField.label} — Position
                        </span>
                        <button
                            type="button"
                            onClick={() => onUpdateField?.(selectedField.key, { x: 50 })}
                            className="px-2 py-1 rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500/20 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                            <Icon icon="ph:align-center-horizontal-bold" className="w-3.5 h-3.5" />
                            Center X
                        </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                                X Position (%)
                            </label>
                            <input
                                type="number"
                                step="0.5"
                                min="0"
                                max="100"
                                value={selectedField.x}
                                onChange={(e) =>
                                    onUpdateField?.(selectedField.key, {
                                        x: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                    })
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs text-slate-800 dark:text-slate-100"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                                Y Position (%)
                            </label>
                            <input
                                type="number"
                                step="0.5"
                                min="0"
                                max="100"
                                value={selectedField.y}
                                onChange={(e) =>
                                    onUpdateField?.(selectedField.key, {
                                        y: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                    })
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs text-slate-800 dark:text-slate-100"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Anchor Alignment
                        </label>
                        <div className="grid grid-cols-3 rounded-xl border border-slate-200/80 dark:border-slate-700 overflow-hidden bg-slate-100/70 dark:bg-slate-900/70 p-0.5">
                            {[
                                { id: "left", icon: "ph:text-align-left-bold", label: "Left" },
                                { id: "center", icon: "ph:text-align-center-bold", label: "Center" },
                                { id: "right", icon: "ph:text-align-right-bold", label: "Right" },
                            ].map((al) => (
                                <button
                                    key={al.id}
                                    type="button"
                                    onClick={() => onUpdateField?.(selectedField.key, { align: al.id })}
                                    className={`py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors ${selectedField.align === al.id
                                        ? "bg-primary-600 text-white shadow-sm"
                                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                                        }`}
                                >
                                    <Icon icon={al.icon} className="w-3.5 h-3.5" />
                                    <span>{al.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </>
            );
        }

        if (panel === "typography" && selectedField) {
            return (
                <>
                    <div className="pb-2 border-b border-slate-200/70 dark:border-slate-700/70 text-xs font-bold text-slate-900 dark:text-white truncate">
                        {selectedField.label} — {isQrField ? "QR Size" : isPhotoField ? "Photo Size & Shape" : "Typography"}
                    </div>
                    {isQrField ? (
                        <div>
                            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                                <span>QR Code Size</span>
                                <span className="text-slate-800 dark:text-slate-200">{selectedField.qrSize || 96} px</span>
                            </div>
                            <input
                                type="range"
                                min="40"
                                max="180"
                                value={selectedField.qrSize || 96}
                                onChange={(e) =>
                                    onUpdateField?.(selectedField.key, { qrSize: Number(e.target.value) })
                                }
                                className="w-full accent-primary-600"
                            />
                        </div>
                    ) : isPhotoField ? (
                        <div className="space-y-2.5">
                            <div>
                                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                                    <span>Width</span>
                                    <span className="text-slate-800 dark:text-slate-200">
                                        {selectedField.photoWidth ?? selectedField.photoSize ?? 92} px
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="range"
                                        min="32"
                                        max="320"
                                        value={selectedField.photoWidth ?? selectedField.photoSize ?? 92}
                                        onChange={(e) => {
                                            const v = Number(e.target.value);
                                            onUpdateField?.(selectedField.key, { photoWidth: v, photoSize: v });
                                        }}
                                        className="flex-1 accent-primary-600"
                                    />
                                    <input
                                        type="number"
                                        min="24"
                                        max="400"
                                        value={selectedField.photoWidth ?? selectedField.photoSize ?? 92}
                                        onChange={(e) => {
                                            const v = Math.max(24, Math.min(400, Number(e.target.value) || 92));
                                            onUpdateField?.(selectedField.key, { photoWidth: v, photoSize: v });
                                        }}
                                        className="w-16 px-2 py-1 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs text-center"
                                    />
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                                    <span>Height</span>
                                    <span className="text-slate-800 dark:text-slate-200">
                                        {selectedField.photoHeight ?? selectedField.photoSize ?? 92} px
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="range"
                                        min="32"
                                        max="360"
                                        value={selectedField.photoHeight ?? selectedField.photoSize ?? 92}
                                        onChange={(e) =>
                                            onUpdateField?.(selectedField.key, { photoHeight: Number(e.target.value) })
                                        }
                                        className="flex-1 accent-primary-600"
                                    />
                                    <input
                                        type="number"
                                        min="24"
                                        max="450"
                                        value={selectedField.photoHeight ?? selectedField.photoSize ?? 92}
                                        onChange={(e) =>
                                            onUpdateField?.(selectedField.key, {
                                                photoHeight: Math.max(24, Math.min(450, Number(e.target.value) || 92)),
                                            })
                                        }
                                        className="w-16 px-2 py-1 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs text-center"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                                    Photo Shape
                                </label>
                                <div className="grid grid-cols-3 rounded-xl border border-slate-200/80 dark:border-slate-700 overflow-hidden bg-slate-100/70 dark:bg-slate-900/70 p-0.5">
                                    {[
                                        { id: "circle", label: "Circle" },
                                        { id: "rounded", label: "Rounded" },
                                        { id: "square", label: "Square" },
                                    ].map((sh) => (
                                        <button
                                            key={sh.id}
                                            type="button"
                                            onClick={() => onUpdateField?.(selectedField.key, { photoShape: sh.id })}
                                            className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${(selectedField.photoShape || "circle") === sh.id
                                                ? "bg-primary-600 text-white shadow-sm"
                                                : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                                                }`}
                                        >
                                            {sh.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-0.5">
                                <button
                                    type="button"
                                    onClick={() =>
                                        onUpdateField?.(selectedField.key, {
                                            photoBorder: selectedField.photoBorder === false ? true : false,
                                        })
                                    }
                                    className={`py-1.5 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${selectedField.photoBorder !== false
                                        ? "bg-primary-500/15 border-primary-300 dark:border-primary-500/40 text-primary-700 dark:text-primary-300"
                                        : "bg-slate-100/70 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-500"
                                        }`}
                                >
                                    <Icon icon="ph:square-bold" className="w-3.5 h-3.5" />
                                    <span>Border: {selectedField.photoBorder !== false ? "On" : "Off"}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        onUpdateField?.(selectedField.key, {
                                            photoBehindOverlay: selectedField.photoBehindOverlay === false ? true : false,
                                        })
                                    }
                                    className={`py-1.5 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${selectedField.photoBehindOverlay !== false
                                        ? "bg-primary-500/15 border-primary-300 dark:border-primary-500/40 text-primary-700 dark:text-primary-300"
                                        : "bg-slate-100/70 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-500"
                                        }`}
                                >
                                    <Icon icon="ph:stack-duotone" className="w-3.5 h-3.5" />
                                    <span>{selectedField.photoBehindOverlay !== false ? "Behind Overlay" : "Above Overlay"}</span>
                                </button>
                            </div>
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
                                            onUpdateField?.(selectedField.key, { fontSize: Number(e.target.value) })
                                        }
                                        className="flex-1 accent-primary-600"
                                    />
                                    <input
                                        type="number"
                                        min="8"
                                        max="120"
                                        value={selectedField.fontSize}
                                        onChange={(e) =>
                                            onUpdateField?.(selectedField.key, {
                                                fontSize: Math.max(8, Math.min(120, Number(e.target.value) || 14)),
                                            })
                                        }
                                        className="w-16 px-2 py-1 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs text-center"
                                    />
                                </div>
                            </div>
                            <div>
                                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                                    <span>Text Box Width (Wrap)</span>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-slate-800 dark:text-slate-200">
                                            {Number(selectedField.maxWidth) > 0 ? `${selectedField.maxWidth}%` : "Auto (1 line)"}
                                        </span>
                                        {Number(selectedField.maxWidth) > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => onUpdateField?.(selectedField.key, { maxWidth: 0 })}
                                                className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-primary-600"
                                            >
                                                Auto
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="1"
                                        value={Number(selectedField.maxWidth) || 0}
                                        onChange={(e) =>
                                            onUpdateField?.(selectedField.key, { maxWidth: Number(e.target.value) })
                                        }
                                        className="flex-1 accent-primary-600"
                                    />
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={Number(selectedField.maxWidth) || 0}
                                        onChange={(e) =>
                                            onUpdateField?.(selectedField.key, {
                                                maxWidth: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                            })
                                        }
                                        className="w-16 px-2 py-1 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs text-center"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                                    Font Family
                                </label>
                                <select
                                    value={selectedField.fontFamily}
                                    onChange={(e) =>
                                        onUpdateField?.(selectedField.key, { fontFamily: e.target.value })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs text-slate-800 dark:text-slate-100"
                                >
                                    {fontFamilies.map((ff) => (
                                        <option key={ff.value} value={ff.value}>
                                            {ff.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                                    Font Weight
                                </label>
                                <select
                                    value={selectedField.fontWeight}
                                    onChange={(e) =>
                                        onUpdateField?.(selectedField.key, { fontWeight: e.target.value })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs text-slate-800 dark:text-slate-100"
                                >
                                    <option value="400">Regular (400)</option>
                                    <option value="500">Medium (500)</option>
                                    <option value="600">Semibold (600)</option>
                                    <option value="700">Bold (700)</option>
                                </select>
                            </div>
                        </>
                    )}
                </>
            );
        }

        if (panel === "color" && selectedField) {
            return (
                <>
                    <div className="pb-2 border-b border-slate-200/70 dark:border-slate-700/70 text-xs font-bold text-slate-900 dark:text-white truncate">
                        {selectedField.label} — {isQrField ? "QR Color" : isPhotoField ? "Border Color" : "Text Color"}
                    </div>
                    <div className="flex items-center gap-2">
                        <input
                            type="color"
                            value={selectedField.color || "#1e1b4b"}
                            onChange={(e) => onUpdateField?.(selectedField.key, { color: e.target.value })}
                            className="h-9 w-11 rounded-lg border border-slate-200 cursor-pointer bg-transparent p-0.5"
                        />
                        <input
                            type="text"
                            value={selectedField.color || "#1e1b4b"}
                            onChange={(e) => onUpdateField?.(selectedField.key, { color: e.target.value })}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs font-mono text-slate-800 dark:text-slate-100"
                        />
                    </div>
                    {quickColors.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                            {quickColors.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => onUpdateField?.(selectedField.key, { color: c })}
                                    className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${selectedField.color === c
                                        ? "ring-2 ring-primary-500 ring-offset-2"
                                        : "border-slate-300"
                                        }`}
                                    style={{ backgroundColor: c }}
                                    title={c}
                                />
                            ))}
                        </div>
                    )}
                </>
            );
        }

        return renderExtraPopover ? renderExtraPopover(panel, close) : null;
    };

    return (
        <FloatingGlassToolbar
            items={items}
            activePanel={activePanel}
            onActivePanelChange={onActivePanelChange}
            renderPopover={renderPopover}
            positionClass={positionClass}
        />
    );
};

export default CanvasDesignerToolbar;
