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
            className="bg-white w-[210mm] min-w-[210mm] min-h-[297mm] text-slate-800 mx-auto border border-slate-200 print:border-0 flex flex-col justify-between overflow-hidden"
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

                {/* ── BODY ── */}
                <div className="px-8 py-6 space-y-6">
                    {/* Student Identity Hero Box */}
                    <div className="rounded-xl bg-slate-50/80 border border-slate-200 p-4 flex items-center gap-5">
                        <div className="h-28 w-24 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0">
                            <img
                                src={photo || BlankProfile}
                                alt={fullName}
                                crossOrigin="anonymous"
                                className="h-full w-full object-cover"
                            />
                        </div>

                        <div className="flex-1 min-w-0 space-y-3">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-xs text-slate-500 mb-0.5">Student Full Name</p>
                                    <h2 className="text-lg font-bold text-slate-900 leading-tight mb-0">
                                        {fullName}
                                    </h2>
                                </div>
                                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                                    {enrollmentMode}
                                </span>
                            </div>

                            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-200/80">
                                <div>
                                    <div className="text-xs text-slate-500">GR #</div>
                                    <div className="text-sm font-bold text-slate-900 mt-0.5">{admissionNo}</div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-500">Enrollment Date</div>
                                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                                        {admissionDate ? formatDate(admissionDate) : issuedOn}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-500">Session</div>
                                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                                        {academicYear || "Current"}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Academic & Extra-Curricular Enrollment Summary */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
                            <Icon icon="ph:graduation-cap-bold" className="text-primary-600 text-base" />
                            <h3 className="text-sm font-bold text-slate-900 mb-0">
                                Enrollment Details
                            </h3>
                        </div>

                        {hasClass && (
                            <div className="grid grid-cols-3 gap-4 rounded-xl border border-slate-200 p-3.5 bg-white">
                                <div>
                                    <div className="text-xs text-slate-500">Assigned Class</div>
                                    <div className="text-sm font-bold text-slate-900 mt-0.5">{className}</div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-500">Section</div>
                                    <div className="text-sm font-bold text-slate-900 mt-0.5">{sectionName || "Default"}</div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-500">Academic Year</div>
                                    <div className="text-sm font-bold text-slate-900 mt-0.5">{academicYear || "Active Session"}</div>
                                </div>
                            </div>
                        )}

                        {hasCourses && (
                            <div className="rounded-xl border border-slate-200 overflow-hidden">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50 border-b border-slate-200">
                                            <th className="px-3.5 py-2 text-xs font-semibold text-slate-600">Extra-Curricular Course</th>
                                            <th className="px-3.5 py-2 text-xs font-semibold text-slate-600">Batch</th>
                                            <th className="px-3.5 py-2 text-xs font-semibold text-slate-600">Timing / Schedule</th>
                                            <th className="px-3.5 py-2 text-xs font-semibold text-slate-600 text-right">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {courseList.map((c, idx) => (
                                            <tr key={idx}>
                                                <td className="px-3.5 py-2.5 text-xs font-semibold text-slate-900">
                                                    {c.courseTitle || c.CourseTitle || "Course"}
                                                </td>
                                                <td className="px-3.5 py-2.5 text-xs font-medium text-primary-700">
                                                    {c.batchName || c.BatchName || "—"}
                                                </td>
                                                <td className="px-3.5 py-2.5 text-xs text-slate-600">
                                                    {c.timing
                                                        ? c.timing
                                                        : c.startTime && c.endTime
                                                            ? `${formatTime12(c.startTime)} – ${formatTime12(c.endTime)}`
                                                            : c.schedule || c.Schedule || "Flexible"}
                                                </td>
                                                <td className="px-3.5 py-2.5 text-xs font-semibold text-emerald-700 text-right">
                                                    {c.status || "Active"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Personal & Guardian Details Two-Column Grid */}
                    <div className="grid grid-cols-2 gap-6">
                        {/* Personal Information */}
                        <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
                                <Icon icon="ph:identification-card-bold" className="text-primary-600 text-base" />
                                <h3 className="text-sm font-bold text-slate-900 mb-0">
                                    Personal Information
                                </h3>
                            </div>
                            <div>
                                <DetailRow label="Date of Birth" value={dob ? formatDate(dob) : "Not Provided"} />
                                <DetailRow label="Gender" value={gender || "Not Provided"} />
                                <DetailRow label="Blood Group" value={bloodGroup || "Not Provided"} />
                                {religion && <DetailRow label="Religion" value={religion} />}
                                <DetailRow label="Personal Phone" value={phone || "Not Provided"} />
                                <DetailRow label="Home Address" value={address || "Not Provided"} />
                            </div>
                        </div>

                        {/* Guardian & Contact Information */}
                        <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                            <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
                                <Icon icon="ph:users-three-bold" className="text-primary-600 text-base" />
                                <h3 className="text-sm font-bold text-slate-900 mb-0">
                                    Guardian &amp; Contact
                                </h3>
                            </div>
                            <div>
                                <DetailRow label="Guardian Name" value={parentName || "Not Provided"} />
                                <DetailRow label="Relation" value={parentRelation} />
                                <DetailRow label="Primary Contact" value={parentPhone || "Not Provided"} />
                                <DetailRow label="Guardian Email" value={parentEmail || "Not Provided"} />
                                <DetailRow label="Occupation" value={parentOccupation || "Not Provided"} />
                                {concessionValue > 0 && (
                                    <DetailRow
                                        label="Approved Fee Concession"
                                        value={`PKR ${concessionValue.toLocaleString()}`}
                                    />
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Institutional Confirmation Note */}
                    <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5">
                        <Icon icon="ph:info-bold" className="text-primary-600 text-base shrink-0 mt-0.5" />
                        <span>
                            This receipt certifies that <strong>{fullName}</strong> (Admission / GR No:{" "}
                            <strong>{admissionNo}</strong>) has been officially enrolled at{" "}
                            <strong>{schoolName}</strong>. Please preserve this receipt for fee verification, ID card
                            issuance, and official academic records.
                        </span>
                    </div>
                </div>
            </div>

            {/* ── FOOTER: Signatures & Verification Metadata ── */}
            <div className="px-8 pb-7 pt-6">
                <div className="grid grid-cols-3 gap-8 pt-10 text-center">
                    <div>
                        <div className="border-t border-slate-300 pt-2 text-xs font-semibold text-slate-700">
                            Parent / Guardian Signature
                        </div>
                    </div>
                    <div>
                        <div className="border-t border-slate-300 pt-2 text-xs font-semibold text-slate-700">
                            Admissions Officer
                        </div>
                    </div>
                    <div>
                        <div className="border-t border-slate-300 pt-2 text-xs font-semibold text-slate-700">
                            Principal / Official Stamp
                        </div>
                    </div>
                </div>

                <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                    <span>Computer-generated official enrollment receipt • {schoolName}</span>
                    <span>Printed on {issuedOn}</span>
                </div>
            </div>
        </div>
    );
};

export default EnrollmentReceipt;
