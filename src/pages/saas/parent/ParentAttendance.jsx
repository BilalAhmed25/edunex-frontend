import React, { useEffect, useState } from "react";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import Select from "@/components/ui/Select";
import SkeletonTable from "@/components/skeleton/Table";
import { useParentPortal, ChildSwitcher } from "@/context/ParentPortalContext";
import moment from "moment";

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
].map((m, idx) => ({ value: String(idx + 1), label: m }));

const ParentAttendance = () => {
    const { selectedChild } = useParentPortal();
    const [month, setMonth] = useState(String(new Date().getMonth() + 1));
    const [year, setYear] = useState(String(new Date().getFullYear()));
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState({ attendance: [], summary: {} });

    const yearOptions = Array.from({ length: 5 }, (_, i) => {
        const y = String(new Date().getFullYear() - i);
        return { value: y, label: y };
    });

    useEffect(() => {
        if (!selectedChild?.ID) return;
        setLoading(true);
        get(`/parent/child/${selectedChild.ID}/attendance?month=${month}&year=${year}`)
            .then((res) => setData(res.data || { attendance: [], summary: {} }))
            .catch(() => setData({ attendance: [], summary: {} }))
            .finally(() => setLoading(false));
    }, [selectedChild?.ID, month, year]);

    const s = data.summary || {};
    const pct = s.totalDays ? Math.round(((s.presentCount || 0) / s.totalDays) * 100) : 0;

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:calendar-check-bold"
                title="Child Attendance"
                description="Review monthly attendance records and presence rate for your child."
            />

            <ChildSwitcher />

            <div className="flex flex-wrap items-center gap-3">
                <div className="w-[180px]">
                    <Select
                        label="Month"
                        options={MONTHS}
                        value={MONTHS.find((m) => m.value === month)}
                        onChange={(opt) => setMonth(opt?.value || "1")}
                    />
                </div>
                <div className="w-[140px]">
                    <Select
                        label="Year"
                        options={yearOptions}
                        value={yearOptions.find((y) => y.value === year)}
                        onChange={(opt) => setYear(opt?.value || String(new Date().getFullYear()))}
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-violet-300/70 dark:border-primary-500/35 bg-gradient-to-br from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Attendance Rate</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">{pct}%</h3>
                    </div>
                    <Icon icon="ph:chart-pie-slice-duotone" className="w-12 h-12 text-primary-600/80 shrink-0" />
                </div>
                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Present</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">{s.presentCount || 0}</h3>
                    </div>
                    <Icon icon="ph:check-circle-duotone" className="w-12 h-12 text-emerald-600/80 shrink-0" />
                </div>
                <div className="rounded-2xl border border-rose-300/70 dark:border-rose-500/35 bg-gradient-to-br from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Absent</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">{s.absentCount || 0}</h3>
                    </div>
                    <Icon icon="ph:x-circle-duotone" className="w-12 h-12 text-rose-600/80 shrink-0" />
                </div>
                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Late / Leave</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {(s.lateCount || 0) + (s.leaveCount || 0)}
                        </h3>
                    </div>
                    <Icon icon="ph:clock-duotone" className="w-12 h-12 text-amber-600/80 shrink-0" />
                </div>
            </div>

            <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden">
                {loading ? (
                    <div className="p-4"><SkeletonTable count={6} /></div>
                ) : (data.attendance || []).length === 0 ? (
                    <div className="p-10 text-center">
                        <Icon icon="ph:calendar-blank-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                        <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                            No Attendance Records
                        </h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                            No attendance was recorded for this month.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-500">
                                <tr>
                                    <th className="p-3.5">Date</th>
                                    <th className="p-3.5">Day</th>
                                    <th className="p-3.5">Status</th>
                                    <th className="p-3.5">Remarks</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {data.attendance.map((row) => (
                                    <tr key={row.ID}>
                                        <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-100">
                                            {moment(row.Date).format("DD MMM YYYY")}
                                        </td>
                                        <td className="p-3.5 text-slate-500">{moment(row.Date).format("dddd")}</td>
                                        <td className="p-3.5">
                                            <span
                                                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                    row.Status === "Present"
                                                        ? "bg-emerald-500/10 text-emerald-600"
                                                        : row.Status === "Absent"
                                                            ? "bg-rose-500/10 text-rose-600"
                                                            : row.Status === "Late"
                                                                ? "bg-amber-500/10 text-amber-600"
                                                                : "bg-sky-500/10 text-sky-600"
                                                }`}
                                            >
                                                {row.Status}
                                            </span>
                                        </td>
                                        <td className="p-3.5 text-slate-500 text-xs">{row.Remarks || "—"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ParentAttendance;
