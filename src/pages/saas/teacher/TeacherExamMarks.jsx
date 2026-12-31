import React, { useEffect, useState } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import ExamMarksGrid from "@/components/academic/ExamMarksGrid";
import DateSheetPrintView from "@/components/academic/DateSheetPrintView";

const fmtTime = (t) => {
    if (!t) return "";
    const m = moment(String(t).trim(), ["HH:mm:ss", "HH:mm", "h:mm A", "hh:mm A"], true);
    return m.isValid() ? m.format("hh:mm A") : String(t);
};

/**
 * Teacher Portal — Exam Marks & Date Sheet
 * - Marks Entry tab: teachers see ONLY exams for their assigned classes/sections or course batches.
 * - My Date Sheet tab: teachers see ONLY their assigned subjects' exam schedule + printable Date Sheet.
 */
const TeacherExamMarks = () => {
    const [activeTab, setActiveTab] = useState("marks"); // "marks" | "datesheet"
    const [loading, setLoading] = useState(true);
    const [exams, setExams] = useState([]);
    const [openedExamId, setOpenedExamId] = useState(null);

    const [loadingDs, setLoadingDs] = useState(false);
    const [dsSchool, setDsSchool] = useState(null);
    const [dateSheets, setDateSheets] = useState([]);
    const [printSheet, setPrintSheet] = useState(null);

    const fetchAssignedExams = async () => {
        try {
            setLoading(true);
            const res = await get("/exams?scope=teacher");
            const data = res?.data || res || {};
            setExams(Array.isArray(data.exams) ? data.exams : []);
        } catch {
            toast.error("Failed to load assigned exams");
        } finally {
            setLoading(false);
        }
    };

    const fetchTeacherDateSheet = async () => {
        try {
            setLoadingDs(true);
            const res = await get("/exams/datesheet/teacher");
            const data = res?.data || res || {};
            setDsSchool(data.school || null);
            setDateSheets(Array.isArray(data.dateSheets) ? data.dateSheets : []);
        } catch {
            toast.error("Failed to load exam date sheet");
        } finally {
            setLoadingDs(false);
        }
    };

    useEffect(() => {
        fetchAssignedExams();
        fetchTeacherDateSheet();
    }, []);

    return (
        <div className="space-y-4 animate-fade-in">
            <PageHeader
                icon="ph:exam-duotone"
                title="Exam Marks & Date Sheet"
                description="View your assigned subjects' exam date sheet and enter student marks for your assigned classes or batches."
            />

            {openedExamId ? (
                <ExamMarksGrid
                    examId={openedExamId}
                    scope="teacher"
                    onBack={() => {
                        setOpenedExamId(null);
                        fetchAssignedExams();
                    }}
                    onExamUpdated={fetchAssignedExams}
                />
            ) : (
                <>
                    {/* Tabs */}
                    <div className="inline-flex rounded-xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-1">
                        <button
                            type="button"
                            onClick={() => setActiveTab("marks")}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                                activeTab === "marks"
                                    ? "bg-primary-600 text-white shadow-sm"
                                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                            }`}
                        >
                            <Icon icon="ph:table-duotone" className="w-4 h-4" />
                            <span>Marks Entry ({exams.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("datesheet")}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                                activeTab === "datesheet"
                                    ? "bg-primary-600 text-white shadow-sm"
                                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                            }`}
                        >
                            <Icon icon="ph:calendar-dots-duotone" className="w-4 h-4" />
                            <span>My Date Sheet ({dateSheets.length})</span>
                        </button>
                    </div>

                    {activeTab === "marks" ? (
                        loading ? (
                            <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-slate-400">
                                <Icon icon="ph:spinner-gap-bold" className="w-8 h-8 animate-spin text-primary-500" />
                                <span className="text-sm font-medium">Loading your assigned exams...</span>
                            </div>
                        ) : exams.length === 0 ? (
                            <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-12 text-center">
                                <Icon icon="ph:exam-duotone" className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                <h4 className="text-base font-bold text-slate-800 dark:text-white mb-1">
                                    No Exams Assigned Yet
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 max-w-md mx-auto">
                                    Once administration creates an exam for one of your assigned class sections or course batches, it will appear here for marks entry.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                {exams.map((exam) => {
                                    const isCourse = exam.TargetType === "course";
                                    const targetLabel = isCourse
                                        ? `${exam.CourseTitle || "Course"} — ${exam.BatchName || "Batch"}`
                                        : `${exam.ClassName || "Class"} — Section ${exam.SectionName || ""}`;
                                    const editableSet = new Set(exam.editableSubjectIds || []);

                                    return (
                                        <div
                                            key={exam.ID}
                                            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#14161F] p-4 flex flex-col justify-between gap-3.5 hover:border-primary-300 dark:hover:border-primary-500/40 transition-all"
                                        >
                                            <div className="space-y-2.5">
                                                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">
                                                    <span
                                                        className={
                                                            isCourse
                                                                ? "text-violet-600 dark:text-violet-400"
                                                                : "text-sky-600 dark:text-sky-400"
                                                        }
                                                    >
                                                        {isCourse ? "Course / Batch" : "Class / Section"}
                                                    </span>
                                                    <span className="text-slate-400">·</span>
                                                    <span
                                                        className={
                                                            exam.Status === "Open"
                                                                ? "text-emerald-600 dark:text-emerald-400"
                                                                : "text-amber-600 dark:text-amber-400"
                                                        }
                                                    >
                                                        {exam.Status}
                                                    </span>
                                                </div>

                                                <div>
                                                    <h4 className="text-base font-bold text-slate-900 dark:text-white truncate mb-0 mt-1">
                                                        {exam.Title}
                                                    </h4>
                                                    <p className="text-xs text-primary-600 dark:text-primary-400 font-semibold truncate mb-0 mt-0.5">
                                                        {targetLabel}
                                                    </p>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                                                    {exam.ExamDate && (
                                                        <span className="inline-flex items-center gap-1">
                                                            <Icon icon="ph:calendar-blank-duotone" className="w-3.5 h-3.5" />
                                                            {moment(exam.ExamDate).format("DD MMM YYYY")}
                                                        </span>
                                                    )}
                                                    <span>
                                                        Assigned: <strong>{exam.editableSubjectCount || 0}</strong> / {exam.SubjectCount || 0} subjects
                                                    </span>
                                                </div>

                                                {Array.isArray(exam.subjects) && exam.subjects.length > 0 && (
                                                    <div className="flex flex-wrap gap-1">
                                                        {exam.subjects
                                                            .filter((s) => editableSet.has(Number(s.ID)))
                                                            .map((s) => (
                                                                <span
                                                                    key={s.ID}
                                                                    className="px-2 py-0.5 rounded bg-primary-50 dark:bg-primary-500/15 text-[10px] font-semibold text-primary-700 dark:text-primary-300"
                                                                >
                                                                    {s.SubjectName}
                                                                    {s.PaperDate ? ` · ${moment(s.PaperDate).format("DD MMM")}` : ""}
                                                                    {` (${Number(s.MaxMarks)})`}
                                                                </span>
                                                            ))}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                                                <button
                                                    type="button"
                                                    onClick={() => setOpenedExamId(exam.ID)}
                                                    className="w-full h-9 px-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                                                >
                                                    <Icon icon={exam.Status === "Open" ? "ph:pencil-simple-bold" : "ph:eye-bold"} className="w-3.5 h-3.5" />
                                                    <span>{exam.Status === "Open" ? "Enter Marks" : "View Marks"}</span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )
                    ) : loadingDs ? (
                        <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-slate-400">
                            <Icon icon="ph:spinner-gap-bold" className="w-8 h-8 animate-spin text-primary-500" />
                            <span className="text-sm font-medium">Loading your exam date sheet...</span>
                        </div>
                    ) : dateSheets.length === 0 ? (
                        <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-12 text-center">
                            <Icon icon="ph:calendar-dots-duotone" className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                            <h4 className="text-base font-bold text-slate-800 dark:text-white mb-1">
                                No Exam Date Sheets Scheduled
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 max-w-md mx-auto">
                                Exam schedules for your assigned subjects will appear here once created by administration.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {dateSheets.map((ds) => (
                                <div
                                    key={ds.key}
                                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#14161F] overflow-hidden shadow-sm"
                                >
                                    <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-0">
                                                {ds.title}
                                            </h4>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 mt-0.5">
                                                {ds.academicYearName ? `Session: ${ds.academicYearName} · ` : ""}
                                                Showing {ds.papers.length} assigned {ds.papers.length === 1 ? "paper" : "papers"}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setPrintSheet(ds)}
                                            className="h-8 px-3 rounded-lg border border-primary-200 dark:border-primary-500/40 bg-primary-50 dark:bg-primary-500/15 hover:bg-primary-100 text-xs font-semibold text-primary-700 dark:text-primary-300 inline-flex items-center gap-1.5"
                                        >
                                            <Icon icon="ph:printer-duotone" className="w-4 h-4" />
                                            <span>Print Date Sheet</span>
                                        </button>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="w-full border-collapse text-xs">
                                            <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300">
                                                <tr>
                                                    <th className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 text-left font-bold">Date</th>
                                                    <th className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 text-left font-bold">Day / Time</th>
                                                    <th className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 text-left font-bold">Class / Batch</th>
                                                    <th className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 text-left font-bold">Subject</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {ds.papers.map((p, idx) => {
                                                    const timeStr =
                                                        p.startTime || p.endTime
                                                            ? [fmtTime(p.startTime), fmtTime(p.endTime)].filter(Boolean).join(" – ")
                                                            : "";
                                                    return (
                                                        <tr key={`${p.id}-${idx}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                                                            <td className="border-b border-slate-100 dark:border-slate-800/70 px-3 py-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                                                {p.paperDate ? moment(p.paperDate).format("DD MMM YYYY") : "TBD"}
                                                            </td>
                                                            <td className="border-b border-slate-100 dark:border-slate-800/70 px-3 py-2.5 whitespace-nowrap">
                                                                <div className="font-medium text-slate-700 dark:text-slate-200 leading-tight">
                                                                    {p.paperDate ? moment(p.paperDate).format("dddd") : "—"}
                                                                </div>
                                                                {timeStr && (
                                                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                                                                        {timeStr}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="border-b border-slate-100 dark:border-slate-800/70 px-3 py-2.5 font-semibold text-primary-600 dark:text-primary-400">
                                                                {p.targetLabel}
                                                            </td>
                                                            <td className="border-b border-slate-100 dark:border-slate-800/70 px-3 py-2.5 font-bold text-slate-900 dark:text-white">
                                                                {p.subjectName}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Printable Teacher Date Sheet Modal */}
            <DateSheetPrintView
                isOpen={Boolean(printSheet)}
                onClose={() => setPrintSheet(null)}
                school={dsSchool}
                title={printSheet?.title || "Examination"}
                subtitle="Teacher Assigned Papers"
                academicYearName={printSheet?.academicYearName || ""}
                instructions={printSheet?.instructions || ""}
                papers={printSheet?.papers || []}
                mode="list"
                showTargetColumn
            />
        </div>
    );
};

export default TeacherExamMarks;
