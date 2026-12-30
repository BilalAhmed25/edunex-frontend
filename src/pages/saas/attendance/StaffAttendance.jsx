import React, { useState, useEffect, useMemo } from "react";
import { get, post } from "@/lib/apiClient";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import Textinput from "@/components/ui/Textinput";
import SkeletonTable from "@/components/skeleton/Table";
import moment from "moment";

const parseAvailabilityDays = (raw) => {
    if (!raw) return [];
    let list = raw;
    if (typeof raw === "string") {
        try {
            list = JSON.parse(raw);
        } catch {
            return [];
        }
    }
    if (!Array.isArray(list)) return [];
    return list.map((slot) => slot?.day).filter(Boolean);
};

const StaffAttendance = () => {
    const [staffList, setStaffList] = useState([]);
    const [attendanceData, setAttendanceData] = useState({}); // { staffID: { status } }
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
    const [dayHolidays, setDayHolidays] = useState([]);
    const [scheduleConfig, setScheduleConfig] = useState(null);
    const [hiddenUnavailableCount, setHiddenUnavailableCount] = useState(0);

    const selectedWeekday = useMemo(
        () => (selectedDate ? moment(selectedDate, "YYYY-MM-DD").format("dddd") : ""),
        [selectedDate]
    );

    const isOffDay = useMemo(() => {
        if (!selectedWeekday) return false;
        if (scheduleConfig?.days) {
            return scheduleConfig.days[selectedWeekday]?.status === "off";
        }
        return selectedWeekday === "Sunday";
    }, [scheduleConfig, selectedWeekday]);

    const isBlockedDate = isOffDay || dayHolidays.length > 0;

    const statusOptions = [
        { label: "Present", value: "Present", color: "bg-success-500", text: "text-success-500" },
        { label: "Absent", value: "Absent", color: "bg-danger-500", text: "text-danger-500" },
        { label: "Late", value: "Late", color: "bg-warning-500", text: "text-warning-500" },
        { label: "Half Day", value: "Half Day", color: "bg-primary-500", text: "text-primary-500" },
    ];

    const fetchData = async () => {
        try {
            setLoading(true);
            const [staffRes, attRes, holRes, schRes] = await Promise.all([
                get("/users/staff"),
                get(`/activity/staff-attendance?date=${selectedDate}`),
                get(`/activity/holidays?date=${selectedDate}`).catch(() => ({ data: [] })),
                get("/users/school/profile").catch(() => ({ data: null })),
            ]);

            if (schRes?.data?.ScheduleConfig) {
                let parsed = schRes.data.ScheduleConfig;
                if (typeof parsed === "string") {
                    try { parsed = JSON.parse(parsed); } catch { parsed = null; }
                }
                setScheduleConfig(parsed);
            }

            const relevantHolidays = (Array.isArray(holRes?.data) ? holRes.data : []).filter((h) =>
                ["all", "teachers"].includes(h.TargetType)
            );
            setDayHolidays(relevantHolidays);

            // Map existing attendance
            const attMap = {};
            (attRes.data || []).forEach(record => {
                attMap[record.StaffID] = {
                    status: record.Status,
                    remarks: record.Remarks || "",
                    isLocked: Boolean(record.IsLocked) || String(record.Source || "").toLowerCase() === "mobile_qr",
                    source: record.Source || "web",
                    markedAt: record.MarkedAt || null,
                };
            });

            const weekday = moment(selectedDate, "YYYY-MM-DD").format("dddd");
            let unavailableHidden = 0;

            // Exclude Left/Terminated staff AND staff not available on the selected weekday
            // (unless they already have an attendance record on this date)
            const activeAndAvailable = (staffRes.data || []).filter((s) => {
                const empStatus = s.EmploymentStatus || "Active";
                if (empStatus === "Left" || empStatus === "Terminated") {
                    return Boolean(attMap[s.ID]);
                }
                const availDays = parseAvailabilityDays(s.Availability);
                if (availDays.length > 0 && !availDays.includes(weekday)) {
                    if (attMap[s.ID]) return true;
                    unavailableHidden += 1;
                    return false;
                }
                return true;
            });

            setHiddenUnavailableCount(unavailableHidden);
            setStaffList(activeAndAvailable);

            // Default to null (Unmarked) for new ones if not specified
            const finalData = {};
            activeAndAvailable.forEach(s => {
                finalData[s.ID] = attMap[s.ID] || { status: null, remarks: "", isLocked: false, source: "web", markedAt: null };
            });

            setAttendanceData(finalData);
        } catch (err) {
            console.error("Staff attendance load error:", err);
            toast.error("Failed to load staff data: " + (err.response?.data || err.message));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [selectedDate]);

    const handleStatusChange = (staffID, status) => {
        if (attendanceData[staffID]?.isLocked) return;
        setAttendanceData(prev => ({
            ...prev,
            [staffID]: { ...prev[staffID], status }
        }));
    };

    const handleRemarksChange = (staffID, remarks) => {
        if (attendanceData[staffID]?.isLocked) return;
        setAttendanceData(prev => ({
            ...prev,
            [staffID]: { ...prev[staffID], remarks }
        }));
    };

    const handleMarkAllPresent = () => {
        const newData = { ...attendanceData };
        staffList.forEach(s => {
            if (!newData[s.ID]?.isLocked && !newData[s.ID]?.status) {
                newData[s.ID] = { ...newData[s.ID], status: "Present" };
            }
        });
        setAttendanceData(newData);
        toast.info("All unmarked staff have been marked as Present.");
    };

    const handleSave = async () => {
        try {
            const keepers = Object.keys(attendanceData).filter(
                id => attendanceData[id].status !== null && !attendanceData[id].isLocked
            );
            if (keepers.length === 0) {
                const hasLocked = Object.values(attendanceData).some(a => a.isLocked);
                return toast.warning(
                    hasLocked
                        ? "All marked records are locked by Mobile QR and cannot be modified."
                        : "No attendance records to save."
                );
            }

            setSaving(true);
            const formattedData = keepers.map(staffID => ({
                staffID: parseInt(staffID),
                status: attendanceData[staffID].status,
                remarks: attendanceData[staffID].remarks
            }));

            await post("/activity/mark-staff-attendance", {
                date: selectedDate,
                attendanceData: formattedData
            });
            toast.success("Attendance saved successfully");
            fetchData();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to save attendance");
        } finally {
            setSaving(false);
        }
    };

    const columns = useMemo(() => [
        {
            Header: "Staff Member",
            accessor: row => `${row.FirstName} ${row.LastName} ${row.EmployeeID}`,
            id: "staffName",
            Cell: ({ row }) => (
                <div className="flex items-center gap-3 min-w-[230px]">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                        {row.original.Photo ? (
                            <img src={row.original.Photo} alt="" className="w-full h-full object-cover" />
                        ) : (
                            <Icon icon="ph:user-bold" className="w-4 h-4" />
                        )}
                    </div>
                    <div className="min-w-0">
                        <div className="font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                            {row.original.FirstName} {row.original.LastName}
                        </div>
                        <div className="text-xs text-slate-400 font-medium">
                            {row.original.EmployeeID} • {row.original.Designation || "Staff"}
                        </div>
                    </div>
                </div>
            )
        },
        {
            Header: "Attendance Status",
            accessor: "status", // Virtual accessor for sorting if needed
            width: 400,
            Cell: ({ row }) => {
                const rec = attendanceData[row.original.ID] || {};
                const currentStatus = rec.status;
                const isLocked = Boolean(rec.isLocked);
                return (
                    <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                            {statusOptions.map(opt => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    disabled={isLocked}
                                    onClick={() => handleStatusChange(row.original.ID, opt.value)}
                                    title={isLocked ? "Marked via Mobile App QR — Locked" : `Mark ${opt.label}`}
                                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all border ${currentStatus === opt.value
                                        ? `${opt.color} border-transparent text-white shadow-lg shadow-${opt.color}/20`
                                        : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-400 hover:border-slate-300"
                                        } ${isLocked ? "opacity-75 cursor-not-allowed" : ""}`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                        {isLocked && (
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 text-[10.5px] font-semibold">
                                <Icon icon="ph:lock-key-fill" className="w-3 h-3" />
                                <span>
                                    Mobile QR • Locked
                                    {rec.markedAt ? ` (${moment(rec.markedAt).format("hh:mm A")})` : ""}
                                </span>
                            </div>
                        )}
                    </div>
                );
            }
        },
        {
            Header: "Remarks / Notes",
            accessor: "remarks",
            Cell: ({ row }) => {
                const rec = attendanceData[row.original.ID] || {};
                const isLocked = Boolean(rec.isLocked);
                return (
                    <div className="relative group w-full">
                        <input
                            type="text"
                            disabled={isLocked}
                            placeholder={isLocked ? "Locked (Mobile QR)" : "Add optional note..."}
                            value={rec.remarks || ""}
                            onChange={(e) => handleRemarksChange(row.original.ID, e.target.value)}
                            className={`w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-lg px-4 py-2 text-xs focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all ${isLocked ? "opacity-60 cursor-not-allowed" : ""}`}
                        />
                        <Icon
                            icon={isLocked ? "ph:lock-simple-fill" : "ph:note-pencil"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-primary-500"
                        />
                    </div>
                );
            }
        }
    ], [attendanceData, staffList]);

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:users-three-bold"
                title="Staff Attendance"
                description="Monitor and mark daily attendance for all administrative and teaching staff."
            />

            {/* Controls */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white dark:bg-[#111111] p-4 rounded-2xl border dark:border-[#2f3336] shadow-sm">
                <div className="w-full md:w-64">
                    <Textinput
                        type="date"
                        label="Select Attendance Date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        icon="ph:calendar-plus-bold"
                    />
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full md:w-auto">
                    <div className="hidden lg:flex items-center gap-4 px-6 border-x dark:border-slate-800 h-10">
                        <div className="text-center">
                            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{Object.values(attendanceData).filter(a => a.status === 'Present').length}</div>
                            <div className="text-xs text-success-500 font-bold">Present</div>
                        </div>
                        <div className="text-center border-l dark:border-slate-800 pl-4">
                            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{Object.values(attendanceData).filter(a => a.status === 'Absent').length}</div>
                            <div className="text-xs text-danger-500 font-bold">Absent</div>
                        </div>
                        <div className="text-center border-l dark:border-slate-800 pl-4">
                            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{Object.values(attendanceData).filter(a => a.status === 'Late').length}</div>
                            <div className="text-xs text-warning-500 font-bold">Late</div>
                        </div>
                        <div className="text-center border-l dark:border-slate-800 pl-4">
                            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{Object.values(attendanceData).filter(a => a.status === 'Half Day').length}</div>
                            <div className="text-xs text-primary-500 font-bold">Half Day</div>
                        </div>
                    </div>

                    <button
                        onClick={handleMarkAllPresent}
                        disabled={isBlockedDate || loading || staffList.length === 0}
                        className="w-full sm:flex-1 md:flex-none md:w-auto flex items-center justify-center gap-2 border border-primary-500 text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-500/5 disabled:opacity-40 disabled:cursor-not-allowed px-6 py-2.5 rounded-lg text-sm whitespace-nowrap transition-all"
                    >
                        <Icon icon="ph:check-all-bold" className="w-5 h-5 shrink-0" />
                        Mark All Present
                    </button>

                    <button
                        onClick={handleSave}
                        disabled={saving || isBlockedDate || staffList.length === 0}
                        className="w-full sm:flex-1 md:flex-none md:w-auto flex items-center justify-center gap-2 bg-primary-500 hover:bg-primary-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-8 py-2.5 rounded-lg text-sm whitespace-nowrap shadow-lg shadow-primary-500/25 transition-all active:scale-95"
                    >
                        {saving ? (
                            <Icon icon="ph:spinner-gap-bold" className="w-5 h-5 animate-spin shrink-0" />
                        ) : (
                            <>
                                <Icon icon="ph:check-circle-bold" className="w-5 h-5 shrink-0" />
                                Save Attendance
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Availability Filter Info */}
            {!isBlockedDate && !loading && hiddenUnavailableCount > 0 && (
                <div className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <Icon icon="ph:calendar-check-duotone" className="w-4 h-4 text-primary-500 shrink-0" />
                    <span>
                        Showing <strong>{staffList.length}</strong> staff scheduled for <strong>{selectedWeekday}</strong> ({hiddenUnavailableCount} staff member{hiddenUnavailableCount > 1 ? "s" : ""} not available on {selectedWeekday} hidden).
                    </span>
                </div>
            )}

            {/* Table or Blocked Notice */}
            {loading ? (
                <div className="card p-4 border dark:border-[#2f3336] bg-white dark:bg-[#111111] rounded-2xl"><SkeletonTable count={8} /></div>
            ) : isBlockedDate ? (
                <div className="p-12 rounded-2xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-300/80 dark:border-amber-500/35 text-center space-y-2.5">
                    <div className="h-14 w-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                        <Icon icon={isOffDay ? "ph:calendar-x-duotone" : "ph:calendar-star-duotone"} className="w-8 h-8" />
                    </div>
                    <h4 className="text-base font-bold text-amber-900 dark:text-amber-200 mb-0">
                        {isOffDay
                            ? `Institute Off Day (${selectedWeekday})`
                            : `Declared Holiday: ${dayHolidays.map((h) => h.Title).join(" • ")}`}
                    </h4>
                    <p className="text-xs text-amber-800/80 dark:text-amber-300/80 max-w-md mx-auto mb-0">
                        {isOffDay
                            ? `Attendance cannot be marked on ${selectedWeekday} because it is configured as an institute off day. Please select a working date.`
                            : "Attendance cannot be marked on a declared holiday. Payroll automatically counts this as a paid holiday for scheduled staff."}
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden border dark:border-[#2f3336] rounded-2xl bg-white dark:bg-[#111111] shadow-sm">
                    <DataTable
                        columns={columns}
                        data={staffList}
                        searchPlaceholder="Search staff by name or ID..."
                    />
                </div>
            )}
        </div>
    );
};

export default StaffAttendance;
