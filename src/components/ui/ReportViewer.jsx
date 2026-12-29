import React, { useRef, useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import { useReactToPrint } from "react-to-print";
import html2pdf from "html2pdf.js";

const PAGE_DIMS = {
    a4: { width: 794, height: 1123, mmW: "210mm", mmH: "297mm" },
    a5: { width: 559, height: 794, mmW: "148mm", mmH: "210mm" },
};

const ReportViewer = ({
    title = "Report Preview",
    format = "a4",
    orientation = "portrait",
    customWidthIn = null,
    customHeightIn = null,
    customFormatLabel = null,
    onClose,
    children,
}) => {
    const hasCustomDims =
        Number.isFinite(Number(customWidthIn)) &&
        Number.isFinite(Number(customHeightIn)) &&
        Number(customWidthIn) > 0 &&
        Number(customHeightIn) > 0;
    const widthIn = hasCustomDims ? Number(customWidthIn) : null;
    const heightIn = hasCustomDims ? Number(customHeightIn) : null;

    const isLandscape = hasCustomDims ? widthIn >= heightIn : orientation === "landscape";
    const dims = PAGE_DIMS[format] || PAGE_DIMS.a4;
    const pageWidthPx = hasCustomDims ? Math.round(widthIn * 96) : (isLandscape ? dims.height : dims.width);
    const pageHeightPx = hasCustomDims ? Math.round(heightIn * 96) : (isLandscape ? dims.width : dims.height);
    const paperClass = hasCustomDims
        ? ""
        : format === "a5"
            ? isLandscape
                ? "w-[210mm] min-w-[210mm] min-h-[148mm]"
                : "w-[148mm] min-w-[148mm] min-h-[210mm]"
            : isLandscape
                ? "w-[297mm] min-w-[297mm] min-h-[210mm]"
                : "w-[210mm] min-w-[210mm] min-h-[297mm]";
    const paperStyle = hasCustomDims
        ? { width: `${widthIn}in`, minWidth: `${widthIn}in`, minHeight: `${heightIn}in` }
        : undefined;
    const printWidthCss = hasCustomDims ? `${widthIn}in` : (isLandscape ? dims.mmH : dims.mmW);
    const printHeightCss = hasCustomDims ? `${heightIn}in` : (isLandscape ? dims.mmW : dims.mmH);
    const pageSizeRule = hasCustomDims
        ? `${widthIn}in ${heightIn}in`
        : `${format.toUpperCase()} ${isLandscape ? "landscape" : "portrait"}`;
    const formatLabel = hasCustomDims
        ? `${customFormatLabel || "Custom"} (${widthIn}" × ${heightIn}")`
        : `${format.toUpperCase()} ${isLandscape ? "Landscape" : "Portrait"} (${printWidthCss} × ${printHeightCss})`;

    const reportRef = useRef(null);
    const previewContainerRef = useRef(null);
    const [processing, setProcessing] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [scale, setScale] = useState(1);
    const [docHeight, setDocHeight] = useState(pageHeightPx);

    // Measure available container width & document height so A4 preserves exact proportions on mobile
    useEffect(() => {
        const updateScale = () => {
            const container = previewContainerRef.current;
            const docEl = reportRef.current;
            if (container) {
                const style = window.getComputedStyle(container);
                const padX =
                    (parseFloat(style.paddingLeft) || 0) +
                    (parseFloat(style.paddingRight) || 0);
                const availWidth = Math.max(240, container.clientWidth - padX);
                const nextScale = Math.min(1, availWidth / pageWidthPx);
                setScale(nextScale);
            }
            if (docEl) {
                setDocHeight(Math.max(pageHeightPx, docEl.scrollHeight || pageHeightPx));
            }
        };

        updateScale();
        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateScale) : null;
        if (ro && previewContainerRef.current) ro.observe(previewContainerRef.current);
        if (ro && reportRef.current) ro.observe(reportRef.current);
        window.addEventListener("resize", updateScale);

        return () => {
            if (ro) ro.disconnect();
            window.removeEventListener("resize", updateScale);
        };
    }, [children, pageWidthPx, pageHeightPx]);

    // High-quality print handler (exact page format & orientation)
    const handlePrint = useReactToPrint({
        contentRef: reportRef,
        documentTitle: title,
        onBeforePrint: async () => {
            setProcessing(true);
            return Promise.resolve();
        },
        onAfterPrint: async () => {
            setProcessing(false);
            return Promise.resolve();
        },
        pageStyle: `
            @page {
                size: ${pageSizeRule};
                margin: 0;
            }
            @media print {
                html, body {
                    width: ${printWidthCss};
                    height: ${printHeightCss};
                    margin: 0 !important;
                    padding: 0 !important;
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                }
            }
        `,
    });

    // High-quality A4 PDF generation (temporarily unscaled so mobile captures full 210mm x 297mm A4)
    const handleDownload = async () => {
        if (processing) return;
        setProcessing(true);
        setExporting(true);

        // Wait a frame so scale resets to 1:1 before html2canvas captures
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

        const element = reportRef.current;
        const opt = {
            margin: 0,
            filename: `${title.replace(/\s+/g, "_")}.pdf`,
            image: { type: "jpeg", quality: 0.98 },
            html2canvas: {
                scale: 2,
                useCORS: true,
                logging: false,
                width: pageWidthPx,
                windowWidth: pageWidthPx,
            },
            jsPDF: hasCustomDims
                ? { unit: "in", format: [widthIn, heightIn], orientation: isLandscape ? "landscape" : "portrait" }
                : { unit: "mm", format, orientation: isLandscape ? "landscape" : "portrait" },
        };

        try {
            await html2pdf().set(opt).from(element).save();
        } catch (err) {
            console.error("PDF Generation Error:", err);
        } finally {
            setExporting(false);
            setProcessing(false);
        }
    };

    const effectiveScale = exporting ? 1 : scale;

    return (
        <Modal
            activeModal={true}
            onClose={onClose}
            title={title}
            fullScreen
        >
            <div className="space-y-4">
                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800 no-print">
                    <div className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <Icon icon="ph:file-text-duotone" className="text-base text-primary-500" />
                        <span>{formatLabel}</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <Button
                            text={processing ? "Processing..." : "Download PDF"}
                            disabled={processing}
                            className="btn-light h-10 px-4 text-xs whitespace-nowrap"
                            icon={processing ? "ph:spinner-gap-bold animate-spin" : "ph:download-simple-bold"}
                            onClick={handleDownload}
                        />
                        <Button
                            text={processing ? "Preparing..." : "Print Document"}
                            disabled={processing}
                            className="btn-primary h-10 px-5 text-xs whitespace-nowrap"
                            icon={processing ? "ph:spinner-gap-bold animate-spin" : "ph:printer-bold"}
                            onClick={handlePrint}
                        />
                    </div>
                </div>

                {/* A4 Scaled Preview Canvas (preserves exact 210mm x 297mm layout on mobile & desktop) */}
                <div
                    ref={previewContainerRef}
                    className="rounded-xl bg-slate-100/90 dark:bg-slate-950/70 p-2 sm:p-6 overflow-x-auto flex justify-center"
                >
                    <div
                        style={{
                            width: `${pageWidthPx * effectiveScale}px`,
                            height: `${docHeight * effectiveScale}px`,
                            position: "relative",
                            flexShrink: 0,
                        }}
                    >
                        <div
                            style={{
                                width: `${pageWidthPx}px`,
                                transform: `scale(${effectiveScale})`,
                                transformOrigin: "top left",
                            }}
                        >
                            <div
                                ref={reportRef}
                                id="document-to-process"
                                className={`bg-white shadow-lg print:shadow-none mx-auto ${paperClass}`}
                                style={paperStyle}
                            >
                                {children}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

export default ReportViewer;
