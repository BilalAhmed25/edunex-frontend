import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from "recharts";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import { get } from "@/lib/apiClient";
import BlankProfile from "@/assets/images/placeholder/blank-profile.png";

const formatCurrency = (val) =>
    Number(val || 0).toLocaleString("en-US", { maximumFractionDigits: 0 });

const Dashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const res = await get("/activity/dashboard-overview");
                setData(res.data || null);
            } catch (err) {
                setData(null);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const counts = data?.counts || { students: 0, staff: 0, classes: 0, sections: 0, subjects: 0 };
    const att = data?.attendanceToday || { present: 0, absent: 0, late: 0, totalMarked: 0, staffPresent: 0 };
    const finance = data?.finance || { collectedTotal: 0, pendingTotal: 0, expensesTotal: 0 };
    const attendanceRate =
        att.totalMarked > 0 ? Math.round((att.present / att.totalMarked) * 100) : 0;

    return (
        <div className="space-y-4 pb-6">
            <PageHeader title="Dashboard" icon="ph:squares-four-duotone" />

            {/* Top KPI Cards (Live Data) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-xl border border-primary-200/70 dark:border-primary-500/25 bg-gradient-to-tr from-primary-100/90 via-primary-50/40 to-white dark:from-primary-500/20 dark:via-primary-500/5 dark:to-[#14161F] p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-0">
                                Total Students
                            </p>
                            <div className="flex items-baseline gap-2 mt-1">
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {loading ? "—" : counts.students.toLocaleString()}
                                </h3>
                                <span className="text-xs text-primary-600 dark:text-primary-400 font-medium">
                                    {counts.classes} classes
                                </span>
                            </div>
                        </div>
                        <div className="h-10 w-10 rounded-lg bg-primary-500/12 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                            <Icon icon="ph:student-duotone" className="text-xl" />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-secondary-200/70 dark:border-secondary-500/25 bg-gradient-to-tr from-secondary-100/90 via-secondary-50/40 to-white dark:from-secondary-500/20 dark:via-secondary-500/5 dark:to-[#14161F] p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-0">
                                Total Staff
                            </p>
                            <div className="flex items-baseline gap-2 mt-1">
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {loading ? "—" : counts.staff.toLocaleString()}
                                </h3>
                                <span className="text-xs text-secondary-700 dark:text-secondary-400 font-medium">
                                    {att.staffPresent} present today
                                </span>
                            </div>
                        </div>
                        <div className="h-10 w-10 rounded-lg bg-secondary-500/12 text-secondary-600 dark:text-secondary-400 flex items-center justify-center shrink-0">
                            <Icon icon="ph:chalkboard-teacher-duotone" className="text-xl" />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-500/25 bg-gradient-to-tr from-emerald-100/85 via-emerald-50/35 to-white dark:from-emerald-500/20 dark:via-emerald-500/5 dark:to-[#14161F] p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-0">
                                Today&apos;s Attendance
                            </p>
                            <div className="flex items-baseline gap-2 mt-1">
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {loading ? "—" : `${attendanceRate}%`}
                                </h3>
                                <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                                    {att.present} present / {att.absent} absent
                                </span>
                            </div>
                        </div>
                        <div className="h-10 w-10 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <Icon icon="ph:calendar-check-duotone" className="text-xl" />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-amber-200/70 dark:border-amber-500/25 bg-gradient-to-tr from-amber-100/85 via-amber-50/35 to-white dark:from-amber-500/20 dark:via-amber-500/5 dark:to-[#14161F] p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-0">
                                Fee Collections
                            </p>
                            <div className="flex items-baseline gap-2 mt-1">
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {loading ? "—" : formatCurrency(finance.collectedTotal)}
                                </h3>
                                <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                                    {formatCurrency(finance.pendingTotal)} pending
                                </span>
                            </div>
                        </div>
                        <div className="h-10 w-10 rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <Icon icon="ph:wallet-duotone" className="text-xl" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* 7-Day Attendance Trend */}
                <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                            7-Day Student Attendance
                        </h3>
                        <Link
                            to="/attendance/student"
                            className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            Mark Attendance
                        </Link>
                    </div>
                    <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data?.attendanceTrend || []} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="dashPresent" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.28} />
                                        <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="dashAbsent" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#EF4444" stopOpacity={0.22} />
                                        <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" height={24} />
                                <YAxis width={36} tick={{ fontSize: 12 }} stroke="#94a3b8" allowDecimals={false} />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: "10px",
                                        border: "1px solid #e2e8f0",
                                        fontSize: "12px",
                                    }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="present"
                                    name="Present"
                                    stroke="#7C3AED"
                                    strokeWidth={2}
                                    fill="url(#dashPresent)"
                                />
                                <Area
                                    type="monotone"
                                    dataKey="absent"
                                    name="Absent"
                                    stroke="#EF4444"
                                    strokeWidth={2}
                                    fill="url(#dashAbsent)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Students per Class */}
                <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                            Students by Class
                        </h3>
                        <Link
                            to="/academic/classes"
                            className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            Manage Classes
                        </Link>
                    </div>
                    {(data?.classDistribution || []).length === 0 ? (
                        <div className="h-[250px] flex items-center justify-center text-xs text-slate-400">
                            No classes found yet.
                        </div>
                    ) : (
                        <div className="h-[250px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.classDistribution} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                                    <XAxis
                                        dataKey="name"
                                        tick={{ fontSize: 11 }}
                                        stroke="#94a3b8"
                                        height={24}
                                        tickFormatter={(v) => (v.length > 12 ? `${v.slice(0, 12)}…` : v)}
                                    />
                                    <YAxis width={36} tick={{ fontSize: 12 }} stroke="#94a3b8" allowDecimals={false} />
                                    <Tooltip
                                        contentStyle={{
                                            borderRadius: "10px",
                                            border: "1px solid #e2e8f0",
                                            fontSize: "12px",
                                        }}
                                    />
                                    <Bar dataKey="students" name="Students" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Row: Recent Admissions & Recent Communications */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                            Recent Student Admissions
                        </h3>
                        <Link
                            to="/users/students"
                            className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            View All
                        </Link>
                    </div>
                    {(data?.recentStudents || []).length === 0 ? (
                        <p className="text-xs text-slate-400 py-5 text-center mb-0">
                            No students admitted yet.
                        </p>
                    ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {data.recentStudents.map((st) => (
                                <div key={st.ID} className="py-2 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <img
                                            src={st.Photo || BlankProfile}
                                            alt={st.FirstName}
                                            className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                        />
                                        <div className="min-w-0">
                                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                                {st.FirstName} {st.LastName}
                                            </div>
                                            <div className="text-xs text-slate-500 truncate">
                                                {[st.ClassName, st.SectionName].filter(Boolean).join(" — ") || "Unassigned"}
                                            </div>
                                        </div>
                                    </div>
                                    <span className="text-xs font-mono text-slate-400 shrink-0">
                                        {st.RollNumber ? `Roll #${st.RollNumber}` : `#${st.ID}`}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                            Recent Alerts &amp; Activity
                        </h3>
                        <span className="text-xs text-slate-400">
                            {counts.sections} sections &bull; {counts.subjects} subjects
                        </span>
                    </div>
                    {(data?.recentCommunications || []).length === 0 ? (
                        <p className="text-xs text-slate-400 py-5 text-center mb-0">
                            No recent communication logs.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {data.recentCommunications.map((log) => (
                                <div
                                    key={log.ID}
                                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 flex items-start justify-between gap-3"
                                >
                                    <div className="min-w-0">
                                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                                            {log.Type} &bull; {log.Recipient}
                                        </div>
                                        <p className="text-xs text-slate-500 truncate mb-0 mt-0.5">
                                            {log.Message}
                                        </p>
                                    </div>
                                    <span className="text-xs font-medium text-primary-600 dark:text-primary-400 shrink-0">
                                        {log.Status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
