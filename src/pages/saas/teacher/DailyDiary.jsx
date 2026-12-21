import React, { useEffect, useMemo, useState } from "react";
import { get, post, put, del } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Modal from "@/components/ui/Modal";
import SkeletonTable from "@/components/skeleton/Table";
import moment from "moment";
import { toast } from "react-toastify";

const ENTRY_TYPE_META = {
    homework: {
        label: "Homework",
        icon: "ph:book-open-text-bold",
        badge: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-300/60 dark:border-violet-500/30",
        dot: "bg-violet-500",
    },
    notes: {
        label: "Class Notes",
        icon: "ph:note-pencil-bold",
        badge: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-300/60 dark:border-sky-500/30",
        dot: "bg-sky-500",
    },
    reminder: {
        label: "Reminder",
        icon: "ph:bell-ringing-bold",
        badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-300/60 dark:border-amber-500/30",
        dot: "bg-amber-500",
    },
    graded: {
        label: "Graded Update",
        icon: "ph:check-circle-bold",
        badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-500/30",
        dot: "bg-emerald-500",
    },
};

const emptyForm = (date, targetType = "class") => ({
    targetType,
    classID: "",
    sectionID: "",
    subjectID: "",
    courseID: "",
    batchID: "",
    diaryDate: date,
    entryType: "homework",
    title: "",
    content: "",
});

const DailyDiary = () => {
    const [loading, setLoading] = useState(true);
    const [entries, setEntries] = useState([]);
    const [selectedDate, setSelectedDate] = useState(moment().format("YYYY-MM-DD"));
    const [targetMode, setTargetMode] = useState("all"); // all | class | course
    const [typeFilter, setTypeFilter] = useState("");
    const [filterClassID, setFilterClassID] = useState("");
    const [filterSectionID, setFilterSectionID] = useState("");
    const [filterCourseID, setFilterCourseID] = useState("");
    const [filterBatchID, setFilterBatchID] = useState("");

    // Metadata
    const [classes, setClasses] = useState([]);
    const [sections, setSections] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [courses, setCourses] = useState([]);

    // Modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm(moment().format("YYYY-MM-DD")));
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const loadMeta = async () => {
            try {
                const [cRes, secRes, subRes, coRes] = await Promise.all([
                    get("/academic/classes").catch(() => ({ data: [] })),
                    get("/academic/sections").catch(() => ({ data: [] })),
                    get("/academic/subjects").catch(() => ({ data: [] })),
                    get("/courses").catch(() => ({ data: [] })),
                ]);
                setClasses(Array.isArray(cRes?.data) ? cRes.data : []);
                setSections(Array.isArray(secRes?.data) ? secRes.data : []);
                setSubjects(Array.isArray(subRes?.data) ? subRes.data : []);
                setCourses(Array.isArray(coRes?.data) ? coRes.data : []);
            } catch (err) {
                console.error("Failed to load diary metadata", err);
            }
        };
        loadMeta();
    }, []);

    const fetchEntries = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (selectedDate) params.append("date", selectedDate);
            if (targetMode !== "all") params.append("targetType", targetMode);
            if (typeFilter) params.append("entryType", typeFilter);
            if (targetMode === "class" && filterClassID) params.append("classID", filterClassID);
            if (targetMode === "class" && filterSectionID) params.append("sectionID", filterSectionID);
            if (targetMode === "course" && filterCourseID) params.append("courseID", filterCourseID);
            if (targetMode === "course" && filterBatchID) params.append("batchID", filterBatchID);
            const res = await get(`/lms/diary?${params.toString()}`);
            setEntries(Array.isArray(res?.data) ? res.data : []);
        } catch (err) {
            toast.error("Failed to load daily diary");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEntries();
    }, [selectedDate, targetMode, typeFilter, filterClassID, filterSectionID, filterCourseID, filterBatchID]);

    const stats = useMemo(() => {
        return {
            total: entries.length,
            homeworkNotes: entries.filter((e) => e.EntryType === "homework" || e.EntryType === "notes").length,
            graded: entries.filter((e) => e.EntryType === "graded").length,
        };
    }, [entries]);

    const classOptions = classes.map((c) => ({ value: String(c.ID), label: c.Name }));
    const courseOptions = courses.map((c) => ({ value: String(c.ID), label: c.Title }));
    const subjectOptions = [
        { value: "", label: "All / General" },
        ...subjects.map((s) => ({ value: String(s.ID), label: s.Name })),
    ];

    const filterSectionOptions = useMemo(() => {
        if (!filterClassID) return [{ value: "", label: "All Sections" }];
        return [
            { value: "", label: "All Sections" },
            ...sections
                .filter((s) => String(s.ClassID) === String(filterClassID))
                .map((s) => ({ value: String(s.ID), label: s.Name })),
        ];
    }, [sections, filterClassID]);

    const filterBatchOptions = useMemo(() => {
        const selectedCourse = courses.find((c) => String(c.ID) === String(filterCourseID));
        const batches = selectedCourse?.Batches || selectedCourse?.batches || [];
        return [
            { value: "", label: "All Batches" },
            ...batches.map((b) => ({ value: String(b.ID), label: b.BatchName })),
        ];
    }, [courses, filterCourseID]);

    const formSectionOptions = useMemo(() => {
        if (!form.classID) return [{ value: "", label: "All Sections" }];
        return [
            { value: "", label: "All Sections" },
            ...sections
                .filter((s) => String(s.ClassID) === String(form.classID))
                .map((s) => ({ value: String(s.ID), label: s.Name })),
        ];
    }, [sections, form.classID]);

    const formBatchOptions = useMemo(() => {
        const selectedCourse = courses.find((c) => String(c.ID) === String(form.courseID));
        const batches = selectedCourse?.Batches || selectedCourse?.batches || [];
        return [
            { value: "", label: "All Batches" },
            ...batches.map((b) => ({ value: String(b.ID), label: b.BatchName })),
        ];
    }, [courses, form.courseID]);

    const typeFilterOptions = [
        { value: "", label: "All Types" },
        { value: "homework", label: "Homework" },
        { value: "notes", label: "Class Notes" },
        { value: "reminder", label: "Reminder" },
        { value: "graded", label: "Graded Updates" },
    ];

    const formEntryTypeOptions = [
        { value: "homework", label: "Homework" },
        { value: "notes", label: "Class Notes" },
        { value: "reminder", label: "Reminder" },
    ];

    const openCreate = () => {
        const defaultTarget =
            targetMode === "course"
                ? "course"
                : targetMode === "class"
                    ? "class"
                    : classes.length > 0
                        ? "class"
                        : "course";
        setEditingId(null);
        setForm({
            ...emptyForm(selectedDate, defaultTarget),
            classID: targetMode === "class" ? filterClassID : "",
            sectionID: targetMode === "class" ? filterSectionID : "",
            courseID: targetMode === "course" ? filterCourseID : "",
            batchID: targetMode === "course" ? filterBatchID : "",
        });
        setModalOpen(true);
    };

    const openEdit = (entry) => {
        setEditingId(entry.ID);
        setForm({
            targetType: entry.TargetType || "class",
            classID: entry.ClassID ? String(entry.ClassID) : "",
            sectionID: entry.SectionID ? String(entry.SectionID) : "",
            subjectID: entry.SubjectID ? String(entry.SubjectID) : "",
            courseID: entry.CourseID ? String(entry.CourseID) : "",
            batchID: entry.BatchID ? String(entry.BatchID) : "",
            diaryDate: moment(entry.DiaryDate).format("YYYY-MM-DD"),
            entryType: entry.EntryType === "graded" ? "notes" : entry.EntryType,
            title: entry.Title || "",
            content: entry.Content || "",
        });
        setModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!form.title.trim() || !form.content.trim()) {
            return toast.error("Title and details are required");
        }
        if (form.targetType === "class" && !form.classID) {
            return toast.error("Please select a class");
        }
        if (form.targetType === "course" && !form.courseID) {
            return toast.error("Please select a course");
        }

        try {
            setSaving(true);
            if (editingId) {
                await put(`/lms/diary/${editingId}`, form);
                toast.success("Diary entry updated");
            } else {
                await post("/lms/diary", form);
                toast.success("Diary entry published");
            }
            setModalOpen(false);
            fetchEntries();
        } catch (err) {
            toast.error(err.response?.data || "Failed to save diary entry");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this diary entry?")) return;
        try {
            await del(`/lms/diary/${id}`);
            toast.success("Diary entry deleted");
            fetchEntries();
        } catch (err) {
            toast.error("Failed to delete entry");
        }
    };

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:notebook-bold"
                title="Daily Diary"
                description="Share daily homework, class notes, reminders, and automatic updates when assignments or assessments are graded."
            />

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-violet-300/70 dark:border-primary-500/35 bg-gradient-to-br from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Entries on {moment(selectedDate).format("DD MMM")}
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : stats.total}
                        </h3>
                    </div>
                    <Icon icon="ph:notebook-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-sky-300/70 dark:border-sky-500/35 bg-gradient-to-br from-sky-200/80 via-sky-100/55 to-sky-50/40 dark:from-sky-500/30 dark:via-sky-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Homework & Notes
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : stats.homeworkNotes}
                        </h3>
                    </div>
                    <Icon icon="ph:book-open-text-duotone" className="w-14 h-14 text-sky-600/80 dark:text-sky-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Auto-Graded Updates
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : stats.graded}
                        </h3>
                    </div>
                    <Icon icon="ph:check-circle-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                </div>
            </div>

            {/* Filter & Action Bar */}
            <div className="flex flex-col xl:flex-row xl:items-center gap-3">
                <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1 shrink-0 w-fit">
                    {[
                        { key: "all", label: "All" },
                        { key: "class", label: "Regular Class" },
                        { key: "course", label: "Extra Course" },
                    ].map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => {
                                setTargetMode(t.key);
                                setFilterClassID("");
                                setFilterSectionID("");
                                setFilterCourseID("");
                                setFilterBatchID("");
                            }}
                            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                                targetMode === t.key
                                    ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                    : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="w-full sm:w-[175px] shrink-0">
                    <Textinput
                        type="date"
                        label="Diary Date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        icon="ph:calendar-blank-bold"
                    />
                </div>

                <div className="w-full sm:w-[180px] shrink-0">
                    <Select
                        label="Entry Type"
                        options={typeFilterOptions}
                        value={typeFilterOptions.find((o) => o.value === typeFilter) || typeFilterOptions[0]}
                        onChange={(opt) => setTypeFilter(opt?.value || "")}
                    />
                </div>

                {targetMode === "class" && (
                    <>
                        <div className="w-full sm:w-[175px] shrink-0">
                            <Select
                                label="Class"
                                options={[{ value: "", label: "All Classes" }, ...classOptions]}
                                value={
                                    filterClassID
                                        ? classOptions.find((o) => o.value === filterClassID)
                                        : { value: "", label: "All Classes" }
                                }
                                onChange={(opt) => {
                                    setFilterClassID(opt?.value || "");
                                    setFilterSectionID("");
                                }}
                            />
                        </div>
                        {filterClassID && (
                            <div className="w-full sm:w-[165px] shrink-0">
                                <Select
                                    label="Section"
                                    options={filterSectionOptions}
                                    value={
                                        filterSectionOptions.find((o) => o.value === filterSectionID) ||
                                        filterSectionOptions[0]
                                    }
                                    onChange={(opt) => setFilterSectionID(opt?.value || "")}
                                />
                            </div>
                        )}
                    </>
                )}

                {targetMode === "course" && (
                    <>
                        <div className="w-full sm:w-[195px] shrink-0">
                            <Select
                                label="Course"
                                options={[{ value: "", label: "All Courses" }, ...courseOptions]}
                                value={
                                    filterCourseID
                                        ? courseOptions.find((o) => o.value === filterCourseID)
                                        : { value: "", label: "All Courses" }
                                }
                                onChange={(opt) => {
                                    setFilterCourseID(opt?.value || "");
                                    setFilterBatchID("");
                                }}
                            />
                        </div>
                        {filterCourseID && (
                            <div className="w-full sm:w-[180px] shrink-0">
                                <Select
                                    label="Batch"
                                    options={filterBatchOptions}
                                    value={
                                        filterBatchOptions.find((o) => o.value === filterBatchID) ||
                                        filterBatchOptions[0]
                                    }
                                    onChange={(opt) => setFilterBatchID(opt?.value || "")}
                                />
                            </div>
                        )}
                    </>
                )}

                <div className="xl:ml-auto shrink-0">
                    <Button
                        text="Add Diary Entry"
                        icon="ph:plus-bold"
                        className="btn-primary h-[48px] px-5 whitespace-nowrap"
                        onClick={openCreate}
                    />
                </div>
            </div>

            {/* Diary Entries List */}
            {loading ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4">
                    <SkeletonTable count={5} />
                </div>
            ) : entries.length === 0 ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-12 text-center">
                    <Icon icon="ph:notebook-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        No Diary Entries for {moment(selectedDate).format("DD MMM YYYY")}
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                        Add homework, class notes, or reminders. Graded assignments & assessments also appear here automatically.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {entries.map((entry) => {
                        const meta = ENTRY_TYPE_META[entry.EntryType] || ENTRY_TYPE_META.notes;
                        const isAuto = Boolean(entry.SourceType);
                        const targetLabel =
                            entry.TargetType === "course"
                                ? `${entry.CourseTitle || "Course"}${entry.BatchName ? ` • ${entry.BatchName}` : " • All Batches"}`
                                : `${entry.ClassName || "Class"}${entry.SectionName ? ` — ${entry.SectionName}` : ""}${entry.SubjectName ? ` • ${entry.SubjectName}` : ""}`;

                        return (
                            <div
                                key={entry.ID}
                                className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 transition-colors hover:border-slate-300 dark:hover:border-slate-600"
                            >
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badge}`}
                                            >
                                                <Icon icon={meta.icon} className="w-3.5 h-3.5" />
                                                {meta.label}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                                <Icon
                                                    icon={entry.TargetType === "course" ? "ph:certificate-bold" : "ph:chalkboard-bold"}
                                                    className="w-3.5 h-3.5"
                                                />
                                                {targetLabel}
                                            </span>
                                            {isAuto && (
                                                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                                    • Auto-added from grading
                                                </span>
                                            )}
                                        </div>

                                        <h5 className="text-base font-semibold text-slate-900 dark:text-white leading-snug mb-0">
                                            {entry.Title}
                                        </h5>
                                        <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line mb-0 leading-relaxed">
                                            {entry.Content}
                                        </p>

                                        <div className="flex items-center gap-2.5 pt-1 text-xs text-slate-400">
                                            <div className="h-6 w-6 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                                                {entry.AuthorPhoto ? (
                                                    <img src={entry.AuthorPhoto} alt="" className="h-full w-full object-cover" />
                                                ) : (
                                                    <Icon icon="ph:user-bold" className="w-3.5 h-3.5" />
                                                )}
                                            </div>
                                            <span className="font-medium text-slate-500 dark:text-slate-400">
                                                {entry.AuthorName || "Staff"}
                                            </span>
                                            <span>•</span>
                                            <span>{moment(entry.UpdatedAt || entry.CreatedAt).format("hh:mm A")}</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        {!isAuto && (
                                            <button
                                                type="button"
                                                onClick={() => openEdit(entry)}
                                                className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-primary-500 hover:text-white transition-all flex items-center justify-center"
                                                title="Edit Entry"
                                            >
                                                <Icon icon="ph:pencil-simple-bold" className="w-4 h-4" />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(entry.ID)}
                                            className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center"
                                            title="Delete Entry"
                                        >
                                            <Icon icon="ph:trash-bold" className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add / Edit Modal */}
            <Modal
                title={editingId ? "Edit Diary Entry" : "Add Diary Entry"}
                activeModal={modalOpen}
                onClose={() => !saving && setModalOpen(false)}
                className="max-w-xl"
            >
                <form onSubmit={handleSave} className="space-y-4">
                    <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 w-full">
                        {[
                            { key: "class", label: "Regular Class" },
                            { key: "course", label: "Extra Course" },
                        ].map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => setForm((p) => ({ ...p, targetType: t.key }))}
                                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                                    form.targetType === t.key
                                        ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                        : "text-slate-500"
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Textinput
                            type="date"
                            label="Diary Date *"
                            value={form.diaryDate}
                            onChange={(e) => setForm((p) => ({ ...p, diaryDate: e.target.value }))}
                            icon="ph:calendar-blank-bold"
                        />
                        <Select
                            label="Entry Type *"
                            options={formEntryTypeOptions}
                            value={formEntryTypeOptions.find((o) => o.value === form.entryType) || formEntryTypeOptions[0]}
                            onChange={(opt) => setForm((p) => ({ ...p, entryType: opt?.value || "homework" }))}
                        />
                    </div>

                    {form.targetType === "class" ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Select
                                label="Class *"
                                options={classOptions}
                                value={classOptions.find((o) => o.value === form.classID) || null}
                                onChange={(opt) =>
                                    setForm((p) => ({ ...p, classID: opt?.value || "", sectionID: "" }))
                                }
                            />
                            <Select
                                label="Section"
                                options={formSectionOptions}
                                value={formSectionOptions.find((o) => o.value === form.sectionID) || formSectionOptions[0]}
                                onChange={(opt) => setForm((p) => ({ ...p, sectionID: opt?.value || "" }))}
                            />
                            <Select
                                label="Subject"
                                options={subjectOptions}
                                value={subjectOptions.find((o) => o.value === form.subjectID) || subjectOptions[0]}
                                onChange={(opt) => setForm((p) => ({ ...p, subjectID: opt?.value || "" }))}
                            />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Select
                                label="Course *"
                                options={courseOptions}
                                value={courseOptions.find((o) => o.value === form.courseID) || null}
                                onChange={(opt) =>
                                    setForm((p) => ({ ...p, courseID: opt?.value || "", batchID: "" }))
                                }
                            />
                            <Select
                                label="Batch"
                                options={formBatchOptions}
                                value={formBatchOptions.find((o) => o.value === form.batchID) || formBatchOptions[0]}
                                onChange={(opt) => setForm((p) => ({ ...p, batchID: opt?.value || "" }))}
                            />
                        </div>
                    )}

                    <Textinput
                        label="Title *"
                        placeholder="e.g. Chapter 4 Exercises / Today's Class Summary"
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    />

                    <Textarea
                        label="Homework / Notes *"
                        placeholder="Write clear instructions, page numbers, notes, or reminders..."
                        row={4}
                        value={form.content}
                        onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                    />

                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            type="button"
                            text="Cancel"
                            className="btn-light px-6 text-xs"
                            onClick={() => setModalOpen(false)}
                            disabled={saving}
                        />
                        <Button
                            type="submit"
                            text={saving ? "Saving..." : editingId ? "Update Entry" : "Publish Entry"}
                            icon="ph:paper-plane-tilt-bold"
                            className="btn-primary px-6 text-xs"
                            disabled={saving}
                        />
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default DailyDiary;
