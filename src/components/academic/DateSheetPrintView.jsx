import React, { useMemo } from "react";
import moment from "moment";
import ReportViewer from "@/components/ui/ReportViewer";
import ReportHeader from "@/components/ui/ReportHeader";

const fmtTime = (t) => {
    if (!t) return "";
    const str = String(t).trim();
    const m = moment(str, ["HH:mm:ss", "HH:mm", "h:mm A", "hh:mm A"], true);
    return m.isValid() ? m.format("hh:mm A") : str;
};

const fmtRange = (start, end) => {
    const s = fmtTime(start);
    const e = fmtTime(end);
    if (s && e) return `${s} – ${e}`;
    return s || e || "";
};

/**
 * Reusable Printable Date Sheet (Admin Master Matrix / Class-wise / Teacher / Student).
 * - mode: "matrix" | "list"
 *   - "matrix": Dates as rows, Classes/Courses as columns (ideal for Admin notice-board Date Sheet).
 *   - "list":   Chronological schedule table (ideal for single class, student, or teacher Date Sheet).
 */
const DateSheetPrintView = ({
    isOpen,
    onClose,
    school,
    title = "Examination",
    subtitle = "",
    academicYearName = "",
    instructions = "",
    targets = [],
    papers = [],
    mode = "list",
    showTargetColumn = false,
}) => {
    const hasRooms = useMemo(() => papers.some((p) => p.room && String(p.room).trim()), [papers]);

    const uniqueDates = useMemo(() => {
        const set = new Set();
        papers.forEach((p) => set.add(p.paperDate || "__TBD__"));
        return [...set].sort((a, b) => {
            if (a === "__TBD__") return 1;
            if (b === "__TBD__") return -1;
            return a.localeCompare(b);
        });
    }, [papers]);

    const matrixTargets = useMemo(() => {
        if (Array.isArray(targets) && targets.length > 0) return targets;
        const map = new Map();
        papers.forEach((p) => {
            const k = p.targetKey || p.targetLabel || "Class";
            if (!map.has(k)) {
                map.set(k, { key: k, label: p.targetLabel || "Class", sections: p.sections || [] });
            }
        });
        return [...map.values()];
    }, [targets, papers]);

    const matrixCellMap = useMemo(() => {
        const map = new Map();
        papers.forEach((p) => {
            const dKey = p.paperDate || "__TBD__";
            const tKey = p.targetKey || p.targetLabel || "Class";
            const cellKey = `${dKey}::${tKey}`;
            if (!map.has(cellKey)) map.set(cellKey, []);
            map.get(cellKey).push(p);
        });
        return map;
    }, [papers]);

    if (!isOpen) return null;

    const useMatrix = mode === "matrix" && matrixTargets.length > 1;
    const orientation = useMatrix && matrixTargets.length >= 4 ? "landscape" : "portrait";

    const datedPapers = papers.filter((p) => p.paperDate).map((p) => p.paperDate).sort();
    const dateRangeLabel =
        datedPapers.length > 0
            ? datedPapers[0] === datedPapers[datedPapers.length - 1]
                ? moment(datedPapers[0]).format("DD MMM YYYY")
                : `${moment(datedPapers[0]).format("DD MMM YYYY")} — ${moment(
                      datedPapers[datedPapers.length - 1]
                  ).format("DD MMM YYYY")}`
            : "Dates TBD";

    return (
        <ReportViewer
            onClose={onClose}
            orientation={orientation}
            title={`Date Sheet — ${title}`}
        >
            <div
                className="bg-white text-slate-900 p-4 space-y-3"
                style={{ fontFamily: "'Google Sans Flex', sans-serif" }}
            >
                <ReportHeader school={school} orientation={orientation} />

                {/* Compact 2-Line Header (No Box) */}
                <div className="space-y-0.5 text-[10.5px] leading-tight">
                    <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                        <div className="truncate">
                            <span className="font-extrabold uppercase tracking-wide text-slate-900">
                                {title} — DATE SHEET
                            </span>
                            {subtitle && (
                                <>
                                    <span className="mx-1.5 text-slate-400">·</span>
                                    <span className="font-bold text-slate-800">{subtitle}</span>
                                </>
                            )}
                            {academicYearName && (
                                <>
                                    <span className="mx-1.5 text-slate-400">·</span>
                                    <span className="font-semibold text-slate-700">
                                        Session: {academicYearName}
                                    </span>
                                </>
                            )}
                        </div>
                        <div className="font-semibold text-slate-700 shrink-0">
                            Schedule: <span className="font-bold text-slate-900">{dateRangeLabel}</span>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-600 whitespace-nowrap">
                        <div>
                            <span className="font-semibold">Total Papers:</span>{" "}
                            <span className="font-extrabold text-slate-900">{papers.length}</span>
                            {useMatrix && (
                                <>
                                    <span className="mx-1.5 text-slate-400">·</span>
                                    <span className="font-semibold">Classes / Courses:</span>{" "}
                                    <span className="font-extrabold text-slate-900">
                                        {matrixTargets.length}
                                    </span>
                                </>
                            )}
                        </div>
                        <div className="text-slate-500 shrink-0">
                            Printed on {moment().format("DD MMM YYYY, hh:mm A")}
                        </div>
                    </div>
                </div>

                {/* Date Sheet Table */}
                {papers.length === 0 ? (
                    <div className="border border-slate-800 py-10 text-center text-xs text-slate-500">
                        No exam papers scheduled yet.
                    </div>
                ) : useMatrix ? (
                    <div className="w-full overflow-x-auto">
                        <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
                            <thead>
                                <tr className="bg-slate-200/80 text-slate-900">
                                    <th className="border border-slate-800 px-2 py-2 text-left font-bold whitespace-nowrap w-24">
                                        Date
                                    </th>
                                    <th className="border border-slate-800 px-2 py-2 text-left font-bold whitespace-nowrap w-32">
                                        Day / Time
                                    </th>
                                    {matrixTargets.map((t) => (
                                        <th
                                            key={t.key}
                                            className="border border-slate-800 px-2 py-2 text-center font-bold"
                                        >
                                            <div>{t.label}</div>
                                            {Array.isArray(t.sections) && t.sections.length > 0 && t.targetType !== "course" && (
                                                <div className="text-[9px] font-medium text-slate-600 mt-0.5">
                                                    Sec: {t.sections.join(", ")}
                                                </div>
                                            )}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {uniqueDates.map((dKey, idx) => {
                                    const isTbd = dKey === "__TBD__";
                                    const rowTimings = [];
                                    matrixTargets.forEach((t) => {
                                        const cellPapers = matrixCellMap.get(`${dKey}::${t.key}`) || [];
                                        cellPapers.forEach((cp) => {
                                            const tr = fmtRange(cp.startTime, cp.endTime);
                                            if (tr && !rowTimings.includes(tr)) rowTimings.push(tr);
                                        });
                                    });
                                    const hasMultipleTimings = rowTimings.length > 1;
                                    return (
                                        <tr
                                            key={dKey}
                                            className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                                        >
                                            <td className="border border-slate-800 px-2 py-2 font-bold text-slate-900 whitespace-nowrap">
                                                {isTbd ? "TBD" : moment(dKey).format("DD MMM YYYY")}
                                            </td>
                                            <td className="border border-slate-800 px-2 py-2 whitespace-nowrap">
                                                <div className="font-semibold text-slate-700 leading-tight">
                                                    {isTbd ? "—" : moment(dKey).format("dddd")}
                                                </div>
                                                {rowTimings.length > 0 && (
                                                    <div className="text-[9.5px] font-normal text-slate-500 mt-0.5 leading-tight">
                                                        {rowTimings.join(" / ")}
                                                    </div>
                                                )}
                                            </td>
                                            {matrixTargets.map((t) => {
                                                const cellPapers =
                                                    matrixCellMap.get(`${dKey}::${t.key}`) || [];
                                                return (
                                                    <td
                                                        key={t.key}
                                                        className="border border-slate-800 px-2 py-2 text-center align-middle"
                                                    >
                                                        {cellPapers.length === 0 ? (
                                                            <span className="text-slate-300">—</span>
                                                        ) : (
                                                            <div className="space-y-1">
                                                                {cellPapers.map((cp, ci) => {
                                                                    const cpTime = fmtRange(cp.startTime, cp.endTime);
                                                                    return (
                                                                        <div key={`${cp.id}-${ci}`}>
                                                                            <div className="font-bold text-slate-900 leading-tight">
                                                                                {cp.subjectName}
                                                                            </div>
                                                                            {hasMultipleTimings && cpTime && (
                                                                                <div className="text-[9px] text-slate-600">
                                                                                    {cpTime}
                                                                                </div>
                                                                            )}
                                                                            {cp.room && (
                                                                                <div className="text-[9px] text-slate-500">
                                                                                    Room: {cp.room}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="w-full overflow-x-auto">
                        <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
                            <thead>
                                <tr className="bg-slate-200/80 text-slate-900">
                                    <th className="border border-slate-800 px-2 py-2 text-center font-bold w-10">
                                        Sr #
                                    </th>
                                    <th className="border border-slate-800 px-2 py-2 text-left font-bold whitespace-nowrap w-28">
                                        Date
                                    </th>
                                    <th className="border border-slate-800 px-2 py-2 text-left font-bold whitespace-nowrap w-36">
                                        Day / Time
                                    </th>
                                    {showTargetColumn && (
                                        <th className="border border-slate-800 px-2 py-2 text-left font-bold">
                                            Class / Course
                                        </th>
                                    )}
                                    <th className="border border-slate-800 px-2 py-2 text-left font-bold">
                                        Subject / Paper
                                    </th>
                                    {hasRooms && (
                                        <th className="border border-slate-800 px-2 py-2 text-center font-bold whitespace-nowrap">
                                            Room
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {papers.map((p, idx) => {
                                    const timeStr = fmtRange(p.startTime, p.endTime);
                                    return (
                                        <tr
                                            key={`${p.id}-${idx}`}
                                            className={idx % 2 === 1 ? "bg-slate-50/70" : "bg-white"}
                                        >
                                            <td className="border border-slate-800 px-2 py-2 text-center tabular-nums">
                                                {idx + 1}
                                            </td>
                                            <td className="border border-slate-800 px-2 py-2 font-bold text-slate-900 whitespace-nowrap">
                                                {p.paperDate ? moment(p.paperDate).format("DD MMM YYYY") : "TBD"}
                                            </td>
                                            <td className="border border-slate-800 px-2 py-2 whitespace-nowrap">
                                                <div className="font-semibold text-slate-700 leading-tight">
                                                    {p.paperDate ? moment(p.paperDate).format("dddd") : "—"}
                                                </div>
                                                {timeStr && (
                                                    <div className="text-[9.5px] font-normal text-slate-500 mt-0.5 leading-tight">
                                                        {timeStr}
                                                    </div>
                                                )}
                                            </td>
                                            {showTargetColumn && (
                                                <td className="border border-slate-800 px-2 py-2 font-semibold text-slate-800">
                                                    {p.targetLabel}
                                                    {Array.isArray(p.sections) && p.sections.length > 0 && p.targetType !== "course"
                                                        ? ` (${p.sections.join(", ")})`
                                                        : ""}
                                                </td>
                                            )}
                                            <td className="border border-slate-800 px-2 py-2 font-bold text-slate-900">
                                                {p.subjectName}
                                            </td>
                                            {hasRooms && (
                                                <td className="border border-slate-800 px-2 py-2 text-center text-slate-700">
                                                    {p.room || "—"}
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Instructions / Notes */}
                {instructions && String(instructions).trim() && (
                    <div className="border border-slate-400 bg-slate-50/70 px-3 py-2 text-[10px] text-slate-700 whitespace-pre-line">
                        <span className="font-bold uppercase text-slate-900 block mb-0.5">
                            Instructions / Notes:
                        </span>
                        {instructions}
                    </div>
                )}

                {/* Signatures */}
                <div className="grid grid-cols-2 gap-16 pt-10 text-center text-[11px] font-semibold text-slate-700">
                    <div>
                        <div className="border-t border-slate-800 pt-1">Controller of Examinations</div>
                    </div>
                    <div>
                        <div className="border-t border-slate-800 pt-1">Principal / Director</div>
                    </div>
                </div>
            </div>
        </ReportViewer>
    );
};

export default DateSheetPrintView;
