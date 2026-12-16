import React from "react";
import ReportHeader from "@/components/ui/ReportHeader";

const FeeStructureReport = ({
    mode = "complete", // 'complete' | 'class'
    rows = [],
    feeTypes = [],
    selectedRow = null,
    sessionLabel = "All Sessions",
}) => {
    const printedOn = new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

    const classFeeItems =
        mode === "class" && selectedRow
            ? feeTypes
                  .filter((type) => selectedRow[type] && selectedRow[type].Amount !== undefined)
                  .map((type) => ({
                      type,
                      amount: parseFloat(selectedRow[type].Amount || 0),
                  }))
            : [];

    const classTotal = classFeeItems.reduce((sum, item) => sum + item.amount, 0);

    return (
        <div
            className="printable-paper bg-white w-[148mm] min-w-[148mm] min-h-[210mm] text-slate-800 mx-auto border border-slate-200 print:border-0 flex flex-col justify-between overflow-hidden"
            style={{ fontFamily: "'Poppins', 'Inter', system-ui, sans-serif" }}
        >
            <div>
                <div className="h-1.5 w-full bg-gradient-to-r from-primary-600 via-indigo-600 to-secondary-500" />
                <ReportHeader compact className="px-5" />

                <div className="px-5 py-4 space-y-4">
                    {/* Title & Meta */}
                    <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-slate-200">
                        <h2 className="text-sm font-bold text-slate-900 mb-0">
                            {mode === "class" && selectedRow
                                ? `Fee Structure — ${selectedRow.className}`
                                : "Complete Fee Structure"}
                        </h2>
                        <span className="text-[11px] text-slate-500 whitespace-nowrap">
                            {[
                                mode === "class" && selectedRow
                                    ? selectedRow.academicYearName || sessionLabel
                                    : sessionLabel,
                                `Printed ${printedOn}`,
                            ]
                                .filter(Boolean)
                                .join(" • ")}
                        </span>
                    </div>

                    {/* Class-wise Single Breakdown */}
                    {mode === "class" && selectedRow ? (
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-slate-300">
                                    <th className="py-2 pr-3 font-semibold text-slate-600">Fee Component</th>
                                    <th className="py-2 pl-3 font-semibold text-slate-600 text-right">Amount (Rs.)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {classFeeItems.map((item, idx) => (
                                    <tr key={idx}>
                                        <td className="py-2.5 pr-3 font-medium text-slate-800">{item.type}</td>
                                        <td className="py-2.5 pl-3 font-semibold text-slate-900 text-right">
                                            Rs. {item.amount.toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="border-t-2 border-slate-300">
                                    <td className="py-2.5 pr-3 font-bold text-slate-900">Total Fee</td>
                                    <td className="py-2.5 pl-3 font-bold text-sm text-primary-700 text-right">
                                        Rs. {classTotal.toLocaleString()}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    ) : (
                        /* Complete Fee Structure Table */
                        <table className="w-full text-left border-collapse border border-slate-300 text-[10px]">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-300">
                                    <th className="px-2 py-1.5 border border-slate-300 font-semibold text-slate-700">
                                        Class
                                    </th>
                                    {feeTypes.map((type) => (
                                        <th
                                            key={type}
                                            className="px-2 py-1.5 border border-slate-300 font-semibold text-slate-700 text-right"
                                        >
                                            {type}
                                        </th>
                                    ))}
                                    <th className="px-2 py-1.5 border border-slate-300 font-semibold text-slate-800 text-right">
                                        Total
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row, idx) => {
                                    const rowTotal = feeTypes.reduce(
                                        (sum, type) => sum + parseFloat(row[type]?.Amount || 0),
                                        0
                                    );
                                    return (
                                        <tr key={idx} className="border-b border-slate-200">
                                            <td className="px-2 py-1.5 border border-slate-300 font-semibold text-slate-900">
                                                {row.className}
                                            </td>
                                            {feeTypes.map((type) => (
                                                <td
                                                    key={type}
                                                    className="px-2 py-1.5 border border-slate-300 text-right text-slate-700"
                                                >
                                                    {row[type]
                                                        ? parseFloat(row[type].Amount).toLocaleString()
                                                        : "—"}
                                                </td>
                                            ))}
                                            <td className="px-2 py-1.5 border border-slate-300 text-right font-bold text-slate-900">
                                                {rowTotal.toLocaleString()}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            <div className="px-5 pb-4 pt-2 text-[10px] text-slate-400">
                All amounts are in PKR (Rs.).
            </div>
        </div>
    );
};

export default FeeStructureReport;
