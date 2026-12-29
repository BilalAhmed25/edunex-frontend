import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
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
    LabelList,
} from "recharts";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import { get } from "@/lib/apiClient";
import BlankProfile from "@/assets/images/placeholder/blank-profile.png";
import { isStudentUser, isParentUser } from "@/configs/navigation";
import StudentDashboard from "@/pages/saas/student/StudentDashboard";
import ParentDashboard from "@/pages/saas/parent/ParentDashboard";

const formatCurrency = (val) =>
    Number(val || 0).toLocaleString("en-US", { maximumFractionDigits: 0 });

const formatLogTime = (ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return "";
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.round((todayStart - targetStart) / 86400000);
    const timeStr = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    if (diffDays === 0) return `Today · ${timeStr}`;
    if (diffDays === 1) return `Yesterday · ${timeStr}`;
    const dateStr = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    return `${dateStr} · ${timeStr}`;
};

const getLogBadgeStyle = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "sent" || s === "success" || s === "delivered") {
        return {
            iconBg: "bg-emerald-500 text-white",
            icon: "ph:chat-circle-dots-fill",
            pill: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
        };
    }
    if (s === "failed" || s === "error") {
        return {
            iconBg: "bg-rose-500 text-white",
            icon: "ph:envelope-simple-fill",
            pill: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400",
        };
    }
    return {
        iconBg: "bg-amber-500 text-white",
        icon: "ph:bell-ringing-fill",
        pill: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
    };
};

const Dashboard = () => {
    const { user } = useSelector((state) => state.auth);
    const isStudent = isStudentUser(user);
    const isParent = isParentUser(user);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isStudent || isParent) {
            setLoading(false);
            return;
        }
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
    }, [isStudent, isParent]);

    if (isStudent) return <StudentDashboard />;
    if (isParent) return <ParentDashboard />;

    const counts = data?.counts || { students: 0, staff: 0, classes: 0, sections: 0, subjects: 0 };
    const smsStats = data?.smsStats || { total: 0, pending: 0, sent: 0, failed: 0 };
    const att = data?.attendanceToday || { present: 0, absent: 0, late: 0, totalMarked: 0, staffPresent: 0 };
    const finance = data?.finance || { collectedTotal: 0, pendingTotal: 0, expensesTotal: 0 };
    const attendanceRate =
        att.totalMarked > 0 ? Math.round((att.present / att.totalMarked) * 100) : 0;

    const greetingName =
        `${user?.FirstName || ""} ${user?.LastName || ""}`.trim() ||
        user?.FullName ||
        user?.Name ||
        "Welcome back";

    const instituteName =
        data?.school?.Name ||
        user?.SchoolName ||
        user?.school?.Name ||
        "your campus";

    const todayLabel = new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });

    return (
        <div className="space-y-4 pb-6">
            <PageHeader
                title="Dashboard"
                description="Overview & real-time insights"
                icon="ph:chart-pie-slice-duotone"
            />

            {/* Greeting & Live Date Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight mb-0">
                        {greetingName}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                        Here&apos;s what&apos;s happening at {instituteName} today.
                    </p>
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 w-fit shrink-0">
                    <Icon icon="ph:calendar-blank-bold" className="w-4 h-4 text-primary-500" />
                    <span>{todayLabel}</span>
                </div>
            </div>

            {/* Top KPI Cards (Live Data) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                {/* Total Students */}
                <div className="rounded-2xl border border-primary-300/70 dark:border-primary-500/35 bg-gradient-to-br from-primary-200/80 via-primary-100/55 to-primary-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                Total Students
                            </p>
                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                {loading ? "—" : counts.students.toLocaleString()}
                            </h3>
                        </div>
                        <Icon icon="ph:student-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                        <strong className="font-semibold text-primary-700 dark:text-primary-400">{counts.classes}</strong>{" "}
                        {counts.classes === 1 ? "class" : "classes"} configured
                    </div>
                </div>

                {/* Total Staff */}
                <div className="rounded-2xl border border-sky-300/70 dark:border-secondary-500/35 bg-gradient-to-br from-sky-200/80 via-sky-100/55 to-sky-50/40 dark:from-secondary-500/30 dark:via-secondary-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                Total Staff
                            </p>
                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                {loading ? "—" : counts.staff.toLocaleString()}
                            </h3>
                        </div>
                        <Icon icon="ph:chalkboard-teacher-duotone" className="w-14 h-14 text-secondary-600/80 dark:text-secondary-400 shrink-0" />
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                        <strong className="font-semibold text-slate-800 dark:text-slate-200">{att.staffPresent}</strong> present today
                    </div>
                </div>

                {/* Today's Attendance */}
                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                Today&apos;s Attendance
                            </p>
                            {!loading && att.totalMarked === 0 ? (
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white leading-tight mb-0">
                                    Not marked yet
                                </h3>
                            ) : (
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {loading ? "—" : `${attendanceRate}%`}
                                </h3>
                            )}
                        </div>
                        <Icon icon="ph:calendar-check-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                    </div>
                    <div>
                        {!loading && att.totalMarked === 0 ? (
                            <Link
                                to="/attendance/student"
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 transition-colors"
                            >
                                <Icon icon="ph:check-bold" className="w-3 h-3" />
                                Mark now
                            </Link>
                        ) : (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                <strong className="font-semibold text-emerald-700 dark:text-emerald-400">{att.present}</strong> present &bull;{" "}
                                <strong className="font-semibold text-rose-600 dark:text-rose-400">{att.absent}</strong> absent
                            </span>
                        )}
                    </div>
                </div>

                {/* Fee Collections */}
                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                Fee Collections
                            </p>
                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                {loading ? "—" : `Rs. ${formatCurrency(finance.collectedTotal)}`}
                            </h3>
                        </div>
                        <Icon icon="ph:wallet-duotone" className="w-14 h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                        <strong className="font-semibold text-slate-800 dark:text-slate-200">Rs. {formatCurrency(finance.pendingTotal)}</strong> pending
                    </div>
                </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* 7-Day Attendance Trend */}
                <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                7-Day Student Attendance
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                Students present each day &bull; out of {counts.students}
                            </p>
                        </div>
                        <Link
                            to="/attendance/student"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap shrink-0"
                        >
                            <span>Mark Attendance</span>
                            <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
                        </Link>
                    </div>
                    <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data?.attendanceTrend || []} margin={{ top: 20, right: 12, left: -14, bottom: 4 }}>
                                <defs>
                                    <linearGradient id="dashPresent" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.25} />
                                        <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
                                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" axisLine={false} tickLine={false} tickMargin={10} height={32} />
                                <YAxis width={36} tick={{ fontSize: 12 }} stroke="#94a3b8" axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: "10px",
                                        border: "1px solid #e2e8f0",
                                        fontSize: "12px",
                                    }}
                                />
                                <Area
                                    type="linear"
                                    dataKey="present"
                                    name="Present"
                                    stroke="#7C3AED"
                                    strokeWidth={2.5}
                                    fill="url(#dashPresent)"
                                    dot={{ r: 4.5, fill: "#ffffff", stroke: "#7C3AED", strokeWidth: 2.5 }}
                                    activeDot={{ r: 6, fill: "#7C3AED", stroke: "#ffffff", strokeWidth: 2 }}
                                >
                                    <LabelList dataKey="present" position="top" offset={8} style={{ fontSize: "12px", fontWeight: 600, fill: "#475569" }} />
                                </Area>
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Students per Class */}
                <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col">
                    <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                Students by Class
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                Class-wise student strength
                            </p>
                        </div>
                        <Link
                            to="/academic/classes"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap shrink-0"
                        >
                            <span>Manage Classes</span>
                            <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
                        </Link>
                    </div>
                    {(data?.classDistribution || []).length === 0 ? (
                        <div className="flex-1 min-h-[250px] flex flex-col items-center justify-center text-center px-4">
                            <div className="h-16 w-16 rounded-2xl bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400 flex items-center justify-center mb-3.5">
                                <Icon icon="ph:stack-duotone" className="w-9 h-9" />
                            </div>
                            <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                                No classes yet
                            </h4>
                            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-[280px] mb-0">
                                Create your first class or section, then assign students to it.
                            </p>
                        </div>
                    ) : (
                        <div className="h-[250px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.classDistribution} margin={{ top: 10, right: 8, left: -14, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
                                    <XAxis
                                        dataKey="name"
                                        tick={{ fontSize: 11 }}
                                        stroke="#94a3b8"
                                        axisLine={false}
                                        tickLine={false}
                                        height={26}
                                        tickFormatter={(v) => (v.length > 12 ? `${v.slice(0, 12)}…` : v)}
                                    />
                                    <YAxis width={36} tick={{ fontSize: 12 }} stroke="#94a3b8" axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip
                                        contentStyle={{
                                            borderRadius: "10px",
                                            border: "1px solid #e2e8f0",
                                            fontSize: "12px",
                                        }}
                                    />
                                    <Bar dataKey="students" name="Students" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Row: Recent Admissions & Recent Communications */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                Recent Student Admissions
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                Latest students added to the institute
                            </p>
                        </div>
                        <Link
                            to="/users/students"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap shrink-0"
                        >
                            <span>View All</span>
                            <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
                        </Link>
                    </div>
                    {(data?.recentStudents || []).length === 0 ? (
                        <p className="text-xs text-slate-400 py-6 text-center mb-0">
                            No students admitted yet.
                        </p>
                    ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
                            {data.recentStudents.map((st) => {
                                const assignedLabel = [st.ClassName, st.SectionName].filter(Boolean).join(" — ");
                                return (
                                    <div key={st.ID} className="py-2.5 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <img
                                                src={st.Photo || BlankProfile}
                                                alt={st.FirstName}
                                                className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                            />
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                    {st.FirstName} {st.LastName}
                                                </div>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    {assignedLabel ? (
                                                        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                                            {assignedLabel}
                                                        </span>
                                                    ) : st.CourseSummary ? (
                                                        <span className="text-xs font-medium text-primary-600 dark:text-primary-400 truncate">
                                                            {st.CourseSummary}
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                                                            Class not assigned
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                                            GR #{st.AdmissionNumber || st.ID}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                Recent Alerts &amp; Activity
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                Messages and system updates
                            </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                                {smsStats.sent}/{smsStats.total} sent
                            </span>
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium">
                                {smsStats.failed} failed
                            </span>
                        </div>
                    </div>
                    {(data?.recentCommunications || []).length === 0 ? (
                        <p className="text-xs text-slate-400 py-6 text-center mb-0">
                            No recent communication logs.
                        </p>
                    ) : (
                        <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
                            {data.recentCommunications.map((log) => {
                                const badge = getLogBadgeStyle(log.Status);
                                return (
                                    <div
                                        key={log.ID}
                                        className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 flex items-start justify-between gap-3"
                                    >
                                        <div className="flex items-start gap-3 min-w-0">
                                            <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${badge.iconBg}`}>
                                                <Icon icon={badge.icon} className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                                    {log.Type} &bull; {log.Recipient}
                                                </div>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mb-0 mt-0.5">
                                                    {log.Subject || String(log.Message || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || "—"}
                                                </p>
                                                {formatLogTime(log.Timestamp) && (
                                                    <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                                                        {formatLogTime(log.Timestamp)}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${badge.pill}`}>
                                            {log.Status}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
