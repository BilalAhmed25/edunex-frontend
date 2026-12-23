import React from "react";
import moment from "moment";
import ReportHeader from "@/components/ui/ReportHeader";
import BlankProfile from "@/assets/images/placeholder/blank-profile.png";

const FeeVoucher = ({ voucher, copyTitle = "Office Copy" }) => {
    if (!voucher) return null;

    const payable = parseFloat(voucher.PayableAmount || 0);
    const isPaid = String(voucher.Status || "").toLowerCase() === "paid";
    const paidAmount =
        voucher.PaidAmount !== undefined && voucher.PaidAmount !== null
            ? parseFloat(voucher.PaidAmount || 0)
            : isPaid
                ? payable
                : 0;
    const remainingBalance = Math.max(0, payable - paidAmount);

    const qrValue = [
        `Voucher: ${voucher.VoucherNumber}`,
        `Student: ${voucher.FirstName || ""} ${voucher.LastName || ""}`.trim(),
        `GR: ${voucher.AdmissionNumber || voucher.StudentID || "—"}`,
        `Payable: Rs. ${payable.toLocaleString()}`,
        `Paid: Rs. ${paidAmount.toLocaleString()}`,
        `Balance: Rs. ${remainingBalance.toLocaleString()}`,
        `Status: ${voucher.Status || "Paid"}`,
        `Date: ${moment(voucher.CreatedAt).format("DD MMM YYYY")}`,
    ].join("\n");

    return (
        <div className="printable-paper bg-white text-slate-900 w-full sm:w-[794px] min-h-[374px] flex flex-col border border-dashed border-slate-300 last:mb-0 print:border-solid print:rounded-none print:shadow-none print:mb-0 print:w-[210mm] print:min-h-[99mm] print:border-b-2">
            {/* Branding Header (Compact for Voucher) */}
            <ReportHeader compact className="bg-slate-50/50 px-6" qrValue={qrValue} />

            {/* Sub Header / Voucher Type */}
            <div className="flex justify-between items-center px-6 py-2 bg-white">
                <div className="flex flex-col">
                    <span className="text-xs font-bold text-primary-600">{copyTitle}</span>
                </div>
                <div className="text-right">
                    <div className="text-[10px] text-slate-500 font-medium leading-none">Voucher #</div>
                    <div className="text-sm font-bold text-slate-900">{voucher.VoucherNumber}</div>
                </div>
            </div>

            {/* Content Body */}
            <div className="px-6 py-2 flex gap-6">
                {/* Student Info */}
                <div className="w-[36%] space-y-4 border-r border-slate-200 pr-5">
                    <div className="flex items-center gap-3">
                        <img
                            src={voucher.Photo || BlankProfile}
                            alt={`${voucher.FirstName || ""} ${voucher.LastName || ""}`.trim()}
                            crossOrigin="anonymous"
                            className="h-14 w-12 rounded-lg object-cover ring-1 ring-slate-200 bg-slate-50 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                            <div className="text-[10px] font-medium text-slate-500 mb-0.5">Student</div>
                            <div className="text-sm font-bold text-slate-900 leading-snug break-words pb-0.5">
                                {voucher.FirstName} {voucher.LastName}
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5">
                                GR #: <strong className="text-slate-900">{voucher.AdmissionNumber || voucher.StudentID || "—"}</strong>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2.5">
                        <div className="flex flex-col border-t border-slate-200 pt-2">
                            <span className="text-[10px] font-medium text-slate-500 mb-0.5">Class / Standard</span>
                            <span className="text-xs font-semibold text-slate-800">{voucher.ClassName || "Course Only"}</span>
                        </div>
                        <div className="flex flex-col border-t border-slate-200 pt-2">
                            <span className="text-[10px] font-medium text-slate-500 mb-0.5">Academic Session</span>
                            <span className="text-xs font-semibold text-slate-800">{voucher.AcademicYearName || "—"}</span>
                        </div>
                        <div className="flex flex-col border-t border-slate-200 pt-2">
                            <span className="text-[10px] font-medium text-slate-500 mb-0.5">Voucher Date</span>
                            <span className="text-xs font-semibold text-slate-800">{moment(voucher.CreatedAt).format('DD MMM YYYY')}</span>
                        </div>
                    </div>
                </div>

                {/* Bill Items */}
                <div className="flex-1 flex flex-col">
                    <div className="mb-2">
                        <table className="w-full text-xs border-collapse">
                            <thead className="bg-slate-50 border-b border-slate-200">
                                <tr>
                                    <th className="py-1.5 text-left font-semibold text-slate-600">Fee Description</th>
                                    <th className="py-1.5 text-right font-semibold text-slate-600">Month</th>
                                    <th className="py-1.5 text-right font-semibold text-slate-600">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {voucher.items?.map((item, idx) => (
                                    <tr key={idx}>
                                        <td className="py-1.5 font-semibold text-slate-800">{item.FeeType}</td>
                                        <td className="py-1.5 text-right text-slate-600">{item.Month || "—"}</td>
                                        <td className="py-1.5 text-right font-semibold text-slate-900">Rs. {parseFloat(item.Amount || 0).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Totals */}
                    <div className="pt-2 border-t border-slate-200 space-y-1">
                        <div className="flex justify-between items-center text-xs">
                            <span className="font-medium text-slate-600">Subtotal</span>
                            <span className="font-semibold text-slate-800">Rs. {parseFloat(voucher.TotalAmount || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                            <span className="font-medium text-slate-600">Concession</span>
                            <span className="font-semibold text-emerald-600">- Rs. {parseFloat(voucher.ConcessionAmount || 0).toLocaleString()}</span>
                        </div>
                        {parseFloat(voucher.SpotDiscount || 0) > 0 && (
                            <div className="flex justify-between items-start gap-2 text-xs">
                                <span className="font-medium text-slate-600">
                                    On-the-Spot Discount
                                    {voucher.DiscountReason ? (
                                        <span className="text-[10px] text-slate-500 font-normal"> ({voucher.DiscountReason})</span>
                                    ) : null}
                                </span>
                                <span className="font-semibold text-emerald-600 whitespace-nowrap">
                                    - Rs. {parseFloat(voucher.SpotDiscount || 0).toLocaleString()}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between items-center pt-2 mt-1 border-t border-dashed border-slate-300">
                            <span className="text-xs font-bold text-slate-900">Net Payable</span>
                            <span className="text-base font-bold text-primary-600">Rs. {payable.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs pt-1">
                            <span className="font-medium text-slate-600">Paid Amount</span>
                            <span className="font-semibold text-emerald-600">Rs. {paidAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                            <span className="font-medium text-slate-600">Remaining Balance</span>
                            <span className={`font-bold ${remainingBalance > 0 ? "text-danger-600" : "text-slate-800"}`}>
                                Rs. {remainingBalance.toLocaleString()}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer Notice */}
            <div className="px-6 py-2 bg-slate-50 border-t border-slate-200 text-center">
                <p className="text-[10px] text-slate-500 mb-0">This is a computer generated document. Physical signatures are not required for validation.</p>
            </div>
        </div>
    );
};

export default FeeVoucher;
