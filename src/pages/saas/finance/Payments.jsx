import React, { useState, useEffect } from "react";
import { get, post, del } from "@/lib/apiClient";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import SkeletonTable from "@/components/skeleton/Table";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "react-toastify";
import moment from "moment";
import ReportHeader from "@/components/ui/ReportHeader";
import ReportViewer from "@/components/ui/ReportViewer";

const Payments = () => {
    const [loading, setLoading] = useState(false);
    const [expenses, setExpenses] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isReportOpen, setIsReportOpen] = useState(false);

    const [dateRange, setDateRange] = useState({
        start: moment().startOf('month').format('YYYY-MM-DD'),
        end: moment().format('YYYY-MM-DD')
    });

    const [formData, setFormData] = useState({
        date: moment().format('YYYY-MM-DD'),
        category: "",
        description: "",
        amount: ""
    });

    const categories = [
        { value: "Salaries", label: "Staff Salaries" },
        { value: "Utilities", label: "Utilities (Electricity, Water)" },
        { value: "Maintenance", label: "Maintenance & Repairs" },
        { value: "Supplies", label: "Office & School Supplies" },
        { value: "Rent", label: "Rent / Lease" },
        { value: "Marketing", label: "Marketing & Advertising" },
        { value: "Other", label: "Other Expenses" }
    ];

    const fetchExpenses = async () => {
        try {
            setLoading(true);
            const res = await get(`/finance/expenses?startDate=${dateRange.start}&endDate=${dateRange.end}`);
            setExpenses(res.data);
        } catch (err) {
            toast.error("Failed to load records");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExpenses();
    }, [dateRange]);

    const handleAddExpense = async (e) => {
        e.preventDefault();
        try {
            await post('/finance/expenses', formData);
            toast.success("Expense recorded successfully");
            setIsModalOpen(false);
            setFormData({
                date: moment().format('YYYY-MM-DD'),
                category: "",
                description: "",
                amount: ""
            });
            fetchExpenses();
        } catch (err) {
            toast.error("Failed to record expense");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this record?")) return;
        try {
            await del(`/finance/expenses/${id}`);
            toast.success("Record deleted");
            fetchExpenses();
        } catch (err) {
            toast.error("Delete failed");
        }
    };

    const columns = [
        {
            Header: "Date",
            accessor: "ExpenseDate",
            Cell: ({ value }) => (
                <div className="flex flex-col">
                    <span className="font-bold text-slate-700 dark:text-slate-200 text-xs">{moment(value).format('DD MMM YYYY')}</span>
                    <span className="text-xs text-slate-400 font-bold mt-1">Log: {moment(value).fromNow()}</span>
                </div>
            )
        },
        {
            Header: "Classification",
            accessor: "Category",
            Cell: ({ value }) => (
                <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                        <Icon icon="ph:tag-bold" className="w-3 h-3" />
                    </div>
                    <span className="font-semibold text-xs text-slate-800 dark:text-slate-100">{value}</span>
                </div>
            )
        },
        {
            Header: "Item Description",
            accessor: "Description",
            Cell: ({ value }) => <span className="text-xs text-slate-500 italic max-w-[300px] truncate block">{value || "No description provided"}</span>
        },
        {
            Header: "Authorized By",
            Cell: ({ row }) => {
                const name = row.original.FirstName ? `${row.original.FirstName} ${row.original.LastName}` : "System Admin";
                return (
                    <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                            {row.original.Photo ? (
                                <img src={row.original.Photo} alt={name} className="h-full w-full object-cover" />
                            ) : (
                                <Icon icon="ph:user-bold" className="w-3.5 h-3.5" />
                            )}
                        </div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{name}</span>
                    </div>
                );
            }
        },
        {
            Header: "Financial Outflow",
            accessor: "Amount",
            Cell: ({ value }) => <span className="font-semibold text-rose-500 text-sm">Rs. {parseFloat(value).toLocaleString()}</span>
        },
        {
            Header: "Actions",
            Cell: ({ row }) => (
                <button
                    onClick={() => handleDelete(row.original.ID)}
                    className="h-8 w-8 text-slate-400 hover:text-rose-500 transition-colors"
                >
                    <Icon icon="ph:trash-bold" className="w-4 h-4" />
                </button>
            )
        }
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:hand-coins-bold"
                title="Expense Management"
                description="Monitor institutional expenditures, authorize staff reimbursements, and manage operational outflows."
            />

            {/* Cardless Filter & Action Bar */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 w-full xl:w-auto">
                    <div className="flex-1 min-w-[140px] sm:flex-none sm:w-[175px]">
                        <Textinput
                            type="date"
                            value={dateRange.start}
                            onChange={(e) => setDateRange(p => ({ ...p, start: e.target.value }))}
                            label="Start Date"
                            icon="ph:calendar-blank-bold"
                        />
                    </div>
                    <div className="flex-1 min-w-[140px] sm:flex-none sm:w-[175px]">
                        <Textinput
                            type="date"
                            value={dateRange.end}
                            onChange={(e) => setDateRange(p => ({ ...p, end: e.target.value }))}
                            label="End Date"
                            icon="ph:calendar-blank-bold"
                        />
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between xl:justify-end gap-3 w-full xl:w-auto">
                    <div className="flex items-center justify-between sm:block text-left xl:text-right px-3.5 py-2.5 sm:p-0 rounded-xl sm:rounded-none bg-white dark:bg-[#111111] sm:bg-transparent sm:dark:bg-transparent border border-slate-200/80 dark:border-[#2f3336] sm:border-0 sm:mr-1">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 sm:block whitespace-nowrap">
                            Verified Total Outflow
                        </span>
                        <span className="text-base font-bold text-rose-500 whitespace-nowrap tabular-nums">
                            Rs. {expenses.reduce((acc, curr) => acc + parseFloat(curr.Amount), 0).toLocaleString()}
                        </span>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto shrink-0">
                        <Button
                            text="Expense Audit Report"
                            className="btn-light h-[48px] px-4 w-full sm:w-auto justify-center whitespace-nowrap border-dashed shrink-0"
                            icon="ph:file-pdf-bold"
                            onClick={() => setIsReportOpen(true)}
                        />
                        <Button
                            text="Record New Expense"
                            className="btn-primary h-[48px] pl-5 pr-5 w-full sm:w-auto justify-center whitespace-nowrap shrink-0"
                            icon="ph:plus-circle-bold"
                            onClick={() => setIsModalOpen(true)}
                        />
                    </div>
                </div>
            </div>

            <Card className="border dark:border-[#2f3336]" bodyClass="p-0">
                {loading ? (
                    <SkeletonTable count={10} />
                ) : (
                    <DataTable
                        columns={columns}
                        data={expenses}
                        className="text-sm"
                    />
                )}
            </Card>

            {/* ADD EXPENSE MODAL */}
            <Modal
                title="Log Operational Expenditure"
                activeModal={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                className="max-w-xl"
            >
                <form onSubmit={handleAddExpense} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <Textinput
                            label="Transaction Date"
                            type="date"
                            value={formData.date}
                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            required
                            icon="ph:calendar-bold"
                        />
                        <Select
                            label="Expense Category"
                            options={categories}
                            value={categories.find(c => c.value === formData.category)}
                            onChange={(val) => setFormData({ ...formData, category: val.value })}
                            required
                            icon="ph:tag-bold"
                        />
                    </div>
                    <Textinput
                        label="Amount (Rs.)"
                        type="number"
                        placeholder="Enter expenditure amount..."
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        required
                        icon="ph:bank-bold"
                    />
                    <Textinput
                        label="Purpose / Memo"
                        placeholder="Detail the reason for this expenditure..."
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        icon="ph:note-pencil-bold"
                    />
                    <div className="pt-4 flex gap-3">
                        <Button
                            text="Discard"
                            className="btn-light flex-1 py-3 font-bold text-xs rounded-xl"
                            onClick={() => setIsModalOpen(false)}
                        />
                        <Button
                            text="Authorize Log"
                            type="submit"
                            className="btn-primary flex-1 py-3 font-bold text-xs rounded-xl shadow-lg shadow-primary-500/10"
                        />
                    </div>
                </form>
            </Modal>

            {/* EXPENSE AUDIT REPORT VIEWER */}
            {isReportOpen && (
                <ReportViewer
                    title="Expense Audit Report"
                    onClose={() => setIsReportOpen(false)}
                >
                    <div className="bg-white border px-4 w-[210mm] min-h-[297mm] text-slate-900 shadow-sm print:shadow-none">
                        <ReportHeader className="mb-4" />

                        <div className="flex justify-between items-end pb-2 mb-3">
                            <div>
                                <h4 className="text-xl font-semibold text-slate-900 leading-none mb-1">Operational Expenditure Ledger</h4>
                                <p className="text-xs text-slate-500 font-bold">{moment(dateRange.start).format('DD MMM YYYY')} — {moment(dateRange.end).format('DD MMM YYYY')}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-slate-400 font-bold leading-none mb-0.5">Generated On</p>
                                <p className="text-xs font-semibold text-slate-700">{moment().format('DD MMM YYYY - hh:mm A')}</p>
                            </div>
                        </div>

                        <div className="overflow-visible">
                            <table className="w-full text-left text-xs border-collapse border border-slate-300 text-slate-800">
                                <thead className="bg-slate-50 border-b border-slate-300">
                                    <tr className="text-slate-700 font-semibold text-xs">
                                        <th className="px-3 py-1.5 border border-slate-300">Date</th>
                                        <th className="px-3 py-1.5 border border-slate-300">Classification</th>
                                        <th className="px-3 py-1.5 border border-slate-300">Description / Memo</th>
                                        <th className="px-3 py-1.5 border border-slate-300">Authorized By</th>
                                        <th className="px-3 py-1.5 border border-slate-300 text-right">Amount (Rs.)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {expenses.map((item, id) => (
                                        <tr key={id} className="border-b border-slate-200">
                                            <td className="px-3 py-1.5 border border-slate-300 whitespace-nowrap">{moment(item.ExpenseDate).format('DD MMM YYYY')}</td>
                                            <td className="px-3 py-1.5 border border-slate-300 font-bold text-xs">{item.Category}</td>
                                            <td className="px-3 py-1.5 border border-slate-300 italic text-slate-600 line-clamp-2">{item.Description || "—"}</td>
                                            <td className="px-3 py-1.5 border border-slate-300">{item.FirstName ? `${item.FirstName} ${item.LastName}` : "System Admin"}</td>
                                            <td className="px-3 py-1.5 border border-slate-300 text-right font-semibold text-slate-900">
                                                Rs. {parseFloat(item.Amount).toLocaleString()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-slate-100 font-semibold">
                                        <td colSpan={4} className="px-3 py-1.5 border border-slate-300 text-right text-xs">Total Operational Outflow</td>
                                        <td className="px-3 py-1.5 border border-slate-300 text-right text-lg text-rose-600 italic">
                                            Rs. {expenses.reduce((acc, curr) => acc + parseFloat(curr.Amount), 0).toLocaleString()}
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

export default Payments;
