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

const FEE_TYPE_OPTIONS = [
    { value: "Monthly", label: "Monthly" },
    { value: "One-Time", label: "One-Time" },
    { value: "Per Batch", label: "Per Batch" },
];

const formatPKR = (amount) => {
    const n = Number(amount || 0);
    return n > 0 ? `PKR ${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}` : "Free";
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

const CourseFees = () => {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [courseFilter, setCourseFilter] = useState("");

    // Update Fee Modal
    const [editingBatch, setEditingBatch] = useState(null);
    const [feeForm, setFeeForm] = useState({ fee: "", feeType: "Monthly", notes: "" });
    const [saving, setSaving] = useState(false);

    // History Modal
    const [historyBatch, setHistoryBatch] = useState(null);
    const [historyRows, setHistoryRows] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    // Additional Batch Fees Modal (Exam Fee, Annual Fee, Admission Fee, etc.)
    const [otherFeesBatch, setOtherFeesBatch] = useState(null);
    const [batchExtraFees, setBatchExtraFees] = useState([]);
    const [extraFeesLoading, setExtraFeesLoading] = useState(false);
    const [editingExtraId, setEditingExtraId] = useState(null);
    const [extraForm, setExtraForm] = useState({
        feeType: "",
        amount: "",
        isOneTime: true,
        submissionFrom: "",
        submissionTill: "",
        notes: "",
    });
    const [savingExtra, setSavingExtra] = useState(false);

    const fetchCourses = async () => {
        try {
            setLoading(true);
            const res = await get("/courses");
            setCourses(Array.isArray(res?.data) ? res.data : []);
        } catch (err) {
            toast.error("Failed to load course batches");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCourses();
    }, []);

    const batchRows = useMemo(() => {
        const list = [];
        for (const c of courses) {
            const batches = Array.isArray(c.Batches) ? c.Batches : (Array.isArray(c.batches) ? c.batches : []);
            for (const b of batches) {
                list.push({
                    ID: b.ID,
                    CourseID: c.ID,
                    CourseTitle: c.Title,
                    CourseCode: c.Code || "",
                    Category: c.Category || "Extra-Curricular",
                    Duration: c.Duration || "Flexible",
                    BatchName: b.BatchName,
                    BatchStatus: b.Status || "Active",
                    StartTime: b.StartTime || null,
                    EndTime: b.EndTime || null,
                    Schedule: b.Schedule || "",
                    Fee: Number(b.Fee ?? 0),
                    AdditionalFees: Array.isArray(b.AdditionalFees) ? b.AdditionalFees : [],
                });
            }
        }
        return list;
    }, [courses]);

    const filteredBatches = useMemo(() => {
        if (!courseFilter) return batchRows;
        return batchRows.filter((b) => String(b.CourseID) === String(courseFilter));
    }, [batchRows, courseFilter]);

    const courseFilterOptions = useMemo(
        () => [
            { value: "", label: "All Courses" },
            ...courses.map((c) => ({ value: String(c.ID), label: c.Title })),
        ],
        [courses]
    );

    const kpis = useMemo(() => {
        const total = filteredBatches.length;
        const paid = filteredBatches.filter((b) => Number(b.Fee || 0) > 0);
        const free = total - paid.length;
        const avgFee =
            paid.length > 0
                ? Math.round(paid.reduce((sum, b) => sum + Number(b.Fee || 0), 0) / paid.length)
                : 0;
        return { total, paidCount: paid.length, freeCount: free, avgFee };
    }, [filteredBatches]);

    const openUpdateFee = (batch) => {
        setEditingBatch(batch);
        setFeeForm({
            fee: batch.Fee !== null && batch.Fee !== undefined ? String(batch.Fee) : "",
            feeType: "Monthly",
            notes: "",
        });
    };

    const handleSaveFee = async (e) => {
        e.preventDefault();
        if (!editingBatch) return;
        const numericFee = Number(feeForm.fee);
        if (feeForm.fee === "" || Number.isNaN(numericFee) || numericFee < 0) {
            return toast.warning("Please enter a valid non-negative fee amount");
        }
        try {
            setSaving(true);
            await put(`/courses/batches/${editingBatch.ID}/fee`, {
                fee: numericFee,
                feeType: feeForm.feeType,
                notes: feeForm.notes.trim(),
            });
            toast.success(`Fee updated for ${editingBatch.CourseTitle} — ${editingBatch.BatchName}`);
            setEditingBatch(null);
            fetchCourses();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to update batch fee");
        } finally {
            setSaving(false);
        }
    };

    const openOtherFees = async (batch) => {
        setOtherFeesBatch(batch);
        setEditingExtraId(null);
        setExtraForm({ feeType: "", amount: "", isOneTime: true, submissionFrom: "", submissionTill: "", notes: "" });
        try {
            setExtraFeesLoading(true);
            const res = await get(`/courses/batches/${batch.ID}/fees`);
            setBatchExtraFees(Array.isArray(res?.data) ? res.data : []);
        } catch {
            toast.error("Failed to load additional batch fees");
        } finally {
            setExtraFeesLoading(false);
        }
    };

    const handleSaveExtraFee = async (e) => {
        e.preventDefault();
        if (!otherFeesBatch) return;
        if (!extraForm.feeType.trim() || extraForm.amount === "") {
            return toast.warning("Please enter fee name and amount");
        }
        if (extraForm.isOneTime && (!extraForm.submissionFrom || !extraForm.submissionTill)) {
            return toast.warning("Please select Submission From and Submission Till dates");
        }
        try {
            setSavingExtra(true);
            const payload = {
                feeType: extraForm.feeType.trim(),
                amount: Number(extraForm.amount),
                isOneTime: extraForm.isOneTime,
                submissionFrom: extraForm.isOneTime ? extraForm.submissionFrom : null,
                submissionTill: extraForm.isOneTime ? extraForm.submissionTill : null,
                notes: extraForm.notes.trim(),
            };
            if (editingExtraId) {
                await put(`/courses/batches/${otherFeesBatch.ID}/fees/${editingExtraId}`, payload);
                toast.success("Fee type updated");
            } else {
                await post(`/courses/batches/${otherFeesBatch.ID}/fees`, payload);
                toast.success("Fee type added");
            }
            setEditingExtraId(null);
            setExtraForm({ feeType: "", amount: "", isOneTime: true, submissionFrom: "", submissionTill: "", notes: "" });
            const res = await get(`/courses/batches/${otherFeesBatch.ID}/fees`);
            setBatchExtraFees(Array.isArray(res?.data) ? res.data : []);
            fetchCourses();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to save fee type");
        } finally {
            setSavingExtra(false);
        }
    };

    const handleDeleteExtraFee = async (feeId) => {
        if (!otherFeesBatch || !window.confirm("Delete this fee type?")) return;
        try {
            await del(`/courses/batches/${otherFeesBatch.ID}/fees/${feeId}`);
            toast.success("Fee type deleted");
            const res = await get(`/courses/batches/${otherFeesBatch.ID}/fees`);
            setBatchExtraFees(Array.isArray(res?.data) ? res.data : []);
            fetchCourses();
        } catch {
            toast.error("Failed to delete fee type");
        }
    };

    const openHistory = async (batch) => {
        setHistoryBatch(batch);
        setHistoryRows([]);
        try {
            setHistoryLoading(true);
            const res = await get(`/courses/batches/${batch.ID}/fee-history`);
            setHistoryRows(Array.isArray(res?.data) ? res.data : []);
        } catch (err) {
            toast.error("Failed to load fee change history");
        } finally {
            setHistoryLoading(false);
        }
    };

    const columns = useMemo(
        () => [
            {
                Header: "Batch & Course",
                accessor: "BatchName",
                Cell: ({ row }) => (
                    <div className="min-w-[220px]">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {row.original.BatchName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            {row.original.CourseTitle}
                        </div>
                    </div>
                ),
            },
            {
                Header: "Category",
                accessor: "Category",
                Cell: ({ value }) => (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-500/10 text-primary-600 dark:text-primary-400 whitespace-nowrap">
                        {value || "Extra-Curricular"}
                    </span>
                ),
            },
            {
                Header: "Timing",
                accessor: "StartTime",
                Cell: ({ row }) => {
                    const t =
                        row.original.StartTime && row.original.EndTime
                            ? `${formatTime12(row.original.StartTime)} – ${formatTime12(row.original.EndTime)}`
                            : row.original.Schedule || row.original.Duration || "Flexible";
                    return (
                        <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {t}
                        </span>
                    );
                },
            },
            {
                Header: "Current Fee",
                accessor: "Fee",
                Cell: ({ value }) => {
                    const n = Number(value || 0);
                    return (
                        <span
                            className={`text-sm font-semibold whitespace-nowrap ${
                                n > 0
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-slate-500 dark:text-slate-400"
                            }`}
                        >
                            {formatPKR(n)}
                        </span>
                    );
                },
            },
            {
                Header: "Actions",
                id: "actions",
                disableSortBy: true,
                Cell: ({ row }) => (
                    <div className="flex items-center gap-2 whitespace-nowrap">
                        <Button
                            text="Update Fee"
                            icon="ph:pencil-simple-line"
                            className="btn-primary py-1.5 px-3 text-xs"
                            onClick={() => openUpdateFee(row.original)}
                        />
                        <Button
                            text={
                                row.original.AdditionalFees?.length > 0
                                    ? `Other Fees (${row.original.AdditionalFees.length})`
                                    : "Other Fees"
                            }
                            icon="ph:list-plus-bold"
                            className="btn-light py-1.5 px-3 text-xs"
                            onClick={() => openOtherFees(row.original)}
                        />
                        <Button
                            text="History"
                            icon="ph:clock-counter-clockwise"
                            className="btn-light py-1.5 px-3 text-xs"
                            onClick={() => openHistory(row.original)}
                        />
                    </div>
                ),
            },
        ],
        []
    );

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
                        {formatPKR(value)}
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
                                {formatPKR(newVal)}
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
                        {value || "Monthly"}
                    </span>
                ),
            },
            {
                Header: "Notes",
                accessor: "Notes",
                Cell: ({ value }) => (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {value || "—"}
                    </span>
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

    return (
        <div className="space-y-4 pb-6">
            <PageHeader
                title="Course Fees"
                description="Manage batch-wise course fees independently and track revision history for every batch."
                icon="ph:currency-circle-dollar-duotone"
            />

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-primary-300/70 dark:border-primary-500/35 bg-gradient-to-br from-primary-200/80 via-primary-100/55 to-primary-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Total Batches
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {kpis.total}
                        </h3>
                    </div>
                    <Icon icon="ph:stack-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Paid Batches
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {kpis.paidCount}
                        </h3>
                    </div>
                    <Icon icon="ph:wallet-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-sky-300/70 dark:border-secondary-500/35 bg-gradient-to-br from-sky-200/80 via-sky-100/55 to-sky-50/40 dark:from-secondary-500/30 dark:via-secondary-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Free Batches
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {kpis.freeCount}
                        </h3>
                    </div>
                    <Icon icon="ph:gift-duotone" className="w-14 h-14 text-secondary-600/80 dark:text-secondary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Average Batch Fee
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {kpis.avgFee > 0 ? `Rs. ${kpis.avgFee.toLocaleString()}` : "—"}
                        </h3>
                    </div>
                    <Icon icon="ph:chart-line-up-duotone" className="w-14 h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                </div>
            </div>

            {/* Course Filter */}
            <div className="flex flex-wrap items-center gap-3">
                <div className="w-full sm:w-[260px]">
                    <Select
                        label="Filter by Course"
                        icon="ph:certificate-duotone"
                        options={courseFilterOptions}
                        value={courseFilterOptions.find((o) => o.value === courseFilter) || courseFilterOptions[0]}
                        onChange={(opt) => setCourseFilter(opt?.value || "")}
                    />
                </div>
            </div>

            {/* Batch Fee Table */}
            {loading ? (
                <div className="card p-4 border dark:border-[#2f3336] bg-white dark:bg-[#111111] rounded-2xl">
                    <SkeletonTable count={5} />
                </div>
            ) : (
                <div className="card border dark:border-[#2f3336] rounded-2xl overflow-hidden bg-white dark:bg-[#111111]">
                    <DataTable columns={columns} data={filteredBatches} pageSize={10} />
                </div>
            )}

            {/* Update Fee Modal */}
            <Modal
                title={editingBatch ? `Update Fee — ${editingBatch.BatchName}` : "Update Batch Fee"}
                activeModal={Boolean(editingBatch)}
                onClose={() => !saving && setEditingBatch(null)}
                className="max-w-lg"
            >
                {editingBatch && (
                    <form onSubmit={handleSaveFee} className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                            <div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    Current Batch Fee
                                </div>
                                <div className="text-lg font-bold text-slate-900 dark:text-white">
                                    {formatPKR(editingBatch.Fee)}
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
                            label="New Fee Amount (PKR, 0 for Free)"
                            icon="ph:currency-circle-dollar-duotone"
                            value={feeForm.fee}
                            onChange={(e) => setFeeForm((p) => ({ ...p, fee: e.target.value }))}
                            min="0"
                            step="any"
                            required
                        />

                        <Select
                            label="Fee Type"
                            icon="ph:calendar-blank-duotone"
                            options={FEE_TYPE_OPTIONS}
                            value={FEE_TYPE_OPTIONS.find((o) => o.value === feeForm.feeType) || FEE_TYPE_OPTIONS[0]}
                            onChange={(opt) => setFeeForm((p) => ({ ...p, feeType: opt?.value || "Monthly" }))}
                        />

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

            {/* Additional Batch Fees Modal (Exam, Annual, Admission, etc.) */}
            <Modal
                title={
                    otherFeesBatch
                        ? `Other Fees — ${otherFeesBatch.CourseTitle} (${otherFeesBatch.BatchName})`
                        : "Additional Batch Fees"
                }
                activeModal={Boolean(otherFeesBatch)}
                onClose={() => !savingExtra && setOtherFeesBatch(null)}
                className="max-w-3xl"
            >
                {otherFeesBatch && (
                    <div className="space-y-5">
                        <form onSubmit={handleSaveExtraFee} className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3.5">
                            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                {editingExtraId ? "Edit Fee Type" : "Add New Fee Type (Exam Fee, Annual Fee, Admission Fee, etc.)"}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Textinput
                                    label="Fee Name *"
                                    placeholder="e.g. Exam Fee, Annual Fee, Certificate Fee"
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

                            <div className="grid grid-cols-2 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={() => setExtraForm((p) => ({ ...p, isOneTime: true }))}
                                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                                        extraForm.isOneTime
                                            ? "bg-primary-500 text-white"
                                            : "text-slate-500"
                                    }`}
                                >
                                    One-Time Fee
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setExtraForm((p) => ({ ...p, isOneTime: false, submissionFrom: "", submissionTill: "" }))}
                                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                                        !extraForm.isOneTime
                                            ? "bg-primary-500 text-white"
                                            : "text-slate-500"
                                    }`}
                                >
                                    Recurring (Monthly)
                                </button>
                            </div>

                            {extraForm.isOneTime && (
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
                                        After the <strong>Submission Till</strong> date passes, unpaid students in this batch are automatically counted in <strong>Fee Dues &amp; Reminders</strong>.
                                    </p>
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-1">
                                {editingExtraId && (
                                    <Button
                                        type="button"
                                        text="Cancel Edit"
                                        className="btn-light py-1.5 px-3 text-xs"
                                        onClick={() => {
                                            setEditingExtraId(null);
                                            setExtraForm({ feeType: "", amount: "", isOneTime: true, submissionFrom: "", submissionTill: "", notes: "" });
                                        }}
                                    />
                                )}
                                <Button
                                    type="submit"
                                    text={savingExtra ? "Saving..." : editingExtraId ? "Update Fee Type" : "Add Fee Type"}
                                    icon="ph:plus-bold"
                                    className="btn-primary py-2 px-4 text-xs"
                                    disabled={savingExtra}
                                />
                            </div>
                        </form>

                        {extraFeesLoading ? (
                            <SkeletonTable count={3} />
                        ) : batchExtraFees.length === 0 ? (
                            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                                No additional fee types configured for this batch yet.
                            </div>
                        ) : (
                            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                                        <tr>
                                            <th className="p-3">Fee Type</th>
                                            <th className="p-3">Frequency / Submission Window</th>
                                            <th className="p-3 text-right">Amount</th>
                                            <th className="p-3 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {batchExtraFees.map((f) => (
                                            <tr key={f.ID}>
                                                <td className="p-3 font-semibold text-slate-800 dark:text-slate-100">{f.FeeType}</td>
                                                <td className="p-3 text-slate-600 dark:text-slate-300">
                                                    {f.IsOneTime ? (
                                                        <span>
                                                            One-Time
                                                            {f.SubmissionFrom && f.SubmissionTill
                                                                ? ` (${String(f.SubmissionFrom).slice(0, 10)} to ${String(f.SubmissionTill).slice(0, 10)})`
                                                                : ""}
                                                        </span>
                                                    ) : (
                                                        <span>Recurring (Monthly)</span>
                                                    )}
                                                </td>
                                                <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                                    {formatPKR(f.Amount)}
                                                </td>
                                                <td className="p-3 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingExtraId(f.ID);
                                                                setExtraForm({
                                                                    feeType: f.FeeType || "",
                                                                    amount: String(f.Amount ?? ""),
                                                                    isOneTime: Boolean(f.IsOneTime),
                                                                    submissionFrom: f.SubmissionFrom ? String(f.SubmissionFrom).slice(0, 10) : "",
                                                                    submissionTill: f.SubmissionTill ? String(f.SubmissionTill).slice(0, 10) : "",
                                                                    notes: f.Notes || "",
                                                                });
                                                            }}
                                                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 hover:text-primary-600"
                                                            title="Edit"
                                                        >
                                                            <Icon icon="ph:pencil-simple-bold" className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteExtraFee(f.ID)}
                                                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 hover:text-rose-600"
                                                            title="Delete"
                                                        >
                                                            <Icon icon="ph:trash-bold" className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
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
