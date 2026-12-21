import React, { useEffect, useState } from "react";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import SkeletonTable from "@/components/skeleton/Table";
import moment from "moment";
import { toast } from "react-toastify";

const ENTRY_TYPE_META = {
    homework: {
        label: "Homework",
        icon: "ph:book-open-text-bold",
        badge: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-300/60 dark:border-violet-500/30",
    },
    notes: {
        label: "Class Notes",
        icon: "ph:note-pencil-bold",
        badge: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-300/60 dark:border-sky-500/30",
    },
    reminder: {
        label: "Reminder",
        icon: "ph:bell-ringing-bold",
        badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-300/60 dark:border-amber-500/30",
    },
    graded: {
        label: "Graded Update",
        icon: "ph:check-circle-bold",
        badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-500/30",
    },
};

const StudentDiary = () => {
    const [loading, setLoading] = useState(true);
    const [entries, setEntries] = useState([]);
    const [selectedDate, setSelectedDate] = useState(moment().format("YYYY-MM-DD"));
    const [typeFilter, setTypeFilter] = useState("");

    const typeOptions = [
        { value: "", label: "All Types" },
        { value: "homework", label: "Homework" },
        { value: "notes", label: "Class Notes" },
        { value: "reminder", label: "Reminder" },
        { value: "graded", label: "Graded Updates" },
    ];

    useEffect(() => {
        const fetchDiary = async () => {
            try {
                setLoading(true);
                const params = new URLSearchParams();
                if (selectedDate) params.append("date", selectedDate);
                if (typeFilter) params.append("entryType", typeFilter);
                const res = await get(`/lms/diary?${params.toString()}`);
                setEntries(Array.isArray(res?.data) ? res.data : []);
            } catch (err) {
                toast.error("Failed to load diary");
            } finally {
                setLoading(false);
            }
        };
        fetchDiary();
    }, [selectedDate, typeFilter]);

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:notebook-bold"
                title="Daily Diary"
                description="View your daily homework, class notes, reminders, and graded assignment or assessment updates."
            />

            <div className="flex flex-wrap items-center gap-3">
                <div className="w-full sm:w-[190px]">
                    <Textinput
                        type="date"
                        label="Diary Date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        icon="ph:calendar-blank-bold"
                    />
                </div>
                <div className="w-full sm:w-[200px]">
                    <Select
                        label="Entry Type"
                        options={typeOptions}
                        value={typeOptions.find((o) => o.value === typeFilter) || typeOptions[0]}
                        onChange={(opt) => setTypeFilter(opt?.value || "")}
                    />
                </div>
            </div>

            {loading ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4">
                    <SkeletonTable count={4} />
                </div>
            ) : entries.length === 0 ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-12 text-center">
                    <Icon icon="ph:notebook-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        No Diary Entries for {moment(selectedDate).format("DD MMM YYYY")}
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                        Check another date or come back later for new homework and class notes.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {entries.map((entry) => {
                        const meta = ENTRY_TYPE_META[entry.EntryType] || ENTRY_TYPE_META.notes;
                        const targetLabel =
                            entry.TargetType === "course"
                                ? `${entry.CourseTitle || "Course"}${entry.BatchName ? ` • ${entry.BatchName}` : ""}`
                                : `${entry.ClassName || "Class"}${entry.SubjectName ? ` • ${entry.SubjectName}` : ""}`;

                        return (
                            <div
                                key={entry.ID}
                                className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 space-y-2"
                            >
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badge}`}
                                    >
                                        <Icon icon={meta.icon} className="w-3.5 h-3.5" />
                                        {meta.label}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                        {targetLabel}
                                    </span>
                                </div>
                                <h5 className="text-base font-semibold text-slate-900 dark:text-white leading-snug mb-0">
                                    {entry.Title}
                                </h5>
                                <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line mb-0 leading-relaxed">
                                    {entry.Content}
                                </p>
                                <div className="flex items-center gap-2.5 pt-1 text-xs text-slate-400">
                                    <div className="h-6 w-6 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                                        {entry.AuthorPhoto ? (
                                            <img src={entry.AuthorPhoto} alt="" className="h-full w-full object-cover" />
                                        ) : (
                                            <Icon icon="ph:user-bold" className="w-3.5 h-3.5" />
                                        )}
                                    </div>
                                    <span className="font-medium text-slate-500 dark:text-slate-400">
                                        {entry.AuthorName || "Teacher"}
                                    </span>
                                    <span>•</span>
                                    <span>{moment(entry.UpdatedAt || entry.CreatedAt).format("hh:mm A")}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default StudentDiary;
