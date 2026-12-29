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
import ReportViewer from "@/components/ui/ReportViewer";
import TimetableReport from "@/components/ui/TimetableReport";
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
    "bg-gradient-to-br from-violet-100/90 via-purple-50 to-indigo-100/80 text-violet-900 dark:from-violet-500/20 dark:via-purple-500/10 dark:to-indigo-500/20 dark:text-violet-100",
    "bg-gradient-to-br from-sky-100/90 via-blue-50 to-cyan-100/80 text-sky-900 dark:from-sky-500/20 dark:via-blue-500/10 dark:to-cyan-500/20 dark:text-sky-100",
    "bg-gradient-to-br from-emerald-100/90 via-teal-50 to-green-100/80 text-emerald-900 dark:from-emerald-500/20 dark:via-teal-500/10 dark:to-green-500/20 dark:text-emerald-100",
    "bg-gradient-to-br from-amber-100/90 via-yellow-50 to-orange-100/80 text-amber-900 dark:from-amber-500/20 dark:via-yellow-500/10 dark:to-orange-500/20 dark:text-amber-100",
    "bg-gradient-to-br from-rose-100/90 via-pink-50 to-fuchsia-100/80 text-rose-900 dark:from-rose-500/20 dark:via-pink-500/10 dark:to-fuchsia-500/20 dark:text-rose-100",
    "bg-gradient-to-br from-cyan-100/90 via-teal-50 to-sky-100/80 text-cyan-900 dark:from-cyan-500/20 dark:via-teal-500/10 dark:to-sky-500/20 dark:text-cyan-100",
    "bg-gradient-to-br from-indigo-100/90 via-blue-50 to-violet-100/80 text-indigo-900 dark:from-indigo-500/20 dark:via-blue-500/10 dark:to-violet-500/20 dark:text-indigo-100",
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

    // Versioning (Draft -> Publish -> Dated Archive)
    const [versions, setVersions] = useState([]);
    const [isDraft, setIsDraft] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [restoringVersionId, setRestoringVersionId] = useState(null);
    const [printPayload, setPrintPayload] = useState(null);
    const [loadingPrintVersionId, setLoadingPrintVersionId] = useState(null);

    const handlePrintCurrent = () => {
        const latestPublished = versions.find((v) => v.Status === "published");
        setPrintPayload({
            shift: activeShift,
            dayValue: activeDay,
            slots: shiftSlots,
            entries: allEntries,
            columns,
            status: isDraft ? "draft" : "published",
            versionLabel: isDraft
                ? "Unpublished Draft"
                : latestPublished?.VersionLabel || "Current Schedule",
            publishedAt: isDraft ? null : latestPublished?.PublishedAt || null,
        });
    };

    const handlePrintVersion = async (v) => {
        if (loadingPrintVersionId) return;
        setLoadingPrintVersionId(v.ID);
        try {
            const res = await get(`/academic/timetable/versions/${v.ID}`);
            const data = res?.data || {};
            const snap = data.snapshot || { slots: [], entries: [] };
            setPrintPayload({
                shift: v.Shift || activeShift,
                dayValue: activeDay,
                slots: snap.slots || [],
                entries: snap.entries || [],
                columns: [],
                status: v.Status === "published" ? "published" : "archived",
                versionLabel: v.VersionLabel,
                publishedAt: v.PublishedAt,
            });
        } catch (err) {
            toast.error("Failed to load version for printing");
        } finally {
            setLoadingPrintVersionId(null);
        }
    };

    const fetchVersions = useCallback(async (shiftVal) => {
        try {
            const res = await get(`/academic/timetable/versions?shift=${encodeURIComponent(shiftVal || "Morning")}`);
            setVersions(Array.isArray(res?.data) ? res.data : []);
        } catch (_) {}
    }, []);

    useEffect(() => {
        fetchVersions(activeShift);
    }, [activeShift, fetchVersions]);

    const handlePublishSchedule = async () => {
        if (publishing) return;
        setPublishing(true);
        try {
            const res = await post("/academic/timetable/publish", { shift: activeShift });
            toast.success(res?.data?.message || "Schedule published and previous version archived");
            setIsDraft(false);
            fetchVersions(activeShift);
        } catch (err) {
            toast.error(err.response?.data || "Failed to publish schedule");
        } finally {
            setPublishing(false);
        }
    };

    const handleRestoreVersion = async (v) => {
        if (restoringVersionId) return;
        setRestoringVersionId(v.ID);
        try {
            const res = await post(`/academic/timetable/versions/${v.ID}/restore`, {});
            toast.success(res?.data?.message || "Version restored as Draft");
            setIsDraft(true);
            setHistoryModalOpen(false);
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Failed to restore version");
        } finally {
            setRestoringVersionId(null);
        }
    };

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
                halfDayShift: cfg?.halfDayShift || null,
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
            if (currentDayObj.status === "half" && shiftsEnabled && currentDayObj.halfDayShift) {
                if (currentDayObj.halfDayShift === "morning" && isAfternoon) {
                    return { ok: false, short: "Shift Off", reason: `${currentDayObj.name} Afternoon shift is Off (Half Day — Morning only).` };
                }
                if (currentDayObj.halfDayShift === "afternoon" && !isAfternoon) {
                    return { ok: false, short: "Shift Off", reason: `${currentDayObj.name} Morning shift is Off (Half Day — Afternoon only).` };
                }
            }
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
                if (subjectID) {
                    const assignedSubIds = Array.isArray(teacher.SubjectIDs)
                        ? teacher.SubjectIDs.map(Number)
                        : [];
                    if (!assignedSubIds.includes(Number(subjectID))) {
                        return {
                            ok: false,
                            short: "Subject mismatch",
                            reason: `${teacher.FirstName} ${teacher.LastName} is not assigned to teach this subject. Map the subject in Staff Management first.`,
                        };
                    }
                }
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
                setIsDraft(true);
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
                setIsDraft(true);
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
            setIsDraft(true);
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
        const selectedSubId = paletteSubject ? Number(paletteSubject.value) : null;
        return staff.filter((t) => {
            const subIds = Array.isArray(t.SubjectIDs) ? t.SubjectIDs.map(Number) : [];
            if (subIds.length === 0) return false;
            if (selectedSubId && !subIds.includes(selectedSubId)) return false;
            const name = `${t.FirstName || ""} ${t.LastName || ""}`.toLowerCase();
            return !q || name.includes(q);
        });
    }, [staff, paletteSearch, paletteSubject]);

    const modalSubjectOptions = useMemo(() => {
        const base =
            cellModal?.col?.classSubjects?.length > 0
                ? cellModal.col.classSubjects.map((s) => ({ value: s.ID, label: s.Name }))
                : subjectOptions;
        if (!cellForm.staffID) return base;
        const teacher = staff.find((t) => Number(t.ID) === Number(cellForm.staffID.value));
        const subIds = Array.isArray(teacher?.SubjectIDs) ? teacher.SubjectIDs.map(Number) : [];
        return base.filter((opt) => subIds.includes(Number(opt.value)));
    }, [cellModal, subjectOptions, cellForm.staffID, staff]);

    const modalTeacherOptions = useMemo(() => {
        const selectedSubId = cellForm.subjectID ? Number(cellForm.subjectID.value) : null;
        return staff
            .filter((t) => {
                const subIds = Array.isArray(t.SubjectIDs) ? t.SubjectIDs.map(Number) : [];
                if (subIds.length === 0) return false;
                if (selectedSubId && !subIds.includes(selectedSubId)) return false;
                return true;
            })
            .map((t) => ({
                value: t.ID,
                label: `${t.FirstName || ""} ${t.LastName || ""}`.trim(),
                availability: t.Availability,
            }));
    }, [staff, cellForm.subjectID]);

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

                        <button
                            type="button"
                            onClick={handlePrintCurrent}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-400 hover:text-primary-600 transition-colors"
                            title="Print current or draft timetable"
                        >
                            <Icon icon="ph:printer-bold" className="text-sm" />
                            <span>Print</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                fetchVersions(activeShift);
                                setHistoryModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-400 hover:text-primary-600 transition-colors"
                            title="View Archived Versions"
                        >
                            <Icon icon="ph:clock-counter-clockwise-bold" className="text-sm" />
                            <span>History{versions.length > 0 ? ` (${versions.length})` : ""}</span>
                        </button>

                        {isDraft && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                Draft
                            </span>
                        )}

                        <button
                            type="button"
                            disabled={publishing || !isDraft}
                            onClick={handlePublishSchedule}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-colors ${
                                isDraft
                                    ? "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                                    : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none"
                            }`}
                            title={isDraft ? "Publish current draft and archive previous version" : "Make changes to enable publishing"}
                        >
                            <Icon icon={publishing ? "ph:spinner-gap-bold animate-spin" : "ph:cloud-arrow-up-bold"} className="text-sm" />
                            <span>{publishing ? "Publishing..." : "Publish"}</span>
                        </button>
                    </div>
                </div>

                {/* Day Selector Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                    {daysWithStatus.map((d) => {
                        const isActive = d.value === activeDay;
                        const isOff = d.status === "off";
                        const isHalf = d.status === "half";
                        const isHalfShiftOff =
                            isHalf &&
                            shiftsEnabled &&
                            d.halfDayShift &&
                            ((d.halfDayShift === "morning" && activeShift === "Afternoon") ||
                                (d.halfDayShift === "afternoon" && activeShift === "Morning"));
                        const dayHours = isHalfShiftOff
                            ? "Shift Off"
                            : activeShift === "Afternoon"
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
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <Icon icon="ph:chalkboard-teacher-duotone" className="w-9 h-9 text-primary-500 shrink-0" />
                            <div className="min-w-0">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                    Drag &amp; Drop Teacher Palette
                                </h3>
                                <p className="text-xs text-slate-500 mb-0">
                                    Pick a subject and drag any teacher into a free period cell (or click any cell directly to assign).
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:flex xl:items-center gap-2.5 w-full xl:w-auto shrink-0">
                            <div className="w-full xl:w-64">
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
                            <div className="w-full xl:w-56">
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
                    <div className="p-10 text-center">
                        <Icon icon="ph:graduation-cap-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                        <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                            No Classes Available Yet
                        </h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                            Add classes and sections in Academic Setup to build your timetable matrix.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800">
                                    <th className="sticky left-0 z-20 bg-slate-50 dark:bg-[#14161F] px-4 py-3.5 text-left min-w-[195px] border-r border-slate-200/80 dark:border-slate-800">
                                        <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                                            <Icon icon="ph:chalkboard-teacher-duotone" className="text-base text-primary-500" />
                                            <span>Classes ({activeShift})</span>
                                        </div>
                                    </th>
                                    {shiftSlots.map((slot) => {
                                        const isBreak = Boolean(slot.IsBreak);
                                        if (!isBreak) periodCounter += 1;
                                        const currentNum = periodCounter;
                                        const dayWindow = isSlotWithinDayHours(slot);
                                        return (
                                            <th
                                                key={slot.ID}
                                                className={`px-3 py-3 text-left border-r last:border-r-0 border-slate-200/70 dark:border-slate-800 align-top ${
                                                    isBreak
                                                        ? "min-w-[125px] bg-amber-50/60 dark:bg-amber-500/10"
                                                        : "min-w-[185px]"
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <div
                                                            className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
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
                                                            <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                                                {formatTime12(slot.StartTime)} – {formatTime12(slot.EndTime)}
                                                            </div>
                                                            {!dayWindow.ok && !isBreak && (
                                                                <span className="inline-block mt-0.5 px-1.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-medium">
                                                                    {dayWindow.short}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-0.5 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditPeriodModal(slot)}
                                                            className="p-1 rounded text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                                            title="Rename / Edit Period"
                                                        >
                                                            <Icon icon="ph:pencil-simple-bold" className="text-xs" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeletePeriod(slot)}
                                                            className="p-1 rounded text-slate-400 hover:text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-500/10 transition-colors"
                                                            title="Delete Period"
                                                        >
                                                            <Icon icon="ph:trash-bold" className="text-xs" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </th>
                                        );
                                    })}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                                {columns.map((col) => {
                                    const filledInCol = shiftSlots.filter(
                                        (s) => !s.IsBreak && dayEntryMap.has(`${s.ID}:${col.key}`)
                                    ).length;
                                    const activePeriods = shiftSlots.filter(
                                        (s) => !s.IsBreak && isSlotWithinDayHours(s).ok
                                    ).length;

                                    return (
                                        <tr key={col.key}>
                                            {/* Sticky First Column: Class / Section */}
                                            <td className="sticky left-0 z-10 bg-white dark:bg-[#14161F] px-4 py-3 border-r border-slate-200/80 dark:border-slate-800 align-middle">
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
                                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                                                        {filledInCol}/{activePeriods}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* Period Cells */}
                                            {shiftSlots.map((slot) => {
                                                const isBreak = Boolean(slot.IsBreak);
                                                const dayWindow = isSlotWithinDayHours(slot);
                                                const cellKey = `${slot.ID}:${col.key}`;

                                                if (isBreak) {
                                                    return (
                                                        <td
                                                            key={cellKey}
                                                            className="px-2 py-3 border-r last:border-r-0 border-slate-200/70 dark:border-slate-800 bg-amber-50/40 dark:bg-amber-500/5 text-center align-middle"
                                                        >
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                                                                <Icon icon="ph:coffee-duotone" className="text-xs" />
                                                                Break
                                                            </span>
                                                        </td>
                                                    );
                                                }

                                                const entry = dayEntryMap.get(cellKey);
                                                const isHover = hoverCellKey === cellKey;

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

                                                const isTeacherLeft = Boolean(entry?.TeacherInactive) || (entry && !String(entry.StaffName || "").trim());
                                                const subjectStyle = entry
                                                    ? isTeacherLeft
                                                        ? "bg-slate-100/90 text-slate-400 dark:bg-slate-800/60 dark:text-slate-500"
                                                        : subjectColorMap.get(entry.SubjectID) || SUBJECT_PALETTES[0]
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
                                                        className={`${entry && dayWindow.ok ? "p-0 h-px" : "p-2"} border-r last:border-r-0 border-slate-200/70 dark:border-slate-800 align-middle transition-colors ${entry && dayWindow.ok && !draggingItem ? subjectStyle : ""} ${dropHighlight}`}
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
                                                                className="group/card relative h-full min-h-[68px] flex flex-col justify-between cursor-grab active:cursor-grabbing p-3 transition-opacity hover:opacity-90"
                                                            >
                                                                <div className="pr-5 text-xs font-bold leading-snug truncate">
                                                                    {entry.SubjectName}
                                                                </div>
                                                                <div className={`mt-1 flex items-center gap-1.5 text-xs truncate ${isTeacherLeft ? "text-slate-400 italic" : "opacity-80"}`}>
                                                                    <Icon icon={isTeacherLeft ? "ph:user-minus-bold" : "ph:user-circle-bold"} className="text-sm shrink-0" />
                                                                    <span className="truncate">
                                                                        {isTeacherLeft ? "Teacher Left — Assign New" : entry.StaffName}
                                                                    </span>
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
                                            })}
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
                            options={modalSubjectOptions}
                            value={cellForm.subjectID}
                            onChange={(val) =>
                                setCellForm((p) => {
                                    let nextStaff = p.staffID;
                                    if (val && nextStaff) {
                                        const t = staff.find((s) => Number(s.ID) === Number(nextStaff.value));
                                        const subIds = Array.isArray(t?.SubjectIDs) ? t.SubjectIDs.map(Number) : [];
                                        if (!subIds.includes(Number(val.value))) {
                                            nextStaff = null;
                                        }
                                    }
                                    return { ...p, subjectID: val, staffID: nextStaff };
                                })
                            }
                            isSearchable
                            placeholder="Select subject..."
                            icon="ph:book-open-bold"
                        />

                        <Select
                            label="Teacher"
                            options={modalTeacherOptions}
                            value={cellForm.staffID}
                            onChange={(val) => setCellForm((p) => ({ ...p, staffID: val }))}
                            isSearchable
                            placeholder={
                                cellForm.subjectID && modalTeacherOptions.length === 0
                                    ? "No teacher assigned to this subject"
                                    : "Select teacher..."
                            }
                            icon="ph:chalkboard-teacher-bold"
                        />
                        {cellForm.subjectID && modalTeacherOptions.length === 0 && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 -mt-2 mb-0">
                                No teacher is mapped to this subject yet. Assign it in Staff Management first.
                            </p>
                        )}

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

            {/* Version History Modal */}
            <Modal
                title={`Timetable Version History (${activeShift})`}
                activeModal={historyModalOpen}
                onClose={() => setHistoryModalOpen(false)}
                className="max-w-2xl"
            >
                <div className="space-y-3">
                    {versions.length === 0 ? (
                        <div className="py-8 text-center">
                            <div className="h-12 w-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-2.5 text-slate-400">
                                <Icon icon="ph:clock-counter-clockwise-duotone" className="w-6 h-6" />
                            </div>
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1">
                                No Published Versions Yet
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                                Click <strong>Publish Schedule</strong> to save a dated version. Publishing a new update automatically archives the previous schedule.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                            {versions.map((v) => {
                                const isPublished = v.Status === "published";
                                return (
                                    <div
                                        key={v.ID}
                                        className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-[#2f3336] bg-white dark:bg-[#14161F]"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                                                    {v.VersionLabel}
                                                </span>
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                                        isPublished
                                                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                                                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                                    }`}
                                                >
                                                    {isPublished ? "Published" : "Archived"}
                                                </span>
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                {v.EntryCount} periods • {new Date(v.PublishedAt).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            <Button
                                                type="button"
                                                text={loadingPrintVersionId === v.ID ? "..." : "Print"}
                                                icon="ph:printer-bold"
                                                className="btn-light h-9 px-3 text-xs whitespace-nowrap shrink-0"
                                                disabled={Boolean(loadingPrintVersionId)}
                                                onClick={() => handlePrintVersion(v)}
                                            />
                                            {!isPublished && (
                                                <Button
                                                    type="button"
                                                    text={restoringVersionId === v.ID ? "Restoring..." : "Restore as Draft"}
                                                    className="btn-light h-9 px-3.5 text-xs whitespace-nowrap shrink-0"
                                                    disabled={Boolean(restoringVersionId)}
                                                    onClick={() => handleRestoreVersion(v)}
                                                />
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </Modal>

            {/* Print Timetable Report Viewer */}
            {printPayload && (
                <ReportViewer
                    title={`Timetable — ${printPayload.versionLabel || printPayload.shift}`}
                    orientation="landscape"
                    onClose={() => setPrintPayload(null)}
                >
                    <TimetableReport {...printPayload} />
                </ReportViewer>
            )}
        </div>
    );
};

export default TimetableManager;
