import React from "react";

const Grid = ({ items, count = 6 }) => {
    items = items || Array.from({ length: count });
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map((_, i) => (
                <div
                    key={i}
                    className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col animate-pulse"
                >
                    {/* Gradient Banner Skeleton */}
                    <div className="bg-slate-100/90 dark:bg-slate-800/70 px-4 pt-4 pb-5">
                        <div className="flex items-start justify-between gap-2">
                            <div className="h-5 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
                            <div className="h-7 w-7 rounded-full bg-slate-200 dark:bg-slate-700" />
                        </div>
                        <div className="h-6 w-2/3 rounded-md bg-slate-200 dark:bg-slate-700 mt-3" />
                    </div>

                    {/* Card Body Skeleton */}
                    <div className="p-4 flex-1 space-y-3.5">
                        {/* 2-Column Metadata Row */}
                        <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-slate-800">
                            <div className="pr-3 flex items-start gap-2.5">
                                <div className="h-5 w-5 rounded bg-slate-200 dark:bg-slate-700 shrink-0 mt-0.5" />
                                <div className="space-y-1.5 flex-1">
                                    <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-700" />
                                    <div className="h-3 w-24 rounded bg-slate-100 dark:bg-slate-800" />
                                </div>
                            </div>
                            <div className="pl-3 flex items-start gap-2.5">
                                <div className="h-5 w-5 rounded bg-slate-200 dark:bg-slate-700 shrink-0 mt-0.5" />
                                <div className="space-y-1.5 flex-1">
                                    <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-700" />
                                    <div className="h-3 w-10 rounded bg-slate-100 dark:bg-slate-800" />
                                </div>
                            </div>
                        </div>

                        {/* Chips Row */}
                        <div className="flex items-center gap-1.5">
                            <div className="h-5 w-16 rounded-full bg-slate-100 dark:bg-slate-800" />
                            <div className="h-5 w-20 rounded-full bg-slate-100 dark:bg-slate-800" />
                            <div className="h-5 w-14 rounded-full bg-slate-100 dark:bg-slate-800" />
                        </div>

                        {/* Subjects / Badges Row */}
                        <div className="pt-1 flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 flex-1">
                                <div className="h-5 w-5 rounded bg-slate-200 dark:bg-slate-700 shrink-0 mt-0.5" />
                                <div className="space-y-1.5 flex-1">
                                    <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-700" />
                                    <div className="flex gap-1.5">
                                        <div className="h-4 w-16 rounded bg-slate-100 dark:bg-slate-800" />
                                        <div className="h-4 w-20 rounded bg-slate-100 dark:bg-slate-800" />
                                    </div>
                                </div>
                            </div>
                            <div className="h-3.5 w-20 rounded bg-slate-200 dark:bg-slate-700 mt-0.5" />
                        </div>
                    </div>

                    {/* Footer Skeleton */}
                    <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between gap-2">
                        <div className="h-3.5 w-32 rounded bg-slate-200 dark:bg-slate-700" />
                        <div className="h-7 w-28 rounded-lg bg-slate-200 dark:bg-slate-700" />
                    </div>
                </div>
            ))}
        </div>
    );
};

export default Grid;
