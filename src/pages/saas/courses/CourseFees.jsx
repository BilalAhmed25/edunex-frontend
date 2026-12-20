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
import { get, put } from "@/lib/apiClient";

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

const CourseFees = () => {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);

    // Update Fee Modal
    const [editingCourse, setEditingCourse] = useState(null);
    const [feeForm, setFeeForm] = useState({ fee: "", feeType: "Monthly", notes: "" });
    const [saving, setSaving] = useState(false);

    // History Modal
    const [historyCourse, setHistoryCourse] = useState(null);
    const [historyRows, setHistoryRows] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    const fetchCourses = async () => {
        try {
            setLoading(true);
            const res = await get("/courses");
            setCourses(Array.isArray(res?.data) ? res.data : []);
        } catch (err) {
            toast.error("Failed to load courses");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCourses();
    }, []);

    const kpis = useMemo(() => {
        const total = courses.length;
        const paid = courses.filter((c) => Number(c.Fee || 0) > 0);
        const free = total - paid.length;
        const avgFee =
            paid.length > 0
                ? Math.round(paid.reduce((sum, c) => sum + Number(c.Fee || 0), 0) / paid.length)
                : 0;
        return { total, paidCount: paid.length, freeCount: free, avgFee };
    }, [courses]);

    const openUpdateFee = (course) => {
        setEditingCourse(course);
        setFeeForm({
            fee: course.Fee !== null && course.Fee !== undefined ? String(course.Fee) : "",
            feeType: "Monthly",
            notes: "",
        });
    };

    const handleSaveFee = async (e) => {
        e.preventDefault();
        if (!editingCourse) return;
        const numericFee = Number(feeForm.fee);
        if (feeForm.fee === "" || Number.isNaN(numericFee) || numericFee < 0) {
            return toast.warning("Please enter a valid non-negative fee amount");
        }
        try {
            setSaving(true);
            await put(`/courses/${editingCourse.ID}/fee`, {
                fee: numericFee,
                feeType: feeForm.feeType,
                notes: feeForm.notes.trim(),
            });
            toast.success(`Fee updated for ${editingCourse.Title}`);
            setEditingCourse(null);
            fetchCourses();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to update course fee");
        } finally {
            setSaving(false);
        }
    };

    const openHistory = async (course) => {
        setHistoryCourse(course);
        setHistoryRows([]);
        try {
            setHistoryLoading(true);
            const res = await get(`/courses/${course.ID}/fee-history`);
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
                Header: "Course",
                accessor: "Title",
                Cell: ({ row }) => (
                    <div className="min-w-[200px]">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {row.original.Title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            {row.original.Code || "No code"}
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
                Header: "Duration",
                accessor: "Duration",
                Cell: ({ value }) => (
                    <span className="text-sm text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {value || "Flexible"}
                    </span>
                ),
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
                Header: "Batches",
                accessor: "BatchCount",
                Cell: ({ row }) => (
                    <span className="text-sm text-slate-600 dark:text-slate-300">
                        {row.original.BatchCount ?? row.original.batches?.length ?? 0}
                    </span>
                ),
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
                description="Manage each course's fee and track revision history."
                icon="ph:currency-circle-dollar-duotone"
            />

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-primary-300/70 dark:border-primary-500/35 bg-gradient-to-br from-primary-200/80 via-primary-100/55 to-primary-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Total Courses
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {kpis.total}
                        </h3>
                    </div>
                    <Icon icon="ph:books-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Paid Courses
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
                            Free Courses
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
                            Average Paid Fee
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {kpis.avgFee > 0 ? `Rs. ${kpis.avgFee.toLocaleString()}` : "—"}
                        </h3>
                    </div>
                    <Icon icon="ph:chart-line-up-duotone" className="w-14 h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                </div>
            </div>

            {/* Courses Fee Table */}
            {loading ? (
                <div className="card p-4 border dark:border-[#2f3336] bg-white dark:bg-[#111111] rounded-2xl">
                    <SkeletonTable count={5} />
                </div>
            ) : (
                <div className="card border dark:border-[#2f3336] rounded-2xl overflow-hidden bg-white dark:bg-[#111111]">
                    <DataTable columns={columns} data={courses} pageSize={10} />
                </div>
            )}

            {/* Update Fee Modal */}
            <Modal
                title={editingCourse ? `Update Fee — ${editingCourse.Title}` : "Update Course Fee"}
                activeModal={Boolean(editingCourse)}
                onClose={() => !saving && setEditingCourse(null)}
                className="max-w-lg"
            >
                {editingCourse && (
                    <form onSubmit={handleSaveFee} className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                            <div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    Current Fee
                                </div>
                                <div className="text-lg font-bold text-slate-900 dark:text-white">
                                    {formatPKR(editingCourse.Fee)}
                                </div>
                            </div>
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {editingCourse.Code || editingCourse.Category || "Course"}
                            </span>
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
                            placeholder="e.g. Annual revision, scholarship update..."
                            value={feeForm.notes}
                            onChange={(e) => setFeeForm((p) => ({ ...p, notes: e.target.value }))}
                        />

                        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-700">
                            <Button
                                type="button"
                                text="Cancel"
                                className="btn-light"
                                disabled={saving}
                                onClick={() => setEditingCourse(null)}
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

            {/* Fee Revision History Modal */}
            <Modal
                title={historyCourse ? `Fee History — ${historyCourse.Title}` : "Fee Change History"}
                activeModal={Boolean(historyCourse)}
                onClose={() => setHistoryCourse(null)}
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
