import React from "react";
import moment from "moment";
import ReportViewer from "@/components/ui/ReportViewer";
import Icon from "@/components/ui/Icon";

/**
 * Printable Extra Course Certificate of Completion
 * Props:
 *  - isOpen: boolean
 *  - onClose: () => void
 *  - certificate: object (CertificateNumber, FirstName, LastName, FatherName, AdmissionNumber, RollNumber,
 *                         CourseTitle, CourseCode, CourseDuration, BatchName, BatchStartDate, BatchEndDate,
 *                         InstructorName, Grade, Remarks, IssueDate, PublishedByName)
 *  - school: object ({ Name, LogoUrl, Address, Phone, Email })
 */
const CourseCertificateView = ({ isOpen, onClose, certificate, school }) => {
    if (!certificate) return null;

    const studentName = `${certificate.FirstName || ""} ${certificate.LastName || ""}`.trim() || "Student";
    const startFmt = certificate.BatchStartDate ? moment(certificate.BatchStartDate).format("DD MMM YYYY") : null;
    const endFmt = certificate.BatchEndDate ? moment(certificate.BatchEndDate).format("DD MMM YYYY") : null;
    const dateRange = startFmt && endFmt ? `${startFmt} — ${endFmt}` : endFmt || startFmt || null;
    const issueFmt = certificate.IssueDate
        ? moment(certificate.IssueDate).format("DD MMMM YYYY")
        : moment().format("DD MMMM YYYY");

    return (
        <ReportViewer
            isOpen={isOpen}
            onClose={onClose}
            title={`Certificate — ${studentName} (${certificate.CertificateNumber})`}
            reportName={`Certificate_${certificate.CertificateNumber || studentName.replace(/\s+/g, "_")}`}
            orientation="landscape"
        >
            <div className="bg-white text-slate-900 p-6 sm:p-8">
                {/* Outer Ornamental Frame */}
                <div className="relative border-[6px] border-double border-indigo-900 rounded-xl p-2 bg-gradient-to-br from-amber-50/30 via-white to-indigo-50/30">
                    {/* Inner Gold Accent Frame */}
                    <div className="relative border-2 border-amber-500/70 rounded-lg px-8 py-8 sm:px-12 sm:py-10 text-center overflow-hidden">
                        {/* Subtle Corner Accents */}
                        <div className="absolute top-3 left-3 w-7 h-7 border-t-2 border-l-2 border-indigo-800/60" />
                        <div className="absolute top-3 right-3 w-7 h-7 border-t-2 border-r-2 border-indigo-800/60" />
                        <div className="absolute bottom-3 left-3 w-7 h-7 border-b-2 border-l-2 border-indigo-800/60" />
                        <div className="absolute bottom-3 right-3 w-7 h-7 border-b-2 border-r-2 border-indigo-800/60" />

                        {/* Top Bar: Certificate # & Issue Date */}
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 tracking-wide mb-4">
                            <span>Certificate #: <strong className="text-slate-800">{certificate.CertificateNumber}</strong></span>
                            <span>Issued: <strong className="text-slate-800">{issueFmt}</strong></span>
                        </div>

                        {/* Institute Logo & Name */}
                        <div className="flex flex-col items-center justify-center mb-5">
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
                            <h2 className="text-xl sm:text-2xl font-bold tracking-wide text-indigo-950 uppercase mb-0.5">
                                {school?.Name || "Educational Institute"}
                            </h2>
                            {school?.Address && (
                                <p className="text-xs text-slate-500 mb-0 max-w-xl">
                                    {school.Address}
                                </p>
                            )}
                        </div>

                        {/* Title Ribbon */}
                        <div className="my-5">
                            <div className="inline-flex items-center gap-3">
                                <span className="h-[1px] w-12 bg-amber-500" />
                                <span className="text-xs font-bold uppercase tracking-[0.28em] text-amber-700">
                                    Certificate of Completion
                                </span>
                                <span className="h-[1px] w-12 bg-amber-500" />
                            </div>
                        </div>

                        {/* Recipient Block */}
                        <p className="text-sm text-slate-600 mb-2">
                            This is to certify that
                        </p>
                        <h1 className="text-3xl sm:text-4xl font-bold text-indigo-950 tracking-tight mb-1.5" style={{ fontFamily: "Georgia, serif" }}>
                            {studentName}
                        </h1>
                        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-600 mb-5">
                            {certificate.FatherName && (
                                <span>Father&apos;s Name: <strong className="text-slate-800">{certificate.FatherName}</strong></span>
                            )}
                            {certificate.AdmissionNumber && (
                                <span>GR #: <strong className="text-slate-800">{certificate.AdmissionNumber}</strong></span>
                            )}
                            {certificate.RollNumber && (
                                <span>Roll #: <strong className="text-slate-800">{certificate.RollNumber}</strong></span>
                            )}
                        </div>

                        {/* Course Statement */}
                        <p className="text-sm text-slate-600 mb-2">
                            has successfully completed the training course program in
                        </p>
                        <h3 className="text-xl sm:text-2xl font-bold text-indigo-800 mb-2">
                            {certificate.CourseTitle}
                            {certificate.CourseCode ? ` (${certificate.CourseCode})` : ""}
                        </h3>

                        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-600 mb-4">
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
                            <p className="text-xs italic text-slate-600 max-w-xl mx-auto mb-5">
                                &ldquo;{certificate.Remarks}&rdquo;
                            </p>
                        )}

                        {/* Signatures Footer */}
                        <div className="mt-10 pt-4 grid grid-cols-3 gap-6 items-end text-center">
                            <div>
                                <div className="border-t border-slate-400 pt-1.5 mx-4">
                                    <div className="text-xs font-semibold text-slate-800">
                                        {certificate.InstructorName || "Course Instructor"}
                                    </div>
                                    <div className="text-[11px] text-slate-500">Course Instructor</div>
                                </div>
                            </div>

                            <div className="flex flex-col items-center justify-center">
                                <div className="h-14 w-14 rounded-full border-2 border-amber-500/80 bg-amber-50/70 flex flex-col items-center justify-center text-amber-700">
                                    <Icon icon="ph:seal-check-duotone" className="w-7 h-7" />
                                </div>
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 mt-1">
                                    Verified Record
                                </span>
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
