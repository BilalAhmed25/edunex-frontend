import React, { useEffect, useState } from "react";
import { get } from "@/lib/apiClient";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import ReportViewer from "@/components/ui/ReportViewer";
import FeeVoucher from "@/components/finance/FeeVoucher";
import { useParentPortal, ChildSwitcher } from "@/context/ParentPortalContext";
import moment from "moment";

const ParentFees = () => {
    const { selectedChild } = useParentPortal();
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState({ dues: {}, vouchers: [] });
    const [activeVoucher, setActiveVoucher] = useState(null);
    const [fetchingId, setFetchingId] = useState(null);

    useEffect(() => {
        if (!selectedChild?.ID) return;
        setLoading(true);
        get(`/parent/child/${selectedChild.ID}/fees`)
            .then((res) => setData(res.data || { dues: {}, vouchers: [] }))
            .catch(() => setData({ dues: {}, vouchers: [] }))
            .finally(() => setLoading(false));
    }, [selectedChild?.ID]);

    const openVoucher = async (voucherId) => {
        try {
            setFetchingId(voucherId);
            const res = await get(`/parent/child/${selectedChild.ID}/vouchers/${voucherId}`);
            setActiveVoucher(res.data || null);
        } catch {
            toast.error("Failed to load fee voucher");
        } finally {
            setFetchingId(null);
        }
    };

    const dues = data.dues || {};
    const vouchers = data.vouchers || [];
    const totalPaid = vouchers
        .filter((v) => String(v.Status || "").toLowerCase() === "paid")
        .reduce((sum, v) => sum + Number(v.PayableAmount || 0), 0);

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:wallet-bold"
                title="Fee Vouchers & Dues"
                description="View pending monthly fee dues, payment history, and print or download fee vouchers."
            />

            <ChildSwitcher />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-rose-300/70 dark:border-rose-500/35 bg-gradient-to-br from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Pending Net Dues</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            Rs. {Number(dues.netDues || 0).toLocaleString()}
                        </h3>
                    </div>
                    <Icon icon="ph:wallet-duotone" className="w-14 h-14 text-rose-600/80 shrink-0" />
                </div>

                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Unpaid Months</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {dues.unpaidMonthsCount || 0}
                        </h3>
                    </div>
                    <Icon icon="ph:calendar-x-duotone" className="w-14 h-14 text-amber-600/80 shrink-0" />
                </div>

                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Total Paid</p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            Rs. {totalPaid.toLocaleString()}
                        </h3>
                    </div>
                    <Icon icon="ph:check-circle-duotone" className="w-14 h-14 text-emerald-600/80 shrink-0" />
                </div>
            </div>

            {loading ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4">
                    <SkeletonTable count={5} />
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Pending Dues Breakdown */}
                    {Array.isArray(dues.breakdown) && dues.breakdown.length > 0 && (
                        <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 space-y-3">
                            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-0">
                                Pending Dues Breakdown
                            </h4>
                            <div className="space-y-2.5">
                                {dues.breakdown.map((b, idx) => (
                                    <div key={idx} className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <div>
                                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {b.source === "course" ? b.courseTitle : b.feeType}
                                                {b.batchName ? <span className="text-xs font-normal text-slate-400"> &bull; {b.batchName}</span> : null}
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                Due month(s): <strong>{(b.dueMonths || []).join(", ")}</strong>
                                            </div>
                                        </div>
                                        <div className="text-sm font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                                            Rs. {Number(b.subtotal || 0).toLocaleString()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Voucher History */}
                    <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden">
                        <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 font-semibold text-sm text-slate-800 dark:text-slate-100">
                            Fee Vouchers &amp; Receipts
                        </div>
                        {vouchers.length === 0 ? (
                            <div className="p-10 text-center">
                                <Icon icon="ph:receipt-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                                <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">No Vouchers Issued Yet</h4>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">Generated fee vouchers and payment receipts will appear here.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-500">
                                        <tr>
                                            <th className="p-3.5">Voucher &amp; Date</th>
                                            <th className="p-3.5">Details</th>
                                            <th className="p-3.5 text-right">Amount</th>
                                            <th className="p-3.5">Status</th>
                                            <th className="p-3.5 text-right">Receipt</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {vouchers.map((v) => (
                                            <tr key={v.ID}>
                                                <td className="p-3.5">
                                                    <div className="font-semibold text-primary-600 dark:text-primary-400 text-xs">{v.VoucherNumber}</div>
                                                    <div className="text-xs text-slate-400 mt-0.5">{moment(v.CreatedAt).format("DD MMM YYYY")}</div>
                                                </td>
                                                <td className="p-3.5 text-xs text-slate-600 dark:text-slate-300 max-w-[260px]">
                                                    {v.ItemsSummary || "Fee Voucher"}
                                                </td>
                                                <td className="p-3.5 text-right font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                                    Rs. {Number(v.PayableAmount || 0).toLocaleString()}
                                                </td>
                                                <td className="p-3.5">
                                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${v.Status === "Paid" ? "bg-emerald-500/10 text-emerald-600" : v.Status === "Cancelled" ? "bg-rose-500/10 text-rose-600" : "bg-amber-500/10 text-amber-600"}`}>
                                                        {v.Status}
                                                    </span>
                                                </td>
                                                <td className="p-3.5 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => openVoucher(v.ID)}
                                                        disabled={fetchingId === v.ID}
                                                        className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-primary-500 hover:text-white transition-all inline-flex items-center justify-center"
                                                        title="View / Print Voucher"
                                                    >
                                                        <Icon icon={fetchingId === v.ID ? "ph:spinner-gap-bold" : "ph:printer-bold"} className="w-5 h-5" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {activeVoucher && (
                <ReportViewer
                    title={`Fee Voucher #${activeVoucher.VoucherNumber}`}
                    onClose={() => setActiveVoucher(null)}
                >
                    <FeeVoucher voucher={activeVoucher} />
                </ReportViewer>
            )}
        </div>
    );
};

export default ParentFees;
