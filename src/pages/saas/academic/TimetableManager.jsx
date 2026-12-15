import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { get, post, put, del } from "@/lib/apiClient";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Checkbox from "@/components/ui/Checkbox";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "react-toastify";

const ALL_DAYS = [
    { value: 1, name: "Monday", short: "Mon" },
    { value: 2, name: "Tuesday", short: "Tue" },
    { value: 3, name: "Wednesday", short: "Wed" },
    { value: 4, name: "Thursday", short: "Thu" },
    { value: 5, name: "Friday", short: "Fri" },
    { value: 6, name: "Saturday", short: "Sat" },
    { value: 7, name: "Sunday", short: "Sun" },
];

const SUBJECT_PALETTES = [
    "bg-violet-50 border-violet-200/90 text-violet-900 dark:bg-violet-500/15 dark:border-violet-500/30 dark:text-violet-100",
    "bg-sky-50 border-sky-200/90 text-sky-900 dark:bg-sky-500/15 dark:border-sky-500/30 dark:text-sky-100",
    "bg-emerald-50 border-emerald-200/90 text-emerald-900 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-100",
    "bg-amber-50 border-amber-200/90 text-amber-900 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-100",
    "bg-rose-50 border-rose-200/90 text-rose-900 dark:bg-rose-500/15 dark:border-rose-500/30 dark:text-rose-100",
    "bg-cyan-50 border-cyan-200/90 text-cyan-900 dark:bg-cyan-500/15 dark:border-cyan-500/30 dark:text-cyan-100",
    "bg-indigo-50 border-indigo-200/90 text-indigo-900 dark:bg-indigo-500/15 dark:border-indigo-500/30 dark:text-indigo-100",
];

const toMinutes = (t) => {
    if (!t) return null;
    const [h, m] = String(t).substring(0, 5).split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
};

const formatTime24 = (t) => (t ? String(t).substring(0, 5) : "");

const formatTime12 = (t) => {
    if (!t) return "--:--";
    const [hStr, mStr = "00"] = String(t).substring(0, 5).split(":");
    const h24 = Number(hStr);
    if (Number.isNaN(h24)) return String(t).substring(0, 5);
    const period = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 || 12;
    return `${String(h12).padStart(2, "0")}:${mStr} ${period}`;
};

const parseJsonSafe = (val, fallback = []) => {
    if (Array.isArray(val)) return val;
    if (val && typeof val === "object") return val;
    if (typeof val === "string") {
        try {
            return JSON.parse(val);
        } catch {
            return fallback;
        }
    }
    return fallback;
};

const getTeacherTimeWindows = (availabilityRaw) => {
    const arr = parseJsonSafe(availabilityRaw, []);
    if (!Array.isArray(arr) || arr.length === 0) return [];
    return arr
        .filter((a) => a && a.startTime && a.endTime)
        .map((a) => ({ s: toMinutes(a.startTime), e: toMinutes(a.endTime), startTime: a.startTime, endTime: a.endTime }))
        .filter((w) => w.s !== null && w.e !== null && w.e > w.s);
};

const getTeacherWindowSummary = (availabilityRaw) => {
    const wins = getTeacherTimeWindows(availabilityRaw);
    if (wins.length === 0) return "Flexible hours";
    const minS = Math.min(...wins.map((w) => w.s));
    const maxE = Math.max(...wins.map((w) => w.e));
    const fmt = (m) => {
        const hh = String(Math.floor(m / 60)).padStart(2, "0");
        const mm = String(m % 60).padStart(2, "0");
        return formatTime12(`${hh}:${mm}`);
    };
    return `${fmt(minS)} – ${fmt(maxE)}`;
};

const TimetableManager = () => {
    const [loading, setLoading] = useState(true);
    const [schoolSchedule, setSchoolSchedule] = useState(null);
    const [activeShift, setActiveShift] = useState("Morning");
    const [activeDay, setActiveDay] = useState(1);

    const [slots, setSlots] = useState([]);
    const [classes, setClasses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [staff, setStaff] = useState([]);
    const [allEntries, setAllEntries] = useState([]);

    // Draggable Teacher Palette State
    const [showPalette, setShowPalette] = useState(true);
    const [paletteSearch, setPaletteSearch] = useState("");
    const [paletteSubject, setPaletteSubject] = useState(null);
    const [draggingItem, setDraggingItem] = useState(null); // { type: 'palette'|'entry', staffID, staffName, subjectID, subjectName, entryID?, sourceColKey? }
    const [hoverCellKey, setHoverCellKey] = useState(null);

    // Quick Assign / Edit Cell Modal
    const [cellModal, setCellModal] = useState(null); // { slot, col, existingEntry }
    const [cellForm, setCellForm] = useState({ subjectID: null, staffID: null });
    const [savingCell, setSavingCell] = useState(false);

    // Define / Edit Period Modal
    const [periodModalOpen, setPeriodModalOpen] = useState(false);
    const [editingPeriodId, setEditingPeriodId] = useState(null);
    const [periodForm, setPeriodForm] = useState({
        slotName: "",
        startTime: "08:00",
        endTime: "09:00",
        isBreak: false,
        shift: "Morning",
    });
    const [savingPeriod, setSavingPeriod] = useState(false);

    // Auto-Assign Modal
    const [autoModalOpen, setAutoModalOpen] = useState(false);
    const [autoScope, setAutoScope] = useState("current"); // 'current' | 'all'
    const [autoClearExisting, setAutoClearExisting] = useState(false);
    const [autoRunning, setAutoRunning] = useState(false);

    // Copy Day Modal
    const [copyModalOpen, setCopyModalOpen] = useState(false);
    const [copyTargets, setCopyTargets] = useState([]);
    const [copying, setCopying] = useState(false);

    const fetchAll = useCallback(async () => {
        try {
            setLoading(true);
            const [schoolRes, slotRes, classRes, subjRes, staffRes, ttRes] = await Promise.all([
                get("/users/school/profile"),
                get("/academic/timeslots"),
                get("/academic/classes"),
                get("/academic/subjects"),
                get("/users/staff"),
                get("/academic/timetable"),
            ]);
            const school = schoolRes?.data || schoolRes;
            if (school?.ScheduleConfig) {
                setSchoolSchedule(school.ScheduleConfig);
            }
            if (slotRes?.data) setSlots(slotRes.data);
            if (classRes?.data) setClasses(classRes.data);
            if (subjRes?.data) setSubjects(subjRes.data);
            if (staffRes?.data) setStaff(staffRes.data);
            if (ttRes?.data) setAllEntries(ttRes.data);
        } catch (err) {
            toast.error("Failed to load timetable data");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    const shiftsEnabled = Boolean(schoolSchedule?.shiftsEnabled);

    // Day configs with status from School Settings
    const daysWithStatus = useMemo(() => {
        return ALL_DAYS.map((d) => {
            const cfg = schoolSchedule?.days?.[d.name];
            return {
                ...d,
                status: cfg?.status || (d.value === 7 ? "off" : "working"),
                startTime: cfg?.startTime || "08:00",
                endTime: cfg?.endTime || "14:00",
                afternoonStart: cfg?.afternoonStart || "14:00",
                afternoonEnd: cfg?.afternoonEnd || "19:00",
            };
        });
    }, [schoolSchedule]);

    const currentDayObj = useMemo(
        () => daysWithStatus.find((d) => d.value === activeDay) || daysWithStatus[0],
        [daysWithStatus, activeDay]
    );

    // Filter periods for active shift
    const shiftSlots = useMemo(
        () =>
            slots
                .filter((s) => (s.Shift || "Morning") === activeShift)
                .sort((a, b) => (toMinutes(a.StartTime) || 0) - (toMinutes(b.StartTime) || 0)),
        [slots, activeShift]
    );

    // Build flat columns: each Class + Section (or Class alone if no sections)
    const columns = useMemo(() => {
        const cols = [];
        classes.forEach((cls) => {
            const secs = parseJsonSafe(cls.sections, []);
            const clsSubjects = parseJsonSafe(cls.subjects, []);
            if (Array.isArray(secs) && secs.length > 0) {
                secs.forEach((sec) => {
                    cols.push({
                        key: `${cls.ID}:${sec.ID}`,
                        classID: cls.ID,
                        sectionID: sec.ID,
                        className: cls.Name,
                        sectionName: sec.Name,
                        label: `${cls.Name} — ${sec.Name}`,
                        classSubjects: clsSubjects,
                    });
                });
            } else {
                cols.push({
                    key: `${cls.ID}:null`,
                    classID: cls.ID,
                    sectionID: null,
                    className: cls.Name,
                    sectionName: null,
                    label: cls.Name,
                    classSubjects: clsSubjects,
                });
            }
        });
        return cols;
    }, [classes]);

    // Map entries for fast cell lookup on active day
    const dayEntryMap = useMemo(() => {
        const map = new Map();
        allEntries
            .filter((e) => Number(e.DayOfWeek) === Number(activeDay))
            .forEach((e) => {
                const colKey = `${e.ClassID}:${e.SectionID || "null"}`;
                map.set(`${e.SlotID}:${colKey}`, e);
            });
        return map;
    }, [allEntries, activeDay]);

    // Subject -> palette class map
    const subjectColorMap = useMemo(() => {
        const map = new Map();
        subjects.forEach((s, idx) => {
            map.set(s.ID, SUBJECT_PALETTES[idx % SUBJECT_PALETTES.length]);
        });
        return map;
    }, [subjects]);

    // Check if a slot is within the active day's shift hours
    const isSlotWithinDayHours = useCallback(
        (slot) => {
            if (!currentDayObj) return { ok: true };
            if (currentDayObj.status === "off") {
                return { ok: false, short: "Day Off", reason: `School is marked Off on ${currentDayObj.name}.` };
            }
            const isAfternoon = activeShift === "Afternoon";
            const dayStart = toMinutes(isAfternoon ? currentDayObj.afternoonStart : currentDayObj.startTime);
            const dayEnd = toMinutes(isAfternoon ? currentDayObj.afternoonEnd : currentDayObj.endTime);
            const sStart = toMinutes(slot.StartTime);
            const sEnd = toMinutes(slot.EndTime);
            if (dayStart !== null && dayEnd !== null && sStart !== null && sEnd !== null) {
                if (sStart < dayStart || sEnd > dayEnd) {
                    return {
                        ok: false,
                        short: currentDayObj.status === "half" ? "Half-Day Off" : "After Hours",
                        reason: `Outside ${currentDayObj.name} ${activeShift} hours (${formatTime12(isAfternoon ? currentDayObj.afternoonStart : currentDayObj.startTime)} – ${formatTime12(isAfternoon ? currentDayObj.afternoonEnd : currentDayObj.endTime)}).`,
                    };
                }
            }
            return { ok: true };
        },
        [currentDayObj, activeShift]
    );

    // Client-side mirror of backend smart conflict validator (used for live drag highlights & modal preview!)
    const evaluatePlacement = useCallback(
        ({ slot, col, staffID, subjectID, excludeEntryID = null }) => {
            if (!slot || !col) return { ok: false, short: "Invalid", reason: "Invalid target" };
            if (slot.IsBreak) return { ok: false, short: "Break", reason: "Cannot schedule during a break slot." };

            const dayWin = isSlotWithinDayHours(slot);
            if (!dayWin.ok) return dayWin;

            if (!staffID) return { ok: true };

            const teacher = staff.find((s) => Number(s.ID) === Number(staffID));
            if (teacher) {
                const wins = getTeacherTimeWindows(teacher.Availability);
                if (wins.length > 0) {
                    const pS = toMinutes(slot.StartTime);
                    const pE = toMinutes(slot.EndTime);
                    const fits = wins.some((w) => pS >= w.s && pE <= w.e);
                    if (!fits) {
                        return {
                            ok: false,
                            short: "Off hours",
                            reason: `${teacher.FirstName} ${teacher.LastName} is only available ${getTeacherWindowSummary(teacher.Availability)}.`,
                        };
                    }
                }
            }

            // Teacher time conflict on active day (overlapping period in any class)
            const pS = toMinutes(slot.StartTime);
            const pE = toMinutes(slot.EndTime);
            const timeClash = allEntries.find((e) => {
                if (Number(e.DayOfWeek) !== Number(activeDay)) return false;
                if (Number(e.StaffID) !== Number(staffID)) return false;
                if (excludeEntryID && Number(e.ID) === Number(excludeEntryID)) return false;
                const eS = toMinutes(e.StartTime);
                const eE = toMinutes(e.EndTime);
                return pS < eE && pE > eS;
            });
            if (timeClash) {
                const clsLbl = timeClash.SectionName
                    ? `${timeClash.ClassName} (${timeClash.SectionName})`
                    : timeClash.ClassName;
                return {
                    ok: false,
                    short: "Teacher busy",
                    reason: `${timeClash.StaffName} is already teaching ${timeClash.SubjectName} in ${clsLbl} at this time.`,
                };
            }

            // Subject-Teacher consistency conflict in same class & section
            if (subjectID) {
                const subjClash = allEntries.find((e) => {
                    if (Number(e.ClassID) !== Number(col.classID)) return false;
                    if ((e.SectionID || null) !== (col.sectionID || null)) return false;
                    if (Number(e.SubjectID) !== Number(subjectID)) return false;
                    if (Number(e.StaffID) === Number(staffID)) return false;
                    if (excludeEntryID && Number(e.ID) === Number(excludeEntryID)) return false;
                    return true;
                });
                if (subjClash) {
                    return {
                        ok: false,
                        short: "Subject taken",
                        reason: `"${subjClash.SubjectName}" in ${col.label} is already assigned to ${subjClash.StaffName}.`,
                    };
                }
            }

            return { ok: true };
        },
        [isSlotWithinDayHours, staff, allEntries, activeDay]
    );

    // Handle Drop on a Matrix Cell
    const handleCellDrop = async (e, slot, col) => {
        e.preventDefault();
        setHoverCellKey(null);
        const item = draggingItem;
        setDraggingItem(null);
        if (!item) return;

        const existingEntry = dayEntryMap.get(`${slot.ID}:${col.key}`) || null;

        // If dragged from palette WITHOUT a pre-selected subject, open Quick Assign modal pre-filled with this teacher!
        if (item.type === "palette" && !item.subjectID) {
            setCellModal({ slot, col, existingEntry });
            setCellForm({
                staffID: { value: item.staffID, label: item.staffName },
                subjectID: existingEntry
                    ? { value: existingEntry.SubjectID, label: existingEntry.SubjectName }
                    : null,
            });
            return;
        }

        const excludeId = item.type === "entry" ? item.entryID : existingEntry?.ID || null;
        const check = evaluatePlacement({
            slot,
            col,
            staffID: item.staffID,
            subjectID: item.subjectID,
            excludeEntryID: excludeId,
        });
        if (!check.ok) {
            toast.error(check.reason);
            return;
        }

        try {
            if (item.type === "entry" && !existingEntry) {
                await put(`/academic/timetable/${item.entryID}`, {
                    dayOfWeek: activeDay,
                    slotID: slot.ID,
                    staffID: item.staffID,
                    subjectID: item.subjectID,
                    classID: col.classID,
                    sectionID: col.sectionID,
                });
                toast.success("Period moved");
            } else {
                await post("/academic/timetable", {
                    dayOfWeek: activeDay,
                    slotID: slot.ID,
                    staffID: item.staffID,
                    subjectID: item.subjectID,
                    classID: col.classID,
                    sectionID: col.sectionID,
                    replaceExisting: Boolean(existingEntry),
                });
                toast.success(existingEntry ? "Period updated" : "Period assigned");
            }
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Failed to place entry");
        }
    };

    // Open Quick Assign / Edit Cell Modal on click
    const openCellModal = (slot, col) => {
        if (slot.IsBreak) return;
        const win = isSlotWithinDayHours(slot);
        if (!win.ok) {
            toast.warning(win.reason);
            return;
        }
        const existingEntry = dayEntryMap.get(`${slot.ID}:${col.key}`) || null;
        setCellModal({ slot, col, existingEntry });
        setCellForm({
            subjectID: existingEntry
                ? { value: existingEntry.SubjectID, label: existingEntry.SubjectName }
                : null,
            staffID: existingEntry
                ? { value: existingEntry.StaffID, label: existingEntry.StaffName }
                : null,
        });
    };

    const modalValidation = useMemo(() => {
        if (!cellModal) return { ok: true };
        if (!cellForm.staffID) return { ok: true };
        return evaluatePlacement({
            slot: cellModal.slot,
            col: cellModal.col,
            staffID: cellForm.staffID.value,
            subjectID: cellForm.subjectID?.value || null,
            excludeEntryID: cellModal.existingEntry?.ID || null,
        });
    }, [cellModal, cellForm, evaluatePlacement]);

    const handleSaveCell = async (e) => {
        e.preventDefault();
        if (!cellModal || !cellForm.subjectID || !cellForm.staffID) {
            return toast.warning("Please select both Subject and Teacher");
        }
        if (!modalValidation.ok) {
            return toast.error(modalValidation.reason);
        }
        try {
            setSavingCell(true);
            await post("/academic/timetable", {
                dayOfWeek: activeDay,
                slotID: cellModal.slot.ID,
                staffID: cellForm.staffID.value,
                subjectID: cellForm.subjectID.value,
                classID: cellModal.col.classID,
                sectionID: cellModal.col.sectionID,
                replaceExisting: Boolean(cellModal.existingEntry),
            });
            toast.success(cellModal.existingEntry ? "Schedule updated" : "Period assigned");
            setCellModal(null);
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Failed to save assignment");
        } finally {
            setSavingCell(false);
        }
    };

    const handleRemoveEntry = async (entryID, e) => {
        if (e) e.stopPropagation();
        try {
            await del(`/academic/timetable/${entryID}`);
            toast.success("Removed from timetable");
            fetchAll();
        } catch (err) {
            toast.error("Failed to remove entry");
        }
    };

    // Period CRUD (Define / Edit Period Modal)
    const openNewPeriodModal = () => {
        const last = shiftSlots[shiftSlots.length - 1];
        const defaultStart = last?.EndTime
            ? formatTime24(last.EndTime)
            : activeShift === "Afternoon"
                ? currentDayObj?.afternoonStart || "14:00"
                : currentDayObj?.startTime || "08:00";
        setEditingPeriodId(null);
        setPeriodForm({
            slotName: `Period ${shiftSlots.filter((s) => !s.IsBreak).length + 1}`,
            startTime: defaultStart,
            endTime: "",
            isBreak: false,
            shift: activeShift,
        });
        setPeriodModalOpen(true);
    };

    const openEditPeriodModal = (slot) => {
        setEditingPeriodId(slot.ID);
        setPeriodForm({
            slotName: slot.SlotName || "",
            startTime: formatTime24(slot.StartTime),
            endTime: formatTime24(slot.EndTime),
            isBreak: Boolean(slot.IsBreak),
            shift: slot.Shift || activeShift,
        });
        setPeriodModalOpen(true);
    };

    const periodValidation = useMemo(() => {
        if (!periodForm.startTime || !periodForm.endTime) return { error: null };
        const s = toMinutes(periodForm.startTime);
        const e = toMinutes(periodForm.endTime);
        if (s === null || e === null) return { error: null };
        if (e <= s) return { error: "End time must be after start time." };
        const conflict = slots.find((sl) => {
            if ((sl.Shift || "Morning") !== (periodForm.shift || "Morning")) return false;
            if (editingPeriodId && sl.ID === editingPeriodId) return false;
            const slS = toMinutes(sl.StartTime);
            const slE = toMinutes(sl.EndTime);
            return s < slE && e > slS;
        });
        if (conflict) {
            return {
                error: `Time conflict with "${conflict.SlotName}" (${formatTime12(conflict.StartTime)} – ${formatTime12(conflict.EndTime)}).`,
            };
        }
        return { error: null };
    }, [periodForm, slots, editingPeriodId]);

    const handleSavePeriod = async (e) => {
        e.preventDefault();
        if (!periodForm.slotName || !periodForm.startTime || !periodForm.endTime) {
            return toast.warning("Please fill in name, start time, and end time");
        }
        if (periodValidation.error) return toast.error(periodValidation.error);
        try {
            setSavingPeriod(true);
            if (editingPeriodId) {
                await put(`/academic/timeslots/${editingPeriodId}`, periodForm);
                toast.success("Period updated");
            } else {
                await post("/academic/timeslots", periodForm);
                toast.success("Period added");
            }
            setPeriodModalOpen(false);
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Failed to save period");
        } finally {
            setSavingPeriod(false);
        }
    };

    const handleDeletePeriod = async (slot) => {
        if (!window.confirm(`Delete "${slot.SlotName}" and any scheduled entries in this period?`)) return;
        try {
            await del(`/academic/timeslots/${slot.ID}`);
            toast.success("Period deleted");
            fetchAll();
        } catch (err) {
            toast.error("Failed to delete period");
        }
    };

    // Auto-Assign Handler
    const handleAutoAssign = async () => {
        const targetDays =
            autoScope === "current"
                ? [activeDay]
                : daysWithStatus.filter((d) => d.status !== "off").map((d) => d.value);
        try {
            setAutoRunning(true);
            const res = await post("/academic/timetable/auto-assign", {
                shift: activeShift,
                days: targetDays,
                clearExisting: autoClearExisting,
            });
            toast.success(res?.data?.message || "Auto-assigned timetable successfully");
            setAutoModalOpen(false);
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Auto-assign failed");
        } finally {
            setAutoRunning(false);
        }
    };

    // Copy Day Handler
    const openCopyModal = () => {
        const otherWorking = daysWithStatus
            .filter((d) => d.status !== "off" && d.value !== activeDay)
            .map((d) => d.value);
        setCopyTargets(otherWorking);
        setCopyModalOpen(true);
    };

    const handleCopyDay = async () => {
        if (copyTargets.length === 0) return toast.warning("Select at least one target day");
        try {
            setCopying(true);
            const res = await post("/academic/timetable/copy-day", {
                sourceDay: activeDay,
                targetDays: copyTargets,
                shift: activeShift,
                overwrite: true,
            });
            toast.success(res?.data?.message || "Day schedule copied");
            setCopyModalOpen(false);
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Failed to copy schedule");
        } finally {
            setCopying(false);
        }
    };

    const subjectOptions = useMemo(
        () => subjects.map((s) => ({ value: s.ID, label: s.Name })),
        [subjects]
    );

    const teacherOptions = useMemo(
        () =>
            staff.map((t) => ({
                value: t.ID,
                label: `${t.FirstName || ""} ${t.LastName || ""}`.trim(),
                availability: t.Availability,
            })),
        [staff]
    );

    const filteredPaletteStaff = useMemo(() => {
        const q = paletteSearch.trim().toLowerCase();
        return staff.filter((t) => {
            const name = `${t.FirstName || ""} ${t.LastName || ""}`.toLowerCase();
            return !q || name.includes(q);
        });
    }, [staff, paletteSearch]);

    // Period number counter (excluding breaks)
    let periodCounter = 0;

    return (
        <div className="space-y-4 pb-10">
            <PageHeader
                icon="ph:calendar-check-duotone"
                title="Timetable & Periods"
                description="Unified periods, classes, subjects, and smart drag-and-drop scheduling."
            />

            {/* Top Controls Card: Shifts + Days + Actions */}
            <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4 space-y-3.5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Shift Switcher + Schedule Link */}
                    <div className="flex flex-wrap items-center gap-2.5">
                        {shiftsEnabled ? (
                            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                                {["Morning", "Afternoon"].map((sh) => (
                                    <button
                                        key={sh}
                                        type="button"
                                        onClick={() => setActiveShift(sh)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                                            activeShift === sh
                                                ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                                : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                                        }`}
                                    >
                                        <Icon icon={sh === "Morning" ? "ph:sun-duotone" : "ph:sun-horizon-duotone"} className="text-sm" />
                                        {sh} Shift
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-50 dark:bg-primary-500/10 text-primary-700 dark:text-primary-300 text-xs font-semibold">
                                <Icon icon="ph:sun-duotone" className="text-sm" />
                                Single Shift
                            </span>
                        )}

                        <Link
                            to="/settings/profile"
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-primary-600 dark:text-slate-400 transition-colors"
                            title="Configure school shifts, half-days, and off days"
                        >
                            <Icon icon="ph:gear" className="text-sm" />
                            <span>Shift &amp; Off-Day Settings</span>
                        </Link>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setShowPalette((p) => !p)}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                                showPalette
                                    ? "border-primary-300 bg-primary-50 text-primary-700 dark:border-primary-500/40 dark:bg-primary-500/15 dark:text-primary-300"
                                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                            }`}
                        >
                            <Icon icon="ph:hand-grabbing-bold" className="text-sm" />
                            <span>Drag Palette</span>
                        </button>

                        <button
                            type="button"
                            onClick={openCopyModal}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-400 hover:text-primary-600 transition-colors"
                        >
                            <Icon icon="ph:copy-bold" className="text-sm" />
                            <span>Copy Day</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setAutoModalOpen(true)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-secondary-500 hover:bg-secondary-600 text-white text-xs font-semibold shadow-sm transition-colors"
                        >
                            <Icon icon="ph:magic-wand-bold" className="text-sm" />
                            <span>Auto-Assign</span>
                        </button>

                        <Button
                            text="Add Period"
                            icon="ph:plus-bold"
                            className="btn-primary px-3.5 py-2 rounded-xl text-xs whitespace-nowrap"
                            onClick={openNewPeriodModal}
                        />
                    </div>
                </div>

                {/* Day Selector Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                    {daysWithStatus.map((d) => {
                        const isActive = d.value === activeDay;
                        const isOff = d.status === "off";
                        const isHalf = d.status === "half";
                        const dayHours =
                            activeShift === "Afternoon"
                                ? `${formatTime12(d.afternoonStart)} – ${formatTime12(d.afternoonEnd)}`
                                : `${formatTime12(d.startTime)} – ${formatTime12(d.endTime)}`;

                        return (
                            <button
                                key={d.value}
                                type="button"
                                onClick={() => setActiveDay(d.value)}
                                className={`px-3.5 py-2 rounded-xl border text-left transition-all shrink-0 ${
                                    isActive
                                        ? "bg-gradient-to-br from-primary-500 to-secondary-500 border-transparent text-white shadow-sm shadow-primary-500/25"
                                        : isOff
                                            ? "bg-slate-50 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800 text-slate-400"
                                            : "bg-white dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-primary-300"
                                }`}
                            >
                                <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold">{d.name}</span>
                                    {isHalf && (
                                        <span
                                            className={`px-1.5 py-0.2 rounded text-xs font-semibold ${
                                                isActive
                                                    ? "bg-white/20 text-white"
                                                    : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                                            }`}
                                        >
                                            Half
                                        </span>
                                    )}
                                    {isOff && (
                                        <span
                                            className={`px-1.5 py-0.2 rounded text-xs font-semibold ${
                                                isActive
                                                    ? "bg-white/20 text-white"
                                                    : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                                            }`}
                                        >
                                            Off
                                        </span>
                                    )}
                                </div>
                                <div className={`text-xs mt-0.5 ${isActive ? "text-white/80" : "text-slate-400"}`}>
                                    {isOff ? "Closed" : dayHours}
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Optional Draggable Teacher–Subject Palette */}
            {showPalette && (
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Icon icon="ph:chalkboard-teacher-duotone" className="text-xl text-primary-500" />
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                    Drag &amp; Drop Teacher Palette
                                </h3>
                                <p className="text-xs text-slate-500 mb-0">
                                    Pick a subject and drag any teacher into a free period cell (or click any cell directly to assign).
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="w-64">
                                <Select
                                    options={subjectOptions}
                                    value={paletteSubject}
                                    onChange={setPaletteSubject}
                                    isClearable
                                    isSearchable
                                    placeholder="Select subject..."
                                    icon="ph:book-open"
                                />
                            </div>
                            <div className="w-56">
                                <Textinput
                                    label="Search teacher"
                                    placeholder="Search teacher..."
                                    value={paletteSearch}
                                    onChange={(e) => setPaletteSearch(e.target.value)}
                                    icon="ph:magnifying-glass"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        {filteredPaletteStaff.length === 0 ? (
                            <span className="text-xs text-slate-400 py-1">No teachers found.</span>
                        ) : (
                            filteredPaletteStaff.map((t) => {
                                const fullName = `${t.FirstName || ""} ${t.LastName || ""}`.trim();
                                const timeWindow = getTeacherWindowSummary(t.Availability);
                                return (
                                    <div
                                        key={t.ID}
                                        draggable
                                        onDragStart={() =>
                                            setDraggingItem({
                                                type: "palette",
                                                staffID: t.ID,
                                                staffName: fullName,
                                                subjectID: paletteSubject?.value || null,
                                                subjectName: paletteSubject?.label || null,
                                            })
                                        }
                                        onDragEnd={() => {
                                            setDraggingItem(null);
                                            setHoverCellKey(null);
                                        }}
                                        className="group cursor-grab active:cursor-grabbing shrink-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-primary-500/10 transition-all flex items-center gap-2.5 select-none"
                                    >
                                        <Icon icon="ph:dots-six-vertical-bold" className="text-slate-400 group-hover:text-primary-500 text-sm shrink-0" />
                                        <div className="h-7 w-7 rounded-full bg-primary-100 dark:bg-primary-500/20 text-primary-700 dark:text-primary-300 font-bold text-xs flex items-center justify-center shrink-0">
                                            {fullName?.[0] || "T"}
                                        </div>
                                        <div className="leading-tight">
                                            <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                                {fullName}
                                                {paletteSubject && (
                                                    <span className="ml-1.5 text-primary-600 dark:text-primary-400 font-medium">
                                                        &middot; {paletteSubject.label}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-xs text-slate-400 whitespace-nowrap">
                                                {timeWindow}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            {/* Main Unified Matrix: Periods (First Column) × Classes (First Row) */}
            <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-6 space-y-3 animate-pulse">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="grid grid-cols-5 gap-3">
                                <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
                                <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
                                <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
                                <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
                                <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
                            </div>
                        ))}
                    </div>
                ) : currentDayObj?.status === "off" ? (
                    <div className="text-center p-14">
                        <Icon icon="ph:calendar-x-duotone" className="mx-auto text-5xl text-slate-300 dark:text-slate-600 mb-3" />
                        <p className="text-base font-semibold text-slate-700 dark:text-slate-200 mb-1">
                            {currentDayObj.name} is Marked as Off Day
                        </p>
                        <p className="text-xs text-slate-400 mb-0">
                            Select another working day above, or update working days in School Profile settings.
                        </p>
                    </div>
                ) : shiftSlots.length === 0 ? (
                    <div className="text-center p-14">
                        <Icon icon="ph:clock-duotone" className="mx-auto text-5xl text-slate-300 dark:text-slate-600 mb-3" />
                        <p className="text-base font-semibold text-slate-700 dark:text-slate-200 mb-1">
                            No Periods Configured for {activeShift} Shift
                        </p>
                        <p className="text-xs text-slate-400 mb-0">
                            Use the Add Period button above to define your daily schedule slots.
                        </p>
                    </div>
                ) : columns.length === 0 ? (
                    <div className="text-center p-14">
                        <Icon icon="ph:graduation-cap-duotone" className="mx-auto text-5xl text-slate-300 dark:text-slate-600 mb-3" />
                        <p className="text-base font-semibold text-slate-700 dark:text-slate-200 mb-1">
                            No Classes Available Yet
                        </p>
                        <p className="text-xs text-slate-400 mb-0">
                            Add classes and sections in Academic Setup to build your timetable matrix.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800">
                                    <th className="sticky left-0 z-20 bg-slate-50 dark:bg-[#14161F] px-4 py-3.5 text-left min-w-[205px] border-r border-slate-200/80 dark:border-slate-800">
                                        <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                                            <Icon icon="ph:clock-duotone" className="text-base text-primary-500" />
                                            <span>Periods ({activeShift})</span>
                                        </div>
                                    </th>
                                    {columns.map((col) => {
                                        const filledInCol = shiftSlots.filter(
                                            (s) => !s.IsBreak && dayEntryMap.has(`${s.ID}:${col.key}`)
                                        ).length;
                                        const activePeriods = shiftSlots.filter(
                                            (s) => !s.IsBreak && isSlotWithinDayHours(s).ok
                                        ).length;
                                        return (
                                            <th
                                                key={col.key}
                                                className="px-3 py-3 text-left min-w-[185px] border-r last:border-r-0 border-slate-200/70 dark:border-slate-800"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                                            {col.className}
                                                        </div>
                                                        {col.sectionName && (
                                                            <div className="text-xs font-medium text-primary-600 dark:text-primary-400">
                                                                Section {col.sectionName}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <span className="px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                                                        {filledInCol}/{activePeriods}
                                                    </span>
                                                </div>
                                            </th>
                                        );
                                    })}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                                {shiftSlots.map((slot) => {
                                    const isBreak = Boolean(slot.IsBreak);
                                    if (!isBreak) periodCounter += 1;
                                    const currentNum = periodCounter;
                                    const dayWindow = isSlotWithinDayHours(slot);

                                    return (
                                        <tr
                                            key={slot.ID}
                                            className={
                                                isBreak
                                                    ? "bg-amber-50/40 dark:bg-amber-500/5"
                                                    : !dayWindow.ok
                                                        ? "bg-slate-50/70 dark:bg-slate-900/40 opacity-65"
                                                        : ""
                                            }
                                        >
                                            {/* First Column: Period Card */}
                                            <td className="sticky left-0 z-10 bg-white dark:bg-[#14161F] px-3.5 py-3 border-r border-slate-200/80 dark:border-slate-800 align-middle">
                                                <div
                                                    className={`group relative flex items-center justify-between gap-2 pl-2.5 border-l-4 ${
                                                        isBreak ? "border-l-amber-400" : "border-l-primary-500"
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div
                                                            className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                                                                isBreak
                                                                    ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                                                                    : "bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-300"
                                                            }`}
                                                        >
                                                            {isBreak ? <Icon icon="ph:coffee-bold" className="text-sm" /> : currentNum}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                                                {slot.SlotName}
                                                            </div>
                                                            <div className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                                                {formatTime12(slot.StartTime)} – {formatTime12(slot.EndTime)}
                                                            </div>
                                                            {!dayWindow.ok && !isBreak && (
                                                                <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-medium">
                                                                    {dayWindow.short}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditPeriodModal(slot)}
                                                            className="p-1 rounded text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                            title="Edit Period"
                                                        >
                                                            <Icon icon="ph:pencil-simple-bold" className="text-xs" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeletePeriod(slot)}
                                                            className="p-1 rounded text-slate-400 hover:text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-500/10"
                                                            title="Delete Period"
                                                        >
                                                            <Icon icon="ph:trash-bold" className="text-xs" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Class Cells */}
                                            {isBreak ? (
                                                <td colSpan={columns.length} className="px-4 py-3 text-center">
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                                                        <Icon icon="ph:coffee-duotone" className="text-sm" />
                                                        {slot.SlotName} &middot; {formatTime12(slot.StartTime)} – {formatTime12(slot.EndTime)}
                                                    </span>
                                                </td>
                                            ) : (
                                                columns.map((col) => {
                                                    const cellKey = `${slot.ID}:${col.key}`;
                                                    const entry = dayEntryMap.get(cellKey);
                                                    const isHover = hoverCellKey === cellKey;

                                                    // Evaluate live drag feedback when dragging
                                                    let dragStatus = null;
                                                    if (draggingItem) {
                                                        const excludeId =
                                                            draggingItem.type === "entry"
                                                                ? draggingItem.entryID
                                                                : entry?.ID || null;
                                                        dragStatus = evaluatePlacement({
                                                            slot,
                                                            col,
                                                            staffID: draggingItem.staffID,
                                                            subjectID: draggingItem.subjectID,
                                                            excludeEntryID: excludeId,
                                                        });
                                                    }

                                                    const dropHighlight = draggingItem
                                                        ? dragStatus?.ok
                                                            ? isHover
                                                                ? "bg-emerald-100/80 dark:bg-emerald-500/20 ring-2 ring-inset ring-emerald-500"
                                                                : "bg-emerald-50/40 dark:bg-emerald-500/5"
                                                            : isHover
                                                                ? "bg-danger-100/80 dark:bg-danger-500/20 ring-2 ring-inset ring-danger-500"
                                                                : "bg-danger-50/35 dark:bg-danger-500/5"
                                                        : "";

                                                    const subjectStyle = entry
                                                        ? subjectColorMap.get(entry.SubjectID) || SUBJECT_PALETTES[0]
                                                        : "";

                                                    return (
                                                        <td
                                                            key={cellKey}
                                                            onDragOver={(e) => {
                                                                e.preventDefault();
                                                                if (hoverCellKey !== cellKey) setHoverCellKey(cellKey);
                                                            }}
                                                            onDragLeave={() => {
                                                                if (hoverCellKey === cellKey) setHoverCellKey(null);
                                                            }}
                                                            onDrop={(e) => handleCellDrop(e, slot, col)}
                                                            className={`p-2 border-r last:border-r-0 border-slate-200/70 dark:border-slate-800 align-middle transition-colors ${dropHighlight}`}
                                                            title={dragStatus && !dragStatus.ok ? dragStatus.reason : undefined}
                                                        >
                                                            {!dayWindow.ok ? (
                                                                <div className="h-14 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-400">
                                                                    {dayWindow.short}
                                                                </div>
                                                            ) : entry ? (
                                                                <div
                                                                    draggable
                                                                    onDragStart={() =>
                                                                        setDraggingItem({
                                                                            type: "entry",
                                                                            entryID: entry.ID,
                                                                            staffID: entry.StaffID,
                                                                            staffName: entry.StaffName,
                                                                            subjectID: entry.SubjectID,
                                                                            subjectName: entry.SubjectName,
                                                                        })
                                                                    }
                                                                    onDragEnd={() => {
                                                                        setDraggingItem(null);
                                                                        setHoverCellKey(null);
                                                                    }}
                                                                    onClick={() => openCellModal(slot, col)}
                                                                    className={`group/card relative cursor-grab active:cursor-grabbing rounded-xl border p-2.5 transition-all hover:shadow-sm ${subjectStyle}`}
                                                                >
                                                                    <div className="pr-5 text-xs font-bold leading-snug truncate">
                                                                        {entry.SubjectName}
                                                                    </div>
                                                                    <div className="mt-1 flex items-center gap-1.5 text-xs opacity-80 truncate">
                                                                        <Icon icon="ph:user-circle-bold" className="text-sm shrink-0" />
                                                                        <span className="truncate">{entry.StaffName}</span>
                                                                    </div>
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => handleRemoveEntry(entry.ID, e)}
                                                                        className="absolute top-1.5 right-1.5 h-5 w-5 rounded-md opacity-0 group-hover/card:opacity-100 bg-white/80 dark:bg-slate-900/80 text-slate-500 hover:text-danger-600 flex items-center justify-center transition-opacity"
                                                                        title="Remove"
                                                                    >
                                                                        <Icon icon="ph:x-bold" className="text-xs" />
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openCellModal(slot, col)}
                                                                    className={`w-full h-14 rounded-xl border border-dashed flex flex-col items-center justify-center gap-0.5 transition-all ${
                                                                        draggingItem && dragStatus && !dragStatus.ok
                                                                            ? "border-danger-300 dark:border-danger-500/40 text-danger-600 dark:text-danger-400"
                                                                            : draggingItem && dragStatus?.ok
                                                                                ? "border-emerald-400 text-emerald-600 dark:text-emerald-400"
                                                                                : "border-slate-200 dark:border-slate-800 text-slate-400 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50/30 dark:hover:bg-primary-500/5"
                                                                    }`}
                                                                >
                                                                    {draggingItem && dragStatus && !dragStatus.ok ? (
                                                                        <span className="text-xs font-semibold px-1 text-center leading-tight">
                                                                            {dragStatus.short}
                                                                        </span>
                                                                    ) : (
                                                                        <>
                                                                            <Icon icon="ph:plus-bold" className="text-sm" />
                                                                            <span className="text-xs font-medium">
                                                                                {draggingItem ? "Drop here" : "Assign"}
                                                                            </span>
                                                                        </>
                                                                    )}
                                                                </button>
                                                            )}
                                                        </td>
                                                    );
                                                })
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Quick Assign / Edit Cell Modal */}
            <Modal
                title={cellModal?.existingEntry ? "Edit Scheduled Period" : "Assign Period"}
                activeModal={Boolean(cellModal)}
                onClose={() => !savingCell && setCellModal(null)}
                className="max-w-lg"
            >
                {cellModal && (
                    <form onSubmit={handleSaveCell} className="space-y-4">
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                            <div>
                                <div className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                                    {currentDayObj?.name} &middot; {cellModal.slot.SlotName}
                                </div>
                                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                                    {cellModal.col.label}
                                </div>
                            </div>
                            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                                {formatTime12(cellModal.slot.StartTime)} – {formatTime12(cellModal.slot.EndTime)}
                            </span>
                        </div>

                        <Select
                            label="Subject"
                            options={
                                cellModal.col.classSubjects?.length > 0
                                    ? cellModal.col.classSubjects.map((s) => ({ value: s.ID, label: s.Name }))
                                    : subjectOptions
                            }
                            value={cellForm.subjectID}
                            onChange={(val) => setCellForm((p) => ({ ...p, subjectID: val }))}
                            isSearchable
                            placeholder="Select subject..."
                            icon="ph:book-open-bold"
                        />

                        <Select
                            label="Teacher"
                            options={teacherOptions}
                            value={cellForm.staffID}
                            onChange={(val) => setCellForm((p) => ({ ...p, staffID: val }))}
                            isSearchable
                            placeholder="Select teacher..."
                            icon="ph:chalkboard-teacher-bold"
                        />

                        {cellForm.staffID && (
                            <div className="text-xs text-slate-500 flex items-center gap-1.5 -mt-2">
                                <Icon icon="ph:clock" className="text-sm text-primary-500" />
                                <span>
                                    Available time:{" "}
                                    <strong>
                                        {getTeacherWindowSummary(
                                            staff.find((s) => s.ID === cellForm.staffID.value)?.Availability
                                        )}
                                    </strong>
                                </span>
                            </div>
                        )}

                        {!modalValidation.ok && (
                            <div className="p-3 rounded-xl bg-danger-500/10 border border-danger-500/25 flex items-start gap-2.5 text-xs text-danger-600 dark:text-danger-400">
                                <Icon icon="ph:warning-circle-fill" className="text-base shrink-0 mt-0.5" />
                                <span className="font-medium leading-snug">{modalValidation.reason}</span>
                            </div>
                        )}

                        <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                            {cellModal.existingEntry ? (
                                <Button
                                    type="button"
                                    text="Remove"
                                    icon="ph:trash-bold"
                                    className="btn-outline-danger btn-sm"
                                    onClick={async () => {
                                        await handleRemoveEntry(cellModal.existingEntry.ID);
                                        setCellModal(null);
                                    }}
                                />
                            ) : (
                                <span />
                            )}
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    text="Cancel"
                                    className="btn-light"
                                    disabled={savingCell}
                                    onClick={() => setCellModal(null)}
                                />
                                <Button
                                    type="submit"
                                    text={cellModal.existingEntry ? "Update Slot" : "Assign Slot"}
                                    icon="ph:check-bold"
                                    className="btn-primary disabled:opacity-50"
                                    loading={savingCell}
                                    disabled={!modalValidation.ok || savingCell}
                                />
                            </div>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Define / Edit Period Modal */}
            <Modal
                title={editingPeriodId ? "Edit Period" : "Define New Period"}
                activeModal={periodModalOpen}
                onClose={() => !savingPeriod && setPeriodModalOpen(false)}
                className="max-w-lg"
            >
                <form onSubmit={handleSavePeriod} className="space-y-4">
                    <Textinput
                        label="Period Name"
                        placeholder="e.g. Period 1, Session 1, Lunch Break"
                        value={periodForm.slotName}
                        onChange={(e) => setPeriodForm({ ...periodForm, slotName: e.target.value })}
                        icon="ph:text-t-bold"
                        required
                    />
                    {shiftsEnabled && (
                        <Select
                            label="Shift"
                            options={[
                                { value: "Morning", label: "Morning Shift" },
                                { value: "Afternoon", label: "Afternoon Shift" },
                            ]}
                            value={{ value: periodForm.shift, label: `${periodForm.shift} Shift` }}
                            onChange={(v) => setPeriodForm({ ...periodForm, shift: v?.value || "Morning" })}
                            icon="ph:sun-duotone"
                        />
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Textinput
                            type="time"
                            label="Start Time"
                            value={periodForm.startTime}
                            onChange={(e) => setPeriodForm({ ...periodForm, startTime: e.target.value })}
                            icon="ph:clock-bold"
                            required
                        />
                        <Textinput
                            type="time"
                            label="End Time"
                            value={periodForm.endTime}
                            onChange={(e) => setPeriodForm({ ...periodForm, endTime: e.target.value })}
                            icon="ph:clock-afternoon-bold"
                            required
                        />
                    </div>
                    {periodValidation.error && (
                        <div className="p-3 rounded-xl bg-danger-500/10 border border-danger-500/25 flex items-start gap-2.5 text-xs text-danger-600 dark:text-danger-400">
                            <Icon icon="ph:warning-circle-fill" className="text-base shrink-0 mt-0.5" />
                            <span className="font-medium leading-snug">{periodValidation.error}</span>
                        </div>
                    )}
                    <div className="pt-1">
                        <Checkbox
                            label="This is a Break / Non-teaching slot"
                            value={periodForm.isBreak}
                            onChange={() => setPeriodForm({ ...periodForm, isBreak: !periodForm.isBreak })}
                        />
                    </div>
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2.5">
                        <Button
                            type="button"
                            text="Cancel"
                            className="btn-light"
                            disabled={savingPeriod}
                            onClick={() => setPeriodModalOpen(false)}
                        />
                        <Button
                            type="submit"
                            text={editingPeriodId ? "Update Period" : "Save Period"}
                            icon="ph:check-bold"
                            className="btn-primary disabled:opacity-50"
                            loading={savingPeriod}
                            disabled={Boolean(periodValidation.error) || savingPeriod}
                        />
                    </div>
                </form>
            </Modal>

            {/* Smart Auto-Assign Modal */}
            <Modal
                title="Smart Auto-Assign Timetable"
                activeModal={autoModalOpen}
                onClose={() => !autoRunning && setAutoModalOpen(false)}
                className="max-w-2xl"
            >
                <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-primary-50 dark:bg-primary-500/10 border border-primary-100 dark:border-primary-500/25 text-xs text-slate-700 dark:text-slate-200 space-y-1">
                        <p className="font-semibold text-primary-700 dark:text-primary-300 mb-0">
                            Automatic Conflict-Free Scheduling ({activeShift} Shift)
                        </p>
                        <p className="mb-0 leading-relaxed">
                            Assigns teachers and subjects across free slots while strictly respecting teacher available time windows (ignoring days), avoiding teacher double-booking, keeping each class subject consistent with one teacher, and obeying your school&apos;s half-days and off days.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setAutoScope("current")}
                            className={`p-3 rounded-xl border text-left transition-all ${
                                autoScope === "current"
                                    ? "border-primary-500 bg-primary-50/70 dark:bg-primary-500/15"
                                    : "border-slate-200 dark:border-slate-700"
                            }`}
                        >
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                                {currentDayObj?.name} Only
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                                Fill slots for the selected day
                            </div>
                        </button>
                        <button
                            type="button"
                            onClick={() => setAutoScope("all")}
                            className={`p-3 rounded-xl border text-left transition-all ${
                                autoScope === "all"
                                    ? "border-primary-500 bg-primary-50/70 dark:bg-primary-500/15"
                                    : "border-slate-200 dark:border-slate-700"
                            }`}
                        >
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                                All Working Days
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                                Full weekly schedule ({daysWithStatus.filter((d) => d.status !== "off").length} days)
                            </div>
                        </button>
                    </div>

                    <Checkbox
                        label="Clear existing entries in selected scope before auto-assigning"
                        value={autoClearExisting}
                        onChange={() => setAutoClearExisting(!autoClearExisting)}
                    />

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2.5">
                        <Button
                            type="button"
                            text="Cancel"
                            className="btn-light"
                            disabled={autoRunning}
                            onClick={() => setAutoModalOpen(false)}
                        />
                        <Button
                            type="button"
                            text={autoRunning ? "Scheduling..." : "Run Auto-Assign"}
                            icon="ph:magic-wand-bold"
                            className="btn-primary"
                            loading={autoRunning}
                            onClick={handleAutoAssign}
                        />
                    </div>
                </div>
            </Modal>

            {/* Copy Day Modal */}
            <Modal
                title={`Copy ${currentDayObj?.name}'s Schedule`}
                activeModal={copyModalOpen}
                onClose={() => !copying && setCopyModalOpen(false)}
                className="max-w-md"
            >
                <div className="space-y-4">
                    <p className="text-xs text-slate-500 mb-0">
                        Select which working days should receive a copy of <strong>{currentDayObj?.name}</strong>&apos;s {activeShift} Shift schedule (periods outside a day&apos;s half-day cutoff are automatically skipped):
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {daysWithStatus
                            .filter((d) => d.status !== "off" && d.value !== activeDay)
                            .map((d) => {
                                const selected = copyTargets.includes(d.value);
                                return (
                                    <button
                                        key={d.value}
                                        type="button"
                                        onClick={() =>
                                            setCopyTargets((prev) =>
                                                selected ? prev.filter((x) => x !== d.value) : [...prev, d.value]
                                            )
                                        }
                                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                                            selected
                                                ? "bg-gradient-to-br from-primary-500 to-secondary-500 border-transparent text-white shadow-sm shadow-primary-500/25"
                                                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                                        }`}
                                    >
                                        {d.name} {d.status === "half" ? "(Half)" : ""}
                                    </button>
                                );
                            })}
                    </div>
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2.5">
                        <Button
                            type="button"
                            text="Cancel"
                            className="btn-light"
                            disabled={copying}
                            onClick={() => setCopyModalOpen(false)}
                        />
                        <Button
                            type="button"
                            text={copying ? "Copying..." : "Copy Schedule"}
                            icon="ph:copy-bold"
                            className="btn-primary"
                            loading={copying}
                            onClick={handleCopyDay}
                        />
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default TimetableManager;
