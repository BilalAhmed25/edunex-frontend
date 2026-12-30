import React, { useEffect, useMemo, useState } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import { del, get, post, put } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import ExamMarksGrid from "@/components/academic/ExamMarksGrid";
import MarksheetPrintView from "@/components/academic/MarksheetPrintView";

const STATUS_OPTIONS = [
    { value: "Open", label: "Open (Teachers & Admins can enter marks)" },
    { value: "Locked", label: "Locked (Read-only)" },
    { value: "Published", label: "Published" },
];

const Marksheets = () => {
    const [loading, setLoading] = useState(true);
    const [exams, setExams] = useState([]);
    const [classes, setClasses] = useState([]);
    const [allSubjects, setAllSubjects] = useState([]);
    const [academicYears, setAcademicYears] = useState([]);
    const [courses, setCourses] = useState([]);
    const [batches, setBatches] = useState([]);

    const [filterType, setFilterType] = useState("all"); // "all" | "class" | "course"
    const [searchQuery, setSearchQuery] = useState("");
    const [openedExamId, setOpenedExamId] = useState(null);

    // Quick Print directly from exam card
    const [quickPrint, setQuickPrint] = useState(null); // { school, exam, subjects, rows, summary, blank }
    const [loadingPrintId, setLoadingPrintId] = useState(null);

    // Create / Edit Exam Modal
    const [modalOpen, setModalOpen] = useState(false);
    const [editingExam, setEditingExam] = useState(null);
    const [savingExam, setSavingExam] = useState(false);
    const [form, setForm] = useState({
        title: "",
        examDate: moment().format("YYYY-MM-DD"),
        targetType: "class",
        academicYearID: "",
        classID: "",
        sectionID: "",
        courseID: "",
        batchID: "",
        status: "Open",
        subjects: [],
    });

    const fetchExams = async () => {
        try {
            setLoading(true);
            const res = await get("/exams");
            const data = res?.data || res || {};
            setExams(Array.isArray(data.exams) ? data.exams : []);
        } catch (err) {
            toast.error("Failed to load exams");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExams();
        Promise.all([
            get("/academic/classes").catch(() => ({ data: [] })),
            get("/academic/subjects").catch(() => ({ data: [] })),
            get("/academic/years").catch(() => ({ data: [] })),
            get("/courses").catch(() => ({ data: [] })),
            get("/courses/batches/all").catch(() => ({ data: [] })),
        ]).then(([clsRes, subRes, yrRes, crsRes, batchRes]) => {
            if (Array.isArray(clsRes?.data)) setClasses(clsRes.data);
            if (Array.isArray(subRes?.data)) setAllSubjects(subRes.data);
            if (Array.isArray(yrRes?.data)) setAcademicYears(yrRes.data);
            if (Array.isArray(crsRes?.data)) setCourses(crsRes.data);
            if (Array.isArray(batchRes?.data)) setBatches(batchRes.data);
        });
    }, []);

    const selectedClassObj = useMemo(
        () => classes.find((c) => String(c.ID) === String(form.classID)) || null,
        [classes, form.classID]
    );
    const availableSections = useMemo(
        () => (Array.isArray(selectedClassObj?.sections) ? selectedClassObj.sections : []),
        [selectedClassObj]
    );
    const availableBatches = useMemo(() => {
        if (!form.courseID) return [];
        return batches.filter((b) => String(b.CourseID) === String(form.courseID));
    }, [batches, form.courseID]);

    const yearOptions = useMemo(
        () => academicYears.map((y) => ({ value: String(y.ID), label: y.Name })),
        [academicYears]
    );
    const classOptions = useMemo(
        () => classes.map((c) => ({ value: String(c.ID), label: c.Name })),
        [classes]
    );
    const sectionOptions = useMemo(
        () => availableSections.map((s) => ({ value: String(s.ID), label: s.Name })),
        [availableSections]
    );
    const courseOptions = useMemo(
        () => courses.map((c) => ({ value: String(c.ID), label: c.Title })),
        [courses]
    );
    const batchOptions = useMemo(
        () => availableBatches.map((b) => ({ value: String(b.ID), label: b.BatchName })),
        [availableBatches]
    );

    const openCreateModal = () => {
        const activeYr = academicYears.find((y) => y.IsActive) || academicYears[0];
        const defaultTarget = classes.length > 0 ? "class" : "course";
        setEditingExam(null);
        setForm({
            title: "",
            examDate: moment().format("YYYY-MM-DD"),
            targetType: defaultTarget,
            academicYearID: activeYr?.ID ? String(activeYr.ID) : "",
            classID: "",
            sectionID: "",
            courseID: "",
            batchID: "",
            status: "Open",
            subjects: [],
        });
        setModalOpen(true);
    };

    const openEditModal = (exam) => {
        setEditingExam(exam);
        setForm({
            title: exam.Title || "",
            examDate: exam.ExamDate ? moment(exam.ExamDate).format("YYYY-MM-DD") : "",
            targetType: exam.TargetType || "class",
            academicYearID: exam.AcademicYearID ? String(exam.AcademicYearID) : "",
            classID: exam.ClassID ? String(exam.ClassID) : "",
            sectionID: exam.SectionID ? String(exam.SectionID) : "",
            courseID: exam.CourseID ? String(exam.CourseID) : "",
            batchID: exam.BatchID ? String(exam.BatchID) : "",
            status: exam.Status || "Open",
            subjects: (exam.subjects || []).map((s) => ({
                id: s.ID,
                subjectID: s.SubjectID || null,
                subjectName: s.SubjectName,
                maxMarks: s.MaxMarks !== null && s.MaxMarks !== undefined ? String(Number(s.MaxMarks)) : "",
                passingMarks: s.PassingMarks !== null && s.PassingMarks !== undefined ? String(Number(s.PassingMarks)) : "",
            })),
        });
        setModalOpen(true);
    };

    const handleClassChange = (nextClassId) => {
        const cls = classes.find((c) => String(c.ID) === String(nextClassId));
        const mappedSubs = Array.isArray(cls?.subjects) && cls.subjects.length > 0 ? cls.subjects : allSubjects;
        setForm((prev) => ({
            ...prev,
            classID: nextClassId,
            sectionID: "",
            subjects: mappedSubs.map((s) => ({
                subjectID: s.ID || s.SubjectID || null,
                subjectName: s.Name || s.SubjectName || "",
                maxMarks: "",
                passingMarks: "",
            })),
        }));
    };

    const handleCourseChange = (nextCourseId) => {
        const crs = courses.find((c) => String(c.ID) === String(nextCourseId));
        setForm((prev) => ({
            ...prev,
            courseID: nextCourseId,
            batchID: "",
            subjects: crs
                ? [
                    {
                        subjectID: null,
                        subjectName: crs.Title || "Theory",
                        maxMarks: "",
                        passingMarks: "",
                    },
                ]
                : [],
        }));
    };

    const addSubjectRow = () => {
        setForm((prev) => ({
            ...prev,
            subjects: [...prev.subjects, { subjectID: null, subjectName: "", maxMarks: "", passingMarks: "" }],
        }));
    };

    const updateSubjectRow = (idx, patchObj) => {
        setForm((prev) => ({
            ...prev,
            subjects: prev.subjects.map((row, i) => (i === idx ? { ...row, ...patchObj } : row)),
        }));
    };

    const removeSubjectRow = (idx) => {
        setForm((prev) => ({
            ...prev,
            subjects: prev.subjects.filter((_, i) => i !== idx),
        }));
    };

    const handleSaveExam = async (e) => {
        e.preventDefault();
        if (!form.title.trim()) {
            toast.error("Please enter an exam title");
            return;
        }
        if (form.targetType === "class" && (!form.classID || !form.sectionID)) {
            toast.error("Please select Class and Section");
            return;
        }
        if (form.targetType === "course" && (!form.courseID || !form.batchID)) {
            toast.error("Please select Course and Batch");
            return;
        }
        const validSubjects = form.subjects.filter((s) => String(s.subjectName || "").trim());
        if (validSubjects.length === 0) {
            toast.error("Please add at least one subject / assessment component");
            return;
        }

        const preparedSubjects = [];
        for (const sub of validSubjects) {
            const name = String(sub.subjectName || "").trim();
            const rawMax = String(sub.maxMarks ?? "").trim();
            const rawPass = String(sub.passingMarks ?? "").trim();
            const maxM = Number(rawMax);
            const passM = rawPass === "" ? NaN : Number(rawPass);

            if (!rawMax || !Number.isFinite(maxM) || maxM <= 0) {
                toast.error(`Please enter valid Max Marks (> 0) for "${name}"`);
                return;
            }
            if (rawPass === "" || !Number.isFinite(passM) || passM < 0) {
                toast.error(`Please enter valid Passing Marks (>= 0) for "${name}"`);
                return;
            }
            if (passM > maxM) {
                toast.error(`Passing Marks cannot exceed Max Marks (${maxM}) for "${name}"`);
                return;
            }

            preparedSubjects.push({
                ...sub,
                subjectName: name,
                maxMarks: maxM,
                passingMarks: passM,
            });
        }

        try {
            setSavingExam(true);
            const payload = {
                title: form.title.trim(),
                examDate: form.examDate || null,
                targetType: form.targetType,
                academicYearID: form.academicYearID || null,
                classID: form.targetType === "class" ? form.classID : null,
                sectionID: form.targetType === "class" ? form.sectionID : null,
                courseID: form.targetType === "course" ? form.courseID : null,
                batchID: form.targetType === "course" ? form.batchID : null,
                status: form.status,
                subjects: preparedSubjects,
            };

            if (editingExam) {
                await put(`/exams/${editingExam.ID}`, payload);
                toast.success("Exam updated!");
            } else {
                await post("/exams", payload);
                toast.success("Exam created!");
            }
            setModalOpen(false);
            fetchExams();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to save exam");
        } finally {
            setSavingExam(false);
        }
    };

    const handleDeleteExam = async (exam) => {
        if (!window.confirm(`Delete "${exam.Title}" and all entered marks?`)) return;
        try {
            await del(`/exams/${exam.ID}`);
            toast.success("Exam deleted");
            fetchExams();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to delete exam");
        }
    };

    const handleQuickPrint = async (exam, blank) => {
        try {
            setLoadingPrintId(`${exam.ID}-${blank ? "blank" : "filled"}`);
            const res = await get(`/exams/${exam.ID}/sheet`);
            const data = res?.data || res || {};
            setQuickPrint({
                school: data.school,
                exam: data.exam,
                subjects: data.subjects || [],
                rows: data.rows || [],
                summary: data.summary || null,
                blank,
            });
        } catch (err) {
            toast.error("Failed to load marksheet for printing");
        } finally {
            setLoadingPrintId(null);
        }
    };

    const filteredExams = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return exams.filter((e) => {
            if (filterType !== "all" && e.TargetType !== filterType) return false;
            if (!q) return true;
            return [e.Title, e.ClassName, e.SectionName, e.CourseTitle, e.BatchName, e.AcademicYearName]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(q);
        });
    }, [exams, filterType, searchQuery]);

    return (
        <div className="space-y-4 animate-fade-in">
            <PageHeader
                icon="ph:exam-duotone"
                title="Marksheets & Exams"
                description="Create exams for classes/sections or courses/batches, manage marks entry, and print filled or blank Excel-like marksheets."
            />

            {openedExamId ? (
                <ExamMarksGrid
                    examId={openedExamId}
                    scope="master"
                    onBack={() => {
                        setOpenedExamId(null);
                        fetchExams();
                    }}
                    onExamUpdated={fetchExams}
                />
            ) : (
                <>
                    {/* Top Controls */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="inline-flex h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] p-1">
                                {[
                                    { id: "all", label: "All Exams" },
                                    { id: "class", label: "Classes" },
                                    { id: "course", label: "Courses" },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setFilterType(tab.id)}
                                        className={`px-3 rounded-lg text-xs font-semibold transition-colors ${filterType === tab.id
                                            ? "bg-primary-600 text-white shadow-sm"
                                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                                            }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            <div className="relative w-full sm:w-64">
                                <Icon
                                    icon="ph:magnifying-glass-bold"
                                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                                />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search exam, class, course..."
                                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                />
                            </div>
                        </div>

                        <Button
                            text="Create Exam"
                            icon="ph:plus-bold"
                            className="btn-primary h-10 pl-4 pr-4 text-xs w-full md:w-auto justify-center whitespace-nowrap"
                            onClick={openCreateModal}
                        />
                    </div>

                    {/* Exams List */}
                    {loading ? (
                        <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-slate-400">
                            <Icon icon="ph:spinner-gap-bold" className="w-8 h-8 animate-spin text-primary-500" />
                            <span className="text-sm font-medium">Loading exams...</span>
                        </div>
                    ) : filteredExams.length === 0 ? (
                        <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-12 text-center">
                            <Icon icon="ph:exam-duotone" className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                            <h4 className="text-base font-bold text-slate-800 dark:text-white mb-1">
                                No Exams Created Yet
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 max-w-md mx-auto">
                                Create an exam for any Class &amp; Section or Course &amp; Batch so teachers or admins can enter marks and generate Excel-like marksheets.
                            </p>
                            <Button
                                text="Create First Exam"
                                icon="ph:plus-bold"
                                className="btn-primary h-9 pl-4 pr-4 text-xs mx-auto"
                                onClick={openCreateModal}
                            />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {filteredExams.map((exam) => {
                                const isCourse = exam.TargetType === "course";
                                const targetLabel = isCourse
                                    ? `${exam.CourseTitle || "Course"} — ${exam.BatchName || "Batch"}`
                                    : `${exam.ClassName || "Class"} — Section ${exam.SectionName || ""}`;

                                const isLoadingFilled = loadingPrintId === `${exam.ID}-filled`;
                                const isLoadingBlank = loadingPrintId === `${exam.ID}-blank`;
                                const isBusyPrinting = isLoadingFilled || isLoadingBlank;

                                return (
                                    <div
                                        key={exam.ID}
                                        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#14161F] p-4 flex flex-col justify-between gap-3.5 hover:border-primary-300 dark:hover:border-primary-500/40 transition-all"
                                    >
                                        <div className="space-y-2.5">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-1.5 mb-1 text-[11px] font-bold uppercase tracking-wide">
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
                                                                    : exam.Status === "Published"
                                                                        ? "text-primary-600 dark:text-primary-400"
                                                                        : "text-amber-600 dark:text-amber-400"
                                                            }
                                                        >
                                                            {exam.Status}
                                                        </span>
                                                    </div>
                                                    <h4 className="text-base font-bold text-slate-900 dark:text-white truncate mb-0 mt-2">
                                                        {exam.Title}
                                                    </h4>
                                                    <p className="text-xs text-primary-600 dark:text-primary-400 font-semibold truncate mb-0 mt-0.5">
                                                        {targetLabel}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(exam)}
                                                        title="Edit Exam"
                                                        className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 transition-colors"
                                                    >
                                                        <Icon icon="ph:pencil-simple-bold" className="w-[18px] h-[18px]" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteExam(exam)}
                                                        title="Delete Exam"
                                                        className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 transition-colors"
                                                    >
                                                        <Icon icon="ph:trash-bold" className="w-[18px] h-[18px]" />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                                                <span className="inline-flex items-center gap-1">
                                                    <Icon icon="ph:books-duotone" className="w-3.5 h-3.5" />
                                                    {exam.SubjectCount || 0} {(exam.SubjectCount || 0) === 1 ? "Subject" : "Subjects"}
                                                </span>
                                                {exam.ExamDate && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Icon icon="ph:calendar-blank-duotone" className="w-3.5 h-3.5" />
                                                        {moment(exam.ExamDate).format("DD MMM YYYY")}
                                                    </span>
                                                )}
                                                {exam.AcademicYearName && (
                                                    <span>{exam.AcademicYearName}</span>
                                                )}
                                            </div>

                                            {Array.isArray(exam.subjects) && exam.subjects.length > 0 && (
                                                <div className="flex flex-wrap gap-1">
                                                    {exam.subjects.slice(0, 5).map((s) => (
                                                        <span
                                                            key={s.ID}
                                                            className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-300"
                                                        >
                                                            {s.SubjectName} ({Number(s.MaxMarks)})
                                                        </span>
                                                    ))}
                                                    {exam.subjects.length > 5 && (
                                                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-500">
                                                            +{exam.subjects.length - 5} more
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setOpenedExamId(exam.ID)}
                                                className="flex-1 h-8 px-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                                            >
                                                <Icon icon="ph:table-bold" className="w-3.5 h-3.5" />
                                                <span>Open Sheet</span>
                                            </button>
                                            <button
                                                type="button"
                                                disabled={isBusyPrinting}
                                                onClick={() => handleQuickPrint(exam, false)}
                                                title="Print Marksheet"
                                                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                                            >
                                                <Icon
                                                    icon={isLoadingFilled ? "ph:spinner-gap-bold" : "ph:printer-duotone"}
                                                    className={`w-3.5 h-3.5 text-primary-500 ${isLoadingFilled ? "animate-spin" : ""}`}
                                                />
                                                <span>{isLoadingFilled ? "Please wait..." : "Print"}</span>
                                            </button>
                                            <button
                                                type="button"
                                                disabled={isBusyPrinting}
                                                onClick={() => handleQuickPrint(exam, true)}
                                                title="Print Blank Sheet (No Marks)"
                                                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                                            >
                                                <Icon
                                                    icon={isLoadingBlank ? "ph:spinner-gap-bold" : "ph:file-dashed-duotone"}
                                                    className={`w-3.5 h-3.5 text-slate-500 ${isLoadingBlank ? "animate-spin" : ""}`}
                                                />
                                                <span>{isLoadingBlank ? "Please wait..." : "Blank"}</span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </>
            )}

            {/* Create / Edit Exam Modal */}
            <Modal
                title={editingExam ? "Edit Exam & Subjects" : "Create New Exam"}
                activeModal={modalOpen}
                onClose={() => setModalOpen(false)}
                className="max-w-4xl"
            >
                <form onSubmit={handleSaveExam} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="sm:col-span-2">
                            <Textinput
                                label="Exam Title *"
                                name="examTitle"
                                icon="ph:exam-duotone"
                                required
                                value={form.title}
                                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                                placeholder="e.g., Mid-Term Examination 2026"
                            />
                        </div>

                        <div>
                            <Textinput
                                type="date"
                                label="Exam Date"
                                name="examDate"
                                icon="ph:calendar-blank-duotone"
                                value={form.examDate}
                                onChange={(e) => setForm((p) => ({ ...p, examDate: e.target.value }))}
                            />
                        </div>

                        <div>
                            <Select
                                label="Status"
                                icon="ph:toggle-right-duotone"
                                options={STATUS_OPTIONS}
                                value={STATUS_OPTIONS.find((o) => o.value === form.status) || STATUS_OPTIONS[0]}
                                onChange={(opt) => setForm((p) => ({ ...p, status: opt?.value || "Open" }))}
                            />
                        </div>
                    </div>

                    {/* Target Type Selector (disabled on edit so existing marks stay mapped) */}
                    {!editingExam && (
                        <div className="space-y-3.5 pt-1">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                    Target Scope
                                </label>
                                <div className="grid grid-cols-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-1">
                                    {[
                                        { id: "class", label: "Class & Section", icon: "ph:chalkboard-duotone" },
                                        { id: "course", label: "Course & Batch", icon: "ph:stack-duotone" },
                                    ].map((t) => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() =>
                                                setForm((p) => ({
                                                    ...p,
                                                    targetType: t.id,
                                                    classID: "",
                                                    sectionID: "",
                                                    courseID: "",
                                                    batchID: "",
                                                    subjects: [],
                                                }))
                                            }
                                            className={`py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${form.targetType === t.id
                                                ? "bg-primary-600 text-white shadow-sm"
                                                : "text-slate-600 dark:text-slate-300"
                                                }`}
                                        >
                                            <Icon icon={t.icon} className="w-4 h-4" />
                                            <span>{t.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {form.targetType === "class" ? (
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <Select
                                        label="Academic Year"
                                        icon="ph:calendar-dots-duotone"
                                        isClearable
                                        options={yearOptions}
                                        value={yearOptions.find((o) => o.value === String(form.academicYearID)) || null}
                                        onChange={(opt) =>
                                            setForm((p) => ({ ...p, academicYearID: opt?.value || "" }))
                                        }
                                    />
                                    <Select
                                        label="Class *"
                                        icon="ph:chalkboard-duotone"
                                        options={classOptions}
                                        value={classOptions.find((o) => o.value === String(form.classID)) || null}
                                        onChange={(opt) => handleClassChange(opt?.value || "")}
                                    />
                                    <Select
                                        label="Section *"
                                        icon="ph:grid-four-duotone"
                                        isDisabled={!form.classID}
                                        options={sectionOptions}
                                        value={sectionOptions.find((o) => o.value === String(form.sectionID)) || null}
                                        onChange={(opt) =>
                                            setForm((p) => ({ ...p, sectionID: opt?.value || "" }))
                                        }
                                    />
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Select
                                        label="Course *"
                                        icon="ph:stack-duotone"
                                        options={courseOptions}
                                        value={courseOptions.find((o) => o.value === String(form.courseID)) || null}
                                        onChange={(opt) => handleCourseChange(opt?.value || "")}
                                    />
                                    <Select
                                        label="Batch *"
                                        icon="ph:users-three-duotone"
                                        isDisabled={!form.courseID}
                                        options={batchOptions}
                                        value={batchOptions.find((o) => o.value === String(form.batchID)) || null}
                                        onChange={(opt) =>
                                            setForm((p) => ({ ...p, batchID: opt?.value || "" }))
                                        }
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    {/* Subjects / Exam Components Table */}
                    <div className="space-y-2.5 pt-1">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                {form.targetType === "course"
                                    ? "Exam Subjects / Assessment Columns"
                                    : "Exam Subjects"}
                            </label>
                            <button
                                type="button"
                                onClick={addSubjectRow}
                                className="px-2.5 py-1 rounded-lg bg-primary-500/10 hover:bg-primary-500/20 text-primary-600 dark:text-primary-400 text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                                <Icon icon="ph:plus-bold" className="w-3 h-3" />
                                <span>Add Subject</span>
                            </button>
                        </div>

                        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-0.5 custom-scrollbar">
                            {form.subjects.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-5 text-center text-xs text-slate-400">
                                    Select a {form.targetType === "course" ? "course" : "class"} or click &ldquo;Add Subject&rdquo; to define columns.
                                </div>
                            ) : (
                                form.subjects.map((sub, idx) => (
                                    <div
                                        key={idx}
                                        className="grid grid-cols-12 gap-2 items-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-2"
                                    >
                                        <div className="col-span-12 sm:col-span-6">
                                            <Textinput
                                                label="Subject / Paper"
                                                name={`subjectName-${idx}`}
                                                icon="ph:book-open-text-duotone"
                                                value={sub.subjectName}
                                                onChange={(e) =>
                                                    updateSubjectRow(idx, { subjectName: e.target.value })
                                                }
                                                placeholder="e.g., Mathematics, Practical"
                                            />
                                        </div>
                                        <div className="col-span-5 sm:col-span-2">
                                            <Textinput
                                                type="number"
                                                label="Max Marks *"
                                                name={`maxMarks-${idx}`}
                                                min="1"
                                                step="any"
                                                placeholder="e.g. 50"
                                                value={sub.maxMarks}
                                                onChange={(e) =>
                                                    updateSubjectRow(idx, { maxMarks: e.target.value })
                                                }
                                            />
                                        </div>
                                        <div className="col-span-5 sm:col-span-3">
                                            <Textinput
                                                type="number"
                                                label="Pass Marks *"
                                                name={`passingMarks-${idx}`}
                                                min="0"
                                                step="any"
                                                placeholder="e.g. 20"
                                                value={sub.passingMarks}
                                                onChange={(e) =>
                                                    updateSubjectRow(idx, { passingMarks: e.target.value })
                                                }
                                            />
                                        </div>
                                        <div className="col-span-2 sm:col-span-1 flex justify-end">
                                            <button
                                                type="button"
                                                onClick={() => removeSubjectRow(idx)}
                                                title="Remove Subject"
                                                className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                                            >
                                                <Icon icon="ph:trash-bold" className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            text="Cancel"
                            className="btn-light h-9 pl-4 pr-4 text-xs w-full sm:w-auto justify-center"
                            onClick={() => setModalOpen(false)}
                            disabled={savingExam}
                        />
                        <Button
                            type="submit"
                            text={savingExam ? "Saving..." : editingExam ? "Update Exam" : "Create Exam"}
                            icon="ph:check-circle-bold"
                            className="btn-primary h-9 pl-5 pr-5 text-xs w-full sm:w-auto justify-center"
                            isLoading={savingExam}
                            disabled={savingExam}
                        />
                    </div>
                </form>
            </Modal>

            {/* Quick Print Modal */}
            <MarksheetPrintView
                isOpen={Boolean(quickPrint)}
                onClose={() => setQuickPrint(null)}
                school={quickPrint?.school}
                exam={quickPrint?.exam}
                subjects={quickPrint?.subjects || []}
                rows={quickPrint?.rows || []}
                summary={quickPrint?.summary || null}
                blank={Boolean(quickPrint?.blank)}
            />
        </div>
    );
};

export default Marksheets;
