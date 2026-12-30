import React from "react";
import moment from "moment";
import ReportViewer from "@/components/ui/ReportViewer";
import ReportHeader from "@/components/ui/ReportHeader";

const fmtNum = (val) => {
    if (val === null || val === undefined || val === "") return "";
    const n = Number(val);
    if (!Number.isFinite(n)) return "";
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
};

/**
 * Excel-like Printable Marksheet (Landscape A4 via ReportViewer).
 * - blank = false -> Full Tabulation / Marksheet with subject marks, Grand Total, %, Grade, Position (1st/2nd/3rd), Pass/Fail.
 * - blank = true  -> Clean Blank Marksheet with student details & subject columns (Max/Pass) and empty cells for manual entry.
 */
const MarksheetPrintView = ({
    isOpen,
    onClose,
    school,
    exam,
    subjects = [],
    rows = [],
    summary = null,
    blank = false,
}) => {
    if (!isOpen || !exam) return null;

    const targetLabel =
        exam.TargetType === "course"
            ? `${exam.CourseTitle || "Course"}${exam.BatchName ? ` — ${exam.BatchName}` : ""}`
            : `${exam.ClassName || "Class"}${exam.SectionName ? ` — Section ${exam.SectionName}` : ""}`;

    const totalMaxMarks = subjects.reduce((acc, s) => acc + Number(s.MaxMarks || 0), 0);
    const passPercent =
        summary && summary.totalStudents > 0
            ? Math.round((summary.passed / summary.totalStudents) * 100)
            : 0;

    return (
        <ReportViewer
            onClose={onClose}
            orientation="landscape"
            title={`${blank ? "Blank Marksheet" : "Marksheet"} — ${exam.Title} (${targetLabel})`}
        >
            <div className="bg-white text-slate-900 p-4 space-y-3" style={{ fontFamily: "'Google Sans Flex', sans-serif" }}>
                <ReportHeader school={school} orientation="landscape" />

                {/* Exam Banner + Result Summary (Single Box, No Separator) */}
                <div className="border border-slate-800 bg-slate-50 px-3 py-2 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <div className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
                                {exam.Title} {blank ? "— BLANK AWARD / MARKSHEET" : "— RESULT / TABULATION SHEET"}
                            </div>
                            <div className="text-[10.5px] font-semibold text-slate-700 mt-0.5">
                                {exam.TargetType === "course" ? "Course / Batch" : "Class / Section"}:{" "}
                                <span className="font-bold text-slate-900">{targetLabel}</span>
                                {exam.AcademicYearName ? ` · Session: ${exam.AcademicYearName}` : ""}
                                {exam.ExamDate ? ` · Date: ${moment(exam.ExamDate).format("DD MMM YYYY")}` : ""}
                            </div>
                        </div>
                        <div className="text-right text-[11px] text-slate-700">
                            <div>
                                {blank && (
                                    <>
                                        <span className="font-semibold">Total Students:</span>{" "}
                                        <span className="font-bold text-slate-900">{rows.length}</span>
                                        {" · "}
                                    </>
                                )}
                                <span className="font-semibold">Grand Max Marks:</span>{" "}
                                <span className="font-bold text-slate-900">{fmtNum(totalMaxMarks)}</span>
                            </div>
                            <div className="text-[10px] text-slate-500">
                                Printed on {moment().format("DD MMM YYYY, hh:mm A")}
                            </div>
                        </div>
                    </div>

                    {!blank && summary && (
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[10.5px]">
                            <div>
                                <span className="font-semibold text-slate-600">Total Students:</span>{" "}
                                <span className="font-extrabold text-slate-900 tabular-nums">{summary.totalStudents}</span>
                            </div>
                            <div>
                                <span className="font-semibold text-emerald-700">Passed:</span>{" "}
                                <span className="font-extrabold text-emerald-800 tabular-nums">{summary.passed}</span>
                            </div>
                            <div>
                                <span className="font-semibold text-rose-700">Failed:</span>{" "}
                                <span className="font-extrabold text-rose-800 tabular-nums">{summary.failed}</span>
                            </div>
                            <div>
                                <span className="font-semibold text-slate-600">Pass Percentage:</span>{" "}
                                <span className="font-extrabold text-slate-900 tabular-nums">{passPercent}%</span>
                            </div>
                            <div>
                                <span className="font-semibold text-slate-600">Highest Total:</span>{" "}
                                <span className="font-extrabold text-slate-900 tabular-nums">
                                    {fmtNum(summary.highestTotal)} / {fmtNum(totalMaxMarks)}
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Excel-Like Marksheet Table */}
                <div className="w-full overflow-x-auto">
                    <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
                        <thead>
                            <tr className="bg-slate-200/80 text-slate-900">
                                <th className="border border-slate-800 px-1.5 py-1.5 text-center font-bold w-8">Sr #</th>
                                <th className="border border-slate-800 px-1.5 py-1.5 text-center font-bold w-16">GR #</th>
                                <th className="border border-slate-800 px-1.5 py-1.5 text-center font-bold w-12">Roll #</th>
                                <th className="border border-slate-800 px-2 py-1.5 text-left font-bold min-w-[130px]">Student Name</th>
                                <th className="border border-slate-800 px-2 py-1.5 text-left font-bold min-w-[115px]">Father Name</th>
                                {subjects.map((sub) => (
                                    <th
                                        key={sub.ID}
                                        className="border border-slate-800 px-1.5 py-1.5 text-center font-bold min-w-[66px]"
                                    >
                                        <div className="leading-tight">{sub.SubjectName}</div>
                                        <div className="text-[9px] font-medium text-slate-600 mt-0.5">
                                            Max {fmtNum(sub.MaxMarks)} / Pass {fmtNum(sub.PassingMarks)}
                                        </div>
                                    </th>
                                ))}
                                <th className="border border-slate-800 px-1.5 py-1.5 text-center font-bold w-16 bg-slate-200">
                                    <div>Grand Total</div>
                                    <div className="text-[9px] font-medium text-slate-600">({fmtNum(totalMaxMarks)})</div>
                                </th>
                                <th className="border border-slate-800 px-1.5 py-1.5 text-center font-bold w-12 bg-slate-200">%</th>
                                <th className="border border-slate-800 px-1.5 py-1.5 text-center font-bold w-12 bg-slate-200">Grade</th>
                                <th className="border border-slate-800 px-1.5 py-1.5 text-center font-bold w-14 bg-slate-200">Position</th>
                                <th className="border border-slate-800 px-1.5 py-1.5 text-center font-bold w-14 bg-slate-200">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={10 + subjects.length}
                                        className="border border-slate-800 py-8 text-center text-slate-500"
                                    >
                                        No students found in this {exam.TargetType === "course" ? "batch" : "section"}.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row, idx) => (
                                    <tr key={row.studentId} className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}>
                                        <td className={`border border-slate-800 px-1.5 text-center tabular-nums ${blank ? "py-2.5" : "py-1.5"}`}>
                                            {idx + 1}
                                        </td>
                                        <td className="border border-slate-800 px-1.5 py-1.5 text-center tabular-nums">
                                            {row.grNumber || "—"}
                                        </td>
                                        <td className="border border-slate-800 px-1.5 py-1.5 text-center tabular-nums">
                                            {row.rollNumber || "—"}
                                        </td>
                                        <td className="border border-slate-800 px-2 py-1.5 font-semibold text-slate-900">
                                            {row.fullName}
                                        </td>
                                        <td className="border border-slate-800 px-2 py-1.5 text-slate-700">
                                            {row.fatherName || "—"}
                                        </td>

                                        {subjects.map((sub) => {
                                            if (blank) {
                                                return (
                                                    <td
                                                        key={sub.ID}
                                                        className="border border-slate-800 px-1.5 py-2.5 text-center"
                                                    >
                                                        &nbsp;
                                                    </td>
                                                );
                                            }
                                            const cell = row.marks?.[sub.ID];
                                            const isFailOrAb = cell?.isAbsent || cell?.status === "Fail";
                                            return (
                                                <td
                                                    key={sub.ID}
                                                    className={`border border-slate-800 px-1.5 py-1.5 text-center tabular-nums font-semibold ${isFailOrAb ? "bg-rose-50 text-rose-700" : "text-slate-900"}`}
                                                >
                                                    {cell?.isAbsent
                                                        ? "AB"
                                                        : cell?.obtainedMarks !== null && cell?.obtainedMarks !== undefined
                                                            ? fmtNum(cell.obtainedMarks)
                                                            : "—"}
                                                </td>
                                            );
                                        })}

                                        <td className="border border-slate-800 px-1.5 py-1.5 text-center font-bold tabular-nums bg-slate-50">
                                            {blank ? "" : row.status === "Pending" && row.obtainedTotal === 0 ? "—" : fmtNum(row.obtainedTotal)}
                                        </td>
                                        <td className="border border-slate-800 px-1.5 py-1.5 text-center tabular-nums bg-slate-50">
                                            {blank ? "" : row.status === "Pending" && row.obtainedTotal === 0 ? "—" : `${row.percentage}%`}
                                        </td>
                                        <td className="border border-slate-800 px-1.5 py-1.5 text-center font-bold bg-slate-50">
                                            {blank ? "" : row.grade}
                                        </td>
                                        <td className="border border-slate-800 px-1.5 py-1.5 text-center font-bold bg-slate-50">
                                            {blank ? "" : row.position}
                                        </td>
                                        <td
                                            className={`border border-slate-800 px-1.5 py-1.5 text-center font-bold ${
                                                blank
                                                    ? "bg-slate-50"
                                                    : row.status === "Pass"
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : row.status === "Fail"
                                                            ? "bg-rose-50 text-rose-700"
                                                            : "bg-slate-50 text-slate-500"
                                            }`}
                                        >
                                            {blank ? "" : row.status === "Pending" ? "—" : row.status}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-3 gap-8 pt-8 text-center text-[11px] font-semibold text-slate-700">
                    <div>
                        <div className="border-t border-slate-800 pt-1">Prepared By / Class Teacher</div>
                    </div>
                    <div>
                        <div className="border-t border-slate-800 pt-1">Controller of Examinations</div>
                    </div>
                    <div>
                        <div className="border-t border-slate-800 pt-1">Principal / Director</div>
                    </div>
                </div>
            </div>
        </ReportViewer>
    );
};

export default MarksheetPrintView;
