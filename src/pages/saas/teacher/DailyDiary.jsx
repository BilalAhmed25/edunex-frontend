import React, { useEffect, useMemo, useState } from "react";
import { get, post, put, del } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import SkeletonTable from "@/components/skeleton/Table";
import moment from "moment";
import { toast } from "react-toastify";

const ENTRY_TYPES = [
    { value: "homework", label: "Homework" },
    { value: "notes", label: "Class Notes" },
    { value: "reminder", label: "Reminder" },
];

const LATTICE_BG_STYLE = {
    backgroundImage:
        "repeating-linear-gradient(45deg, rgba(100,116,139,0.22) 0px, rgba(100,116,139,0.22) 1px, transparent 1px, transparent 10px), repeating-linear-gradient(-45deg, rgba(100,116,139,0.22) 0px, rgba(100,116,139,0.22) 1px, transparent 1px, transparent 10px)",
    backgroundColor: "rgba(241, 245, 249, 0.9)",
};

const RULED_PAPER_STYLE = {
    backgroundImage:
        "repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(148,163,184,0.38) 27px, rgba(148,163,184,0.38) 28px)",
    backgroundSize: "100% 28px",
    lineHeight: "28px",
};

const DailyDiary = () => {
    const [contextLoading, setContextLoading] = useState(true);
    const [diaryContext, setDiaryContext] = useState({
        isAdmin: false,
        teacherName: "",
        classes: [],
        courses: [],
    });

    const [targetMode, setTargetMode] = useState("class"); // class | course
    const [selectedDate, setSelectedDate] = useState(moment().format("YYYY-MM-DD"));
    const [selectedClassID, setSelectedClassID] = useState("");
    const [selectedSectionID, setSelectedSectionID] = useState("");
    const [selectedCourseID, setSelectedCourseID] = useState("");
    const [selectedBatchID, setSelectedBatchID] = useState("");
    const [staffList, setStaffList] = useState([]);
    const [selectedTeacherID, setSelectedTeacherID] = useState("");

    const [entriesLoading, setEntriesLoading] = useState(false);
    const [entries, setEntries] = useState([]);

    // Inline row drafts keyed by rowKey (`sub-<id>` or `batch-<id>`)
    // { [rowKey]: { entryId, content, entryType, originalContent, originalType, authorName } }
    const [drafts, setDrafts] = useState({});
    const [savingKey, setSavingKey] = useState(null);
    const [savingAll, setSavingAll] = useState(false);

    // 1. Load teacher/admin scoped diary context (supports optional teacher filter for Master Admin)
    useEffect(() => {
        const loadContext = async () => {
            try {
                setContextLoading(true);
                const url = selectedTeacherID
                    ? `/lms/diary/context?staffID=${encodeURIComponent(selectedTeacherID)}`
                    : "/lms/diary/context";
                const res = await get(url);
                const data = res?.data || { isAdmin: false, teacherName: "", classes: [], courses: [] };
                const classes = Array.isArray(data.classes) ? data.classes : [];
                const courses = Array.isArray(data.courses) ? data.courses : [];
                setDiaryContext({
                    isAdmin: Boolean(data.isAdmin),
                    teacherName: data.teacherName || "",
                    classes,
                    courses,
                });

                if (data.isAdmin && staffList.length === 0) {
                    const sRes = await get("/users/staff").catch(() => ({ data: [] }));
                    setStaffList(Array.isArray(sRes?.data) ? sRes.data : []);
                }

                if (classes.length > 0) {
                    setTargetMode("class");
                    setSelectedClassID(String(classes[0].ID));
                    setSelectedSectionID(classes[0].Sections?.[0] ? String(classes[0].Sections[0].ID) : "");
                    setSelectedCourseID(courses[0] ? String(courses[0].ID) : "");
                    setSelectedBatchID(courses[0]?.Batches?.length === 1 ? String(courses[0].Batches[0].ID) : "");
                } else if (courses.length > 0) {
                    setTargetMode("course");
                    setSelectedClassID("");
                    setSelectedSectionID("");
                    setSelectedCourseID(String(courses[0].ID));
                    setSelectedBatchID(courses[0].Batches?.length === 1 ? String(courses[0].Batches[0].ID) : "");
                } else {
                    setSelectedClassID("");
                    setSelectedSectionID("");
                    setSelectedCourseID("");
                    setSelectedBatchID("");
                }
            } catch {
                toast.error("Failed to load assigned classes & courses");
            } finally {
                setContextLoading(false);
            }
        };
        loadContext();
    }, [selectedTeacherID]);

    const teacherFilterOptions = useMemo(
        () => [
            { value: "", label: "All Teachers" },
            ...staffList.map((s) => ({
                value: String(s.ID),
                label: `${s.FirstName || ""} ${s.LastName || ""}`.trim(),
            })),
        ],
        [staffList]
    );

    const activeClass = useMemo(
        () => diaryContext.classes.find((c) => String(c.ID) === String(selectedClassID)) || null,
        [diaryContext.classes, selectedClassID]
    );

    const activeCourse = useMemo(
        () => diaryContext.courses.find((c) => String(c.ID) === String(selectedCourseID)) || null,
        [diaryContext.courses, selectedCourseID]
    );

    const classOptions = useMemo(
        () => diaryContext.classes.map((c) => ({ value: String(c.ID), label: c.Name })),
        [diaryContext.classes]
    );

    const sectionOptions = useMemo(() => {
        if (!activeClass || !activeClass.Sections?.length) return [];
        return activeClass.Sections.map((s) => ({ value: String(s.ID), label: s.Name }));
    }, [activeClass]);

    const courseOptions = useMemo(
        () => diaryContext.courses.map((c) => ({ value: String(c.ID), label: c.Title })),
        [diaryContext.courses]
    );

    const batchOptions = useMemo(() => {
        if (!activeCourse || !activeCourse.Batches?.length) return [];
        return [
            ...(activeCourse.Batches.length > 1 ? [{ value: "", label: "All Assigned Batches" }] : []),
            ...activeCourse.Batches.map((b) => ({ value: String(b.ID), label: b.BatchName })),
        ];
    }, [activeCourse]);

    // Build the diary rows for the current page
    const diaryRows = useMemo(() => {
        if (targetMode === "class") {
            if (!activeClass) return [];
            return (activeClass.Subjects || []).map((sub) => ({
                rowKey: `sub-${sub.ID}`,
                label: sub.Name,
                subLabel: sub.Code || "",
                subjectID: Number(sub.ID),
                classID: Number(activeClass.ID),
                sectionID: selectedSectionID ? Number(selectedSectionID) : null,
                courseID: null,
                batchID: null,
            }));
        }
        if (!activeCourse) return [];
        const targetBatches = selectedBatchID
            ? (activeCourse.Batches || []).filter((b) => String(b.ID) === String(selectedBatchID))
            : activeCourse.Batches || [];
        return targetBatches.map((b) => ({
            rowKey: `batch-${b.ID}`,
            label: activeCourse.Title,
            subLabel: b.BatchName,
            subjectID: null,
            classID: null,
            sectionID: null,
            courseID: Number(activeCourse.ID),
            batchID: Number(b.ID),
        }));
    }, [targetMode, activeClass, activeCourse, selectedSectionID, selectedBatchID]);

    // 2. Fetch saved diary entries for selected date + class/course
    const fetchEntries = async () => {
        if (targetMode === "class" && !selectedClassID) {
            setEntries([]);
            return;
        }
        if (targetMode === "course" && !selectedCourseID) {
            setEntries([]);
            return;
        }
        try {
            setEntriesLoading(true);
            const params = new URLSearchParams();
            params.append("date", selectedDate);
            params.append("targetType", targetMode);
            if (targetMode === "class") {
                params.append("classID", selectedClassID);
                if (selectedSectionID) params.append("sectionID", selectedSectionID);
            } else {
                params.append("courseID", selectedCourseID);
                if (selectedBatchID) params.append("batchID", selectedBatchID);
            }
            const res = await get(`/lms/diary?${params.toString()}`);
            setEntries(Array.isArray(res?.data) ? res.data : []);
        } catch {
            toast.error("Failed to load diary entries");
        } finally {
            setEntriesLoading(false);
        }
    };

    useEffect(() => {
        if (!contextLoading) {
            fetchEntries();
        }
    }, [contextLoading, selectedDate, targetMode, selectedClassID, selectedSectionID, selectedCourseID, selectedBatchID]);

    // Sync fetched entries into row drafts
    useEffect(() => {
        const nextDrafts = {};
        for (const row of diaryRows) {
            const matching = entries.filter((e) => {
                if (e.EntryType === "graded") return false;
                if (targetMode === "class") {
                    return Number(e.SubjectID) === Number(row.subjectID);
                }
                return Number(e.BatchID) === Number(row.batchID);
            });
            const primary = matching[0] || null;
            nextDrafts[row.rowKey] = {
                entryId: primary ? primary.ID : null,
                content: primary ? primary.Content || "" : "",
                entryType: primary && primary.EntryType !== "graded" ? primary.EntryType : "homework",
                originalContent: primary ? primary.Content || "" : "",
                originalType: primary && primary.EntryType !== "graded" ? primary.EntryType : "homework",
                authorName: primary ? primary.AuthorName || "" : "",
            };
        }
        setDrafts(nextDrafts);
    }, [entries, diaryRows, targetMode]);

    const gradedByRowKey = useMemo(() => {
        const map = {};
        for (const row of diaryRows) {
            map[row.rowKey] = entries.filter((e) => {
                if (e.EntryType !== "graded") return false;
                if (targetMode === "class") return Number(e.SubjectID) === Number(row.subjectID);
                return Number(e.BatchID) === Number(row.batchID);
            });
        }
        return map;
    }, [entries, diaryRows, targetMode]);

    const dirtyRowKeys = useMemo(() => {
        return diaryRows
            .filter((row) => {
                const d = drafts[row.rowKey];
                if (!d) return false;
                const trimmedNew = d.content.trim();
                const trimmedOrig = d.originalContent.trim();
                if (trimmedNew !== trimmedOrig) return true;
                if (trimmedNew && d.entryType !== d.originalType) return true;
                return false;
            })
            .map((r) => r.rowKey);
    }, [diaryRows, drafts]);

    const updateDraft = (rowKey, patch) => {
        setDrafts((prev) => ({
            ...prev,
            [rowKey]: {
                ...(prev[rowKey] || {
                    entryId: null,
                    content: "",
                    entryType: "homework",
                    originalContent: "",
                    originalType: "homework",
                    authorName: "",
                }),
                ...patch,
            },
        }));
    };

    const saveSingleRow = async (row, silent = false) => {
        const d = drafts[row.rowKey];
        if (!d) return false;
        const cleanContent = d.content.trim();

        if (!cleanContent && !d.entryId) return false;

        try {
            if (!silent) setSavingKey(row.rowKey);
            if (!cleanContent && d.entryId) {
                await del(`/lms/diary/${d.entryId}`);
                if (!silent) toast.success(`Cleared ${row.label}`);
                return true;
            }
            const payload = {
                targetType: targetMode,
                classID: row.classID,
                sectionID: row.sectionID,
                subjectID: row.subjectID,
                courseID: row.courseID,
                batchID: row.batchID,
                diaryDate: selectedDate,
                entryType: d.entryType || "homework",
                title: row.subLabel && targetMode === "course" ? `${row.label} (${row.subLabel})` : row.label,
                content: cleanContent,
            };
            if (d.entryId) {
                await put(`/lms/diary/${d.entryId}`, payload);
                if (!silent) toast.success(`Updated ${row.label} diary`);
            } else {
                await post("/lms/diary", payload);
                if (!silent) toast.success(`Saved ${row.label} diary`);
            }
            return true;
        } catch (err) {
            toast.error(err?.response?.data || `Failed to save ${row.label}`);
            return false;
        } finally {
            if (!silent) {
                setSavingKey(null);
                fetchEntries();
            }
        }
    };

    const handleSaveAll = async () => {
        if (dirtyRowKeys.length === 0) return;
        try {
            setSavingAll(true);
            let savedCount = 0;
            for (const row of diaryRows) {
                if (!dirtyRowKeys.includes(row.rowKey)) continue;
                const ok = await saveSingleRow(row, true);
                if (ok) savedCount += 1;
            }
            if (savedCount > 0) {
                toast.success(`Saved ${savedCount} diary ${savedCount === 1 ? "entry" : "entries"}`);
            }
            await fetchEntries();
        } finally {
            setSavingAll(false);
        }
    };

    const handleDeleteRow = async (row) => {
        const d = drafts[row.rowKey];
        if (!d?.entryId) {
            updateDraft(row.rowKey, { content: "" });
            return;
        }
        if (!window.confirm(`Clear diary entry for ${row.label}?`)) return;
        try {
            setSavingKey(row.rowKey);
            await del(`/lms/diary/${d.entryId}`);
            toast.success(`Cleared ${row.label}`);
            await fetchEntries();
        } catch {
            toast.error("Failed to clear diary entry");
        } finally {
            setSavingKey(null);
        }
    };

    const shiftDate = (days) => {
        setSelectedDate((prev) => moment(prev).add(days, "days").format("YYYY-MM-DD"));
    };

    const switchMode = (mode) => {
        setTargetMode(mode);
        if (mode === "class" && !selectedClassID && diaryContext.classes.length > 0) {
            setSelectedClassID(String(diaryContext.classes[0].ID));
            if (diaryContext.classes[0].Sections?.length > 0) {
                setSelectedSectionID(String(diaryContext.classes[0].Sections[0].ID));
            }
        }
        if (mode === "course" && !selectedCourseID && diaryContext.courses.length > 0) {
            setSelectedCourseID(String(diaryContext.courses[0].ID));
            if (diaryContext.courses[0].Batches?.length > 0) {
                setSelectedBatchID(String(diaryContext.courses[0].Batches[0].ID));
            }
        }
    };

    const hasClasses = diaryContext.classes.length > 0;
    const hasCourses = diaryContext.courses.length > 0;
    const activeSectionName =
        activeClass?.Sections?.find((s) => String(s.ID) === String(selectedSectionID))?.Name || "";

    return (
        <div className="space-y-5 pb-8">
            <PageHeader
                icon="ph:notebook-bold"
                title="Daily Diary"
                description={
                    diaryContext.isAdmin
                        ? "Write and manage daily subject & batch diary entries."
                        : "Write daily work for your assigned subjects, classes, and course batches."
                }
            />

            {/* Top Controls Bar */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-3.5">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 flex-1 min-w-0">
                    {/* Master Admin Teacher Filter */}
                    {diaryContext.isAdmin && teacherFilterOptions.length > 1 && (
                        <div className="w-full sm:w-[230px]">
                            <Select
                                label="Teacher"
                                options={teacherFilterOptions}
                                value={teacherFilterOptions.find((o) => o.value === selectedTeacherID) || teacherFilterOptions[0]}
                                onChange={(opt) => setSelectedTeacherID(opt?.value || "")}
                            />
                        </div>
                    )}

                    {/* Mode Switch (only show both tabs when both exist) */}
                    {hasClasses && hasCourses && (
                        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1 shrink-0 w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={() => switchMode("class")}
                                className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                                    targetMode === "class"
                                        ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                                }`}
                            >
                                Regular Class
                            </button>
                            <button
                                type="button"
                                onClick={() => switchMode("course")}
                                className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                                    targetMode === "course"
                                        ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                                }`}
                            >
                                Extra Course
                            </button>
                        </div>
                    )}

                    {/* Class & Section Selectors */}
                    {targetMode === "class" && hasClasses && (
                        <>
                            <div className="w-full sm:w-[260px]">
                                <Select
                                    label="Class"
                                    options={classOptions}
                                    value={classOptions.find((o) => o.value === selectedClassID) || null}
                                    onChange={(opt) => {
                                        const nextCid = opt?.value || "";
                                        setSelectedClassID(nextCid);
                                        const cls = diaryContext.classes.find((c) => String(c.ID) === nextCid);
                                        setSelectedSectionID(cls?.Sections?.[0] ? String(cls.Sections[0].ID) : "");
                                    }}
                                />
                            </div>
                            {sectionOptions.length > 0 && (
                                <div className="w-full sm:w-[210px]">
                                    <Select
                                        label="Section"
                                        options={sectionOptions}
                                        value={sectionOptions.find((o) => o.value === selectedSectionID) || null}
                                        onChange={(opt) => setSelectedSectionID(opt?.value || "")}
                                    />
                                </div>
                            )}
                        </>
                    )}

                    {/* Course & Batch Selectors */}
                    {targetMode === "course" && hasCourses && (
                        <>
                            <div className="w-full sm:w-[280px]">
                                <Select
                                    label="Course"
                                    options={courseOptions}
                                    value={courseOptions.find((o) => o.value === selectedCourseID) || null}
                                    onChange={(opt) => {
                                        const nextCid = opt?.value || "";
                                        setSelectedCourseID(nextCid);
                                        const co = diaryContext.courses.find((c) => String(c.ID) === nextCid);
                                        setSelectedBatchID(
                                            co?.Batches?.length === 1 ? String(co.Batches[0].ID) : ""
                                        );
                                    }}
                                />
                            </div>
                            {batchOptions.length > 0 && (
                                <div className="w-full sm:w-[250px]">
                                    <Select
                                        label="Batch"
                                        options={batchOptions}
                                        value={batchOptions.find((o) => o.value === selectedBatchID) || batchOptions[0]}
                                        onChange={(opt) => setSelectedBatchID(opt?.value || "")}
                                    />
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Date Navigation + Save All */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-2 w-full xl:w-auto shrink-0">
                    <div className="flex items-center gap-1.5 w-full sm:w-auto">
                        <button
                            type="button"
                            onClick={() => shiftDate(-1)}
                            className="h-[48px] w-10 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-primary-600 hover:border-primary-300 transition-colors"
                            title="Previous Day"
                        >
                            <Icon icon="ph:caret-left-bold" className="w-4 h-4" />
                        </button>
                        <div className="flex-1 sm:flex-none sm:w-[170px] min-w-0">
                            <Textinput
                                type="date"
                                label="Diary Date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => shiftDate(1)}
                            className="h-[48px] w-10 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-primary-600 hover:border-primary-300 transition-colors"
                            title="Next Day"
                        >
                            <Icon icon="ph:caret-right-bold" className="w-4 h-4" />
                        </button>
                    </div>

                    <Button
                        text={
                            savingAll
                                ? "Saving..."
                                : dirtyRowKeys.length > 0
                                    ? `Save Diary (${dirtyRowKeys.length})`
                                    : "Saved"
                        }
                        icon="ph:floppy-disk-bold"
                        className="btn-primary h-[48px] pl-5 pr-5 w-full sm:w-auto justify-center whitespace-nowrap"
                        isLoading={savingAll}
                        disabled={savingAll || dirtyRowKeys.length === 0}
                        onClick={handleSaveAll}
                    />
                </div>
            </div>

            {/* Diary Page Area */}
            {contextLoading ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200 dark:border-[#2f3336] rounded-2xl p-6">
                    <SkeletonTable count={6} />
                </div>
            ) : !hasClasses && !hasCourses ? (
                <div className="bg-white dark:bg-[#111111] border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-14 text-center">
                    <Icon icon="ph:notebook-duotone" className="w-16 h-16 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        No Assigned Subjects or Course Batches
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-0">
                        Only subjects, classes, and batches assigned to your profile appear here. Ask your school admin to map your subjects/courses in Staff Management or Timetable.
                    </p>
                </div>
            ) : (
                /* Authentic School Diary Frame with Lattice Border */
                <div
                    className="rounded-2xl p-3 sm:p-4 border border-slate-300/90 dark:border-slate-700 shadow-md dark:bg-slate-900"
                    style={LATTICE_BG_STYLE}
                >
                    <div className="rounded-xl bg-[#fdfcf8] dark:bg-[#12141c] border-2 border-slate-400/70 dark:border-slate-600 p-3 sm:p-5 space-y-2.5 shadow-inner">
                        {/* Diary Meta Sub-heading (Class/Section or Course) */}
                        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1 border-b border-dashed border-slate-300 dark:border-slate-700">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                                <Icon icon="ph:book-open-text-duotone" className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                <span>
                                    {targetMode === "class"
                                        ? `${activeClass?.Name || "Class"}${activeSectionName ? ` — Section ${activeSectionName}` : ""}`
                                        : `${activeCourse?.Title || "Course"}${
                                              selectedBatchID
                                                  ? ` — ${activeCourse?.Batches?.find((b) => String(b.ID) === selectedBatchID)?.BatchName || ""}`
                                                  : ""
                                          }`}
                                </span>
                            </div>
                            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                {moment(selectedDate).format("dddd, DD MMMM YYYY")}
                            </div>
                        </div>

                        {/* Diary Page Column Headers (matching the physical diary layout on sm+) */}
                        <div className="hidden sm:grid grid-cols-12 gap-2">
                            <div className="col-span-4 sm:col-span-3 rounded-xl border-2 border-slate-400/70 dark:border-slate-600 bg-slate-200/70 dark:bg-slate-800/90 px-3 py-2.5 text-center">
                                <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                                    {targetMode === "class" ? "Subject" : "Course / Batch"}
                                </span>
                            </div>
                            <div className="col-span-5 sm:col-span-6 rounded-xl border-2 border-slate-400/70 dark:border-slate-600 bg-slate-200/70 dark:bg-slate-800/90 px-3 py-2.5 text-center">
                                <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                                    Daily Work / Homework
                                </span>
                            </div>
                            <div className="col-span-3 sm:col-span-3 rounded-xl border-2 border-slate-400/70 dark:border-slate-600 bg-slate-200/70 dark:bg-slate-800/90 px-3 py-2.5 text-center">
                                <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                                    Date: {moment(selectedDate).format("DD/MM/YY")}
                                </span>
                            </div>
                        </div>

                        {/* Lined Subject / Batch Rows */}
                        {entriesLoading ? (
                            <div className="py-6">
                                <SkeletonTable count={4} />
                            </div>
                        ) : diaryRows.length === 0 ? (
                            <div className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500">
                                No subjects or batches assigned for this selection.
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {diaryRows.map((row) => {
                                    const d = drafts[row.rowKey] || {
                                        entryId: null,
                                        content: "",
                                        entryType: "homework",
                                        originalContent: "",
                                        originalType: "homework",
                                    };
                                    const isDirty = dirtyRowKeys.includes(row.rowKey);
                                    const isSaved = Boolean(d.entryId) && !isDirty;
                                    const isRowSaving = savingKey === row.rowKey;
                                    const gradedList = gradedByRowKey[row.rowKey] || [];

                                    return (
                                        <div key={row.rowKey} className="grid grid-cols-12 gap-2 items-stretch">
                                            {/* Left Subject / Batch Cell */}
                                            <div className="col-span-12 sm:col-span-3 rounded-xl border-2 border-slate-400/60 dark:border-slate-600 bg-slate-100/75 dark:bg-slate-800/60 px-3.5 py-3 flex flex-col justify-between gap-2">
                                                <div>
                                                    <div className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                                                        {row.label}
                                                    </div>
                                                    {row.subLabel && (
                                                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {row.subLabel}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="flex items-center justify-between gap-2 pt-1">
                                                    <select
                                                        value={d.entryType}
                                                        onChange={(e) =>
                                                            updateDraft(row.rowKey, { entryType: e.target.value })
                                                        }
                                                        className="text-xs font-semibold bg-white/90 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary-500 min-w-[115px]"
                                                    >
                                                        {ENTRY_TYPES.map((t) => (
                                                            <option key={t.value} value={t.value}>
                                                                {t.label}
                                                            </option>
                                                        ))}
                                                    </select>

                                                    {isDirty ? (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                                            Unsaved
                                                        </span>
                                                    ) : isSaved ? (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                            Saved
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>

                                            {/* Right Ruled Notebook Writing Box */}
                                            <div className="col-span-12 sm:col-span-9 rounded-xl border-2 border-slate-400/60 dark:border-slate-600 bg-[#fffef9] dark:bg-[#161923] px-3.5 pt-2 pb-2.5 flex flex-col justify-between relative">
                                                <textarea
                                                    rows={3}
                                                    value={d.content}
                                                    onChange={(e) =>
                                                        updateDraft(row.rowKey, { content: e.target.value })
                                                    }
                                                    placeholder={`Write today's ${row.label} daily work / homework...`}
                                                    style={RULED_PAPER_STYLE}
                                                    className="w-full bg-transparent resize-y min-h-[84px] text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400/80 focus:outline-none pr-16"
                                                />

                                                {/* Inline Row Save / Clear Controls */}
                                                <div className="absolute top-2 right-2 flex items-center gap-1">
                                                    {isDirty && (
                                                        <button
                                                            type="button"
                                                            disabled={isRowSaving}
                                                            onClick={() => saveSingleRow(row)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-[11px] font-semibold shadow-sm transition-colors disabled:opacity-50"
                                                            title={`Save ${row.label}`}
                                                        >
                                                            <Icon
                                                                icon={isRowSaving ? "ph:spinner-gap-bold" : "ph:check-bold"}
                                                                className={`w-3.5 h-3.5 ${isRowSaving ? "animate-spin" : ""}`}
                                                            />
                                                            Save
                                                        </button>
                                                    )}
                                                    {(d.entryId || d.content.trim()) && (
                                                        <button
                                                            type="button"
                                                            disabled={isRowSaving}
                                                            onClick={() => handleDeleteRow(row)}
                                                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100/90 dark:bg-slate-800 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
                                                            title={`Clear ${row.label}`}
                                                        >
                                                            <Icon icon="ph:eraser-bold" className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                </div>

                                                {/* Auto-Graded Updates if any */}
                                                {gradedList.length > 0 && (
                                                    <div className="mt-1.5 pt-1.5 border-t border-dashed border-emerald-300/70 dark:border-emerald-700/50 space-y-1">
                                                        {gradedList.map((g) => (
                                                            <div
                                                                key={g.ID}
                                                                className="flex items-start gap-1.5 text-xs text-emerald-700 dark:text-emerald-300"
                                                            >
                                                                <Icon icon="ph:check-circle-bold" className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                                                <span>
                                                                    <strong>{g.Title}:</strong> {g.Content}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Classic Diary Signature Footer (Teacher's Signature & Parent's Signature) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                            <div className="rounded-xl border-2 border-slate-400/70 dark:border-slate-600 bg-slate-100/70 dark:bg-slate-800/70 px-4 py-3 flex items-end justify-between gap-4 min-h-[64px]">
                                <span className="text-xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                    Teacher&apos;s Signature
                                </span>
                                <div className="flex-1 border-b border-slate-400 dark:border-slate-500 text-right pb-0.5">
                                    <span className="text-sm italic font-medium text-slate-700 dark:text-slate-200">
                                        {diaryContext.teacherName || ""}
                                    </span>
                                </div>
                            </div>
                            <div className="rounded-xl border-2 border-slate-400/70 dark:border-slate-600 bg-slate-100/70 dark:bg-slate-800/70 px-4 py-3 flex items-end justify-between gap-4 min-h-[64px]">
                                <span className="text-xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                    Parent&apos;s Signature
                                </span>
                                <div className="flex-1 border-b border-slate-400 dark:border-slate-500 pb-0.5" />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DailyDiary;
