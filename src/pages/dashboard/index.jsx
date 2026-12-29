import React, { useEffect, useState, useMemo } from "react";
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
import { ALL_DASHBOARD_WIDGETS, canAccessWidget } from "@/configs/dashboardWidgets";
import StudentDashboard from "@/pages/saas/student/StudentDashboard";
import ParentDashboard from "@/pages/saas/parent/ParentDashboard";

const formatCurrency = (val) =>
    Number(val || 0).toLocaleString("en-US", { maximumFractionDigits: 0 });

const formatShortDate = (d) => {
    if (!d) return "—";
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return String(d).slice(0, 10);
    return dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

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
    const { user, school } = useSelector((state) => state.auth);
    const isStudent = isStudentUser(user);
    const isParent = isParentUser(user);
    const [data, setData] = useState(null);
    const [widgetConfig, setWidgetConfig] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isStudent || isParent) {
            setLoading(false);
            return;
        }
        const load = async () => {
            try {
                setLoading(true);
                const [settingsRes, overviewRes] = await Promise.all([
                    get("/users/dashboard-settings").catch(() => ({ data: { config: null } })),
                    get("/activity/dashboard-overview").catch(() => ({ data: null })),
                ]);
                const saved = settingsRes?.data?.config;
                setWidgetConfig(saved && typeof saved === "object" ? saved : {});
                setData(overviewRes?.data || null);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [isStudent, isParent]);

    const enabledWidgets = useMemo(() => {
        return ALL_DASHBOARD_WIDGETS.filter(
            (w) => Boolean(widgetConfig[w.id]) && canAccessWidget(w, user?.Access)
        );
    }, [widgetConfig, user?.Access]);

    const enabledKpis = useMemo(
        () => enabledWidgets.filter((w) => w.kind === "kpi"),
        [enabledWidgets]
    );
    const enabledPanels = useMemo(
        () => enabledWidgets.filter((w) => w.kind === "panel"),
        [enabledWidgets]
    );

    if (isStudent) return <StudentDashboard />;
    if (isParent) return <ParentDashboard />;

    const counts = data?.counts || { students: 0, staff: 0, classes: 0, sections: 0, subjects: 0 };
    const smsStats = data?.smsStats || { total: 0, pending: 0, sent: 0, failed: 0 };
    const att = data?.attendanceToday || { present: 0, absent: 0, late: 0, totalMarked: 0, staffPresent: 0 };
    const finance = data?.finance || {
        collectedTotal: 0,
        pendingTotal: 0,
        expensesTotal: 0,
        payrollThisMonth: 0,
        payrollPaidCount: 0,
        payrollTotalCount: 0,
    };
    const courses = data?.courses || {
        totalCourses: 0,
        activeBatches: 0,
        upcomingBatches: 0,
        enrolledCount: 0,
        certificatesIssued: 0,
        recentBatches: [],
    };
    const lms = data?.lms || {
        totalAssignments: 0,
        totalAssessments: 0,
        diaryToday: 0,
        recentAssignments: [],
        recentAssessments: [],
    };
    const attendanceRate =
        att.totalMarked > 0 ? Math.round((att.present / att.totalMarked) * 100) : 0;
    const netBalance = Number(finance.collectedTotal || 0) - Number(finance.expensesTotal || 0);

    const greetingName =
        `${user?.FirstName || ""} ${user?.LastName || ""}`.trim() ||
        user?.Name ||
        "Welcome back";

    const instituteName =
        school?.Name ||
        data?.school?.Name ||
        "your campus";

    const todayLabel = new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });

    const renderKpiCard = (widget) => {
        switch (widget.id) {
            case "kpi_students":
                return (
                    <Link
                        key={widget.id}
                        to="/users/students"
                        className="rounded-2xl border border-primary-300/70 dark:border-primary-500/35 bg-gradient-to-br from-primary-200/80 via-primary-100/55 to-primary-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Total Students</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {counts.students.toLocaleString()}
                                </h3>
                            </div>
                            <Icon icon="ph:student-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            <strong className="font-semibold text-primary-700 dark:text-primary-400">{counts.classes}</strong>{" "}
                            {counts.classes === 1 ? "class" : "classes"} configured
                        </div>
                    </Link>
                );

            case "kpi_staff":
                return (
                    <Link
                        key={widget.id}
                        to="/users/staff"
                        className="rounded-2xl border border-sky-300/70 dark:border-secondary-500/35 bg-gradient-to-br from-sky-200/80 via-sky-100/55 to-sky-50/40 dark:from-secondary-500/30 dark:via-secondary-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Total Staff</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {counts.staff.toLocaleString()}
                                </h3>
                            </div>
                            <Icon icon="ph:chalkboard-teacher-duotone" className="w-14 h-14 text-secondary-600/80 dark:text-secondary-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            <strong className="font-semibold text-slate-800 dark:text-slate-200">{att.staffPresent}</strong> present today
                        </div>
                    </Link>
                );

            case "kpi_academics":
                return (
                    <Link
                        key={widget.id}
                        to="/academic/classes"
                        className="rounded-2xl border border-indigo-300/70 dark:border-indigo-500/35 bg-gradient-to-br from-indigo-200/80 via-indigo-100/55 to-indigo-50/40 dark:from-indigo-500/30 dark:via-indigo-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Academic Setup</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {counts.classes} <span className="text-sm font-semibold text-slate-500">Classes</span>
                                </h3>
                            </div>
                            <Icon icon="ph:books-duotone" className="w-14 h-14 text-indigo-600/80 dark:text-indigo-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            <strong className="font-semibold text-slate-800 dark:text-slate-200">{counts.sections}</strong> sections &bull;{" "}
                            <strong className="font-semibold text-slate-800 dark:text-slate-200">{counts.subjects}</strong> subjects
                        </div>
                    </Link>
                );

            case "kpi_courses":
                return (
                    <Link
                        key={widget.id}
                        to="/courses/manage"
                        className="rounded-2xl border border-violet-300/70 dark:border-violet-500/35 bg-gradient-to-br from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-violet-500/30 dark:via-violet-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Courses &amp; Batches</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {courses.totalCourses}
                                </h3>
                            </div>
                            <Icon icon="ph:stack-duotone" className="w-14 h-14 text-violet-600/80 dark:text-violet-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            <strong className="font-semibold text-emerald-700 dark:text-emerald-400">{courses.activeBatches}</strong> active &bull;{" "}
                            <strong className="font-semibold text-slate-800 dark:text-slate-200">{courses.upcomingBatches}</strong> upcoming &bull;{" "}
                            {courses.enrolledCount} enrolled
                        </div>
                    </Link>
                );

            case "kpi_certificates":
                return (
                    <Link
                        key={widget.id}
                        to="/courses/certificates"
                        className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Issued Certificates</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {courses.certificatesIssued}
                                </h3>
                            </div>
                            <Icon icon="ph:seal-check-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            Verified course completion records
                        </div>
                    </Link>
                );

            case "kpi_student_attendance":
                return (
                    <div
                        key={widget.id}
                        className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Today&apos;s Attendance</p>
                                {att.totalMarked === 0 ? (
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-white leading-tight mb-0">
                                        Not marked yet
                                    </h3>
                                ) : (
                                    <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                        {attendanceRate}%
                                    </h3>
                                )}
                            </div>
                            <Icon icon="ph:calendar-check-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                        </div>
                        <div>
                            {att.totalMarked === 0 ? (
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
                );

            case "kpi_staff_attendance":
                return (
                    <Link
                        key={widget.id}
                        to="/attendance/staff"
                        className="rounded-2xl border border-teal-300/70 dark:border-teal-500/35 bg-gradient-to-br from-teal-200/80 via-teal-100/55 to-teal-50/40 dark:from-teal-500/30 dark:via-teal-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Staff Attendance Today</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {att.staffPresent} / {counts.staff}
                                </h3>
                            </div>
                            <Icon icon="ph:identification-badge-duotone" className="w-14 h-14 text-teal-600/80 dark:text-teal-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            Staff marked present today
                        </div>
                    </Link>
                );

            case "kpi_collections":
                return (
                    <Link
                        key={widget.id}
                        to="/finance/collections"
                        className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Fee Collections</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    Rs. {formatCurrency(finance.collectedTotal)}
                                </h3>
                            </div>
                            <Icon icon="ph:wallet-duotone" className="w-14 h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            <strong className="font-semibold text-rose-600 dark:text-rose-400">Rs. {formatCurrency(finance.pendingTotal)}</strong> pending dues
                        </div>
                    </Link>
                );

            case "kpi_expenses":
                return (
                    <Link
                        key={widget.id}
                        to="/finance/payments"
                        className="rounded-2xl border border-rose-300/70 dark:border-rose-500/35 bg-gradient-to-br from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Total Expenses</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    Rs. {formatCurrency(finance.expensesTotal)}
                                </h3>
                            </div>
                            <Icon icon="ph:trend-down-duotone" className="w-14 h-14 text-rose-600/80 dark:text-rose-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            Cumulative recorded expenditures
                        </div>
                    </Link>
                );

            case "kpi_net_balance":
                return (
                    <Link
                        key={widget.id}
                        to="/finance/general-ledger"
                        className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Net Balance</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    Rs. {formatCurrency(netBalance)}
                                </h3>
                            </div>
                            <Icon icon="ph:scales-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            Collections minus expenses
                        </div>
                    </Link>
                );

            case "kpi_payroll":
                return (
                    <Link
                        key={widget.id}
                        to="/finance/payroll"
                        className="rounded-2xl border border-primary-300/70 dark:border-primary-500/35 bg-gradient-to-br from-primary-200/80 via-primary-100/55 to-primary-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">This Month Payroll</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    Rs. {formatCurrency(finance.payrollThisMonth)}
                                </h3>
                            </div>
                            <Icon icon="ph:credit-card-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            <strong className="font-semibold text-emerald-700 dark:text-emerald-400">{finance.payrollPaidCount}</strong> / {finance.payrollTotalCount} disbursed
                        </div>
                    </Link>
                );

            case "kpi_sms":
                return (
                    <Link
                        key={widget.id}
                        to="/notifications/logs"
                        className="rounded-2xl border border-sky-300/70 dark:border-sky-500/35 bg-gradient-to-br from-sky-200/80 via-sky-100/55 to-sky-50/40 dark:from-sky-500/30 dark:via-sky-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">SMS Delivery</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {smsStats.sent}/{smsStats.total}
                                </h3>
                            </div>
                            <Icon icon="ph:chat-circle-dots-duotone" className="w-14 h-14 text-sky-600/80 dark:text-sky-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            <strong className="font-semibold text-amber-600">{smsStats.pending}</strong> pending &bull;{" "}
                            <strong className="font-semibold text-rose-600">{smsStats.failed}</strong> failed
                        </div>
                    </Link>
                );

            case "kpi_assignments":
                return (
                    <Link
                        key={widget.id}
                        to="/teacher/assignments"
                        className="rounded-2xl border border-primary-300/70 dark:border-primary-500/35 bg-gradient-to-br from-primary-200/80 via-primary-100/55 to-primary-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">LMS Assignments</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {lms.totalAssignments}
                                </h3>
                            </div>
                            <Icon icon="ph:clipboard-text-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            Total assignments across classes &amp; courses
                        </div>
                    </Link>
                );

            case "kpi_assessments":
                return (
                    <Link
                        key={widget.id}
                        to="/teacher/assessments"
                        className="rounded-2xl border border-rose-300/70 dark:border-rose-500/35 bg-gradient-to-br from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Assessments &amp; Quizzes</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {lms.totalAssessments}
                                </h3>
                            </div>
                            <Icon icon="ph:exam-duotone" className="w-14 h-14 text-rose-600/80 dark:text-rose-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            Published quizzes and tests
                        </div>
                    </Link>
                );

            case "kpi_diary":
                return (
                    <Link
                        key={widget.id}
                        to="/teacher/diary"
                        className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition-shadow"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Today&apos;s Daily Diary</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                    {lms.diaryToday}
                                </h3>
                            </div>
                            <Icon icon="ph:notebook-duotone" className="w-14 h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            Entries logged for today
                        </div>
                    </Link>
                );

            default:
                return null;
        }
    };

    const renderPanel = (widget, colSpanClass) => {
        switch (widget.id) {
            case "attendance_trend":
                return (
                    <div key={widget.id} className={`${colSpanClass} rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4`}>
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
                                <AreaChart data={data?.attendanceTrend || []} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="attPresentGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366F1" stopOpacity={0.35} />
                                            <stop offset="95%" stopColor="#6366F1" stopOpacity={0.02} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                                    <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #E2E8F0", fontSize: "12px" }} />
                                    <Area type="monotone" dataKey="present" name="Present" stroke="#6366F1" strokeWidth={2.5} fill="url(#attPresentGrad)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                );

            case "class_distribution":
                return (
                    <div key={widget.id} className={`${colSpanClass} rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4`}>
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                    Students by Class
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                    Current enrollment distribution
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
                            <div className="h-[250px] flex flex-col items-center justify-center text-center text-xs text-slate-400">
                                <Icon icon="ph:chalkboard-duotone" className="w-10 h-10 mb-2 text-slate-300" />
                                No regular classes configured yet.
                            </div>
                        ) : (
                            <div className="h-[250px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={data.classDistribution} margin={{ top: 18, right: 10, left: -18, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                                        <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #E2E8F0", fontSize: "12px" }} />
                                        <Bar dataKey="students" name="Students" fill="#6366F1" radius={[8, 8, 0, 0]} maxBarSize={36}>
                                            <LabelList dataKey="students" position="top" style={{ fontSize: 11, fill: "#475569", fontWeight: 600 }} />
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>
                );

            case "recent_students":
                return (
                    <div key={widget.id} className={`${colSpanClass} rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4`}>
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                    Recent Admissions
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
                            <p className="text-xs text-slate-400 py-6 text-center mb-0">No students registered yet.</p>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {data.recentStudents.map((st) => {
                                    const assignedLabel = [st.ClassName, st.SectionName].filter(Boolean).join(" · ");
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
                                                            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{assignedLabel}</span>
                                                        ) : st.CourseSummary ? (
                                                            <span className="text-xs font-medium text-primary-600 dark:text-primary-400 truncate">{st.CourseSummary}</span>
                                                        ) : (
                                                            <span className="text-xs text-amber-600 dark:text-amber-400">Class not assigned</span>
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
                );

            case "recent_alerts":
                return (
                    <div key={widget.id} className={`${colSpanClass} rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4`}>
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
                            <p className="text-xs text-slate-400 py-6 text-center mb-0">No recent communication logs.</p>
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
                );

            case "active_batches":
                return (
                    <div key={widget.id} className={`${colSpanClass} rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4`}>
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                    Active &amp; Upcoming Batches
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                    Running and scheduled short-course batches
                                </p>
                            </div>
                            <Link to="/courses/manage" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap shrink-0">
                                <span>Manage</span>
                                <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
                            </Link>
                        </div>
                        {(courses.recentBatches || []).length === 0 ? (
                            <p className="text-xs text-slate-400 py-6 text-center mb-0">No active or upcoming batches.</p>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {courses.recentBatches.map((b) => (
                                    <div key={b.ID} className="py-2.5 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                {b.CourseTitle} <span className="text-xs font-medium text-slate-400">· {b.BatchName}</span>
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                {formatShortDate(b.StartDate)} &rarr; {formatShortDate(b.EndDate)} &bull; {b.EnrolledCount || 0} enrolled
                                            </div>
                                        </div>
                                        <span
                                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                                                b.Status === "Active"
                                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                                    : "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
                                            }`}
                                        >
                                            {b.Status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );

            case "recent_vouchers":
                return (
                    <div key={widget.id} className={`${colSpanClass} rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4`}>
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                    Recent Fee Vouchers
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                    Latest generated and collected vouchers
                                </p>
                            </div>
                            <Link to="/finance/collections" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap shrink-0">
                                <span>View All</span>
                                <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
                            </Link>
                        </div>
                        {(data?.recentVouchers || []).length === 0 ? (
                            <p className="text-xs text-slate-400 py-6 text-center mb-0">No vouchers generated yet.</p>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {data.recentVouchers.map((v) => (
                                    <div key={v.ID} className="py-2.5 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                {v.FirstName} {v.LastName}
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                {v.VoucherNumber} &bull; GR #{v.AdmissionNumber || "—"}
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                                                Rs. {formatCurrency(v.PayableAmount)}
                                            </div>
                                            <span
                                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                                    String(v.Status).toLowerCase() === "paid"
                                                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                                        : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                                }`}
                                            >
                                                {v.Status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );

            case "top_dues":
                return (
                    <div key={widget.id} className={`${colSpanClass} rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4`}>
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                    Top Pending Fee Dues
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                    Highest outstanding student balances
                                </p>
                            </div>
                            <Link to="/finance/dues" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap shrink-0">
                                <span>Manage Dues</span>
                                <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
                            </Link>
                        </div>
                        {(data?.topDues || []).length === 0 ? (
                            <p className="text-xs text-slate-400 py-6 text-center mb-0">No pending dues right now.</p>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {data.topDues.map((s) => (
                                    <div key={s.ID} className="py-2.5 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                {s.FirstName} {s.LastName}
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                GR #{s.AdmissionNumber || s.ID} &bull; {(s.DueMonths || []).slice(0, 2).join(", ") || "Pending"}
                                            </div>
                                        </div>
                                        <span className="text-sm font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap tabular-nums shrink-0">
                                            Rs. {formatCurrency(s.NetDues)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );

            case "upcoming_holidays":
                return (
                    <div key={widget.id} className={`${colSpanClass} rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4`}>
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                    Upcoming Declared Holidays
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                    Automatically applied to attendance &amp; payroll
                                </p>
                            </div>
                            <Link to="/notifications/announcements" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap shrink-0">
                                <span>Manage</span>
                                <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
                            </Link>
                        </div>
                        {(data?.upcomingHolidays || []).length === 0 ? (
                            <p className="text-xs text-slate-400 py-6 text-center mb-0">No upcoming holidays declared.</p>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {data.upcomingHolidays.map((h) => (
                                    <div key={h.ID} className="py-2.5 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{h.Title}</div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                {formatShortDate(h.StartDate)}
                                                {h.EndDate && h.EndDate !== h.StartDate ? ` – ${formatShortDate(h.EndDate)}` : ""}
                                            </div>
                                        </div>
                                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 shrink-0">
                                            Holiday
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );

            case "recent_lms":
                return (
                    <div key={widget.id} className={`${colSpanClass} rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4`}>
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                                    Recent Assignments &amp; Assessments
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                    Latest published coursework across the LMS
                                </p>
                            </div>
                            <Link to="/teacher/assignments" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap shrink-0">
                                <span>Open LMS</span>
                                <Icon icon="ph:arrow-right-bold" className="w-3 h-3" />
                            </Link>
                        </div>
                        {lms.recentAssignments.length === 0 && lms.recentAssessments.length === 0 ? (
                            <p className="text-xs text-slate-400 py-6 text-center mb-0">No assignments or assessments yet.</p>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {[
                                    ...lms.recentAssignments.map((a) => ({ ...a, _kind: "Assignment" })),
                                    ...lms.recentAssessments.map((a) => ({ ...a, _kind: "Assessment" })),
                                ]
                                    .slice(0, 6)
                                    .map((item) => (
                                        <div key={`${item._kind}-${item.ID}`} className="py-2.5 flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.Title}</div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    {item.ClassName || item.CourseTitle || "General"}
                                                    {item.DueDate ? ` · Due ${formatShortDate(item.DueDate)}` : ""}
                                                </div>
                                            </div>
                                            <span
                                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                                                    item._kind === "Assignment"
                                                        ? "bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
                                                        : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                                                }`}
                                            >
                                                {item._kind}
                                            </span>
                                        </div>
                                    ))}
                            </div>
                        )}
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <div className="space-y-4 pb-6">
            <PageHeader
                title="Dashboard"
                description="Overview & real-time insights"
                icon="ph:chart-pie-slice-duotone"
            />

            {/* Greeting & Live Date + Customize Shortcut Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight mb-0">
                        {greetingName}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                        Here&apos;s what&apos;s happening at {instituteName} today.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <Icon icon="ph:calendar-blank-bold" className="w-4 h-4 text-primary-500" />
                        <span>{todayLabel}</span>
                    </div>
                    <Link
                        to="/settings/dashboard"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:border-primary-300 hover:bg-primary-50/50 dark:hover:bg-primary-500/10 transition-colors"
                    >
                        <Icon icon="ph:squares-four-bold" className="w-4 h-4" />
                        <span>Customize</span>
                    </Link>
                </div>
            </div>

            {loading ? (
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-12 text-center text-sm text-slate-400">
                    Loading your dashboard...
                </div>
            ) : enabledWidgets.length === 0 ? (
                /* Empty Dashboard by Default */
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-dashed border-slate-300 dark:border-slate-700 px-6 py-16 text-center space-y-4">
                    <Icon
                        icon="ph:squares-four-duotone"
                        className="w-16 h-16 mx-auto text-primary-500/70"
                    />
                    <div className="space-y-1.5 max-w-md mx-auto">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-0">
                            Your Dashboard is Empty
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-0 leading-relaxed">
                            Choose the exact KPI cards, charts, and activity panels you want to monitor from the modules you have access to.
                        </p>
                    </div>
                    <div className="pt-1">
                        <Link
                            to="/settings/dashboard"
                            className="inline-flex items-center justify-center gap-2 h-11 pl-6 pr-6 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-sm transition-colors"
                        >
                            <Icon icon="ph:sliders-horizontal-bold" className="w-4 h-4" />
                            <span>Customize Dashboard</span>
                        </Link>
                    </div>
                </div>
            ) : (
                <>
                    {/* Dynamic KPI Cards Grid */}
                    {enabledKpis.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                            {enabledKpis.map((w) => renderKpiCard(w))}
                        </div>
                    )}

                    {/* Dynamic Charts & Activity Panels Grid */}
                    {enabledPanels.length > 0 && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
                            {enabledPanels.map((w, idx) => {
                                const isLastOdd =
                                    enabledPanels.length % 2 === 1 && idx === enabledPanels.length - 1;
                                const colSpanClass = isLastOdd ? "lg:col-span-12" : "lg:col-span-6";
                                return renderPanel(w, colSpanClass);
                            })}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default Dashboard;
