import React, { useState, useEffect, useMemo, useCallback } from "react";
import { get, post, put, del } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import Icon from "@/components/ui/Icon";
import { toast } from "@/components/ui/NotificationCenter";

const DAYS = [
    { value: 1, name: "Monday", short: "Mon" },
    { value: 2, name: "Tuesday", short: "Tue" },
    { value: 3, name: "Wednesday", short: "Wed" },
    { value: 4, name: "Thursday", short: "Thu" },
    { value: 5, name: "Friday", short: "Fri" },
    { value: 6, name: "Saturday", short: "Sat" },
    { value: 7, name: "Sunday", short: "Sun" },
];

const DAY_PATTERNS = [
    { label: "Mon–Fri", days: [1, 2, 3, 4, 5] },
    { label: "Mon / Wed / Fri", days: [1, 3, 5] },
    { label: "Tue / Thu / Sat", days: [2, 4, 6] },
    { label: "Sat & Sun", days: [6, 7] },
];

const ACCENT_THEMES = [
    {
        bar: "border-l-violet-500",
        card: "bg-violet-50/70 dark:bg-violet-500/10 border-violet-200/80 dark:border-violet-500/30",
        pill: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
    },
    {
        bar: "border-l-emerald-500",
        card: "bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/30",
        pill: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
    },
    {
        bar: "border-l-sky-500",
        card: "bg-sky-50/70 dark:bg-sky-500/10 border-sky-200/80 dark:border-sky-500/30",
        pill: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
    },
    {
        bar: "border-l-rose-500",
        card: "bg-rose-50/70 dark:bg-rose-500/10 border-rose-200/80 dark:border-rose-500/30",
        pill: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
    },
    {
        bar: "border-l-amber-500",
        card: "bg-amber-50/70 dark:bg-amber-500/10 border-amber-200/80 dark:border-amber-500/30",
        pill: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
    },
];

const toMinutes = (t) => {
    if (!t) return null;
    const parts = String(t).slice(0, 5).split(":").map(Number);
    if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return null;
    return parts[0] * 60 + parts[1];
};

const formatTime12 = (t) => {
    const mins = toMinutes(t);
    if (mins === null) return "--:--";
    const h24 = Math.floor(mins / 60);
    const m = mins % 60;
    const period = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(m).padStart(2, "0")} ${period}`;
};

const formatDuration = (start, end) => {
    const s = toMinutes(start);
    const e = toMinutes(end);
    if (s === null || e === null || e <= s) return null;
    const diff = e - s;
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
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

const summarizeAvailabilityTime = (raw) => {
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

const InstructorChip = ({ staff, fallbackName }) => {
    const name = staff
        ? `${staff.FirstName || ""} ${staff.LastName || ""}`.trim()
        : fallbackName || "";
    if (!name) return null;

    return (
        <div className="flex items-center gap-1.5 min-w-0">
            <div className="h-5 w-5 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                {staff?.Photo ? (
                    <img
                        src={staff.Photo}
                        alt={name}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <Icon icon="ph:user-bold" className="w-3 h-3" />
                )}
            </div>
            <span className="text-xs text-slate-600 dark:text-slate-300 truncate">
                {name}
            </span>
        </div>
    );
};

const emptySessionForm = {
    courseID: "",
    batchID: "",
    instructorID: "",
    days: [1, 3, 5],
    startTime: "15:00",
    endTime: "16:00",
    room: "",
    topic: "",
};

const CourseTimetable = () => {
    const [courses, setCourses] = useState([]);
    const [schedules, setSchedules] = useState([]);
    const [academicEntries, setAcademicEntries] = useState([]);
    const [staffList, setStaffList] = useState([]);
    const [loading, setLoading] = useState(true);

    // View & Filters
    const [viewMode, setViewMode] = useState("grid"); // 'grid' | 'timeline'
    const [filterCourse, setFilterCourse] = useState(null);
    const [filterInstructor, setFilterInstructor] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [timelineDay, setTimelineDay] = useState("all");

    // Drag & Drop state
    const [draggingSession, setDraggingSession] = useState(null);
    const [hoverCellKey, setHoverCellKey] = useState(null);

    // Add / Edit Modal
    const [modalOpen, setModalOpen] = useState(false);
    const [editingSession, setEditingSession] = useState(null);
    const [sessionForm, setSessionForm] = useState(emptySessionForm);
    const [saving, setSaving] = useState(false);

    // Delete Confirmation Modal
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchAll = useCallback(async () => {
        try {
            setLoading(true);
            const [coursesRes, schedulesRes, staffRes, acadRes] = await Promise.all([
                get("/courses"),
                get("/courses/schedules"),
                get("/users/staff"),
                get("/academic/timetable").catch(() => ({ data: [] })),
            ]);
            setCourses(Array.isArray(coursesRes?.data) ? coursesRes.data : []);
            setSchedules(Array.isArray(schedulesRes?.data) ? schedulesRes.data : []);
            setStaffList(Array.isArray(staffRes?.data) ? staffRes.data : []);
            setAcademicEntries(Array.isArray(acadRes?.data) ? acadRes.data : []);
        } catch (err) {
            toast.error("Failed to load extra course schedules");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    // Theme lookup per CourseID
    const courseThemeMap = useMemo(() => {
        const map = new Map();
        courses.forEach((c, idx) => {
            map.set(c.ID, ACCENT_THEMES[idx % ACCENT_THEMES.length]);
        });
        return map;
    }, [courses]);

    // Flatten active/upcoming (non-completed, non-archived) batches for the Weekly Grid rows
    const allBatches = useMemo(() => {
        const rows = [];
        courses.forEach((course) => {
            if (course.Status === "Archived") return;
            (course.Batches || []).forEach((b) => {
                if (String(b.Status || "").toLowerCase() === "completed") return;
                rows.push({
                    ...b,
                    CourseID: course.ID,
                    CourseTitle: course.Title,
                    CourseCategory: course.Category,
                    CourseStatus: course.Status,
                });
            });
        });
        return rows;
    }, [courses]);

    const staffMap = useMemo(() => {
        const map = new Map();
        staffList.forEach((s) => map.set(Number(s.ID), s));
        return map;
    }, [staffList]);

    const courseOptions = useMemo(
        () =>
            courses
                .filter((c) => c.Status !== "Archived")
                .map((c) => ({ value: c.ID, label: c.Title })),
        [courses]
    );

    const instructorOptions = useMemo(
        () =>
            staffList.map((s) => ({
                value: s.ID,
                label: `${s.FirstName || ""} ${s.LastName || ""}`.trim(),
            })),
        [staffList]
    );

    const modalInstructorOptions = useMemo(() => {
        const targetCourseId = sessionForm.courseID ? Number(sessionForm.courseID) : null;
        return staffList
            .filter((s) => {
                const courseIds = Array.isArray(s.CourseIDs) ? s.CourseIDs.map(Number) : [];
                if (courseIds.length === 0) return false;
                if (targetCourseId && !courseIds.includes(targetCourseId)) return false;
                return true;
            })
            .map((s) => ({
                value: s.ID,
                label: `${s.FirstName || ""} ${s.LastName || ""}`.trim(),
            }));
    }, [staffList, sessionForm.courseID]);

    const selectedCourseBatches = useMemo(() => {
        const c = courses.find((x) => Number(x.ID) === Number(sessionForm.courseID));
        return (c?.Batches || [])
            .filter((b) => String(b.Status || "").toLowerCase() !== "completed")
            .map((b) => ({
                value: b.ID,
                label: b.BatchName,
                instructorID: b.InstructorID,
                startTime: b.StartTime,
                endTime: b.EndTime,
            }));
    }, [courses, sessionForm.courseID]);

    // Filter schedules & batches
    const filteredSchedules = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return schedules.filter((s) => {
            if (String(s.BatchStatus || "").toLowerCase() === "completed") return false;
            if (filterCourse && Number(s.CourseID) !== Number(filterCourse.value)) return false;
            if (filterInstructor && Number(s.InstructorID) !== Number(filterInstructor.value)) return false;
            if (q) {
                const hay = `${s.CourseTitle || ""} ${s.BatchName || ""} ${s.InstructorName || ""} ${s.Room || ""} ${s.Topic || ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [schedules, filterCourse, filterInstructor, searchQuery]);

    const visibleBatches = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return allBatches.filter((b) => {
            if (filterCourse && Number(b.CourseID) !== Number(filterCourse.value)) return false;
            if (filterInstructor) {
                const hasMatch =
                    Number(b.InstructorID) === Number(filterInstructor.value) ||
                    schedules.some(
                        (s) =>
                            Number(s.BatchID) === Number(b.ID) &&
                            Number(s.InstructorID) === Number(filterInstructor.value)
                    );
                if (!hasMatch) return false;
            }
            if (q) {
                const batchSessions = schedules.filter((s) => Number(s.BatchID) === Number(b.ID));
                const hay = `${b.CourseTitle} ${b.BatchName} ${b.InstructorName || ""} ${batchSessions
                    .map((s) => `${s.InstructorName || ""} ${s.Room || ""} ${s.Topic || ""}`)
                    .join(" ")}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [allBatches, filterCourse, filterInstructor, searchQuery, schedules]);

    // Cell map: `${batchID}:${dayValue}` -> Session[]
    const cellSessionsMap = useMemo(() => {
        const map = new Map();
        filteredSchedules.forEach((s) => {
            const key = `${s.BatchID}:${s.DayOfWeek}`;
            if (!map.has(key)) map.set(key, []);
            map.get(key).push(s);
        });
        map.forEach((arr) => arr.sort((a, b) => (toMinutes(a.StartTime) || 0) - (toMinutes(b.StartTime) || 0)));
        return map;
    }, [filteredSchedules]);

    // Session count per day (for headers & timeline pills)
    const dayCountMap = useMemo(() => {
        const counts = {};
        DAYS.forEach((d) => (counts[d.value] = 0));
        filteredSchedules.forEach((s) => {
            counts[s.DayOfWeek] = (counts[s.DayOfWeek] || 0) + 1;
        });
        return counts;
    }, [filteredSchedules]);

    // Client-side conflict evaluator (mirrors backend rules)
    const evaluatePlacement = useCallback(
        ({ batchID, instructorID, dayOfWeek, startTime, endTime, room, excludeId = null }) => {
            const s = toMinutes(startTime);
            const e = toMinutes(endTime);
            if (s === null || e === null || e <= s) {
                return { ok: false, short: "Invalid time", reason: "End time must be after start time." };
            }
            const dayNum = Number(dayOfWeek);
            const dayName = DAYS.find((d) => d.value === dayNum)?.name || `Day ${dayNum}`;

            // 1. Batch overlap
            const batchClash = schedules.find((x) => {
                if (excludeId && Number(x.ID) === Number(excludeId)) return false;
                if (Number(x.BatchID) !== Number(batchID) || Number(x.DayOfWeek) !== dayNum) return false;
                const xs = toMinutes(x.StartTime);
                const xe = toMinutes(x.EndTime);
                return xs !== null && xe !== null && s < xe && xs < e;
            });
            if (batchClash) {
                return {
                    ok: false,
                    short: "Batch clash",
                    reason: `Batch already scheduled on ${dayName} (${formatTime12(batchClash.StartTime)} – ${formatTime12(batchClash.EndTime)}).`,
                };
            }

            // 2. Instructor checks
            if (instructorID) {
                const inst = staffMap.get(Number(instructorID));
                const instName = inst ? `${inst.FirstName} ${inst.LastName}`.trim() : "Instructor";

                // Assigned course check
                if (inst) {
                    const batchObj = allBatches.find((b) => Number(b.ID) === Number(batchID));
                    const targetCourseId = batchObj ? Number(batchObj.CourseID) : Number(sessionForm.courseID || 0);
                    if (targetCourseId) {
                        const assignedCourseIds = Array.isArray(inst.CourseIDs) ? inst.CourseIDs.map(Number) : [];
                        if (!assignedCourseIds.includes(targetCourseId)) {
                            return {
                                ok: false,
                                short: "Course mismatch",
                                reason: `${instName} is not assigned to teach this course. Map the course in Staff Management first.`,
                            };
                        }
                    }
                }

                // Time-only availability check
                if (inst) {
                    const avList = parseAvailability(inst.Availability);
                    if (avList.length > 0) {
                        const fits = avList.some((av) => {
                            const as = toMinutes(av.startTime);
                            const ae = toMinutes(av.endTime);
                            return as !== null && ae !== null && s >= as && e <= ae;
                        });
                        if (!fits) {
                            return {
                                ok: false,
                                short: "Off hours",
                                reason: `${instName} is outside available time (${summarizeAvailabilityTime(inst.Availability)}).`,
                            };
                        }
                    }
                }

                // Course schedule overlap
                const instClash = schedules.find((x) => {
                    if (excludeId && Number(x.ID) === Number(excludeId)) return false;
                    if (Number(x.InstructorID) !== Number(instructorID) || Number(x.DayOfWeek) !== dayNum) return false;
                    const xs = toMinutes(x.StartTime);
                    const xe = toMinutes(x.EndTime);
                    return xs !== null && xe !== null && s < xe && xs < e;
                });
                if (instClash) {
                    return {
                        ok: false,
                        short: "Teacher busy",
                        reason: `${instName} teaches ${instClash.CourseTitle} (${instClash.BatchName}) on ${dayName} (${formatTime12(instClash.StartTime)} – ${formatTime12(instClash.EndTime)}).`,
                    };
                }

                // Regular Academic Timetable overlap
                const acadClash = academicEntries.find((x) => {
                    if (Number(x.StaffID) !== Number(instructorID) || Number(x.DayOfWeek) !== dayNum) return false;
                    const xs = toMinutes(x.StartTime);
                    const xe = toMinutes(x.EndTime);
                    return xs !== null && xe !== null && s < xe && xs < e;
                });
                if (acadClash) {
                    return {
                        ok: false,
                        short: "Academic clash",
                        reason: `${instName} has an academic class (${acadClash.ClassName || "Class"}) on ${dayName} (${formatTime12(acadClash.StartTime)} – ${formatTime12(acadClash.EndTime)}).`,
                    };
                }
            }

            // 3. Room overlap
            if (room && room.trim()) {
                const cleanRoom = room.trim().toLowerCase();
                const roomClash = schedules.find((x) => {
                    if (excludeId && Number(x.ID) === Number(excludeId)) return false;
                    if (!x.Room || x.Room.trim().toLowerCase() !== cleanRoom || Number(x.DayOfWeek) !== dayNum) return false;
                    const xs = toMinutes(x.StartTime);
                    const xe = toMinutes(x.EndTime);
                    return xs !== null && xe !== null && s < xe && xs < e;
                });
                if (roomClash) {
                    return {
                        ok: false,
                        short: "Room booked",
                        reason: `Room "${room.trim()}" is booked for ${roomClash.CourseTitle} (${roomClash.BatchName}) on ${dayName}.`,
                    };
                }
            }

            return { ok: true };
        },
        [schedules, staffMap, academicEntries]
    );

    // Live conflict check for Add/Edit modal
    const modalConflicts = useMemo(() => {
        if (!modalOpen || !sessionForm.batchID || !sessionForm.startTime || !sessionForm.endTime) return [];
        const daysToCheck = editingSession ? [sessionForm.days[0]] : sessionForm.days;
        const issues = [];
        for (const d of daysToCheck) {
            if (!d) continue;
            const res = evaluatePlacement({
                batchID: sessionForm.batchID,
                instructorID: sessionForm.instructorID || null,
                dayOfWeek: d,
                startTime: sessionForm.startTime,
                endTime: sessionForm.endTime,
                room: sessionForm.room,
                excludeId: editingSession?.ID || null,
            });
            if (!res.ok) issues.push(res.reason);
        }
        return issues;
    }, [modalOpen, sessionForm, editingSession, evaluatePlacement]);

    // Open Add modal (optionally prefilled with batch + day)
    const openAddModal = (batch = null, dayValue = null) => {
        setEditingSession(null);
        setSessionForm({
            courseID: batch ? batch.CourseID : filterCourse?.value || "",
            batchID: batch ? batch.ID : "",
            instructorID: batch?.InstructorID || "",
            days: dayValue ? [dayValue] : [1, 3, 5],
            startTime: batch?.StartTime ? String(batch.StartTime).slice(0, 5) : "15:00",
            endTime: batch?.EndTime ? String(batch.EndTime).slice(0, 5) : "16:00",
            room: "",
            topic: "",
        });
        setModalOpen(true);
    };

    const openEditModal = (session) => {
        setEditingSession(session);
        setSessionForm({
            courseID: session.CourseID,
            batchID: session.BatchID,
            instructorID: session.InstructorID || "",
            days: [Number(session.DayOfWeek)],
            startTime: String(session.StartTime || "").slice(0, 5),
            endTime: String(session.EndTime || "").slice(0, 5),
            room: session.Room || "",
            topic: session.Topic || "",
        });
        setModalOpen(true);
    };

    const handleSaveSession = async (e) => {
        e.preventDefault();
        if (!sessionForm.courseID || !sessionForm.batchID) {
            return toast.error("Please select a course and batch");
        }
        if (!sessionForm.days || sessionForm.days.length === 0) {
            return toast.error("Please select at least one day of the week");
        }
        if (modalConflicts.length > 0) {
            return toast.error(modalConflicts[0]);
        }

        try {
            setSaving(true);
            if (editingSession) {
                await put(`/courses/schedules/${editingSession.ID}`, {
                    courseID: Number(sessionForm.courseID),
                    batchID: Number(sessionForm.batchID),
                    instructorID: sessionForm.instructorID ? Number(sessionForm.instructorID) : null,
                    dayOfWeek: Number(sessionForm.days[0]),
                    startTime: sessionForm.startTime,
                    endTime: sessionForm.endTime,
                    room: sessionForm.room,
                    topic: sessionForm.topic,
                });
                toast.success("Course session updated");
            } else {
                const res = await post("/courses/schedules", {
                    courseID: Number(sessionForm.courseID),
                    batchID: Number(sessionForm.batchID),
                    instructorID: sessionForm.instructorID ? Number(sessionForm.instructorID) : null,
                    days: sessionForm.days,
                    startTime: sessionForm.startTime,
                    endTime: sessionForm.endTime,
                    room: sessionForm.room,
                    topic: sessionForm.topic,
                });
                toast.success(res?.data?.message || "Course sessions scheduled");
            }
            setModalOpen(false);
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Failed to save session");
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setDeleting(true);
            if (deleteTarget.type === "batch") {
                await del(`/courses/schedules/batch/${deleteTarget.id}`);
                toast.success("Batch schedule cleared");
            } else {
                await del(`/courses/schedules/${deleteTarget.id}`);
                toast.success("Session deleted");
            }
            setDeleteTarget(null);
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Delete failed");
        } finally {
            setDeleting(false);
        }
    };

    // Drag & Drop handlers (move session to another day on same batch)
    const handleDropOnCell = async (batch, targetDay) => {
        setHoverCellKey(null);
        if (!draggingSession) return;
        const moving = draggingSession;
        setDraggingSession(null);

        if (Number(moving.BatchID) !== Number(batch.ID)) {
            return toast.warning("Drag a session horizontally across days within the same batch");
        }
        if (Number(moving.DayOfWeek) === Number(targetDay)) return;

        const check = evaluatePlacement({
            batchID: moving.BatchID,
            instructorID: moving.InstructorID,
            dayOfWeek: targetDay,
            startTime: moving.StartTime,
            endTime: moving.EndTime,
            room: moving.Room,
            excludeId: moving.ID,
        });
        if (!check.ok) {
            return toast.error(check.reason);
        }

        try {
            await put(`/courses/schedules/${moving.ID}`, {
                dayOfWeek: Number(targetDay),
            });
            const dName = DAYS.find((d) => d.value === Number(targetDay))?.name;
            toast.success(`Moved session to ${dName}`);
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Failed to move session");
        }
    };

    const selectedInstructorAvailText = useMemo(() => {
        if (!sessionForm.instructorID) return null;
        const st = staffMap.get(Number(sessionForm.instructorID));
        return st ? summarizeAvailabilityTime(st.Availability) : null;
    }, [sessionForm.instructorID, staffMap]);

    // Timeline grouped sessions
    const timelineGroups = useMemo(() => {
        const list =
            timelineDay === "all"
                ? filteredSchedules
                : filteredSchedules.filter((s) => Number(s.DayOfWeek) === Number(timelineDay));
        return DAYS.map((d) => ({
            ...d,
            sessions: list
                .filter((s) => Number(s.DayOfWeek) === d.value)
                .sort((a, b) => (toMinutes(a.StartTime) || 0) - (toMinutes(b.StartTime) || 0)),
        })).filter((g) => timelineDay !== "all" || g.sessions.length > 0);
    }, [filteredSchedules, timelineDay]);

    return (
        <div className="space-y-4 pb-10">
            <PageHeader
                icon="ph:calendar-dots-duotone"
                title="Course Datesheet & Schedule"
                description="Flexible weekly scheduling for extra-curricular course batches — full week, alternate days, or weekends."
            />

            {/* Filter & Action Toolbar */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
                <Select
                    label="Filter by Course"
                    options={courseOptions}
                    value={filterCourse}
                    onChange={setFilterCourse}
                    isClearable
                    placeholder="All Courses"
                    icon="ph:certificate-bold"
                />
                <Select
                    label="Filter by Instructor"
                    options={instructorOptions}
                    value={filterInstructor}
                    onChange={setFilterInstructor}
                    isClearable
                    placeholder="All Instructors"
                    icon="ph:chalkboard-teacher-bold"
                />
                <Textinput
                    label="Search"
                    placeholder="Batch, room, topic..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    icon="ph:magnifying-glass-bold"
                />
                <div className="flex items-center justify-between lg:justify-end gap-2">
                    <div className="inline-flex items-center p-1 h-[48px] rounded-[10px] bg-white dark:bg-[#111111] border border-[#e1e9f1] dark:border-[#2f3336] shrink-0">
                        <button
                            type="button"
                            onClick={() => setViewMode("grid")}
                            className={`h-full px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                                viewMode === "grid"
                                    ? "bg-primary-600 text-white shadow-sm"
                                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                            }`}
                        >
                            <Icon icon="ph:grid-four-bold" className="text-sm" />
                            Grid
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("timeline")}
                            className={`h-full px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                                viewMode === "timeline"
                                    ? "bg-primary-600 text-white shadow-sm"
                                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                            }`}
                        >
                            <Icon icon="ph:list-bullets-bold" className="text-sm" />
                            By Day
                        </button>
                    </div>

                    <Button
                        text="Add Session"
                        icon="ph:plus-bold"
                        className="btn-primary h-[48px] rounded-[10px] whitespace-nowrap"
                        onClick={() => openAddModal()}
                    />
                </div>
            </div>

            {/* Content Area */}
            {loading ? (
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-400">
                    Loading extra course schedules...
                </div>
            ) : allBatches.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-10 text-center space-y-2">
                    <Icon icon="ph:calendar-blank-duotone" className="text-5xl text-slate-300 dark:text-slate-600 mx-auto" />
                    <h3 className="text-base font-bold text-slate-700 dark:text-slate-200 mb-0">
                        No Course Batches Available
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-0">
                        Create a course and at least one batch in Training &amp; Courses first to schedule its weekly sessions here.
                    </p>
                </div>
            ) : viewMode === "grid" ? (
                /* ── WEEKLY MATRIX VIEW (Batches × Mon–Sun) ── */
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse min-w-[1020px]">
                            <thead>
                                <tr className="bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800">
                                    <th className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-900 text-left px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 border-r border-slate-200/80 dark:border-slate-800 w-64 min-w-[230px]">
                                        Course &amp; Batch
                                    </th>
                                    {DAYS.map((day) => (
                                        <th
                                            key={day.value}
                                            className="px-3 py-3 text-left text-xs font-bold text-slate-700 dark:text-slate-200 min-w-[140px]"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span>{day.name}</span>
                                                <span className="px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                    {dayCountMap[day.value] || 0}
                                                </span>
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                                {visibleBatches.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="p-8 text-center text-sm text-slate-400">
                                            No batches match the active filters.
                                        </td>
                                    </tr>
                                ) : (
                                    visibleBatches.map((batch) => {
                                        const theme = courseThemeMap.get(batch.CourseID) || ACCENT_THEMES[0];
                                        const batchDayCount = DAYS.filter(
                                            (d) => (cellSessionsMap.get(`${batch.ID}:${d.value}`) || []).length > 0
                                        ).length;

                                        return (
                                            <tr key={batch.ID} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/20">
                                                {/* Sticky Course & Batch Column */}
                                                <td className="sticky left-0 z-10 bg-white dark:bg-[#14161F] px-3.5 py-3 border-r border-slate-200/80 dark:border-slate-800 align-top">
                                                    <div className="space-y-1.5">
                                                        <div className="flex items-start justify-between gap-1.5">
                                                            <div className="min-w-0">
                                                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                                                    {batch.CourseTitle}
                                                                </div>
                                                                <div className="text-xs font-semibold text-primary-600 dark:text-primary-400 truncate">
                                                                    {batch.BatchName}
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-0.5 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openAddModal(batch)}
                                                                    title="Schedule multiple days for this batch"
                                                                    className="p-1 rounded-md text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-colors"
                                                                >
                                                                    <Icon icon="ph:calendar-plus-bold" className="text-sm" />
                                                                </button>
                                                                {batchDayCount > 0 && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setDeleteTarget({
                                                                                type: "batch",
                                                                                id: batch.ID,
                                                                                label: `${batch.CourseTitle} (${batch.BatchName})`,
                                                                            })
                                                                        }
                                                                        title="Clear all sessions for this batch"
                                                                        className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                                                                    >
                                                                        <Icon icon="ph:trash-bold" className="text-xs" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <div className="pt-0.5">
                                                            <span
                                                                className={`text-xs font-semibold ${
                                                                    batchDayCount === 0
                                                                        ? "text-amber-500 dark:text-amber-400"
                                                                        : "text-emerald-600 dark:text-emerald-400"
                                                                }`}
                                                            >
                                                                {batchDayCount === 0
                                                                    ? "Unscheduled"
                                                                    : `${batchDayCount} ${batchDayCount === 1 ? "day" : "days"}/wk`}
                                                            </span>
                                                        </div>

                                                        {(batch.InstructorID || batch.InstructorName) && (
                                                            <div className="pt-0.5">
                                                                <InstructorChip
                                                                    staff={staffMap.get(Number(batch.InstructorID))}
                                                                    fallbackName={batch.InstructorName}
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Day Cells */}
                                                {DAYS.map((day) => {
                                                    const cellKey = `${batch.ID}:${day.value}`;
                                                    const cellSessions = cellSessionsMap.get(cellKey) || [];
                                                    const isHover = hoverCellKey === cellKey;

                                                    let dragCheck = null;
                                                    if (
                                                        draggingSession &&
                                                        Number(draggingSession.BatchID) === Number(batch.ID) &&
                                                        Number(draggingSession.DayOfWeek) !== day.value
                                                    ) {
                                                        dragCheck = evaluatePlacement({
                                                            batchID: draggingSession.BatchID,
                                                            instructorID: draggingSession.InstructorID,
                                                            dayOfWeek: day.value,
                                                            startTime: draggingSession.StartTime,
                                                            endTime: draggingSession.EndTime,
                                                            room: draggingSession.Room,
                                                            excludeId: draggingSession.ID,
                                                        });
                                                    }

                                                    return (
                                                        <td
                                                            key={day.value}
                                                            onDragOver={(e) => {
                                                                if (draggingSession && Number(draggingSession.BatchID) === Number(batch.ID)) {
                                                                    e.preventDefault();
                                                                    if (hoverCellKey !== cellKey) setHoverCellKey(cellKey);
                                                                }
                                                            }}
                                                            onDragLeave={() => {
                                                                if (hoverCellKey === cellKey) setHoverCellKey(null);
                                                            }}
                                                            onDrop={(e) => {
                                                                e.preventDefault();
                                                                handleDropOnCell(batch, day.value);
                                                            }}
                                                            className={`p-2 h-px align-top border-l border-slate-100 dark:border-slate-800/80 transition-colors ${
                                                                dragCheck
                                                                    ? dragCheck.ok
                                                                        ? isHover
                                                                            ? "bg-emerald-100/70 dark:bg-emerald-500/20"
                                                                            : "bg-emerald-50/40 dark:bg-emerald-500/5"
                                                                        : "bg-red-50/60 dark:bg-red-500/10"
                                                                    : ""
                                                            }`}
                                                        >
                                                            <div className="h-full space-y-2 min-h-[72px] flex flex-col">
                                                                {cellSessions.map((session) => (
                                                                    <div
                                                                        key={session.ID}
                                                                        draggable
                                                                        onDragStart={() => setDraggingSession(session)}
                                                                        onDragEnd={() => {
                                                                            setDraggingSession(null);
                                                                            setHoverCellKey(null);
                                                                        }}
                                                                        onClick={() => openEditModal(session)}
                                                                        className="group/card relative flex-1 flex flex-col justify-between p-1.5 cursor-grab active:cursor-grabbing transition-all"
                                                                    >
                                                                        <div>
                                                                            <div className="flex items-center justify-between gap-1">
                                                                                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                                                                    {formatTime12(session.StartTime)} – {formatTime12(session.EndTime)}
                                                                                </span>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        setDeleteTarget({
                                                                                            type: "session",
                                                                                            id: session.ID,
                                                                                            label: `${session.CourseTitle} (${session.BatchName}) on ${day.name}`,
                                                                                        });
                                                                                    }}
                                                                                    title="Delete session"
                                                                                    className="p-0.5 rounded text-slate-400 hover:text-red-500 transition-colors"
                                                                                >
                                                                                    <Icon icon="ph:x-bold" className="text-xs" />
                                                                                </button>
                                                                            </div>

                                                                            {(session.Room || session.Topic) && (
                                                                                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                                                    {session.Room && (
                                                                                        <span className="inline-flex items-center gap-0.5">
                                                                                            <Icon icon="ph:map-pin-bold" className="text-xs" />
                                                                                            {session.Room}
                                                                                        </span>
                                                                                    )}
                                                                                    {session.Topic && (
                                                                                        <span className="truncate max-w-[110px]">
                                                                                            {session.Topic}
                                                                                        </span>
                                                                                    )}
                                                                                </div>
                                                                            )}
                                                                        </div>

                                                                        {session.InstructorName && (
                                                                            <div className="mt-2 pt-1 flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 truncate">
                                                                                <Icon icon="ph:user-bold" className="text-xs shrink-0 text-slate-400" />
                                                                                <span className="truncate">{session.InstructorName}</span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ))}

                                                                {dragCheck && !dragCheck.ok && (
                                                                    <div className="text-xs font-semibold text-red-600 dark:text-red-400 text-center py-1">
                                                                        {dragCheck.short}
                                                                    </div>
                                                                )}

                                                                {cellSessions.length === 0 && !dragCheck && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openAddModal(batch, day.value)}
                                                                        className="flex-1 w-full rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-primary-400 hover:bg-primary-50/40 dark:hover:bg-primary-500/10 flex items-center justify-center text-slate-400 hover:text-primary-500 transition-colors min-h-[64px]"
                                                                        title={`Add session for ${batch.BatchName} on ${day.name}`}
                                                                    >
                                                                        <Icon icon="ph:plus-bold" className="text-sm" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                /* ── DAY-BY-DAY TIMELINE VIEW ── */
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setTimelineDay("all")}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                                timelineDay === "all"
                                    ? "bg-gradient-to-br from-primary-500 to-secondary-500 border-transparent text-white shadow-sm shadow-primary-500/25"
                                    : "bg-white dark:bg-[#14161F] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                            }`}
                        >
                            All Days ({filteredSchedules.length})
                        </button>
                        {DAYS.map((d) => (
                            <button
                                key={d.value}
                                type="button"
                                onClick={() => setTimelineDay(d.value)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                                    Number(timelineDay) === d.value
                                        ? "bg-gradient-to-br from-primary-500 to-secondary-500 border-transparent text-white shadow-sm shadow-primary-500/25"
                                        : "bg-white dark:bg-[#14161F] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                                }`}
                            >
                                {d.short} ({dayCountMap[d.value] || 0})
                            </button>
                        ))}
                    </div>

                    {timelineGroups.length === 0 || timelineGroups.every((g) => g.sessions.length === 0) ? (
                        <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-10 text-center space-y-2">
                            <Icon icon="ph:calendar-x-duotone" className="text-5xl text-slate-300 dark:text-slate-600 mx-auto" />
                            <h3 className="text-base font-bold text-slate-700 dark:text-slate-200 mb-0">
                                No Sessions Scheduled
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                                Use Add Session above to schedule course batches on any combination of days.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {timelineGroups.map((group) => (
                                <div
                                    key={group.value}
                                    className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 space-y-3"
                                >
                                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                            {group.name}
                                        </h4>
                                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                                            {group.sessions.length} {group.sessions.length === 1 ? "session" : "sessions"}
                                        </span>
                                    </div>

                                    {group.sessions.length === 0 ? (
                                        <p className="text-xs text-slate-400 py-4 text-center mb-0">No sessions on {group.name}.</p>
                                    ) : (
                                        <div className="space-y-2.5">
                                            {group.sessions.map((session) => {
                                                const theme = courseThemeMap.get(session.CourseID) || ACCENT_THEMES[0];
                                                return (
                                                    <div
                                                        key={session.ID}
                                                        onClick={() => openEditModal(session)}
                                                        className="p-3 rounded-xl cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-slate-900/40"
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                                {formatTime12(session.StartTime)} – {formatTime12(session.EndTime)}
                                                            </span>
                                                            <span className="text-xs font-medium text-slate-500">
                                                                {formatDuration(session.StartTime, session.EndTime)}
                                                            </span>
                                                        </div>
                                                        <div className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-1">
                                                            {session.CourseTitle}
                                                        </div>
                                                        <div className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                                                            {session.BatchName}
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-600 dark:text-slate-300">
                                                            {(session.InstructorID || session.InstructorName) && (
                                                                <InstructorChip
                                                                    staff={staffMap.get(Number(session.InstructorID))}
                                                                    fallbackName={session.InstructorName}
                                                                />
                                                            )}
                                                            {session.Room && (
                                                                <span className="inline-flex items-center gap-1">
                                                                    <Icon icon="ph:map-pin-bold" className="text-xs text-slate-400" />
                                                                    {session.Room}
                                                                </span>
                                                            )}
                                                            {session.Topic && (
                                                                <span className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900/60 text-slate-500">
                                                                    {session.Topic}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Add / Edit Schedule Session Modal */}
            <Modal
                title={editingSession ? "Edit Course Session" : "Schedule Course Session"}
                activeModal={modalOpen}
                onClose={() => !saving && setModalOpen(false)}
                className="max-w-2xl"
            >
                <form onSubmit={handleSaveSession} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Select
                            label="Course"
                            options={courseOptions}
                            value={courseOptions.find((o) => Number(o.value) === Number(sessionForm.courseID)) || null}
                            onChange={(opt) =>
                                setSessionForm((prev) => {
                                    const nextCourseId = opt ? opt.value : "";
                                    let nextInstId = prev.instructorID;
                                    if (nextCourseId && nextInstId) {
                                        const st = staffMap.get(Number(nextInstId));
                                        const cIds = Array.isArray(st?.CourseIDs) ? st.CourseIDs.map(Number) : [];
                                        if (!cIds.includes(Number(nextCourseId))) nextInstId = "";
                                    }
                                    return {
                                        ...prev,
                                        courseID: nextCourseId,
                                        batchID: "",
                                        instructorID: nextInstId,
                                    };
                                })
                            }
                            placeholder="Select course..."
                            icon="ph:certificate-bold"
                        />
                        <Select
                            label="Batch"
                            options={selectedCourseBatches}
                            value={selectedCourseBatches.find((o) => Number(o.value) === Number(sessionForm.batchID)) || null}
                            onChange={(opt) =>
                                setSessionForm((prev) => ({
                                    ...prev,
                                    batchID: opt ? opt.value : "",
                                    instructorID: opt?.instructorID || prev.instructorID,
                                    startTime: opt?.startTime ? String(opt.startTime).slice(0, 5) : prev.startTime,
                                    endTime: opt?.endTime ? String(opt.endTime).slice(0, 5) : prev.endTime,
                                }))
                            }
                            isDisabled={!sessionForm.courseID}
                            placeholder={sessionForm.courseID ? "Select batch..." : "Select course first"}
                            icon="ph:stack-bold"
                        />
                    </div>

                    <div>
                        <Select
                            label="Instructor"
                            options={modalInstructorOptions}
                            value={modalInstructorOptions.find((o) => Number(o.value) === Number(sessionForm.instructorID)) || null}
                            onChange={(opt) =>
                                setSessionForm((prev) => ({
                                    ...prev,
                                    instructorID: opt ? opt.value : "",
                                }))
                            }
                            isClearable
                            placeholder={
                                sessionForm.courseID && modalInstructorOptions.length === 0
                                    ? "No instructor assigned to this course"
                                    : "Select instructor..."
                            }
                            icon="ph:chalkboard-teacher-bold"
                        />
                        {sessionForm.courseID && modalInstructorOptions.length === 0 && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 pl-1 mb-0">
                                No instructor is mapped to this course yet. Assign it in Staff Management first.
                            </p>
                        )}
                        {selectedInstructorAvailText && (
                            <p className="text-xs text-slate-500 mt-1 pl-1 mb-0">
                                Available window: <strong className="text-slate-700 dark:text-slate-200">{selectedInstructorAvailText}</strong>
                            </p>
                        )}
                    </div>

                    {/* Day Selector (Multi-day on Create, Single-day on Edit) */}
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                                {editingSession ? "Day of Week" : "Select Days (Flexible / Non-Full-Week)"}
                            </span>
                            {!editingSession && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {DAY_PATTERNS.map((p) => (
                                        <button
                                            key={p.label}
                                            type="button"
                                            onClick={() => setSessionForm((prev) => ({ ...prev, days: p.days }))}
                                            className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                                        >
                                            {p.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="grid grid-cols-7 gap-1.5">
                            {DAYS.map((d) => {
                                const selected = sessionForm.days.includes(d.value);
                                return (
                                    <button
                                        key={d.value}
                                        type="button"
                                        onClick={() => {
                                            if (editingSession) {
                                                setSessionForm((prev) => ({ ...prev, days: [d.value] }));
                                            } else {
                                                setSessionForm((prev) => ({
                                                    ...prev,
                                                    days: selected
                                                        ? prev.days.filter((x) => x !== d.value)
                                                        : [...prev.days, d.value].sort((a, b) => a - b),
                                                }));
                                            }
                                        }}
                                        className={`py-2 rounded-xl border text-xs font-semibold transition-all ${
                                            selected
                                                ? "bg-gradient-to-br from-primary-500 to-secondary-500 border-transparent text-white shadow-sm shadow-primary-500/25"
                                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary-400"
                                        }`}
                                    >
                                        {d.short}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Time Range */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Textinput
                            type="time"
                            label="Start Time"
                            value={sessionForm.startTime}
                            onChange={(e) => setSessionForm((prev) => ({ ...prev, startTime: e.target.value }))}
                            required
                            icon="ph:clock-bold"
                        />
                        <Textinput
                            type="time"
                            label="End Time"
                            value={sessionForm.endTime}
                            onChange={(e) => setSessionForm((prev) => ({ ...prev, endTime: e.target.value }))}
                            required
                            icon="ph:clock-afternoon-bold"
                        />
                    </div>

                    {formatDuration(sessionForm.startTime, sessionForm.endTime) && (
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 pl-1">
                            <Icon icon="ph:timer-bold" className="text-primary-500" />
                            <span>
                                {formatTime12(sessionForm.startTime)} – {formatTime12(sessionForm.endTime)} ({formatDuration(sessionForm.startTime, sessionForm.endTime)})
                            </span>
                        </div>
                    )}

                    {/* Optional Room & Topic */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Textinput
                            label="Room / Lab (Optional)"
                            placeholder="e.g. Computer Lab 1"
                            value={sessionForm.room}
                            onChange={(e) => setSessionForm((prev) => ({ ...prev, room: e.target.value }))}
                            icon="ph:map-pin-bold"
                        />
                        <Textinput
                            label="Session Label (Optional)"
                            placeholder="e.g. Practical Lab, Theory"
                            value={sessionForm.topic}
                            onChange={(e) => setSessionForm((prev) => ({ ...prev, topic: e.target.value }))}
                            icon="ph:tag-bold"
                        />
                    </div>

                    {/* Live Conflict Banner */}
                    {modalConflicts.length > 0 && (
                        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 space-y-1">
                            {modalConflicts.map((msg, idx) => (
                                <div key={idx} className="flex items-start gap-2 text-xs text-red-600 dark:text-red-400">
                                    <Icon icon="ph:warning-circle-bold" className="text-sm shrink-0 mt-0.5" />
                                    <span>{msg}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="pt-2 flex items-center justify-end gap-2.5">
                        <Button
                            type="button"
                            text="Cancel"
                            className="btn-light"
                            disabled={saving}
                            onClick={() => setModalOpen(false)}
                        />
                        <Button
                            type="submit"
                            text={editingSession ? "Update Session" : "Save Schedule"}
                            icon="ph:check-bold"
                            className="btn-primary disabled:opacity-50"
                            loading={saving}
                            disabled={saving || modalConflicts.length > 0}
                        />
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                title={deleteTarget?.type === "batch" ? "Clear Batch Schedule" : "Delete Session"}
                activeModal={Boolean(deleteTarget)}
                onClose={() => !deleting && setDeleteTarget(null)}
                className="max-w-md"
            >
                <div className="space-y-4">
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-0">
                        Are you sure you want to remove{" "}
                        <strong className="text-slate-900 dark:text-white">{deleteTarget?.label}</strong>?
                    </p>
                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <Button
                            type="button"
                            text="Cancel"
                            className="btn-light"
                            disabled={deleting}
                            onClick={() => setDeleteTarget(null)}
                        />
                        <Button
                            type="button"
                            text={deleting ? "Removing..." : "Remove"}
                            className="btn-danger"
                            loading={deleting}
                            onClick={handleConfirmDelete}
                        />
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default CourseTimetable;
