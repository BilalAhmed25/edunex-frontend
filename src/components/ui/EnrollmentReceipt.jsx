import React from "react";
import Icon from "@/components/ui/Icon";
import { formatDate } from "@/lib/utils";
import BrandLogo from "@/assets/images/logo/logo.png";
import BlankProfile from "@/assets/images/placeholder/blank-profile.png";

const formatTime12 = (t) => {
    if (!t) return "";
    const parts = String(t).slice(0, 5).split(":").map(Number);
    if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return "";
    const period = parts[0] >= 12 ? "PM" : "AM";
    const h12 = parts[0] % 12 === 0 ? 12 : parts[0] % 12;
    return `${h12}:${String(parts[1]).padStart(2, "0")} ${period}`;
};

const DetailRow = ({ label, value }) => (
    <div className="py-1.5 flex items-baseline justify-between gap-4 border-b border-slate-100 last:border-b-0">
        <span className="text-xs text-slate-500 shrink-0">{label}</span>
        <span className="text-xs font-semibold text-slate-800 text-right break-words">
            {value || "—"}
        </span>
    </div>
);

const EnrollmentReceipt = ({ student, school, courses = [] }) => {
    if (!student) return null;

    const fullName = `${student.FirstName || student.firstName || ""} ${student.LastName || student.lastName || ""}`.trim() || "Student";
    const admissionNo = student.AdmissionNumber || student.admissionNumber || "N/A";
    const rollNo = student.RollNumber || student.rollNumber || "N/A";
    const admissionDate = student.AdmissionDate || student.admissionDate || student.EnrolledAt || new Date().toISOString();
    const dob = student.Dob || student.dob || "";
    const gender = student.Gender || student.gender || "";
    const bloodGroup = student.BloodGroup || student.bloodGroup || "";
    const religion = student.Religion || student.religion || "";
    const phone = student.Phone || student.phone || "";
    const address = student.Address || student.address || "";
    const photo = student.Photo || student.photo || "";

    const className = student.ClassName || student.className || "";
    const sectionName = student.SectionName || student.sectionName || "";
    const academicYear = student.AcademicYear || student.academicYear || "";

    const parentName = student.ParentName || student.parentName || "";
    const parentRelation = student.ParentRelation || student.parentRelation || "Guardian";
    const parentPhone = student.ParentPhone || student.parentPhone || "";
    const parentEmail = student.ParentEmail || student.parentEmail || "";
    const parentOccupation = student.ParentOccupation || student.parentOccupation || "";
    const concessionValue = Number(student.ConcessionValue || 0);

    // Normalize enrolled extra courses (from explicit courses prop OR CourseSummary string)
    const courseList = Array.isArray(courses) && courses.length > 0
        ? courses
        : student.CourseSummary
            ? String(student.CourseSummary)
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean)
                .map((label) => {
                    const match = label.match(/^(.*)\s+\(([^)]+)\)$/);
                    return match
                        ? { courseTitle: match[1].trim(), batchName: match[2].trim(), schedule: "" }
                        : { courseTitle: label, batchName: "", schedule: "" };
                })
            : [];

    const hasClass = Boolean(className);
    const hasCourses = courseList.length > 0;
    const enrollmentMode = hasClass && hasCourses
        ? "Class + Extra Course"
        : hasClass
            ? "Regular Academic"
            : "Extra-Curricular Course Only";

    const schoolName = school?.Name || "Educational Institute";
    const schoolLogo = school?.LogoUrl || BrandLogo;
    const schoolAddress = school?.Address || "";
    const schoolPhone = school?.Phone || "";
    const schoolEmail = school?.Email || "";
    const schoolHours =
        school?.StartTime && school?.EndTime
            ? `${formatTime12(school.StartTime)} – ${formatTime12(school.EndTime)}`
            : "";

    const issuedOn = new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

    return (
        <div
            className="printable-paper bg-white w-[210mm] min-w-[210mm] min-h-[297mm] text-slate-800 mx-auto border border-slate-200 print:border-0 flex flex-col justify-between overflow-hidden"
            style={{ fontFamily: "'Poppins', 'Inter', system-ui, sans-serif" }}
        >
            <div>
                {/* Top Institutional Accent Bar */}
                <div className="h-2 w-full bg-gradient-to-r from-primary-600 via-indigo-600 to-secondary-500" />

                {/* ── HEADER: Institute Logo, Name & Contact ── */}
                <div className="px-8 pt-4 pb-3 border-b border-slate-200 flex items-center gap-4">
                    <img
                        src={schoolLogo}
                        alt={schoolName}
                        crossOrigin="anonymous"
                        className="w-44 h-auto max-h-28 object-contain object-left shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-center space-y-1">
                        <h1 className="text-3xl font-bold text-slate-900 leading-tight mb-0">
                            {schoolName}
                        </h1>
                        {schoolAddress && (
                            <p className="text-xs text-slate-600 mb-0 leading-relaxed">
                                {schoolAddress}
                            </p>
                        )}
                        {(schoolPhone || schoolEmail) && (
                            <p className="text-xs text-slate-600 mb-0">
                                {[schoolPhone, schoolEmail].filter(Boolean).join(" • ")}
                            </p>
                        )}
                    </div>
                </div>

                {/* ── BODY: Modern Clean Editorial Print Layout ── */}
                <div className="px-8 py-6 space-y-6">
                    {/* Document Heading & Issued Date */}
                    <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-slate-200">
                        <h2 className="text-lg font-bold text-slate-900 mb-0">
                            Enrollment Receipt
                        </h2>
                        <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                            Issued: {issuedOn}
                        </span>
                    </div>

                    {/* Student Identity Band */}
                    <div className="flex items-center gap-6 pb-6 border-b border-slate-200">
                        <img
                            src={photo || BlankProfile}
                            alt={fullName}
                            crossOrigin="anonymous"
                            className="h-28 w-24 rounded-lg object-cover ring-1 ring-slate-200 bg-slate-50 shrink-0"
                        />

                        <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <h3 className="text-2xl font-bold text-slate-900 leading-tight mb-0 truncate">
                                        {fullName}
                                    </h3>
                                </div>
                                <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 whitespace-nowrap shrink-0">
                                    {enrollmentMode}
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 mt-4">
                                <div>
                                    <div className="text-xs text-slate-400">GR #</div>
                                    <div className="text-sm font-semibold text-slate-900 mt-0.5">{admissionNo}</div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-400">Enrollment Date</div>
                                    <div className="text-sm font-semibold text-slate-900 mt-0.5">
                                        {admissionDate ? formatDate(admissionDate) : issuedOn}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-400">Session</div>
                                    <div className="text-sm font-semibold text-slate-900 mt-0.5">
                                        {academicYear || "Current"}
                                    </div>
                                </div>
                                {hasClass && (
                                    <div>
                                        <div className="text-xs text-slate-400">Class &amp; Section</div>
                                        <div className="text-sm font-semibold text-slate-900 mt-0.5">
                                            {className}{sectionName ? ` – ${sectionName}` : ""}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Enrolled Courses (Minimal Horizontal Hairlines) */}
                    {hasCourses && (
                        <div>
                            <h3 className="text-xs font-semibold text-slate-500 pb-2 mb-0 border-b border-slate-200">
                                Enrolled Courses
                            </h3>
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200">
                                        <th className="py-2.5 pr-4 text-xs font-medium text-slate-400">Course</th>
                                        <th className="py-2.5 px-4 text-xs font-medium text-slate-400">Batch</th>
                                        <th className="py-2.5 pl-4 text-xs font-medium text-slate-400 text-right">Schedule</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {courseList.map((c, idx) => (
                                        <tr key={idx}>
                                            <td className="py-3 pr-4 text-sm font-semibold text-slate-900">
                                                {c.courseTitle || c.CourseTitle || "Course"}
                                            </td>
                                            <td className="py-3 px-4 text-sm text-slate-700">
                                                {c.batchName || c.BatchName || "—"}
                                            </td>
                                            <td className="py-3 pl-4 text-sm text-slate-600 text-right">
                                                {c.timing
                                                    ? c.timing
                                                    : c.startTime && c.endTime
                                                        ? `${formatTime12(c.startTime)} – ${formatTime12(c.endTime)}`
                                                        : c.schedule || c.Schedule || "Flexible"}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Personal & Guardian Details — Clean Two-Column Editorial Grid */}
                    <div className="grid grid-cols-2 gap-10">
                        <div>
                            <h3 className="text-xs font-semibold text-slate-500 pb-2 mb-1 border-b border-slate-200">
                                Personal Information
                            </h3>
                            <div className="divide-y divide-slate-100">
                                <DetailRow label="Date of Birth" value={dob ? formatDate(dob) : "—"} />
                                <DetailRow label="Gender" value={gender || "—"} />
                                <DetailRow label="Blood Group" value={bloodGroup || "—"} />
                                {religion && <DetailRow label="Religion" value={religion} />}
                                <DetailRow label="Personal Phone" value={phone || "—"} />
                                <DetailRow label="Home Address" value={address || "—"} />
                            </div>
                        </div>

                        <div>
                            <h3 className="text-xs font-semibold text-slate-500 pb-2 mb-1 border-b border-slate-200">
                                Guardian &amp; Contact
                            </h3>
                            <div className="divide-y divide-slate-100">
                                <DetailRow label="Guardian Name" value={parentName || "—"} />
                                <DetailRow label="Relation" value={parentRelation || "—"} />
                                <DetailRow label="Primary Contact" value={parentPhone || "—"} />
                                <DetailRow label="Email" value={parentEmail || "—"} />
                                <DetailRow label="Occupation" value={parentOccupation || "—"} />
                                {concessionValue > 0 && (
                                    <DetailRow
                                        label="Fee Concession"
                                        value={`PKR ${concessionValue.toLocaleString()}`}
                                    />
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Institutional Confirmation Note */}
                    <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 leading-relaxed">
                        This receipt certifies that <strong className="text-slate-900">{fullName}</strong> (GR #{" "}
                        <strong className="text-slate-900">{admissionNo}</strong>) has been officially enrolled at{" "}
                        <strong className="text-slate-900">{schoolName}</strong>. Please preserve this receipt for fee
                        verification, ID card issuance, and official academic records.
                    </div>
                </div>
            </div>

            {/* ── FOOTER: Signatures ── */}
            <div className="px-8 pb-7 pt-6">
                <div className="grid grid-cols-3 gap-10 pt-10 text-center">
                    <div>
                        <div className="border-t border-slate-300 pt-2 text-xs font-medium text-slate-600">
                            Parent / Guardian Signature
                        </div>
                    </div>
                    <div>
                        <div className="border-t border-slate-300 pt-2 text-xs font-medium text-slate-600">
                            Admissions Officer
                        </div>
                    </div>
                    <div>
                        <div className="border-t border-slate-300 pt-2 text-xs font-medium text-slate-600">
                            Principal / Official Stamp
                        </div>
                    </div>
                </div>

                <div className="mt-6 pt-3 border-t border-slate-100 text-xs text-slate-400">
                    Note: This receipt is issued without any overwriting or cutting.
                </div>
            </div>
        </div>
    );
};

export default EnrollmentReceipt;
