import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { get, post } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Checkbox from "@/components/ui/Checkbox";
import Modal from "@/components/ui/Modal";
import Tooltip from "@/components/ui/Tooltip";
import SkeletonTable from "@/components/skeleton/Table";
import ReportHeader from "@/components/ui/ReportHeader";
import ReportViewer from "@/components/ui/ReportViewer";
import moment from "moment";
import { toast } from "react-toastify";

const FeeDues = () => {
    const [loading, setLoading] = useState(true);
    const [duesList, setDuesList] = useState([]);
    const [enrollmentFilter, setEnrollmentFilter] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedIds, setSelectedIds] = useState(new Set());

    // Reminder modal state
    const [reminderModalOpen, setReminderModalOpen] = useState(false);
    const [targetStudents, setTargetStudents] = useState([]);
    const [channels, setChannels] = useState({ email: true, sms: true });
    const [customMessage, setCustomMessage] = useState("");
    const [sending, setSending] = useState(false);

    // Breakdown modal state
    const [breakdownTarget, setBreakdownTarget] = useState(null);

    // Printable report state
    const [isReportOpen, setIsReportOpen] = useState(false);

    const enrollmentOptions = [
        { value: "", label: "All Students" },
        { value: "regular", label: "Regular Class" },
        { value: "course_only", label: "Course Only" },
        { value: "both", label: "Regular + Course" },
    ];

    const fetchDues = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (enrollmentFilter) params.append("enrollmentType", enrollmentFilter);
            const res = await get(`/finance/dues?${params.toString()}`);
            setDuesList(Array.isArray(res?.data) ? res.data : []);
            setSelectedIds(new Set());
        } catch (err) {
            toast.error("Failed to load fee dues");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDues();
    }, [enrollmentFilter]);

    const filteredDues = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return duesList;
        return duesList.filter((s) => {
            const fullName = `${s.FirstName || ""} ${s.LastName || ""}`.toLowerCase();
            return (
                fullName.includes(q) ||
                String(s.AdmissionNumber || "").toLowerCase().includes(q) ||
                String(s.FatherName || "").toLowerCase().includes(q) ||
                String(s.ClassName || "").toLowerCase().includes(q) ||
                String(s.CourseSummary || "").toLowerCase().includes(q) ||
                String(s.Phone || "").toLowerCase().includes(q)
            );
        });
    }, [duesList, searchQuery]);

    const totals = useMemo(() => {
        const totalDuesAmount = filteredDues.reduce((sum, s) => sum + Number(s.NetDues || 0), 0);
        const totalMonths = filteredDues.reduce((sum, s) => sum + Number(s.UnpaidMonthsCount || 0), 0);
        return {
            studentsCount: filteredDues.length,
            totalMonths,
            totalDuesAmount,
            selectedCount: selectedIds.size,
        };
    }, [filteredDues, selectedIds]);

    const allSelected =
        filteredDues.length > 0 && filteredDues.every((s) => selectedIds.has(s.ID));

    const toggleSelectAll = () => {
        if (allSelected) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredDues.map((s) => s.ID)));
        }
    };

    const toggleSelectOne = (id) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const openReminderModal = (studentsArray) => {
        if (!studentsArray || studentsArray.length === 0) {
            return toast.warning("Select at least one student first");
        }
        setTargetStudents(studentsArray);
        setCustomMessage("");
        setChannels({ email: true, sms: true });
        setReminderModalOpen(true);
    };

    const handleSendReminders = async (e) => {
        e.preventDefault();
        if (!channels.email && !channels.sms) {
            return toast.error("Select at least one delivery channel");
        }
        try {
            setSending(true);
            const res = await post("/finance/dues/send-reminder", {
                studentIDs: targetStudents.map((s) => s.ID),
                channels,
                customMessage,
            });
            const data = res?.data || {};
            toast.success(
                `Done — ${data.sentEmails || 0} email(s) sent, ${data.queuedSms || 0} SMS queued` +
                    (data.skipped ? ` (${data.skipped} skipped — no contact)` : "")
            );
            setReminderModalOpen(false);
            setTargetStudents([]);
            setSelectedIds(new Set());
        } catch (err) {
            toast.error(err.response?.data || "Failed to send reminders");
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:bell-ringing-bold"
                title="Fee Reminders & Dues"
                description="Auto-calculated unpaid monthly dues from each student's admission date with instant Email & queued SMS reminders."
            />

            {/* Stats Cards (Matches Dashboard / Extra Courses / Attendance style) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-rose-300/70 dark:border-rose-500/35 bg-gradient-to-br from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Students with Dues
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : totals.studentsCount}
                        </h3>
                    </div>
                    <Icon icon="ph:users-three-duotone" className="w-14 h-14 text-rose-600/80 dark:text-rose-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Unpaid Months
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : totals.totalMonths}
                        </h3>
                    </div>
                    <Icon icon="ph:calendar-x-duotone" className="w-14 h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-violet-300/70 dark:border-primary-500/35 bg-gradient-to-br from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Total Net Dues
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : `Rs. ${totals.totalDuesAmount.toLocaleString()}`}
                        </h3>
                    </div>
                    <Icon icon="ph:wallet-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-sky-300/70 dark:border-secondary-500/35 bg-gradient-to-br from-sky-200/80 via-sky-100/55 to-sky-50/40 dark:from-secondary-500/30 dark:via-secondary-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Selected
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {totals.selectedCount}
                        </h3>
                    </div>
                    <Icon icon="ph:paper-plane-tilt-duotone" className="w-14 h-14 text-secondary-600/80 dark:text-secondary-400 shrink-0" />
                </div>
            </div>

            {/* Filters & Bulk Action Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="w-full lg:w-[220px] shrink-0">
                    <Select
                        label="Enrollment Type"
                        options={enrollmentOptions}
                        value={enrollmentOptions.find((o) => o.value === enrollmentFilter) || enrollmentOptions[0]}
                        onChange={(opt) => setEnrollmentFilter(opt?.value || "")}
                        icon="ph:student-bold"
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <Textinput
                        label="Search by name, GR #, class, course, or phone"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        icon="ph:magnifying-glass-bold"
                    />
                </div>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full lg:w-auto lg:shrink-0">
                    <Button
                        text="Refresh"
                        icon="ph:arrows-clockwise-bold"
                        className="btn-light h-[48px] px-4 flex-1 sm:flex-none justify-center whitespace-nowrap"
                        onClick={fetchDues}
                        disabled={loading}
                    />
                    <Button
                        text="Print"
                        icon="ph:printer-bold"
                        className="btn-light h-[48px] px-4 flex-1 sm:flex-none justify-center whitespace-nowrap"
                        onClick={() => setIsReportOpen(true)}
                        disabled={loading || filteredDues.length === 0}
                    />
                    <Button
                        text={selectedIds.size > 0 ? `Send Reminders (${selectedIds.size})` : "Send Reminders"}
                        icon="ph:paper-plane-tilt-bold"
                        className="btn-primary h-[48px] pl-5 pr-5 w-full sm:w-auto justify-center whitespace-nowrap"
                        disabled={selectedIds.size === 0}
                        onClick={() =>
                            openReminderModal(filteredDues.filter((s) => selectedIds.has(s.ID)))
                        }
                    />
                </div>
            </div>

            {/* Dues Table */}
            <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden">
                {loading ? (
                    <div className="p-4">
                        <SkeletonTable count={8} />
                    </div>
                ) : filteredDues.length === 0 ? (
                    <div className="p-12 text-center">
                        <Icon icon="ph:check-circle-duotone" className="w-14 h-14 mx-auto mb-3 text-emerald-500 opacity-75" />
                        <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                            All Caught Up — No Pending Dues
                        </h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                            No students match the current filter with unpaid monthly dues.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[920px]">
                            <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800">
                                <tr>
                                    <th className="p-4 w-12">
                                        <Checkbox
                                            id="dues-select-all"
                                            value={allSelected}
                                            onChange={toggleSelectAll}
                                        />
                                    </th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Student</th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Enrollment</th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 min-w-[220px] whitespace-nowrap">Due Month(s)</th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Contact</th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">Net Dues</th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {filteredDues.map((st) => {
                                    const fullName = `${st.FirstName || ""} ${st.LastName || ""}`.trim();
                                    return (
                                        <tr
                                            key={st.ID}
                                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                                        >
                                            <td className="p-4">
                                                <Checkbox
                                                    id={`due-${st.ID}`}
                                                    value={selectedIds.has(st.ID)}
                                                    onChange={() => toggleSelectOne(st.ID)}
                                                />
                                            </td>
                                            <td className="p-4">
                                                <div className="flex items-center gap-3 min-w-[200px]">
                                                    <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center text-slate-500 shrink-0">
                                                        {st.Photo ? (
                                                            <img src={st.Photo} alt={fullName} className="h-full w-full object-cover" />
                                                        ) : (
                                                            <Icon icon="ph:user-bold" className="w-4 h-4" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                                                                {fullName}
                                                            </span>
                                                            {String(st.EnrollmentStatus || "Active").toLowerCase() === "cancelled" && (
                                                                <Tooltip
                                                                    content={`Enrollment cancelled${st.CancelledAt ? ` on ${moment(st.CancelledAt).format("DD MMM YYYY")}` : ""}${st.CancellationReason ? ` — ${st.CancellationReason}` : ""}`}
                                                                    placement="top"
                                                                    theme="dark"
                                                                >
                                                                    <span
                                                                        tabIndex={0}
                                                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 cursor-help whitespace-nowrap"
                                                                    >
                                                                        <Icon icon="ph:prohibit-bold" className="w-3 h-3" />
                                                                        Enrollment Cancelled
                                                                    </span>
                                                                </Tooltip>
                                                            )}
                                                        </div>
                                                        {st.FatherName && (
                                                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                                                {st.FatherName}
                                                            </div>
                                                        )}
                                                        <div className="text-xs text-slate-400 whitespace-nowrap">
                                                            GR #: {st.AdmissionNumber}
                                                            {String(st.EnrollmentStatus || "Active").toLowerCase() === "cancelled" && st.CancelledAt && (
                                                                <span className="text-rose-500 dark:text-rose-400 ml-1.5">
                                                                    &bull; Cancelled {moment(st.CancelledAt).format("DD MMM YYYY")}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-4 max-w-[240px]">
                                                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-0.5">
                                                    {st.EnrollmentType === "both"
                                                        ? "Regular + Course"
                                                        : st.EnrollmentType === "course_only"
                                                            ? "Course Only"
                                                            : "Regular Class"}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate" title={st.CourseSummary || st.ClassName}>
                                                    {st.EnrollmentType === "course_only"
                                                        ? st.CourseSummary
                                                        : st.EnrollmentType === "both"
                                                            ? `${st.ClassName}${st.CourseSummary ? ` • ${st.CourseSummary}` : ""}`
                                                            : `${st.ClassName}${st.SectionName ? ` — ${st.SectionName}` : ""}`}
                                                </div>
                                            </td>
                                            <td className="p-4 min-w-[220px]">
                                                <div className="flex flex-wrap gap-1 max-w-[280px]">
                                                    {st.DueMonths.slice(0, 3).map((m) => (
                                                        <span
                                                            key={m}
                                                            className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-medium whitespace-nowrap"
                                                        >
                                                            {m}
                                                        </span>
                                                    ))}
                                                    {st.DueMonths.length > 3 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setBreakdownTarget(st)}
                                                            className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium hover:text-primary-600 whitespace-nowrap"
                                                        >
                                                            +{st.DueMonths.length - 3} more
                                                        </button>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setBreakdownTarget(st)}
                                                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline mt-1 whitespace-nowrap"
                                                >
                                                    View breakdown
                                                </button>
                                            </td>
                                            <td className="p-4">
                                                <div className="space-y-1 text-xs">
                                                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                                                        <Icon icon="ph:phone-bold" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                        <span>{st.Phone || "—"}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 max-w-[180px]">
                                                        <Icon icon="ph:envelope-simple-bold" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                        <span className="truncate">{st.Email || "—"}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-4 text-right whitespace-nowrap">
                                                <div className="text-sm font-bold text-rose-600 dark:text-rose-400">
                                                    Rs. {Number(st.NetDues || 0).toLocaleString()}
                                                </div>
                                                {st.ConcessionValue > 0 && (
                                                    <div className="text-[11px] text-slate-400">
                                                        after Rs. {Number(st.ConcessionValue).toLocaleString()} off
                                                    </div>
                                                )}
                                            </td>
                                            <td className="p-4 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openReminderModal([st])}
                                                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500/20 transition-colors"
                                                        title="Send Reminder"
                                                    >
                                                        <Icon icon="ph:paper-plane-tilt-bold" className="w-5 h-5" />
                                                    </button>
                                                    <Link
                                                        to="/finance/invoices"
                                                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-primary-600 transition-colors"
                                                        title="Go to Invoices"
                                                    >
                                                        <Icon icon="ph:receipt-bold" className="w-5 h-5" />
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Dues Breakdown Modal */}
            <Modal
                title={breakdownTarget ? `Dues Breakdown — ${breakdownTarget.FirstName} ${breakdownTarget.LastName}` : "Breakdown"}
                activeModal={Boolean(breakdownTarget)}
                onClose={() => setBreakdownTarget(null)}
                className="max-w-lg"
            >
                {breakdownTarget && (
                    <div className="space-y-4">
                        <div className="space-y-2.5">
                            {breakdownTarget.Breakdown.map((item, idx) => (
                                <div
                                    key={idx}
                                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {item.source === "course" ? item.courseTitle : item.feeType}
                                            </div>
                                            {item.batchName && (
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    {item.batchName}
                                                </div>
                                            )}
                                        </div>
                                        <div className="text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                            Rs. {Number(item.subtotal || 0).toLocaleString()}
                                        </div>
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                                        {item.isOneTime ? (
                                            <>
                                                One-Time Fee •{" "}
                                                <strong className="text-slate-700 dark:text-slate-200">
                                                    {item.dueMonths.join(", ")}
                                                </strong>
                                            </>
                                        ) : (
                                            <>
                                                Rs. {Number(item.monthlyAmount || 0).toLocaleString()} × {item.dueMonths.length} month(s):{" "}
                                                <strong className="text-slate-700 dark:text-slate-200">
                                                    {item.dueMonths.join(", ")}
                                                </strong>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-1 text-sm">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Gross Dues</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-100">
                                    Rs. {Number(breakdownTarget.GrossDues || 0).toLocaleString()}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Concession</span>
                                <span className="font-semibold text-emerald-600">
                                    - Rs. {Number(breakdownTarget.ConcessionValue || 0).toLocaleString()}
                                </span>
                            </div>
                            <div className="flex justify-between pt-2 border-t border-dashed border-slate-300 dark:border-slate-700">
                                <span className="font-bold text-slate-900 dark:text-white">Net Dues</span>
                                <span className="font-bold text-rose-600 dark:text-rose-400">
                                    Rs. {Number(breakdownTarget.NetDues || 0).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Send Reminder Modal */}
            <Modal
                title={`Send Fee Reminder (${targetStudents.length} ${targetStudents.length === 1 ? "Student" : "Students"})`}
                activeModal={reminderModalOpen}
                onClose={() => !sending && setReminderModalOpen(false)}
                className="max-w-lg"
            >
                <form onSubmit={handleSendReminders} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2.5">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Delivery Channels *
                        </div>
                        <div className="flex flex-wrap items-center gap-6">
                            <Checkbox
                                id="rem-ch-email"
                                label="Email (sends immediately)"
                                value={channels.email}
                                onChange={() => setChannels((p) => ({ ...p, email: !p.email }))}
                            />
                            <Checkbox
                                id="rem-ch-sms"
                                label="SMS (queued for gateway app)"
                                value={channels.sms}
                                onChange={() => setChannels((p) => ({ ...p, sms: !p.sms }))}
                            />
                        </div>
                    </div>

                    <Textarea
                        label="Optional Note"
                        placeholder="e.g. Please clear pending fees before Friday to avoid late charges."
                        value={customMessage}
                        onChange={(e) => setCustomMessage(e.target.value)}
                        row={3}
                    />

                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            type="button"
                            text="Cancel"
                            className="btn-light px-6 text-xs"
                            onClick={() => setReminderModalOpen(false)}
                            disabled={sending}
                        />
                        <Button
                            type="submit"
                            text={sending ? "Sending..." : "Send Reminder(s)"}
                            icon="ph:paper-plane-tilt-bold"
                            className="btn-primary px-6 text-xs"
                            disabled={sending}
                        />
                    </div>
                </form>
            </Modal>

            {/* PRINTABLE FEE DUES REPORT VIEWER */}
            {isReportOpen && (
                <ReportViewer
                    title="Fee Dues Report"
                    onClose={() => setIsReportOpen(false)}
                >
                    <div className="bg-white border px-6 pt-0 pb-6 w-[210mm] min-h-[297mm] text-slate-900 shadow-sm print:shadow-none">
                        <ReportHeader className="mb-4" />

                        <div className="flex justify-between items-end pb-2 mb-2">
                            <div>
                                <h4 className="text-xl font-semibold text-slate-900 leading-none mb-1.5">
                                    Pending Fee Dues Report
                                </h4>
                                <p className="text-xs text-slate-500 font-semibold">
                                    Filter:{" "}
                                    {enrollmentOptions.find((o) => o.value === enrollmentFilter)?.label || "All Students"}
                                    {searchQuery.trim() ? ` • Search: "${searchQuery.trim()}"` : ""}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-slate-400 font-semibold leading-none mb-0.5">
                                    Generated On
                                </p>
                                <p className="text-xs font-semibold text-slate-700">
                                    {moment().format("DD MMM YYYY - hh:mm A")}
                                </p>
                            </div>
                        </div>

                        {/* Summary Strip */}
                        <div className="grid grid-cols-3 border-y border-slate-200 py-2.5 mb-4 text-slate-800">
                            <div className="text-center border-r border-slate-200">
                                <p className="text-xs font-semibold text-slate-400">Students with Dues</p>
                                <p className="text-lg font-semibold text-slate-900">{totals.studentsCount}</p>
                            </div>
                            <div className="text-center border-r border-slate-200">
                                <p className="text-xs font-semibold text-slate-400">Total Unpaid Months</p>
                                <p className="text-lg font-semibold text-amber-600">{totals.totalMonths}</p>
                            </div>
                            <div className="text-center">
                                <p className="text-xs font-semibold text-slate-400">Total Net Dues</p>
                                <p className="text-lg font-semibold text-rose-600">
                                    Rs. {totals.totalDuesAmount.toLocaleString()}
                                </p>
                            </div>
                        </div>

                        <div className="overflow-visible">
                            <table className="w-full text-left text-xs border-collapse border border-slate-300 text-slate-800">
                                <thead className="bg-slate-50 border-b border-slate-300">
                                    <tr className="text-slate-700 font-semibold text-xs">
                                        <th className="px-2.5 py-1.5 border border-slate-300 w-8 text-center">#</th>
                                        <th className="px-2.5 py-1.5 border border-slate-300">Student</th>
                                        <th className="px-2.5 py-1.5 border border-slate-300">Class / Course</th>
                                        <th className="px-2.5 py-1.5 border border-slate-300">Due Month(s)</th>
                                        <th className="px-2.5 py-1.5 border border-slate-300">Phone</th>
                                        <th className="px-2.5 py-1.5 border border-slate-300 text-right">Net Dues</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredDues.map((st, idx) => {
                                        const fullName = `${st.FirstName || ""} ${st.LastName || ""}`.trim();
                                        const enrollmentDetail =
                                            st.EnrollmentType === "course_only"
                                                ? st.CourseSummary
                                                : st.EnrollmentType === "both"
                                                    ? `${st.ClassName}${st.CourseSummary ? ` • ${st.CourseSummary}` : ""}`
                                                    : `${st.ClassName}${st.SectionName ? ` — ${st.SectionName}` : ""}`;
                                        return (
                                            <tr key={st.ID} className="border-b border-slate-200">
                                                <td className="px-2.5 py-1.5 border border-slate-300 text-center align-top">
                                                    {idx + 1}
                                                </td>
                                                <td className="px-2.5 py-1.5 border border-slate-300 align-top">
                                                    <div className="font-semibold text-slate-900 leading-tight">{fullName}</div>
                                                    {st.FatherName && (
                                                        <div className="text-[11px] text-slate-500 leading-tight">{st.FatherName}</div>
                                                    )}
                                                    <div className="text-[11px] text-slate-500 leading-tight">
                                                        GR #: {st.AdmissionNumber || st.ID}
                                                    </div>
                                                    {String(st.EnrollmentStatus || "Active").toLowerCase() === "cancelled" && (
                                                        <div className="text-[10px] font-semibold text-rose-600 leading-tight mt-0.5">
                                                            Enrollment Cancelled{st.CancelledAt ? ` (${moment(st.CancelledAt).format("DD MMM YYYY")})` : ""}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-2.5 py-1.5 border border-slate-300 align-top text-slate-700">
                                                    {enrollmentDetail || "—"}
                                                </td>
                                                <td className="px-2.5 py-1.5 border border-slate-300 align-top text-slate-700">
                                                    {(st.DueMonths || []).join(", ") || "—"}
                                                </td>
                                                <td className="px-2.5 py-1.5 border border-slate-300 align-top whitespace-nowrap">
                                                    {st.Phone || "—"}
                                                </td>
                                                <td className="px-2.5 py-1.5 border border-slate-300 align-top text-right font-semibold text-rose-600 whitespace-nowrap">
                                                    Rs. {Number(st.NetDues || 0).toLocaleString()}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-slate-100 font-semibold">
                                        <td colSpan={5} className="px-2.5 py-1.5 border border-slate-300 text-right text-xs">
                                            Total Pending Dues
                                        </td>
                                        <td className="px-2.5 py-1.5 border border-slate-300 text-right text-sm text-rose-700 whitespace-nowrap">
                                            Rs. {totals.totalDuesAmount.toLocaleString()}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>
                </ReportViewer>
            )}
        </div>
    );
};

export default FeeDues;
