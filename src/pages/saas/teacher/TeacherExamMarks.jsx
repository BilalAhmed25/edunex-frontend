import React, { useEffect, useState } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import ExamMarksGrid from "@/components/academic/ExamMarksGrid";

/**
 * Teacher Portal — Exam Marks Entry
 * Teachers see ONLY exams created for their assigned classes' sections or courses' batches,
 * and can enter marks strictly for their assigned subjects/batches.
 */
const TeacherExamMarks = () => {
    const [loading, setLoading] = useState(true);
    const [exams, setExams] = useState([]);
    const [openedExamId, setOpenedExamId] = useState(null);

    const fetchAssignedExams = async () => {
        try {
            setLoading(true);
            const res = await get("/exams?scope=teacher");
            const data = res?.data || res || {};
            setExams(Array.isArray(data.exams) ? data.exams : []);
        } catch (err) {
            toast.error("Failed to load assigned exams");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAssignedExams();
    }, []);

    return (
        <div className="space-y-4 animate-fade-in">
            <PageHeader
                icon="ph:exam-duotone"
                title="Exam Marks"
                description="Enter student marks for exams belonging to your assigned classes/sections or course batches."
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
            ) : loading ? (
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
                                    <div className="flex items-center gap-1.5">
                                        <span
                                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                                isCourse
                                                    ? "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                                                    : "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
                                            }`}
                                        >
                                            {isCourse ? "Course / Batch" : "Class / Section"}
                                        </span>
                                        <span
                                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                                exam.Status === "Open"
                                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                                    : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                            }`}
                                        >
                                            {exam.Status}
                                        </span>
                                    </div>

                                    <div>
                                        <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate mb-0">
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
                                                        {s.SubjectName} ({Number(s.MaxMarks)})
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
            )}
        </div>
    );
};

export default TeacherExamMarks;
