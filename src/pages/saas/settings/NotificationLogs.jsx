import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import AutoNotificationsModal from "@/components/notifications/AutoNotificationsModal";
import { get, post } from "@/lib/apiClient";

const TYPE_OPTIONS = [
    { value: "all", label: "All Channels" },
    { value: "SMS", label: "SMS Logs" },
    { value: "Email", label: "Email Logs" },
];

const STATUS_OPTIONS = [
    { value: "all", label: "All Statuses" },
    { value: "pending", label: "Pending" },
    { value: "sent", label: "Sent" },
    { value: "failed", label: "Failed" },
];

const stripHtml = (str) =>
    String(str || "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

const formatDateTime = (ts) => {
    if (!ts) return "—";
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return "—";
    const dateStr = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const timeStr = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    return `${dateStr} · ${timeStr}`;
};

const getStatusBadge = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "sent" || s === "delivered" || s === "success") {
        return {
            label: s.charAt(0).toUpperCase() + s.slice(1),
            icon: "ph:check-circle-fill",
            cls: "text-emerald-600 dark:text-emerald-400",
        };
    }
    if (s === "failed" || s === "error") {
        return {
            label: "Failed",
            icon: "ph:x-circle-fill",
            cls: "text-rose-600 dark:text-rose-400",
        };
    }
    return {
        label: "Pending",
        icon: "ph:clock-fill",
        cls: "text-amber-600 dark:text-amber-400",
    };
};

const NotificationLogs = () => {
    const [logs, setLogs] = useState([]);
    const [summary, setSummary] = useState({ total: 0, pendingSms: 0, sent: 0, failed: 0 });
    const [loading, setLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [selectedLog, setSelectedLog] = useState(null);
    const [autoModalOpen, setAutoModalOpen] = useState(false);
    const [retryingId, setRetryingId] = useState(null);

    const fetchLogs = useCallback(async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (typeFilter !== "all") params.append("type", typeFilter);
            if (statusFilter !== "all") params.append("status", statusFilter);
            const res = await get(`/activity/notification-logs?${params.toString()}`);
            setLogs(Array.isArray(res?.data?.logs) ? res.data.logs : []);
            setSummary(res?.data?.summary || { total: 0, pendingSms: 0, sent: 0, failed: 0 });
        } catch (err) {
            toast.error("Failed to load notification logs");
        } finally {
            setLoading(false);
        }
    }, [typeFilter, statusFilter]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    const handleRetry = async (logId) => {
        try {
            setRetryingId(logId);
            await post(`/activity/sms-logs/${logId}/retry`, {});
            toast.success("SMS re-queued as pending");
            fetchLogs();
        } catch (err) {
            toast.error("Failed to re-queue SMS");
        } finally {
            setRetryingId(null);
        }
    };

    const columns = useMemo(
        () => [
            {
                Header: "Channel & Recipient",
                accessor: "Recipient",
                Cell: ({ row }) => {
                    const isSms = String(row.original.Type).toLowerCase() === "sms";
                    return (
                        <div className="flex flex-col items-start gap-1">
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                {row.original.Recipient || "—"}
                            </span>
                            <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${isSms
                                    ? "bg-primary-500/10 text-primary-600 dark:text-primary-400"
                                    : "bg-sky-500/10 text-sky-600 dark:text-sky-400"
                                    }`}
                            >
                                <Icon
                                    icon={isSms ? "ph:chat-text-bold" : "ph:envelope-simple-bold"}
                                    className="w-3.5 h-3.5"
                                />
                                {row.original.Type || "SMS"}
                            </span>
                        </div>
                    );
                },
            },
            {
                Header: "Message",
                accessor: "Message",
                Cell: ({ row }) => {
                    const preview = row.original.Subject || stripHtml(row.original.Message) || "—";
                    return (
                        <div className="max-w-[340px] truncate text-xs text-slate-600 dark:text-slate-300">
                            {preview}
                        </div>
                    );
                },
            },
            {
                Header: "Status & Time",
                accessor: "Timestamp",
                Cell: ({ row }) => {
                    const badge = getStatusBadge(row.original.Status);
                    return (
                        <div className="flex flex-col items-start gap-1">
                            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${badge.cls}`}>
                                <Icon icon={badge.icon} className="w-4 h-4 shrink-0" />
                                {badge.label}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                {formatDateTime(row.original.Timestamp)}
                            </span>
                        </div>
                    );
                },
            },
            {
                Header: "Actions",
                id: "actions",
                disableSortBy: true,
                Cell: ({ row }) => {
                    const log = row.original;
                    const isFailedSms =
                        String(log.Type).toLowerCase() === "sms" &&
                        ["failed", "error"].includes(String(log.Status || "").toLowerCase());
                    return (
                        <div className="flex items-center gap-2 whitespace-nowrap">
                            <Button
                                text="View"
                                icon="ph:eye"
                                className="btn-light py-1.5 px-3 text-xs"
                                onClick={() => setSelectedLog(log)}
                            />
                            {isFailedSms && (
                                <Button
                                    text={retryingId === log.ID ? "Queuing..." : "Retry"}
                                    icon="ph:arrow-clockwise-bold"
                                    className="btn-primary py-1.5 px-3 text-xs"
                                    disabled={retryingId === log.ID}
                                    onClick={() => handleRetry(log.ID)}
                                />
                            )}
                        </div>
                    );
                },
            },
        ],
        [retryingId]
    );

    return (
        <div className="space-y-4 pb-6">
            <PageHeader
                title="Notification Logs"
                description="Track all email and SMS notifications and pending SMS queue."
                icon="ph:bell-ringing-duotone"
            />

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-primary-300/70 dark:border-primary-500/35 bg-gradient-to-br from-primary-200/80 via-primary-100/55 to-primary-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Total Logs
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {summary.total}
                        </h3>
                    </div>
                    <Icon icon="ph:bell-ringing-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Pending SMS Queue
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {summary.pendingSms}
                        </h3>
                    </div>
                    <Icon icon="ph:clock-countdown-duotone" className="w-14 h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Sent / Delivered
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {summary.sent}
                        </h3>
                    </div>
                    <Icon icon="ph:check-circle-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-rose-300/70 dark:border-rose-500/35 bg-gradient-to-br from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Failed
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {summary.failed}
                        </h3>
                    </div>
                    <Icon icon="ph:warning-circle-duotone" className="w-14 h-14 text-rose-600/80 dark:text-rose-400 shrink-0" />
                </div>
            </div>

            {/* Filters Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="w-full sm:w-52">
                    <Select
                        label="Channel"
                        icon="ph:funnel-duotone"
                        options={TYPE_OPTIONS}
                        value={TYPE_OPTIONS.find((o) => o.value === typeFilter) || TYPE_OPTIONS[0]}
                        onChange={(opt) => setTypeFilter(opt?.value || "all")}
                    />
                </div>
                <div className="w-full sm:w-52">
                    <Select
                        label="Status"
                        icon="ph:flag-duotone"
                        options={STATUS_OPTIONS}
                        value={STATUS_OPTIONS.find((o) => o.value === statusFilter) || STATUS_OPTIONS[0]}
                        onChange={(opt) => setStatusFilter(opt?.value || "all")}
                    />
                </div>
                <div className="sm:ml-auto flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full sm:w-auto">
                    <Button
                        type="button"
                        text="Auto Notifications"
                        icon="ph:bell-simple-ringing-bold"
                        className="btn-light h-[54px] px-3.5 sm:px-4 flex-1 sm:flex-none justify-center whitespace-nowrap"
                        onClick={() => setAutoModalOpen(true)}
                    />
                    <Button
                        text="Refresh"
                        icon="ph:arrow-clockwise-bold"
                        className="btn-light h-[54px] pl-4 pr-4 flex-1 sm:flex-none justify-center whitespace-nowrap"
                        onClick={fetchLogs}
                    />
                </div>
            </div>

            {/* Logs Table */}
            {loading ? (
                <div className="card p-4 border dark:border-[#2f3336] bg-white dark:bg-[#111111] rounded-2xl">
                    <SkeletonTable count={6} />
                </div>
            ) : (
                <div className="card border dark:border-[#2f3336] rounded-2xl overflow-hidden bg-white dark:bg-[#111111]">
                    <DataTable columns={columns} data={logs} pageSize={10} />
                </div>
            )}

            {/* View Message Modal */}
            <Modal
                title={selectedLog ? `${selectedLog.Type} Notification Details` : "Notification Details"}
                activeModal={Boolean(selectedLog)}
                onClose={() => setSelectedLog(null)}
                className="max-w-xl"
            >
                {selectedLog && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                                <div className="text-slate-500 dark:text-slate-400">Recipient</div>
                                <div className="font-semibold text-slate-900 dark:text-white mt-0.5 break-all">
                                    {selectedLog.Recipient}
                                </div>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                                <div className="text-slate-500 dark:text-slate-400">Status &amp; Time</div>
                                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                                    {getStatusBadge(selectedLog.Status).label} &middot; {formatDateTime(selectedLog.Timestamp)}
                                </div>
                            </div>
                        </div>

                        {selectedLog.Subject && (
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs">
                                <div className="text-slate-500 dark:text-slate-400">Subject</div>
                                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                                    {selectedLog.Subject}
                                </div>
                            </div>
                        )}

                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs">
                            <div className="text-slate-500 dark:text-slate-400 mb-2">
                                {String(selectedLog.Type).toLowerCase() === "email" && /<[a-z][\s\S]*>/i.test(selectedLog.Message || "")
                                    ? "Email Preview"
                                    : "Message"}
                            </div>
                            {String(selectedLog.Type).toLowerCase() === "email" && /<[a-z][\s\S]*>/i.test(selectedLog.Message || "") ? (
                                <iframe
                                    title="Email HTML Preview"
                                    srcDoc={selectedLog.Message}
                                    sandbox=""
                                    className="w-full h-[380px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white"
                                />
                            ) : (
                                <div className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[260px] overflow-y-auto">
                                    {stripHtml(selectedLog.Message) || "—"}
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-700">
                            <Button
                                text="Close"
                                className="btn-light"
                                onClick={() => setSelectedLog(null)}
                            />
                        </div>
                    </div>
                )}
            </Modal>

            <AutoNotificationsModal
                activeModal={autoModalOpen}
                onClose={() => setAutoModalOpen(false)}
            />
        </div>
    );
};

export default NotificationLogs;
