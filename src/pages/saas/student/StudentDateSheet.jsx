import React, { useEffect, useState } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import DateSheetPrintView from "@/components/academic/DateSheetPrintView";

const fmtTime = (t) => {
    if (!t) return "";
    const m = moment(String(t).trim(), ["HH:mm:ss", "HH:mm", "h:mm A", "hh:mm A"], true);
    return m.isValid() ? m.format("hh:mm A") : String(t);
};

const getDayBadge = (paperDate) => {
    if (!paperDate) return null;
    const diff = moment(paperDate, "YYYY-MM-DD").startOf("day").diff(moment().startOf("day"), "days");
    if (diff === 0) return { label: "Today", cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" };
    if (diff === 1) return { label: "Tomorrow", cls: "bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300" };
    if (diff > 1) return { label: `In ${diff} days`, cls: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" };
    return { label: "Done", cls: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400" };
};

const StudentDateSheet = () => {
    const [loading, setLoading] = useState(true);
    const [school, setSchool] = useState(null);
    const [student, setStudent] = useState(null);
    const [dateSheets, setDateSheets] = useState([]);
    const [printSheet, setPrintSheet] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const res = await get("/exams/datesheet/student");
                const data = res?.data || res || {};
                setSchool(data.school || null);
                setStudent(data.student || null);
                setDateSheets(Array.isArray(data.dateSheets) ? data.dateSheets : []);
            } catch {
                toast.error("Failed to load exam date sheet");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    return (
        <div className="space-y-5 animate-fade-in">
            <PageHeader
                icon="ph:calendar-dots-duotone"
                title="Exam Date Sheet"
                description={
                    student?.className
                        ? `Scheduled exam papers for ${student.className}${student.sectionName ? ` — Section ${student.sectionName}` : ""}.`
                        : "View and print your upcoming examination date sheets."
                }
            />

            {loading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-slate-400">
                    <Icon icon="ph:spinner-gap-bold" className="w-8 h-8 animate-spin text-primary-500" />
                    <span className="text-sm font-medium">Loading your date sheet...</span>
                </div>
            ) : dateSheets.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-12 text-center">
                    <Icon icon="ph:calendar-dots-duotone" className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <h4 className="text-base font-bold text-slate-800 dark:text-white mb-1">
                        No Exam Date Sheets Announced Yet
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 max-w-md mx-auto">
                        When your institute schedules an examination for your class or course batch, the full date sheet will appear here automatically.
                    </p>
                </div>
            ) : (
                <div className="space-y-5">
                    {dateSheets.map((ds) => (
                        <div
                            key={ds.key}
                            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#14161F] overflow-hidden shadow-sm"
                        >
                            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary-600 dark:text-primary-400">
                                        <span>{ds.targetLabel}</span>
                                        {ds.academicYearName && (
                                            <>
                                                <span className="text-slate-400">·</span>
                                                <span className="text-slate-500 dark:text-slate-400">
                                                    {ds.academicYearName}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                    <h4 className="text-base font-bold text-slate-900 dark:text-white mb-0 mt-1">
                                        {ds.title}
                                    </h4>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setPrintSheet(ds)}
                                    className="h-9 px-3.5 rounded-lg border border-primary-200 dark:border-primary-500/40 bg-primary-50 dark:bg-primary-500/15 hover:bg-primary-100 text-xs font-semibold text-primary-700 dark:text-primary-300 inline-flex items-center gap-1.5"
                                >
                                    <Icon icon="ph:printer-duotone" className="w-4 h-4" />
                                    <span>Print Date Sheet</span>
                                </button>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-xs">
                                    <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300">
                                        <tr>
                                            <th className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 text-center font-bold w-10">#</th>
                                            <th className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 text-left font-bold">Date</th>
                                            <th className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 text-left font-bold">Day / Time</th>
                                            <th className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 text-left font-bold">Subject / Paper</th>
                                            <th className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 text-center font-bold">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ds.papers.map((p, idx) => {
                                            const badge = getDayBadge(p.paperDate);
                                            const timeStr =
                                                p.startTime || p.endTime
                                                    ? [fmtTime(p.startTime), fmtTime(p.endTime)].filter(Boolean).join(" – ")
                                                    : "";
                                            return (
                                                <tr key={`${p.id}-${idx}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                                                    <td className="border-b border-slate-100 dark:border-slate-800/70 px-3 py-2.5 text-center text-slate-500 tabular-nums">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="border-b border-slate-100 dark:border-slate-800/70 px-3 py-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                                        {p.paperDate ? moment(p.paperDate).format("DD MMM YYYY") : "TBD"}
                                                    </td>
                                                    <td className="border-b border-slate-100 dark:border-slate-800/70 px-3 py-2.5 whitespace-nowrap">
                                                        <div className="font-medium text-slate-700 dark:text-slate-200 leading-tight">
                                                            {p.paperDate ? moment(p.paperDate).format("dddd") : "—"}
                                                        </div>
                                                        {timeStr && (
                                                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                                                                {timeStr}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="border-b border-slate-100 dark:border-slate-800/70 px-3 py-2.5 font-bold text-slate-900 dark:text-white">
                                                        {p.subjectName}
                                                    </td>
                                                    <td className="border-b border-slate-100 dark:border-slate-800/70 px-3 py-2.5 text-center whitespace-nowrap">
                                                        {badge ? (
                                                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${badge.cls}`}>
                                                                {badge.label}
                                                            </span>
                                                        ) : (
                                                            <span className="text-slate-400">—</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {ds.instructions && (
                                <div className="px-4 py-3 bg-slate-50/70 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 whitespace-pre-line">
                                    <span className="font-bold text-slate-800 dark:text-slate-100 block mb-0.5">
                                        Instructions:
                                    </span>
                                    {ds.instructions}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            <DateSheetPrintView
                isOpen={Boolean(printSheet)}
                onClose={() => setPrintSheet(null)}
                school={school}
                title={printSheet?.title || "Examination"}
                subtitle={printSheet?.targetLabel || ""}
                academicYearName={printSheet?.academicYearName || ""}
                instructions={printSheet?.instructions || ""}
                papers={printSheet?.papers || []}
                mode="list"
                showTargetColumn={false}
            />
        </div>
    );
};

export default StudentDateSheet;
