import React, { useState, useEffect, useMemo } from "react";
import { get, post, del, put } from "@/lib/apiClient";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Icon from "@/components/ui/Icon";
import MultiSelect from "@/components/ui/MultiSelect";
import Dropdown from "@/components/ui/Dropdown";
import { Menu } from "@headlessui/react";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import GridSkeleton from "@/components/skeleton/Grid";

const CARD_THEMES = [
    {
        banner: "from-violet-100 via-purple-100/80 to-indigo-500/85 dark:from-violet-950/80 dark:via-purple-900/60 dark:to-indigo-600/50",
        pill: "bg-violet-200/80 text-violet-800 dark:bg-violet-500/25 dark:text-violet-200",
        icon: "ph:laptop-duotone",
        iconColor: "text-indigo-700/25 dark:text-indigo-200/20",
        chip: "bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30",
    },
    {
        banner: "from-emerald-100 via-teal-100/80 to-teal-500/85 dark:from-emerald-950/80 dark:via-teal-900/60 dark:to-teal-600/50",
        pill: "bg-emerald-200/80 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200",
        icon: "ph:chart-line-up-duotone",
        iconColor: "text-teal-700/25 dark:text-teal-200/20",
        chip: "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    },
    {
        banner: "from-sky-100 via-blue-100/80 to-blue-500/85 dark:from-sky-950/80 dark:via-blue-900/60 dark:to-blue-600/50",
        pill: "bg-sky-200/80 text-sky-800 dark:bg-sky-500/25 dark:text-sky-200",
        icon: "ph:briefcase-duotone",
        iconColor: "text-blue-700/25 dark:text-blue-200/20",
        chip: "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
    },
    {
        banner: "from-rose-100 via-pink-100/80 to-rose-500/80 dark:from-rose-950/80 dark:via-pink-900/60 dark:to-rose-600/50",
        pill: "bg-pink-200/80 text-pink-800 dark:bg-pink-500/25 dark:text-pink-200",
        icon: "ph:pen-nib-duotone",
        iconColor: "text-rose-700/25 dark:text-rose-200/20",
        chip: "bg-pink-50 text-pink-700 border-pink-200/80 dark:bg-pink-500/15 dark:text-pink-300 dark:border-pink-500/30",
    },
    {
        banner: "from-cyan-100 via-teal-100/75 to-cyan-500/85 dark:from-cyan-950/80 dark:via-teal-900/60 dark:to-cyan-600/50",
        pill: "bg-cyan-200/80 text-cyan-800 dark:bg-cyan-500/25 dark:text-cyan-200",
        icon: "ph:graduation-cap-duotone",
        iconColor: "text-cyan-700/25 dark:text-cyan-200/20",
        chip: "bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30",
    },
];

const parseJsonList = (val) => {
    if (Array.isArray(val)) return val;
    if (typeof val === "string") {
        try {
            const parsed = JSON.parse(val);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
};

const ClassesSections = () => {
    const [classes, setClasses] = useState([]);
    const [faculties, setFaculties] = useState([]);
    const [allSubjects, setAllSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");

    const [isOpen, setIsOpen] = useState(false);
    const [submittingClass, setSubmittingClass] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editClassId, setEditClassId] = useState(null);

    // Sections State
    const [isSectionsOpen, setIsSectionsOpen] = useState(false);
    const [selectedClass, setSelectedClass] = useState(null);
    const [sections, setSections] = useState([]);
    const [sectionName, setSectionName] = useState("");
    const [sectionsLoading, setSectionsLoading] = useState(false);
    const [editSectionId, setEditSectionId] = useState(null);

    // Subjects State
    const [isSubjectsOpen, setIsSubjectsOpen] = useState(false);
    const [selectedSubjects, setSelectedSubjects] = useState([]);

    const [formData, setFormData] = useState({ name: "" });
    const [selectedFaculties, setSelectedFaculties] = useState([]);
    const [newFacultyName, setNewFacultyName] = useState("");
    const [addingFaculty, setAddingFaculty] = useState(false);

    const handleAddFaculty = async () => {
        const trimmed = newFacultyName.trim();
        if (!trimmed || addingFaculty) return;
        setAddingFaculty(true);
        try {
            const res = await post("/academic/faculties", { name: trimmed });
            const createdName = res?.data?.Name || trimmed;
            const opt = { value: createdName, label: createdName };
            setFaculties((prev) =>
                prev.some((f) => f.value.toLowerCase() === createdName.toLowerCase())
                    ? prev
                    : [...prev, opt].sort((a, b) => a.label.localeCompare(b.label))
            );
            setSelectedFaculties((prev) =>
                prev.some((f) => f.value.toLowerCase() === createdName.toLowerCase())
                    ? prev
                    : [...prev, opt]
            );
            setNewFacultyName("");
            toast.success(`Faculty "${createdName}" added`);
        } catch (err) {
            toast.error(err.response?.data || "Failed to add faculty");
        } finally {
            setAddingFaculty(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            const [classesRes, facultiesRes, subjectsRes] = await Promise.all([
                get("/academic/classes"),
                get("/academic/faculties"),
                get("/academic/subjects"),
            ]);

            if (classesRes?.data) setClasses(classesRes.data);
            if (facultiesRes?.data) {
                setFaculties(facultiesRes.data.map((f) => ({ value: f.Name, label: f.Name })));
            }
            if (subjectsRes?.data) {
                setAllSubjects(
                    subjectsRes.data.map((s) => ({
                        value: s.ID,
                        label: `${s.Name} (${s.Code || "No Code"})`,
                    }))
                );
            }
        } catch (err) {
            toast.error("Failed to load academic data");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const filteredClasses = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return classes;
        return classes.filter((cls) => {
            const facStr = (cls.Faculties || "General").toLowerCase();
            const parsedSections = parseJsonList(cls.sections);
            const parsedSubjects = parseJsonList(cls.subjects);
            return (
                (cls.Name || "").toLowerCase().includes(q) ||
                facStr.includes(q) ||
                parsedSections.some((s) => (s.Name || "").toLowerCase().includes(q)) ||
                parsedSubjects.some((s) => (s.Name || "").toLowerCase().includes(q))
            );
        });
    }, [classes, searchQuery]);

    const fetchSections = async (classID) => {
        try {
            setSectionsLoading(true);
            const res = await get(`/academic/sections?classID=${classID}`);
            if (res?.data) setSections(res.data);
        } catch (err) {
            toast.error("Failed to load sections");
        } finally {
            setSectionsLoading(false);
        }
    };

    const handleOpenSections = (cls) => {
        setSelectedClass(cls);
        setIsSectionsOpen(true);
        fetchSections(cls.ID);
    };

    const handleOpenSubjects = (cls) => {
        setSelectedClass(cls);
        const currentSubjects = parseJsonList(cls.subjects);
        setSelectedSubjects(currentSubjects.map((s) => ({ value: s.ID, label: s.Name })));
        setIsSubjectsOpen(true);
    };

    const handleSaveSubjects = async () => {
        try {
            await post("/academic/class-subjects", {
                classID: selectedClass.ID,
                subjectIDs: selectedSubjects.map((s) => s.value),
            });
            toast.success("Subjects updated");
            setIsSubjectsOpen(false);
            fetchData();
        } catch (err) {
            toast.error("Failed to update subjects");
        }
    };

    const handleDeleteSection = async (sectionID) => {
        try {
            await del(`/academic/sections/${sectionID}`);
            toast.success("Section deleted");
            fetchSections(selectedClass.ID);
            fetchData();
        } catch (err) {
            toast.error("Failed to delete section");
        }
    };

    const handleEditClass = (cls) => {
        setEditClassId(cls.ID);
        setFormData({ name: cls.Name });
        setSelectedFaculties(
            (cls.Faculties || "")
                .split(", ")
                .filter(Boolean)
                .map((f) => ({ value: f, label: f }))
        );
        setIsEditMode(true);
        setIsOpen(true);
    };

    const handleDeleteClass = async (id) => {
        if (!window.confirm("Are you sure? All sections will be deleted too.")) return;
        try {
            await del(`/academic/classes/${id}`);
            toast.success("Class deleted");
            fetchData();
        } catch (err) {
            toast.error(err.response?.data || "Failed to delete class");
        }
    };

    const resetForm = () => {
        setFormData({ name: "" });
        setSelectedFaculties([]);
        setIsEditMode(false);
        setEditClassId(null);
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (submittingClass) return;
        setSubmittingClass(true);
        try {
            const payload = {
                ...formData,
                faculties: selectedFaculties.map((f) => f.value).join(", "),
            };

            if (isEditMode) {
                await put(`/academic/classes/${editClassId}`, payload);
                toast.success("Class updated");
            } else {
                await post("/academic/classes", payload);
                toast.success("Class created");
            }

            setIsOpen(false);
            resetForm();
            fetchData();
        } catch (err) {
            toast.error(err.message || "Operation failed");
        } finally {
            setSubmittingClass(false);
        }
    };

    const handleEditSection = (section) => {
        setSectionName(section.Name);
        setEditSectionId(section.ID);
    };

    const handleAddSectionOverride = async (e) => {
        e.preventDefault();
        if (!sectionName.trim()) return;

        try {
            if (editSectionId) {
                await put(`/academic/sections/${editSectionId}`, { name: sectionName });
                toast.success("Section updated");
            } else {
                await post("/academic/sections", {
                    classID: selectedClass.ID,
                    name: sectionName,
                });
                toast.success("Section added");
            }
            setSectionName("");
            setEditSectionId(null);
            fetchSections(selectedClass.ID);
            fetchData();
        } catch (err) {
            toast.error("Operation failed");
        }
    };

    return (
        <div className="space-y-4 pb-8">
            <PageHeader
                icon="ph:graduation-cap-duotone"
                title="Academic Setup"
                description="Manage institute classes, faculty assignments, sections, and subjects."
            />

            {/* Single-Row Search & Add Class Toolbar */}
            <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                    <Icon
                        icon="ph:magnifying-glass"
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-base pointer-events-none"
                    />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search classes, sections, or subjects..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl text-sm bg-white dark:bg-[#14161F] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-primary-500 transition-colors"
                    />
                </div>

                <Button
                    text="Add Class"
                    icon="ph:plus-bold"
                    className="btn-primary px-4 py-2 rounded-xl text-xs whitespace-nowrap shrink-0"
                    onClick={() => {
                        resetForm();
                        setIsOpen(true);
                    }}
                />
            </div>

            {loading ? (
                <GridSkeleton count={6} />
            ) : filteredClasses.length === 0 ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-10 text-center">
                    <Icon icon="ph:graduation-cap-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        {classes.length === 0 ? "No Classes Setup Yet" : "No Matching Classes"}
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                        {classes.length === 0
                            ? "Create your first class to organize sections and subjects."
                            : "Try adjusting your search query."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredClasses.map((cls, idx) => {
                        const theme = CARD_THEMES[idx % CARD_THEMES.length];
                        const parsedSections = parseJsonList(cls.sections);
                        const parsedSubjects = parseJsonList(cls.subjects);
                        const facultyList = (cls.Faculties || "")
                            .split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);
                        const primaryBadge = facultyList[0] || "Academic";
                        const facultyDisplay =
                            facultyList.length > 0 ? facultyList.join(", ") : "General Faculty";

                        return (
                            <div
                                key={cls.ID}
                                className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col"
                            >
                                {/* Gradient Top Banner */}
                                <div className={`relative bg-gradient-to-r ${theme.banner} px-4 pt-4 pb-5 rounded-t-2xl`}>
                                    {/* Clipped Decorative Icon Watermark on Right */}
                                    <div className="pointer-events-none select-none absolute inset-0 overflow-hidden rounded-t-2xl">
                                        <Icon
                                            icon={theme.icon}
                                            className={`absolute -right-2 -bottom-3 text-[88px] ${theme.iconColor}`}
                                        />
                                    </div>

                                    <div className="relative z-30 flex items-start justify-between gap-2">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${theme.pill}`}>
                                            {primaryBadge}
                                        </span>

                                        <Dropdown
                                            label={
                                                <span className="inline-flex items-center justify-end py-0.5 text-white hover:opacity-80 transition-opacity">
                                                    <svg width="6" height="20" viewBox="0 0 6 20" fill="currentColor" aria-hidden="true">
                                                        <circle cx="3" cy="3" r="2.2" />
                                                        <circle cx="3" cy="10" r="2.2" />
                                                        <circle cx="3" cy="17" r="2.2" />
                                                    </svg>
                                                </span>
                                            }
                                            classMenuItems="w-[180px] top-[34px] z-50 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F]"
                                        >
                                            <div className="p-1 space-y-0.5">
                                                <Menu.Item>
                                                    {({ active }) => (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleEditClass(cls)}
                                                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left ${
                                                                active ? "bg-slate-100 dark:bg-slate-800 text-primary-600" : "text-slate-700 dark:text-slate-200"
                                                            }`}
                                                        >
                                                            <Icon icon="ph:pencil-simple-bold" className="text-sm" />
                                                            Edit Class
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                                <Menu.Item>
                                                    {({ active }) => (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenSections(cls)}
                                                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left ${
                                                                active ? "bg-slate-100 dark:bg-slate-800 text-primary-600" : "text-slate-700 dark:text-slate-200"
                                                            }`}
                                                        >
                                                            <Icon icon="ph:stack-bold" className="text-sm" />
                                                            Manage Sections
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                                <Menu.Item>
                                                    {({ active }) => (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenSubjects(cls)}
                                                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left ${
                                                                active ? "bg-slate-100 dark:bg-slate-800 text-primary-600" : "text-slate-700 dark:text-slate-200"
                                                            }`}
                                                        >
                                                            <Icon icon="ph:book-open-bold" className="text-sm" />
                                                            Manage Subjects
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                                                <Menu.Item>
                                                    {({ active }) => (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteClass(cls.ID)}
                                                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left text-danger-600 dark:text-danger-400 ${
                                                                active ? "bg-danger-50 dark:bg-danger-500/10" : ""
                                                            }`}
                                                        >
                                                            <Icon icon="ph:trash-bold" className="text-sm" />
                                                            Delete Class
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                            </div>
                                        </Dropdown>
                                    </div>

                                    <h3 className="relative z-10 mt-3 pr-10 text-lg font-bold text-slate-900 dark:text-white leading-snug mb-0">
                                        {cls.Name}
                                    </h3>
                                </div>

                                {/* Card Body */}
                                <div className="p-4 flex-1 flex flex-col space-y-3.5">
                                    {/* Faculty & Sections Count Split Row */}
                                    <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-slate-800">
                                        <div className="pr-3 flex items-start gap-2.5 min-w-0">
                                            <Icon icon="ph:user-circle-duotone" className="text-lg text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                                            <div className="min-w-0">
                                                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                                    Available Faculty
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5" title={facultyDisplay}>
                                                    {facultyDisplay}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pl-3 flex items-start gap-2.5">
                                            <Icon icon="ph:stack-duotone" className="text-lg text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                                            <div>
                                                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                                    Sections
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    {parsedSections.length}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Sections Chips / Empty Row */}
                                    <div className="min-h-[28px] flex items-center justify-between gap-2 flex-wrap">
                                        {parsedSections.length > 0 ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {parsedSections.map((sec) => (
                                                    <button
                                                        key={sec.ID}
                                                        type="button"
                                                        onClick={() => handleOpenSections(cls)}
                                                        className={`px-2.5 py-0.5 rounded-full border text-xs font-medium transition-opacity hover:opacity-80 ${theme.chip}`}
                                                    >
                                                        {sec.Name}
                                                    </button>
                                                ))}
                                            </div>
                                        ) : (
                                            <>
                                                <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                                                    <Icon icon="ph:folders" className="text-sm" />
                                                    No sections added
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenSections(cls)}
                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline shrink-0"
                                                >
                                                    <Icon icon="ph:plus-bold" className="text-xs" />
                                                    Add Section
                                                </button>
                                            </>
                                        )}
                                    </div>

                                    {/* Subjects Row */}
                                    <div className="pt-1 flex items-start justify-between gap-2">
                                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                            <Icon icon="ph:book-open-duotone" className="text-lg text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                                            <div className="min-w-0 flex-1">
                                                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                                    Subjects
                                                </div>
                                                {parsedSubjects.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {parsedSubjects.slice(0, 4).map((sub) => (
                                                            <span
                                                                key={sub.ID}
                                                                className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium"
                                                            >
                                                                {sub.Name}
                                                            </span>
                                                        ))}
                                                        {parsedSubjects.length > 4 && (
                                                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-medium">
                                                                +{parsedSubjects.length - 4} more
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="text-xs text-slate-400 mt-0.5">
                                                        No subjects assigned
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleOpenSubjects(cls)}
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline shrink-0 mt-0.5"
                                        >
                                            <Icon icon="ph:plus-bold" className="text-xs" />
                                            Add Subject
                                        </button>
                                    </div>
                                </div>

                                {/* Card Footer */}
                                <div className="px-4 py-3 rounded-b-2xl border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                                        <Icon icon="ph:users-three" className="text-sm" />
                                        {parsedSections.length} {parsedSections.length === 1 ? "Section" : "Sections"} &middot; {parsedSubjects.length} {parsedSubjects.length === 1 ? "Subject" : "Subjects"}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() => handleOpenSections(cls)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                                    >
                                        <span>Manage Class</span>
                                        <Icon icon="ph:arrow-right-bold" className="text-xs" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Create / Edit Class Modal */}
            <Modal
                title={isEditMode ? "Update Class" : "Create New Class"}
                activeModal={isOpen}
                onClose={() => setIsOpen(false)}
            >
                <form onSubmit={onSubmit} className="space-y-5">
                    <Textinput
                        name="name"
                        label="Class name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        icon="ph:chalkboard-teacher-bold"
                        className=""
                    />
                    <div className="space-y-2.5">
                        <MultiSelect
                            label="Associated Faculties"
                            options={faculties}
                            onChange={setSelectedFaculties}
                            value={selectedFaculties}
                            isSearchable
                            placeholder="Select faculties..."
                            icon="ph:buildings-bold"
                            description="Assign faculties to this level for report card categorization."
                        />
                        <div className="flex items-center gap-2">
                            <div className="flex-1">
                                <Textinput
                                    name="newFacultyName"
                                    label="Add custom faculty"
                                    placeholder="e.g. Computer Tech, Pre-Medical"
                                    value={newFacultyName}
                                    onChange={(e) => setNewFacultyName(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleAddFaculty();
                                        }
                                    }}
                                    icon="ph:plus-circle-bold"
                                />
                            </div>
                            <Button
                                type="button"
                                text={addingFaculty ? "..." : "Add"}
                                icon="ph:plus-bold"
                                className="btn-light h-[48px] px-4 whitespace-nowrap shrink-0"
                                onClick={handleAddFaculty}
                                disabled={addingFaculty || !newFacultyName.trim()}
                            />
                        </div>
                    </div>
                    <Button
                        type="submit"
                        className="btn-primary block w-full text-center mt-6"
                        text={submittingClass ? "Saving..." : isEditMode ? "Update Class" : "Save Class"}
                        isLoading={submittingClass}
                        disabled={submittingClass}
                    />
                </form>
            </Modal>

            {/* Manage Sections Modal */}
            <Modal
                title={`Manage Sections - ${selectedClass?.Name}`}
                activeModal={isSectionsOpen}
                onClose={() => {
                    setIsSectionsOpen(false);
                    setSectionName("");
                    setEditSectionId(null);
                }}
                className="max-w-xl"
            >
                <div className="space-y-6 py-2">
                    <form onSubmit={handleAddSectionOverride} className="flex gap-3 items-center">
                        <div className="flex-grow">
                            <Textinput
                                name="sectionName"
                                label="Section name"
                                value={sectionName}
                                onChange={(e) => setSectionName(e.target.value)}
                                autoComplete="off"
                                icon="ph:layout-bold"
                            />
                        </div>
                        <Button
                            type="submit"
                            text={editSectionId ? "Update" : "Add"}
                            icon={editSectionId ? "ph:pencil-line" : "ph:plus-bold"}
                            className="btn-primary h-[48px] px-5 whitespace-nowrap shrink-0"
                        />
                    </form>

                    <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl p-3 border dark:border-slate-800">
                        <div className="flex items-center justify-between mb-4 pb-2 border-b dark:border-slate-800">
                            <h6 className="text-sm font-bold text-dark dark:text-white flex items-center gap-2">
                                <Icon icon="ph:list-dashes-bold" className="text-primary-500" />
                                Configured Sections
                            </h6>
                            <Badge
                                label={sections.length}
                                className="bg-primary-500 text-white rounded-full h-5 w-5 flex items-center justify-center p-0"
                            />
                        </div>

                        {sectionsLoading ? (
                            <p className="text-sm text-muted animate-pulse">Updating section registry...</p>
                        ) : sections.length === 0 ? (
                            <div className="text-center py-6">
                                <Icon icon="ph:warning-circle" className="text-3xl text-muted opacity-30 mx-auto mb-2" />
                                <p className="text-xs text-muted">Add a section to get started.</p>
                            </div>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {sections.map((section) => (
                                    <div
                                        key={section.ID}
                                        className="group/item bg-white dark:bg-slate-800 border dark:border-slate-700 pl-3 pr-2 py-2 rounded-xl flex items-center gap-3 hover:border-primary-500 transition-all"
                                    >
                                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                                            {section.Name}
                                        </span>
                                        <div className="flex gap-1">
                                            <button
                                                type="button"
                                                onClick={() => handleEditSection(section)}
                                                className="p-1 text-slate-300 hover:text-primary-500 transition-colors bg-slate-50 dark:bg-slate-700 rounded-md"
                                            >
                                                <Icon icon="heroicons-outline:pencil" className="w-3 h-3" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteSection(section.ID)}
                                                className="p-1 text-slate-300 hover:text-danger-500 transition-colors bg-slate-50 dark:bg-slate-700 rounded-md"
                                            >
                                                <Icon icon="heroicons-outline:x" className="w-3 h-3" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </Modal>

            {/* Subject Assignment Modal */}
            <Modal
                title={`Manage Subjects - ${selectedClass?.Name}`}
                activeModal={isSubjectsOpen}
                onClose={() => setIsSubjectsOpen(false)}
            >
                <div className="space-y-6 py-2">
                    <div>
                        <MultiSelect
                            label="Assign Subjects to this Class"
                            options={allSubjects}
                            value={selectedSubjects}
                            onChange={setSelectedSubjects}
                            placeholder="Search and select subjects..."
                            description="These subjects will be available for all sections of this class."
                        />
                    </div>

                    <div className="pt-4 border-t flex justify-end gap-3">
                        <Button
                            text="Cancel"
                            className="btn-light btn-sm"
                            onClick={() => setIsSubjectsOpen(false)}
                        />
                        <Button
                            text="Save Changes"
                            className="btn-primary btn-sm"
                            onClick={handleSaveSubjects}
                        />
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default ClassesSections;
