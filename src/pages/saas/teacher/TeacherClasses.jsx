import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { get } from "@/lib/apiClient";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";

const DAY_MAP = {
    1: "Monday",
    2: "Tuesday",
    3: "Wednesday",
    4: "Thursday",
    5: "Friday",
    6: "Saturday",
    7: "Sunday",
};

const formatTime12 = (t) => {
    if (!t) return "";
    const parts = String(t).slice(0, 5).split(":").map(Number);
    if (parts.length < 2 || Number.isNaN(parts[0])) return String(t).slice(0, 5);
    const ampm = parts[0] >= 12 ? "PM" : "AM";
    const h = parts[0] % 12 || 12;
    return `${h}:${String(parts[1]).padStart(2, "0")} ${ampm}`;
};

const TeacherClasses = () => {
    const { user } = useSelector((state) => state.auth);
    const isAdmin =
        user?.RoleID === 2 ||
        user?.RoleID === 1 ||
        ["schooladmin", "superadmin"].includes(
            String(user?.RoleName || "").trim().toLowerCase().replace(/\s+/g, "")
        );

    const [schedule, setSchedule] = useState([]);
    const [staffList, setStaffList] = useState([]);
    const [selectedStaff, setSelectedStaff] = useState("");
    const [typeFilter, setTypeFilter] = useState("all"); // all | regular | course
    const [loading, setLoading] = useState(true);
    const [selectedDay, setSelectedDay] = useState(() => {
        const d = new Date().getDay();
        return d === 0 ? 7 : d;
    });

    const fetchData = async () => {
        try {
            setLoading(true);
            const res = await get(`/lms/teacher-schedule${selectedStaff ? `?staffID=${selectedStaff}` : ""}`);
            setSchedule(Array.isArray(res?.data) ? res.data : []);

            if (isAdmin && staffList.length === 0) {
                const sRes = await get("/users/staff");
                setStaffList(Array.isArray(sRes?.data) ? sRes.data : []);
            }
        } catch {
            toast.error("Failed to load schedule");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [selectedStaff]);

    const hasSundaySessions = useMemo(
        () => schedule.some((s) => Number(s.DayOfWeek) === 7),
        [schedule]
    );
    const visibleDays = hasSundaySessions ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6];

    const filteredSchedule = useMemo(() => {
        return schedule.filter((s) => {
            if (Number(s.DayOfWeek) !== Number(selectedDay)) return false;
            const sType = s.ScheduleType || "regular";
            if (typeFilter !== "all" && sType !== typeFilter) return false;
            return true;
        });
    }, [schedule, selectedDay, typeFilter]);

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:calendar-bold"
                title={isAdmin ? "Institutional Schedule" : "My Teaching Schedule"}
                description={
                    isAdmin
                        ? "Monitor regular class periods and course sessions across all faculty members."
                        : "Your upcoming regular classes and course sessions."
                }
            />

            {/* Filters */}
            <div className="flex flex-col lg:flex-row gap-4 justify-between lg:items-end bg-white dark:bg-[#111111] border dark:border-[#2f3336] p-4 rounded-2xl">
                <div className="flex flex-col sm:flex-row sm:items-end gap-4 flex-1">
                    <div className="space-y-2">
                        <div className="text-xs font-bold text-slate-400 px-1">Select Session Day</div>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                            {visibleDays.map((d) => (
                                <button
                                    key={d}
                                    type="button"
                                    onClick={() => setSelectedDay(d)}
                                    className={`flex-shrink-0 px-4 py-2 rounded-lg text-xs font-semibold border transition-all ${
                                        selectedDay === d
                                            ? "bg-primary-500 border-primary-500 text-white shadow-lg shadow-primary-500/20"
                                            : "bg-slate-50 dark:bg-slate-800 border-transparent text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                                    }`}
                                >
                                    {DAY_MAP[d].substring(0, 3)}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="text-xs font-bold text-slate-400 px-1">Schedule Type</div>
                        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700">
                            {[
                                { value: "all", label: "All" },
                                { value: "regular", label: "Regular Class" },
                                { value: "course", label: "Courses" },
                            ].map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setTypeFilter(opt.value)}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                                        typeFilter === opt.value
                                            ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                            : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {isAdmin && (
                    <div className="space-y-2 w-full lg:w-64 shrink-0">
                        <div className="text-xs font-bold text-slate-400 px-1">Faculty Member</div>
                        <select
                            value={selectedStaff}
                            onChange={(e) => setSelectedStaff(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 rounded-lg text-sm px-4 py-2.5 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                        >
                            <option value="">All Teachers</option>
                            {staffList.map((s) => (
                                <option key={s.ID} value={s.ID}>
                                    {s.FirstName} {s.LastName}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* Schedule View */}
            {loading ? (
                <div className="card p-4 border dark:border-[#2f3336] bg-white dark:bg-[#111111] rounded-2xl">
                    <SkeletonTable count={4} />
                </div>
            ) : filteredSchedule.length === 0 ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-10 text-center">
                    <Icon icon="ph:calendar-x-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        No Sessions Found
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                        There are no regular classes or course sessions scheduled for {DAY_MAP[selectedDay]}.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredSchedule.map((item, idx) => {
                        const isCourse = item.ScheduleType === "course";
                        return (
                            <div
                                key={`${item.ScheduleType || "regular"}-${item.ID || idx}`}
                                className="group relative card p-4 border dark:border-[#2f3336] bg-white dark:bg-[#111111] rounded-2xl hover:border-primary-500/50 hover:shadow-2xl hover:shadow-primary-500/10 transition-all duration-300"
                            >
                                {/* Time Badge */}
                                <div className="absolute top-4 right-4 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
                                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                        {formatTime12(item.StartTime)} – {formatTime12(item.EndTime)}
                                    </span>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-3 pr-28">
                                        <div
                                            className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm shrink-0 ${
                                                item.IsBreak
                                                    ? "bg-amber-100 text-amber-600"
                                                    : isCourse
                                                        ? "bg-violet-50 dark:bg-violet-900/25 text-violet-600 dark:text-violet-400"
                                                        : "bg-sky-50 dark:bg-sky-900/25 text-sky-600 dark:text-sky-400"
                                            }`}
                                        >
                                            <Icon
                                                icon={
                                                    item.IsBreak
                                                        ? "ph:coffee-bold"
                                                        : isCourse
                                                            ? "ph:graduation-cap-duotone"
                                                            : "ph:books-duotone"
                                                }
                                                className="w-6 h-6"
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-xs font-semibold text-slate-400 leading-none mb-1">
                                                {isCourse ? "Course" : "Subject"}
                                            </div>
                                            <h4 className="text-base font-semibold text-slate-800 dark:text-white leading-tight truncate mb-0">
                                                {isCourse ? item.CourseTitle : item.SubjectName}
                                            </h4>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 pt-4 border-t dark:border-slate-800">
                                        <div>
                                            <div className="text-xs font-semibold text-slate-400 mb-1">
                                                {isCourse ? "Batch" : "Class & Section"}
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Icon
                                                    icon={isCourse ? "ph:stack-bold" : "ph:users-bold"}
                                                    className="w-3.5 h-3.5 text-slate-400 shrink-0"
                                                />
                                                <span className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">
                                                    {isCourse
                                                        ? item.BatchName
                                                        : `${item.ClassName}${item.SectionName ? ` - ${item.SectionName}` : ""}`}
                                                </span>
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-xs font-semibold text-slate-400 mb-1">Location</div>
                                            <div className="flex items-center gap-1.5">
                                                <Icon icon="ph:map-pin-bold" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                <span className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">
                                                    {item.RoomNo ? `Room ${item.RoomNo}` : "Main Hall"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {isAdmin && (
                                        <div className="flex items-center justify-between gap-2 pt-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center shrink-0">
                                                    <Icon icon="ph:user-bold" className="w-3.5 h-3.5 text-slate-500" />
                                                </div>
                                                <span className="text-xs font-bold text-slate-500 truncate">
                                                    Instructor:{" "}
                                                    <span className="text-slate-700 dark:text-slate-300">
                                                        {item.StaffName || "TBA"}
                                                    </span>
                                                </span>
                                            </div>
                                            <span
                                                className={`text-[11px] font-semibold shrink-0 ${
                                                    isCourse
                                                        ? "text-violet-600 dark:text-violet-400"
                                                        : "text-sky-600 dark:text-sky-400"
                                                }`}
                                            >
                                                {isCourse ? "Course" : "Regular Class"}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="absolute bottom-0 left-6 right-6 h-1 w-0 bg-primary-500 transition-all duration-300 group-hover:w-[calc(100%-48px)] rounded-full" />
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default TeacherClasses;
