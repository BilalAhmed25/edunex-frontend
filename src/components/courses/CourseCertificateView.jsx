import React from "react";
import moment from "moment";
import { QRCodeSVG } from "qrcode.react";
import ReportViewer from "@/components/ui/ReportViewer";
import Icon from "@/components/ui/Icon";

const parseSnapshot = (raw) => {
    if (!raw) return null;
    if (typeof raw === "object") return raw;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
};

const getTransformForAlign = (align) => {
    if (align === "left") return "translate(0%, -50%)";
    if (align === "right") return "translate(-100%, -50%)";
    return "translate(-50%, -50%)";
};

/**
 * Printable Extra Course Certificate of Completion
 * Always adapts the institute's current Active certificate design (school.CertificateTemplate),
 * falling back to the classic ornamental design only if no active design exists.
 */
const CourseCertificateView = ({ isOpen, onClose, certificate, school }) => {
    if (!isOpen || !certificate) return null;

    const studentName = `${certificate.FirstName || ""} ${certificate.LastName || ""}`.trim() || "Student";
    const genderLower = String(certificate.Gender || "").trim().toLowerCase();
    const relationPrefix =
        genderLower === "female" || genderLower === "f" ? "Daughter of" : "Son of";
    const startFmt = certificate.BatchStartDate ? moment(certificate.BatchStartDate).format("DD MMM YYYY") : null;
    const endFmt = certificate.BatchEndDate ? moment(certificate.BatchEndDate).format("DD MMM YYYY") : null;
    const dateRange = startFmt && endFmt ? `${startFmt} — ${endFmt}` : endFmt || startFmt || null;
    const issueFmt = certificate.IssueDate
        ? moment(certificate.IssueDate).format("DD MMMM YYYY")
        : moment().format("DD MMMM YYYY");

    const qrValue = [
        `Certificate #: ${certificate.CertificateNumber || "—"}`,
        `Institute: ${school?.Name || "Educational Institute"}`,
        `Student: ${studentName}`,
        certificate.FatherName ? `Father: ${certificate.FatherName}` : null,
        certificate.AdmissionNumber ? `GR #: ${certificate.AdmissionNumber}` : null,
        `Course: ${certificate.CourseTitle || "—"}`,
        certificate.BatchName ? `Batch: ${certificate.BatchName}` : null,
        certificate.Grade ? `Grade: ${certificate.Grade}` : null,
        `Issued: ${issueFmt}`,
    ]
        .filter(Boolean)
        .join("\n");

    const snapshot = parseSnapshot(school?.CertificateTemplate) || parseSnapshot(certificate.TemplateSnapshot);
    const hasCustomDesign = Boolean(snapshot && snapshot.backgroundUrl && Array.isArray(snapshot.fields));

    const resolveFieldText = (key) => {
        switch (key) {
            case "studentName":
                return studentName;
            case "relationAndFather":
                return certificate.FatherName ? `${relationPrefix} ${certificate.FatherName}` : "";
            case "fatherName":
                return certificate.FatherName || "";
            case "courseTitle":
                return certificate.CourseTitle || "";
            case "courseCode":
                return certificate.CourseCode || "";
            case "batchName":
                return certificate.BatchName || "";
            case "sessionDates":
                return dateRange || "";
            case "courseDuration":
                return certificate.CourseDuration || "";
            case "grade":
                return certificate.Grade || "";
            case "remarks":
                return certificate.Remarks || "";
            case "certificateNumber":
                return certificate.CertificateNumber || "";
            case "issueDate":
                return issueFmt;
            case "instructorName":
                return certificate.InstructorName || "Course Instructor";
            case "authorizedSignatory":
                return certificate.PublishedByName || "Principal / Director";
            default:
                return "";
        }
    };

    if (hasCustomDesign) {
        const widthIn = Number(snapshot.widthIn) > 0 ? Number(snapshot.widthIn) : 11.69;
        const heightIn = Number(snapshot.heightIn) > 0 ? Number(snapshot.heightIn) : 8.27;
        const sizeLabels = {
            a4: "A4",
            letter: "US Letter",
            legal: "US Legal",
            a5: "A5",
            a3: "A3",
            b5: "B5",
            custom: "Custom",
        };
        const sizeName = sizeLabels[snapshot.pageSize] || "Custom";
        const orientLabel = widthIn >= heightIn ? "Landscape" : "Portrait";
        return (
            <ReportViewer
                onClose={onClose}
                title={`Certificate — ${studentName} (${certificate.CertificateNumber})`}
                customWidthIn={widthIn}
                customHeightIn={heightIn}
                customFormatLabel={`${sizeName} ${orientLabel}`}
            >
                <div
                    className="relative bg-white overflow-hidden box-border"
                    style={{ width: `${widthIn}in`, height: `${heightIn}in` }}
                >
                    <img
                        src={snapshot.backgroundUrl}
                        alt="Certificate Background"
                        crossOrigin="anonymous"
                        className="absolute inset-0 w-full h-full object-fill block"
                    />
                    {snapshot.fields
                        .filter((f) => f.enabled)
                        .map((f) => {
                            if (f.key === "qrCode") {
                                return (
                                    <div
                                        key={f.key}
                                        style={{
                                            position: "absolute",
                                            left: `${f.x}%`,
                                            top: `${f.y}%`,
                                            transform: getTransformForAlign(f.align),
                                        }}
                                    >
                                        <QRCodeSVG
                                            value={qrValue}
                                            size={Number(f.qrSize || 96)}
                                            level="M"
                                            bgColor="transparent"
                                            fgColor={f.color || "#1e1b4b"}
                                        />
                                    </div>
                                );
                            }
                            const text = resolveFieldText(f.key);
                            if (!text) return null;
                            return (
                                <div
                                    key={f.key}
                                    style={{
                                        position: "absolute",
                                        left: `${f.x}%`,
                                        top: `${f.y}%`,
                                        width: Number(f.maxWidth) > 0 ? `${f.maxWidth}%` : undefined,
                                        transform: getTransformForAlign(f.align),
                                        fontSize: `${f.fontSize}px`,
                                        color: f.color,
                                        fontWeight: f.fontWeight,
                                        fontFamily: f.fontFamily,
                                        textAlign: f.align,
                                        textTransform: f.uppercase ? "uppercase" : "none",
                                        fontStyle: f.italic ? "italic" : "normal",
                                        lineHeight: 1.2,
                                        whiteSpace: Number(f.maxWidth) > 0 ? "normal" : "nowrap",
                                        wordBreak: Number(f.maxWidth) > 0 ? "break-word" : "normal",
                                    }}
                                >
                                    {text}
                                </div>
                            );
                        })}
                </div>
            </ReportViewer>
        );
    }

    return (
        <ReportViewer
            onClose={onClose}
            title={`Certificate — ${studentName} (${certificate.CertificateNumber})`}
            format="a4"
            orientation="landscape"
        >
            <div className="bg-white text-slate-900 p-7 w-[297mm] h-[210mm] box-border flex">
                {/* Outer Ornamental Frame */}
                <div className="relative flex-1 flex border-[6px] border-double border-indigo-900 rounded-xl p-2.5 bg-gradient-to-br from-amber-50/30 via-white to-indigo-50/30">
                    {/* Inner Gold Accent Frame */}
                    <div className="relative flex-1 flex flex-col justify-between border-2 border-amber-500/70 rounded-lg px-14 py-8 text-center overflow-hidden">
                        {/* Subtle Corner Accents */}
                        <div className="absolute top-3 left-3 w-7 h-7 border-t-2 border-l-2 border-indigo-800/60" />
                        <div className="absolute top-3 right-3 w-7 h-7 border-t-2 border-r-2 border-indigo-800/60" />
                        <div className="absolute bottom-3 left-3 w-7 h-7 border-b-2 border-l-2 border-indigo-800/60" />
                        <div className="absolute bottom-3 right-3 w-7 h-7 border-b-2 border-r-2 border-indigo-800/60" />

                        {/* Top Bar: Certificate # & Issue Date */}
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 tracking-wide">
                            <span>Certificate #: <strong className="text-slate-800">{certificate.CertificateNumber}</strong></span>
                            <span>Issued: <strong className="text-slate-800">{issueFmt}</strong></span>
                        </div>

                        {/* Center Certificate Body */}
                        <div className="my-auto py-2">
                            {/* Institute Logo & Name */}
                            <div className="flex flex-col items-center justify-center mb-4">
                                {school?.LogoUrl ? (
                                    <img
                                        src={school.LogoUrl}
                                        alt={school.Name || "Institute"}
                                        className="h-16 max-w-[200px] w-auto object-contain mb-2"
                                    />
                                ) : (
                                    <div className="h-14 w-14 rounded-2xl bg-indigo-900 text-white flex items-center justify-center mb-2">
                                        <Icon icon="ph:graduation-cap-duotone" className="w-8 h-8" />
                                    </div>
                                )}
                                <h2 className="text-2xl font-bold tracking-wide text-indigo-950 uppercase mb-0.5">
                                    {school?.Name || "Educational Institute"}
                                </h2>
                                {school?.Address && (
                                    <p className="text-xs text-slate-500 mb-0 max-w-2xl">
                                        {school.Address}
                                    </p>
                                )}
                            </div>

                            {/* Title Ribbon */}
                            <div className="my-4">
                                <div className="inline-flex items-center gap-3">
                                    <span className="h-[1px] w-14 bg-amber-500" />
                                    <span className="text-xs font-bold uppercase tracking-[0.28em] text-amber-700">
                                        Certificate of Completion
                                    </span>
                                    <span className="h-[1px] w-14 bg-amber-500" />
                                </div>
                            </div>

                            {/* Recipient Block */}
                            <p className="text-sm text-slate-600 mb-1.5">
                                This is to certify that
                            </p>
                            <h1 className="text-4xl font-bold text-indigo-950 tracking-tight mb-2" style={{ fontFamily: "Georgia, serif" }}>
                                {studentName}
                            </h1>
                            {certificate.FatherName && (
                                <p className="text-base text-slate-600 mb-4">
                                    {relationPrefix}{" "}
                                    <strong className="font-semibold text-slate-900">{certificate.FatherName}</strong>
                                </p>
                            )}

                            {/* Course Statement */}
                            <p className="text-sm text-slate-600 mb-1.5">
                                has successfully completed the training course program in
                            </p>
                            <h3 className="text-2xl font-bold text-indigo-800 mb-2">
                                {certificate.CourseTitle}
                                {certificate.CourseCode ? ` (${certificate.CourseCode})` : ""}
                            </h3>

                            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-600 mb-3">
                                {certificate.BatchName && (
                                    <span>Batch: <strong className="text-slate-800">{certificate.BatchName}</strong></span>
                                )}
                                {dateRange && (
                                    <span>Session: <strong className="text-slate-800">{dateRange}</strong></span>
                                )}
                                {certificate.CourseDuration && (
                                    <span>Duration: <strong className="text-slate-800">{certificate.CourseDuration}</strong></span>
                                )}
                                {certificate.Grade && (
                                    <span>Grade / Distinction: <strong className="text-amber-700">{certificate.Grade}</strong></span>
                                )}
                            </div>

                            {certificate.Remarks && (
                                <p className="text-xs italic text-slate-600 max-w-2xl mx-auto mb-0">
                                    &ldquo;{certificate.Remarks}&rdquo;
                                </p>
                            )}
                        </div>

                        {/* Signatures Footer */}
                        <div className="pt-4 grid grid-cols-3 gap-8 items-end text-center">
                            <div>
                                <div className="border-t border-slate-400 pt-1.5 mx-4">
                                    <div className="text-xs font-semibold text-slate-800">
                                        {certificate.InstructorName || "Course Instructor"}
                                    </div>
                                    <div className="text-[11px] text-slate-500">Course Instructor</div>
                                </div>
                            </div>

                            <div className="flex flex-col items-center justify-center">
                                <QRCodeSVG
                                    value={qrValue}
                                    size={104}
                                    level="M"
                                    bgColor="transparent"
                                    fgColor="#1e1b4b"
                                />
                            </div>

                            <div>
                                <div className="border-t border-slate-400 pt-1.5 mx-4">
                                    <div className="text-xs font-semibold text-slate-800">
                                        {certificate.PublishedByName || "Principal / Director"}
                                    </div>
                                    <div className="text-[11px] text-slate-500">Authorized Signatory</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </ReportViewer>
    );
};

export default CourseCertificateView;
