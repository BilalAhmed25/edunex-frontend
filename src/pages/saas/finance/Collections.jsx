import React, { useState, useEffect } from "react";
import { get, put } from "@/lib/apiClient";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Badge from "@/components/ui/Badge";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import SkeletonTable from "@/components/skeleton/Table";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "react-toastify";
import moment from "moment";
import ReportHeader from "@/components/ui/ReportHeader";
import FeeVoucher from "@/components/finance/FeeVoucher";
import ReportViewer from "@/components/ui/ReportViewer";

const Collections = () => {
    const [loading, setLoading] = useState(false);
    const [vouchers, setVouchers] = useState([]);
    const [ledgerData, setLedgerData] = useState([]);
    const [isLedgerOpen, setIsLedgerOpen] = useState(false);
    const [ledgerLoading, setLedgerLoading] = useState(false);
    const [dateRange, setDateRange] = useState({
        start: moment().startOf('month').format('YYYY-MM-DD'),
        end: moment().format('YYYY-MM-DD')
    });

    const [activeVoucher, setActiveVoucher] = useState(null);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [fetchingId, setFetchingId] = useState(null);

    const fetchVouchers = async () => {
        try {
            setLoading(true);
            const res = await get(`/finance/vouchers?startDate=${dateRange.start}&endDate=${dateRange.end}`);
            setVouchers(res.data);
        } catch (err) {
            toast.error("Failed to load collection records");
        } finally {
            setLoading(false);
        }
    };

    const fetchLedger = async () => {
        try {
            setLedgerLoading(true);
            const res = await get(`/finance/ledger?startDate=${dateRange.start}&endDate=${dateRange.end}`);
            setLedgerData(res.data);
            setIsLedgerOpen(true);
        } catch (err) {
            toast.error("Failed to generate ledger");
        } finally {
            setLedgerLoading(false);
        }
    };

    useEffect(() => {
        fetchVouchers();
    }, [dateRange]);

    const handleUpdateStatus = async (id, status) => {
        try {
            await put(`/finance/vouchers/${id}/status`, { status });
            toast.success(`Voucher marked as ${status}`);
            fetchVouchers();
        } catch (err) {
            toast.error("Failed to update status");
        }
    };

    const columns = [
        {
            Header: "Voucher & Date",
            accessor: "VoucherNumber",
            Cell: ({ value, row }) => (
                <div className="flex flex-col">
                    <span className="font-semibold text-primary-600 dark:text-primary-400 text-xs">{value}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {moment(row.original.CreatedAt).format('DD MMM YYYY')} &bull; {moment(row.original.CreatedAt).format('hh:mm A')}
                    </span>
                </div>
            )
        },
        {
            Header: "Student Identity",
            Cell: ({ row }) => (
                <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                        {row.original.Photo ? (
                            <img src={row.original.Photo} alt={`${row.original.FirstName} ${row.original.LastName}`} className="h-full w-full object-cover" />
                        ) : (
                            <Icon icon="ph:user-bold" className="w-4 h-4" />
                        )}
                    </div>
                    <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-800 dark:text-slate-100 leading-tight">
                            {row.original.FirstName} {row.original.LastName}
                        </div>
                        {row.original.FatherName && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {row.original.FatherName}
                            </div>
                        )}
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                            GR #: <span className="font-semibold text-slate-700 dark:text-slate-200">{row.original.AdmissionNumber || row.original.StudentID}</span>
                            <span className="mx-1.5 text-slate-300 dark:text-slate-600">&bull;</span>
                            <span>{row.original.ClassName || "Course Only"}</span>
                        </div>
                    </div>
                </div>
            )
        },
        {
            Header: "Fiscal Summary",
            accessor: "Status",
            Cell: ({ value, row }) => {
                const spotDisc = parseFloat(row.original.SpotDiscount || 0);
                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 group">
                            <Badge
                                label={`Rs. ${parseFloat(row.original.PayableAmount || 0).toLocaleString()} ${value}`}
                                className={`px-3 py-1 rounded tracking-normal font-semibold ${value === 'Paid' ? 'badge-soft-success border-success-200' :
                                    value === 'Pending' ? 'badge-soft-warning border-warning-200' : 'badge-soft-danger border-danger-200'
                                    }`}
                            />
                            <div className="flex items-center bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 p-0.5 rounded-lg gap-0.5">
                                <button onClick={() => handleUpdateStatus(row.original.ID, 'Paid')} title="Mark Paid" className={`p-1.5 rounded ${value === 'Paid' ? 'text-success-500 bg-white shadow-sm' : 'text-slate-400 hover:text-success-500'}`}><Icon icon="ph:check-circle-bold" className="w-4 h-4" /></button>
                                <button onClick={() => handleUpdateStatus(row.original.ID, 'Pending')} title="Mark Pending" className={`p-1.5 rounded ${value === 'Pending' ? 'text-warning-500 bg-white shadow-sm' : 'text-slate-400 hover:text-warning-500'}`}><Icon icon="ph:clock-bold" className="w-4 h-4" /></button>
                                <button onClick={() => handleUpdateStatus(row.original.ID, 'Cancelled')} title="Cancel Voucher" className={`p-1.5 rounded ${value === 'Cancelled' ? 'text-danger-500 bg-white shadow-sm' : 'text-slate-400 hover:text-danger-500'}`}><Icon icon="ph:prohibit-bold" className="w-4 h-4" /></button>
                            </div>
                        </div>
                        {spotDisc > 0 && (
                            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 leading-tight">
                                Spot Discount: -Rs. {spotDisc.toLocaleString()}
                                {row.original.DiscountReason ? ` • ${row.original.DiscountReason}` : ""}
                            </div>
                        )}
                    </div>
                );
            }
        },
        {
            Header: "Actions",
            Cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <button
                        className="h-9 w-9 bg-slate-100 hover:bg-primary-500 dark:bg-slate-800 hover:text-white transition-all rounded-lg flex items-center justify-center text-slate-500"
                        onClick={async () => {
                            setFetchingId(row.original.ID);
                            try {
                                const res = await get(`/finance/vouchers/${row.original.ID}`);
                                setActiveVoucher(res.data);
                                setIsPreviewOpen(true);
                            } catch (err) {
                                toast.error("Could not retrieve voucher");
                            } finally {
                                setFetchingId(null);
                            }
                        }}
                        disabled={fetchingId === row.original.ID}
                        title="Print Voucher"
                    >
                        {fetchingId === row.original.ID ? (
                            <Icon icon="ph:spinner-gap-bold" className="w-5 h-5" />
                        ) : (
                            <Icon icon="ph:printer-bold" className="w-5 h-5" />
                        )}
                    </button>
                </div>
            )
        }
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:archive-bold"
                title="Voucher History"
                description="View and manage generated student fee vouchers and transaction logs."
            />

            {/* Cardless Filter & Action Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
                    <div className="flex-1 min-w-[140px] sm:flex-none sm:w-[175px]">
                        <Textinput
                            type="date"
                            label="Start Date"
                            value={dateRange.start}
                            onChange={(e) => setDateRange(p => ({ ...p, start: e.target.value }))}
                            icon="ph:calendar-blank-bold"
                        />
                    </div>
                    <div className="flex-1 min-w-[140px] sm:flex-none sm:w-[175px]">
                        <Textinput
                            type="date"
                            label="End Date"
                            value={dateRange.end}
                            onChange={(e) => setDateRange(p => ({ ...p, end: e.target.value }))}
                            icon="ph:calendar-blank-bold"
                        />
                    </div>
                    <Button
                        title="Refresh"
                        className="btn-light h-[48px] w-[48px] p-0 hidden sm:flex items-center justify-center shrink-0"
                        onClick={fetchVouchers}
                        icon="ph:arrows-clockwise-bold"
                    />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between lg:justify-end gap-3 w-full lg:w-auto">
                    <div className="flex items-center justify-between sm:block text-left lg:text-right px-3.5 py-2.5 sm:p-0 rounded-xl sm:rounded-none bg-white dark:bg-[#111111] sm:bg-transparent sm:dark:bg-transparent border border-slate-200/80 dark:border-[#2f3336] sm:border-0">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 sm:block whitespace-nowrap">
                            Total Collection Logged
                        </span>
                        <span className="text-base font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap tabular-nums">
                            Rs. {vouchers.reduce((acc, curr) => acc + (curr.Status === 'Paid' ? parseFloat(curr.PayableAmount) : 0), 0).toLocaleString()}
                        </span>
                    </div>
                    <div className="flex items-center gap-2.5 w-full sm:w-auto">
                        <Button
                            title="Refresh"
                            className="btn-light h-[48px] w-[48px] p-0 flex sm:hidden items-center justify-center shrink-0"
                            onClick={fetchVouchers}
                            icon="ph:arrows-clockwise-bold"
                        />
                        <Button
                            text={ledgerLoading ? "Please wait..." : "Collection Ledger"}
                            className="btn-primary h-[48px] pl-5 pr-5 flex-1 sm:flex-none justify-center whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                            icon={ledgerLoading ? "ph:spinner-gap-bold animate-spin" : "ph:file-text-bold"}
                            onClick={fetchLedger}
                            disabled={ledgerLoading}
                        />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
                <Card className="border dark:border-[#2f3336]" bodyClass="p-0">
                    {loading ? (
                        <SkeletonTable count={10} />
                    ) : (
                        <DataTable
                            columns={columns}
                            data={vouchers}
                            className="text-sm"
                        />
                    )}
                </Card>
            </div>

            {/* LEDGER REPORT VIEWER */}
            {isLedgerOpen && (
                <ReportViewer
                    title="Collection Ledger Report"
                    onClose={() => setIsLedgerOpen(false)}
                >
                    <div className="bg-white border px-4 pb-6 w-[210mm] min-h-[297mm] text-slate-900 shadow-sm print:shadow-none flex flex-col justify-between">
                        <div>
                            <ReportHeader className="mb-4" />

                        <div className="flex justify-between items-end pb-2 mb-3">
                            <div>
                                <h4 className="text-xl font-semibold text-slate-900 leading-none mb-1">Financial Audit Ledger</h4>
                                <p className="text-xs text-slate-500 font-bold">{moment(dateRange.start).format('DD MMM YYYY')} — {moment(dateRange.end).format('DD MMM YYYY')}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-slate-400 font-bold leading-none mb-0.5">Generated On</p>
                                <p className="text-xs font-semibold text-slate-700">{moment().format('DD MMM YYYY - hh:mm A')}</p>
                            </div>
                        </div>

                        <div className="overflow-visible">
                            {(() => {
                                const uniqueVouchers = [];
                                const seen = new Set();
                                ledgerData.forEach((row) => {
                                    if (!seen.has(row.VoucherNumber)) {
                                        seen.add(row.VoucherNumber);
                                        uniqueVouchers.push(row);
                                    }
                                });
                                const activeVouchers = uniqueVouchers.filter(
                                    (v) => String(v.Status || '').toLowerCase() !== 'cancelled'
                                );
                                const grandConcession = activeVouchers.reduce(
                                    (acc, v) =>
                                        acc +
                                        parseFloat(v.ConcessionAmount || 0) +
                                        parseFloat(v.SpotDiscount || 0),
                                    0
                                );
                                const grandNetPayable = activeVouchers.reduce(
                                    (acc, v) =>
                                        acc +
                                        (v.PayableAmount !== undefined && v.PayableAmount !== null
                                            ? parseFloat(v.PayableAmount)
                                            : Math.max(
                                                  0,
                                                  parseFloat(v.TotalAmount || 0) -
                                                      parseFloat(v.ConcessionAmount || 0) -
                                                      parseFloat(v.SpotDiscount || 0)
                                              )),
                                    0
                                );

                                return (
                                    <table className="w-full text-left text-[10px] border-collapse border border-slate-300">
                                        <thead className="bg-slate-50 border-b border-slate-300">
                                            <tr className="text-slate-700 font-bold text-[10px]">
                                                <th className="px-2 py-1.5 border border-slate-300">Date</th>
                                                <th className="px-2 py-1.5 border border-slate-300">Voucher #</th>
                                                <th className="px-2 py-1.5 border border-slate-300">Student Info</th>
                                                <th className="px-2 py-1.5 border border-slate-300">Fee Description</th>
                                                <th className="px-2 py-1.5 border border-slate-300 text-right">Fee Amount</th>
                                                <th className="px-2 py-1.5 border border-slate-300 text-right">Concession</th>
                                                <th className="px-2 py-1.5 border border-slate-300 text-right">Net Payable</th>
                                                <th className="px-2 py-1.5 border border-slate-300 text-center">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {(() => {
                                                const renderedRows = [];
                                                for (let i = 0; i < ledgerData.length; i++) {
                                                    const item = ledgerData[i];
                                                    const isFirst = i === 0 || item.VoucherNumber !== ledgerData[i - 1].VoucherNumber;

                                                    let rowSpan = 1;
                                                    let voucherSubtotal = 0;

                                                    if (isFirst) {
                                                        for (let j = i; j < ledgerData.length; j++) {
                                                            if (ledgerData[j].VoucherNumber === item.VoucherNumber) {
                                                                voucherSubtotal += parseFloat(ledgerData[j].Amount || 0);
                                                                if (j > i) rowSpan++;
                                                            } else break;
                                                        }
                                                    }

                                                    const voucherConcession = parseFloat(item.ConcessionAmount || 0);
                                                    const voucherSpotDiscount = parseFloat(item.SpotDiscount || 0);
                                                    const totalDiscount = voucherConcession + voucherSpotDiscount;
                                                    const voucherNetPayable =
                                                        item.PayableAmount !== undefined && item.PayableAmount !== null
                                                            ? parseFloat(item.PayableAmount)
                                                            : Math.max(0, voucherSubtotal - totalDiscount);

                                                    renderedRows.push(
                                                        <tr key={i} className={`${isFirst ? 'bg-slate-50/20' : ''}`}>
                                                            {isFirst && (
                                                                <>
                                                                    <td rowSpan={rowSpan} className="px-2 py-1.5 border border-slate-300 font-semibold whitespace-nowrap align-top text-slate-600">
                                                                        {moment(item.CreatedAt).format('DD MMM YY')}
                                                                    </td>
                                                                    <td rowSpan={rowSpan} className="px-2 py-1.5 border border-slate-300 font-bold text-primary-600 whitespace-nowrap align-top">
                                                                        {item.VoucherNumber}
                                                                    </td>
                                                                    <td rowSpan={rowSpan} className="px-2 py-1.5 border border-slate-300 align-top">
                                                                        <div className="font-semibold text-slate-800 leading-tight">{item.FirstName} {item.LastName}</div>
                                                                        <div className="text-[9px] text-slate-500 font-medium mt-0.5">GR: {item.AdmissionNumber}</div>
                                                                    </td>
                                                                </>
                                                            )}
                                                            <td className="px-2 py-1.5 border border-slate-300 text-slate-700 align-top">
                                                                <div className="font-medium text-slate-800 leading-tight">{item.FeeType}</div>
                                                                {item.Month && (
                                                                    <div className="text-[9px] font-bold text-slate-500 leading-tight mt-0.5 capitalize">
                                                                        {item.Month}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="px-2 py-1.5 border border-slate-300 text-right font-semibold text-slate-600 whitespace-nowrap align-top">
                                                                Rs. {parseFloat(item.Amount || 0).toLocaleString()}
                                                            </td>
                                                            {isFirst && (
                                                                <>
                                                                    <td rowSpan={rowSpan} className="px-2 py-1.5 border border-slate-300 text-right align-top">
                                                                        {totalDiscount > 0 ? (
                                                                            <div>
                                                                                <span className="font-semibold text-emerald-600 whitespace-nowrap">
                                                                                    - Rs. {totalDiscount.toLocaleString()}
                                                                                </span>
                                                                                {voucherSpotDiscount > 0 && item.DiscountReason && (
                                                                                    <div className="text-[8.5px] text-slate-500 leading-tight mt-0.5">
                                                                                        {item.DiscountReason}
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        ) : (
                                                                            <span className="text-slate-400">—</span>
                                                                        )}
                                                                    </td>
                                                                    <td rowSpan={rowSpan} className="px-2 py-1.5 border border-slate-300 text-right align-top whitespace-nowrap">
                                                                        <span className="font-bold text-slate-900">
                                                                            Rs. {voucherNetPayable.toLocaleString()}
                                                                        </span>
                                                                    </td>
                                                                    <td rowSpan={rowSpan} className="px-2 py-1.5 border border-slate-300 text-center align-top whitespace-nowrap">
                                                                        <span className={`text-[9px] font-bold ${item.Status === 'Paid' ? 'text-success-600' : item.Status === 'Cancelled' ? 'text-danger-600' : 'text-warning-600'}`}>
                                                                            {item.Status}
                                                                        </span>
                                                                    </td>
                                                                </>
                                                            )}
                                                        </tr>
                                                    );
                                                }
                                                return renderedRows;
                                            })()}
                                        </tbody>
                                        <tfoot>
                                            <tr className="bg-slate-100 font-bold">
                                                <td colSpan={5} className="px-2 py-1.5 border border-slate-300 text-right text-[11px]">
                                                    Grand Total
                                                </td>
                                                <td className="px-2 py-1.5 border border-slate-300 text-right text-[11px] text-emerald-700 whitespace-nowrap">
                                                    {grandConcession > 0 ? `- Rs. ${grandConcession.toLocaleString()}` : "—"}
                                                </td>
                                                <td colSpan={2} className="px-2 py-1.5 border border-slate-300 text-right text-sm text-primary-600 whitespace-nowrap">
                                                    Rs. {grandNetPayable.toLocaleString()}
                                                </td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                );
                            })()}
                        </div>

                        </div>

                        {/* Audit Footer */}
                        <div className="mt-12 text-center text-[11px] text-slate-400 font-medium border-t border-dashed border-slate-300 pt-4">
                            Verification Required For Valid Audit
                        </div>
                    </div>
                </ReportViewer>
            )}

            {/* VOUCHER PREVIEW REPORT VIEWER */}
            {isPreviewOpen && activeVoucher && (
                <ReportViewer
                    title={`Fee Voucher #${activeVoucher.VoucherNumber}`}
                    onClose={() => setIsPreviewOpen(false)}
                >
                    <FeeVoucher voucher={activeVoucher} copyTitle="Student Copy" />
                </ReportViewer>
            )}
        </div>
    );
};

export default Collections;
