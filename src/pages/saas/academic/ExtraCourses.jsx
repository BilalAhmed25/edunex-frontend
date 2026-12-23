import React, { useState, useEffect, useMemo } from "react";
import { get, post, put, del } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import Dropdown from "@/components/ui/Dropdown";
import { Menu } from "@headlessui/react";
import GridSkeleton from "@/components/skeleton/Grid";
import ReportViewer from "@/components/ui/ReportViewer";
import EnrollmentReceipt from "@/components/ui/EnrollmentReceipt";
import { toast } from "@/components/ui/NotificationCenter";

const toDateInputValue = (val) => {
    if (!val) return "";
    const s = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return s.split("T")[0] || "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
};

const formatBatchDate = (val) => {
    const ymd = toDateInputValue(val);
    if (!ymd) return "";
    const [y, m, d] = ymd.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const toMinutes = (t) => {
    if (!t) return null;
    const parts = String(t).slice(0, 5).split(":").map(Number);
    if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return null;
    return parts[0] * 60 + parts[1];
};

const formatTime12 = (t) => {
    const mins = toMinutes(t);
    if (mins === null) return "";
    const h24 = Math.floor(mins / 60);
    const m = mins % 60;
    const period = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(m).padStart(2, "0")} ${period}`;
};

const parseAvailability = (raw) => {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
        return [];
    }
};

const summarizeAvailability = (raw) => {
    const list = parseAvailability(raw);
    if (list.length === 0) return null;
    const ranges = new Set();
    list.forEach((av) => {
        if (av.startTime && av.endTime) {
            ranges.add(`${formatTime12(av.startTime)} – ${formatTime12(av.endTime)}`);
        }
    });
    return Array.from(ranges).slice(0, 3).join(", ");
};

const isTeacherAvailableForBatch = (rawAvailability, startTime, endTime) => {
    const s = toMinutes(startTime);
    const e = toMinutes(endTime);
    if (s === null || e === null || e <= s) return true;
    const slots = parseAvailability(rawAvailability);
    if (slots.length === 0) return true;
    return slots.some((av) => {
        const as = toMinutes(av.startTime);
        const ae = toMinutes(av.endTime);
        return as !== null && ae !== null && s >= as && e <= ae;
    });
};

const COURSE_CARD_THEMES = [
    {
        banner: "from-violet-100 via-purple-100/80 to-indigo-500/85 dark:from-violet-950/80 dark:via-purple-900/60 dark:to-indigo-600/50",
        pill: "bg-violet-200/80 text-violet-800 dark:bg-violet-500/25 dark:text-violet-200",
        icon: "ph:certificate-duotone",
        iconColor: "text-indigo-700/25 dark:text-indigo-200/20",
        chip: "bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30",
    },
    {
        banner: "from-emerald-100 via-teal-100/80 to-teal-500/85 dark:from-emerald-950/80 dark:via-teal-900/60 dark:to-teal-600/50",
        pill: "bg-emerald-200/80 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200",
        icon: "ph:rocket-launch-duotone",
        iconColor: "text-teal-700/25 dark:text-teal-200/20",
        chip: "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    },
    {
        banner: "from-sky-100 via-blue-100/80 to-blue-500/85 dark:from-sky-950/80 dark:via-blue-900/60 dark:to-blue-600/50",
        pill: "bg-sky-200/80 text-sky-800 dark:bg-sky-500/25 dark:text-sky-200",
        icon: "ph:code-duotone",
        iconColor: "text-blue-700/25 dark:text-blue-200/20",
        chip: "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
    },
    {
        banner: "from-rose-100 via-pink-100/80 to-rose-500/80 dark:from-rose-950/80 dark:via-pink-900/60 dark:to-rose-600/50",
        pill: "bg-pink-200/80 text-pink-800 dark:bg-pink-500/25 dark:text-pink-200",
        icon: "ph:paint-brush-duotone",
        iconColor: "text-rose-700/25 dark:text-rose-200/20",
        chip: "bg-pink-50 text-pink-700 border-pink-200/80 dark:bg-pink-500/15 dark:text-pink-300 dark:border-pink-500/30",
    },
    {
        banner: "from-cyan-100 via-teal-100/75 to-cyan-500/85 dark:from-cyan-950/80 dark:via-teal-900/60 dark:to-cyan-600/50",
        pill: "bg-cyan-200/80 text-cyan-800 dark:bg-cyan-500/25 dark:text-cyan-200",
        icon: "ph:medal-duotone",
        iconColor: "text-cyan-700/25 dark:text-cyan-200/20",
        chip: "bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30",
    },
];

const COURSE_CATEGORIES = [
    "Extra-Curricular",
    "Technology & Coding",
    "Arts & Design",
    "Languages",
    "Sports & Fitness",
    "Science & Robotics",
    "Vocational Skills",
    "Other",
];

const COURSE_STATUSES = ["Announced", "Active", "Completed", "Archived"];
const BATCH_STATUSES = ["Upcoming", "Active", "Completed"];
const ENROLLMENT_STATUSES = ["Active", "Completed", "Dropped"];

const BADGE_ICONS = [
    { value: "ph:medal-duotone", label: "Medal" },
    { value: "ph:trophy-duotone", label: "Trophy" },
    { value: "ph:star-duotone", label: "Star" },
    { value: "ph:certificate-duotone", label: "Certificate" },
    { value: "ph:crown-duotone", label: "Crown" },
    { value: "ph:lightning-duotone", label: "Lightning" },
];

const BADGE_COLORS = [
    "#7C3AED",
    "#06B6D4",
    "#10B981",
    "#F59E0B",
    "#EF4444",
    "#EC4899",
];

const statusBadgeStyle = (status) => {
    switch ((status || "").toLowerCase()) {
        case "active":
            return "bg-success-500/15 text-success-600 dark:text-success-400";
        case "announced":
        case "upcoming":
            return "bg-primary-500/15 text-primary-600 dark:text-primary-400";
        case "completed":
            return "bg-secondary-500/15 text-secondary-700 dark:text-secondary-400";
        case "dropped":
        case "archived":
            return "bg-danger-500/15 text-danger-600 dark:text-danger-400";
        default:
            return "bg-slate-500/15 text-slate-600 dark:text-slate-300";
    }
};

const emptyCourseForm = {
    title: "",
    code: "",
    category: "Extra-Curricular",
    duration: "",
    status: "Announced",
    description: "",
};

const emptyBatchForm = {
    batchName: "",
    instructorID: "",
    startDate: "",
    endDate: "",
    startTime: "",
    endTime: "",
    schedule: "",
    capacity: "",
    status: "Upcoming",
};

const emptyBadgeForm = {
    name: "",
    description: "",
    icon: "ph:medal-duotone",
    color: "#7C3AED",
};

const ExtraCourses = () => {
    const [courses, setCourses] = useState([]);
    const [staffList, setStaffList] = useState([]);
    const [studentsList, setStudentsList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");

    // Course Create/Edit Modal
    const [courseModalOpen, setCourseModalOpen] = useState(false);
    const [editingCourse, setEditingCourse] = useState(null);
    const [courseForm, setCourseForm] = useState(emptyCourseForm);
    const [savingCourse, setSavingCourse] = useState(false);

    // Delete Course Confirmation Modal state
    const [deleteCourseTarget, setDeleteCourseTarget] = useState(null);
    const [deleteCourseConfirmText, setDeleteCourseConfirmText] = useState("");
    const [deletingCourse, setDeletingCourse] = useState(false);

    // Separate Preview & Form Modals (No cramped side-by-side preview + edit)
    const [activeCourseId, setActiveCourseId] = useState(null);
    const [batchesModalOpen, setBatchesModalOpen] = useState(false);
    const [batchFormModalOpen, setBatchFormModalOpen] = useState(false);
    const [studentsModalOpen, setStudentsModalOpen] = useState(false);
    const [enrollModalOpen, setEnrollModalOpen] = useState(false);
    const [badgesModalOpen, setBadgesModalOpen] = useState(false);
    const [badgeFormModalOpen, setBadgeFormModalOpen] = useState(false);
    const [returnToPreview, setReturnToPreview] = useState(null); // 'batches' | 'students' | 'badges' | null

    // Batches state
    const [batchForm, setBatchForm] = useState(emptyBatchForm);
    const [editingBatchId, setEditingBatchId] = useState(null);
    const [savingBatch, setSavingBatch] = useState(false);

    // Badges state
    const [badgeForm, setBadgeForm] = useState(emptyBadgeForm);
    const [savingBadge, setSavingBadge] = useState(false);

    // Enrollments state
    const [enrollments, setEnrollments] = useState([]);
    const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
    const [batchFilterId, setBatchFilterId] = useState("");
    const [enrollMode, setEnrollMode] = useState("existing"); // 'existing' | 'new'
    const [enrollBatchId, setEnrollBatchId] = useState("");
    const [enrollStudentId, setEnrollStudentId] = useState("");
    const [eligibleStudents, setEligibleStudents] = useState([]);
    const [eligibleLoading, setEligibleLoading] = useState(false);
    const [excludedStudentsCount, setExcludedStudentsCount] = useState(0);
    const [newStudentForm, setNewStudentForm] = useState({
        firstName: "",
        lastName: "",
        phone: "",
        parentName: "",
        parentPhone: "",
    });
    const [enrolling, setEnrolling] = useState(false);
    const [schoolInfo, setSchoolInfo] = useState(null);
    const [receiptData, setReceiptData] = useState(null);

    const fetchAll = async () => {
        try {
            setLoading(true);
            const [cRes, stfRes, stuRes, schRes] = await Promise.all([
                get("/courses"),
                get("/users/staff").catch(() => ({ data: [] })),
                get("/users/students").catch(() => ({ data: [] })),
                get("/users/school/profile").catch(() => ({ data: null })),
            ]);
            setCourses(Array.isArray(cRes.data) ? cRes.data : []);
            setStaffList(Array.isArray(stfRes.data) ? stfRes.data : []);
            setStudentsList(Array.isArray(stuRes.data) ? stuRes.data : []);
            if (schRes?.data) setSchoolInfo(schRes.data);
        } catch (err) {
            toast.error("Failed to load extra-curricular courses");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAll();
    }, []);

    const activeCourse = useMemo(
        () => courses.find((c) => c.ID === activeCourseId) || null,
        [courses, activeCourseId]
    );

    const fetchEnrollments = async (courseId, batchId = "") => {
        if (!courseId) return;
        try {
            setEnrollmentsLoading(true);
            const url = batchId
                ? `/courses/${courseId}/enrollments?batchId=${batchId}`
                : `/courses/${courseId}/enrollments`;
            const res = await get(url);
            setEnrollments(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            setEnrollments([]);
        } finally {
            setEnrollmentsLoading(false);
        }
    };

    useEffect(() => {
        if (studentsModalOpen && activeCourseId) {
            fetchEnrollments(activeCourseId, batchFilterId);
        }
    }, [studentsModalOpen, activeCourseId, batchFilterId]);

    useEffect(() => {
        if (!enrollModalOpen || !activeCourseId) return;
        let cancelled = false;
        const loadEligible = async () => {
            try {
                setEligibleLoading(true);
                const url = enrollBatchId
                    ? `/courses/${activeCourseId}/eligible-students?batchId=${enrollBatchId}`
                    : `/courses/${activeCourseId}/eligible-students`;
                const res = await get(url);
                if (cancelled) return;
                const list = Array.isArray(res?.data?.eligible) ? res.data.eligible : [];
                setEligibleStudents(list);
                setExcludedStudentsCount(Number(res?.data?.excludedCount || 0));
                setEnrollStudentId((prev) =>
                    prev && list.some((s) => String(s.ID) === String(prev)) ? prev : ""
                );
            } catch (_) {
                if (!cancelled) {
                    setEligibleStudents(studentsList);
                    setExcludedStudentsCount(0);
                }
            } finally {
                if (!cancelled) setEligibleLoading(false);
            }
        };
        loadEligible();
        return () => {
            cancelled = true;
        };
    }, [enrollModalOpen, activeCourseId, enrollBatchId, studentsList]);

    const kpis = useMemo(() => {
        const totalCourses = courses.length;
        const totalBatches = courses.reduce((s, c) => s + Number(c.BatchCount || 0), 0);
        const totalEnrolled = courses.reduce((s, c) => s + Number(c.EnrolledCount || 0), 0);
        const totalBadges = courses.reduce((s, c) => s + Number(c.BadgeCount || 0), 0);
        return { totalCourses, totalBatches, totalEnrolled, totalBadges };
    }, [courses]);

    const filteredCourses = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return courses;
        return courses.filter(
            (c) =>
                (c.Title || "").toLowerCase().includes(q) ||
                (c.Code || "").toLowerCase().includes(q) ||
                (c.Category || "").toLowerCase().includes(q)
        );
    }, [courses, searchQuery]);

    // â”€â”€ Course CRUD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const openCreateCourse = () => {
        setEditingCourse(null);
        setCourseForm(emptyCourseForm);
        setCourseModalOpen(true);
    };

    const openEditCourse = (course) => {
        setEditingCourse(course);
        setCourseForm({
            title: course.Title || "",
            code: course.Code || "",
            category: course.Category || "Extra-Curricular",
            duration: course.Duration || "",
            status: course.Status || "Active",
            description: course.Description || "",
        });
        setCourseModalOpen(true);
    };

    const handleSaveCourse = async (e) => {
        e.preventDefault();
        if (!courseForm.title.trim()) return toast.warning("Course title is required");
        try {
            setSavingCourse(true);
            if (editingCourse) {
                await put(`/courses/${editingCourse.ID}`, courseForm);
                toast.success("Course updated");
            } else {
                await post("/courses", courseForm);
                toast.success("Course announced");
            }
            setCourseModalOpen(false);
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Failed to save course");
        } finally {
            setSavingCourse(false);
        }
    };

    const handleDeleteCourse = (course) => {
        setDeleteCourseTarget(course);
        setDeleteCourseConfirmText("");
    };

    const handleConfirmDeleteCourse = async (e) => {
        e.preventDefault();
        if (!deleteCourseTarget) return;
        const targetTitle = String(deleteCourseTarget.Title || "").replace(/\s+/g, " ").trim();
        const isMatch = deleteCourseConfirmText.replace(/\s+/g, " ").trim().toLowerCase() === targetTitle.toLowerCase();
        if (!isMatch) {
            return toast.error(`Please type "${targetTitle}" to confirm deletion.`);
        }
        try {
            setDeletingCourse(true);
            await del(`/courses/${deleteCourseTarget.ID}`);
            toast.success("Course deleted");
            if (activeCourseId === deleteCourseTarget.ID) {
                setBatchesModalOpen(false);
                setStudentsModalOpen(false);
                setBadgesModalOpen(false);
            }
            setDeleteCourseTarget(null);
            setDeleteCourseConfirmText("");
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Failed to delete course");
        } finally {
            setDeletingCourse(false);
        }
    };

    // Separate Popup Openers
    const openBatchesPreview = (course) => {
        setActiveCourseId(course.ID);
        setStudentsModalOpen(false);
        setBadgesModalOpen(false);
        setBatchesModalOpen(true);
    };

    const openCreateBatch = (course, returnAfter = null) => {
        setActiveCourseId(course.ID);
        setEditingBatchId(null);
        setBatchForm(emptyBatchForm);
        setReturnToPreview(returnAfter);
        setBatchesModalOpen(false);
        setBatchFormModalOpen(true);
    };

    const openEditBatch = (batch) => {
        setEditingBatchId(batch.ID);
        setBatchForm({
            batchName: batch.BatchName || "",
            instructorID: batch.InstructorID ? String(batch.InstructorID) : "",
            startDate: toDateInputValue(batch.StartDate),
            endDate: toDateInputValue(batch.EndDate),
            startTime: batch.StartTime ? String(batch.StartTime).slice(0, 5) : "",
            endTime: batch.EndTime ? String(batch.EndTime).slice(0, 5) : "",
            schedule: batch.Schedule || "",
            capacity: batch.Capacity ?? "",
            status: batch.Status || "Active",
        });
        setReturnToPreview("batches");
        setBatchesModalOpen(false);
        setBatchFormModalOpen(true);
    };

    const closeBatchForm = () => {
        setBatchFormModalOpen(false);
        setEditingBatchId(null);
        setBatchForm(emptyBatchForm);
        if (returnToPreview === "batches") {
            setBatchesModalOpen(true);
        }
        setReturnToPreview(null);
    };

    const openStudentsPreview = (course, initialBatchId = "") => {
        setActiveCourseId(course.ID);
        setBatchFilterId(initialBatchId ? String(initialBatchId) : "");
        setBatchesModalOpen(false);
        setBadgesModalOpen(false);
        setStudentsModalOpen(true);
    };

    const openEnrollStudent = (course, presetBatchId = "", returnAfter = null) => {
        setActiveCourseId(course.ID);
        setEnrollMode("existing");
        setEnrollStudentId("");
        setNewStudentForm({ firstName: "", lastName: "", phone: "", parentName: "", parentPhone: "" });
        setEnrollBatchId(
            presetBatchId
                ? String(presetBatchId)
                : course.Batches?.[0]
                    ? String(course.Batches[0].ID)
                    : ""
        );
        setReturnToPreview(returnAfter);
        setBatchesModalOpen(false);
        setStudentsModalOpen(false);
        setEnrollModalOpen(true);
    };

    const closeEnrollForm = () => {
        setEnrollModalOpen(false);
        if (returnToPreview === "students") {
            setStudentsModalOpen(true);
        } else if (returnToPreview === "batches") {
            setBatchesModalOpen(true);
        }
        setReturnToPreview(null);
    };

    const openBadgesPreview = (course) => {
        setActiveCourseId(course.ID);
        setBatchesModalOpen(false);
        setStudentsModalOpen(false);
        setBadgesModalOpen(true);
    };

    const openCreateBadge = (course, returnAfter = null) => {
        setActiveCourseId(course.ID);
        setBadgeForm(emptyBadgeForm);
        setReturnToPreview(returnAfter);
        setBadgesModalOpen(false);
        setBadgeFormModalOpen(true);
    };

    const closeBadgeForm = () => {
        setBadgeFormModalOpen(false);
        setBadgeForm(emptyBadgeForm);
        if (returnToPreview === "badges") {
            setBadgesModalOpen(true);
        }
        setReturnToPreview(null);
    };

    // Batch CRUD
    const handleSaveBatch = async (e) => {
        e.preventDefault();
        if (!activeCourse || !batchForm.batchName.trim()) {
            return toast.warning("Batch name is required");
        }
        if (batchTimingValidation.error) {
            return toast.error(batchTimingValidation.error);
        }
        try {
            setSavingBatch(true);
            if (editingBatchId) {
                await put(`/courses/batches/${editingBatchId}`, batchForm);
                toast.success("Batch updated");
            } else {
                await post(`/courses/${activeCourse.ID}/batches`, batchForm);
                toast.success("Batch created");
            }
            await fetchAll();
            closeBatchForm();
        } catch (err) {
            toast.error(err.response?.data || "Failed to save batch");
        } finally {
            setSavingBatch(false);
        }
    };

    const handleDeleteBatch = async (batch) => {
        if (!window.confirm(`Delete batch "${batch.BatchName}" and its enrollments?`)) return;
        try {
            await del(`/courses/batches/${batch.ID}`);
            toast.success("Batch deleted");
            fetchAll();
            if (activeCourseId) fetchEnrollments(activeCourseId, batchFilterId);
        } catch (err) {
            toast.error("Failed to delete batch");
        }
    };

    // Badge CRUD
    const handleCreateBadge = async (e) => {
        e.preventDefault();
        if (!activeCourse || !badgeForm.name.trim()) return toast.warning("Badge name is required");
        try {
            setSavingBadge(true);
            await post(`/courses/${activeCourse.ID}/badges`, badgeForm);
            toast.success("Badge created");
            await fetchAll();
            closeBadgeForm();
        } catch (err) {
            toast.error(err.response?.data || "Failed to create badge");
        } finally {
            setSavingBadge(false);
        }
    };

    const handleDeleteBadge = async (badge) => {
        if (!window.confirm(`Delete badge "${badge.Name}"?`)) return;
        try {
            await del(`/courses/badges/${badge.ID}`);
            toast.success("Badge deleted");
            fetchAll();
        } catch (err) {
            toast.error("Failed to delete badge");
        }
    };

    // Enrollments
    const handleEnroll = async (e) => {
        e.preventDefault();
        if (!activeCourse) return;
        if (!enrollBatchId) return toast.warning("Please select a batch");

        try {
            setEnrolling(true);
            const selectedBatch = (activeCourse.Batches || []).find(
                (b) => String(b.ID) === String(enrollBatchId)
            );
            let res = null;
            let fallbackStudent = null;

            if (enrollMode === "existing") {
                if (!enrollStudentId) {
                    setEnrolling(false);
                    return toast.warning("Please select a student");
                }
                fallbackStudent = studentsList.find((s) => String(s.ID) === String(enrollStudentId)) || null;
                res = await post("/courses/enroll", {
                    courseID: activeCourse.ID,
                    batchID: Number(enrollBatchId),
                    studentID: Number(enrollStudentId),
                });
                setEnrollStudentId("");
            } else {
                if (!newStudentForm.firstName.trim()) {
                    setEnrolling(false);
                    return toast.warning("Student first name is required");
                }
                fallbackStudent = {
                    FirstName: newStudentForm.firstName,
                    LastName: newStudentForm.lastName,
                    Phone: newStudentForm.phone,
                    ParentName: newStudentForm.parentName,
                    ParentPhone: newStudentForm.parentPhone,
                };
                res = await post("/courses/enroll", {
                    courseID: activeCourse.ID,
                    batchID: Number(enrollBatchId),
                    newStudent: newStudentForm,
                });
                setNewStudentForm({ firstName: "", lastName: "", phone: "", parentName: "", parentPhone: "" });
            }
            toast.success("Student enrolled in batch");
            await fetchAll();
            await fetchEnrollments(activeCourse.ID, batchFilterId);
            closeEnrollForm();

            const receiptStudent = res?.data?.student || fallbackStudent;
            if (receiptStudent) {
                setReceiptData({
                    student: receiptStudent,
                    courses: [
                        {
                            courseTitle: activeCourse.Title,
                            batchName: selectedBatch?.BatchName || "",
                            startTime: selectedBatch?.StartTime || null,
                            endTime: selectedBatch?.EndTime || null,
                            schedule: selectedBatch?.Schedule || "",
                            status: "Active",
                        },
                    ],
                });
            }
        } catch (err) {
            toast.error(err.response?.data || "Failed to enroll student");
        } finally {
            setEnrolling(false);
        }
    };

    const handleToggleStudentBadge = async (enrollment, badgeId) => {
        const current = Array.isArray(enrollment.AwardedBadgeIDs) ? enrollment.AwardedBadgeIDs : [];
        const exists = current.includes(badgeId);
        const updated = exists ? current.filter((id) => id !== badgeId) : [...current, badgeId];
        try {
            await put(`/courses/enrollments/${enrollment.ID}`, { awardedBadgeIDs: updated });
            setEnrollments((prev) =>
                prev.map((e) => (e.ID === enrollment.ID ? { ...e, AwardedBadgeIDs: updated } : e))
            );
            toast.success(exists ? "Badge removed" : "Badge awarded");
        } catch (err) {
            toast.error("Failed to update badges");
        }
    };

    const handleUpdateEnrollmentStatus = async (enrollment, status) => {
        try {
            await put(`/courses/enrollments/${enrollment.ID}`, { status });
            setEnrollments((prev) =>
                prev.map((e) => (e.ID === enrollment.ID ? { ...e, Status: status } : e))
            );
            fetchAll();
        } catch (err) {
            toast.error("Failed to update status");
        }
    };

    const handleRemoveEnrollment = async (enrollment) => {
        if (!window.confirm(`Remove ${enrollment.FirstName} ${enrollment.LastName} from this batch?`)) return;
        try {
            await del(`/courses/enrollments/${enrollment.ID}`);
            toast.success("Student removed from batch");
            fetchAll();
            fetchEnrollments(activeCourse.ID, batchFilterId);
        } catch (err) {
            toast.error("Failed to remove student");
        }
    };

    const batchTimingValidation = useMemo(() => {
        const hasStart = Boolean(batchForm.startTime);
        const hasEnd = Boolean(batchForm.endTime);
        if (hasStart !== hasEnd) {
            return { error: "Please select both start time and end time." };
        }
        if (hasStart && hasEnd) {
            const s = toMinutes(batchForm.startTime);
            const e = toMinutes(batchForm.endTime);
            if (s === null || e === null || e <= s) {
                return { error: "End time must be after start time." };
            }
            if (batchForm.instructorID) {
                const st = staffList.find((x) => String(x.ID) === String(batchForm.instructorID));
                if (st && !isTeacherAvailableForBatch(st.Availability, batchForm.startTime, batchForm.endTime)) {
                    const name = `${st.FirstName || ""} ${st.LastName || ""}`.trim() || "Selected instructor";
                    const avail = summarizeAvailability(st.Availability);
                    return {
                        error: `${name} is not available during ${formatTime12(batchForm.startTime)} – ${formatTime12(batchForm.endTime)}${avail ? ` (Available: ${avail})` : ""}.`,
                    };
                }
            }
        }
        return { error: null };
    }, [batchForm.startTime, batchForm.endTime, batchForm.instructorID, staffList]);

    const staffOptions = useMemo(() => {
        const hasRange =
            batchForm.startTime &&
            batchForm.endTime &&
            toMinutes(batchForm.endTime) > toMinutes(batchForm.startTime);

        return staffList
            .map((s) => {
                const fullName = `${s.FirstName || ""} ${s.LastName || ""}`.trim() || s.Email || `Staff #${s.ID}`;
                const available = hasRange
                    ? isTeacherAvailableForBatch(s.Availability, batchForm.startTime, batchForm.endTime)
                    : true;
                const availText = summarizeAvailability(s.Availability);
                return {
                    value: String(s.ID),
                    label: !available ? `${fullName} (Unavailable)` : fullName,
                    isDisabled: !available,
                    availText,
                };
            })
            .sort((a, b) => Number(a.isDisabled) - Number(b.isDisabled));
    }, [staffList, batchForm.startTime, batchForm.endTime]);

    const studentOptions = useMemo(
        () =>
            eligibleStudents.map((s) => ({
                value: String(s.ID),
                label: `${s.FirstName || ""} ${s.LastName || ""}`.trim() +
                    (s.ClassName ? ` (${s.ClassName})` : " (Course Only)"),
            })),
        [eligibleStudents]
    );

    return (
        <div className="space-y-4 pb-10">
            <PageHeader
                icon="ph:certificate-duotone"
                title="Training & Courses"
            />

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-xl border border-primary-300/70 dark:border-primary-500/35 bg-gradient-to-br from-primary-200/80 via-primary-100/55 to-primary-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-0">
                                Courses Announced
                            </p>
                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mt-1 mb-0 leading-none">
                                {kpis.totalCourses}
                            </h3>
                        </div>
                        <Icon icon="ph:books-duotone" className="w-10 h-10 text-primary-600/80 dark:text-primary-400 shrink-0" />
                    </div>
                </div>

                <div className="rounded-xl border border-secondary-300/70 dark:border-secondary-500/35 bg-gradient-to-br from-secondary-200/80 via-secondary-100/55 to-secondary-50/40 dark:from-secondary-500/30 dark:via-secondary-500/15 dark:to-[#14161F] p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-0">
                                Total Batches
                            </p>
                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mt-1 mb-0 leading-none">
                                {kpis.totalBatches}
                            </h3>
                        </div>
                        <Icon icon="ph:stack-duotone" className="w-10 h-10 text-secondary-600/80 dark:text-secondary-400 shrink-0" />
                    </div>
                </div>

                <div className="rounded-xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-0">
                                Enrolled Students
                            </p>
                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mt-1 mb-0 leading-none">
                                {kpis.totalEnrolled}
                            </h3>
                        </div>
                        <Icon icon="ph:student-duotone" className="w-10 h-10 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                    </div>
                </div>

                <div className="rounded-xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-0">
                                Course Badges
                            </p>
                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mt-1 mb-0 leading-none">
                                {kpis.totalBadges}
                            </h3>
                        </div>
                        <Icon icon="ph:medal-duotone" className="w-10 h-10 text-amber-600/80 dark:text-amber-400 shrink-0" />
                    </div>
                </div>
            </div>

            {/* Single-Row Search & Announce Course Toolbar */}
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
                        placeholder="Search course, code, or category..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl text-sm bg-white dark:bg-[#14161F] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-primary-500 transition-colors"
                    />
                </div>

                <Button
                    text="Announce Course"
                    icon="ph:plus-bold"
                    className="btn-primary px-4 py-2 rounded-xl text-xs whitespace-nowrap shrink-0"
                    onClick={openCreateCourse}
                />
            </div>

            {/* Courses Card Grid */}
            {loading ? (
                <GridSkeleton count={6} />
            ) : filteredCourses.length === 0 ? (
                <div className="text-center bg-white dark:bg-[#14161F] p-14 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                    <Icon icon="ph:certificate-duotone" className="mx-auto text-5xl text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-base font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        {courses.length === 0 ? "No Extra-Curricular Courses Yet" : "No Matching Courses"}
                    </p>
                    <p className="text-xs text-slate-400 mb-0">
                        {courses.length === 0
                            ? "Announce your first extra-curricular course to create batches and badges."
                            : "Try adjusting your search query."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredCourses.map((course, idx) => {
                        const theme = COURSE_CARD_THEMES[idx % COURSE_CARD_THEMES.length];
                        const batches = Array.isArray(course.Batches) ? course.Batches : [];
                        const badges = Array.isArray(course.Badges) ? course.Badges : [];
                        const enrolledCount = Number(course.EnrolledCount ?? 0);
                        const batchFees = batches
                            .map((b) => Number(b.Fee ?? 0))
                            .filter((n) => !Number.isNaN(n) && n > 0);
                        const minFee = batchFees.length > 0 ? Math.min(...batchFees) : Number(course.Fee || 0);
                        const maxFee = batchFees.length > 0 ? Math.max(...batchFees) : Number(course.Fee || 0);
                        const feeLabel =
                            maxFee > 0
                                ? minFee !== maxFee
                                    ? `PKR ${minFee.toLocaleString()} – ${maxFee.toLocaleString()}`
                                    : `PKR ${maxFee.toLocaleString()}`
                                : "Free";

                        return (
                            <div
                                key={course.ID}
                                className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col"
                            >
                                {/* Gradient Top Banner */}
                                <div className={`relative bg-gradient-to-r ${theme.banner} px-4 pt-4 pb-5 rounded-t-2xl`}>
                                    <div className="pointer-events-none select-none absolute inset-0 overflow-hidden rounded-t-2xl">
                                        <Icon
                                            icon={theme.icon}
                                            className={`absolute -right-2 -bottom-3 text-[88px] ${theme.iconColor}`}
                                        />
                                    </div>

                                    <div className="relative z-30 flex items-start justify-between gap-2">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${theme.pill}`}>
                                            {course.Category || "Extra-Curricular"}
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
                                            classMenuItems="w-[185px] top-[34px] z-50 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F]"
                                        >
                                            <div className="p-1 space-y-0.5">
                                                <Menu.Item>
                                                    {({ active }) => (
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditCourse(course)}
                                                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left ${active ? "bg-slate-100 dark:bg-slate-800 text-primary-600" : "text-slate-700 dark:text-slate-200"
                                                                }`}
                                                        >
                                                            <Icon icon="ph:pencil-simple-bold" className="text-sm" />
                                                            Edit Course
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                                <Menu.Item>
                                                    {({ active }) => (
                                                        <button
                                                            type="button"
                                                            onClick={() => openBatchesPreview(course)}
                                                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left ${active ? "bg-slate-100 dark:bg-slate-800 text-primary-600" : "text-slate-700 dark:text-slate-200"
                                                                }`}
                                                        >
                                                            <Icon icon="ph:stack-bold" className="text-sm" />
                                                            Manage Batches
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                                <Menu.Item>
                                                    {({ active }) => (
                                                        <button
                                                            type="button"
                                                            onClick={() => openStudentsPreview(course)}
                                                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left ${active ? "bg-slate-100 dark:bg-slate-800 text-primary-600" : "text-slate-700 dark:text-slate-200"
                                                                }`}
                                                        >
                                                            <Icon icon="ph:student-bold" className="text-sm" />
                                                            Enrolled Students
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                                <Menu.Item>
                                                    {({ active }) => (
                                                        <button
                                                            type="button"
                                                            onClick={() => openBadgesPreview(course)}
                                                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left ${active ? "bg-slate-100 dark:bg-slate-800 text-primary-600" : "text-slate-700 dark:text-slate-200"
                                                                }`}
                                                        >
                                                            <Icon icon="ph:medal-bold" className="text-sm" />
                                                            Manage Badges
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                                                <Menu.Item>
                                                    {({ active }) => (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteCourse(course)}
                                                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left text-danger-600 dark:text-danger-400 ${active ? "bg-danger-50 dark:bg-danger-500/10" : ""
                                                                }`}
                                                        >
                                                            <Icon icon="ph:trash-bold" className="text-sm" />
                                                            Delete Course
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                            </div>
                                        </Dropdown>
                                    </div>

                                    <h3 className="relative z-10 mt-3 pr-10 text-lg font-bold text-slate-900 dark:text-white leading-snug mb-0">
                                        {course.Title}
                                    </h3>
                                </div>

                                {/* Card Body */}
                                <div className="p-4 flex-1 flex flex-col space-y-3.5">
                                    {/* Duration/Fee & Batches Count Split Row */}
                                    <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-slate-800">
                                        <div className="pr-3 flex items-start gap-2.5 min-w-0">
                                            <Icon icon="ph:clock-duotone" className="text-lg text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                                            <div className="min-w-0">
                                                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                                    Duration &amp; Fee
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                    {course.Duration || "Flexible"} &middot; {feeLabel}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pl-3 flex items-start gap-2.5">
                                            <Icon icon="ph:stack-duotone" className="text-lg text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                                            <div>
                                                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                                    Batches
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    {batches.length}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Batches Chips / Empty Row */}
                                    <div className="min-h-[28px] flex items-center justify-between gap-2 flex-wrap">
                                        {batches.length > 0 ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {batches.slice(0, 5).map((b) => (
                                                    <button
                                                        key={b.ID}
                                                        type="button"
                                                        onClick={() => openBatchesPreview(course)}
                                                        className={`px-2.5 py-0.5 rounded-full border text-xs font-medium transition-opacity hover:opacity-80 ${theme.chip}`}
                                                    >
                                                        {b.BatchName}
                                                    </button>
                                                ))}
                                                {batches.length > 5 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openBatchesPreview(course)}
                                                        className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-primary-600 text-xs font-medium"
                                                    >
                                                        +{batches.length - 5}
                                                    </button>
                                                )}
                                            </div>
                                        ) : (
                                            <>
                                                <span className="inline-flex items-center gap-2.5 text-xs text-slate-400">
                                                    <Icon icon="ph:folders" className="text-lg shrink-0" />
                                                    No batches added
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => openCreateBatch(course)}
                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline shrink-0"
                                                >
                                                    <Icon icon="ph:plus-bold" className="text-xs" />
                                                    Add Batch
                                                </button>
                                            </>
                                        )}
                                    </div>

                                    {/* Badges Row */}
                                    <div className="pt-1 flex items-start justify-between gap-2">
                                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                            <Icon icon="ph:medal-duotone" className="text-lg text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                                            <div className="min-w-0 flex-1">
                                                <button
                                                    type="button"
                                                    onClick={() => badges.length > 0 && openBadgesPreview(course)}
                                                    className={`text-xs font-semibold text-slate-800 dark:text-slate-100 ${badges.length > 0 ? "hover:text-primary-600 cursor-pointer" : "cursor-default"}`}
                                                >
                                                    Badges
                                                </button>
                                                {badges.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {badges.slice(0, 4).map((bg) => (
                                                            <button
                                                                key={bg.ID}
                                                                type="button"
                                                                onClick={() => openBadgesPreview(course)}
                                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-primary-50 hover:text-primary-600 text-xs font-medium transition-colors"
                                                            >
                                                                <Icon icon={bg.Icon || "ph:medal-fill"} className="text-xs text-primary-500" />
                                                                {bg.Name}
                                                            </button>
                                                        ))}
                                                        {badges.length > 4 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => openBadgesPreview(course)}
                                                                className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-primary-600 text-xs font-medium"
                                                            >
                                                                +{badges.length - 4} more
                                                            </button>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="text-xs text-slate-400 mt-0.5">
                                                        No badges assigned
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => openCreateBadge(course)}
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline shrink-0 mt-0.5"
                                        >
                                            <Icon icon="ph:plus-bold" className="text-xs" />
                                            Add Badge
                                        </button>
                                    </div>
                                </div>

                                {/* Card Footer */}
                                <div className="px-4 py-3 rounded-b-2xl border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between gap-2">
                                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                                        <Icon icon="ph:users-three" className="text-sm shrink-0" />
                                        <button
                                            type="button"
                                            onClick={() => openBatchesPreview(course)}
                                            className="hover:text-primary-600 dark:hover:text-primary-400 hover:underline transition-colors"
                                        >
                                            {batches.length} {batches.length === 1 ? "Batch" : "Batches"}
                                        </button>
                                        <span>&middot;</span>
                                        {enrolledCount > 0 ? (
                                            <button
                                                type="button"
                                                onClick={() => openStudentsPreview(course)}
                                                className="font-semibold text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
                                            >
                                                {enrolledCount} {enrolledCount === 1 ? "Student" : "Students"}
                                            </button>
                                        ) : (
                                            <span className="text-slate-400 cursor-default select-none">
                                                0 Students
                                            </span>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => openBatchesPreview(course)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                                    >
                                        <span>Batches</span>
                                        <Icon icon="ph:arrow-right-bold" className="text-xs" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* â”€â”€ Modal 1: Announce / Edit Course â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            <Modal
                activeModal={courseModalOpen}
                onClose={() => setCourseModalOpen(false)}
                title={editingCourse ? "Edit Extra-Curricular Course" : "Announce New Course"}
                className="max-w-3xl"
            >
                <form onSubmit={handleSaveCourse} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <Textinput
                                name="course-title"
                                label="Course Title *"
                                icon="ph:books-duotone"
                                required
                                value={courseForm.title}
                                onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                            />
                        </div>
                        <Textinput
                            name="course-code"
                            label="Course Code (optional)"
                            icon="ph:hash-bold"
                            value={courseForm.code}
                            onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                        />
                        <Select
                            label="Category"
                            icon="ph:tag-duotone"
                            options={COURSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                            value={{ value: courseForm.category, label: courseForm.category }}
                            onChange={(opt) => setCourseForm({ ...courseForm, category: opt?.value || "Extra-Curricular" })}
                            menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                        />
                        <Textinput
                            name="course-duration"
                            label="Duration (e.g. 3 Months, 8 Weeks)"
                            icon="ph:clock-duotone"
                            value={courseForm.duration}
                            onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
                        />
                        <Select
                            label="Status"
                            icon="ph:flag-duotone"
                            options={COURSE_STATUSES.map((s) => ({ value: s, label: s }))}
                            value={{ value: courseForm.status, label: courseForm.status }}
                            onChange={(opt) => setCourseForm({ ...courseForm, status: opt?.value || "Announced" })}
                            menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                        />
                        <div className="sm:col-span-2">
                            <label className="form-label">Description</label>
                            <textarea
                                rows={3}
                                value={courseForm.description}
                                onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                                placeholder="Course overview, syllabus highlights, or eligibility..."
                                className="form-control py-2.5 text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <Button text="Cancel" className="btn-outline-dark" onClick={() => setCourseModalOpen(false)} />
                        <Button
                            type="submit"
                            text={savingCourse ? "Saving..." : editingCourse ? "Save Changes" : "Announce Course"}
                            className="btn-primary"
                            isLoading={savingCourse}
                        />
                    </div>
                </form>
            </Modal>

            {/* Modal 2: Batches Preview Popup */}
            <Modal
                activeModal={batchesModalOpen}
                onClose={() => setBatchesModalOpen(false)}
                title={activeCourse ? `${activeCourse.Title} — Batches` : "Batches"}
                className="max-w-4xl"
            >
                {activeCourse && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="text-xs text-slate-500 mb-0">
                                    {(activeCourse.Batches || []).length}{" "}
                                    {(activeCourse.Batches || []).length === 1 ? "Batch" : "Batches"} •{" "}
                                    {activeCourse.EnrolledCount || 0} Enrolled Students
                                </p>
                            </div>
                            <Button
                                text="Create New Batch"
                                icon="ph:plus-bold"
                                className="btn-primary px-4 py-2 rounded-xl text-xs whitespace-nowrap"
                                onClick={() => openCreateBatch(activeCourse, "batches")}
                            />
                        </div>

                        {(activeCourse.Batches || []).length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
                                No batches created under this course yet.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {activeCourse.Batches.map((b) => (
                                    <div
                                        key={b.ID}
                                        className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                    >
                                        <div className="space-y-1 min-w-0">
                                            <div className="flex items-center gap-2.5 flex-wrap">
                                                <h4 className="text-base font-bold text-slate-900 dark:text-white mb-0">
                                                    {b.BatchName}
                                                </h4>
                                                <Badge
                                                    label={b.Status}
                                                    className={`${statusBadgeStyle(b.Status)} tracking-normal font-semibold`}
                                                />
                                            </div>
                                            {(() => {
                                                const line1 = [];
                                                if (b.InstructorName) {
                                                    line1.push(<span key="inst">Instructor: {b.InstructorName}</span>);
                                                }
                                                if (b.StartDate || b.EndDate) {
                                                    line1.push(
                                                        <span key="dur">
                                                            Duration:{" "}
                                                            <strong>
                                                                {b.StartDate ? formatBatchDate(b.StartDate) : "—"}
                                                                {" – "}
                                                                {b.EndDate ? formatBatchDate(b.EndDate) : "—"}
                                                            </strong>
                                                        </span>
                                                    );
                                                }
                                                const line2 = [];
                                                if (b.StartTime && b.EndTime) {
                                                    line2.push(
                                                        <span key="time">
                                                            Timing:{" "}
                                                            <strong>
                                                                {formatTime12(b.StartTime)} – {formatTime12(b.EndTime)}
                                                            </strong>
                                                        </span>
                                                    );
                                                }
                                                if (b.Schedule) {
                                                    line2.push(<span key="sched">Schedule: {b.Schedule}</span>);
                                                }
                                                return (
                                                    <>
                                                        {line1.length > 0 && (
                                                            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                                                                {line1.map((item, idx) => (
                                                                    <React.Fragment key={item.key}>
                                                                        {idx > 0 && <span className="text-slate-300 dark:text-slate-600">•</span>}
                                                                        {item}
                                                                    </React.Fragment>
                                                                ))}
                                                            </div>
                                                        )}
                                                        {line2.length > 0 && (
                                                            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                                                                {line2.map((item, idx) => (
                                                                    <React.Fragment key={item.key}>
                                                                        {idx > 0 && <span className="text-slate-300 dark:text-slate-600">•</span>}
                                                                        {item}
                                                                    </React.Fragment>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </>
                                                );
                                            })()}
                                            <div className="text-xs text-slate-500">
                                                {Number(b.EnrolledCount || 0) > 0 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => openStudentsPreview(activeCourse, b.ID)}
                                                        className="text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
                                                    >
                                                        Enrolled: <strong>{b.EnrolledCount}</strong>
                                                        {b.Capacity ? ` / ${b.Capacity}` : ""}
                                                    </button>
                                                ) : (
                                                    <span className="cursor-default">
                                                        Enrolled: <strong>0</strong>
                                                        {b.Capacity ? ` / ${b.Capacity}` : ""}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            {String(b.Status || "").toLowerCase() !== "completed" && (
                                                <button
                                                    type="button"
                                                    onClick={() => openEnrollStudent(activeCourse, b.ID, "batches")}
                                                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500/20 transition-colors"
                                                >
                                                    Enroll Student
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => openEditBatch(b)}
                                                title="Edit Batch"
                                                className="p-2 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                            >
                                                <Icon icon="ph:pencil-simple-bold" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteBatch(b)}
                                                title="Delete Batch"
                                                className="p-2 rounded-lg text-slate-500 hover:text-danger-600 hover:bg-danger-500/10 transition-colors"
                                            >
                                                <Icon icon="ph:trash-bold" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* Modal 3: Create / Edit Batch Form Popup */}
            <Modal
                activeModal={batchFormModalOpen}
                onClose={closeBatchForm}
                title={editingBatchId ? "Edit Batch" : `Create New Batch${activeCourse ? ` — ${activeCourse.Title}` : ""}`}
                className="max-w-2xl"
            >
                <form onSubmit={handleSaveBatch} className="space-y-4">
                    <Textinput
                        name="batch-name"
                        label="Batch Name *"
                        icon="ph:stack-duotone"
                        required
                        value={batchForm.batchName}
                        onChange={(e) => setBatchForm({ ...batchForm, batchName: e.target.value })}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Textinput
                            name="batch-start-time"
                            type="time"
                            label="Start Time"
                            icon="ph:clock-duotone"
                            value={batchForm.startTime}
                            onChange={(e) => setBatchForm({ ...batchForm, startTime: e.target.value })}
                        />
                        <Textinput
                            name="batch-end-time"
                            type="time"
                            label="End Time"
                            icon="ph:clock-afternoon-duotone"
                            value={batchForm.endTime}
                            onChange={(e) => setBatchForm({ ...batchForm, endTime: e.target.value })}
                        />
                    </div>
                    <div>
                        <Select
                            label="Instructor (optional)"
                            icon="ph:chalkboard-teacher-duotone"
                            options={staffOptions}
                            value={staffOptions.find((o) => o.value === String(batchForm.instructorID)) || null}
                            onChange={(opt) => setBatchForm({ ...batchForm, instructorID: opt ? opt.value : "" })}
                            isClearable
                            isSearchable
                            menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                            placeholder="Select instructor..."
                        />
                        {batchForm.instructorID && (() => {
                            const sel = staffOptions.find((o) => o.value === String(batchForm.instructorID));
                            return sel?.availText ? (
                                <p className="text-xs text-slate-500 mt-1 pl-1 mb-0">
                                    Available window:{" "}
                                    <strong className="text-slate-700 dark:text-slate-200">{sel.availText}</strong>
                                </p>
                            ) : null;
                        })()}
                    </div>
                    {batchTimingValidation.error && (
                        <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 flex items-start gap-2 text-xs text-red-600 dark:text-red-400">
                            <Icon icon="ph:warning-circle-bold" className="text-sm shrink-0 mt-0.5" />
                            <span>{batchTimingValidation.error}</span>
                        </div>
                    )}
                    <Textinput
                        name="batch-schedule"
                        label="Schedule Notes (e.g. Mon–Wed)"
                        icon="ph:calendar-dots-duotone"
                        value={batchForm.schedule}
                        onChange={(e) => setBatchForm({ ...batchForm, schedule: e.target.value })}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Textinput
                            name="batch-start"
                            type="date"
                            label="Start Date"
                            icon="ph:calendar-plus-duotone"
                            value={batchForm.startDate}
                            onChange={(e) => setBatchForm({ ...batchForm, startDate: e.target.value })}
                        />
                        <Textinput
                            name="batch-end"
                            type="date"
                            label="End Date"
                            icon="ph:calendar-check-duotone"
                            value={batchForm.endDate}
                            onChange={(e) => setBatchForm({ ...batchForm, endDate: e.target.value })}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Textinput
                            name="batch-cap"
                            type="number"
                            label="Max Capacity"
                            icon="ph:users-three-duotone"
                            value={batchForm.capacity}
                            onChange={(e) => setBatchForm({ ...batchForm, capacity: e.target.value })}
                        />
                        <Select
                            label="Status"
                            icon="ph:flag-duotone"
                            options={BATCH_STATUSES.map((s) => ({ value: s, label: s }))}
                            value={{ value: batchForm.status, label: batchForm.status }}
                            onChange={(opt) => setBatchForm({ ...batchForm, status: opt?.value || "Upcoming" })}
                            menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                        />
                    </div>
                    <div className="flex justify-end gap-2.5 pt-2">
                        <Button type="button" text="Cancel" className="btn-light" onClick={closeBatchForm} />
                        <Button
                            type="submit"
                            text={savingBatch ? "Saving..." : editingBatchId ? "Update Batch" : "Create Batch"}
                            className="btn-primary disabled:opacity-50"
                            isLoading={savingBatch}
                            disabled={savingBatch || Boolean(batchTimingValidation.error)}
                        />
                    </div>
                </form>
            </Modal>

            {/* Modal 4: Enrolled Students Preview Popup */}
            <Modal
                activeModal={studentsModalOpen}
                onClose={() => setStudentsModalOpen(false)}
                title={activeCourse ? `${activeCourse.Title} — Enrolled Students` : "Enrolled Students"}
                className="max-w-5xl"
            >
                {activeCourse && (
                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="w-full sm:w-64">
                                <Select
                                    label="Filter by Batch"
                                    icon="ph:stack-duotone"
                                    options={[
                                        { value: "", label: "All Batches" },
                                        ...(activeCourse.Batches || []).map((b) => ({
                                            value: String(b.ID),
                                            label: b.BatchName,
                                        })),
                                    ]}
                                    value={
                                        batchFilterId
                                            ? {
                                                value: batchFilterId,
                                                label:
                                                    (activeCourse.Batches || []).find(
                                                        (b) => String(b.ID) === String(batchFilterId)
                                                    )?.BatchName || "Batch",
                                            }
                                            : { value: "", label: "All Batches" }
                                    }
                                    onChange={(opt) => setBatchFilterId(opt?.value || "")}
                                    menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                />
                            </div>
                            <Button
                                text="Enroll Student"
                                icon="ph:user-plus-bold"
                                className="btn-primary px-4 py-2 rounded-xl text-xs whitespace-nowrap"
                                disabled={(activeCourse.Batches || []).length === 0}
                                onClick={() => openEnrollStudent(activeCourse, batchFilterId, "students")}
                            />
                        </div>

                        {enrollmentsLoading ? (
                            <div className="py-10 text-center text-sm text-slate-500">Loading enrollments...</div>
                        ) : enrollments.length === 0 ? (
                            <div className="py-10 text-center text-sm text-slate-500 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                                No students enrolled yet.
                            </div>
                        ) : (
                            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
                                <table className="min-w-full divide-y divide-slate-200/80 dark:divide-slate-800">
                                    <thead className="bg-slate-50 dark:bg-slate-900/50">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">Student</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">Batch</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">Enrollment Type</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">Award Badges</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">Status</th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {enrollments.map((enr) => (
                                            <tr key={enr.ID}>
                                                <td className="px-4 py-3">
                                                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                        {enr.FirstName} {enr.LastName}
                                                    </div>
                                                    <div className="text-xs text-slate-500">
                                                        {enr.RollNumber ? `Roll #${enr.RollNumber}` : enr.AdmissionNumber}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-200">
                                                    {enr.BatchName}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge
                                                        label={
                                                            enr.ClassName
                                                                ? `${enr.ClassName}${enr.SectionName ? ` (${enr.SectionName})` : ""}`
                                                                : "Course Only"
                                                        }
                                                        className={
                                                            enr.ClassName
                                                                ? "bg-primary-500/12 text-primary-600 dark:text-primary-400"
                                                                : "bg-secondary-500/12 text-secondary-700 dark:text-secondary-400"
                                                        }
                                                    />
                                                </td>
                                                <td className="px-4 py-3">
                                                    {(activeCourse.Badges || []).length === 0 ? (
                                                        <span className="text-xs text-slate-400">No badges created</span>
                                                    ) : (
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {activeCourse.Badges.map((bg) => {
                                                                const awarded = (enr.AwardedBadgeIDs || []).includes(bg.ID);
                                                                return (
                                                                    <button
                                                                        key={bg.ID}
                                                                        type="button"
                                                                        onClick={() => handleToggleStudentBadge(enr, bg.ID)}
                                                                        style={
                                                                            awarded
                                                                                ? { backgroundColor: bg.Color, color: "#fff" }
                                                                                : {}
                                                                        }
                                                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${awarded
                                                                            ? "border-transparent shadow-sm"
                                                                            : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary-400"
                                                                            }`}
                                                                    >
                                                                        <Icon icon={bg.Icon || "ph:medal-duotone"} />
                                                                        {bg.Name}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <select
                                                        value={enr.Status}
                                                        onChange={(e) => handleUpdateEnrollmentStatus(enr, e.target.value)}
                                                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs"
                                                    >
                                                        {ENROLLMENT_STATUSES.map((s) => (
                                                            <option key={s} value={s}>
                                                                {s}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <div className="inline-flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setStudentsModalOpen(false);
                                                                setReceiptData({
                                                                    student: enr,
                                                                    courses: [
                                                                        {
                                                                            courseTitle: activeCourse.Title,
                                                                            batchName: enr.BatchName,
                                                                            startTime: enr.StartTime || null,
                                                                            endTime: enr.EndTime || null,
                                                                            schedule: enr.Schedule || "",
                                                                            status: enr.Status || "Active",
                                                                        },
                                                                    ],
                                                                });
                                                            }}
                                                            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-500/10"
                                                            title="Enrollment Receipt"
                                                        >
                                                            <Icon icon="ph:receipt-bold" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveEnrollment(enr)}
                                                            className="p-1.5 rounded-lg text-slate-400 hover:text-danger-600 hover:bg-danger-500/10"
                                                            title="Unenroll"
                                                        >
                                                            <Icon icon="ph:trash-bold" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* Modal 5: Enroll Student Form Popup */}
            <Modal
                activeModal={enrollModalOpen}
                onClose={closeEnrollForm}
                title={`Enroll Student${activeCourse ? ` — ${activeCourse.Title}` : ""}`}
                className="max-w-2xl"
            >
                {activeCourse && (
                    <form onSubmit={handleEnroll} className="space-y-4">
                        <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
                            <button
                                type="button"
                                onClick={() => setEnrollMode("existing")}
                                className={`px-3 py-1.5 rounded-md text-xs font-semibold ${enrollMode === "existing"
                                    ? "bg-white dark:bg-slate-700 text-primary-600 dark:text-white shadow-sm"
                                    : "text-slate-600 dark:text-slate-400"
                                    }`}
                            >
                                Existing Student
                            </button>
                            <button
                                type="button"
                                onClick={() => setEnrollMode("new")}
                                className={`px-3 py-1.5 rounded-md text-xs font-semibold ${enrollMode === "new"
                                    ? "bg-white dark:bg-slate-700 text-primary-600 dark:text-white shadow-sm"
                                    : "text-slate-600 dark:text-slate-400"
                                    }`}
                            >
                                New Course-Only Student
                            </button>
                        </div>

                        {(activeCourse.Batches || []).length === 0 ? (
                            <p className="text-sm text-amber-600 mb-0">
                                Please create at least one batch before enrolling students.
                            </p>
                        ) : (
                            <>
                                <Select
                                    label="Select Batch *"
                                    icon="ph:stack-duotone"
                                    options={(activeCourse.Batches || []).map((b) => ({
                                        value: String(b.ID),
                                        label: b.BatchName,
                                    }))}
                                    value={
                                        (activeCourse.Batches || [])
                                            .map((b) => ({ value: String(b.ID), label: b.BatchName }))
                                            .find((o) => o.value === String(enrollBatchId)) || null
                                    }
                                    onChange={(opt) => setEnrollBatchId(opt ? opt.value : "")}
                                    menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                    placeholder="Choose batch..."
                                />

                                {enrollMode === "existing" ? (
                                    <div>
                                        <Select
                                            label="Select Student *"
                                            icon="ph:student-duotone"
                                            options={studentOptions}
                                            value={studentOptions.find((o) => o.value === String(enrollStudentId)) || null}
                                            onChange={(opt) => setEnrollStudentId(opt ? opt.value : "")}
                                            isSearchable
                                            isLoading={eligibleLoading}
                                            noOptionsMessage={() =>
                                                eligibleLoading
                                                    ? "Checking eligible students..."
                                                    : "No eligible students available for this batch"
                                            }
                                            menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                            placeholder="Search eligible student by name..."
                                        />
                                        {!eligibleLoading && excludedStudentsCount > 0 && (
                                            <p className="text-xs text-slate-500 mt-1.5 pl-1 mb-0">
                                                Hiding {excludedStudentsCount}{" "}
                                                {excludedStudentsCount === 1 ? "student" : "students"} already enrolled in this course or with conflicting active course timings.
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <Textinput
                                                name="ns-first"
                                                label="First Name *"
                                                icon="ph:user-duotone"
                                                required
                                                value={newStudentForm.firstName}
                                                onChange={(e) =>
                                                    setNewStudentForm({ ...newStudentForm, firstName: e.target.value })
                                                }
                                            />
                                            <Textinput
                                                name="ns-last"
                                                label="Last Name"
                                                icon="ph:user-duotone"
                                                value={newStudentForm.lastName}
                                                onChange={(e) =>
                                                    setNewStudentForm({ ...newStudentForm, lastName: e.target.value })
                                                }
                                            />
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <Textinput
                                                name="ns-phone"
                                                label="Student Phone"
                                                icon="ph:phone-duotone"
                                                value={newStudentForm.phone}
                                                onChange={(e) =>
                                                    setNewStudentForm({ ...newStudentForm, phone: e.target.value })
                                                }
                                            />
                                            <Textinput
                                                name="ns-pname"
                                                label="Parent / Guardian Name"
                                                icon="ph:users-duotone"
                                                value={newStudentForm.parentName}
                                                onChange={(e) =>
                                                    setNewStudentForm({ ...newStudentForm, parentName: e.target.value })
                                                }
                                            />
                                            <Textinput
                                                name="ns-pphone"
                                                label="Parent Phone"
                                                icon="ph:phone-call-duotone"
                                                value={newStudentForm.parentPhone}
                                                onChange={(e) =>
                                                    setNewStudentForm({ ...newStudentForm, parentPhone: e.target.value })
                                                }
                                            />
                                        </div>
                                    </div>
                                )}

                                <div className="flex justify-end gap-2.5 pt-2">
                                    <Button type="button" text="Cancel" className="btn-light" onClick={closeEnrollForm} />
                                    <Button
                                        type="submit"
                                        text={enrolling ? "Enrolling..." : "Enroll Student"}
                                        icon="ph:user-plus-bold"
                                        className="btn-primary"
                                        isLoading={enrolling}
                                    />
                                </div>
                            </>
                        )}
                    </form>
                )}
            </Modal>

            {/* Modal 6: Badges Preview Popup */}
            <Modal
                activeModal={badgesModalOpen}
                onClose={() => setBadgesModalOpen(false)}
                title={activeCourse ? `${activeCourse.Title} — Course Badges` : "Course Badges"}
                className="max-w-3xl"
            >
                {activeCourse && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-slate-500 mb-0">
                                {(activeCourse.Badges || []).length}{" "}
                                {(activeCourse.Badges || []).length === 1 ? "Badge" : "Badges"} configured
                            </p>
                            <Button
                                text="Create Badge"
                                icon="ph:plus-bold"
                                className="btn-primary px-4 py-2 rounded-xl text-xs whitespace-nowrap"
                                onClick={() => openCreateBadge(activeCourse, "badges")}
                            />
                        </div>

                        {(activeCourse.Badges || []).length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
                                No badges created yet.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {activeCourse.Badges.map((bg) => (
                                    <div
                                        key={bg.ID}
                                        className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-3"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div
                                                style={{ backgroundColor: `${bg.Color}20`, color: bg.Color }}
                                                className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0"
                                            >
                                                <Icon icon={bg.Icon || "ph:medal-duotone"} className="text-2xl" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                                    {bg.Name}
                                                </div>
                                                {bg.Description && (
                                                    <div className="text-xs text-slate-500 truncate">
                                                        {bg.Description}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteBadge(bg)}
                                            className="p-2 rounded-lg text-slate-400 hover:text-danger-600 hover:bg-danger-500/10 shrink-0"
                                        >
                                            <Icon icon="ph:trash-bold" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* Modal 7: Create Badge Form Popup */}
            <Modal
                activeModal={badgeFormModalOpen}
                onClose={closeBadgeForm}
                title={`Create Course Badge${activeCourse ? ` — ${activeCourse.Title}` : ""}`}
                className="max-w-xl"
            >
                <form onSubmit={handleCreateBadge} className="space-y-4">
                    <Textinput
                        name="badge-name"
                        label="Badge Name *"
                        icon="ph:medal-duotone"
                        required
                        value={badgeForm.name}
                        onChange={(e) => setBadgeForm({ ...badgeForm, name: e.target.value })}
                    />
                    <Textinput
                        name="badge-desc"
                        label="Criteria / Description"
                        icon="ph:note-duotone"
                        value={badgeForm.description}
                        onChange={(e) => setBadgeForm({ ...badgeForm, description: e.target.value })}
                    />
                    <Select
                        label="Badge Icon"
                        icon={badgeForm.icon || "ph:medal-duotone"}
                        options={BADGE_ICONS}
                        value={BADGE_ICONS.find((i) => i.value === badgeForm.icon) || BADGE_ICONS[0]}
                        onChange={(opt) => setBadgeForm({ ...badgeForm, icon: opt?.value || "ph:medal-duotone" })}
                        menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                    />
                    <div>
                        <label className="form-label">Badge Color</label>
                        <div className="flex items-center gap-2.5">
                            {BADGE_COLORS.map((col) => (
                                <button
                                    key={col}
                                    type="button"
                                    onClick={() => setBadgeForm({ ...badgeForm, color: col })}
                                    style={{ backgroundColor: col }}
                                    className={`h-8 w-8 rounded-full transition-transform ${badgeForm.color === col ? "ring-2 ring-offset-2 ring-slate-800 scale-110" : ""
                                        }`}
                                />
                            ))}
                        </div>
                    </div>
                    <div className="flex justify-end gap-2.5 pt-2">
                        <Button type="button" text="Cancel" className="btn-light" onClick={closeBadgeForm} />
                        <Button
                            type="submit"
                            text={savingBadge ? "Creating..." : "Create Badge"}
                            className="btn-primary"
                            isLoading={savingBadge}
                        />
                    </div>
                </form>
            </Modal>

            {/* Permanently Delete Course Confirmation Modal */}
            <Modal
                title="Permanently Delete Course"
                activeModal={Boolean(deleteCourseTarget)}
                onClose={() => {
                    if (!deletingCourse) {
                        setDeleteCourseTarget(null);
                        setDeleteCourseConfirmText("");
                    }
                }}
                className="max-w-xl"
            >
                {deleteCourseTarget && (() => {
                    const courseTitle = String(deleteCourseTarget.Title || "").replace(/\s+/g, " ").trim();
                    const isMatch = deleteCourseConfirmText.replace(/\s+/g, " ").trim().toLowerCase() === courseTitle.toLowerCase();
                    const batchCount = Array.isArray(deleteCourseTarget.batches) ? deleteCourseTarget.batches.length : (deleteCourseTarget.BatchCount || 0);
                    const enrolledCount = deleteCourseTarget.EnrolledCount || 0;
                    return (
                        <form onSubmit={handleConfirmDeleteCourse} className="space-y-4">
                            <div className="p-3.5 rounded-xl bg-danger-500/10 border border-danger-500/25 flex items-start gap-3">
                                <Icon icon="ph:warning-octagon-duotone" className="text-2xl text-danger-500 shrink-0 mt-0.5" />
                                <div className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
                                    <p className="font-semibold text-danger-600 dark:text-danger-400 mb-0">
                                        This action is permanent and cannot be undone.
                                    </p>
                                    <p className="mb-0 leading-relaxed">
                                        Deleting <strong>{courseTitle}</strong> will permanently erase all of its batches, schedules, badges, fee history, and student enrollments.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
                                <div className="h-11 w-11 rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                                    <Icon icon="ph:certificate-duotone" className="text-2xl" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                        {courseTitle}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                        {deleteCourseTarget.Category || "Extra-Curricular"} &middot; {batchCount} {batchCount === 1 ? "Batch" : "Batches"} &middot; {enrolledCount} {enrolledCount === 1 ? "Student" : "Students"}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <p className="text-xs text-slate-600 dark:text-slate-300 mb-0">
                                    Type <span className="font-semibold text-danger-600 dark:text-danger-400 select-all">{courseTitle}</span> below to confirm:
                                </p>
                                <Textinput
                                    label="Confirm Course Title"
                                    placeholder={courseTitle}
                                    value={deleteCourseConfirmText}
                                    onChange={(e) => setDeleteCourseConfirmText(e.target.value)}
                                    icon="ph:shield-warning-bold"
                                    autoFocus
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                                <Button
                                    type="button"
                                    text="Cancel"
                                    className="btn-light px-6 text-xs"
                                    onClick={() => {
                                        setDeleteCourseTarget(null);
                                        setDeleteCourseConfirmText("");
                                    }}
                                    disabled={deletingCourse}
                                />
                                <Button
                                    type="submit"
                                    text={deletingCourse ? "Deleting..." : "Permanently Delete"}
                                    className="btn-danger px-6 text-xs"
                                    disabled={!isMatch || deletingCourse}
                                    icon="ph:trash-bold"
                                />
                            </div>
                        </form>
                    );
                })()}
            </Modal>

            {/* Enrollment Receipt Viewer */}
            {receiptData && (
                <ReportViewer
                    title={`Enrollment Receipt - ${receiptData.student?.FirstName || ""} ${receiptData.student?.LastName || ""}`.trim()}
                    onClose={() => setReceiptData(null)}
                >
                    <EnrollmentReceipt
                        student={receiptData.student}
                        school={schoolInfo}
                        courses={receiptData.courses}
                    />
                </ReportViewer>
            )}
        </div>
    );
};

export default ExtraCourses;
