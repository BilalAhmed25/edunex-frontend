import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import { useParentPortal, ChildSwitcher } from "@/context/ParentPortalContext";
import moment from "moment";

const ParentDashboard = () => {
    const { childrenList, selectedChild, setSelectedChildId, loadingChildren } = useParentPortal();
    const [loading, setLoading] = useState(false);
    const [overview, setOverview] = useState(null);

    useEffect(() => {
        if (!selectedChild?.ID) {
            setOverview(null);
            return;
        }
        let mounted = true;
        setLoading(true);
        get(`/parent/child/${selectedChild.ID}/overview`)
            .then((res) => {
                if (mounted) setOverview(res.data || null);
            })
            .catch(() => {
                if (mounted) setOverview(null);
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });
        return () => {
            mounted = false;
        };
    }, [selectedChild?.ID]);

    const att = overview?.attendance || { present: 0, absent: 0, late: 0, total: 0, rate: 0 };
    const dues = overview?.dues || { netDues: 0, unpaidMonthsCount: 0, dueMonths: [] };
    const recentDiary = overview?.recentDiary || [];
    const recentVouchers = overview?.recentVouchers || [];
    const recentGrades = overview?.recentGrades || [];

    return (
        <div className="space-y-5 pb-6">
            <PageHeader
                icon="ph:users-three-duotone"
                title="Parent Portal"
                description="Monitor your children's attendance, daily diary, academic progress, and fee status in one place."
            />

            <ChildSwitcher />

            {/* Multi-child Family Summary (when parent has 2+ children) */}
            {childrenList.length > 1 && (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 space-y-3">
                    <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-0">
                        All Linked Children ({childrenList.length})
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {childrenList.map((c) => {
                            const isActive = selectedChild && String(selectedChild.ID) === String(c.ID);
                            return (
                                <button
                                    key={c.ID}
                                    type="button"
                                    onClick={() => setSelectedChildId(c.ID)}
                                    className={`p-3.5 rounded-xl border text-left transition-all ${
                                        isActive
                                            ? "border-primary-500 bg-primary-500/5"
                                            : "border-slate-200/80 dark:border-slate-800 hover:border-primary-300"
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2 mb-2">
                                        <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                                            {c.FirstName} {c.LastName}
                                        </div>
                                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                            GR #{c.GRNumber}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                                            <div className="text-[11px] opacity-80">Attendance</div>
                                            <div className="font-bold">{c.AttendanceRate || 0}%</div>
                                        </div>
                                        <div className="p-2 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-300">
                                            <div className="text-[11px] opacity-80">Pending Dues</div>
                                            <div className="font-bold">Rs. {Number(c.PendingDues || 0).toLocaleString()}</div>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {selectedChild && (
                <>
                    {/* Active Child KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                        <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Attendance Rate</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-1">
                                    {loading ? "—" : `${att.rate}%`}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                                    {att.present}P &bull; {att.absent}A &bull; {att.late}L
                                </p>
                            </div>
                            <Icon icon="ph:calendar-check-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                        </div>

                        <div className="rounded-2xl border border-rose-300/70 dark:border-rose-500/35 bg-gradient-to-br from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Pending Fee Dues</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-1">
                                    {loading ? "—" : `Rs. ${Number(dues.netDues || 0).toLocaleString()}`}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                                    {dues.unpaidMonthsCount} unpaid month(s)
                                </p>
                            </div>
                            <Icon icon="ph:wallet-duotone" className="w-14 h-14 text-rose-600/80 dark:text-rose-400 shrink-0" />
                        </div>

                        <div className="rounded-2xl border border-violet-300/70 dark:border-primary-500/35 bg-gradient-to-br from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Recent Diary Notes</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-1">
                                    {loading ? "—" : recentDiary.length}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">Latest updates</p>
                            </div>
                            <Icon icon="ph:notebook-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                        </div>

                        <div className="rounded-2xl border border-sky-300/70 dark:border-sky-500/35 bg-gradient-to-br from-sky-200/80 via-sky-100/55 to-sky-50/40 dark:from-sky-500/30 dark:via-sky-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Published Grades</p>
                                <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-1">
                                    {loading ? "—" : recentGrades.length}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">Recent results</p>
                            </div>
                            <Icon icon="ph:medal-duotone" className="w-14 h-14 text-sky-600/80 dark:text-sky-400 shrink-0" />
                        </div>
                    </div>

                    {loading || loadingChildren ? (
                        <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4">
                            <SkeletonTable count={5} />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {/* Recent Diary */}
                            <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-0 flex items-center gap-2">
                                        <Icon icon="ph:notebook-duotone" className="w-5 h-5 text-primary-500" />
                                        Daily Diary — {selectedChild.FirstName}
                                    </h4>
                                    <Link to="/parent/diary" className="text-xs font-semibold text-primary-600 hover:underline">
                                        View All
                                    </Link>
                                </div>
                                {recentDiary.length === 0 ? (
                                    <p className="text-xs text-slate-500 py-6 text-center mb-0">No diary entries posted yet.</p>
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

                            {/* Recent Vouchers & Grades */}
                            <div className="space-y-4">
                                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-0 flex items-center gap-2">
                                            <Icon icon="ph:receipt-duotone" className="w-5 h-5 text-rose-500" />
                                            Recent Fee Vouchers
                                        </h4>
                                        <Link to="/parent/fees" className="text-xs font-semibold text-primary-600 hover:underline">
                                            View Fees &amp; Dues
                                        </Link>
                                    </div>
                                    {recentVouchers.length === 0 ? (
                                        <p className="text-xs text-slate-500 py-4 text-center mb-0">No vouchers generated yet.</p>
                                    ) : (
                                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                            {recentVouchers.map((v) => (
                                                <div key={v.ID} className="py-2.5 flex items-center justify-between gap-3">
                                                    <div>
                                                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{v.VoucherNumber}</div>
                                                        <div className="text-xs text-slate-400">{moment(v.CreatedAt).format("DD MMM YYYY")}</div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                                                            Rs. {Number(v.PayableAmount || 0).toLocaleString()}
                                                        </div>
                                                        <span className={`text-xs font-semibold ${v.Status === "Paid" ? "text-emerald-600" : v.Status === "Cancelled" ? "text-rose-600" : "text-amber-600"}`}>
                                                            {v.Status}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-0 flex items-center gap-2">
                                            <Icon icon="ph:medal-duotone" className="w-5 h-5 text-emerald-500" />
                                            Recent Results
                                        </h4>
                                        <Link to="/parent/results" className="text-xs font-semibold text-primary-600 hover:underline">
                                            View Progress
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
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default ParentDashboard;
