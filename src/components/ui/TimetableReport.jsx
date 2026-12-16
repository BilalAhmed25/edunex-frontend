import React, { useRef, useState, useLayoutEffect } from "react";
import ReportHeader from "@/components/ui/ReportHeader";

const DAY_NAMES = {
    1: "Monday",
    2: "Tuesday",
    3: "Wednesday",
    4: "Thursday",
    5: "Friday",
    6: "Saturday",
    7: "Sunday",
};

const formatTime12 = (t) => {
    if (!t) return "";
    const [hStr, mStr] = String(t).substring(0, 5).split(":");
    const h24 = parseInt(hStr, 10);
    if (Number.isNaN(h24)) return "";
    const period = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, "0")}:${mStr} ${period}`;
};

const STATUS_LABELS = {
    draft: "Draft",
    published: "Current",
    archived: "Archived",
};

const TimetableReport = ({
    shift = "Morning",
    dayValue = 1,
    slots = [],
    entries = [],
    columns = [],
    status = "published",
    versionLabel = "",
}) => {
    const bodyWrapRef = useRef(null);
    const tableRef = useRef(null);
    const [fitScale, setFitScale] = useState(1);

    const dayName = DAY_NAMES[dayValue] || "Monday";
    const statusText = STATUS_LABELS[status] || "Current";

    const dayEntries = entries.filter((e) => Number(e.DayOfWeek) === Number(dayValue));

    const effectiveColumns =
        columns.length > 0
            ? columns
            : Array.from(
                  new Map(
                      dayEntries.map((e) => {
                          const key = `${e.ClassID}:${e.SectionID || 0}`;
                          const label = e.SectionName
                              ? `${e.ClassName} (${e.SectionName})`
                              : e.ClassName || `Class ${e.ClassID}`;
                          return [key, { key, classID: e.ClassID, sectionID: e.SectionID || null, label }];
                      })
                  ).values()
              );

    const entryMap = new Map();
    dayEntries.forEach((e) => {
        entryMap.set(`${e.SlotID}:${e.ClassID}:${e.SectionID || 0}`, e);
    });

    const printedOn = new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

    const showVersionSuffix =
        versionLabel &&
        versionLabel !== "Current Schedule" &&
        versionLabel !== "Unpublished Draft";

    const metaParts = [
        `Monthly Timetable (${shift} Shift)`,
        showVersionSuffix ? `${statusText}: ${versionLabel}` : statusText,
        `Printed ${printedOn}`,
    ];

    // Adaptive density based on number of periods & classes
    const numSlots = slots.length;
    const numClasses = effectiveColumns.length;
    const isUltraDense = numSlots >= 12 || numClasses >= 16;
    const isDense = !isUltraDense && (numSlots >= 9 || numClasses >= 11);

    const tableTextClass = isUltraDense ? "text-[9px]" : isDense ? "text-[10px]" : "text-[11px]";
    const subTextClass = isUltraDense ? "text-[8px]" : isDense ? "text-[9px]" : "text-[10px]";
    const cellPadClass = isUltraDense ? "px-1 py-0.5" : isDense ? "px-1.5 py-1" : "px-2 py-1.5";

    // Auto-scale safety net if table still exceeds available 1-page height or width
    useLayoutEffect(() => {
        const wrap = bodyWrapRef.current;
        const tbl = tableRef.current;
        if (!wrap || !tbl) {
            setFitScale(1);
            return;
        }
        const availH = wrap.clientHeight;
        const availW = wrap.clientWidth;
        const naturalH = tbl.scrollHeight;
        const naturalW = tbl.scrollWidth;
        if (naturalH > 0 && naturalW > 0 && availH > 0 && availW > 0) {
            const scaleH = availH / naturalH;
            const scaleW = availW / naturalW;
            setFitScale(Math.min(1, scaleH, scaleW));
        } else {
            setFitScale(1);
        }
    }, [numSlots, numClasses, dayEntries.length]);

    return (
        <div
            className="printable-paper bg-white w-[297mm] min-w-[297mm] h-[210mm] max-h-[210mm] text-slate-800 mx-auto border border-slate-200 print:border-0 flex flex-col justify-between overflow-hidden"
            style={{ fontFamily: "'Poppins', 'Inter', system-ui, sans-serif" }}
        >
            <div className="shrink-0">
                <div className="h-1.5 w-full bg-gradient-to-r from-primary-600 via-indigo-600 to-secondary-500" />
                <ReportHeader className="px-6" />
            </div>

            {/* Equal Left & Right Margins (px-6) + Auto-Fit Single Page Container */}
            <div ref={bodyWrapRef} className="flex-1 min-h-0 px-6 py-3 overflow-hidden">
                {slots.length === 0 || effectiveColumns.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
                        No periods scheduled for {dayName} in this version.
                    </div>
                ) : (
                    <div
                        style={{
                            width: fitScale < 1 ? `${100 / fitScale}%` : "100%",
                            transform: fitScale < 1 ? `scale(${fitScale})` : "none",
                            transformOrigin: "top left",
                        }}
                    >
                        <table
                            ref={tableRef}
                            className={`w-full table-fixed text-left border-collapse border border-slate-300 ${tableTextClass}`}
                        >
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-300">
                                    <th className={`${cellPadClass} border border-slate-300 font-semibold text-slate-700 w-[12%]`}>
                                        Class / Section
                                    </th>
                                    {slots.map((slot) => (
                                        <th
                                            key={slot.ID}
                                            className={`${cellPadClass} border border-slate-300 font-semibold align-top ${
                                                slot.IsBreak
                                                    ? "bg-amber-50/70 text-amber-800 text-center w-[6%]"
                                                    : "text-slate-700"
                                            }`}
                                        >
                                            <div className="font-semibold leading-tight truncate">{slot.SlotName}</div>
                                            <div className={`${subTextClass} font-normal text-slate-500 leading-tight mt-0.5 truncate`}>
                                                {formatTime12(slot.StartTime)} – {formatTime12(slot.EndTime)}
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {effectiveColumns.map((col) => (
                                    <tr key={col.key} className="border-b border-slate-200">
                                        <td className={`${cellPadClass} border border-slate-300 font-semibold text-slate-900 align-middle bg-slate-50/40 truncate`}>
                                            {col.label}
                                        </td>
                                        {slots.map((slot) => {
                                            if (slot.IsBreak) {
                                                return (
                                                    <td
                                                        key={slot.ID}
                                                        className={`${cellPadClass} border border-slate-300 text-center ${subTextClass} font-medium text-amber-700 bg-amber-50/40 align-middle`}
                                                    >
                                                        Break
                                                    </td>
                                                );
                                            }
                                            const entry = entryMap.get(`${slot.ID}:${col.classID}:${col.sectionID || 0}`);
                                            const isTeacherLeft =
                                                Boolean(entry?.TeacherInactive) ||
                                                (entry && !String(entry.StaffName || "").trim());
                                            return (
                                                <td
                                                    key={slot.ID}
                                                    className={`${cellPadClass} border border-slate-300 align-top ${
                                                        isTeacherLeft ? "bg-slate-100 text-slate-400" : ""
                                                    }`}
                                                >
                                                    {entry ? (
                                                        <div className="min-w-0">
                                                            <div className="font-semibold text-slate-900 leading-snug break-words">
                                                                {entry.SubjectName}
                                                            </div>
                                                            <div className={`${subTextClass} text-slate-600 mt-0.5 leading-snug break-words`}>
                                                                {isTeacherLeft ? "Teacher Left" : (entry.StaffName || "—")}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-300">—</span>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Single-line Footer Metadata (Equal px-6 Margins, No Separator) */}
            <div className="shrink-0 px-6 pb-3 pt-1 text-[11px] font-medium text-slate-500">
                {metaParts.join(" • ")}
            </div>
        </div>
    );
};

export default TimetableReport;
