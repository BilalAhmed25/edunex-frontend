import React, { useState, useEffect } from "react";
import { get } from "@/lib/apiClient";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import DataTable from "@/components/ui/DataTable";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import SkeletonTable from "@/components/skeleton/Table";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "react-toastify";
import moment from "moment";
import ReportHeader from "@/components/ui/ReportHeader";
import ReportViewer from "@/components/ui/ReportViewer";

const GeneralLedger = () => {
    const [loading, setLoading] = useState(false);
    const [ledgerData, setLedgerData] = useState([]);
    const [isReportOpen, setIsReportOpen] = useState(false);
    const [dateRange, setDateRange] = useState({
        start: moment().startOf('month').format('YYYY-MM-DD'),
        end: moment().format('YYYY-MM-DD')
    });

    const fetchLedger = async () => {
        try {
            setLoading(true);
            const res = await get(`/finance/combined-ledger?startDate=${dateRange.start}&endDate=${dateRange.end}`);
            setLedgerData(res.data);
        } catch (err) {
            toast.error("Failed to generate ledger");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLedger();
    }, [dateRange]);

    const stats = {
        income: ledgerData.filter(i => i.Type === 'Income').reduce((a, c) => a + parseFloat(c.Amount), 0),
        expense: ledgerData.filter(i => i.Type === 'Expense').reduce((a, c) => a + parseFloat(c.Amount), 0),
    };
    stats.balance = stats.income - stats.expense;

    const columns = [
        {
            Header: "Transaction Date",
            accessor: "Date",
            Cell: ({ value }) => <span className="text-slate-700 dark:text-slate-200">{moment(value).format('DD MMM YYYY')}</span>
        },
        {
            Header: "Reference",
            accessor: "Reference",
            Cell: ({ value, row }) => (
                <div className="flex flex-col min-w-[190px]">
                    <span className="font-semibold text-primary-500 text-xs tracking-tighter whitespace-nowrap">#{value}</span>
                    <span className="text-xs text-slate-400 font-bold whitespace-nowrap">{row.original.Category}</span>
                </div>
            )
        },
        {
            Header: "Statement Memo",
            accessor: "Description",
            Cell: ({ value }) => <span className="text-xs text-slate-500 max-w-[400px] truncate block">{value}</span>
        },
        {
            Header: "Accounting Type",
            accessor: "Type",
            Cell: ({ value }) => (
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full w-fit ${value === 'Income' ? 'bg-green-50 dark:bg-green-500/10 text-success-600 dark:text-success-500' : 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-500'}`}>
                    <Icon icon={value === 'Income' ? 'ph:arrow-down-left-bold' : 'ph:arrow-up-right-bold'} className="w-3 h-3" />
                    <span className="text-xs font-semibold">{value === 'Income' ? 'Credit' : 'Debit'}</span>
                </div>
            )
        },
        {
            Header: "Amount (Rs.)",
            accessor: "Amount",
            Cell: ({ value, row }) => (
                <span className={`font-semibold text-sm ${row.original.Type === 'Income' ? 'text-success-600' : 'text-rose-600'}`}>
                    {row.original.Type === 'Income' ? '+' : '-'} {parseFloat(value).toLocaleString()}
                </span>
            )
        }
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:database-bold"
                title="General Ledger"
                description="Comprehensive financial record aggregating institutional collections and expenditures."
            />

            {/* Metrics Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Total Credit (Income)
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            Rs. {stats.income.toLocaleString()}
                        </h3>
                    </div>
                    <Icon icon="ph:trend-up-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-rose-300/70 dark:border-rose-500/35 bg-gradient-to-br from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Total Debit (Expense)
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            Rs. {stats.expense.toLocaleString()}
                        </h3>
                    </div>
                    <Icon icon="ph:trend-down-duotone" className="w-14 h-14 text-rose-600/80 dark:text-rose-400 shrink-0" />
                </div>

                <div
                    className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
                        stats.balance >= 0
                            ? "border-violet-300/70 dark:border-primary-500/35 bg-gradient-to-br from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F]"
                            : "border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F]"
                    }`}
                >
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Net Fiscal Balance
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            Rs. {stats.balance.toLocaleString()}
                        </h3>
                    </div>
                    <Icon
                        icon={stats.balance >= 0 ? "ph:wallet-duotone" : "ph:warning-circle-duotone"}
                        className={`w-14 h-14 shrink-0 ${
                            stats.balance >= 0
                                ? "text-primary-600/80 dark:text-primary-400"
                                : "text-amber-600/80 dark:text-amber-400"
                        }`}
                    />
                </div>
            </div>

            {/* Cardless Filter & Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="w-[175px]">
                        <Textinput
                            type="date"
                            label="Start Date"
                            value={dateRange.start}
                            onChange={(e) => setDateRange(p => ({ ...p, start: e.target.value }))}
                            icon="ph:calendar-blank-bold"
                        />
                    </div>
                    <div className="w-[175px]">
                        <Textinput
                            type="date"
                            label="End Date"
                            value={dateRange.end}
                            onChange={(e) => setDateRange(p => ({ ...p, end: e.target.value }))}
                            icon="ph:calendar-blank-bold"
                        />
                    </div>
                </div>
                <Button
                    text="Preview Audit Statement"
                    className="btn-primary h-[48px] px-5 whitespace-nowrap shrink-0"
                    icon="ph:file-pdf-bold"
                    onClick={() => setIsReportOpen(true)}
                />
            </div>

            {/* Table Card */}
            <Card className="border dark:border-[#2f3336]" bodyClass="p-0">
                {loading ? (
                    <SkeletonTable count={10} />
                ) : (
                    <DataTable
                        columns={columns}
                        data={ledgerData}
                        className="text-sm"
                    />
                )}
            </Card>

            {/* AUDIT STATEMENT REPORT VIEWER */}
            {isReportOpen && (
                <ReportViewer
                    title="Financial Audit Statement"
                    onClose={() => setIsReportOpen(false)}
                >
                    <div className="bg-white border px-4 w-[210mm] min-h-[297mm] text-slate-900 shadow-sm print:shadow-none">
                        <ReportHeader className="mb-4" />

                        <div className="flex justify-between items-end pb-2 mb-2">
                            <div>
                                <h4 className="text-xl font-semibold text-slate-900 leading-none mb-1">General Ledger Audit Statement</h4>
                                <p className="text-xs text-slate-500 font-bold">{moment(dateRange.start).format('DD MMM YYYY')} — {moment(dateRange.end).format('DD MMM YYYY')}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-slate-400 font-bold leading-none mb-0.5">Generated On</p>
                                <p className="text-xs font-semibold text-slate-700">{moment().format('DD MMM YYYY - hh:mm A')}</p>
                            </div>
                        </div>

                        {/* Summary Block in Report */}
                        <div className="grid grid-cols-3 border-y border-slate-200 py-2.5 mb-4 text-slate-800">
                            <div className="text-center border-r border-slate-200">
                                <p className="text-xs font-semibold text-slate-400">Total Credits</p>
                                <p className="text-lg font-semibold text-success-600">Rs. {stats.income.toLocaleString()}</p>
                            </div>
                            <div className="text-center border-r border-slate-200">
                                <p className="text-xs font-semibold text-slate-400">Total Debits</p>
                                <p className="text-lg font-semibold text-rose-600">Rs. {stats.expense.toLocaleString()}</p>
                            </div>
                            <div className="text-center">
                                <p className="text-xs font-semibold text-slate-400">Net Fiscal Balance</p>
                                <p className={`text-lg font-semibold ${stats.balance >= 0 ? "text-success-600" : "text-rose-600"}`}>Rs. {stats.balance.toLocaleString()}</p>
                            </div>
                        </div>

                        <div className="overflow-visible">
                            <table className="w-full text-left text-xs border-collapse border border-slate-300 text-slate-800">
                                <thead className="bg-slate-50 border-b border-slate-300">
                                    <tr className="text-slate-700 font-semibold text-xs">
                                        <th className="px-3 py-1.5 border border-slate-300">Date</th>
                                        <th className="px-3 py-1.5 border border-slate-300">Reference / Type</th>
                                        <th className="px-3 py-1.5 border border-slate-300">Statement Memo</th>
                                        <th className="px-3 py-1.5 border border-slate-300 text-right">Debit (Dr)</th>
                                        <th className="px-3 py-1.5 border border-slate-300 text-right">Credit (Cr)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {ledgerData.map((item, id) => (
                                        <tr key={id} className="border-b border-slate-200">
                                            <td className="px-3 py-1.5 border border-slate-300 whitespace-nowrap align-top">{moment(item.Date).format('DD MMM YYYY')}</td>
                                            <td className="px-3 py-1.5 border border-slate-300 align-top">
                                                <div className="font-semibold text-primary-600 text-xs">#{item.Reference}</div>
                                                <div className="text-xs font-semibold text-slate-400">{item.Category}</div>
                                            </td>
                                            <td className="px-3 py-1.5 border border-slate-300 text-slate-600 text-xs italic">{item.Description}</td>
                                            <td className="px-3 py-1.5 border border-slate-300 text-right font-semibold text-rose-600">
                                                {item.Type === 'Expense' ? `Rs. ${parseFloat(item.Amount).toLocaleString()}` : "—"}
                                            </td>
                                            <td className="px-3 py-1.5 border border-slate-300 text-right font-semibold text-success-600">
                                                {item.Type === 'Income' ? `Rs. ${parseFloat(item.Amount).toLocaleString()}` : "—"}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-slate-100 font-semibold">
                                        <td colSpan={3} className="px-3 py-1.5 border border-slate-300 text-right text-xs">Combined Totals</td>
                                        <td className="px-3 py-1.5 border border-slate-300 text-right text-xs text-rose-600">Rs. {stats.expense.toLocaleString()}</td>
                                        <td className="px-3 py-1.5 border border-slate-300 text-right text-xs text-success-600">Rs. {stats.income.toLocaleString()}</td>
                                    </tr>
                                    <tr className="bg-slate-200 font-semibold">
                                        <td colSpan={3} className="px-3 py-1.5 border border-slate-300 text-right text-xs">Audit Statement Net Balance</td>
                                        <td colSpan={2} className={`px-3 py-1.5 border border-slate-300 text-right text-base ${stats.balance >= 0 ? 'text-success-700' : 'text-rose-700'}`}>
                                            Rs. {stats.balance.toLocaleString()}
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

export default GeneralLedger;
