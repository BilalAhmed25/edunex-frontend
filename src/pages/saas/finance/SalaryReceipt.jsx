import React from "react";
import moment from "moment";
import ReportHeader from "@/components/ui/ReportHeader";

const SalaryReceipt = ({ data }) => {
    if (!data) return null;

    const formatCurrency = (val) => {
        return "Rs. " + Math.round(parseFloat(val) || 0).toLocaleString();
    };

    const toWords = (amount) => {
        const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
        const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

        const convert = (num) => {
            if (num < 20) return ones[num];
            if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? " " + ones[num % 10] : "");
            if (num < 1000) return ones[Math.floor(num / 100)] + " Hundred" + (num % 100 !== 0 ? " and " + convert(num % 100) : "");
            if (num < 100000) return convert(Math.floor(num / 1000)) + " Thousand" + (num % 1000 !== 0 ? " " + convert(num % 1000) : "");
            if (num < 10000000) return convert(Math.floor(num / 100000)) + " Lakh" + (num % 100000 !== 0 ? " " + convert(num % 100000) : "");
            return convert(Math.floor(num / 10000000)) + " Crore" + (num % 10000000 !== 0 ? " " + convert(num % 10000000) : "");
        };

        const whole = Math.max(0, Math.floor(parseFloat(amount) || 0));
        return `Pakistani Rupee ${convert(whole) || "Zero"} Only`;
    };

    const attendanceSalary = parseFloat(data.AttendanceSalary) || 0;
    const bonus = parseFloat(data.Bonus) || 0;
    const grossEarnings = attendanceSalary + bonus;
    const deductions = parseFloat(data.Deductions) || 0;
    const netSalary = parseFloat(data.NetSalary) || 0;
    const holidayDays = parseInt(data.HolidayDays, 10) || 0;
    const effectiveDays =
        data.EffectivePaidDays !== undefined
            ? parseFloat(data.EffectivePaidDays) || 0
            : (parseInt(data.PresentDays, 10) || 0) +
              (parseInt(data.LateDays, 10) || 0) +
              (parseInt(data.HalfDays, 10) || 0) * 0.5 +
              holidayDays;
    const payDateLabel = data.PaymentDate
        ? moment(data.PaymentDate).format("DD MMM YYYY")
        : "Pending";
    const isPaid = String(data.Status || "").toLowerCase() === "paid";

    const earningsRows = [
        { label: "Basic Salary (Pro-rated)", amount: attendanceSalary },
        ...(bonus > 0 ? [{ label: "Bonus / Allowance", amount: bonus }] : []),
    ];
    const deductionRows =
        deductions > 0
            ? [{ label: "Deductions / Adjustments", amount: deductions }]
            : [];
    const maxRows = Math.max(earningsRows.length, deductionRows.length, 3);

    return (
        <div className="bg-white px-10 py-6 w-[210mm] min-h-[297mm] text-slate-900 font-sans mx-auto flex flex-col justify-between box-border">
            <div>
                {/* Institutional Header (Clean, full-width, no payslip title inside header) */}
                <ReportHeader logoClassName="w-28 max-h-16" className="!pt-2 !pb-4" />

                {/* Document Title Bar */}
                <div className="mt-5 mb-6 flex items-end justify-between border-b-2 border-slate-900 pb-2.5">
                    <div>
                        <h1 className="text-lg font-bold tracking-wider uppercase text-slate-900 mb-0">
                            Salary Payment Advice
                        </h1>
                        <p className="text-xs text-slate-600 mt-0.5 mb-0">
                            Pay Period: <strong className="text-slate-900">{data.Month} {data.Year}</strong>
                        </p>
                    </div>
                    <div className="text-right text-xs space-y-0.5">
                        <div className="text-slate-600">
                            Ref / Voucher #:{" "}
                            <strong className="text-slate-900 font-semibold">
                                {data.VoucherNumber || "PENDING"}
                            </strong>
                        </div>
                        <div className="text-slate-600">
                            Payment Status:{" "}
                            <strong className={isPaid ? "text-emerald-700" : "text-amber-700"}>
                                {data.Status || "Pending"}
                            </strong>
                        </div>
                    </div>
                </div>

                {/* Employee & Attendance Particulars (Clean open 2-column layout, no table borders) */}
                <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-xs pb-6 mb-6 border-b border-slate-200">
                    <div className="space-y-2">
                        <div className="flex justify-between gap-4">
                            <span className="text-slate-500">Employee Name</span>
                            <span className="font-semibold text-slate-900 text-right">{data.FirstName} {data.LastName}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="text-slate-500">Employee ID</span>
                            <span className="font-medium text-slate-800 text-right">{data.EmployeeID || "—"}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="text-slate-500">Designation</span>
                            <span className="font-medium text-slate-800 text-right">{data.Designation || "—"}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="text-slate-500">Department</span>
                            <span className="font-medium text-slate-800 text-right">{data.Department || "General"}</span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between gap-4">
                            <span className="text-slate-500">Pay Period</span>
                            <span className="font-semibold text-slate-900 text-right">{data.Month} {data.Year}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="text-slate-500">Payment Date</span>
                            <span className="font-medium text-slate-800 text-right">{payDateLabel}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="text-slate-500">Paid Days</span>
                            <span className="font-medium text-slate-800 tabular-nums text-right">{effectiveDays}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="text-slate-500">LOP / Absent Days</span>
                            <span className="font-medium text-slate-800 tabular-nums text-right">{data.AbsentDays || 0}</span>
                        </div>
                    </div>
                </div>

                {/* Earnings & Deductions Statement (Minimal horizontal-rule layout) */}
                <div className="grid grid-cols-2 gap-10 mb-7 text-xs">
                    {/* Earnings Column */}
                    <div>
                        <div className="flex justify-between pb-2 border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                            <span>Earnings</span>
                            <span>Amount</span>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {earningsRows.map((earn, idx) => (
                                <div key={idx} className="flex justify-between py-2.5 text-slate-800">
                                    <span>{earn.label}</span>
                                    <span className="font-medium text-slate-900 tabular-nums">
                                        {formatCurrency(earn.amount)}
                                    </span>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-between pt-2.5 mt-1 border-t border-slate-300 font-bold text-slate-900">
                            <span>Gross Earnings</span>
                            <span className="tabular-nums">{formatCurrency(grossEarnings)}</span>
                        </div>
                    </div>

                    {/* Deductions Column */}
                    <div>
                        <div className="flex justify-between pb-2 border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                            <span>Deductions</span>
                            <span>Amount</span>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {deductionRows.length > 0 ? (
                                deductionRows.map((ded, idx) => (
                                    <div key={idx} className="flex justify-between py-2.5 text-slate-800">
                                        <span>{ded.label}</span>
                                        <span className="font-medium text-slate-900 tabular-nums">
                                            {formatCurrency(ded.amount)}
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <div className="flex justify-between py-2.5 text-slate-400">
                                    <span>No Deductions</span>
                                    <span className="tabular-nums">{formatCurrency(0)}</span>
                                </div>
                            )}
                        </div>
                        <div className="flex justify-between pt-2.5 mt-1 border-t border-slate-300 font-bold text-slate-900">
                            <span>Total Deductions</span>
                            <span className="tabular-nums">{formatCurrency(deductions)}</span>
                        </div>
                    </div>
                </div>

                {/* Net Pay Summary Strip */}
                <div className="border-y-2 border-slate-900 bg-slate-50/80 px-4 py-3.5 flex items-center justify-between mb-3">
                    <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            Net Salary Payable
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                            In Words: <span className="font-medium text-slate-800">{toWords(netSalary)}</span>
                        </div>
                    </div>
                    <div className="text-xl font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(netSalary)}
                    </div>
                </div>
            </div>

            {/* Footer Signatures & Note */}
            <div className="pt-12">
                <div className="grid grid-cols-2 gap-24 text-center text-xs text-slate-600 mb-8 px-10">
                    <div>
                        <div className="border-t border-slate-400 pt-1.5 font-medium text-slate-700">
                            Prepared By
                        </div>
                        <div className="text-[10px] text-slate-400">Accounts Department</div>
                    </div>
                    <div>
                        <div className="border-t border-slate-400 pt-1.5 font-medium text-slate-700">
                            Authorized Signatory
                        </div>
                        <div className="text-[10px] text-slate-400">Principal / Director</div>
                    </div>
                </div>

                <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[10px] text-slate-400">
                    <span>This is a computer-generated salary payment advice.</span>
                    <span>Printed on {moment().format("DD MMM YYYY")}</span>
                </div>
            </div>
        </div>
    );
};

export default SalaryReceipt;
