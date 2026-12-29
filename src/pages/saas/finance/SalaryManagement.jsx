import React, { useState, useEffect, useMemo } from "react";
import { get, post } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import { toast } from "react-toastify";
import moment from "moment";

const parseHistory = (raw) => {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const SalaryManagement = () => {
    const [staffList, setStaffList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState("all");
    const [departmentFilter, setDepartmentFilter] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    // Update Salary Modal
    const [updateModalOpen, setUpdateModalOpen] = useState(false);
    const [targetStaff, setTargetStaff] = useState(null);
    const [salaryForm, setSalaryForm] = useState({ amount: "", notes: "" });
    const [saving, setSaving] = useState(false);

    // History Modal
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [historyStaff, setHistoryStaff] = useState(null);
    const [historyRows, setHistoryRows] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    const fetchStaff = async () => {
        try {
            setLoading(true);
            const res = await get("/users/staff");
            setStaffList(Array.isArray(res?.data) ? res.data : []);
        } catch (err) {
            toast.error("Failed to load staff salary records");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStaff();
    }, []);

    const departmentOptions = useMemo(() => {
        const set = new Set(
            staffList.map((s) => String(s.Department || "").trim()).filter(Boolean)
        );
        return [
            { value: "", label: "All Departments" },
            ...Array.from(set)
                .sort((a, b) => a.localeCompare(b))
                .map((d) => ({ value: d, label: d })),
        ];
    }, [staffList]);

    const statusOptions = [
        { value: "all", label: "All Employees" },
        { value: "Active", label: "Active" },
        { value: "Left", label: "Left" },
        { value: "Terminated", label: "Terminated" },
    ];

    const summary = useMemo(() => {
        let activeCount = 0;
        let lockedCount = 0;
        let monthlyBudget = 0;
        let totalRevisions = 0;

        staffList.forEach((s) => {
            const empStatus = s.EmploymentStatus || "Active";
            const isLocked = empStatus === "Left" || empStatus === "Terminated";
            if (isLocked) {
                lockedCount += 1;
            } else {
                activeCount += 1;
                monthlyBudget += Number(s.Salary || 0);
            }
            totalRevisions += parseHistory(s.SalaryHistory).length;
        });

        return { activeCount, lockedCount, monthlyBudget, totalRevisions };
    }, [staffList]);

    const filteredStaff = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return staffList.filter((s) => {
            const empStatus = s.EmploymentStatus || "Active";
            if (statusFilter !== "all" && empStatus !== statusFilter) return false;
            if (departmentFilter && String(s.Department || "").trim() !== departmentFilter) return false;
            if (q) {
                const fullName = `${s.FirstName || ""} ${s.LastName || ""}`.toLowerCase();
                const empId = String(s.EmployeeID || "").toLowerCase();
                const desig = String(s.Designation || "").toLowerCase();
                const dept = String(s.Department || "").toLowerCase();
                if (!fullName.includes(q) && !empId.includes(q) && !desig.includes(q) && !dept.includes(q)) {
                    return false;
                }
            }
            return true;
        });
    }, [staffList, statusFilter, departmentFilter, searchQuery]);

    const openUpdateModal = (staff) => {
        const empStatus = staff.EmploymentStatus || "Active";
        if (empStatus === "Left" || empStatus === "Terminated") {
            toast.warning(`Salary cannot be modified because ${staff.FirstName} is marked as ${empStatus}.`);
            return;
        }
        setTargetStaff(staff);
        setSalaryForm({
            amount: staff.Salary !== null && staff.Salary !== undefined ? String(Number(staff.Salary)) : "",
            notes: "",
        });
        setUpdateModalOpen(true);
    };

    const handleSaveSalary = async (e) => {
        e.preventDefault();
        if (!targetStaff) return;
        const amt = Number(salaryForm.amount);
        if (!Number.isFinite(amt) || amt < 0) {
            return toast.warning("Please enter a valid salary amount");
        }
        try {
            setSaving(true);
            await post("/users/staff/salaries", {
                staffID: targetStaff.ID,
                amount: amt,
                notes: salaryForm.notes.trim() || "Salary revision",
            });
            toast.success(`Salary updated for ${targetStaff.FirstName} ${targetStaff.LastName || ""}`.trim());
            setUpdateModalOpen(false);
            setTargetStaff(null);
            setSalaryForm({ amount: "", notes: "" });
            fetchStaff();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to update salary");
        } finally {
            setSaving(false);
        }
    };

    const openHistoryModal = async (staff) => {
        setHistoryStaff(staff);
        setHistoryRows([]);
        setHistoryModalOpen(true);
        try {
            setHistoryLoading(true);
            const res = await get(`/users/staff/salaries/${staff.ID}`);
            setHistoryRows(Array.isArray(res?.data) ? res.data : []);
        } catch {
            toast.error("Failed to load salary history");
        } finally {
            setHistoryLoading(false);
        }
    };

    const statsCards = [
        {
            label: "Active Staff",
            value: summary.activeCount,
            icon: "ph:users-three-duotone",
            cardClass: "border-emerald-300/70 dark:border-emerald-500/35 from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F]",
            iconClass: "text-emerald-600/80 dark:text-emerald-400",
        },
        {
            label: "Monthly Salary Budget",
            value: `PKR ${summary.monthlyBudget.toLocaleString()}`,
            icon: "ph:wallet-duotone",
            cardClass: "border-violet-300/70 dark:border-primary-500/35 from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F]",
            iconClass: "text-primary-600/80 dark:text-primary-400",
        },
        {
            label: "Salary Revisions",
            value: summary.totalRevisions,
            icon: "ph:clock-counter-clockwise-duotone",
            cardClass: "border-amber-300/70 dark:border-amber-500/35 from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F]",
            iconClass: "text-amber-600/80 dark:text-amber-400",
        },
        {
            label: "Left / Terminated (Locked)",
            value: summary.lockedCount,
            icon: "ph:lock-simple-duotone",
            cardClass: "border-rose-300/70 dark:border-rose-500/35 from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F]",
            iconClass: "text-rose-600/80 dark:text-rose-400",
        },
    ];

    return (
        <div className="space-y-6 animate-fade-in">
            <PageHeader
                icon="ph:money-duotone"
                title="Salary Management"
                description="Manage staff salaries, record increments, and review salary revision logs. Salaries of Left or Terminated staff are locked."
            />

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {statsCards.map((card) => (
                    <div
                        key={card.label}
                        className={`rounded-2xl bg-gradient-to-br border p-4 flex items-start justify-between gap-3 ${card.cardClass}`}
                    >
                        <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                                {card.label}
                            </div>
                            <div className="text-2xl xl:text-3xl font-bold text-slate-900 dark:text-white mt-1 leading-none tabular-nums truncate">
                                {loading ? "—" : card.value}
                            </div>
                        </div>
                        <Icon icon={card.icon} className={`w-14 h-14 shrink-0 ${card.iconClass}`} />
                    </div>
                ))}
            </div>

            {/* Filters Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="w-full lg:w-[210px] shrink-0">
                    <Select
                        label="Employment Status"
                        icon="ph:funnel-bold"
                        options={statusOptions}
                        value={statusOptions.find((o) => o.value === statusFilter) || statusOptions[0]}
                        onChange={(opt) => setStatusFilter(opt?.value || "all")}
                    />
                </div>
                <div className="w-full lg:w-[220px] shrink-0">
                    <Select
                        label="Department"
                        icon="ph:buildings-bold"
                        options={departmentOptions}
                        value={departmentOptions.find((o) => o.value === departmentFilter) || departmentOptions[0]}
                        onChange={(opt) => setDepartmentFilter(opt?.value || "")}
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <Textinput
                        label="Search by name, employee ID, or designation"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        icon="ph:magnifying-glass-bold"
                    />
                </div>
            </div>

            {/* Staff Salary Table */}
            <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden shadow-sm">
                {loading ? (
                    <div className="p-4">
                        <SkeletonTable count={7} />
                    </div>
                ) : filteredStaff.length === 0 ? (
                    <div className="p-12 text-center">
                        <Icon icon="ph:users-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                        <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                            No Staff Records Found
                        </h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                            Try adjusting your search or filter criteria.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[880px]">
                            <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800">
                                <tr>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Employee</th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Department</th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Employment Status</th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">Current Salary</th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Last Updated</th>
                                    <th className="p-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {filteredStaff.map((s) => {
                                    const fullName = `${s.FirstName || ""} ${s.LastName || ""}`.trim();
                                    const empStatus = s.EmploymentStatus || "Active";
                                    const isLocked = empStatus === "Left" || empStatus === "Terminated";
                                    const hist = parseHistory(s.SalaryHistory);
                                    const lastChange = hist[0]?.ChangeDate || null;

                                    return (
                                        <tr
                                            key={s.ID}
                                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                                        >
                                            <td className="p-4">
                                                <div className="flex items-center gap-3 min-w-[200px]">
                                                    <div className="h-10 w-10 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400 overflow-hidden flex items-center justify-center font-bold text-sm shrink-0">
                                                        {s.Photo ? (
                                                            <img src={s.Photo} alt={fullName} className="h-full w-full object-cover" />
                                                        ) : (
                                                            <span>{(s.FirstName || "S")[0]}</span>
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                            {fullName}
                                                        </div>
                                                        <div className="text-xs text-slate-400 truncate">
                                                            {s.Designation || s.RoleName || "Staff"}
                                                            {s.EmployeeID ? ` · ${s.EmployeeID}` : ""}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <Badge
                                                    label={s.Department || "General"}
                                                    className="badge-soft-slate font-medium text-xs tracking-normal"
                                                />
                                            </td>
                                            <td className="p-4">
                                                <div className="flex flex-col items-start gap-1">
                                                    <Badge
                                                        label={empStatus}
                                                        className={`text-xs font-semibold tracking-normal ${
                                                            empStatus === "Active"
                                                                ? "badge-soft-success"
                                                                : empStatus === "Left"
                                                                    ? "badge-soft-warning"
                                                                    : "badge-soft-danger"
                                                        }`}
                                                    />
                                                    {isLocked && s.EmploymentStatusDate && (
                                                        <span
                                                            className="text-[11px] text-slate-400 max-w-[180px] truncate"
                                                            title={s.EmploymentStatusReason || ""}
                                                        >
                                                            {moment(s.EmploymentStatusDate).format("DD MMM YYYY")}
                                                            {s.EmploymentStatusReason ? ` · ${s.EmploymentStatusReason}` : ""}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="p-4 text-right whitespace-nowrap">
                                                <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                                                    PKR {Number(s.Salary || 0).toLocaleString()}
                                                </span>
                                            </td>
                                            <td className="p-4 whitespace-nowrap">
                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                    {lastChange ? moment(lastChange).format("DD MMM YYYY") : "—"}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center justify-end gap-2">
                                                    {isLocked ? (
                                                        <span
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed"
                                                            title={`Salary locked — employee is marked as ${empStatus}`}
                                                        >
                                                            <Icon icon="ph:lock-simple-bold" className="w-3.5 h-3.5" />
                                                            Locked
                                                        </span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => openUpdateModal(s)}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500 hover:text-white transition-colors"
                                                        >
                                                            <Icon icon="ph:pencil-simple-line-bold" className="w-3.5 h-3.5" />
                                                            Update Salary
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => openHistoryModal(s)}
                                                        className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-primary-600 hover:border-primary-300 transition-colors"
                                                        title="View Salary History"
                                                    >
                                                        <Icon icon="ph:clock-counter-clockwise-bold" className="w-4 h-4" />
                                                    </button>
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

            {/* Update Salary Modal */}
            <Modal
                title={targetStaff ? `Update Salary — ${targetStaff.FirstName} ${targetStaff.LastName || ""}`.trim() : "Update Salary"}
                activeModal={updateModalOpen}
                onClose={() => setUpdateModalOpen(false)}
                className="max-w-lg"
            >
                {targetStaff && (
                    <form onSubmit={handleSaveSalary} className="space-y-4">
                        <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700">
                            <div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">Current Base Salary</div>
                                <div className="text-lg font-bold text-slate-900 dark:text-white">
                                    PKR {Number(targetStaff.Salary || 0).toLocaleString()}
                                </div>
                            </div>
                            <Badge label={targetStaff.Department || "General"} className="badge-soft-slate tracking-normal" />
                        </div>

                        <Textinput
                            type="number"
                            label="New Salary Amount (PKR) *"
                            placeholder="e.g. 55000"
                            icon="ph:money-bold"
                            value={salaryForm.amount}
                            onChange={(e) => setSalaryForm((p) => ({ ...p, amount: e.target.value }))}
                            required
                        />

                        <div className="w-full">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                                Revision Notes / Reason
                            </label>
                            <textarea
                                rows={3}
                                placeholder="e.g. Annual increment, promotion adjustment..."
                                value={salaryForm.notes}
                                onChange={(e) => setSalaryForm((p) => ({ ...p, notes: e.target.value }))}
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111111] px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
                            />
                        </div>

                        <div className="flex justify-end gap-2.5 pt-2">
                            <Button
                                type="button"
                                text="Cancel"
                                className="btn-light"
                                onClick={() => setUpdateModalOpen(false)}
                            />
                            <Button
                                type="submit"
                                text={saving ? "Updating..." : "Confirm Salary Update"}
                                className="btn-primary"
                                isLoading={saving}
                                disabled={saving}
                            />
                        </div>
                    </form>
                )}
            </Modal>

            {/* Read-only Salary History Modal */}
            <Modal
                title={historyStaff ? `Salary History — ${historyStaff.FirstName} ${historyStaff.LastName || ""}`.trim() : "Salary History"}
                activeModal={historyModalOpen}
                onClose={() => setHistoryModalOpen(false)}
                className="max-w-xl"
            >
                <div className="space-y-4 py-1">
                    {historyStaff && (
                        <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700">
                            <div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">Current Salary</div>
                                <div className="text-xl font-bold text-slate-900 dark:text-white">
                                    PKR {Number(historyStaff.Salary || 0).toLocaleString()}
                                </div>
                            </div>
                            <Badge
                                label={historyStaff.EmploymentStatus || "Active"}
                                className={`tracking-normal font-semibold ${
                                    (historyStaff.EmploymentStatus || "Active") === "Active"
                                        ? "badge-soft-success"
                                        : (historyStaff.EmploymentStatus || "Active") === "Left"
                                            ? "badge-soft-warning"
                                            : "badge-soft-danger"
                                }`}
                            />
                        </div>
                    )}

                    <div className="max-h-72 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                        {historyLoading ? (
                            <div className="py-8 text-center text-xs text-slate-400">Loading history...</div>
                        ) : historyRows.length === 0 ? (
                            <div className="text-center py-8 border-2 border-dashed dark:border-slate-800 rounded-xl opacity-50 text-xs">
                                No salary updates recorded yet.
                            </div>
                        ) : (
                            historyRows.map((h, i) => (
                                <div
                                    key={i}
                                    className="flex justify-between items-center p-3 rounded-xl border border-slate-200/80 dark:border-[#2f3336] bg-white dark:bg-[#16181c]"
                                >
                                    <div>
                                        <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                            PKR {Number(h.Amount || 0).toLocaleString()}
                                            {h.PreviousAmount !== undefined && (
                                                <span className="text-xs font-normal text-slate-400 ml-2">
                                                    (was PKR {Number(h.PreviousAmount || 0).toLocaleString()})
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-xs text-slate-400 mt-0.5">
                                            {moment(h.ChangeDate).format("DD MMM YYYY, hh:mm A")}
                                        </div>
                                    </div>
                                    <div className="text-xs text-slate-500 italic max-w-[220px] text-right truncate" title={h.Notes || ""}>
                                        {h.Notes || "Salary update"}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default SalaryManagement;
