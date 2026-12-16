import React from "react";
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
    publishedAt = null,
}) => {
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

    return (
        <div
            className="printable-paper bg-white w-[297mm] min-w-[297mm] min-h-[210mm] text-slate-800 mx-auto border border-slate-200 print:border-0 overflow-hidden"
            style={{ fontFamily: "'Poppins', 'Inter', system-ui, sans-serif" }}
        >
            <div className="h-2 w-full bg-gradient-to-r from-primary-600 via-indigo-600 to-secondary-500" />
            <ReportHeader className="px-8" />

            <div className="px-8 py-4 space-y-4">
                {/* Single-line small metadata bar with dot separators */}
                <div className="text-xs font-medium text-slate-600 pb-2.5 border-b border-slate-200">
                    {metaParts.join(" • ")}
                </div>

                {/* Timetable Grid */}
                {slots.length === 0 || effectiveColumns.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
                        No periods scheduled for {dayName} in this version.
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse border border-slate-300 text-xs">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-300">
                                <th className="px-3 py-2 border border-slate-300 font-semibold text-slate-700 w-[160px]">
                                    Period / Time
                                </th>
                                {effectiveColumns.map((col) => (
                                    <th
                                        key={col.key}
                                        className="px-3 py-2 border border-slate-300 font-semibold text-slate-700"
                                    >
                                        {col.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {slots.map((slot) => {
                                const isBreak = Boolean(slot.IsBreak);
                                return (
                                    <tr key={slot.ID} className="border-b border-slate-200">
                                        <td className="px-3 py-2 border border-slate-300 align-top">
                                            <div className="font-semibold text-slate-900">{slot.SlotName}</div>
                                            <div className="text-[11px] text-slate-500 whitespace-nowrap mt-0.5">
                                                {formatTime12(slot.StartTime)} – {formatTime12(slot.EndTime)}
                                            </div>
                                        </td>
                                        {isBreak ? (
                                            <td
                                                colSpan={effectiveColumns.length}
                                                className="px-3 py-2 border border-slate-300 text-center text-xs font-semibold text-amber-700 bg-amber-50/50"
                                            >
                                                {slot.SlotName} ({formatTime12(slot.StartTime)} – {formatTime12(slot.EndTime)})
                                            </td>
                                        ) : (
                                            effectiveColumns.map((col) => {
                                                const entry = entryMap.get(`${slot.ID}:${col.key}`);
                                                const isTeacherLeft =
                                                    Boolean(entry?.TeacherInactive) ||
                                                    (entry && !String(entry.StaffName || "").trim());
                                                return (
                                                    <td
                                                        key={col.key}
                                                        className={`px-3 py-2 border border-slate-300 align-top ${
                                                            isTeacherLeft ? "bg-slate-100 text-slate-400" : ""
                                                        }`}
                                                    >
                                                        {entry ? (
                                                            <div>
                                                                <div className="font-semibold text-slate-900">
                                                                    {entry.SubjectName}
                                                                </div>
                                                                <div className="text-[11px] text-slate-500 mt-0.5">
                                                                    {isTeacherLeft ? "Teacher Left" : entry.StaffName}
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <span className="text-slate-300">—</span>
                                                        )}
                                                    </td>
                                                );
                                            })
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default TimetableReport;
