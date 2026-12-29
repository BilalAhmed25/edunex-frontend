import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import moment from "moment";

const StudentDashboard = () => {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);

    useEffect(() => {
        get("/lms/student-dashboard")
            .then((res) => setData(res.data || null))
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, []);

    const student = data?.student || {};
    const att = data?.attendance || { present: 0, absent: 0, late: 0, total: 0, rate: 0 };
    const recentDiary = data?.recentDiary || [];
    const upcomingAssignments = data?.upcomingAssignments || [];
    const recentGrades = data?.recentGrades || [];

    const pendingAssignmentsCount = upcomingAssignments.filter((a) => !a.SubmissionID).length;

    return (
        <div className="space-y-5 pb-6">
            <PageHeader
                icon="ph:student-duotone"
                title="Student Dashboard"
                description="Track your daily diary, upcoming assignments, attendance, and published results."
            />

            {/* Student Identity Banner */}
            <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-12 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                        {student.Photo ? (
                            <img src={student.Photo} alt="" className="h-full w-full object-cover" />
                        ) : (
                            <Icon icon="ph:user-bold" className="w-5 h-5" />
                        )}
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight mb-0.5 truncate">
                            {`${student.FirstName || ""} ${student.LastName || ""}`.trim() || "Welcome"}
                        </h3>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                            <span>GR #: <strong className="text-slate-700 dark:text-slate-200">{student.GRNumber || "—"}</strong></span>
                            {student.ClassName && (
                                <>
                                    <span>&bull;</span>
                                    <span>{student.ClassName}{student.SectionName ? ` — ${student.SectionName}` : ""}</span>
                                </>
                            )}
                            {Array.isArray(student.Courses) && student.Courses.length > 0 && (
                                <>
                                    <span>&bull;</span>
                                    <span>{student.Courses.map((c) => `${c.CourseTitle} (${c.BatchName})`).join(", ")}</span>
                                </>
                            )}
                        </div>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                    <Link
                        to="/student/diary"
                        className="px-3.5 py-2 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400 text-xs font-semibold hover:bg-primary-500/20 transition-colors inline-flex items-center gap-1.5"
                    >
                        <Icon icon="ph:notebook-bold" className="w-4 h-4" />
                        Daily Diary
                    </Link>
                    <Link
                        to="/student/timetable"
                        className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors inline-flex items-center gap-1.5"
                    >
                        <Icon icon="ph:calendar-bold" className="w-4 h-4" />
                        My Timetable
                    </Link>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Attendance Rate</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-1">
                            {loading ? "—" : `${att.rate}%`}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                            {att.present} present of {att.total} day(s)
                        </p>
                    </div>
                    <Icon icon="ph:calendar-check-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Pending Assignments</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-1">
                            {loading ? "—" : pendingAssignmentsCount}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                            {upcomingAssignments.length} active total
                        </p>
                    </div>
                    <Icon icon="ph:books-duotone" className="w-14 h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-violet-300/70 dark:border-primary-500/35 bg-gradient-to-br from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Published Results</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-1">
                            {loading ? "—" : recentGrades.length}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                            Recent graded items
                        </p>
                    </div>
                    <Icon icon="ph:medal-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                </div>
            </div>

            {loading ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4">
                    <SkeletonTable count={5} />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Recent Daily Diary */}
                    <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-0 flex items-center gap-2">
                                <Icon icon="ph:notebook-duotone" className="w-5 h-5 text-primary-500" />
                                Recent Daily Diary
                            </h4>
                            <Link to="/student/diary" className="text-xs font-semibold text-primary-600 hover:underline">
                                View All
                            </Link>
                        </div>
                        {recentDiary.length === 0 ? (
                            <p className="text-xs text-slate-500 py-6 text-center mb-0">No diary entries yet.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {recentDiary.map((d) => (
                                    <div key={d.ID} className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60">
                                        <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1">
                                            <span className="capitalize font-semibold text-primary-600 dark:text-primary-400">
                                                {d.EntryType} {d.SubjectName ? `• ${d.SubjectName}` : d.CourseTitle ? `• ${d.CourseTitle}` : ""}
                                            </span>
                                            <span>{moment(d.DiaryDate).format("DD MMM YYYY")}</span>
                                        </div>
                                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{d.Title}</div>
                                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 mb-0 line-clamp-2">{d.Content}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Recent Grades & Upcoming Assignments */}
                    <div className="space-y-4">
                        <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-0 flex items-center gap-2">
                                    <Icon icon="ph:medal-duotone" className="w-5 h-5 text-emerald-500" />
                                    Recent Published Grades
                                </h4>
                                <Link to="/student/results" className="text-xs font-semibold text-primary-600 hover:underline">
                                    View All
                                </Link>
                            </div>
                            {recentGrades.length === 0 ? (
                                <p className="text-xs text-slate-500 py-4 text-center mb-0">No published grades yet.</p>
                            ) : (
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {recentGrades.map((g, idx) => (
                                        <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{g.Title}</div>
                                                <div className="text-xs text-slate-400">{g.Type}{g.SubjectName ? ` • ${g.SubjectName}` : ""}</div>
                                            </div>
                                            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                                {g.Score} / {g.TotalMarks}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-0 flex items-center gap-2">
                                    <Icon icon="ph:clipboard-text-duotone" className="w-5 h-5 text-amber-500" />
                                    Active Assignments
                                </h4>
                                <Link to="/student/assignments" className="text-xs font-semibold text-primary-600 hover:underline">
                                    Open Hub
                                </Link>
                            </div>
                            {upcomingAssignments.length === 0 ? (
                                <p className="text-xs text-slate-500 py-4 text-center mb-0">No active assignments.</p>
                            ) : (
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {upcomingAssignments.map((a) => (
                                        <div key={a.ID} className="py-2.5 flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{a.Title}</div>
                                                <div className="text-xs text-slate-400">
                                                    {a.SubjectName || "General"} &bull; Due {moment(a.DueDate).format("DD MMM")}
                                                </div>
                                            </div>
                                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${a.SubmissionID ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>
                                                {a.SubmissionID ? "Submitted" : "Pending"}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentDashboard;
