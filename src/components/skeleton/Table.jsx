import React from "react";

const SkeletionTable = ({ count = 5 }) => {
    const rows = Array.from({ length: count });

    const getColVisibility = (index) => {
        if (index <= 2) return "";
        if (index === 3) return "hidden sm:table-cell";
        return "hidden md:table-cell";
    };

    return (
        <div className="bg-white dark:bg-[#16181c] rounded-2xl overflow-hidden shimmer-active">
            {/* Header Section Skeleton */}
            <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-[#2f3336] flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                <div className="flex items-center gap-2">
                    <div className="h-4 w-10 bg-slate-200 dark:bg-slate-800 rounded"></div>
                    <div className="h-9 w-16 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
                    <div className="h-4 w-12 bg-slate-200 dark:bg-slate-800 rounded"></div>
                </div>
                <div className="h-10 w-full sm:w-64 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
            </div>

            {/* Table Skeleton */}
            <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                    <thead className="bg-slate-50 dark:bg-[#1f2128]/30">
                        <tr>
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                                <th
                                    key={i}
                                    className={`px-3 sm:px-6 py-3 border-b border-slate-200/60 dark:border-[#2f3336] ${getColVisibility(i)}`}
                                >
                                    <div className="h-4 w-16 sm:w-20 bg-slate-300 dark:bg-slate-700/60 rounded"></div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#2f3336]">
                        {rows.map((_, i) => (
                            <tr key={i}>
                                {[1, 2, 3, 4, 5, 6].map((j) => (
                                    <td
                                        key={j}
                                        className={`px-3 sm:px-6 py-3 ${getColVisibility(j)}`}
                                    >
                                        <div className="space-y-2">
                                            {/* Primary Line */}
                                            <div
                                                className={`h-4 sm:h-5 bg-slate-200 dark:bg-slate-800/80 rounded ${
                                                    j === 1
                                                        ? "w-32 sm:w-48"
                                                        : "w-20 sm:w-28"
                                                }`}
                                            ></div>
                                            {/* Second Line */}
                                            {(j === 1 || j === 2 || j === 4) && (
                                                <div
                                                    className={`h-2.5 bg-slate-100 dark:bg-slate-900 rounded ${
                                                        j === 1
                                                            ? "w-24 sm:w-32"
                                                            : "w-14 sm:w-20"
                                                    }`}
                                                ></div>
                                            )}
                                        </div>
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Footer Skeleton */}
            <div className="px-4 sm:px-6 py-4 border-t border-slate-100 dark:border-[#2f3336] flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                <div className="h-4 w-28 sm:w-32 bg-slate-200 dark:bg-slate-800 rounded"></div>
                <div className="flex items-center gap-2 sm:gap-3">
                    <div className="h-9 w-20 sm:w-24 bg-slate-100 dark:bg-slate-900 rounded-lg"></div>
                    <div className="h-9 w-24 sm:w-32 bg-slate-100 dark:bg-slate-900 rounded-lg"></div>
                </div>
            </div>
        </div>
    );
};

export default SkeletionTable;
