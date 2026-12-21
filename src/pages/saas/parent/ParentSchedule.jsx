import React, { useEffect, useState } from "react";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import { useParentPortal, ChildSwitcher } from "@/context/ParentPortalContext";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const formatTime12 = (t) => {
    if (!t) return "";
    const parts = String(t).slice(0, 5).split(":").map(Number);
    if (parts.length < 2 || Number.isNaN(parts[0])) return t;
    const ampm = parts[0] >= 12 ? "PM" : "AM";
    const h = parts[0] % 12 || 12;
    return `${h}:${String(parts[1]).padStart(2, "0")} ${ampm}`;
};

const getDayLabel = (d) => {
    if (typeof d === "string" && isNaN(Number(d))) return d;
    const n = Number(d);
    if (n === 7) return "Sunday";
    return DAY_NAMES[n] || `Day ${d}`;
};

const ParentSchedule = () => {
    const { selectedChild } = useParentPortal();
    const [loading, setLoading] = useState(false);
    const [schedule, setSchedule] = useState({ classSchedule: [], courseSchedule: [] });

    useEffect(() => {
        if (!selectedChild?.ID) return;
        setLoading(true);
        get(`/parent/child/${selectedChild.ID}/schedule`)
            .then((res) =>
                setSchedule({
                    classSchedule: res.data?.classSchedule || [],
                    courseSchedule: res.data?.courseSchedule || [],
                })
            )
            .catch(() => setSchedule({ classSchedule: [], courseSchedule: [] }))
            .finally(() => setLoading(false));
    }, [selectedChild?.ID]);

    const isEmpty = schedule.classSchedule.length === 0 && schedule.courseSchedule.length === 0;

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:calendar-bold"
                title="Class & Course Schedule"
                description="View your child's weekly class periods and enrolled course timings."
            />

            <ChildSwitcher />

            {loading ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4">
                    <SkeletonTable count={5} />
                </div>
            ) : isEmpty ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-10 text-center">
                    <Icon icon="ph:calendar-x-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        No Schedule Published Yet
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                        Class timetable and course batch timings will appear here once scheduled.
                    </p>
                </div>
            ) : (
                <div className="space-y-6">
                    {schedule.classSchedule.length > 0 && (
                        <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden">
                            <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 font-semibold text-sm text-slate-800 dark:text-slate-100">
                                Regular Class Timetable
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-500">
                                        <tr>
                                            <th className="p-3.5">Day</th>
                                            <th className="p-3.5">Time</th>
                                            <th className="p-3.5">Subject</th>
                                            <th className="p-3.5">Teacher</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {schedule.classSchedule.map((row, idx) => (
                                            <tr key={idx}>
                                                <td className="p-3.5 font-semibold text-slate-700 dark:text-slate-200">{getDayLabel(row.DayOfWeek)}</td>
                                                <td className="p-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                                    {formatTime12(row.StartTime)} — {formatTime12(row.EndTime)}
                                                </td>
                                                <td className="p-3.5 font-semibold text-primary-600 dark:text-primary-400">{row.SubjectName || row.SlotName || "—"}</td>
                                                <td className="p-3.5 text-slate-600 dark:text-slate-300">{row.StaffName || "—"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {schedule.courseSchedule.length > 0 && (
                        <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden">
                            <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 font-semibold text-sm text-slate-800 dark:text-slate-100">
                                Enrolled Course Sessions
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-500">
                                        <tr>
                                            <th className="p-3.5">Day</th>
                                            <th className="p-3.5">Time</th>
                                            <th className="p-3.5">Course &amp; Batch</th>
                                            <th className="p-3.5">Instructor</th>
                                            <th className="p-3.5">Room</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {schedule.courseSchedule.map((row, idx) => (
                                            <tr key={idx}>
                                                <td className="p-3.5 font-semibold text-slate-700 dark:text-slate-200">{getDayLabel(row.DayOfWeek)}</td>
                                                <td className="p-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                                    {formatTime12(row.StartTime)} — {formatTime12(row.EndTime)}
                                                </td>
                                                <td className="p-3.5">
                                                    <div className="font-semibold text-primary-600 dark:text-primary-400">{row.CourseTitle}</div>
                                                    <div className="text-xs text-slate-400">{row.BatchName}</div>
                                                </td>
                                                <td className="p-3.5 text-slate-600 dark:text-slate-300">{row.InstructorName || "—"}</td>
                                                <td className="p-3.5 text-slate-500">{row.Room || "—"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ParentSchedule;
