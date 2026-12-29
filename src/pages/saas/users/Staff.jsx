import React, { useState, useEffect, useMemo } from "react";
import { get, post, put, del } from "@/lib/apiClient";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import MultiSelect from "@/components/ui/MultiSelect";
import { toast } from "@/components/ui/NotificationCenter";
import Checkbox from "@/components/ui/Checkbox";
import DataTable from "@/components/ui/DataTable";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import { formatDate } from "@/lib/utils";

const ALL_WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const isTeachingRoleName = (roleName) =>
    /teacher|instructor|faculty|lecturer|trainer|tutor/i.test(String(roleName || ""));

const toMinutes = (hhmm) => {
    if (!hhmm || typeof hhmm !== "string") return null;
    const [h, m] = hhmm.slice(0, 5).split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
};

const fromMinutes = (mins) => {
    const clamped = Math.max(0, Math.min(23 * 60 + 59, mins));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

const formatTime12h = (hhmm) => {
    const mins = toMinutes(hhmm);
    if (mins === null) return "--:--";
    const h24 = Math.floor(mins / 60);
    const m = mins % 60;
    const period = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
};

const formatDuration = (start, end) => {
    const s = toMinutes(start);
    const e = toMinutes(end);
    if (s === null || e === null || e <= s) return "--";
    const diff = e - s;
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
};

const getDayOpenInfo = (dayName, schoolInfo) => {
    const sc = schoolInfo?.scheduleConfig;
    const dayCfg = sc?.days?.[dayName];
    const fallbackStart = schoolInfo?.startTime || "08:00";
    const fallbackEnd = schoolInfo?.endTime || "14:00";

    if (dayCfg?.status === "off") {
        return { isOff: true, isHalf: false, windows: [], label: "Institute Closed" };
    }

    const rawWindows = [];
    const mStart = (dayCfg?.startTime || fallbackStart).slice(0, 5);
    const mEnd = (dayCfg?.endTime || fallbackEnd).slice(0, 5);
    if (toMinutes(mStart) !== null && toMinutes(mEnd) !== null && toMinutes(mStart) < toMinutes(mEnd)) {
        rawWindows.push({ start: mStart, end: mEnd });
    }

    if (sc?.shiftsEnabled && dayCfg?.afternoonStart && dayCfg?.afternoonEnd) {
        const aStart = dayCfg.afternoonStart.slice(0, 5);
        const aEnd = dayCfg.afternoonEnd.slice(0, 5);
        if (toMinutes(aStart) !== null && toMinutes(aEnd) !== null && toMinutes(aStart) < toMinutes(aEnd)) {
            rawWindows.push({ start: aStart, end: aEnd });
        }
    }

    rawWindows.sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    const merged = [];
    for (const w of rawWindows) {
        if (merged.length === 0) {
            merged.push({ ...w });
        } else {
            const last = merged[merged.length - 1];
            if (toMinutes(w.start) <= toMinutes(last.end)) {
                if (toMinutes(w.end) > toMinutes(last.end)) last.end = w.end;
            } else {
                merged.push({ ...w });
            }
        }
    }

    const label = merged.map((w) => `${formatTime12h(w.start)} – ${formatTime12h(w.end)}`).join(", ");
    return {
        isOff: merged.length === 0,
        isHalf: dayCfg?.status === "half",
        windows: merged,
        label: label || "Institute Closed",
    };
};

const isWithinOpenWindows = (start, end, windows) => {
    const s = toMinutes(start);
    const e = toMinutes(end);
    if (s === null || e === null || e <= s) return false;
    return windows.some((w) => s >= toMinutes(w.start) && e <= toMinutes(w.end));
};

const buildStartTimeOptions = (windows, currentVal) => {
    const set = new Set();
    windows.forEach((w) => {
        const s = toMinutes(w.start);
        const e = toMinutes(w.end);
        set.add(w.start);
        const firstStep = Math.ceil(s / 15) * 15;
        for (let t = firstStep; t < e; t += 15) {
            set.add(fromMinutes(t));
        }
    });
    const validSorted = Array.from(set).sort((a, b) => toMinutes(a) - toMinutes(b));
    const options = validSorted.map((t) => ({ value: t, label: formatTime12h(t), invalid: false }));
    if (currentVal && !set.has(currentVal.slice(0, 5))) {
        options.unshift({
            value: currentVal.slice(0, 5),
            label: `${formatTime12h(currentVal)} (Outside)`,
            invalid: true,
        });
    }
    return options;
};

const buildEndTimeOptions = (windows, startTime, currentVal) => {
    const s = toMinutes(startTime);
    const matchingWindow =
        s !== null
            ? windows.find((w) => s >= toMinutes(w.start) && s < toMinutes(w.end))
            : null;
    const targetWindows = matchingWindow ? [matchingWindow] : windows;

    const set = new Set();
    targetWindows.forEach((w) => {
        const ws = toMinutes(w.start);
        const we = toMinutes(w.end);
        const minEnd = s !== null ? Math.max(ws, s) : ws;
        const firstStep = Math.floor(minEnd / 15) * 15 + 15;
        for (let t = firstStep; t <= we; t += 15) {
            if (t > minEnd) set.add(fromMinutes(t));
        }
        if (we > minEnd) set.add(w.end);
    });

    const validSorted = Array.from(set).sort((a, b) => toMinutes(a) - toMinutes(b));
    const options = validSorted.map((t) => ({ value: t, label: formatTime12h(t), invalid: false }));
    if (currentVal && !set.has(currentVal.slice(0, 5))) {
        options.unshift({
            value: currentVal.slice(0, 5),
            label: `${formatTime12h(currentVal)} (Outside)`,
            invalid: true,
        });
    }
    return options;
};

const validateDayShifts = (daySlots, dayInfo) => {
    return daySlots.map((slot, i) => {
        if (dayInfo.isOff) return "Institute is closed on this day.";
        const s = toMinutes(slot.startTime);
        const e = toMinutes(slot.endTime);
        if (s === null || e === null || e <= s) return "End time must be after start time.";
        if (!isWithinOpenWindows(slot.startTime, slot.endTime, dayInfo.windows)) {
            return `Outside institute hours (${dayInfo.label}).`;
        }
        const overlaps = daySlots.some((other, j) => {
            if (i === j) return false;
            const os = toMinutes(other.startTime);
            const oe = toMinutes(other.endTime);
            if (os === null || oe === null || oe <= os) return false;
            return s < oe && os < e;
        });
        if (overlaps) return "Overlaps with another shift.";
        return null;
    });
};

const findNextSplitShift = (daySlots, dayInfo) => {
    if (dayInfo.isOff || dayInfo.windows.length === 0) return null;
    const sortedSlots = [...daySlots]
        .filter((s) => toMinutes(s.startTime) !== null && toMinutes(s.endTime) !== null && toMinutes(s.endTime) > toMinutes(s.startTime))
        .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

    for (const w of dayInfo.windows) {
        const ws = toMinutes(w.start);
        const we = toMinutes(w.end);
        let cursor = ws;
        for (const sl of sortedSlots) {
            const ss = toMinutes(sl.startTime);
            const se = toMinutes(sl.endTime);
            if (se <= ws || ss >= we) continue;
            if (ss - cursor >= 15) {
                return { startTime: fromMinutes(cursor), endTime: fromMinutes(Math.min(ss, we)) };
            }
            cursor = Math.max(cursor, Math.min(se, we));
        }
        if (we - cursor >= 15) {
            return { startTime: fromMinutes(cursor), endTime: fromMinutes(we) };
        }
    }

    // All open time already covered — fall back to last window so user can adjust
    const lastW = dayInfo.windows[dayInfo.windows.length - 1];
    return { startTime: lastW.start, endTime: lastW.end };
};

const StaffAvailabilityEditor = ({ value, onChange, schoolInfo }) => {
    const sundayInfo = useMemo(() => getDayOpenInfo("Sunday", schoolInfo), [schoolInfo]);
    const hasSundaySlot = useMemo(() => value.some((s) => s.day === "Sunday"), [value]);
    const [includeSunday, setIncludeSunday] = useState(false);

    useEffect(() => {
        if (!sundayInfo.isOff || hasSundaySlot) {
            setIncludeSunday(true);
        }
    }, [sundayInfo.isOff, hasSundaySlot]);

    const visibleDays = includeSunday ? ALL_WEEK_DAYS : ALL_WEEK_DAYS.slice(0, 6);

    const toggleDay = (dayName, dayInfo, isActive) => {
        if (dayInfo.isOff) {
            if (isActive) {
                onChange(value.filter((s) => s.day !== dayName));
            }
            return;
        }
        if (isActive) {
            onChange(value.filter((s) => s.day !== dayName));
        } else {
            const firstW = dayInfo.windows[0];
            onChange([...value, { day: dayName, startTime: firstW.start, endTime: firstW.end }]);
        }
    };

    const addShift = (dayName, dayInfo) => {
        if (dayInfo.isOff) return;
        const daySlots = value.filter((s) => s.day === dayName);
        if (daySlots.length === 0) {
            const firstW = dayInfo.windows[0];
            onChange([...value, { day: dayName, startTime: firstW.start, endTime: firstW.end }]);
            return;
        }
        const nextSlot = findNextSplitShift(daySlots, dayInfo);
        if (nextSlot) {
            onChange([...value, { day: dayName, ...nextSlot }]);
        }
    };

    const removeSlot = (globalIndex) => {
        const next = [...value];
        next.splice(globalIndex, 1);
        onChange(next);
    };

    const updateSlot = (globalIndex, field, newVal, dayInfo) => {
        const next = [...value];
        const current = { ...next[globalIndex], [field]: newVal };
        if (field === "startTime") {
            const ns = toMinutes(newVal);
            const ce = toMinutes(current.endTime);
            const matchingW = dayInfo.windows.find((w) => ns >= toMinutes(w.start) && ns < toMinutes(w.end));
            if (matchingW) {
                const we = toMinutes(matchingW.end);
                if (ce === null || ce <= ns || ce > we) {
                    current.endTime = matchingW.end;
                }
            }
        }
        next[globalIndex] = current;
        onChange(next);
    };

    const copyDayToOthers = (sourceDay) => {
        const sourceSlots = value.filter((s) => s.day === sourceDay);
        if (sourceSlots.length === 0) return;

        const targetDays = visibleDays.filter((d) => d !== sourceDay);
        const next = value.filter((s) => s.day === sourceDay || !targetDays.includes(s.day));

        let copiedCount = 0;
        targetDays.forEach((targetDay) => {
            const info = getDayOpenInfo(targetDay, schoolInfo);
            if (info.isOff || info.windows.length === 0) return;

            sourceSlots.forEach((slot) => {
                const s = toMinutes(slot.startTime);
                const e = toMinutes(slot.endTime);
                if (s === null || e === null || e <= s) return;

                // Clamp shift into matching open window for target day (e.g. Friday half-day)
                const matched = info.windows.find((w) => s < toMinutes(w.end) && e > toMinutes(w.start));
                if (matched) {
                    const clampedStart = Math.max(s, toMinutes(matched.start));
                    const clampedEnd = Math.min(e, toMinutes(matched.end));
                    if (clampedEnd > clampedStart) {
                        next.push({
                            day: targetDay,
                            startTime: fromMinutes(clampedStart),
                            endTime: fromMinutes(clampedEnd),
                        });
                        copiedCount++;
                    }
                }
            });
        });

        onChange(next);
        if (copiedCount > 0) {
            toast.success(`Copied ${sourceDay} schedule to open days (fitted to institute hours)`);
        } else {
            toast.warning("No other open days available to copy to");
        }
    };

    const clearAll = () => {
        if (value.length > 0) onChange([]);
    };

    return (
        <div className="space-y-3">
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <Checkbox
                    id="include-sunday-toggle"
                    label="Include Sunday"
                    value={includeSunday}
                    onChange={() => {
                        const nextVal = !includeSunday;
                        setIncludeSunday(nextVal);
                        if (!nextVal) {
                            onChange(value.filter((s) => s.day !== "Sunday"));
                        }
                    }}
                />
                <button
                    type="button"
                    onClick={clearAll}
                    disabled={value.length === 0}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-500 hover:text-red-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                    <Icon icon="ph:trash" className="text-sm" />
                    Clear All
                </button>
            </div>

            {/* Responsive Day Cards Grid (3 -> 2 -> 1) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleDays.map((dayName) => {
                    const dayInfo = getDayOpenInfo(dayName, schoolInfo);
                    const indexedSlots = value
                        .map((slot, idx) => ({ slot, idx }))
                        .filter((item) => item.slot.day === dayName);
                    const isActive = indexedSlots.length > 0;
                    const errors = validateDayShifts(
                        indexedSlots.map((item) => item.slot),
                        dayInfo
                    );

                    return (
                        <div
                            key={dayName}
                            className={`rounded-2xl border p-4 flex flex-col justify-between transition-all min-h-[164px] ${isActive
                                ? "bg-white dark:bg-[#14161F] border-slate-200 dark:border-slate-700 shadow-sm"
                                : "bg-slate-50/50 dark:bg-slate-900/30 border-slate-200/70 dark:border-slate-800"
                                }`}
                        >
                            {/* Card Header */}
                            <div className="flex items-start justify-between gap-2 mb-3">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`w-2 h-2 rounded-full shrink-0 ${isActive
                                                ? "bg-emerald-500"
                                                : "bg-slate-300 dark:bg-slate-600"
                                                }`}
                                        />
                                        <span
                                            className={`text-sm font-semibold ${isActive
                                                ? "text-slate-900 dark:text-white"
                                                : "text-slate-500 dark:text-slate-400"
                                                }`}
                                        >
                                            {dayName}
                                        </span>
                                        {dayInfo.isHalf && (
                                            <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 whitespace-nowrap">
                                                Half Day
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 pl-4 truncate">
                                        {dayInfo.label}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    {isActive && !dayInfo.isOff && (
                                        <button
                                            type="button"
                                            onClick={() => copyDayToOthers(dayName)}
                                            title="Copy this day's shifts to other open days"
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                                        >
                                            <Icon icon="ph:copy" className="text-base" />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={isActive}
                                        disabled={dayInfo.isOff && !isActive}
                                        onClick={() => toggleDay(dayName, dayInfo, isActive)}
                                        title={
                                            dayInfo.isOff
                                                ? "Institute is closed on this day"
                                                : isActive
                                                    ? `Disable ${dayName}`
                                                    : `Enable ${dayName}`
                                        }
                                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${isActive
                                            ? "bg-primary-600"
                                            : "bg-slate-200 dark:bg-slate-700"
                                            } ${dayInfo.isOff && !isActive ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
                                    >
                                        <span
                                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${isActive ? "translate-x-4.5" : "translate-x-1"
                                                }`}
                                            style={{ transform: isActive ? "translateX(18px)" : "translateX(3px)" }}
                                        />
                                    </button>
                                </div>
                            </div>

                            {/* Card Body */}
                            {!isActive ? (
                                <div className="flex-1 flex flex-col items-center justify-center py-4 text-center gap-2.5">
                                    <span className="text-xs text-slate-400 dark:text-slate-500">
                                        {dayInfo.isOff ? "Institute Closed" : "Unavailable"}
                                    </span>
                                    {!dayInfo.isOff && (
                                        <button
                                            type="button"
                                            onClick={() => addShift(dayName, dayInfo)}
                                            className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-primary-400 hover:text-primary-600 inline-flex items-center gap-1 transition-colors"
                                        >
                                            <Icon icon="ph:plus-bold" className="text-xs" />
                                            Add Shift
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="flex-1 flex flex-col justify-between gap-3">
                                    <div className="space-y-2.5">
                                        {indexedSlots.map(({ slot, idx }, localIdx) => {
                                            const err = errors[localIdx];
                                            const startOpts = buildStartTimeOptions(dayInfo.windows, slot.startTime);
                                            const endOpts = buildEndTimeOptions(dayInfo.windows, slot.startTime, slot.endTime);

                                            return (
                                                <div key={idx}>
                                                    <div className="flex items-center gap-2">
                                                        <div
                                                            className={`flex-1 flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl border transition-colors ${err
                                                                ? "border-red-400 bg-red-50/40 dark:bg-red-950/20"
                                                                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                                                }`}
                                                        >
                                                            <div className="relative flex items-center flex-1 min-w-0">
                                                                <select
                                                                    value={(slot.startTime || "").slice(0, 5)}
                                                                    onChange={(e) =>
                                                                        updateSlot(idx, "startTime", e.target.value, dayInfo)
                                                                    }
                                                                    disabled={dayInfo.isOff}
                                                                    className="w-full appearance-none bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 pr-5 py-0.5 focus:outline-none cursor-pointer disabled:cursor-not-allowed"
                                                                >
                                                                    {startOpts.map((opt) => (
                                                                        <option key={opt.value} value={opt.value}>
                                                                            {opt.label}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                <Icon
                                                                    icon="ph:clock"
                                                                    className="pointer-events-none absolute right-0.5 text-sm text-slate-400"
                                                                />
                                                            </div>

                                                            <span className="text-slate-300 dark:text-slate-600 text-xs px-0.5 shrink-0">
                                                                –
                                                            </span>

                                                            <div className="relative flex items-center flex-1 min-w-0">
                                                                <select
                                                                    value={(slot.endTime || "").slice(0, 5)}
                                                                    onChange={(e) =>
                                                                        updateSlot(idx, "endTime", e.target.value, dayInfo)
                                                                    }
                                                                    disabled={dayInfo.isOff}
                                                                    className="w-full appearance-none bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 pr-5 py-0.5 focus:outline-none cursor-pointer disabled:cursor-not-allowed"
                                                                >
                                                                    {endOpts.map((opt) => (
                                                                        <option key={opt.value} value={opt.value}>
                                                                            {opt.label}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                <Icon
                                                                    icon="ph:clock"
                                                                    className="pointer-events-none absolute right-0.5 text-sm text-slate-400"
                                                                />
                                                            </div>
                                                        </div>

                                                        <span
                                                            className={`px-2 py-1 rounded-lg text-xs font-semibold shrink-0 min-w-[38px] text-center whitespace-nowrap ${err
                                                                ? "bg-red-50 text-red-500 dark:bg-red-950/40 dark:text-red-400"
                                                                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                                                }`}
                                                        >
                                                            {err ? "--" : formatDuration(slot.startTime, slot.endTime)}
                                                        </span>

                                                        {(indexedSlots.length > 1 || dayInfo.isOff) && (
                                                            <button
                                                                type="button"
                                                                onClick={() => removeSlot(idx)}
                                                                title="Remove shift"
                                                                className="p-1 rounded-lg text-slate-400 hover:text-red-500 transition-colors shrink-0"
                                                            >
                                                                <Icon icon="ph:trash" className="text-base" />
                                                            </button>
                                                        )}
                                                    </div>

                                                    {err && (
                                                        <div className="flex items-center gap-1 text-xs text-red-500 mt-1 pl-1">
                                                            <Icon icon="ph:info" className="text-sm shrink-0" />
                                                            <span>{err}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {!dayInfo.isOff && (
                                        <button
                                            type="button"
                                            onClick={() => addShift(dayName, dayInfo)}
                                            className="w-full py-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center justify-center gap-1.5 transition-colors"
                                        >
                                            <Icon icon="ph:plus-bold" className="text-xs" />
                                            Add Split Shift
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const Staff = () => {
    const [staffList, setStaffList] = useState([]);
    const [roles, setRoles] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isOpen, setIsOpen] = useState(false);
    const [schoolInfo, setSchoolInfo] = useState({ startTime: "08:00", endTime: "14:00", scheduleConfig: null });

    // Form States
    const [isEditMode, setIsEditMode] = useState(false);
    const [editId, setEditId] = useState(null);

    const [selectedRole, setSelectedRole] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [deleting, setDeleting] = useState(false);
    const [empStatusModalOpen, setEmpStatusModalOpen] = useState(false);
    const [empStatusTarget, setEmpStatusTarget] = useState(null);
    const [empStatusForm, setEmpStatusForm] = useState({
        employmentStatus: "Left",
        statusDate: new Date().toISOString().split("T")[0],
        reason: "",
    });
    const [savingEmpStatus, setSavingEmpStatus] = useState(false);
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        employeeID: "",
        department: "",
        designation: "",
        joiningDate: new Date().toISOString().split('T')[0],
        teachingType: "none",
        subjectIDs: [],
        courseIDs: [],
        availability: []
    });

    const subjectOptions = useMemo(
        () =>
            subjects
                .filter((s) => s.IsActive !== 0 && s.IsActive !== false)
                .map((s) => ({
                    value: s.ID,
                    label: s.Code ? `${s.Name} (${s.Code})` : s.Name,
                })),
        [subjects]
    );

    const courseOptions = useMemo(
        () =>
            courses
                .filter((c) => c.Status !== "Archived")
                .map((c) => ({
                    value: c.ID,
                    label: c.Code ? `${c.Title} (${c.Code})` : c.Title,
                })),
        [courses]
    );

    const isSelectedTeacherRole = useMemo(
        () => isTeachingRoleName(selectedRole?.label),
        [selectedRole]
    );

    const handleRoleChange = (roleOpt) => {
        setSelectedRole(roleOpt);
        const nextIsTeacher = isTeachingRoleName(roleOpt?.label);
        setFormData((prev) => {
            if (nextIsTeacher && (!prev.teachingType || prev.teachingType === "none")) {
                return { ...prev, teachingType: "" };
            }
            if (!nextIsTeacher && prev.teachingType === "") {
                return { ...prev, teachingType: "none", subjectIDs: [], courseIDs: [] };
            }
            return prev;
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            const [staffRes, rolesRes, subjectsRes, coursesRes] = await Promise.all([
                get("/users/staff"),
                get("/roles"),
                get("/academic/subjects").catch(() => ({ data: [] })),
                get("/courses").catch(() => ({ data: [] })),
            ]);

            if (staffRes?.data) setStaffList(staffRes.data);
            if (rolesRes?.data) {
                setRoles(rolesRes.data.map(r => ({ value: r.ID, label: r.Name })));
            }
            setSubjects(Array.isArray(subjectsRes?.data) ? subjectsRes.data : []);
            setCourses(Array.isArray(coursesRes?.data) ? coursesRes.data : []);

            // Fetch school settings for availability defaults & open hours
            const schoolRes = await get("/users/school/profile");
            if (schoolRes?.data) {
                setSchoolInfo({
                    startTime: schoolRes.data.StartTime?.slice(0, 5) || "08:00",
                    endTime: schoolRes.data.EndTime?.slice(0, 5) || "14:00",
                    scheduleConfig: schoolRes.data.ScheduleConfig || null,
                });
            }
        } catch (err) {
            toast.error("Failed to load staff metadata");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const openEmploymentStatusModal = (staff) => {
        const currentEmp = staff.EmploymentStatus || "Active";
        setEmpStatusTarget(staff);
        setEmpStatusForm({
            employmentStatus: currentEmp === "Active" ? "Left" : "Active",
            statusDate: staff.EmploymentStatusDate
                ? String(staff.EmploymentStatusDate).slice(0, 10)
                : new Date().toISOString().split("T")[0],
            reason: currentEmp === "Active" ? "" : (staff.EmploymentStatusReason || ""),
        });
        setEmpStatusModalOpen(true);
    };

    const handleSaveEmploymentStatus = async (e) => {
        e.preventDefault();
        if (!empStatusTarget) return;
        if (empStatusForm.employmentStatus !== "Active" && !empStatusForm.reason.trim()) {
            return toast.warning(`Please enter a reason for marking as ${empStatusForm.employmentStatus}`);
        }
        try {
            setSavingEmpStatus(true);
            await put(`/users/staff/${empStatusTarget.ID}/employment-status`, {
                employmentStatus: empStatusForm.employmentStatus,
                statusDate: empStatusForm.statusDate,
                reason: empStatusForm.reason.trim(),
            });
            toast.success(
                empStatusForm.employmentStatus === "Active"
                    ? `${empStatusTarget.FirstName} reactivated`
                    : `${empStatusTarget.FirstName} marked as ${empStatusForm.employmentStatus}`
            );
            setEmpStatusModalOpen(false);
            setEmpStatusTarget(null);
            fetchData();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to update employment status");
        } finally {
            setSavingEmpStatus(false);
        }
    };

    const toggleStaffStatus = async (staff) => {
        const empStatus = staff.EmploymentStatus || "Active";
        if (empStatus === "Left" || empStatus === "Terminated") {
            toast.info(`This staff member is marked as ${empStatus}. Reactivate employment status first.`);
            return;
        }
        const newStatus = staff.Status === 'active' ? 'inactive' : 'active';
        try {
            await post("/users/update-employee-status", { empID: staff.UserID, status: newStatus });
            toast.success(`Staff ${newStatus}d`);
            fetchData();
        } catch (err) {
            toast.error(err?.response?.data || "Status update failed");
        }
    };

    const handleEdit = (staff) => {
        setEditId(staff.ID);
        const roleMatch = roles.find(r => r.label === staff.RoleName) || null;
        const staffTeachingType = staff.TeachingType && staff.TeachingType !== "none"
            ? staff.TeachingType
            : isTeachingRoleName(staff.RoleName)
                ? ""
                : "none";
        setFormData({
            firstName: staff.FirstName,
            lastName: staff.LastName,
            email: staff.Email,
            employeeID: staff.EmployeeID || "",
            department: staff.Department || "",
            designation: staff.Designation || "",
            joiningDate: staff.JoiningDate ? staff.JoiningDate.split('T')[0] : "",
            teachingType: staffTeachingType,
            subjectIDs: Array.isArray(staff.SubjectIDs) ? staff.SubjectIDs : [],
            courseIDs: Array.isArray(staff.CourseIDs) ? staff.CourseIDs : [],
            availability: staff.Availability ? (typeof staff.Availability === 'string' ? JSON.parse(staff.Availability) : staff.Availability) : []
        });
        setSelectedRole(roleMatch);
        setIsEditMode(true);
        setIsOpen(true);
    };

    const handleDelete = (staff) => {
        setDeleteTarget(staff);
        setDeleteConfirmText("");
    };

    const handleConfirmDelete = async (e) => {
        e.preventDefault();
        if (!deleteTarget) return;
        const fullName = `${deleteTarget.FirstName || ""} ${deleteTarget.LastName || ""}`.replace(/\s+/g, " ").trim();
        const isMatch = deleteConfirmText.replace(/\s+/g, " ").trim().toLowerCase() === fullName.toLowerCase();
        if (!isMatch) {
            return toast.error(`Please type "${fullName}" to confirm deletion.`);
        }
        try {
            setDeleting(true);
            await del(`/users/staff/${deleteTarget.ID}`);
            toast.success("Staff member deleted");
            setDeleteTarget(null);
            setDeleteConfirmText("");
            fetchData();
        } catch (err) {
            toast.error(err.response?.data || "Delete failed");
        } finally {
            setDeleting(false);
        }
    };

    const columns = useMemo(() => [
        {
            Header: "Employee",
            accessor: "ID",
            Cell: ({ row }) => (
                <div className="flex items-center space-x-3">
                    <div className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center text-slate-500 shrink-0">
                        {row.original.Photo ? (
                            <img src={row.original.Photo} alt={row.original.FirstName} className="h-full w-full object-cover" />
                        ) : (
                            <Icon icon="ph:user-bold" className="w-4 h-4" />
                        )}
                    </div>
                    <div>
                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {row.original.FirstName} {row.original.LastName}
                        </div>
                        <div className="text-xs font-normal text-slate-500 dark:text-slate-400">
                            {row.original.Email}
                        </div>
                    </div>
                </div>
            )
        },
        {
            Header: "Role & Designation",
            accessor: "RoleName",
            Cell: ({ row }) => (
                <div>
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {row.original.RoleName}
                    </div>
                    <div className="text-xs font-normal text-slate-500 dark:text-slate-400 whitespace-normal">
                        {row.original.Designation || "No Designation"}
                    </div>
                </div>
            )
        },
        {
            Header: "Department",
            accessor: "Department",
            Cell: ({ value }) => (
                <Badge label={value || "N/A"} className="badge-soft-slate font-medium text-xs tracking-normal" />
            )
        },
        {
            Header: "Teaching Mapping",
            accessor: "TeachingType",
            Cell: ({ row }) => {
                const subNames = Array.isArray(row.original.SubjectNames) ? row.original.SubjectNames : [];
                const crsTitles = Array.isArray(row.original.CourseTitles) ? row.original.CourseTitles : [];
                if (subNames.length === 0 && crsTitles.length === 0) {
                    return <span className="text-xs text-slate-400">—</span>;
                }
                return (
                    <div className="flex flex-wrap gap-1.5 min-w-[260px] max-w-[340px]">
                        {subNames.map((name) => (
                            <span
                                key={`sub-${name}`}
                                className="inline-flex items-center gap-1 py-1 px-2 rounded-md text-xs leading-[1.2] tracking-normal whitespace-nowrap font-medium bg-sky-50 text-sky-700 border border-sky-200/70 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30"
                            >
                                <Icon icon="ph:book-open-duotone" className="w-3.5 h-3.5 shrink-0" />
                                {name}
                            </span>
                        ))}
                        {crsTitles.map((title) => (
                            <span
                                key={`crs-${title}`}
                                className="inline-flex items-center gap-1 py-1 px-2 rounded-md text-xs leading-[1.2] tracking-normal whitespace-nowrap font-medium bg-primary-500/10 text-primary-700 border border-primary-200/70 dark:bg-primary-500/20 dark:text-primary-300 dark:border-primary-500/30"
                            >
                                <Icon icon="ph:graduation-cap-duotone" className="w-3.5 h-3.5 shrink-0" />
                                {title}
                            </span>
                        ))}
                    </div>
                );
            }
        },
        {
            Header: "Status",
            accessor: "Status",
            Cell: ({ value, row }) => {
                const empStatus = row.original.EmploymentStatus || "Active";
                const isLocked = empStatus === "Left" || empStatus === "Terminated";
                return (
                    <div className="flex flex-col items-start gap-1">
                        {isLocked ? (
                            <Badge
                                label={empStatus}
                                className={`text-xs font-semibold tracking-normal ${
                                    empStatus === "Terminated" ? "badge-soft-danger" : "badge-soft-warning"
                                }`}
                            />
                        ) : (
                            <button
                                type="button"
                                onClick={() => toggleStaffStatus(row.original)}
                                className="cursor-pointer hover:opacity-80 transition-all active:scale-95"
                                title="Click to toggle login access"
                            >
                                <Badge
                                    label={value}
                                    className={`text-xs font-medium tracking-normal ${value === 'active' ? "badge-soft-success" : "badge-soft-danger"}`}
                                />
                            </button>
                        )}
                        {isLocked && row.original.EmploymentStatusDate && (
                            <span
                                className="text-[11px] text-slate-400 leading-tight max-w-[160px] truncate"
                                title={row.original.EmploymentStatusReason || ""}
                            >
                                {formatDate(row.original.EmploymentStatusDate)}
                            </span>
                        )}
                    </div>
                );
            }
        },
        {
            Header: "Actions",
            Cell: ({ row }) => {
                const empStatus = row.original.EmploymentStatus || "Active";
                const isLocked = empStatus === "Left" || empStatus === "Terminated";
                return (
                    <div className="flex space-x-2">
                        <button
                            type="button"
                            onClick={() => handleEdit(row.original)}
                            className="text-slate-400 hover:text-primary-500 transition-colors p-2 bg-slate-50 dark:bg-slate-700/50 rounded-lg"
                            title="Edit Profile"
                        >
                            <Icon icon="heroicons-outline:pencil-alt" className="w-5 h-5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => openEmploymentStatusModal(row.original)}
                            className={`transition-colors p-2 bg-slate-50 dark:bg-slate-700/50 rounded-lg ${
                                isLocked
                                    ? "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                                    : "text-amber-600 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                            }`}
                            title={isLocked ? "Reactivate Employee" : "Mark as Left / Terminated"}
                        >
                            <Icon
                                icon={isLocked ? "ph:arrow-counter-clockwise-bold" : "ph:user-minus-bold"}
                                className="w-5 h-5"
                            />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDelete(row.original)}
                            className="text-slate-400 hover:text-danger-500 transition-colors p-2 bg-slate-50 dark:bg-slate-700/50 rounded-lg"
                            title="Permanently Delete Staff"
                        >
                            <Icon icon="heroicons-outline:trash" className="w-5 h-5" />
                        </button>
                    </div>
                );
            }
        }
    ], [roles]);

    const onSubmit = async (e) => {
        e.preventDefault();

        // Validation
        if (!formData.firstName?.trim() || !formData.lastName?.trim()) return toast.error("Name is required");
        if (!formData.email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) return toast.error("Valid email is required");
        if (!isEditMode && (!formData.password || formData.password.length < 6)) return toast.error("Temporary password must be at least 6 characters");
        if (!selectedRole) return toast.error("Please assign a work role");

        // Validate teaching assignment
        const tType = formData.teachingType || "none";
        if (isSelectedTeacherRole && !["subject", "course", "both"].includes(tType)) {
            return toast.error("Please select whether this teacher teaches Subjects, Courses, or Both");
        }
        if ((tType === "subject" || tType === "both") && (!formData.subjectIDs || formData.subjectIDs.length === 0)) {
            return toast.error("Please select at least one subject for this teacher");
        }
        if ((tType === "course" || tType === "both") && (!formData.courseIDs || formData.courseIDs.length === 0)) {
            return toast.error("Please select at least one course for this teacher");
        }

        // Validate availability against institute hours & overlaps
        for (const dayName of ALL_WEEK_DAYS) {
            const daySlots = (formData.availability || []).filter((s) => s.day === dayName);
            if (daySlots.length === 0) continue;
            const dayInfo = getDayOpenInfo(dayName, schoolInfo);
            const errs = validateDayShifts(daySlots, dayInfo);
            const firstErr = errs.find(Boolean);
            if (firstErr) {
                return toast.error(`${dayName}: ${firstErr}`);
            }
        }

        const payload = {
            ...formData,
            teachingType: tType,
            subjectIDs: tType === "subject" || tType === "both" ? formData.subjectIDs : [],
            courseIDs: tType === "course" || tType === "both" ? formData.courseIDs : [],
            roleID: selectedRole?.value,
        };
        try {
            setSubmitting(true);
            if (isEditMode) {
                await put(`/users/staff/${editId}`, payload);
                toast.success("Staff profile updated");
            } else {
                await post("/users/staff", payload);
                toast.success("Staff member onboarded successfully");
            }
            setIsOpen(false);
            resetForm();
            fetchData();
        } catch (err) {
            toast.error(err.response?.data || err.message || "Operation failed");
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setFormData({
            firstName: "",
            lastName: "",
            email: "",
            password: "",
            employeeID: "",
            department: "",
            designation: "",
            joiningDate: new Date().toISOString().split('T')[0],
            teachingType: "none",
            subjectIDs: [],
            courseIDs: [],
            availability: []
        });
        setSelectedRole(null);
        setIsEditMode(false);
        setEditId(null);
    };

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:identification-card"
                title="Staff Management"
                description="Manage profiles, access permissions, and salary history for your institution's workforce."
                buttonText="Add Staff member"
                onButtonClick={() => setIsOpen(true)}
            />

            <div className="bg-white dark:bg-[#111111] rounded-2xl border dark:border-[#2f3336] shadow-sm overflow-hidden transition-all">
                {loading ? (
                    <SkeletonTable count={7} />
                ) : (
                    <DataTable
                        columns={columns}
                        data={staffList}
                        pageSize={10}
                        className=""
                    />
                )}
            </div>

            <Modal
                title={
                    empStatusTarget
                        ? (empStatusTarget.EmploymentStatus || "Active") === "Active"
                            ? `Update Employment Status — ${empStatusTarget.FirstName} ${empStatusTarget.LastName || ""}`.trim()
                            : `Reactivate Employee — ${empStatusTarget.FirstName} ${empStatusTarget.LastName || ""}`.trim()
                        : "Employment Status"
                }
                activeModal={empStatusModalOpen}
                onClose={() => setEmpStatusModalOpen(false)}
                className="max-w-2xl"
            >
                {empStatusTarget && (
                    <form onSubmit={handleSaveEmploymentStatus} className="space-y-4">
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                            <div>
                                Employee: <strong className="text-slate-900 dark:text-white">{empStatusTarget.FirstName} {empStatusTarget.LastName}</strong>
                                {empStatusTarget.Designation ? ` · ${empStatusTarget.Designation}` : ""}
                            </div>
                            <div>
                                Current Status: <strong className="text-slate-900 dark:text-white">{empStatusTarget.EmploymentStatus || "Active"}</strong>
                            </div>
                            {empStatusForm.employmentStatus !== "Active" && (
                                <div className="text-amber-700 dark:text-amber-400 pt-1 flex items-center gap-1.5">
                                    <Icon icon="ph:lock-simple-bold" className="w-3.5 h-3.5 shrink-0" />
                                    <span>Account login will be disabled and salary cannot be modified while {empStatusForm.employmentStatus}.</span>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Select
                                label="Employment Status"
                                icon="ph:user-switch-bold"
                                options={[
                                    { value: "Left", label: "Left (Resigned)" },
                                    { value: "Terminated", label: "Terminated" },
                                    { value: "Active", label: "Active (Reactivate)" },
                                ]}
                                value={
                                    [
                                        { value: "Left", label: "Left (Resigned)" },
                                        { value: "Terminated", label: "Terminated" },
                                        { value: "Active", label: "Active (Reactivate)" },
                                    ].find((o) => o.value === empStatusForm.employmentStatus) || null
                                }
                                onChange={(opt) =>
                                    setEmpStatusForm((prev) => ({ ...prev, employmentStatus: opt?.value || "Left" }))
                                }
                                menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                            />
                            {empStatusForm.employmentStatus !== "Active" && (
                                <Textinput
                                    type="date"
                                    label="Effective Date"
                                    icon="ph:calendar-blank-bold"
                                    value={empStatusForm.statusDate}
                                    onChange={(e) =>
                                        setEmpStatusForm((prev) => ({ ...prev, statusDate: e.target.value }))
                                    }
                                    required
                                />
                            )}
                        </div>

                        {empStatusForm.employmentStatus !== "Active" && (
                            <div className="w-full">
                                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                                    Reason *
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    placeholder={`Enter reason why employee is marked as ${empStatusForm.employmentStatus}...`}
                                    value={empStatusForm.reason}
                                    onChange={(e) =>
                                        setEmpStatusForm((prev) => ({ ...prev, reason: e.target.value }))
                                    }
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111111] px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
                                />
                            </div>
                        )}

                        <div className="flex justify-end gap-2.5 pt-2">
                            <Button
                                type="button"
                                text="Cancel"
                                className="btn-light"
                                onClick={() => setEmpStatusModalOpen(false)}
                            />
                            <Button
                                type="submit"
                                text={
                                    savingEmpStatus
                                        ? "Saving..."
                                        : empStatusForm.employmentStatus === "Active"
                                            ? "Reactivate Employee"
                                            : `Mark as ${empStatusForm.employmentStatus}`
                                }
                                className={
                                    empStatusForm.employmentStatus === "Terminated"
                                        ? "btn-danger"
                                        : empStatusForm.employmentStatus === "Left"
                                            ? "btn-warning"
                                            : "btn-primary"
                                }
                                isLoading={savingEmpStatus}
                                disabled={savingEmpStatus}
                            />
                        </div>
                    </form>
                )}
            </Modal>

            <Modal title={isEditMode ? `Edit Profile: ${formData.firstName}` : "Onboard New Staff Member"} activeModal={isOpen} onClose={() => { setIsOpen(false); resetForm(); }} className="max-w-7xl">
                <form onSubmit={onSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-1">
                        <Textinput name="firstName" label="First Name" placeholder="John" value={formData.firstName} onChange={handleChange} required icon="ph:user-bold" />
                        <Textinput name="lastName" label="Last Name" placeholder="Smith" value={formData.lastName} onChange={handleChange} required icon="ph:user-bold" />
                        <Textinput type="date" name="joiningDate" label="Joining Date" value={formData.joiningDate} onChange={handleChange} icon="ph:calendar-plus-bold" />

                        <div className="col-span-full pt-2">
                            <h4 className="text-xs font-bold text-slate-400">Account & Access</h4>
                        </div>

                        <div className="md:col-span-1">
                            <Textinput type="email" name="email" label="Email Address" placeholder="staff@edunex.edu" value={formData.email} onChange={handleChange} required icon="ph:envelope-bold" />
                        </div>
                        {!isEditMode && (
                            <div className="md:col-span-1">
                                <Textinput type="password" name="password" label="Temporary Password" value={formData.password} onChange={handleChange} required icon="ph:lock-key-bold" />
                            </div>
                        )}
                        <div className={isEditMode ? "md:col-span-2" : "md:col-span-1"}>
                            <Select
                                label="Assign Work Role"
                                options={roles}
                                onChange={handleRoleChange}
                                value={selectedRole}
                                placeholder="Select a role..."
                                icon="ph:shield-bold"
                            />
                        </div>

                        <div className="col-span-full pt-2">
                            <h4 className="text-xs font-bold text-slate-400">Job Details</h4>
                        </div>

                        <div className="md:col-span-1">
                            <Textinput name="department" label="Department" placeholder="e.g. Science, Accounts" value={formData.department} onChange={handleChange} icon="ph:buildings-bold" />
                        </div>
                        <div className="md:col-span-1">
                            <Textinput name="designation" label="Designation" placeholder="e.g. Senior Lecturer" value={formData.designation} onChange={handleChange} icon="ph:briefcase-bold" />
                        </div>

                        {/* Teaching Assignment (Subjects / Courses / Both) */}
                        <div className="col-span-full pt-2">
                            <div className="flex items-center justify-between gap-2">
                                <h4 className="text-xs font-bold text-slate-400 mb-0">
                                    Teaching Assignment {isSelectedTeacherRole ? "*" : "(Optional)"}
                                </h4>
                                <span className="text-[11px] text-slate-400">
                                    Map subjects and/or courses this staff member teaches
                                </span>
                            </div>
                        </div>

                        <div className="col-span-full space-y-3">
                            <div className={`grid grid-cols-1 ${isSelectedTeacherRole ? "sm:grid-cols-3" : "sm:grid-cols-4"} gap-2.5`}>
                                {!isSelectedTeacherRole && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFormData((prev) => ({
                                                ...prev,
                                                teachingType: "none",
                                                subjectIDs: [],
                                                courseIDs: [],
                                            }))
                                        }
                                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                                            formData.teachingType === "none"
                                                ? "border-primary-500 bg-primary-50/60 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 shadow-sm"
                                                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 hover:border-slate-300"
                                        }`}
                                    >
                                        <Icon icon="ph:user-circle-duotone" className="w-5 h-5 shrink-0" />
                                        <div>
                                            <div className="text-xs font-semibold">Non-Teaching</div>
                                            <div className="text-[11px] opacity-75">Admin / Support</div>
                                        </div>
                                    </button>
                                )}

                                {[
                                    {
                                        value: "subject",
                                        title: "Subject Teacher",
                                        desc: "Regular class subjects",
                                        icon: "ph:books-duotone",
                                    },
                                    {
                                        value: "course",
                                        title: "Course Teacher",
                                        desc: "Training & extra courses",
                                        icon: "ph:graduation-cap-duotone",
                                    },
                                    {
                                        value: "both",
                                        title: "Both",
                                        desc: "Subjects & Courses",
                                        icon: "ph:squares-four-duotone",
                                    },
                                ].map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() =>
                                            setFormData((prev) => ({
                                                ...prev,
                                                teachingType: opt.value,
                                                subjectIDs: opt.value === "course" ? [] : prev.subjectIDs,
                                                courseIDs: opt.value === "subject" ? [] : prev.courseIDs,
                                            }))
                                        }
                                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                                            formData.teachingType === opt.value
                                                ? "border-primary-500 bg-primary-50/60 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 shadow-sm"
                                                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 hover:border-slate-300"
                                        }`}
                                    >
                                        <Icon icon={opt.icon} className="w-5 h-5 shrink-0" />
                                        <div>
                                            <div className="text-xs font-semibold">{opt.title}</div>
                                            <div className="text-[11px] opacity-75">{opt.desc}</div>
                                        </div>
                                    </button>
                                ))}
                            </div>

                            {(formData.teachingType === "subject" || formData.teachingType === "course" || formData.teachingType === "both") && (
                                <div className={`grid grid-cols-1 ${formData.teachingType === "both" ? "md:grid-cols-2" : ""} gap-3`}>
                                    {(formData.teachingType === "subject" || formData.teachingType === "both") && (
                                        <MultiSelect
                                            label="Assigned Subjects *"
                                            icon="ph:books-bold"
                                            options={subjectOptions}
                                            value={subjectOptions.filter((o) => (formData.subjectIDs || []).includes(o.value))}
                                            onChange={(selected) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    subjectIDs: (selected || []).map((o) => o.value),
                                                }))
                                            }
                                            placeholder="Select one or more subjects..."
                                            menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                        />
                                    )}
                                    {(formData.teachingType === "course" || formData.teachingType === "both") && (
                                        <MultiSelect
                                            label="Assigned Courses *"
                                            icon="ph:graduation-cap-bold"
                                            options={courseOptions}
                                            value={courseOptions.filter((o) => (formData.courseIDs || []).includes(o.value))}
                                            onChange={(selected) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    courseIDs: (selected || []).map((o) => o.value),
                                                }))
                                            }
                                            placeholder="Select one or more courses..."
                                            menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                        />
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="col-span-full pt-2">
                            <h4 className="text-xs font-bold text-slate-400">
                                Teacher Availability
                            </h4>
                        </div>

                        <div className="col-span-full">
                            <StaffAvailabilityEditor
                                value={formData.availability}
                                onChange={(val) => setFormData(prev => ({ ...prev, availability: val }))}
                                schoolInfo={schoolInfo}
                            />
                        </div>
                    </div>

                    <div className="pt-2 px-1 text-right">
                        <Button
                            type="submit"
                            className="btn-primary px-10 py-2.5 rounded-lg text-sm"
                            text={isEditMode ? (submitting ? "Applying..." : "Update Profile") : (submitting ? "Please wait..." : "Create Account")}
                            disabled={submitting}
                        />
                    </div>
                </form>
            </Modal>

            {/* Permanently Delete Staff Confirmation Modal */}
            <Modal
                title="Permanently Delete Staff"
                activeModal={Boolean(deleteTarget)}
                onClose={() => {
                    if (!deleting) {
                        setDeleteTarget(null);
                        setDeleteConfirmText("");
                    }
                }}
                className="max-w-xl"
            >
                {deleteTarget && (() => {
                    const fullName = `${deleteTarget.FirstName || ""} ${deleteTarget.LastName || ""}`.replace(/\s+/g, " ").trim();
                    const isMatch = deleteConfirmText.replace(/\s+/g, " ").trim().toLowerCase() === fullName.toLowerCase();
                    return (
                        <form onSubmit={handleConfirmDelete} className="space-y-4">
                            <div className="p-3.5 rounded-xl bg-danger-500/10 border border-danger-500/25 flex items-start gap-3">
                                <Icon icon="ph:warning-octagon-duotone" className="text-2xl text-danger-500 shrink-0 mt-0.5" />
                                <div className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
                                    <p className="font-semibold text-danger-600 dark:text-danger-400 mb-0">
                                        This action is permanent and cannot be undone.
                                    </p>
                                    <p className="mb-0 leading-relaxed">
                                        Deleting <strong>{fullName}</strong> ({deleteTarget.EmployeeID || "No ID"}) will permanently erase their staff profile, login account, and associated assignments.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
                                <div className="h-11 w-11 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center text-slate-500 shrink-0">
                                    {deleteTarget.Photo ? (
                                        <img src={deleteTarget.Photo} alt={fullName} className="h-full w-full object-cover" />
                                    ) : (
                                        <Icon icon="ph:user-bold" className="w-5 h-5" />
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                        {fullName}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                        {deleteTarget.RoleName || "Staff"}{deleteTarget.Department ? ` · ${deleteTarget.Department}` : ""}{deleteTarget.EmployeeID ? ` · ${deleteTarget.EmployeeID}` : ""}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <p className="text-xs text-slate-600 dark:text-slate-300 mb-0">
                                    Type <span className="font-semibold text-danger-600 dark:text-danger-400 select-all">{fullName}</span> below to confirm:
                                </p>
                                <Textinput
                                    label="Confirm Staff Name"
                                    placeholder={fullName}
                                    value={deleteConfirmText}
                                    onChange={(e) => setDeleteConfirmText(e.target.value)}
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
                                        setDeleteTarget(null);
                                        setDeleteConfirmText("");
                                    }}
                                    disabled={deleting}
                                />
                                <Button
                                    type="submit"
                                    text={deleting ? "Deleting..." : "Permanently Delete"}
                                    className="btn-danger px-6 text-xs"
                                    disabled={!isMatch || deleting}
                                    icon="ph:trash-bold"
                                />
                            </div>
                        </form>
                    );
                })()}
            </Modal>
        </div>
    );
};

export default Staff;
