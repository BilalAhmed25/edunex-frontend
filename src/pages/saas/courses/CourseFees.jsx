import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import { get, post, put, del } from "@/lib/apiClient";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const formatRs = (amount) => {
    const n = Number(amount || 0);
    return n > 0 ? `Rs. ${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}` : "Free";
};

const ordinalSuffix = (n) => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

const formatShortDate = (dateStr) => {
    if (!dateStr) return "";
    const parts = String(dateStr).slice(0, 10).split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return String(dateStr).slice(0, 10);
    const [y, m, d] = parts;
    if (m < 1 || m > 12) return String(dateStr).slice(0, 10);
    return `${String(d).padStart(2, "0")} ${MONTHS_SHORT[m - 1]} ${y}`;
};

const formatDateTime = (ts) => {
    if (!ts) return "—";
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return "—";
    const datePart = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const timePart = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    return `${datePart} · ${timePart}`;
};

const formatTime12 = (t) => {
    if (!t) return "";
    const parts = String(t).slice(0, 5).split(":").map(Number);
    if (parts.length < 2 || Number.isNaN(parts[0])) return "";
    const ampm = parts[0] >= 12 ? "PM" : "AM";
    const h = parts[0] % 12 || 12;
    return `${h}:${String(parts[1]).padStart(2, "0")} ${ampm}`;
};

const STATUS_STYLES = {
    Active: "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    Upcoming: "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
    Completed: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

const EMPTY_EXTRA_FORM = {
    feeType: "",
    amount: "",
    isOneTime: "",
    dueDayOfMonth: "",
    submissionFrom: "",
    submissionTill: "",
    notes: "",
};

const CourseFees = () => {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [courseFilter, setCourseFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    const formatDueDayLabel = (day) => {
        const n = Number(day);
        if (!n) return "";
        return n === 31 ? "last day" : ordinalSuffix(n);
    };

    // Edit Primary Batch Fee Modal
    const [editingBatch, setEditingBatch] = useState(null);
    const [feeForm, setFeeForm] = useState({
        fee: "",
        isOneTime: "",
        dueDayOfMonth: "",
        submissionFrom: "",
        submissionTill: "",
        notes: "",
    });
    const [saving, setSaving] = useState(false);

    // Add / Edit Additional Fee Modal
    const [extraModalBatch, setExtraModalBatch] = useState(null);
    const [editingExtraId, setEditingExtraId] = useState(null);
    const [extraForm, setExtraForm] = useState(EMPTY_EXTRA_FORM);
    const [savingExtra, setSavingExtra] = useState(false);
    const [deletingFeeId, setDeletingFeeId] = useState(null);

    // Fee Revision History Modal
    const [historyBatch, setHistoryBatch] = useState(null);
    const [historyRows, setHistoryRows] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    const fetchCourses = async () => {
        try {
            setLoading(true);
            const res = await get("/courses");
            setCourses(Array.isArray(res?.data) ? res.data : []);
        } catch {
            toast.error("Failed to load course batches");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCourses();
    }, []);

    const normalizedCourses = useMemo(() => {
        return courses.map((c) => {
            const rawBatches = Array.isArray(c.Batches) ? c.Batches : [];
            const batches = rawBatches.map((b) => ({
                ID: b.ID,
                CourseID: c.ID,
                CourseTitle: c.Title,
                CourseCode: c.Code || "",
                Category: c.Category || "Extra-Curricular",
                Duration: c.Duration || "",
                BatchName: b.BatchName,
                BatchStatus: b.Status || "Active",
                StartDate: b.StartDate ? String(b.StartDate).slice(0, 10) : "",
                EndDate: b.EndDate ? String(b.EndDate).slice(0, 10) : "",
                StartTime: b.StartTime || null,
                EndTime: b.EndTime || null,
                Schedule: b.Schedule || "",
                EnrolledCount: Number(b.EnrolledCount || 0),
                Fee: Number(b.Fee ?? 0),
                FeeIsOneTime: Boolean(b.FeeIsOneTime),
                DueDayOfMonth: b.DueDayOfMonth ? Number(b.DueDayOfMonth) : null,
                SubmissionFrom: b.SubmissionFrom ? String(b.SubmissionFrom).slice(0, 10) : "",
                SubmissionTill: b.SubmissionTill ? String(b.SubmissionTill).slice(0, 10) : "",
                AdditionalFees: Array.isArray(b.AdditionalFees)
                    ? b.AdditionalFees.map((f) => ({
                          ...f,
                          Amount: Number(f.Amount ?? 0),
                          IsOneTime: Boolean(f.IsOneTime),
                          DueDayOfMonth: f.DueDayOfMonth ? Number(f.DueDayOfMonth) : null,
                          SubmissionFrom: f.SubmissionFrom ? String(f.SubmissionFrom).slice(0, 10) : "",
                          SubmissionTill: f.SubmissionTill ? String(f.SubmissionTill).slice(0, 10) : "",
                      }))
                    : [],
            }));
            return {
                ID: c.ID,
                Title: c.Title,
                Code: c.Code || "",
                Category: c.Category || "Extra-Curricular",
                Batches: batches,
            };
        });
    }, [courses]);

    const filteredGroups = useMemo(() => {
        return normalizedCourses
            .filter((c) => !courseFilter || String(c.ID) === String(courseFilter))
            .map((c) => {
                const matchingBatches = c.Batches.filter((b) => {
                    if (statusFilter !== "All" && b.BatchStatus !== statusFilter) return false;
                    return true;
                });
                return { ...c, Batches: matchingBatches };
            })
            .filter((c) => c.Batches.length > 0);
    }, [normalizedCourses, courseFilter, statusFilter]);

    const courseFilterOptions = useMemo(
        () => [
            { value: "", label: "All Courses" },
            ...courses.map((c) => ({ value: String(c.ID), label: c.Title })),
        ],
        [courses]
    );

    const kpis = useMemo(() => {
        const allBatches = filteredGroups.flatMap((g) => g.Batches);
        let totalFees = 0;
        let recurringCount = 0;
        let oneTimeCount = 0;

        for (const b of allBatches) {
            if (b.Fee > 0) {
                totalFees += 1;
                if (b.FeeIsOneTime) oneTimeCount += 1;
                else recurringCount += 1;
            }
            for (const f of b.AdditionalFees) {
                totalFees += 1;
                if (f.IsOneTime) oneTimeCount += 1;
                else recurringCount += 1;
            }
        }

        return {
            batches: allBatches.length,
            totalFees,
            recurringCount,
            oneTimeCount,
        };
    }, [filteredGroups]);

    // Primary Fee Handlers
    const openEditPrimaryFee = (batch) => {
        setEditingBatch(batch);
        const hasExistingRule =
            Boolean(batch.FeeIsOneTime) ||
            Boolean(batch.DueDayOfMonth) ||
            Boolean(batch.SubmissionTill);
        setFeeForm({
            fee: batch.Fee !== null && batch.Fee !== undefined ? String(batch.Fee) : "",
            isOneTime: hasExistingRule ? Boolean(batch.FeeIsOneTime) : "",
            dueDayOfMonth: batch.DueDayOfMonth ? String(batch.DueDayOfMonth) : "",
            submissionFrom: batch.SubmissionFrom || "",
            submissionTill: batch.SubmissionTill || "",
            notes: "",
        });
    };

    const handleSavePrimaryFee = async (e) => {
        e.preventDefault();
        if (!editingBatch) return;
        const numericFee = Number(feeForm.fee);
        if (feeForm.fee === "" || Number.isNaN(numericFee) || numericFee < 0) {
            return toast.warning("Please enter a valid non-negative fee amount");
        }
        if (numericFee > 0 && feeForm.isOneTime === "") {
            return toast.warning("Please select Fee Type (Recurring or One-Time)");
        }
        if (numericFee > 0 && feeForm.isOneTime === true && (!feeForm.submissionFrom || !feeForm.submissionTill)) {
            return toast.warning("Please select Submission From and Submission Till dates");
        }
        if (numericFee > 0 && feeForm.isOneTime === false) {
            const d = Number(feeForm.dueDayOfMonth);
            if (!feeForm.dueDayOfMonth || !Number.isInteger(d) || d < 1 || d > 31) {
                return toast.warning("Please enter a valid due day between 1 and 31 (31 = last day of every month)");
            }
        }
        try {
            setSaving(true);
            const isOneTime = numericFee > 0 ? Boolean(feeForm.isOneTime) : false;
            await put(`/courses/batches/${editingBatch.ID}/fee`, {
                fee: numericFee,
                isOneTime,
                dueDayOfMonth: numericFee > 0 && !isOneTime ? Number(feeForm.dueDayOfMonth) : null,
                submissionFrom: numericFee > 0 && isOneTime ? feeForm.submissionFrom : null,
                submissionTill: numericFee > 0 && isOneTime ? feeForm.submissionTill : null,
                notes: feeForm.notes.trim(),
            });
            toast.success(`Course fee updated for ${editingBatch.BatchName}`);
            setEditingBatch(null);
            fetchCourses();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to update batch fee");
        } finally {
            setSaving(false);
        }
    };

    // Additional Fee Handlers
    const openAddExtraFee = (batch) => {
        setExtraModalBatch(batch);
        setEditingExtraId(null);
        setExtraForm(EMPTY_EXTRA_FORM);
    };

    const openEditExtraFee = (batch, feeRow) => {
        setExtraModalBatch(batch);
        setEditingExtraId(feeRow.ID);
        setExtraForm({
            feeType: feeRow.FeeType || "",
            amount: String(feeRow.Amount ?? ""),
            isOneTime: Boolean(feeRow.IsOneTime),
            dueDayOfMonth: feeRow.DueDayOfMonth ? String(feeRow.DueDayOfMonth) : "",
            submissionFrom: feeRow.SubmissionFrom || "",
            submissionTill: feeRow.SubmissionTill || "",
            notes: feeRow.Notes || "",
        });
    };

    const handleSaveExtraFee = async (e) => {
        e.preventDefault();
        if (!extraModalBatch) return;
        if (!extraForm.feeType.trim() || extraForm.amount === "") {
            return toast.warning("Please enter fee name and amount");
        }
        if (extraForm.isOneTime === "") {
            return toast.warning("Please select Fee Type (One-Time or Recurring)");
        }
        if (extraForm.isOneTime === true && (!extraForm.submissionFrom || !extraForm.submissionTill)) {
            return toast.warning("Please select Submission From and Submission Till dates");
        }
        if (extraForm.isOneTime === false) {
            const d = Number(extraForm.dueDayOfMonth);
            if (!extraForm.dueDayOfMonth || !Number.isInteger(d) || d < 1 || d > 31) {
                return toast.warning("Please enter a valid due day between 1 and 31 (31 = last day of every month)");
            }
        }
        try {
            setSavingExtra(true);
            const payload = {
                feeType: extraForm.feeType.trim(),
                amount: Number(extraForm.amount),
                isOneTime: Boolean(extraForm.isOneTime),
                dueDayOfMonth: extraForm.isOneTime ? null : Number(extraForm.dueDayOfMonth),
                submissionFrom: extraForm.isOneTime ? extraForm.submissionFrom : null,
                submissionTill: extraForm.isOneTime ? extraForm.submissionTill : null,
                notes: extraForm.notes.trim(),
            };
            if (editingExtraId) {
                await put(`/courses/batches/${extraModalBatch.ID}/fees/${editingExtraId}`, payload);
                toast.success("Fee updated");
            } else {
                await post(`/courses/batches/${extraModalBatch.ID}/fees`, payload);
                toast.success("Fee added to batch");
            }
            setExtraModalBatch(null);
            setEditingExtraId(null);
            setExtraForm(EMPTY_EXTRA_FORM);
            fetchCourses();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to save fee");
        } finally {
            setSavingExtra(false);
        }
    };

    const handleDeleteExtraFee = async (batch, feeRow) => {
        if (!window.confirm(`Delete "${feeRow.FeeType}" from ${batch.BatchName}?`)) return;
        try {
            setDeletingFeeId(feeRow.ID);
            await del(`/courses/batches/${batch.ID}/fees/${feeRow.ID}`);
            toast.success("Fee deleted");
            fetchCourses();
        } catch {
            toast.error("Failed to delete fee");
        } finally {
            setDeletingFeeId(null);
        }
    };

    const openHistory = async (batch) => {
        setHistoryBatch(batch);
        setHistoryRows([]);
        try {
            setHistoryLoading(true);
            const res = await get(`/courses/batches/${batch.ID}/fee-history`);
            setHistoryRows(Array.isArray(res?.data) ? res.data : []);
        } catch {
            toast.error("Failed to load fee change history");
        } finally {
            setHistoryLoading(false);
        }
    };

    const historyColumns = useMemo(
        () => [
            {
                Header: "Changed On",
                accessor: "CreatedAt",
                Cell: ({ value }) => (
                    <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatDateTime(value)}
                    </span>
                ),
            },
            {
                Header: "Previous Fee",
                accessor: "OldFee",
                Cell: ({ value }) => (
                    <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatRs(value)}
                    </span>
                ),
            },
            {
                Header: "New Fee",
                accessor: "NewFee",
                Cell: ({ row }) => {
                    const oldVal = Number(row.original.OldFee || 0);
                    const newVal = Number(row.original.NewFee || 0);
                    const diff = newVal - oldVal;
                    return (
                        <div className="flex items-center gap-2 whitespace-nowrap">
                            <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                {formatRs(newVal)}
                            </span>
                            {diff !== 0 && (
                                <span
                                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                                        diff > 0
                                            ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                    }`}
                                >
                                    {diff > 0 ? "+" : "-"}
                                    {Math.abs(diff).toLocaleString()}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                Header: "Type",
                accessor: "FeeType",
                Cell: ({ value }) => (
                    <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {value || "Recurring"}
                    </span>
                ),
            },
            {
                Header: "Notes",
                accessor: "Notes",
                Cell: ({ value }) => (
                    <span className="text-xs text-slate-500 dark:text-slate-400">{value || "—"}</span>
                ),
            },
            {
                Header: "Changed By",
                accessor: "ChangedByName",
                Cell: ({ value }) => (
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {value || "Admin"}
                    </span>
                ),
            },
        ],
        []
    );

    const renderBillingBadge = (isOneTime, isFree = false) => {
        if (isFree) {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-normal bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Icon icon="ph:gift-duotone" className="w-3.5 h-3.5" />
                    Free
                </span>
            );
        }
        if (isOneTime) {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-normal bg-amber-50 text-amber-700 border border-amber-200/70 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                    <Icon icon="ph:calendar-check-duotone" className="w-3.5 h-3.5" />
                    One-Time
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-normal bg-primary-500/10 text-primary-700 border border-primary-200/70 dark:bg-primary-500/20 dark:text-primary-300 dark:border-primary-500/30">
                <Icon icon="ph:arrows-clockwise-bold" className="w-3 h-3" />
                Recurring
            </span>
        );
    };

    const renderDueRule = ({ isOneTime, dueDayOfMonth, submissionFrom, submissionTill, isFree = false }) => {
        if (isFree) {
            return <span className="text-xs text-slate-400">No fee charged</span>;
        }
        if (isOneTime) {
            if (submissionFrom && submissionTill) {
                return (
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <Icon icon="ph:calendar-blank-duotone" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                            {formatShortDate(submissionFrom)} – <strong className="font-semibold text-slate-800 dark:text-slate-100">{formatShortDate(submissionTill)}</strong>
                        </span>
                    </span>
                );
            }
            if (submissionTill) {
                return (
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                        Due till <strong className="font-semibold">{formatShortDate(submissionTill)}</strong>
                    </span>
                );
            }
            return (
                <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                    <Icon icon="ph:warning-circle-duotone" className="w-3.5 h-3.5" />
                    Submission dates not set
                </span>
            );
        }
        if (dueDayOfMonth) {
            return (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <Icon icon="ph:clock-duotone" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                        Due after <strong className="font-semibold text-slate-800 dark:text-slate-100">{formatDueDayLabel(dueDayOfMonth)}</strong> of every month
                    </span>
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                <Icon icon="ph:warning-circle-duotone" className="w-3.5 h-3.5" />
                Due date not set
            </span>
        );
    };

    return (
        <div className="space-y-5 pb-8">
            <PageHeader
                title="Course Fees"
                description="View and manage every recurring and one-time fee configured across all course batches."
                icon="ph:currency-circle-dollar-duotone"
            />

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-primary-300/70 dark:border-primary-500/35 bg-gradient-to-br from-primary-200/80 via-primary-100/55 to-primary-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Course Batches
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {kpis.batches}
                        </h3>
                    </div>
                    <Icon icon="ph:stack-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Total Fee Items
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {kpis.totalFees}
                        </h3>
                    </div>
                    <Icon icon="ph:receipt-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-sky-300/70 dark:border-secondary-500/35 bg-gradient-to-br from-sky-200/80 via-sky-100/55 to-sky-50/40 dark:from-secondary-500/30 dark:via-secondary-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Recurring Fees
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {kpis.recurringCount}
                        </h3>
                    </div>
                    <Icon icon="ph:arrows-clockwise-duotone" className="w-14 h-14 text-secondary-600/80 dark:text-secondary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            One-Time Fees
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {kpis.oneTimeCount}
                        </h3>
                    </div>
                    <Icon icon="ph:calendar-check-duotone" className="w-14 h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                </div>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-3.5">
                <div className="w-full sm:w-[260px]">
                    <Select
                        options={courseFilterOptions}
                        value={courseFilterOptions.find((o) => o.value === courseFilter) || courseFilterOptions[0]}
                        onChange={(opt) => setCourseFilter(opt?.value || "")}
                    />
                </div>

                {/* Status Segmented Filter */}
                <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700 self-start lg:self-auto">
                    {["All", "Active", "Upcoming", "Completed"].map((st) => (
                        <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                statusFilter === st
                                    ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                    : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                            }`}
                        >
                            {st}
                        </button>
                    ))}
                </div>
            </div>

            {/* Grouped Table-Like Course & Batch Fee Ledger */}
            {loading ? (
                <div className="card p-4 border dark:border-[#2f3336] bg-white dark:bg-[#111111] rounded-2xl">
                    <SkeletonTable count={6} />
                </div>
            ) : filteredGroups.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111111] p-12 text-center">
                    <Icon icon="ph:currency-circle-dollar-duotone" className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        No matching course batches found
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                        Try clearing your filters, or create a batch under Training &amp; Courses first.
                    </p>
                </div>
            ) : (
                <div className="space-y-6">
                    {filteredGroups.map((course) => (
                        <section key={course.ID} className="space-y-3">
                            {/* Course Section Header */}
                            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center">
                                        <Icon icon="ph:graduation-cap-duotone" className="w-4.5 h-4.5" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight mb-0">
                                                {course.Title}
                                            </h3>
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                                {course.Category}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    {course.Batches.length} {course.Batches.length === 1 ? "Batch" : "Batches"}
                                </span>
                            </div>

                            {/* Batch Fee Tables */}
                            <div className="space-y-3.5">
                                {course.Batches.map((batch) => {
                                    const durationText =
                                        batch.StartDate && batch.EndDate
                                            ? `${formatShortDate(batch.StartDate)} – ${formatShortDate(batch.EndDate)}`
                                            : batch.StartDate
                                            ? `Starts ${formatShortDate(batch.StartDate)}`
                                            : "";
                                    const timingText =
                                        batch.StartTime && batch.EndTime
                                            ? `${formatTime12(batch.StartTime)} – ${formatTime12(batch.EndTime)}`
                                            : "";

                                    const recurringTotal =
                                        (batch.Fee > 0 && !batch.FeeIsOneTime ? batch.Fee : 0) +
                                        batch.AdditionalFees.filter((f) => !f.IsOneTime).reduce((s, f) => s + f.Amount, 0);
                                    const oneTimeTotal =
                                        (batch.Fee > 0 && batch.FeeIsOneTime ? batch.Fee : 0) +
                                        batch.AdditionalFees.filter((f) => f.IsOneTime).reduce((s, f) => s + f.Amount, 0);

                                    const statusCls = STATUS_STYLES[batch.BatchStatus] || STATUS_STYLES.Active;
                                    const isCompleted = String(batch.BatchStatus || "").toLowerCase() === "completed";

                                    return (
                                        <div
                                            key={batch.ID}
                                            className="rounded-2xl border border-slate-200/90 dark:border-[#2f3336] bg-white dark:bg-[#111111] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                                        >
                                            {/* Batch Top Bar */}
                                            <div className="pl-5 pr-5 py-3.5 bg-slate-50/80 dark:bg-slate-900/50 border-b border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                                                <div className="space-y-1 min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                                            {batch.BatchName}
                                                        </h4>
                                                        <span
                                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-normal border ${statusCls}`}
                                                        >
                                                            {batch.BatchStatus}
                                                        </span>
                                                        {batch.EnrolledCount > 0 && (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                                                <Icon icon="ph:users-duotone" className="w-3.5 h-3.5" />
                                                                {batch.EnrolledCount} enrolled
                                                            </span>
                                                        )}
                                                        {timingText && (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                                                <Icon icon="ph:clock-duotone" className="w-3.5 h-3.5" />
                                                                {timingText}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {durationText && (
                                                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                                            <span>{durationText}</span>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0">
                                                    {isCompleted ? (
                                                        <span
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 cursor-not-allowed"
                                                            title="Fees are locked for Completed batches"
                                                        >
                                                            <Icon icon="ph:lock-simple-bold" className="w-3.5 h-3.5" />
                                                            Fees Locked
                                                        </span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => openAddExtraFee(batch)}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-500 text-white hover:bg-primary-600 transition-colors"
                                                        >
                                                            <Icon icon="ph:plus-bold" className="w-3.5 h-3.5" />
                                                            Add Fee
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => openHistory(batch)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                                    >
                                                        <Icon icon="ph:clock-counter-clockwise-bold" className="w-3.5 h-3.5" />
                                                        History
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Clean Table-Like Fee List */}
                                            <div className="overflow-x-auto">
                                                <table className="w-full min-w-[820px] text-left border-collapse">
                                                    <thead>
                                                        <tr className="border-b border-slate-100 dark:border-slate-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 bg-white dark:bg-[#111111]">
                                                            <th className="py-2.5 pl-5 pr-3 w-[34%] min-w-[230px] whitespace-nowrap">Fee Head</th>
                                                            <th className="py-2.5 px-3 w-[14%] min-w-[120px] whitespace-nowrap">Billing Type</th>
                                                            <th className="py-2.5 px-3 w-[34%] min-w-[260px] whitespace-nowrap">Due Rule / Submission Window</th>
                                                            <th className="py-2.5 px-3 text-right w-[10%] min-w-[110px] whitespace-nowrap">Amount</th>
                                                            <th className="py-2.5 pl-3 pr-5 text-right w-[8%] min-w-[90px] whitespace-nowrap">Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                                        {/* Primary Batch Fee Row */}
                                                        <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                                                            <td className="py-3 pl-5 pr-3">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                                        Course Fee
                                                                    </span>
                                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                                        Primary
                                                                    </span>
                                                                </div>
                                                            </td>
                                                            <td className="py-3 px-3 whitespace-nowrap">
                                                                {renderBillingBadge(batch.FeeIsOneTime, batch.Fee <= 0)}
                                                            </td>
                                                            <td className="py-3 px-3">
                                                                {renderDueRule({
                                                                    isOneTime: batch.FeeIsOneTime,
                                                                    dueDayOfMonth: batch.DueDayOfMonth,
                                                                    submissionFrom: batch.SubmissionFrom,
                                                                    submissionTill: batch.SubmissionTill,
                                                                    isFree: batch.Fee <= 0,
                                                                })}
                                                            </td>
                                                            <td className="py-3 px-3 text-right whitespace-nowrap">
                                                                <span
                                                                    className={`text-sm font-bold tabular-nums ${
                                                                        batch.Fee > 0
                                                                            ? "text-emerald-600 dark:text-emerald-400"
                                                                            : "text-slate-400"
                                                                    }`}
                                                                >
                                                                    {formatRs(batch.Fee)}
                                                                </span>
                                                            </td>
                                                            <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                                                                {isCompleted ? (
                                                                    <span
                                                                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100/60 dark:bg-slate-800/60 text-slate-400 cursor-not-allowed"
                                                                        title="Completed batch — fees cannot be edited"
                                                                    >
                                                                        <Icon icon="ph:lock-simple-bold" className="w-4 h-4" />
                                                                    </span>
                                                                ) : (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openEditPrimaryFee(batch)}
                                                                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-500/20 dark:hover:text-primary-400 transition-colors"
                                                                        title="Edit Primary Course Fee"
                                                                    >
                                                                        <Icon icon="ph:pencil-simple-bold" className="w-4 h-4" />
                                                                    </button>
                                                                )}
                                                            </td>
                                                        </tr>

                                                        {/* Additional Batch Fees Rows (Advance Fee, Exam Fee, etc.) */}
                                                        {batch.AdditionalFees.map((f) => (
                                                            <tr
                                                                key={f.ID}
                                                                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                                                            >
                                                                <td className="py-3 pl-5 pr-3">
                                                                    <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                                        {f.FeeType}
                                                                    </div>
                                                                    {f.Notes && (
                                                                        <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate max-w-xs">
                                                                            {f.Notes}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="py-3 px-3 whitespace-nowrap">
                                                                    {renderBillingBadge(f.IsOneTime, f.Amount <= 0)}
                                                                </td>
                                                                <td className="py-3 px-3">
                                                                    {renderDueRule({
                                                                        isOneTime: f.IsOneTime,
                                                                        dueDayOfMonth: f.DueDayOfMonth,
                                                                        submissionFrom: f.SubmissionFrom,
                                                                        submissionTill: f.SubmissionTill,
                                                                        isFree: f.Amount <= 0,
                                                                    })}
                                                                </td>
                                                                <td className="py-3 px-3 text-right whitespace-nowrap">
                                                                    <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                                                                        {formatRs(f.Amount)}
                                                                    </span>
                                                                </td>
                                                                <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                                                                    {isCompleted ? (
                                                                        <span
                                                                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100/60 dark:bg-slate-800/60 text-slate-400 cursor-not-allowed"
                                                                            title="Completed batch — fees cannot be edited or deleted"
                                                                        >
                                                                            <Icon icon="ph:lock-simple-bold" className="w-4 h-4" />
                                                                        </span>
                                                                    ) : (
                                                                        <div className="inline-flex items-center gap-1.5">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => openEditExtraFee(batch, f)}
                                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-500/20 dark:hover:text-primary-400 transition-colors"
                                                                                title={`Edit ${f.FeeType}`}
                                                                            >
                                                                                <Icon icon="ph:pencil-simple-bold" className="w-4 h-4" />
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                disabled={deletingFeeId === f.ID}
                                                                                onClick={() => handleDeleteExtraFee(batch, f)}
                                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400 transition-colors disabled:opacity-50"
                                                                                title={`Delete ${f.FeeType}`}
                                                                            >
                                                                                <Icon icon="ph:trash-bold" className="w-4 h-4" />
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Subtle Batch Fee Summary Footer */}
                                            {(recurringTotal > 0 || oneTimeTotal > 0) && (
                                                <div className="pl-5 pr-5 py-2.5 bg-slate-50/50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                                                    <span className="text-slate-400 dark:text-slate-500">
                                                        {1 + batch.AdditionalFees.length}{" "}
                                                        {batch.AdditionalFees.length === 0 ? "fee configured" : "fees configured"}
                                                    </span>
                                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                                        {recurringTotal > 0 && (
                                                            <span className="text-slate-600 dark:text-slate-300">
                                                                Recurring / mo:{" "}
                                                                <strong className="font-bold text-primary-600 dark:text-primary-400 tabular-nums">
                                                                    {formatRs(recurringTotal)}
                                                                </strong>
                                                            </span>
                                                        )}
                                                        {oneTimeTotal > 0 && (
                                                            <span className="text-slate-600 dark:text-slate-300">
                                                                One-Time total:{" "}
                                                                <strong className="font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                                                                    {formatRs(oneTimeTotal)}
                                                                </strong>
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    ))}
                </div>
            )}

            {/* Edit Primary Batch Fee Modal */}
            <Modal
                title={editingBatch ? `Edit Course Fee — ${editingBatch.BatchName}` : "Edit Course Fee"}
                activeModal={Boolean(editingBatch)}
                onClose={() => !saving && setEditingBatch(null)}
                className="max-w-2xl"
            >
                {editingBatch && (
                    <form onSubmit={handleSavePrimaryFee} className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                            <div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">Current Course Fee</div>
                                <div className="text-lg font-bold text-slate-900 dark:text-white">
                                    {formatRs(editingBatch.Fee)}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    {editingBatch.CourseTitle}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {editingBatch.BatchName}
                                </div>
                            </div>
                        </div>

                        <Textinput
                            type="number"
                            name="newFee"
                            label="Fee Amount (PKR, 0 for Free)"
                            icon="ph:currency-circle-dollar-duotone"
                            value={feeForm.fee}
                            onChange={(e) => setFeeForm((p) => ({ ...p, fee: e.target.value }))}
                            min="0"
                            step="any"
                            required
                        />

                        {Number(feeForm.fee || 0) > 0 && (
                            <div className="space-y-3">
                                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    Fee Type (Recurring or One-Time) *
                                </div>
                                <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFeeForm((p) => ({
                                                ...p,
                                                isOneTime: false,
                                                submissionFrom: "",
                                                submissionTill: "",
                                            }))
                                        }
                                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                                            feeForm.isOneTime === false
                                                ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                                : "text-slate-500"
                                        }`}
                                    >
                                        Recurring (Monthly)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFeeForm((p) => ({ ...p, isOneTime: true, dueDayOfMonth: "" }))}
                                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                                            feeForm.isOneTime === true
                                                ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                                : "text-slate-500"
                                        }`}
                                    >
                                        One-Time Fee
                                    </button>
                                </div>

                                {feeForm.isOneTime === false && (
                                    <div className="space-y-1.5">
                                        <Textinput
                                            type="number"
                                            label="Due After Date of Every Month (1–31) *"
                                            icon="ph:calendar-check-bold"
                                            min={1}
                                            max={31}
                                            step={1}
                                            placeholder="e.g. 10 (or 31 for last day of month)"
                                            value={feeForm.dueDayOfMonth}
                                            onChange={(e) => {
                                                const raw = e.target.value;
                                                if (raw === "") {
                                                    setFeeForm((p) => ({ ...p, dueDayOfMonth: "" }));
                                                    return;
                                                }
                                                const num = Math.min(31, Math.max(1, parseInt(raw, 10) || 1));
                                                setFeeForm((p) => ({ ...p, dueDayOfMonth: String(num) }));
                                            }}
                                            required
                                        />
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-0">
                                            Enter <strong>1–31</strong> (<strong>31</strong> = last day of every month).
                                        </p>
                                    </div>
                                )}

                                {feeForm.isOneTime === true && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <Textinput
                                            type="date"
                                            label="Submission From *"
                                            value={feeForm.submissionFrom}
                                            onChange={(e) => setFeeForm((p) => ({ ...p, submissionFrom: e.target.value }))}
                                            icon="ph:calendar-blank-bold"
                                            required
                                        />
                                        <Textinput
                                            type="date"
                                            label="Submission Till *"
                                            value={feeForm.submissionTill}
                                            onChange={(e) => setFeeForm((p) => ({ ...p, submissionTill: e.target.value }))}
                                            icon="ph:calendar-check-bold"
                                            required
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        <Textinput
                            name="notes"
                            label="Reason / Notes (optional)"
                            icon="ph:note-pencil-duotone"
                            placeholder="e.g. New batch revision, promotional discount..."
                            value={feeForm.notes}
                            onChange={(e) => setFeeForm((p) => ({ ...p, notes: e.target.value }))}
                        />

                        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-700">
                            <Button
                                type="button"
                                text="Cancel"
                                className="btn-light"
                                disabled={saving}
                                onClick={() => setEditingBatch(null)}
                            />
                            <Button
                                type="submit"
                                text={saving ? "Saving..." : "Save Fee"}
                                icon="ph:check-circle-bold"
                                className="btn-primary"
                                isLoading={saving}
                                disabled={saving}
                            />
                        </div>
                    </form>
                )}
            </Modal>

            {/* Add / Edit Additional Fee Modal */}
            <Modal
                title={
                    extraModalBatch
                        ? `${editingExtraId ? "Edit Fee" : "Add Fee"} — ${extraModalBatch.BatchName}`
                        : "Batch Fee"
                }
                activeModal={Boolean(extraModalBatch)}
                onClose={() => !savingExtra && setExtraModalBatch(null)}
                className="max-w-2xl"
            >
                {extraModalBatch && (
                    <form onSubmit={handleSaveExtraFee} className="space-y-4">
                        <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                            <span className="text-slate-500 dark:text-slate-400">{extraModalBatch.CourseTitle}</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-100">
                                {extraModalBatch.BatchName}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Textinput
                                label="Fee Name *"
                                placeholder="e.g. Advance Fee, Exam Fee, Certificate Fee"
                                value={extraForm.feeType}
                                onChange={(e) => setExtraForm((p) => ({ ...p, feeType: e.target.value }))}
                                required
                            />
                            <Textinput
                                type="number"
                                label="Amount (PKR) *"
                                min="0"
                                step="any"
                                value={extraForm.amount}
                                onChange={(e) => setExtraForm((p) => ({ ...p, amount: e.target.value }))}
                                required
                            />
                        </div>

                        <div className="space-y-3">
                            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                Fee Type (One-Time or Recurring) *
                            </div>
                            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={() => setExtraForm((p) => ({ ...p, isOneTime: true, dueDayOfMonth: "" }))}
                                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                                        extraForm.isOneTime === true
                                            ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                            : "text-slate-500"
                                    }`}
                                >
                                    One-Time Fee
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setExtraForm((p) => ({
                                            ...p,
                                            isOneTime: false,
                                            submissionFrom: "",
                                            submissionTill: "",
                                        }))
                                    }
                                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                                        extraForm.isOneTime === false
                                            ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                            : "text-slate-500"
                                    }`}
                                >
                                    Recurring (Monthly)
                                </button>
                            </div>

                            {extraForm.isOneTime === false && (
                                <div className="space-y-2">
                                    <Textinput
                                        type="number"
                                        label="Due After Date of Every Month (1–31) *"
                                        icon="ph:calendar-check-bold"
                                        min={1}
                                        max={31}
                                        step={1}
                                        placeholder="e.g. 10 (or 31 for last day of month)"
                                        value={extraForm.dueDayOfMonth}
                                        onChange={(e) => {
                                            const raw = e.target.value;
                                            if (raw === "") {
                                                setExtraForm((p) => ({ ...p, dueDayOfMonth: "" }));
                                                return;
                                            }
                                            const num = Math.min(31, Math.max(1, parseInt(raw, 10) || 1));
                                            setExtraForm((p) => ({ ...p, dueDayOfMonth: String(num) }));
                                        }}
                                        required
                                    />
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-0">
                                        Enter <strong>1–31</strong> (<strong>31</strong> = last day of every month). Unpaid students in this batch are automatically counted in{" "}
                                        <strong>Fee Dues &amp; Reminders</strong> once this day passes each month.
                                    </p>
                                </div>
                            )}

                            {extraForm.isOneTime === true && (
                                <div className="space-y-2">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <Textinput
                                            type="date"
                                            label="Submission From *"
                                            value={extraForm.submissionFrom}
                                            onChange={(e) => setExtraForm((p) => ({ ...p, submissionFrom: e.target.value }))}
                                            icon="ph:calendar-blank-bold"
                                            required
                                        />
                                        <Textinput
                                            type="date"
                                            label="Submission Till *"
                                            value={extraForm.submissionTill}
                                            onChange={(e) => setExtraForm((p) => ({ ...p, submissionTill: e.target.value }))}
                                            icon="ph:calendar-check-bold"
                                            required
                                        />
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-0">
                                        Unpaid students in this batch are automatically counted in{" "}
                                        <strong>Fee Dues &amp; Reminders</strong> after the Submission Till date passes.
                                    </p>
                                </div>
                            )}
                        </div>

                        <Textinput
                            label="Notes (optional)"
                            icon="ph:note-pencil-duotone"
                            placeholder="Optional short note..."
                            value={extraForm.notes}
                            onChange={(e) => setExtraForm((p) => ({ ...p, notes: e.target.value }))}
                        />

                        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-700">
                            <Button
                                type="button"
                                text="Cancel"
                                className="btn-light"
                                disabled={savingExtra}
                                onClick={() => setExtraModalBatch(null)}
                            />
                            <Button
                                type="submit"
                                text={savingExtra ? "Saving..." : editingExtraId ? "Update Fee" : "Add Fee"}
                                icon="ph:check-circle-bold"
                                className="btn-primary"
                                isLoading={savingExtra}
                                disabled={savingExtra}
                            />
                        </div>
                    </form>
                )}
            </Modal>

            {/* Fee Revision History Modal */}
            <Modal
                title={
                    historyBatch
                        ? `Fee History — ${historyBatch.CourseTitle} (${historyBatch.BatchName})`
                        : "Batch Fee History"
                }
                activeModal={Boolean(historyBatch)}
                onClose={() => setHistoryBatch(null)}
                className="max-w-4xl"
            >
                {historyLoading ? (
                    <SkeletonTable count={4} />
                ) : (
                    <DataTable columns={historyColumns} data={historyRows} pageSize={8} />
                )}
            </Modal>
        </div>
    );
};

export default CourseFees;
