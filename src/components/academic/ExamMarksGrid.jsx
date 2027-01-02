import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import { get, put } from "@/lib/apiClient";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import MarksheetPrintView from "@/components/academic/MarksheetPrintView";

const computeGrade = (percentage, status) => {
    if (status === "Pending") return "—";
    if (status === "Fail") return "F";
    if (percentage >= 80) return "A+";
    if (percentage >= 70) return "A";
    if (percentage >= 60) return "B";
    if (percentage >= 50) return "C";
    if (percentage >= 40) return "D";
    return "F";
};

const formatOrdinal = (rank) => {
    if (!rank || rank <= 0) return "—";
    const mod100 = rank % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${rank}th`;
    const mod10 = rank % 10;
    if (mod10 === 1) return `${rank}st`;
    if (mod10 === 2) return `${rank}nd`;
    if (mod10 === 3) return `${rank}rd`;
    return `${rank}th`;
};

const fmtNum = (val) => {
    if (val === null || val === undefined || val === "") return "";
    const n = Number(val);
    if (!Number.isFinite(n)) return "";
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
};

/**
 * Shared Excel-like Marks Entry & Tabulation Sheet Grid.
 * Used by BOTH the Master Module (academic/marksheets) and Teacher Portal (teacher/exam-marks).
 */
const ExamMarksGrid = ({ examId, scope = "master", onBack, onExamUpdated }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [school, setSchool] = useState(null);
    const [exam, setExam] = useState(null);
    const [subjects, setSubjects] = useState([]);
    const [baseRows, setBaseRows] = useState([]);
    const [canManageExam, setCanManageExam] = useState(false);

    // Local draft edits: { `${studentId}:${subjectId}`: { obtainedMarks: string, isAbsent: boolean } }
    const [edits, setEdits] = useState({});
    const [searchQuery, setSearchQuery] = useState("");
    const [printMode, setPrintMode] = useState(null); // null | "filled" | "blank"

    // Excel-like cell selection & inline editing state
    const [activeCell, setActiveCell] = useState(null); // { rowIdx, subIdx }
    const [editState, setEditState] = useState(null); // null | { mode: "replace" | "caret", key, hadPrevEdit, prevEdit }
    const cellRefs = useRef({});
    const activeInputRef = useRef(null);

    const fetchSheet = async () => {
        if (!examId) return;
        try {
            setLoading(true);
            const qs = scope === "teacher" ? "?scope=teacher" : "";
            const res = await get(`/exams/${examId}/sheet${qs}`);
            const data = res?.data || res || {};
            setSchool(data.school || null);
            setExam(data.exam || null);
            setSubjects(Array.isArray(data.subjects) ? data.subjects : []);
            setBaseRows(Array.isArray(data.rows) ? data.rows : []);
            setCanManageExam(Boolean(data.canManageExam));
            setEdits({});
        } catch (err) {
            toast.error(err?.response?.data || "Failed to load marksheet");
            onBack?.();
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSheet();
    }, [examId, scope]);

    // Live recalculated rows reflecting current unsaved edits
    const computedRows = useMemo(() => {
        const totalMax = subjects.reduce((acc, s) => acc + Number(s.MaxMarks || 0), 0);

        const nextRows = baseRows.map((row) => {
            const marks = {};
            let obtainedTotal = 0;
            let enteredCount = 0;
            let failedAny = false;
            let allEntered = subjects.length > 0;

            for (const sub of subjects) {
                const key = `${row.studentId}:${sub.ID}`;
                const orig = row.marks?.[sub.ID] || { obtainedMarks: null, isAbsent: false };
                const override = edits[key];

                const isAbsent = override !== undefined ? Boolean(override.isAbsent) : Boolean(orig.isAbsent);
                const rawStr =
                    override !== undefined
                        ? override.obtainedMarks
                        : orig.obtainedMarks !== null && orig.obtainedMarks !== undefined
                            ? String(orig.obtainedMarks)
                            : "";

                const numericVal = !isAbsent && rawStr !== "" ? Number(rawStr) : null;
                const passM = Number(sub.PassingMarks || 0);
                let subStatus = "Pending";

                if (isAbsent) {
                    enteredCount++;
                    failedAny = true;
                    subStatus = "Absent";
                } else if (numericVal !== null && Number.isFinite(numericVal)) {
                    enteredCount++;
                    obtainedTotal += numericVal;
                    if (numericVal < passM) {
                        failedAny = true;
                        subStatus = "Fail";
                    } else {
                        subStatus = "Pass";
                    }
                } else {
                    allEntered = false;
                }

                marks[sub.ID] = {
                    obtainedMarks: numericVal,
                    rawValue: rawStr,
                    isAbsent,
                    maxMarks: Number(sub.MaxMarks || 0),
                    passingMarks: passM,
                    status: subStatus,
                };
            }

            const status =
                enteredCount === 0
                    ? "Pending"
                    : failedAny
                        ? "Fail"
                        : allEntered
                            ? "Pass"
                            : "Pending";
            const percentage =
                totalMax > 0 && enteredCount > 0
                    ? Number(((obtainedTotal / totalMax) * 100).toFixed(2))
                    : 0;
            const grade = computeGrade(percentage, status);

            return {
                ...row,
                marks,
                obtainedTotal: Number(obtainedTotal.toFixed(2)),
                maxTotal: Number(totalMax.toFixed(2)),
                percentage,
                grade,
                status,
                positionRank: null,
                position: "—",
            };
        });

        // Compute 1st, 2nd, 3rd positions among passing students
        const passing = nextRows
            .filter((r) => r.status === "Pass")
            .sort((a, b) => b.obtainedTotal - a.obtainedTotal);

        let prevScore = null;
        let currentRank = 0;
        for (let i = 0; i < passing.length; i++) {
            if (prevScore === null || passing[i].obtainedTotal < prevScore) {
                currentRank = i + 1;
                prevScore = passing[i].obtainedTotal;
            }
            passing[i].positionRank = currentRank;
            passing[i].position = formatOrdinal(currentRank);
        }

        return nextRows;
    }, [baseRows, subjects, edits]);

    const summary = useMemo(() => {
        const totalMax = subjects.reduce((acc, s) => acc + Number(s.MaxMarks || 0), 0);
        return {
            totalStudents: computedRows.length,
            passed: computedRows.filter((r) => r.status === "Pass").length,
            failed: computedRows.filter((r) => r.status === "Fail").length,
            pending: computedRows.filter((r) => r.status === "Pending").length,
            highestTotal: computedRows.reduce((m, r) => (r.obtainedTotal > m ? r.obtainedTotal : m), 0),
            maxTotal: totalMax,
        };
    }, [computedRows, subjects]);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return computedRows;
        return computedRows.filter((r) =>
            [r.fullName, r.fatherName, r.grNumber, r.rollNumber]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(q)
        );
    }, [computedRows, searchQuery]);

    const dirtyCount = Object.keys(edits).length;
    const anyEditableSubject = subjects.some((s) => s.canEdit);

    const editableSubIndices = useMemo(
        () => subjects.reduce((acc, s, i) => (s.canEdit ? [...acc, i] : acc), []),
        [subjects]
    );

    const focusCell = useCallback((rowIdx, subIdx) => {
        setActiveCell({ rowIdx, subIdx });
        setEditState(null);
        requestAnimationFrame(() => {
            const el = cellRefs.current[`${rowIdx}:${subIdx}`];
            if (el) {
                el.focus({ preventScroll: true });
                el.scrollIntoView({ block: "nearest", inline: "nearest" });
            }
        });
    }, []);

    // Keep active cell in bounds if rows change (e.g., search filter)
    useEffect(() => {
        if (!activeCell) return;
        if (
            filteredRows.length === 0 ||
            editableSubIndices.length === 0 ||
            activeCell.rowIdx >= filteredRows.length ||
            !editableSubIndices.includes(activeCell.subIdx)
        ) {
            setActiveCell(null);
            setEditState(null);
        }
    }, [filteredRows.length, editableSubIndices, activeCell]);

    // Auto-focus inline input when entering edit mode
    useEffect(() => {
        if (!editState || !activeInputRef.current) return;
        const inp = activeInputRef.current;
        inp.focus();
        const len = inp.value.length;
        try {
            inp.setSelectionRange(len, len);
        } catch {
            // ignore if selection range not supported
        }
    }, [editState]);

    const handleMarkChange = (studentId, subject, rawVal) => {
        if (!subject.canEdit) return false;
        const cleaned = String(rawVal ?? "").trim();
        if (cleaned !== "") {
            if (!/^\d*\.?\d*$/.test(cleaned)) return false;
            if (cleaned !== ".") {
                const num = Number(cleaned);
                if (!Number.isFinite(num) || num < 0) return false;
                if (num > Number(subject.MaxMarks)) {
                    toast.warning(`Max marks for ${subject.SubjectName} is ${fmtNum(subject.MaxMarks)}`);
                    return false;
                }
            }
        }
        const key = `${studentId}:${subject.ID}`;
        setEdits((prev) => ({
            ...prev,
            [key]: { obtainedMarks: cleaned, isAbsent: false },
        }));
        return true;
    };

    const handleToggleAbsent = (studentId, subject, currentAbsent) => {
        if (!subject.canEdit) return;
        const key = `${studentId}:${subject.ID}`;
        setEdits((prev) => ({
            ...prev,
            [key]: { obtainedMarks: "", isAbsent: !currentAbsent },
        }));
    };

    const startEditingCell = (rowIdx, subIdx, mode = "caret", initialChar = null) => {
        const row = filteredRows[rowIdx];
        const sub = subjects[subIdx];
        if (!row || !sub || !sub.canEdit) return;
        const key = `${row.studentId}:${sub.ID}`;
        const hadPrevEdit = Object.prototype.hasOwnProperty.call(edits, key);
        const prevEdit = hadPrevEdit ? edits[key] : undefined;

        if (initialChar !== null) {
            const ok = handleMarkChange(row.studentId, sub, initialChar);
            if (!ok) return;
        } else {
            const cell = row.marks?.[sub.ID];
            if (cell?.isAbsent) {
                setEdits((prev) => ({
                    ...prev,
                    [key]: { obtainedMarks: "", isAbsent: false },
                }));
            }
        }

        setActiveCell({ rowIdx, subIdx });
        setEditState({ mode, key, hadPrevEdit, prevEdit });
    };

    const moveCell = (rowIdx, subIdx, dRow, dCol, wrapCols = false) => {
        if (filteredRows.length === 0 || editableSubIndices.length === 0) return;
        const pos = editableSubIndices.indexOf(subIdx);
        if (pos === -1) return;

        let nextRow = rowIdx + dRow;
        let nextPos = pos + dCol;

        if (wrapCols) {
            if (nextPos >= editableSubIndices.length) {
                nextPos = 0;
                nextRow += 1;
            } else if (nextPos < 0) {
                nextPos = editableSubIndices.length - 1;
                nextRow -= 1;
            }
        }

        nextRow = Math.max(0, Math.min(filteredRows.length - 1, nextRow));
        nextPos = Math.max(0, Math.min(editableSubIndices.length - 1, nextPos));
        focusCell(nextRow, editableSubIndices[nextPos]);
    };

    const handleCellPaste = (e, startRowIdx, startSubIdx) => {
        const text = e.clipboardData?.getData("text");
        if (!text) return;
        const isMultiCell = text.includes("\t") || text.includes("\n");
        if (!isMultiCell && editState !== null) return; // let normal input handle single paste while editing

        e.preventDefault();
        const startEditablePos = editableSubIndices.indexOf(startSubIdx);
        if (startEditablePos === -1) return;

        const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
        if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();

        const nextEdits = {};
        let skippedCount = 0;
        let appliedCount = 0;

        lines.forEach((line, rOff) => {
            const targetRow = filteredRows[startRowIdx + rOff];
            if (!targetRow) return;
            const cols = line.split("\t");
            cols.forEach((rawCell, cOff) => {
                const targetSubIdx = editableSubIndices[startEditablePos + cOff];
                if (targetSubIdx === undefined) return;
                const sub = subjects[targetSubIdx];
                if (!sub || !sub.canEdit) return;

                const val = rawCell.trim();
                const key = `${targetRow.studentId}:${sub.ID}`;
                if (val === "" || val === "-" || val === "—") {
                    nextEdits[key] = { obtainedMarks: "", isAbsent: false };
                    appliedCount++;
                } else if (/^(ab|abs|absent)$/i.test(val)) {
                    nextEdits[key] = { obtainedMarks: "", isAbsent: true };
                    appliedCount++;
                } else {
                    const num = Number(val);
                    if (Number.isFinite(num) && num >= 0 && num <= Number(sub.MaxMarks)) {
                        nextEdits[key] = { obtainedMarks: String(num), isAbsent: false };
                        appliedCount++;
                    } else {
                        skippedCount++;
                    }
                }
            });
        });

        if (appliedCount > 0) {
            setEdits((prev) => ({ ...prev, ...nextEdits }));
            setEditState(null);
            focusCell(startRowIdx, startSubIdx);
            if (skippedCount > 0) {
                toast.warning(`Pasted ${appliedCount} cell(s). Skipped ${skippedCount} invalid or out-of-range value(s).`);
            } else if (appliedCount > 1) {
                toast.success(`Pasted ${appliedCount} cells`);
            }
        } else if (skippedCount > 0) {
            toast.warning("Pasted value(s) are invalid or exceed Max Marks");
        }
    };

    const handleCellKeyDown = (e, rowIdx, subIdx, row, sub, cell) => {
        if (!sub.canEdit) return;

        // Save shortcut (Ctrl+S / Cmd+S)
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
            e.preventDefault();
            if (dirtyCount > 0 && !saving) handleSaveMarks();
            return;
        }

        // Ignore if currently inside the active <input> (handled by handleInputKeyDown)
        if (editState !== null) return;

        switch (e.key) {
            case "ArrowUp":
                e.preventDefault();
                moveCell(rowIdx, subIdx, -1, 0);
                return;
            case "ArrowDown":
                e.preventDefault();
                moveCell(rowIdx, subIdx, 1, 0);
                return;
            case "ArrowLeft":
                e.preventDefault();
                moveCell(rowIdx, subIdx, 0, -1);
                return;
            case "ArrowRight":
                e.preventDefault();
                moveCell(rowIdx, subIdx, 0, 1);
                return;
            case "Enter":
                e.preventDefault();
                moveCell(rowIdx, subIdx, e.shiftKey ? -1 : 1, 0);
                return;
            case "Tab":
                e.preventDefault();
                moveCell(rowIdx, subIdx, 0, e.shiftKey ? -1 : 1, true);
                return;
            case "Home":
                e.preventDefault();
                focusCell(e.ctrlKey ? 0 : rowIdx, editableSubIndices[0]);
                return;
            case "End":
                e.preventDefault();
                focusCell(
                    e.ctrlKey ? filteredRows.length - 1 : rowIdx,
                    editableSubIndices[editableSubIndices.length - 1]
                );
                return;
            case "F2":
                e.preventDefault();
                startEditingCell(rowIdx, subIdx, "caret");
                return;
            case "Backspace":
            case "Delete":
                e.preventDefault();
                handleMarkChange(row.studentId, sub, "");
                return;
            default:
                break;
        }

        if (e.ctrlKey || e.metaKey || e.altKey) return;

        if (e.key === "a" || e.key === "A") {
            e.preventDefault();
            handleToggleAbsent(row.studentId, sub, cell.isAbsent);
            return;
        }

        if (/^[0-9.]$/.test(e.key)) {
            e.preventDefault();
            startEditingCell(rowIdx, subIdx, "replace", e.key);
        }
    };

    const handleInputKeyDown = (e, rowIdx, subIdx, row, sub, cell) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
            e.preventDefault();
            setEditState(null);
            if (dirtyCount > 0 && !saving) handleSaveMarks();
            return;
        }

        if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            if (editState) {
                setEdits((prev) => {
                    const copy = { ...prev };
                    if (editState.hadPrevEdit) {
                        copy[editState.key] = editState.prevEdit;
                    } else {
                        delete copy[editState.key];
                    }
                    return copy;
                });
            }
            focusCell(rowIdx, subIdx);
            return;
        }

        if (e.key === "Enter") {
            e.preventDefault();
            e.stopPropagation();
            moveCell(rowIdx, subIdx, e.shiftKey ? -1 : 1, 0);
            return;
        }

        if (e.key === "Tab") {
            e.preventDefault();
            e.stopPropagation();
            moveCell(rowIdx, subIdx, 0, e.shiftKey ? -1 : 1, true);
            return;
        }

        if (e.key === "ArrowUp") {
            e.preventDefault();
            e.stopPropagation();
            moveCell(rowIdx, subIdx, -1, 0);
            return;
        }

        if (e.key === "ArrowDown") {
            e.preventDefault();
            e.stopPropagation();
            moveCell(rowIdx, subIdx, 1, 0);
            return;
        }

        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            const inp = e.currentTarget;
            const atStart = inp.selectionStart === 0 && inp.selectionEnd === 0;
            const atEnd = inp.selectionStart === inp.value.length && inp.selectionEnd === inp.value.length;
            if (
                editState?.mode === "replace" ||
                (e.key === "ArrowLeft" && atStart) ||
                (e.key === "ArrowRight" && atEnd)
            ) {
                e.preventDefault();
                e.stopPropagation();
                moveCell(rowIdx, subIdx, 0, e.key === "ArrowLeft" ? -1 : 1);
            }
            return;
        }

        if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "a" || e.key === "A")) {
            e.preventDefault();
            e.stopPropagation();
            handleToggleAbsent(row.studentId, sub, cell.isAbsent);
            focusCell(rowIdx, subIdx);
        }
    };

    const handleSaveMarks = async () => {
        if (dirtyCount === 0 || saving) return;
        const entries = Object.entries(edits).map(([key, val]) => {
            const [studentID, examSubjectID] = key.split(":").map(Number);
            const raw = String(val.obtainedMarks ?? "").trim();
            const parsedMarks = val.isAbsent || raw === "" || raw === "." ? null : Number(raw);
            return {
                studentID,
                examSubjectID,
                obtainedMarks: parsedMarks,
                isAbsent: val.isAbsent,
            };
        });

        try {
            setSaving(true);
            await put(`/exams/${examId}/marks`, {
                entries,
                scope: scope === "teacher" ? "teacher" : "master",
            });
            toast.success("Marks saved successfully!");
            await fetchSheet();
            onExamUpdated?.();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to save marks");
        } finally {
            setSaving(false);
        }
    };

    const handleStatusChange = async (nextStatus) => {
        if (!canManageExam || updatingStatus) return;
        try {
            setUpdatingStatus(true);
            await put(`/exams/${examId}/status`, { status: nextStatus });
            toast.success(`Exam status changed to ${nextStatus}`);
            await fetchSheet();
            onExamUpdated?.();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to update exam status");
        } finally {
            setUpdatingStatus(false);
        }
    };

    const handleExportCsv = () => {
        if (!exam) return;
        const headers = [
            "Sr #",
            "GR #",
            "Roll #",
            "Student Name",
            "Father Name",
            ...subjects.map((s) => `${s.SubjectName} (${fmtNum(s.MaxMarks)})`),
            `Grand Total (${fmtNum(summary.maxTotal)})`,
            "Percentage",
            "Grade",
            "Position",
            "Status",
        ];
        const escapeCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
        const lines = [headers.map(escapeCsv).join(",")];

        computedRows.forEach((r, idx) => {
            const rowVals = [
                idx + 1,
                r.grNumber || "",
                r.rollNumber || "",
                r.fullName,
                r.fatherName || "",
                ...subjects.map((s) => {
                    const c = r.marks?.[s.ID];
                    if (c?.isAbsent) return "AB";
                    return c?.obtainedMarks !== null && c?.obtainedMarks !== undefined ? fmtNum(c.obtainedMarks) : "";
                }),
                r.status === "Pending" && r.obtainedTotal === 0 ? "" : fmtNum(r.obtainedTotal),
                r.status === "Pending" && r.obtainedTotal === 0 ? "" : `${r.percentage}%`,
                r.grade,
                r.position,
                r.status,
            ];
            lines.push(rowVals.map(escapeCsv).join(","));
        });

        const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${(exam.Title || "Marksheet").replace(/\s+/g, "_")}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    if (loading) {
        return (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
                <Icon icon="ph:spinner-gap-bold" className="w-8 h-8 animate-spin text-primary-500" />
                <span className="text-sm font-medium">Loading marksheet...</span>
            </div>
        );
    }

    if (!exam) return null;

    const targetLabel =
        exam.TargetType === "course"
            ? `${exam.CourseTitle || "Course"}${exam.BatchName ? ` — ${exam.BatchName}` : ""}`
            : `${exam.ClassName || "Class"}${exam.SectionName ? ` — Section ${exam.SectionName}` : ""}`;

    return (
        <div className="space-y-4">
            {/* Top Bar */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-0">
                                {exam.Title}
                            </h3>
                            <span
                                className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                    exam.Status === "Open"
                                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                        : exam.Status === "Published"
                                            ? "bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
                                            : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                }`}
                            >
                                {exam.Status}
                            </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            {targetLabel}
                            {exam.AcademicYearName ? ` · ${exam.AcademicYearName}` : ""}
                            {exam.ExamDate ? ` · ${moment(exam.ExamDate).format("DD MMM YYYY")}` : ""}
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                    {canManageExam && (
                        <>
                            <select
                                value={exam.Status}
                                disabled={updatingStatus}
                                onChange={(e) => handleStatusChange(e.target.value)}
                                title="Exam Status"
                                className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary-500"
                            >
                                <option value="Open">Open (Editable)</option>
                                <option value="Locked">Locked</option>
                                <option value="Published">Published</option>
                            </select>

                            <button
                                type="button"
                                onClick={() => setPrintMode("blank")}
                                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                            >
                                <Icon icon="ph:file-dashed-duotone" className="w-4 h-4 text-slate-500" />
                                <span>Print Blank Sheet</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setPrintMode("filled")}
                                className="h-9 px-3 rounded-lg border border-primary-200 dark:border-primary-500/40 bg-primary-50 dark:bg-primary-500/15 hover:bg-primary-100 text-xs font-semibold text-primary-700 dark:text-primary-300 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                            >
                                <Icon icon="ph:printer-duotone" className="w-4 h-4" />
                                <span>Print Marksheet</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleExportCsv}
                                className="h-9 px-3 rounded-lg border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                            >
                                <Icon icon="ph:file-xls-duotone" className="w-4 h-4" />
                                <span>Excel / CSV</span>
                            </button>
                        </>
                    )}

                    {anyEditableSubject && (
                        <Button
                            text={saving ? "Saving..." : dirtyCount > 0 ? `Save Marks (${dirtyCount})` : "Save Marks"}
                            icon="ph:floppy-disk-bold"
                            className="btn-primary h-9 pl-4 pr-4 text-xs whitespace-nowrap"
                            onClick={handleSaveMarks}
                            isLoading={saving}
                            disabled={saving || dirtyCount === 0}
                        />
                    )}

                    {onBack && (
                        <button
                            type="button"
                            onClick={onBack}
                            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                            <Icon icon="ph:arrow-left-bold" className="w-4 h-4" />
                            <span>All Exams</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Summary Stats + Search Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#14161F] border border-slate-200 dark:border-slate-800 font-semibold text-slate-700 dark:text-slate-200">
                        Students: <strong>{summary.totalStudents}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 font-semibold text-emerald-700 dark:text-emerald-300">
                        Pass: <strong>{summary.passed}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 font-semibold text-rose-700 dark:text-rose-300">
                        Fail: <strong>{summary.failed}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300">
                        Pending: <strong>{summary.pending}</strong>
                    </span>
                    {!anyEditableSubject && exam.Status !== "Open" && (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 font-semibold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1">
                            <Icon icon="ph:lock-simple-bold" className="w-3.5 h-3.5" />
                            Exam is {exam.Status} (read-only)
                        </span>
                    )}
                </div>

                <div className="relative w-full md:w-64">
                    <Icon
                        icon="ph:magnifying-glass-bold"
                        className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search student, GR #, roll #..."
                        className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                    />
                </div>
            </div>

            {/* Excel-Like Interactive Spreadsheet Table */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14161F] overflow-hidden shadow-sm">
                {anyEditableSubject && (
                    <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                                <Icon icon="ph:keyboard-duotone" className="w-3.5 h-3.5 text-primary-500" />
                                Excel Navigation:
                            </span>
                            <span><strong>Arrows / Tab / Enter</strong> move cells</span>
                            <span><strong>Type digits</strong> to enter</span>
                            <span><strong>A</strong> Absent</span>
                            <span><strong>Del</strong> clear</span>
                            <span><strong>F2 / Double-click</strong> edit</span>
                            <span><strong>Ctrl+V</strong> paste from Excel</span>
                        </div>
                        {dirtyCount > 0 && (
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                                Ctrl+S to save ({dirtyCount})
                            </span>
                        )}
                    </div>
                )}
                <div className="overflow-x-auto max-h-[calc(100vh-280px)] custom-scrollbar">
                    <table className="w-full border-collapse text-xs select-none">
                        <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200">
                            <tr>
                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-2.5 py-2.5 text-center font-bold w-10">
                                    #
                                </th>
                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-2.5 py-2.5 text-center font-bold whitespace-nowrap">
                                    GR #
                                </th>
                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-2.5 py-2.5 text-center font-bold whitespace-nowrap">
                                    Roll #
                                </th>
                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-3 py-2.5 text-left font-bold min-w-[170px]">
                                    Student Name
                                </th>
                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-3 py-2.5 text-left font-bold min-w-[140px]">
                                    Father Name
                                </th>
                                {subjects.map((sub, subIdx) => {
                                    const isColActive = activeCell?.subIdx === subIdx;
                                    return (
                                        <th
                                            key={sub.ID}
                                            className={`border-b border-r border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center font-bold min-w-[118px] transition-colors ${
                                                isColActive
                                                    ? "bg-primary-100/80 dark:bg-primary-500/20 text-primary-800 dark:text-primary-200"
                                                    : ""
                                            }`}
                                        >
                                            <div className="flex items-center justify-center gap-1">
                                                <span>{sub.SubjectName}</span>
                                                {!sub.canEdit && (
                                                    <Icon
                                                        icon="ph:lock-simple-bold"
                                                        className="w-3 h-3 text-slate-400 shrink-0"
                                                        title="Read-only"
                                                    />
                                                )}
                                            </div>
                                            <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                                                Max {fmtNum(sub.MaxMarks)} · Pass {fmtNum(sub.PassingMarks)}
                                            </div>
                                        </th>
                                    );
                                })}
                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center font-bold bg-slate-200/60 dark:bg-slate-800 whitespace-nowrap">
                                    <div>Grand Total</div>
                                    <div className="text-[10px] font-medium text-slate-500">({fmtNum(summary.maxTotal)})</div>
                                </th>
                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center font-bold bg-slate-200/60 dark:bg-slate-800">
                                    %
                                </th>
                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center font-bold bg-slate-200/60 dark:bg-slate-800">
                                    Grade
                                </th>
                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center font-bold bg-slate-200/60 dark:bg-slate-800">
                                    Position
                                </th>
                                <th className="border-b border-slate-200 dark:border-slate-700 px-2.5 py-2 text-center font-bold bg-slate-200/60 dark:bg-slate-800">
                                    Status
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredRows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={10 + subjects.length}
                                        className="py-12 text-center text-slate-400 text-sm"
                                    >
                                        No students found in this {exam.TargetType === "course" ? "batch" : "section"}.
                                    </td>
                                </tr>
                            ) : (
                                filteredRows.map((row, idx) => {
                                    const isRowActive = activeCell?.rowIdx === idx;
                                    return (
                                    <tr
                                        key={row.studentId}
                                        className={`transition-colors ${
                                            isRowActive
                                                ? "bg-primary-50/30 dark:bg-primary-500/5"
                                                : "hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                                        }`}
                                    >
                                        <td
                                            className={`border-b border-r border-slate-200 dark:border-slate-800 px-2.5 py-2 text-center tabular-nums font-semibold ${
                                                isRowActive
                                                    ? "bg-primary-100/80 dark:bg-primary-500/20 text-primary-700 dark:text-primary-200"
                                                    : "text-slate-500"
                                            }`}
                                        >
                                            {idx + 1}
                                        </td>
                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-2.5 py-2 text-center text-slate-600 dark:text-slate-300 tabular-nums">
                                            {row.grNumber || "—"}
                                        </td>
                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-2.5 py-2 text-center text-slate-600 dark:text-slate-300 tabular-nums">
                                            {row.rollNumber || "—"}
                                        </td>
                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-3 py-2 font-semibold text-slate-900 dark:text-white">
                                            {row.fullName}
                                        </td>
                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-3 py-2 text-slate-600 dark:text-slate-400">
                                            {row.fatherName || "—"}
                                        </td>

                                        {subjects.map((sub, subIdx) => {
                                            const cell = row.marks?.[sub.ID] || { rawValue: "", isAbsent: false, status: "Pending" };
                                            const key = `${row.studentId}:${sub.ID}`;
                                            const isDirtyCell = edits[key] !== undefined;
                                            const isFailOrAb = cell.isAbsent || cell.status === "Fail";
                                            const isSelected = activeCell?.rowIdx === idx && activeCell?.subIdx === subIdx;
                                            const isEditingThis = isSelected && editState !== null;

                                            return (
                                                <td
                                                    key={sub.ID}
                                                    ref={(el) => {
                                                        if (sub.canEdit) {
                                                            cellRefs.current[`${idx}:${subIdx}`] = el;
                                                        }
                                                    }}
                                                    tabIndex={sub.canEdit ? 0 : -1}
                                                    onClick={() => {
                                                        if (!sub.canEdit) return;
                                                        if (!isEditingThis) focusCell(idx, subIdx);
                                                    }}
                                                    onDoubleClick={() => {
                                                        if (!sub.canEdit) return;
                                                        startEditingCell(idx, subIdx, "caret");
                                                    }}
                                                    onKeyDown={(e) => handleCellKeyDown(e, idx, subIdx, row, sub, cell)}
                                                    onPaste={(e) => sub.canEdit && handleCellPaste(e, idx, subIdx)}
                                                    className={`relative border-b border-r border-slate-200 dark:border-slate-800 p-0 text-center outline-none transition-colors ${
                                                        sub.canEdit ? "cursor-cell group" : ""
                                                    } ${
                                                        isSelected
                                                            ? "ring-2 ring-inset ring-primary-500 bg-primary-50/50 dark:bg-primary-500/15 z-[1]"
                                                            : isDirtyCell
                                                                ? "bg-amber-50/70 dark:bg-amber-500/10"
                                                                : isFailOrAb
                                                                    ? "bg-rose-50/40 dark:bg-rose-500/5"
                                                                    : ""
                                                    }`}
                                                >
                                                    {sub.canEdit ? (
                                                        <div className="h-9 px-1.5 flex items-center justify-between gap-1">
                                                            {isEditingThis ? (
                                                                <input
                                                                    ref={activeInputRef}
                                                                    type="text"
                                                                    inputMode="decimal"
                                                                    value={cell.rawValue}
                                                                    onChange={(e) => handleMarkChange(row.studentId, sub, e.target.value)}
                                                                    onKeyDown={(e) => handleInputKeyDown(e, idx, subIdx, row, sub, cell)}
                                                                    onBlur={() => setEditState(null)}
                                                                    className="w-full h-7 px-1 bg-white dark:bg-slate-900 rounded text-center text-xs font-bold tabular-nums text-slate-900 dark:text-white focus:outline-none select-text"
                                                                />
                                                            ) : (
                                                                <>
                                                                    <div
                                                                        className={`flex-1 text-center text-xs font-semibold tabular-nums ${
                                                                            cell.isAbsent
                                                                                ? "text-rose-600 dark:text-rose-400 font-bold"
                                                                                : isFailOrAb
                                                                                    ? "text-rose-600 dark:text-rose-400"
                                                                                    : cell.rawValue !== ""
                                                                                        ? "text-slate-900 dark:text-slate-100"
                                                                                        : "text-slate-400"
                                                                        }`}
                                                                    >
                                                                        {cell.isAbsent
                                                                            ? "AB"
                                                                            : cell.rawValue !== ""
                                                                                ? cell.rawValue
                                                                                : "—"}
                                                                    </div>
                                                                    <button
                                                                        type="button"
                                                                        tabIndex={-1}
                                                                        onMouseDown={(e) => e.preventDefault()}
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleToggleAbsent(row.studentId, sub, cell.isAbsent);
                                                                            focusCell(idx, subIdx);
                                                                        }}
                                                                        title={cell.isAbsent ? "Clear Absent (or press A)" : "Mark Absent (or press A)"}
                                                                        className={`h-5 px-1 rounded text-[9px] font-bold border transition-opacity ${
                                                                            cell.isAbsent
                                                                                ? "bg-rose-600 border-rose-600 text-white opacity-100"
                                                                                : isSelected
                                                                                    ? "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-500 hover:text-rose-600 opacity-100"
                                                                                    : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100"
                                                                        }`}
                                                                    >
                                                                        AB
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="px-2 py-2">
                                                            <span
                                                                className={`font-semibold tabular-nums ${
                                                                    isFailOrAb ? "text-rose-600" : "text-slate-700 dark:text-slate-200"
                                                                }`}
                                                            >
                                                                {cell.isAbsent
                                                                    ? "AB"
                                                                    : cell.obtainedMarks !== null && cell.obtainedMarks !== undefined
                                                                        ? fmtNum(cell.obtainedMarks)
                                                                        : "—"}
                                                            </span>
                                                        </div>
                                                    )}
                                                </td>
                                            );
                                        })}

                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-2.5 py-2 text-center font-bold tabular-nums bg-slate-50/70 dark:bg-slate-900/40 text-slate-900 dark:text-white">
                                            {row.status === "Pending" && row.obtainedTotal === 0 ? "—" : fmtNum(row.obtainedTotal)}
                                        </td>
                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-2.5 py-2 text-center tabular-nums bg-slate-50/70 dark:bg-slate-900/40 text-slate-700 dark:text-slate-200">
                                            {row.status === "Pending" && row.obtainedTotal === 0 ? "—" : `${row.percentage}%`}
                                        </td>
                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-2.5 py-2 text-center font-bold bg-slate-50/70 dark:bg-slate-900/40">
                                            <span
                                                className={
                                                    row.grade === "F"
                                                        ? "text-rose-600"
                                                        : row.grade === "A+" || row.grade === "A"
                                                            ? "text-emerald-600"
                                                            : "text-slate-800 dark:text-slate-100"
                                                }
                                            >
                                                {row.grade}
                                            </span>
                                        </td>
                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-2.5 py-2 text-center font-bold bg-slate-50/70 dark:bg-slate-900/40">
                                            {row.position !== "—" ? (
                                                <span
                                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                                        row.positionRank === 1
                                                            ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                                            : row.positionRank === 2
                                                                ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                                                                : row.positionRank === 3
                                                                    ? "bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300"
                                                                    : "text-slate-700 dark:text-slate-300"
                                                    }`}
                                                >
                                                    {row.position}
                                                </span>
                                            ) : (
                                                <span className="text-slate-400">—</span>
                                            )}
                                        </td>
                                        <td className="border-b border-slate-200 dark:border-slate-800 px-2.5 py-2 text-center bg-slate-50/70 dark:bg-slate-900/40">
                                            {row.status === "Pass" ? (
                                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-[11px] font-bold">
                                                    Pass
                                                </span>
                                            ) : row.status === "Fail" ? (
                                                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 text-[11px] font-bold">
                                                    Fail
                                                </span>
                                            ) : (
                                                <span className="text-slate-400">—</span>
                                            )}
                                        </td>
                                    </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Print Preview Modal (Filled Marksheet or Blank Marksheet) */}
            <MarksheetPrintView
                isOpen={Boolean(printMode)}
                onClose={() => setPrintMode(null)}
                school={school}
                exam={exam}
                subjects={subjects}
                rows={computedRows}
                summary={summary}
                blank={printMode === "blank"}
            />
        </div>
    );
};

export default ExamMarksGrid;
