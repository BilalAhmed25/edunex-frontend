import React, { useEffect, useState } from "react";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import { useParentPortal, ChildSwitcher } from "@/context/ParentPortalContext";
import moment from "moment";

const ParentAcademics = () => {
    const { selectedChild } = useParentPortal();
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState({ assignments: [], assessments: [], activeAssignments: [] });

    useEffect(() => {
        if (!selectedChild?.ID) return;
        setLoading(true);
        get(`/parent/child/${selectedChild.ID}/academics`)
            .then((res) => setData(res.data || { assignments: [], assessments: [], activeAssignments: [] }))
            .catch(() => setData({ assignments: [], assessments: [], activeAssignments: [] }))
            .finally(() => setLoading(false));
    }, [selectedChild?.ID]);

    const allGrades = [...(data.assignments || []), ...(data.assessments || [])].sort(
        (a, b) => new Date(b.SubmittedAt || 0) - new Date(a.SubmittedAt || 0)
    );
    const totalEarned = allGrades.reduce((sum, g) => sum + Number(g.Score || 0), 0);
    const totalPossible = allGrades.reduce((sum, g) => sum + Number(g.TotalMarks || 0), 0);
    const avgPct = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:medal-bold"
                title="Academic Progress"
                description="View published assignment & assessment grades and track assignment submission status."
            />

            <ChildSwitcher />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Overall Average</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">{avgPct}%</h3>
                    </div>
                    <Icon icon="ph:chart-line-up-duotone" className="w-14 h-14 text-emerald-600/80 shrink-0" />
                </div>

                <div className="rounded-2xl border border-violet-300/70 dark:border-primary-500/35 bg-gradient-to-br from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Published Results</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">{allGrades.length}</h3>
                    </div>
                    <Icon icon="ph:medal-duotone" className="w-14 h-14 text-primary-600/80 shrink-0" />
                </div>

                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Pending Assignments</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {(data.activeAssignments || []).filter((a) => !a.SubmissionID).length}
                        </h3>
                    </div>
                    <Icon icon="ph:clipboard-text-duotone" className="w-14 h-14 text-amber-600/80 shrink-0" />
                </div>
            </div>

            {loading ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4">
                    <SkeletonTable count={6} />
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Published Grades Table */}
                    <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden">
                        <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 font-semibold text-sm text-slate-800 dark:text-slate-100">
                            Published Grades &amp; Feedback
                        </div>
                        {allGrades.length === 0 ? (
                            <div className="p-10 text-center">
                                <Icon icon="ph:medal-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                                <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">No Published Grades Yet</h4>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">Published assignment and assessment scores will appear here.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-500">
                                        <tr>
                                            <th className="p-3.5">Title</th>
                                            <th className="p-3.5">Type</th>
                                            <th className="p-3.5">Subject</th>
                                            <th className="p-3.5 text-right">Score</th>
                                            <th className="p-3.5">Feedback</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {allGrades.map((g, idx) => (
                                            <tr key={idx}>
                                                <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-100">{g.Title}</td>
                                                <td className="p-3.5 capitalize text-xs text-slate-500">{g.Type}</td>
                                                <td className="p-3.5 text-slate-600 dark:text-slate-300">{g.SubjectName || "—"}</td>
                                                <td className="p-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                                    {g.Score} / {g.TotalMarks}
                                                </td>
                                                <td className="p-3.5 text-xs text-slate-500">{g.Feedback || "—"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Active Assignments Tracker */}
                    {(data.activeAssignments || []).length > 0 && (
                        <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden">
                            <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 font-semibold text-sm text-slate-800 dark:text-slate-100">
                                Assignments Tracker
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-500">
                                        <tr>
                                            <th className="p-3.5">Assignment</th>
                                            <th className="p-3.5">Subject</th>
                                            <th className="p-3.5">Due Date</th>
                                            <th className="p-3.5 text-right">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {data.activeAssignments.map((a) => (
                                            <tr key={a.ID}>
                                                <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-100">{a.Title}</td>
                                                <td className="p-3.5 text-slate-600 dark:text-slate-300">{a.SubjectName || "—"}</td>
                                                <td className="p-3.5 text-slate-500 text-xs">{a.DueDate ? moment(a.DueDate).format("DD MMM YYYY") : "—"}</td>
                                                <td className="p-3.5 text-right">
                                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${a.SubmissionID ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>
                                                        {a.SubmissionID ? "Submitted" : "Pending"}
                                                    </span>
                                                </td>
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

export default ParentAcademics;
