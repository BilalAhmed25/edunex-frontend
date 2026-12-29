import React, { useState, useEffect, useMemo, useRef } from "react";
import { get, post, put, del } from "@/lib/apiClient";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Fileinput from "@/components/ui/Fileinput";
import DataTable from "@/components/ui/DataTable";
import SkeletonTable from "@/components/skeleton/Table";

const TeacherAssignments = () => {
    const { user } = useSelector((s) => s.auth);
    const isAdmin =
        user?.RoleID === 2 ||
        user?.RoleID === 1 ||
        ["schooladmin", "superadmin"].includes(
            String(user?.RoleName || "").trim().toLowerCase().replace(/\s+/g, "")
        );

    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isOpen, setIsOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editId, setEditId] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [filePreview, setFilePreview] = useState(null);

    const [scopedClasses, setScopedClasses] = useState([]);
    const [scopedCourses, setScopedCourses] = useState([]);
    const [staffList, setStaffList] = useState([]);

    // Admin / List Filters
    const [filterType, setFilterType] = useState("all"); // all | class | course
    const [filterClassID, setFilterClassID] = useState("");
    const [filterCourseID, setFilterCourseID] = useState("");
    const [filterTeacherID, setFilterTeacherID] = useState("");

    const [formData, setFormData] = useState({
        targetType: "class",
        classID: "", sectionID: "", subjectID: "",
        courseID: "", batchID: "",
        title: "", description: "", fileURL: "",
        dueDate: "", maxMarks: "100", status: "active",
    });

    const fileRef = useRef(null);

    const fetchAssignments = async () => {
        try {
            setLoading(true);
            const res = await get("/lms/assignments");
            setAssignments(res.data || []);
        } catch { toast.error("Failed to load assignments"); }
        finally { setLoading(false); }
    };

    const fetchDropdowns = async () => {
        try {
            const [ctxRes, staffRes] = await Promise.all([
                get("/lms/diary/context").catch(() => ({ data: {} })),
                isAdmin ? get("/users/staff").catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
            ]);
            const ctx = ctxRes?.data || {};
            setScopedClasses(Array.isArray(ctx.classes) ? ctx.classes : []);
            setScopedCourses(Array.isArray(ctx.courses) ? ctx.courses : []);
            setStaffList(Array.isArray(staffRes?.data) ? staffRes.data : []);
        } catch { toast.error("Failed to load class/course data"); }
    };

    const classes = useMemo(
        () => scopedClasses.map((c) => ({ value: c.ID, label: c.Name })),
        [scopedClasses]
    );

    const sections = useMemo(() => {
        const cls = scopedClasses.find((c) => Number(c.ID) === Number(formData.classID));
        return (cls?.Sections || []).map((s) => ({ value: s.ID, label: s.Name }));
    }, [scopedClasses, formData.classID]);

    const subjects = useMemo(() => {
        const cls = scopedClasses.find((c) => Number(c.ID) === Number(formData.classID));
        if (cls?.Subjects) {
            return cls.Subjects.map((s) => ({ value: s.ID, label: s.Name }));
        }
        const map = new Map();
        scopedClasses.forEach((c) => (c.Subjects || []).forEach((s) => map.set(Number(s.ID), s.Name)));
        return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
    }, [scopedClasses, formData.classID]);

    const courseOptions = useMemo(
        () => scopedCourses.map((c) => ({ value: c.ID, label: c.Title })),
        [scopedCourses]
    );

    const batchOptions = useMemo(() => {
        const selectedCourse = scopedCourses.find((c) => Number(c.ID) === Number(formData.courseID));
        return (selectedCourse?.Batches || []).map((b) => ({ value: b.ID, label: b.BatchName }));
    }, [scopedCourses, formData.courseID]);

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

    useEffect(() => { fetchAssignments(); fetchDropdowns(); }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(p => ({ ...p, [name]: value }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            setFormData(p => ({ ...p, fileURL: ev.target.result }));
            setFilePreview({ name: file.name, type: file.type });
        };
        reader.readAsDataURL(file);
    };

    const handleEdit = (item) => {
        setEditId(item.ID);
        setFormData({
            targetType: item.TargetType === "course" || (!item.ClassID && item.CourseID) ? "course" : "class",
            classID: item.ClassID || "", sectionID: item.SectionID || "",
            subjectID: item.SubjectID || "",
            courseID: item.CourseID || "", batchID: item.BatchID || "",
            title: item.Title, description: item.Description || "",
            fileURL: item.FileURL || "", dueDate: item.DueDate?.slice(0, 16) || "",
            maxMarks: String(item.MaxMarks), status: item.Status,
        });
        setFilePreview(item.FileURL ? { name: "Attached file", type: "" } : null);
        setIsEditMode(true);
        setIsOpen(true);
    };

    const resetForm = () => {
        const defaultTarget =
            scopedClasses.length === 0 && scopedCourses.length > 0 ? "course" : "class";
        setFormData({
            targetType: defaultTarget,
            classID: "", sectionID: "", subjectID: "",
            courseID: "", batchID: "",
            title: "", description: "", fileURL: "",
            dueDate: "", maxMarks: "100", status: "active",
        });
        setFilePreview(null);
        setIsEditMode(false);
        setEditId(null);
        if (fileRef.current) fileRef.current.value = "";
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (formData.targetType === "class" && (!formData.classID || !formData.subjectID)) {
            return toast.warning("Please select both Class and Subject");
        }
        if (formData.targetType === "course" && !formData.courseID) {
            return toast.warning("Please select a Course");
        }
        setIsSubmitting(true);
        try {
            if (isEditMode) {
                await put(`/lms/assignments/${editId}`, formData);
                toast.success("Assignment updated");
            } else {
                await post("/lms/assignments", formData);
                toast.success("Assignment published");
            }
            setIsOpen(false);
            resetForm();
            fetchAssignments();
        } catch (err) {
            toast.error(err.response?.data || "Operation failed");
        } finally { setIsSubmitting(false); }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this assignment? All submissions will also be removed.")) return;
        try {
            await del(`/lms/assignments/${id}`);
            toast.success("Assignment deleted");
            fetchAssignments();
        } catch { toast.error("Failed to delete"); }
    };

    const columns = useMemo(() => [
        {
            Header: "Title",
            accessor: "Title",
            Cell: ({ row }) => {
                const isCourse = row.original.TargetType === "course" || (!row.original.ClassID && row.original.CourseID);
                return (
                    <div>
                        <div className="font-semibold text-slate-800 dark:text-slate-100">{row.original.Title}</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                            {isCourse ? row.original.CourseTitle || "Course" : row.original.SubjectName}
                        </div>
                    </div>
                );
            },
        },
        {
            Header: "Class / Course",
            accessor: "ClassName",
            width: 220,
            Cell: ({ row }) => {
                const isCourse = row.original.TargetType === "course" || (!row.original.ClassID && row.original.CourseID);
                if (isCourse) {
                    return (
                        <div className="flex flex-wrap items-center gap-1">
                            <Badge label={row.original.CourseTitle || "Course"} className="badge-soft-primary text-xs font-semibold tracking-normal px-2.5" />
                            <Badge label={row.original.BatchName || "All Batches"} className="badge-soft-secondary text-xs tracking-normal px-2" />
                        </div>
                    );
                }
                return (
                    <div className="flex flex-wrap items-center gap-1">
                        <Badge label={row.original.ClassName} className="badge-soft-primary text-xs font-semibold tracking-normal px-2.5" />
                        {row.original.SectionName && <Badge label={row.original.SectionName} className="badge-soft-secondary text-xs tracking-normal px-2" />}
                    </div>
                );
            },
        },
        {
            Header: "Due Date",
            accessor: "DueDate",
            Cell: ({ value }) => {
                const d = new Date(value);
                const isPast = d < new Date();
                return (
                    <span className={`text-xs font-medium ${isPast ? "text-danger-500" : "text-slate-600 dark:text-slate-300"}`}>
                        {d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                );
            },
        },
        {
            Header: "Max Marks",
            accessor: "MaxMarks",
            Cell: ({ value }) => <span className="font-bold text-primary-500">{value}</span>,
        },
        {
            Header: "Submissions",
            accessor: "SubmissionCount",
            Cell: ({ value }) => (
                <Badge
                    label={`${value} submitted`}
                    className={`text-xs font-semibold px-2.5 ${value > 0 ? "badge-soft-success" : "badge-soft-warning"}`}
                />
            ),
        },
        {
            Header: "Status",
            accessor: "Status",
            Cell: ({ value }) => (
                <Badge label={value} className={`text-xs capitalize font-semibold px-2.5 ${value === "active" ? "badge-soft-success" : "badge-soft-secondary"}`} />
            ),
        },
        {
            Header: "Attachment",
            accessor: "FileURL",
            Cell: ({ value }) => value ? (
                <a href={value} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-primary-500 hover:text-primary-600 font-semibold">
                    <Icon icon="ph:paperclip-bold" className="w-3.5 h-3.5" /> View File
                </a>
            ) : <span className="text-slate-300 dark:text-slate-700 text-xs">—</span>,
        },
        {
            Header: "Actions",
            Cell: ({ row }) => (
                <div className="flex gap-2">
                    <button onClick={() => handleEdit(row.original)}
                        className="p-1.5 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-500 hover:bg-primary-100 transition-colors"
                        title="Edit">
                        <Icon icon="ph:pencil-bold" className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(row.original.ID)}
                        className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-900/20 transition-colors"
                        title="Delete">
                        <Icon icon="ph:trash-bold" className="w-4 h-4" />
                    </button>
                </div>
            ),
        },
    ], []);

    const filteredAssignments = useMemo(() => {
        return assignments.filter((a) => {
            const isCourse = a.TargetType === "course" || (!a.ClassID && a.CourseID);
            if (filterType === "class" && isCourse) return false;
            if (filterType === "course" && !isCourse) return false;
            if (filterClassID && Number(a.ClassID) !== Number(filterClassID)) return false;
            if (filterCourseID && Number(a.CourseID) !== Number(filterCourseID)) return false;
            if (filterTeacherID && Number(a.StaffID) !== Number(filterTeacherID)) return false;
            return true;
        });
    }, [assignments, filterType, filterClassID, filterCourseID, filterTeacherID]);

    const stats = useMemo(() => ({
        total: filteredAssignments.length,
        active: filteredAssignments.filter(a => a.Status === "active").length,
        totalSubmissions: filteredAssignments.reduce((s, a) => s + (parseInt(a.SubmissionCount) || 0), 0),
    }), [filteredAssignments]);

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:clipboard-text-bold"
                title="Assignment Manager"
                description="Create, distribute, and track assignments for your classes."
                buttonText="New Assignment"
                onButtonClick={() => { resetForm(); setIsOpen(true); }}
            />

            {/* Stats Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-violet-300/70 dark:border-primary-500/35 bg-gradient-to-br from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Total Assignments
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : stats.total}
                        </h3>
                    </div>
                    <Icon icon="ph:clipboard-text-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Active
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : stats.active}
                        </h3>
                    </div>
                    <Icon icon="ph:check-circle-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Total Submissions
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : stats.totalSubmissions}
                        </h3>
                    </div>
                    <Icon icon="ph:upload-simple-duotone" className="w-14 h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-3.5">
                <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700">
                    {[
                        { value: "all", label: "All" },
                        { value: "class", label: "Regular Class" },
                        { value: "course", label: "Courses" },
                    ].map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                                setFilterType(opt.value);
                                setFilterClassID("");
                                setFilterCourseID("");
                            }}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                filterType === opt.value
                                    ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                    : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                {filterType === "class" && classes.length > 0 && (
                    <div className="w-full sm:w-[220px]">
                        <Select
                            options={[{ value: "", label: "All Classes" }, ...classes.map((c) => ({ value: String(c.value), label: c.label }))]}
                            value={
                                filterClassID
                                    ? { value: filterClassID, label: classes.find((c) => String(c.value) === filterClassID)?.label || "" }
                                    : { value: "", label: "All Classes" }
                            }
                            onChange={(opt) => setFilterClassID(opt?.value || "")}
                        />
                    </div>
                )}

                {filterType === "course" && courseOptions.length > 0 && (
                    <div className="w-full sm:w-[240px]">
                        <Select
                            options={[{ value: "", label: "All Courses" }, ...courseOptions.map((c) => ({ value: String(c.value), label: c.label }))]}
                            value={
                                filterCourseID
                                    ? { value: filterCourseID, label: courseOptions.find((c) => String(c.value) === filterCourseID)?.label || "" }
                                    : { value: "", label: "All Courses" }
                            }
                            onChange={(opt) => setFilterCourseID(opt?.value || "")}
                        />
                    </div>
                )}

                {isAdmin && (
                    <div className="w-full sm:w-[230px]">
                        <Select
                            options={teacherFilterOptions}
                            value={teacherFilterOptions.find((o) => o.value === filterTeacherID) || teacherFilterOptions[0]}
                            onChange={(opt) => setFilterTeacherID(opt?.value || "")}
                        />
                    </div>
                )}
            </div>

            {/* Table */}
            {loading ? (
                <div className="card p-4 border dark:border-[#2f3336] bg-white dark:bg-[#111111] rounded-xl shadow-none">
                    <SkeletonTable count={5} />
                </div>
            ) : (
                <div className="card border dark:border-[#2f3336] rounded-xl overflow-hidden bg-white dark:bg-[#111111] shadow-none">
                    <DataTable columns={columns} data={filteredAssignments} pageSize={10} />
                </div>
            )}

            {/* Modal */}
            <Modal
                title={isEditMode ? "Edit Assignment" : "New Assignment"}
                activeModal={isOpen}
                onClose={() => { setIsOpen(false); resetForm(); }}
                className="max-w-2xl"
            >
                <form onSubmit={onSubmit} className="space-y-5">
                    {/* Target Type Switch (hide tabs teacher has no assignments for) */}
                    {(isAdmin || (scopedClasses.length > 0 && scopedCourses.length > 0)) && (
                    <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
                        <button
                            type="button"
                            onClick={() => setFormData(p => ({ ...p, targetType: "class", courseID: "", batchID: "" }))}
                            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 ${
                                formData.targetType === "class"
                                    ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                    : "text-slate-500"
                            }`}
                        >
                            <Icon icon="ph:chalkboard-bold" className="w-4 h-4" />
                            Regular Class
                        </button>
                        <button
                            type="button"
                            onClick={() => setFormData(p => ({ ...p, targetType: "course", classID: "", sectionID: "", subjectID: "" }))}
                            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 ${
                                formData.targetType === "course"
                                    ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                    : "text-slate-500"
                            }`}
                        >
                            <Icon icon="ph:graduation-cap-bold" className="w-4 h-4" />
                            Course
                        </button>
                    </div>
                    )}

                    {formData.targetType === "class" ? (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <Select
                                    name="classID" label="Target Class" required
                                    options={classes}
                                    value={classes.find(c => Number(c.value) === Number(formData.classID)) || null}
                                    onChange={opt => setFormData(p => ({ ...p, classID: opt?.value || "", sectionID: "", subjectID: "" }))}
                                    placeholder="Select class..." icon="ph:chalkboard-bold"
                                />
                                <Select
                                    name="sectionID" label="Section (Optional)"
                                    options={sections}
                                    value={sections.find(s => Number(s.value) === Number(formData.sectionID)) || null}
                                    onChange={opt => setFormData(p => ({ ...p, sectionID: opt?.value || "" }))}
                                    placeholder="All sections" icon="ph:users-bold"
                                />
                            </div>
                            <Select
                                name="subjectID" label="Subject" required
                                options={subjects}
                                value={subjects.find(s => Number(s.value) === Number(formData.subjectID)) || null}
                                onChange={opt => setFormData(p => ({ ...p, subjectID: opt?.value || "" }))}
                                placeholder="Select subject..." icon="ph:books-bold"
                            />
                        </>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Select
                                name="courseID" label="Target Course" required
                                options={courseOptions}
                                value={courseOptions.find(c => Number(c.value) === Number(formData.courseID)) || null}
                                onChange={opt => setFormData(p => ({ ...p, courseID: opt?.value || "", batchID: "" }))}
                                placeholder="Select course..." icon="ph:graduation-cap-bold"
                            />
                            <Select
                                name="batchID" label="Batch (Optional)"
                                options={batchOptions}
                                value={batchOptions.find(b => Number(b.value) === Number(formData.batchID)) || null}
                                onChange={opt => setFormData(p => ({ ...p, batchID: opt?.value || "" }))}
                                isDisabled={!formData.courseID}
                                isClearable
                                placeholder={formData.courseID ? "All batches" : "Select course first"}
                                icon="ph:stack-bold"
                            />
                        </div>
                    )}
                    <Textinput name="title" label="Assignment Title" placeholder="e.g. Chapter 5 Exercise" value={formData.title} onChange={handleChange} required icon="ph:pencil-bold" />
                    <Textarea label="Description / Instructions" placeholder="Describe what students need to do..." value={formData.description} onChange={handleChange} row={3} />
                    <div className="grid grid-cols-2 gap-4">
                        <Textinput name="dueDate" label="Due Date & Time" type="datetime-local" value={formData.dueDate} onChange={handleChange} required icon="ph:clock-bold" />
                        <Textinput name="maxMarks" label="Max Marks" type="number" min="1" value={formData.maxMarks} onChange={handleChange} required icon="ph:star-bold" />
                    </div>

                    {/* File Upload */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            Attachment <span className="text-slate-400 font-normal">(PDF, image, doc)</span>
                        </label>
                        <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-4 text-center hover:border-primary-400 transition-colors cursor-pointer"
                            onClick={() => fileRef.current?.click()}>
                            {filePreview ? (
                                <div className="flex items-center justify-center gap-2 text-sm text-primary-600 dark:text-primary-400">
                                    <Icon icon="ph:file-bold" className="w-5 h-5" />
                                    <span className="font-medium">{filePreview.name}</span>
                                    <button type="button" onClick={(e) => { e.stopPropagation(); setFilePreview(null); setFormData(p => ({ ...p, fileURL: "" })); }}
                                        className="ml-2 text-danger-400 hover:text-danger-600">
                                        <Icon icon="ph:x-circle-bold" className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-1">
                                    <Icon icon="ph:upload-simple-bold" className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                                    <span className="text-xs text-slate-400">Click to upload or drag and drop</span>
                                </div>
                            )}
                        </div>
                        <input ref={fileRef} type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" onChange={handleFileChange} />
                    </div>

                    {isEditMode && (
                        <Select
                            name="status" label="Status"
                            options={[{ value: "active", label: "Active" }, { value: "closed", label: "Closed" }]}
                            value={{ value: formData.status, label: formData.status === "active" ? "Active" : "Closed" }}
                            onChange={opt => setFormData(p => ({ ...p, status: opt?.value || "active" }))}
                            icon="ph:toggle-right-bold"
                        />
                    )}

                    <div className="pt-4 flex items-center justify-end gap-3 border-t dark:border-slate-800">
                        <Button text="Cancel" disabled={isSubmitting} className="btn-light px-8 h-[44px] rounded-xl" onClick={() => { setIsOpen(false); resetForm(); }} />
                        <Button type="submit" disabled={isSubmitting} className="btn-primary px-10 h-[44px] rounded-xl"
                            text={isSubmitting ? "Saving..." : (isEditMode ? "Update Assignment" : "Publish Assignment")} />
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default TeacherAssignments;
