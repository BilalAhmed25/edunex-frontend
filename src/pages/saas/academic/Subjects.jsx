import React, { useState, useEffect, useMemo } from "react";
import { get, post, put, del } from "@/lib/apiClient";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Icon from "@/components/ui/Icon";
import { toast } from "react-toastify";
import MultiSelect from "@/components/ui/MultiSelect";
import PageHeader from "@/components/ui/PageHeader";

const SUBJECT_THEMES = [
    {
        banner: "from-violet-100 via-indigo-100 to-purple-200 dark:from-violet-950/70 dark:via-indigo-950/60 dark:to-purple-900/50",
        pill: "bg-violet-600/15 text-violet-700 dark:bg-violet-500/25 dark:text-violet-300",
        icon: "ph:book-open-text-duotone",
        iconColor: "text-violet-500/35",
    },
    {
        banner: "from-emerald-100 via-teal-100 to-cyan-200 dark:from-emerald-950/70 dark:via-teal-950/60 dark:to-cyan-900/50",
        pill: "bg-emerald-600/15 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300",
        icon: "ph:atom-duotone",
        iconColor: "text-emerald-500/35",
    },
    {
        banner: "from-sky-100 via-blue-100 to-indigo-200 dark:from-sky-950/70 dark:via-blue-950/60 dark:to-indigo-900/50",
        pill: "bg-sky-600/15 text-sky-700 dark:bg-sky-500/25 dark:text-sky-300",
        icon: "ph:calculator-duotone",
        iconColor: "text-sky-500/35",
    },
    {
        banner: "from-rose-100 via-pink-100 to-fuchsia-200 dark:from-rose-950/70 dark:via-pink-950/60 dark:to-fuchsia-900/50",
        pill: "bg-rose-600/15 text-rose-700 dark:bg-rose-500/25 dark:text-rose-300",
        icon: "ph:globe-hemisphere-west-duotone",
        iconColor: "text-rose-500/35",
    },
    {
        banner: "from-amber-100 via-orange-100 to-yellow-200 dark:from-amber-950/70 dark:via-orange-950/60 dark:to-yellow-900/50",
        pill: "bg-amber-600/15 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300",
        icon: "ph:flask-duotone",
        iconColor: "text-amber-500/35",
    },
];

const Subjects = () => {
    const [data, setData] = useState([]);
    const [classes, setClasses] = useState([]);
    const [classSubjects, setClassSubjects] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [openMenuId, setOpenMenuId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editId, setEditId] = useState(null);

    const [isAssignOpen, setIsAssignOpen] = useState(false);
    const [savingAssignments, setSavingAssignments] = useState(false);
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [assignClasses, setAssignClasses] = useState([]);

    const [formData, setFormData] = useState({
        name: "",
        code: "",
        isActive: true
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const fetchSubjects = async () => {
        try {
            setLoading(true);
            const [subRes, csRes] = await Promise.all([
                get("/academic/subjects"),
                get("/academic/class-subjects"),
            ]);
            if (subRes?.data) setData(subRes.data);
            if (csRes?.data) setClassSubjects(csRes.data);
        } catch (err) {
            toast.error("Failed to load subjects");
        } finally {
            setLoading(false);
        }
    };

    const fetchClasses = async () => {
        try {
            const res = await get("/academic/classes");
            if (res?.data) {
                setClasses(res.data.map(c => ({ value: c.ID, label: c.Name })));
            }
        } catch (err) {
            console.error("Failed to load classes");
        }
    };

    useEffect(() => {
        fetchSubjects();
        fetchClasses();
    }, []);

    useEffect(() => {
        const close = () => setOpenMenuId(null);
        window.addEventListener("click", close);
        return () => window.removeEventListener("click", close);
    }, []);

    const classMap = useMemo(() => {
        const map = {};
        classes.forEach((c) => {
            map[c.value] = c.label;
        });
        return map;
    }, [classes]);

    const filteredSubjects = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return data;
        return data.filter(
            (s) =>
                String(s.Name || "").toLowerCase().includes(q) ||
                String(s.Code || "").toLowerCase().includes(q)
        );
    }, [data, searchQuery]);

    const handleEdit = (subject) => {
        setEditId(subject.ID);
        setFormData({
            name: subject.Name,
            code: subject.Code || "",
            isActive: !!subject.IsActive
        });
        setIsEditMode(true);
        setIsOpen(true);
    };

    const handleToggleStatus = async (subject) => {
        try {
            await put(`/academic/subjects/${subject.ID}`, {
                name: subject.Name,
                code: subject.Code,
                isActive: !subject.IsActive
            });
            toast.success("Status updated");
            fetchSubjects();
        } catch (err) {
            toast.error("Failed to update status");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this subject?")) return;
        try {
            await del(`/academic/subjects/${id}`);
            toast.success("Subject deleted");
            fetchSubjects();
        } catch (err) {
            toast.error("Failed to delete subject");
        }
    };

    const handleAssignClick = async (subject) => {
        setSelectedSubject(subject);
        setAssignClasses([]); // Clear existing first
        setIsAssignOpen(true);
        try {
            const res = await get(`/academic/class-subjects?subjectID=${subject.ID}`);
            if (res?.data) {
                const assignedIds = res.data.map(a => a.ClassID);
                // Ensure we match specifically against class values
                setAssignClasses(classes.filter(c => assignedIds.includes(c.value)));
            }
        } catch (err) {
            toast.error("Failed to load assignments");
        }
    };

    const handleSaveAssignments = async () => {
        if (savingAssignments) return;
        setSavingAssignments(true);
        try {
            await post('/academic/subject-classes', {
                subjectID: selectedSubject.ID,
                classIDs: assignClasses.map(c => c.value)
            });
            toast.success("Assignments updated successfully");
            setIsAssignOpen(false);
            fetchSubjects();
        } catch (err) {
            toast.error("Failed to update assignments");
        } finally {
            setSavingAssignments(false);
        }
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setSubmitting(true);
        try {
            if (isEditMode) {
                await put(`/academic/subjects/${editId}`, formData);
                toast.success("Subject updated");
            } else {
                await post("/academic/subjects", formData);
                toast.success("Subject created");
            }
            setIsOpen(false);
            resetForm();
            fetchSubjects();
        } catch (err) {
            toast.error(err.message || "Operation failed");
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setFormData({ name: "", code: "", isActive: true });
        setIsEditMode(false);
        setEditId(null);
    };

    return (
        <div className="space-y-4">
            <PageHeader
                icon="ph:books"
                title="Academic Subjects"
                description="Manage global subject registry and their class assignments."
            />

            {/* Cardless Search & Action Row */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                    <Textinput
                        name="searchSubjects"
                        label="Search subjects"
                        placeholder="Search by subject name or code..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        icon="ph:magnifying-glass-bold"
                    />
                </div>
                <Button
                    text="Add New Subject"
                    icon="ph:plus-bold"
                    className="btn-primary h-[48px] px-5 whitespace-nowrap shrink-0"
                    onClick={() => { resetForm(); setIsOpen(true); }}
                />
            </div>

            {/* Subject Cards Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                        <div
                            key={n}
                            className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden animate-pulse"
                        >
                            <div className="h-24 bg-slate-100 dark:bg-slate-800/70 p-4 flex flex-col justify-between">
                                <div className="h-5 w-20 bg-slate-200 dark:bg-slate-700 rounded-full" />
                                <div className="h-5 w-40 bg-slate-200 dark:bg-slate-700 rounded-md" />
                            </div>
                            <div className="p-4 space-y-3">
                                <div className="h-3 w-28 bg-slate-100 dark:bg-slate-800 rounded" />
                                <div className="flex gap-2">
                                    <div className="h-6 w-16 bg-slate-100 dark:bg-slate-800 rounded-full" />
                                    <div className="h-6 w-20 bg-slate-100 dark:bg-slate-800 rounded-full" />
                                </div>
                                <div className="pt-3 border-t border-slate-100 dark:border-[#222528] flex justify-between items-center">
                                    <div className="h-4 w-24 bg-slate-100 dark:bg-slate-800 rounded" />
                                    <div className="h-8 w-28 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : filteredSubjects.length === 0 ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-10 text-center">
                    <div className="h-14 w-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3 text-slate-400">
                        <Icon icon="ph:books-duotone" className="w-7 h-7" />
                    </div>
                    <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        {searchQuery ? "No Matching Subjects" : "No Subjects Created Yet"}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                        {searchQuery
                            ? "Try adjusting your search keywords."
                            : "Create your first subject to assign it across classes and timetables."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredSubjects.map((subject, idx) => {
                        const theme = SUBJECT_THEMES[idx % SUBJECT_THEMES.length];
                        const assignedClassNames = classSubjects
                            .filter((cs) => Number(cs.SubjectID) === Number(subject.ID))
                            .map((cs) => classMap[cs.ClassID])
                            .filter(Boolean);
                        const isActive = Boolean(subject.IsActive);

                        return (
                            <div
                                key={subject.ID}
                                className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl flex flex-col justify-between hover:border-primary-300 dark:hover:border-primary-500/40 transition-all"
                            >
                                {/* Gradient Banner */}
                                <div className={`relative bg-gradient-to-r ${theme.banner} p-4 rounded-t-2xl`}>
                                    <Icon
                                        icon={theme.icon}
                                        className={`w-16 h-16 absolute right-3 bottom-1 pointer-events-none ${theme.iconColor}`}
                                    />
                                    <div className="relative z-10 flex items-start justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${theme.pill}`}>
                                                {subject.Code || `SUB-${subject.ID}`}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleToggleStatus(subject)}
                                                title="Click to toggle status"
                                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold transition-opacity hover:opacity-85 ${
                                                    isActive
                                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                        : "bg-slate-500/15 text-slate-600 dark:text-slate-300"
                                                }`}
                                            >
                                                {isActive ? "Active" : "Inactive"}
                                            </button>
                                        </div>

                                        {/* 3-Dot Action Menu */}
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setOpenMenuId(openMenuId === subject.ID ? null : subject.ID);
                                                }}
                                                className="inline-flex items-center justify-end py-0.5 text-slate-800 dark:text-white hover:opacity-75 transition-opacity"
                                            >
                                                <svg width="6" height="20" viewBox="0 0 6 20" fill="currentColor" aria-hidden="true">
                                                    <circle cx="3" cy="3" r="2.2" />
                                                    <circle cx="3" cy="10" r="2.2" />
                                                    <circle cx="3" cy="17" r="2.2" />
                                                </svg>
                                            </button>

                                            {openMenuId === subject.ID && (
                                                <div
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="absolute right-0 mt-1.5 w-44 rounded-xl bg-white dark:bg-[#1a1c22] border border-slate-200 dark:border-[#2f3336] shadow-lg py-1 z-50"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => { setOpenMenuId(null); handleEdit(subject); }}
                                                        className="w-full px-3 py-1.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                                                    >
                                                        <Icon icon="ph:pencil-simple-bold" className="w-3.5 h-3.5 text-slate-400" />
                                                        Edit Subject
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => { setOpenMenuId(null); handleAssignClick(subject); }}
                                                        className="w-full px-3 py-1.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                                                    >
                                                        <Icon icon="ph:link-bold" className="w-3.5 h-3.5 text-slate-400" />
                                                        Assign to Classes
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => { setOpenMenuId(null); handleToggleStatus(subject); }}
                                                        className="w-full px-3 py-1.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                                                    >
                                                        <Icon icon="ph:toggle-right-bold" className="w-3.5 h-3.5 text-slate-400" />
                                                        {isActive ? "Mark Inactive" : "Mark Active"}
                                                    </button>
                                                    <div className="my-1 border-t border-slate-100 dark:border-[#2f3336]" />
                                                    <button
                                                        type="button"
                                                        onClick={() => { setOpenMenuId(null); handleDelete(subject.ID); }}
                                                        className="w-full px-3 py-1.5 text-left text-xs text-danger-600 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-500/10 flex items-center gap-2"
                                                    >
                                                        <Icon icon="ph:trash-bold" className="w-3.5 h-3.5" />
                                                        Delete Subject
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <h3 className="relative z-10 text-base font-bold text-slate-900 dark:text-white mt-3 mb-0 truncate pr-10">
                                        {subject.Name}
                                    </h3>
                                </div>

                                {/* Card Body: Assigned Classes */}
                                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                                                <Icon icon="ph:chalkboard-teacher-bold" className="w-5 h-5 text-slate-400 shrink-0" />
                                                Assigned Classes
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleAssignClick(subject)}
                                                className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
                                            >
                                                + Assign
                                            </button>
                                        </div>

                                        {assignedClassNames.length > 0 ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {assignedClassNames.map((clsName, cIdx) => (
                                                    <span
                                                        key={cIdx}
                                                        className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300"
                                                    >
                                                        {clsName}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs text-slate-400 mb-0">No classes assigned yet</p>
                                        )}
                                    </div>

                                    {/* Card Footer */}
                                    <div className="pt-3 border-t border-slate-100 dark:border-[#222528] flex items-center justify-between gap-2">
                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                            {assignedClassNames.length} {assignedClassNames.length === 1 ? "Class" : "Classes"}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleAssignClick(subject)}
                                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2f3336] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors inline-flex items-center gap-1.5"
                                        >
                                            Manage Classes
                                            <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <Modal
                title={isEditMode ? "Edit Subject" : "Create Subject"}
                activeModal={isOpen}
                onClose={() => setIsOpen(false)}
                className="max-w-xl"
            >
                <form onSubmit={onSubmit} className="space-y-4 py-2">
                    <Textinput
                        name="name"
                        label="Subject Name"
                        placeholder="e.g. Mathematics"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        className=""
                        icon="ph:book-bold"
                    />
                    <Textinput
                        name="code"
                        label="Subject Code"
                        placeholder="e.g. MATH101"
                        value={formData.code}
                        onChange={handleChange}
                        className="font-mono"
                        icon="ph:hash-bold"
                    />
                    <div className="flex items-center justify-between px-3.5 py-3 rounded-xl border border-slate-200 dark:border-[#2f3336] bg-slate-50/70 dark:bg-slate-900/40">
                        <div>
                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">Active Status</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                {formData.isActive ? "Available for class assignment and timetables" : "Hidden from active class assignments"}
                            </div>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={formData.isActive}
                            onClick={() => setFormData(prev => ({ ...prev, isActive: !prev.isActive }))}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                formData.isActive ? "bg-primary-500" : "bg-slate-300 dark:bg-slate-700"
                            }`}
                        >
                            <span
                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                                    formData.isActive ? "translate-x-5" : "translate-x-0"
                                }`}
                            />
                        </button>
                    </div>
                    <Button
                        type="submit"
                        className="btn-primary block w-full text-center mt-6"
                        text={submitting ? "Saving..." : isEditMode ? "Update Subject" : "Create Subject"}
                        isLoading={submitting}
                        disabled={submitting}
                    />
                </form>
            </Modal>

            {/* Assignment Modal */}
            <Modal
                title={`Assign Subject - ${selectedSubject?.Name}`}
                activeModal={isAssignOpen}
                onClose={() => setIsAssignOpen(false)}
                className="max-w-2xl"
            >
                <div className="space-y-4">
                    <div className="bg-primary-50 dark:bg-primary-900/10 text-primary-600 dark:text-primary-400 p-3 rounded-xl text-xs  flex items-start gap-3 border border-primary-100 dark:border-primary-800/30 font-medium leading-relaxed mb-3">
                        <Icon icon="ph:info-bold" className="w-5 h-5 flex-shrink-0" />
                        Assigning a subject to a class registers it within that academic track, enabling section-level teacher allocations and timetable integration.
                    </div>

                    <div className="mt-2">
                        <MultiSelect
                            label="Select Participating Classes"
                            options={classes}
                            value={assignClasses}
                            onChange={setAssignClasses}
                            placeholder="Select classes..."
                            icon="ph:chalkboard-teacher-bold"
                            className="text-sm"
                        />
                    </div>

                    <div className="pt-6 border-t dark:border-slate-700 flex justify-end gap-3 mt-4">
                        <Button
                            text="Cancel"
                            className="btn-light px-6"
                            onClick={() => setIsAssignOpen(false)}
                        />
                        <Button
                            text={savingAssignments ? "Synchronizing..." : "Synchronize Assignments"}
                            className="btn-primary px-6"
                            onClick={handleSaveAssignments}
                            isLoading={savingAssignments}
                            disabled={savingAssignments}
                        />
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default Subjects;
