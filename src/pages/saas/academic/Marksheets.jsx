import React, { useEffect, useMemo, useState } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import { get, post, put, del } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import ExamMarksGrid from "@/components/academic/ExamMarksGrid";
import MarksheetPrintView from "@/components/academic/MarksheetPrintView";
import DateSheetPrintView from "@/components/academic/DateSheetPrintView";

const STATUS_OPTIONS = [
    { value: "Open", label: "Open (Editable)" },
    { value: "Locked", label: "Locked" },
    { value: "Published", label: "Published" },
];

const parseJsonList = (val) => {
    if (Array.isArray(val)) return val.filter(Boolean);
    if (typeof val === "string") {
        try {
            const parsed = JSON.parse(val);
            return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
        } catch {
            return [];
        }
    }
    return [];
};

const fmtTime = (t) => {
    if (!t) return "";
    const m = moment(String(t).trim(), ["HH:mm:ss", "HH:mm", "h:mm A", "hh:mm A"], true);
    return m.isValid() ? m.format("hh:mm A") : String(t);
};

const Marksheets = () => {
    const [loading, setLoading] = useState(true);
    const [groups, setGroups] = useState([]);
    const [ungroupedExams, setUngroupedExams] = useState([]);

    // Active navigation states
    const [openedGroupId, setOpenedGroupId] = useState(null);
    const [groupActiveTab, setGroupActiveTab] = useState("classes"); // "classes" | "datesheet"
    const [openedExamId, setOpenedExamId] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");

    // Metadata for modals
    const [academicYears, setAcademicYears] = useState([]);
    const [classes, setClasses] = useState([]);
    const [allSubjects, setAllSubjects] = useState([]);
    const [courses, setCourses] = useState([]);
    const [batches, setBatches] = useState([]);

    // Parent Exam (Group) Create / Edit Modal
    const [groupModalOpen, setGroupModalOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState(null);
    const [savingGroup, setSavingGroup] = useState(false);
    const [groupForm, setGroupForm] = useState({
        title: "",
        academicYearID: "",
        startDate: "",
        endDate: "",
        status: "Open",
        instructions: "",
    });

    // Add / Edit Class or Course Sheet inside an Exam Group Modal
    const [sheetModalOpen, setSheetModalOpen] = useState(false);
    const [editingSheet, setEditingSheet] = useState(null);
    const [savingSheet, setSavingSheet] = useState(false);
    const [defaultTiming, setDefaultTiming] = useState({ startTime: "", endTime: "" });
    const [sheetForm, setSheetForm] = useState({
        targetType: "class",
        classID: "",
        sectionIDs: [],
        courseID: "",
        batchID: "",
        subjects: [],
    });

    // Print state for Marksheets (Filled/Blank) & Date Sheets
    const [quickPrint, setQuickPrint] = useState(null);
    const [loadingPrintId, setLoadingPrintId] = useState(null);
    const [dateSheetModal, setDateSheetModal] = useState(null); // { school, title, subtitle, academicYearName, instructions, targets, papers, mode, showTargetColumn }
    const [loadingDateSheetId, setLoadingDateSheetId] = useState(null);

    // Date Sheet tab view options inside opened Exam Group
    const [dsLayoutMode, setDsLayoutMode] = useState("matrix"); // "matrix" | "list"
    const [dsFilterTarget, setDsFilterTarget] = useState("all");

    const fetchGroups = async () => {
        try {
            setLoading(true);
            const res = await get("/exams/groups");
            const data = res?.data || res || {};
            setGroups(Array.isArray(data.groups) ? data.groups : []);
            setUngroupedExams(Array.isArray(data.ungroupedExams) ? data.ungroupedExams : []);
        } catch (err) {
            toast.error(err?.response?.data || "Failed to load exams");
        } finally {
            setLoading(false);
        }
    };

    const fetchMeta = async () => {
        try {
            const [yrRes, clsRes, subRes, crsRes, batchRes] = await Promise.all([
                get("/academic/years").catch(() => ({ data: [] })),
                get("/academic/classes").catch(() => ({ data: [] })),
                get("/academic/subjects").catch(() => ({ data: [] })),
                get("/courses").catch(() => ({ data: [] })),
                get("/courses/batches/all").catch(() => ({ data: [] })),
            ]);
            if (Array.isArray(yrRes?.data)) setAcademicYears(yrRes.data);
            if (Array.isArray(clsRes?.data)) setClasses(clsRes.data);
            if (Array.isArray(subRes?.data)) setAllSubjects(subRes.data);
            if (Array.isArray(crsRes?.data)) setCourses(crsRes.data);
            if (Array.isArray(batchRes?.data)) setBatches(batchRes.data);
        } catch {
            // ignore
        }
    };

    useEffect(() => {
        fetchGroups();
        fetchMeta();
    }, []);

    const activeGroup = useMemo(
        () => groups.find((g) => Number(g.ID) === Number(openedGroupId)) || null,
        [groups, openedGroupId]
    );

    const availableSections = useMemo(() => {
        const cls = classes.find((c) => String(c.ID) === String(sheetForm.classID));
        return parseJsonList(cls?.sections);
    }, [classes, sheetForm.classID]);

    const availableBatches = useMemo(() => {
        if (!sheetForm.courseID) return [];
        return batches.filter((b) => String(b.CourseID) === String(sheetForm.courseID));
    }, [batches, sheetForm.courseID]);

    const academicYearOptions = useMemo(
        () => academicYears.map((y) => ({ value: String(y.ID), label: y.Name })),
        [academicYears]
    );
    const classOptions = useMemo(
        () => classes.map((c) => ({ value: String(c.ID), label: c.Name })),
        [classes]
    );
    const courseOptions = useMemo(
        () => courses.map((c) => ({ value: String(c.ID), label: c.Title })),
        [courses]
    );
    const batchOptions = useMemo(
        () => availableBatches.map((b) => ({ value: String(b.ID), label: b.BatchName })),
        [availableBatches]
    );

    // Track already-added class sections / course batches inside activeGroup
    const existingSectionKeySet = useMemo(() => {
        const set = new Set();
        (activeGroup?.exams || []).forEach((ex) => {
            if (ex.TargetType === "class" && ex.ClassID && ex.SectionID) {
                set.add(`${ex.ClassID}:${ex.SectionID}`);
            }
        });
        return set;
    }, [activeGroup]);

    const existingBatchSet = useMemo(() => {
        const set = new Set();
        (activeGroup?.exams || []).forEach((ex) => {
            if (ex.TargetType === "course" && ex.BatchID) {
                set.add(String(ex.BatchID));
            }
        });
        return set;
    }, [activeGroup]);

    // ─── Parent Exam Group Modal Handlers ────────────────────────────────────
    const openCreateGroupModal = () => {
        const activeYr = academicYears.find((y) => y.IsActive) || academicYears[0];
        setEditingGroup(null);
        setGroupForm({
            title: "",
            academicYearID: activeYr?.ID ? String(activeYr.ID) : "",
            startDate: "",
            endDate: "",
            status: "Open",
            instructions: "1. Students must report 15 minutes before the scheduled paper timing.\n2. Bring your official Student ID card and required stationery.",
        });
        setGroupModalOpen(true);
    };

    const openEditGroupModal = (grp) => {
        setEditingGroup(grp);
        setGroupForm({
            title: grp.Title || "",
            academicYearID: grp.AcademicYearID ? String(grp.AcademicYearID) : "",
            startDate: grp.StartDate ? moment(grp.StartDate).format("YYYY-MM-DD") : "",
            endDate: grp.EndDate ? moment(grp.EndDate).format("YYYY-MM-DD") : "",
            status: grp.Status || "Open",
            instructions: grp.Instructions || "",
        });
        setGroupModalOpen(true);
    };

    const handleSaveGroup = async (e) => {
        e.preventDefault();
        if (!groupForm.title.trim()) {
            toast.error("Please enter an exam title");
            return;
        }
        try {
            setSavingGroup(true);
            const payload = {
                title: groupForm.title.trim(),
                academicYearID: groupForm.academicYearID || null,
                startDate: groupForm.startDate || null,
                endDate: groupForm.endDate || null,
                status: groupForm.status,
                instructions: groupForm.instructions || null,
            };
            if (editingGroup) {
                await put(`/exams/groups/${editingGroup.ID}`, payload);
                toast.success("Exam updated!");
                setGroupModalOpen(false);
                fetchGroups();
            } else {
                const res = await post("/exams/groups", payload);
                const newId = res?.data?.id || res?.id;
                toast.success("Exam created! Now add classes & paper dates.");
                setGroupModalOpen(false);
                await fetchGroups();
                if (newId) {
                    setOpenedGroupId(newId);
                    setGroupActiveTab("classes");
                }
            }
        } catch (err) {
            toast.error(err?.response?.data || "Failed to save exam");
        } finally {
            setSavingGroup(false);
        }
    };

    const handleDeleteGroup = async (grp) => {
        if (!window.confirm(`Delete "${grp.Title}" along with all its classes, date sheet, and entered marks?`)) return;
        try {
            await del(`/exams/groups/${grp.ID}`);
            toast.success("Exam deleted");
            if (Number(openedGroupId) === Number(grp.ID)) {
                setOpenedGroupId(null);
            }
            fetchGroups();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to delete exam");
        }
    };

    // ─── Add / Edit Class or Course Sheet inside Exam Group ──────────────────
    const openAddSheetModal = () => {
        const defaultTarget = classes.length > 0 ? "class" : "course";
        setEditingSheet(null);
        setDefaultTiming({ startTime: "", endTime: "" });
        setSheetForm({
            targetType: defaultTarget,
            classID: "",
            sectionIDs: [],
            courseID: "",
            batchID: "",
            subjects: [],
        });
        setSheetModalOpen(true);
    };

    const openEditSheetModal = (sheet) => {
        setEditingSheet(sheet);
        setDefaultTiming({ startTime: "", endTime: "" });
        setSheetForm({
            targetType: sheet.TargetType || "class",
            classID: sheet.ClassID ? String(sheet.ClassID) : "",
            sectionIDs: sheet.SectionID ? [String(sheet.SectionID)] : [],
            courseID: sheet.CourseID ? String(sheet.CourseID) : "",
            batchID: sheet.BatchID ? String(sheet.BatchID) : "",
            subjects: (sheet.subjects || []).map((s) => ({
                id: s.ID,
                subjectID: s.SubjectID || null,
                subjectName: s.SubjectName || "",
                paperDate: s.PaperDate ? moment(s.PaperDate).format("YYYY-MM-DD") : "",
                startTime: s.StartTime || "",
                endTime: s.EndTime || "",
                room: s.Room || "",
                maxMarks: s.MaxMarks !== null && s.MaxMarks !== undefined ? String(Number(s.MaxMarks)) : "",
                passingMarks: s.PassingMarks !== null && s.PassingMarks !== undefined ? String(Number(s.PassingMarks)) : "",
            })),
        });
        setSheetModalOpen(true);
    };

    const handleSelectClassForSheet = (nextClassId) => {
        const cls = classes.find((c) => String(c.ID) === String(nextClassId));
        const assignedSubs = parseJsonList(cls?.subjects);
        const rawSubs = assignedSubs.length > 0 ? assignedSubs : allSubjects;
        const seen = new Set();
        const mappedSubs = rawSubs.filter((s) => {
            const key = String(s.ID || s.SubjectID || s.Name || s.SubjectName || "");
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        });
        const clsSections = parseJsonList(cls?.sections);
        // Pre-select all sections of this class that are not already added to the current exam group
        const unaddedSectionIds = clsSections
            .filter((sec) => !existingSectionKeySet.has(`${nextClassId}:${sec.ID}`))
            .map((sec) => String(sec.ID));

        setSheetForm((prev) => ({
            ...prev,
            classID: nextClassId,
            sectionIDs: unaddedSectionIds,
            subjects: mappedSubs.map((s) => ({
                subjectID: s.ID || s.SubjectID || null,
                subjectName: s.Name || s.SubjectName || "",
                paperDate: "",
                startTime: defaultTiming.startTime || "",
                endTime: defaultTiming.endTime || "",
                room: "",
                maxMarks: "",
                passingMarks: "",
            })),
        }));
    };

    const handleSelectCourseForSheet = (nextCourseId) => {
        const crs = courses.find((c) => String(c.ID) === String(nextCourseId));
        setSheetForm((prev) => ({
            ...prev,
            courseID: nextCourseId,
            batchID: "",
            subjects: crs
                ? [
                      {
                          subjectID: null,
                          subjectName: crs.Title || "Theory",
                          paperDate: "",
                          startTime: defaultTiming.startTime || "",
                          endTime: defaultTiming.endTime || "",
                          room: "",
                          maxMarks: "",
                          passingMarks: "",
                      },
                  ]
                : [],
        }));
    };

    const toggleSectionSelection = (secId) => {
        const strId = String(secId);
        setSheetForm((prev) => {
            const exists = prev.sectionIDs.includes(strId);
            return {
                ...prev,
                sectionIDs: exists ? prev.sectionIDs.filter((id) => id !== strId) : [...prev.sectionIDs, strId],
            };
        });
    };

    const addSubjectRow = () => {
        setSheetForm((prev) => ({
            ...prev,
            subjects: [
                ...prev.subjects,
                {
                    subjectID: null,
                    subjectName: "",
                    paperDate: "",
                    startTime: defaultTiming.startTime || "",
                    endTime: defaultTiming.endTime || "",
                    room: "",
                    maxMarks: "",
                    passingMarks: "",
                },
            ],
        }));
    };

    const updateSubjectRow = (idx, patchObj) => {
        setSheetForm((prev) => ({
            ...prev,
            subjects: prev.subjects.map((row, i) => (i === idx ? { ...row, ...patchObj } : row)),
        }));
    };

    const removeSubjectRow = (idx) => {
        setSheetForm((prev) => ({
            ...prev,
            subjects: prev.subjects.filter((_, i) => i !== idx),
        }));
    };

    const applyDefaultTimingToAll = () => {
        if (!defaultTiming.startTime && !defaultTiming.endTime) {
            toast.info("Enter a Start Time or End Time first");
            return;
        }
        setSheetForm((prev) => ({
            ...prev,
            subjects: prev.subjects.map((row) => ({
                ...row,
                startTime: defaultTiming.startTime || row.startTime,
                endTime: defaultTiming.endTime || row.endTime,
            })),
        }));
        toast.success("Applied timing to all subjects");
    };

    const handleSaveSheet = async (e) => {
        e.preventDefault();
        if (!editingSheet) {
            if (sheetForm.targetType === "class" && (!sheetForm.classID || sheetForm.sectionIDs.length === 0)) {
                toast.error("Please select a Class and at least one Section");
                return;
            }
            if (sheetForm.targetType === "course" && (!sheetForm.courseID || !sheetForm.batchID)) {
                toast.error("Please select a Course and Batch");
                return;
            }
        }

        const validSubjects = sheetForm.subjects.filter((s) => String(s.subjectName || "").trim());
        if (validSubjects.length === 0) {
            toast.error("Please add at least one subject / paper");
            return;
        }

        const preparedSubjects = [];
        for (const sub of validSubjects) {
            const name = String(sub.subjectName || "").trim();
            if (!sub.paperDate) {
                toast.error(`Please select the Exam Date for "${name}"`);
                return;
            }
            const rawMax = String(sub.maxMarks ?? "").trim();
            const rawPass = String(sub.passingMarks ?? "").trim();
            const maxM = Number(rawMax);
            const passM = rawPass === "" ? NaN : Number(rawPass);

            if (!rawMax || !Number.isFinite(maxM) || maxM <= 0) {
                toast.error(`Please enter valid Max Marks (> 0) for "${name}"`);
                return;
            }
            if (rawPass === "" || !Number.isFinite(passM) || passM < 0) {
                toast.error(`Please enter valid Passing Marks (>= 0) for "${name}"`);
                return;
            }
            if (passM > maxM) {
                toast.error(`Passing Marks cannot exceed Max Marks (${maxM}) for "${name}"`);
                return;
            }

            preparedSubjects.push({
                id: sub.id || undefined,
                subjectID: sub.subjectID || null,
                subjectName: name,
                paperDate: sub.paperDate || null,
                startTime: sub.startTime || null,
                endTime: sub.endTime || null,
                room: sub.room || null,
                maxMarks: maxM,
                passingMarks: passM,
            });
        }

        try {
            setSavingSheet(true);
            if (editingSheet) {
                await put(`/exams/${editingSheet.ID}`, {
                    title: editingSheet.Title,
                    academicYearID: editingSheet.AcademicYearID,
                    status: editingSheet.Status,
                    subjects: preparedSubjects,
                });
                toast.success("Class schedule & subjects updated!");
            } else {
                await post("/exams", {
                    examGroupID: activeGroup?.ID || null,
                    title: activeGroup?.Title || "Examination",
                    academicYearID: activeGroup?.AcademicYearID || null,
                    status: activeGroup?.Status || "Open",
                    targetType: sheetForm.targetType,
                    classID: sheetForm.targetType === "class" ? sheetForm.classID : null,
                    sectionIDs: sheetForm.targetType === "class" ? sheetForm.sectionIDs : [],
                    courseID: sheetForm.targetType === "course" ? sheetForm.courseID : null,
                    batchID: sheetForm.targetType === "course" ? sheetForm.batchID : null,
                    subjects: preparedSubjects,
                });
                toast.success("Added to exam with date sheet!");
            }
            setSheetModalOpen(false);
            fetchGroups();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to save class schedule");
        } finally {
            setSavingSheet(false);
        }
    };

    const handleDeleteSheet = async (sheet) => {
        const lbl =
            sheet.TargetType === "course"
                ? `${sheet.CourseTitle} — ${sheet.BatchName}`
                : `${sheet.ClassName} — Section ${sheet.SectionName}`;
        if (!window.confirm(`Remove "${lbl}" and all its entered marks from this exam?`)) return;
        try {
            await del(`/exams/${sheet.ID}`);
            toast.success("Removed from exam");
            fetchGroups();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to remove");
        }
    };

    // ─── Print Marksheet (Filled / Blank) ────────────────────────────────────
    const handleQuickPrint = async (exam, blank) => {
        try {
            setLoadingPrintId(`${exam.ID}-${blank ? "blank" : "filled"}`);
            const res = await get(`/exams/${exam.ID}/sheet`);
            const data = res?.data || res || {};
            setQuickPrint({
                school: data.school,
                exam: data.exam,
                subjects: data.subjects || [],
                rows: data.rows || [],
                summary: data.summary || null,
                blank,
            });
        } catch (err) {
            toast.error("Failed to load marksheet for printing");
        } finally {
            setLoadingPrintId(null);
        }
    };

    // ─── Print Date Sheet (Master Group OR Single Class) ─────────────────────
    const handleOpenGroupDateSheet = async (grp, opts = {}) => {
        try {
            setLoadingDateSheetId(`group-${grp.ID}`);
            const res = await get(`/exams/groups/${grp.ID}/datesheet`);
            const data = res?.data || res || {};
            const allTargets = data.targets || [];
            let papers = data.papers || [];
            let targets = allTargets;
            let subtitle = "";
            let mode = opts.mode || (allTargets.length > 1 ? "matrix" : "list");

            if (opts.filterTargetKey && opts.filterTargetKey !== "all") {
                papers = papers.filter((p) => p.targetKey === opts.filterTargetKey);
                targets = allTargets.filter((t) => t.key === opts.filterTargetKey);
                subtitle = targets[0]?.label || "";
                mode = "list";
            }

            setDateSheetModal({
                school: data.school,
                title: data.group?.Title || grp.Title,
                subtitle,
                academicYearName: data.group?.AcademicYearName || grp.AcademicYearName || "",
                instructions: data.group?.Instructions || grp.Instructions || "",
                targets,
                papers,
                mode,
                showTargetColumn: mode === "list" && (!opts.filterTargetKey || opts.filterTargetKey === "all"),
            });
        } catch (err) {
            toast.error(err?.response?.data || "Failed to load date sheet");
        } finally {
            setLoadingDateSheetId(null);
        }
    };

    const handleOpenSingleSheetDateSheet = async (sheet) => {
        try {
            setLoadingDateSheetId(`sheet-${sheet.ID}`);
            const res = await get(`/exams/${sheet.ID}/sheet`);
            const data = res?.data || res || {};
            const targetLabel =
                sheet.TargetType === "course"
                    ? `${sheet.CourseTitle || "Course"}${sheet.BatchName ? ` — ${sheet.BatchName}` : ""}`
                    : `${sheet.ClassName || "Class"}${sheet.SectionName ? ` — Section ${sheet.SectionName}` : ""}`;
            const papers = (data.subjects || [])
                .map((s) => ({
                    id: s.ID,
                    targetLabel,
                    subjectName: s.SubjectName,
                    paperDate: s.PaperDate ? String(s.PaperDate).slice(0, 10) : null,
                    startTime: s.StartTime || null,
                    endTime: s.EndTime || null,
                    room: s.Room || null,
                    maxMarks: Number(s.MaxMarks),
                    passingMarks: Number(s.PassingMarks),
                }))
                .sort((a, b) => String(a.paperDate || "9999").localeCompare(String(b.paperDate || "9999")));

            setDateSheetModal({
                school: data.school,
                title: activeGroup?.Title || sheet.Title,
                subtitle: targetLabel,
                academicYearName: activeGroup?.AcademicYearName || sheet.AcademicYearName || "",
                instructions: activeGroup?.Instructions || "",
                targets: [],
                papers,
                mode: "list",
                showTargetColumn: false,
            });
        } catch (err) {
            toast.error("Failed to load date sheet");
        } finally {
            setLoadingDateSheetId(null);
        }
    };

    // Build inline date sheet preview for activeGroup
    const activeGroupDateSheetPreview = useMemo(() => {
        if (!activeGroup) return { targets: [], papers: [], uniqueDates: [], cellMap: new Map() };
        const exams = activeGroup.exams || [];
        const targetMap = new Map();
        const dedupMap = new Map();
        const papers = [];

        for (const ex of exams) {
            const isCourse = ex.TargetType === "course";
            const targetKey = isCourse ? `course:${ex.CourseID}:${ex.BatchID}` : `class:${ex.ClassID}`;
            const targetLabel = isCourse
                ? `${ex.CourseTitle || "Course"}${ex.BatchName ? ` — ${ex.BatchName}` : ""}`
                : ex.ClassName || "Class";
            const sectionLabel = isCourse ? ex.BatchName || "" : ex.SectionName || "";

            if (!targetMap.has(targetKey)) {
                targetMap.set(targetKey, { key: targetKey, targetType: ex.TargetType, label: targetLabel, sections: new Set() });
            }
            if (sectionLabel) targetMap.get(targetKey).sections.add(sectionLabel);

            for (const s of ex.subjects || []) {
                const pDate = s.PaperDate ? String(s.PaperDate).slice(0, 10) : null;
                const dedupKey = `${targetKey}|${s.SubjectID || s.SubjectName}|${pDate || ""}|${s.StartTime || ""}|${s.EndTime || ""}`;
                if (dedupMap.has(dedupKey)) {
                    const prev = dedupMap.get(dedupKey);
                    if (sectionLabel && !prev.sections.includes(sectionLabel)) prev.sections.push(sectionLabel);
                } else {
                    const item = {
                        id: s.ID,
                        targetKey,
                        targetType: ex.TargetType,
                        targetLabel,
                        sections: sectionLabel ? [sectionLabel] : [],
                        subjectName: s.SubjectName,
                        paperDate: pDate,
                        startTime: s.StartTime || null,
                        endTime: s.EndTime || null,
                        room: s.Room || null,
                        maxMarks: Number(s.MaxMarks),
                    };
                    dedupMap.set(dedupKey, item);
                    papers.push(item);
                }
            }
        }

        papers.sort((a, b) => {
            if (a.paperDate && !b.paperDate) return -1;
            if (!a.paperDate && b.paperDate) return 1;
            if (a.paperDate !== b.paperDate) return String(a.paperDate).localeCompare(String(b.paperDate));
            if ((a.startTime || "") !== (b.startTime || "")) return String(a.startTime || "").localeCompare(String(b.startTime || ""));
            return String(a.targetLabel).localeCompare(String(b.targetLabel));
        });

        const targets = [...targetMap.values()].map((t) => ({
            ...t,
            sections: [...t.sections],
        }));

        const filteredPapers =
            dsFilterTarget === "all" ? papers : papers.filter((p) => p.targetKey === dsFilterTarget);
        const filteredTargets =
            dsFilterTarget === "all" ? targets : targets.filter((t) => t.key === dsFilterTarget);

        const dateSet = new Set();
        const cellMap = new Map();
        filteredPapers.forEach((p) => {
            const dKey = p.paperDate || "__TBD__";
            dateSet.add(dKey);
            const cKey = `${dKey}::${p.targetKey}`;
            if (!cellMap.has(cKey)) cellMap.set(cKey, []);
            cellMap.get(cKey).push(p);
        });
        const uniqueDates = [...dateSet].sort((a, b) => {
            if (a === "__TBD__") return 1;
            if (b === "__TBD__") return -1;
            return a.localeCompare(b);
        });

        return { targets, filteredTargets, papers: filteredPapers, uniqueDates, cellMap };
    }, [activeGroup, dsFilterTarget]);

    const filteredGroups = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return groups;
        return groups.filter((g) => {
            const childNames = (g.exams || [])
                .map((e) => [e.ClassName, e.SectionName, e.CourseTitle, e.BatchName].filter(Boolean).join(" "))
                .join(" ");
            return [g.Title, g.AcademicYearName, g.Status, childNames]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(q);
        });
    }, [groups, searchQuery]);

    // ─── Helper: Render a single Class/Course Marks Sheet Card ───────────────
    const renderSheetCard = (exam) => {
        const isCourse = exam.TargetType === "course";
        const targetLabel = isCourse
            ? `${exam.CourseTitle || "Course"} — ${exam.BatchName || "Batch"}`
            : `${exam.ClassName || "Class"} — Section ${exam.SectionName || ""}`;
        const isLoadingFilled = loadingPrintId === `${exam.ID}-filled`;
        const isLoadingBlank = loadingPrintId === `${exam.ID}-blank`;
        const isBusyPrinting = isLoadingFilled || isLoadingBlank;
        const isLoadingDs = loadingDateSheetId === `sheet-${exam.ID}`;

        return (
            <div
                key={exam.ID}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#14161F] p-4 flex flex-col justify-between gap-3.5 hover:border-primary-300 dark:hover:border-primary-500/40 transition-all"
            >
                <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-1 text-[11px] font-bold uppercase tracking-wide">
                                <span
                                    className={
                                        isCourse
                                            ? "text-violet-600 dark:text-violet-400"
                                            : "text-sky-600 dark:text-sky-400"
                                    }
                                >
                                    {isCourse ? "Course / Batch" : "Class / Section"}
                                </span>
                                <span className="text-slate-400">·</span>
                                <span
                                    className={
                                        exam.Status === "Open"
                                            ? "text-emerald-600 dark:text-emerald-400"
                                            : exam.Status === "Published"
                                                ? "text-primary-600 dark:text-primary-400"
                                                : "text-amber-600 dark:text-amber-400"
                                    }
                                >
                                    {exam.Status}
                                </span>
                            </div>
                            <h4 className="text-base font-bold text-slate-900 dark:text-white truncate mb-0 mt-1.5">
                                {openedGroupId ? targetLabel : exam.Title}
                            </h4>
                            {!openedGroupId && (
                                <p className="text-xs text-primary-600 dark:text-primary-400 font-semibold truncate mb-0 mt-0.5">
                                    {targetLabel}
                                </p>
                            )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                type="button"
                                disabled={isLoadingDs}
                                onClick={() => handleOpenSingleSheetDateSheet(exam)}
                                title="Print Date Sheet for this class"
                                className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-primary-50 dark:hover:bg-primary-500/15 hover:text-primary-600 disabled:opacity-50 transition-colors"
                            >
                                <Icon
                                    icon={isLoadingDs ? "ph:spinner-gap-bold" : "ph:calendar-check-bold"}
                                    className={`w-[18px] h-[18px] ${isLoadingDs ? "animate-spin" : ""}`}
                                />
                            </button>
                            <button
                                type="button"
                                onClick={() => openEditSheetModal(exam)}
                                title="Edit Subjects & Dates"
                                className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 transition-colors"
                            >
                                <Icon icon="ph:pencil-simple-bold" className="w-[18px] h-[18px]" />
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDeleteSheet(exam)}
                                title="Remove from Exam"
                                className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 transition-colors"
                            >
                                <Icon icon="ph:trash-bold" className="w-[18px] h-[18px]" />
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                            <Icon icon="ph:books-duotone" className="w-3.5 h-3.5" />
                            {exam.SubjectCount || 0} {(exam.SubjectCount || 0) === 1 ? "Paper" : "Papers"}
                        </span>
                        {exam.ExamDate && (
                            <span className="inline-flex items-center gap-1">
                                <Icon icon="ph:calendar-blank-duotone" className="w-3.5 h-3.5" />
                                Starts {moment(exam.ExamDate).format("DD MMM YYYY")}
                            </span>
                        )}
                    </div>

                    {Array.isArray(exam.subjects) && exam.subjects.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {exam.subjects.slice(0, 6).map((s) => (
                                <span
                                    key={s.ID}
                                    className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-300"
                                >
                                    {s.SubjectName}
                                    {s.PaperDate ? ` · ${moment(s.PaperDate).format("DD MMM")}` : ""}
                                    {` (${Number(s.MaxMarks)})`}
                                </span>
                            ))}
                            {exam.subjects.length > 6 && (
                                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-500">
                                    +{exam.subjects.length - 6} more
                                </span>
                            )}
                        </div>
                    )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setOpenedExamId(exam.ID)}
                        className="flex-1 h-8 px-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                        <Icon icon="ph:table-bold" className="w-3.5 h-3.5" />
                        <span>Open Sheet</span>
                    </button>
                    <button
                        type="button"
                        disabled={isBusyPrinting}
                        onClick={() => handleQuickPrint(exam, false)}
                        title="Print Marksheet"
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                        <Icon
                            icon={isLoadingFilled ? "ph:spinner-gap-bold" : "ph:printer-duotone"}
                            className={`w-3.5 h-3.5 text-primary-500 ${isLoadingFilled ? "animate-spin" : ""}`}
                        />
                        <span>{isLoadingFilled ? "Please wait..." : "Print"}</span>
                    </button>
                    <button
                        type="button"
                        disabled={isBusyPrinting}
                        onClick={() => handleQuickPrint(exam, true)}
                        title="Print Blank Sheet (No Marks)"
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                        <Icon
                            icon={isLoadingBlank ? "ph:spinner-gap-bold" : "ph:file-dashed-duotone"}
                            className={`w-3.5 h-3.5 text-slate-500 ${isLoadingBlank ? "animate-spin" : ""}`}
                        />
                        <span>{isLoadingBlank ? "Please wait..." : "Blank"}</span>
                    </button>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-5 animate-fade-in">
            <PageHeader
                icon="ph:exam-duotone"
                title="Marksheets & Exams"
                description="Create examinations, assign classes with per-subject paper dates, print Date Sheets, and manage marksheets."
            />

            {/* LEVEL 3: Opened Marks Entry Spreadsheet */}
            {openedExamId ? (
                <ExamMarksGrid
                    examId={openedExamId}
                    scope="master"
                    onBack={() => {
                        setOpenedExamId(null);
                        fetchGroups();
                    }}
                    onExamUpdated={fetchGroups}
                />
            ) : activeGroup ? (
                /* LEVEL 2: Opened Exam Term Detail (Classes + Date Sheet) */
                <div className="space-y-4">
                    {/* Top Exam Header Bar (Cardless) */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide">
                                    <span
                                        className={
                                            activeGroup.Status === "Open"
                                                ? "text-emerald-600 dark:text-emerald-400"
                                                : activeGroup.Status === "Published"
                                                    ? "text-primary-600 dark:text-primary-400"
                                                    : "text-amber-600 dark:text-amber-400"
                                        }
                                    >
                                        {activeGroup.Status}
                                    </span>
                                    {activeGroup.AcademicYearName && (
                                        <>
                                            <span className="text-slate-400">·</span>
                                            <span className="text-slate-500 dark:text-slate-400">
                                                {activeGroup.AcademicYearName}
                                            </span>
                                        </>
                                    )}
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate mb-0 mt-0.5">
                                    {activeGroup.Title}
                                </h3>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                disabled={loadingDateSheetId === `group-${activeGroup.ID}` || (activeGroup.exams || []).length === 0}
                                onClick={() =>
                                    handleOpenGroupDateSheet(activeGroup, {
                                        mode: dsLayoutMode,
                                        filterTargetKey: dsFilterTarget,
                                    })
                                }
                                className="h-9 px-3.5 rounded-lg border border-primary-200 dark:border-primary-500/40 bg-primary-50 dark:bg-primary-500/15 hover:bg-primary-100 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-primary-700 dark:text-primary-300 inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                                <Icon
                                    icon={loadingDateSheetId === `group-${activeGroup.ID}` ? "ph:spinner-gap-bold" : "ph:printer-duotone"}
                                    className={`w-4 h-4 ${loadingDateSheetId === `group-${activeGroup.ID}` ? "animate-spin" : ""}`}
                                />
                                <span>
                                    {loadingDateSheetId === `group-${activeGroup.ID}` ? "Please wait..." : "Print Date Sheet"}
                                </span>
                            </button>
                            <Button
                                text="Add Class / Course"
                                icon="ph:plus-bold"
                                className="btn-primary h-9 pl-4 pr-4 text-xs whitespace-nowrap"
                                onClick={openAddSheetModal}
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    setOpenedGroupId(null);
                                    setDsFilterTarget("all");
                                }}
                                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                                <Icon icon="ph:arrow-left-bold" className="w-4 h-4" />
                                <span>All Exams</span>
                            </button>
                        </div>
                    </div>

                    {/* Inner Tabs: Classes & Marksheets | Date Sheet Preview */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setGroupActiveTab("classes")}
                                className={`h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                                    groupActiveTab === "classes"
                                        ? "bg-primary-600 text-white shadow-sm"
                                        : "bg-white dark:bg-[#14161F] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                                }`}
                            >
                                <Icon icon="ph:chalkboard-teacher-duotone" className="w-4 h-4" />
                                <span>Classes &amp; Marksheets ({(activeGroup.exams || []).length})</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setGroupActiveTab("datesheet")}
                                className={`h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                                    groupActiveTab === "datesheet"
                                        ? "bg-primary-600 text-white shadow-sm"
                                        : "bg-white dark:bg-[#14161F] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                                }`}
                            >
                                <Icon icon="ph:calendar-dots-duotone" className="w-4 h-4" />
                                <span>Date Sheet ({activeGroupDateSheetPreview.papers.length})</span>
                            </button>
                        </div>

                        {groupActiveTab === "datesheet" && activeGroupDateSheetPreview.targets.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="w-48">
                                    <Select
                                        label="Filter Class"
                                        options={[
                                            { value: "all", label: "All Classes / Courses" },
                                            ...activeGroupDateSheetPreview.targets.map((t) => ({
                                                value: t.key,
                                                label: t.label,
                                            })),
                                        ]}
                                        value={
                                            dsFilterTarget === "all"
                                                ? { value: "all", label: "All Classes / Courses" }
                                                : activeGroupDateSheetPreview.targets
                                                      .map((t) => ({ value: t.key, label: t.label }))
                                                      .find((o) => o.value === dsFilterTarget) || null
                                        }
                                        onChange={(opt) => setDsFilterTarget(opt?.value || "all")}
                                    />
                                </div>
                                {dsFilterTarget === "all" && activeGroupDateSheetPreview.targets.length > 1 && (
                                    <div className="flex items-center gap-1.5">
                                        {[
                                            { id: "matrix", label: "Matrix" },
                                            { id: "list", label: "List" },
                                        ].map((m) => (
                                            <button
                                                key={m.id}
                                                type="button"
                                                onClick={() => setDsLayoutMode(m.id)}
                                                className={`h-9 px-3 rounded-lg text-xs font-semibold transition-all ${
                                                    dsLayoutMode === m.id
                                                        ? "bg-primary-600 text-white shadow-sm"
                                                        : "bg-white dark:bg-[#14161F] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                                                }`}
                                            >
                                                {m.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Tab Content */}
                    {groupActiveTab === "classes" ? (
                        (activeGroup.exams || []).length === 0 ? (
                            <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-12 text-center">
                                <Icon icon="ph:chalkboard-simple-duotone" className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                <h4 className="text-base font-bold text-slate-800 dark:text-white mb-1">
                                    No Classes Added Yet
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 max-w-md mx-auto">
                                    Add classes or courses to &ldquo;{activeGroup.Title}&rdquo;. Selecting a class automatically loads its assigned subjects so you can set each paper&apos;s date, timing, and marks.
                                </p>
                                <Button
                                    text="Add First Class / Course"
                                    icon="ph:plus-bold"
                                    className="btn-primary h-9 pl-4 pr-4 text-xs mx-auto"
                                    onClick={openAddSheetModal}
                                />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                {(activeGroup.exams || []).map(renderSheetCard)}
                            </div>
                        )
                    ) : activeGroupDateSheetPreview.papers.length === 0 ? (
                        <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-12 text-center text-xs text-slate-400">
                            Add classes with paper dates to generate the Date Sheet automatically.
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#14161F] overflow-hidden shadow-sm">
                            <div className="overflow-x-auto">
                                {dsLayoutMode === "matrix" &&
                                activeGroupDateSheetPreview.filteredTargets.length > 1 ? (
                                    <table className="w-full border-collapse text-xs">
                                        <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200">
                                            <tr>
                                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                                                    Date
                                                </th>
                                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                                                    Day / Time
                                                </th>
                                                {activeGroupDateSheetPreview.filteredTargets.map((t) => (
                                                    <th
                                                        key={t.key}
                                                        className="border-b border-r border-slate-200 dark:border-slate-700 px-3 py-2.5 text-center font-bold"
                                                    >
                                                        <div>{t.label}</div>
                                                        {t.sections.length > 0 && t.targetType !== "course" && (
                                                            <div className="text-[10px] font-medium text-slate-500">
                                                                Sec: {t.sections.join(", ")}
                                                            </div>
                                                        )}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {activeGroupDateSheetPreview.uniqueDates.map((dKey) => {
                                                const isTbd = dKey === "__TBD__";
                                                const rowTimings = [];
                                                activeGroupDateSheetPreview.filteredTargets.forEach((t) => {
                                                    const items = activeGroupDateSheetPreview.cellMap.get(`${dKey}::${t.key}`) || [];
                                                    items.forEach((cp) => {
                                                        const tr =
                                                            cp.startTime || cp.endTime
                                                                ? [fmtTime(cp.startTime), fmtTime(cp.endTime)].filter(Boolean).join(" – ")
                                                                : "";
                                                        if (tr && !rowTimings.includes(tr)) rowTimings.push(tr);
                                                    });
                                                });
                                                const hasMultipleTimings = rowTimings.length > 1;
                                                return (
                                                    <tr
                                                        key={dKey}
                                                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                                                    >
                                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-3 py-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                                            {isTbd ? "TBD" : moment(dKey).format("DD MMM YYYY")}
                                                        </td>
                                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-3 py-2.5 whitespace-nowrap">
                                                            <div className="font-medium text-slate-700 dark:text-slate-200 leading-tight">
                                                                {isTbd ? "—" : moment(dKey).format("dddd")}
                                                            </div>
                                                            {rowTimings.length > 0 && (
                                                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                                                                    {rowTimings.join(" / ")}
                                                                </div>
                                                            )}
                                                        </td>
                                                        {activeGroupDateSheetPreview.filteredTargets.map((t) => {
                                                            const items =
                                                                activeGroupDateSheetPreview.cellMap.get(`${dKey}::${t.key}`) || [];
                                                            return (
                                                                <td
                                                                    key={t.key}
                                                                    className="border-b border-r border-slate-200 dark:border-slate-800 px-3 py-2 text-center"
                                                                >
                                                                    {items.length === 0 ? (
                                                                        <span className="text-slate-300 dark:text-slate-700">—</span>
                                                                    ) : (
                                                                        <div className="space-y-1">
                                                                            {items.map((cp, ci) => {
                                                                                const cpTime =
                                                                                    cp.startTime || cp.endTime
                                                                                        ? [fmtTime(cp.startTime), fmtTime(cp.endTime)].filter(Boolean).join(" – ")
                                                                                        : "";
                                                                                return (
                                                                                    <div key={`${cp.id}-${ci}`}>
                                                                                        <div className="font-bold text-slate-900 dark:text-white">
                                                                                            {cp.subjectName}
                                                                                        </div>
                                                                                        {hasMultipleTimings && cpTime && (
                                                                                            <div className="text-[10px] text-slate-500">
                                                                                                {cpTime}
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
                                ) : (
                                    <table className="w-full border-collapse text-xs">
                                        <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200">
                                            <tr>
                                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-3 py-2.5 text-left font-bold">Date</th>
                                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-3 py-2.5 text-left font-bold">Day / Time</th>
                                                <th className="border-b border-r border-slate-200 dark:border-slate-700 px-3 py-2.5 text-left font-bold">Class / Course</th>
                                                <th className="border-b border-slate-200 dark:border-slate-700 px-3 py-2.5 text-left font-bold">Subject</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {activeGroupDateSheetPreview.papers.map((p, idx) => {
                                                const timeStr =
                                                    p.startTime || p.endTime
                                                        ? [fmtTime(p.startTime), fmtTime(p.endTime)].filter(Boolean).join(" – ")
                                                        : "";
                                                return (
                                                    <tr key={`${p.id}-${idx}`} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-3 py-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                                            {p.paperDate ? moment(p.paperDate).format("DD MMM YYYY") : "TBD"}
                                                        </td>
                                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-3 py-2.5 whitespace-nowrap">
                                                            <div className="font-medium text-slate-700 dark:text-slate-200 leading-tight">
                                                                {p.paperDate ? moment(p.paperDate).format("dddd") : "—"}
                                                            </div>
                                                            {timeStr && (
                                                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                                                                    {timeStr}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="border-b border-r border-slate-200 dark:border-slate-800 px-3 py-2.5 font-semibold text-primary-600 dark:text-primary-400">
                                                            {p.targetLabel}
                                                            {p.sections.length > 0 && p.targetType !== "course" ? ` (${p.sections.join(", ")})` : ""}
                                                        </td>
                                                        <td className="border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 font-bold text-slate-900 dark:text-white">
                                                            {p.subjectName}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                /* LEVEL 1: Exams List (Parent Exam Terms) */
                <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="w-full sm:w-80">
                            <Textinput
                                label="Search Exams"
                                name="searchExams"
                                icon="ph:magnifying-glass-bold"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Exam title, session, class..."
                            />
                        </div>
                        <Button
                            text="Create Exam"
                            icon="ph:plus-bold"
                            className="btn-primary h-10 pl-4 pr-4 text-xs whitespace-nowrap w-full sm:w-auto justify-center"
                            onClick={openCreateGroupModal}
                        />
                    </div>

                    {loading ? (
                        <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-slate-400">
                            <Icon icon="ph:spinner-gap-bold" className="w-8 h-8 animate-spin text-primary-500" />
                            <span className="text-sm font-medium">Loading exams...</span>
                        </div>
                    ) : filteredGroups.length === 0 && ungroupedExams.length === 0 ? (
                        <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-12 text-center">
                            <Icon icon="ph:exam-duotone" className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                            <h4 className="text-base font-bold text-slate-800 dark:text-white mb-1">
                                No Exams Created Yet
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 max-w-md mx-auto">
                                First create an examination (e.g. Mid-Term or Final Term), then select classes inside it to set per-subject dates, print Date Sheets, and enter marks.
                            </p>
                            <Button
                                text="Create First Exam"
                                icon="ph:plus-bold"
                                className="btn-primary h-9 pl-4 pr-4 text-xs mx-auto"
                                onClick={openCreateGroupModal}
                            />
                        </div>
                    ) : (
                        <>
                            {filteredGroups.length > 0 && (
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                    {filteredGroups.map((grp) => {
                                        const isLoadingDs = loadingDateSheetId === `group-${grp.ID}`;
                                        const dateSpan =
                                            grp.computedStartDate && grp.computedEndDate
                                                ? grp.computedStartDate === grp.computedEndDate
                                                    ? moment(grp.computedStartDate).format("DD MMM YYYY")
                                                    : `${moment(grp.computedStartDate).format("DD MMM")} – ${moment(grp.computedEndDate).format("DD MMM YYYY")}`
                                                : grp.computedStartDate
                                                    ? moment(grp.computedStartDate).format("DD MMM YYYY")
                                                    : null;

                                        return (
                                            <div
                                                key={grp.ID}
                                                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#14161F] p-4 flex flex-col justify-between gap-3.5 hover:border-primary-300 dark:hover:border-primary-500/40 transition-all"
                                            >
                                                <div className="space-y-2.5">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5 mb-1 text-[11px] font-bold uppercase tracking-wide">
                                                                <span className="text-primary-600 dark:text-primary-400">
                                                                    Examination
                                                                </span>
                                                                <span className="text-slate-400">·</span>
                                                                <span
                                                                    className={
                                                                        grp.Status === "Open"
                                                                            ? "text-emerald-600 dark:text-emerald-400"
                                                                            : grp.Status === "Published"
                                                                                ? "text-primary-600 dark:text-primary-400"
                                                                                : "text-amber-600 dark:text-amber-400"
                                                                    }
                                                                >
                                                                    {grp.Status}
                                                                </span>
                                                            </div>
                                                            <h4 className="text-base font-bold text-slate-900 dark:text-white truncate mb-0 mt-1.5">
                                                                {grp.Title}
                                                            </h4>
                                                            {grp.AcademicYearName && (
                                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-0 mt-0.5">
                                                                    Session: {grp.AcademicYearName}
                                                                </p>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center gap-1 shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditGroupModal(grp)}
                                                                title="Edit Exam"
                                                                className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 transition-colors"
                                                            >
                                                                <Icon icon="ph:pencil-simple-bold" className="w-[18px] h-[18px]" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteGroup(grp)}
                                                                title="Delete Exam"
                                                                className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 transition-colors"
                                                            >
                                                                <Icon icon="ph:trash-bold" className="w-[18px] h-[18px]" />
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                                                        <span className="inline-flex items-center gap-1">
                                                            <Icon icon="ph:chalkboard-simple-duotone" className="w-3.5 h-3.5" />
                                                            {grp.classCount} {grp.classCount === 1 ? "Class / Batch" : "Classes / Batches"}
                                                        </span>
                                                        <span className="inline-flex items-center gap-1">
                                                            <Icon icon="ph:books-duotone" className="w-3.5 h-3.5" />
                                                            {grp.totalPapers} {grp.totalPapers === 1 ? "Paper" : "Papers"}
                                                        </span>
                                                        {dateSpan && (
                                                            <span className="inline-flex items-center gap-1">
                                                                <Icon icon="ph:calendar-blank-duotone" className="w-3.5 h-3.5" />
                                                                {dateSpan}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {Array.isArray(grp.exams) && grp.exams.length > 0 && (
                                                        <div className="flex flex-wrap gap-1">
                                                            {grp.exams.slice(0, 5).map((ch) => (
                                                                <span
                                                                    key={ch.ID}
                                                                    className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-300"
                                                                >
                                                                    {ch.TargetType === "course"
                                                                        ? `${ch.CourseTitle} (${ch.BatchName})`
                                                                        : `${ch.ClassName} - ${ch.SectionName}`}
                                                                </span>
                                                            ))}
                                                            {grp.exams.length > 5 && (
                                                                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-500">
                                                                    +{grp.exams.length - 5} more
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setOpenedGroupId(grp.ID);
                                                            setGroupActiveTab("classes");
                                                        }}
                                                        className="flex-1 h-8 px-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                                                    >
                                                        <Icon icon="ph:folder-open-bold" className="w-3.5 h-3.5" />
                                                        <span>Open Exam</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={isLoadingDs || grp.classCount === 0}
                                                        onClick={() => handleOpenGroupDateSheet(grp)}
                                                        title="Print Master Date Sheet"
                                                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                                                    >
                                                        <Icon
                                                            icon={isLoadingDs ? "ph:spinner-gap-bold" : "ph:calendar-dots-duotone"}
                                                            className={`w-3.5 h-3.5 text-primary-500 ${isLoadingDs ? "animate-spin" : ""}`}
                                                        />
                                                        <span>{isLoadingDs ? "Please wait..." : "Date Sheet"}</span>
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Legacy Standalone Sheets (if any exist prior to Exam Groups) */}
                            {ungroupedExams.length > 0 && (
                                <div className="space-y-3 pt-2">
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                        Standalone Marksheets
                                    </h5>
                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                        {ungroupedExams.map(renderSheetCard)}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {/* Modal 1: Create / Edit Exam (Parent Term) */}
            <Modal
                activeModal={groupModalOpen}
                onClose={() => !savingGroup && setGroupModalOpen(false)}
                title={editingGroup ? "Edit Examination" : "Create New Examination"}
                className="max-w-2xl"
                centered
            >
                <form onSubmit={handleSaveGroup} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="sm:col-span-2">
                            <Textinput
                                label="Exam Title *"
                                name="groupTitle"
                                icon="ph:exam-duotone"
                                value={groupForm.title}
                                onChange={(e) => setGroupForm((p) => ({ ...p, title: e.target.value }))}
                                placeholder="e.g., Mid-Term Examination 2026"
                                required
                            />
                        </div>

                        <Select
                            label="Academic Session"
                            icon="ph:graduation-cap-duotone"
                            options={academicYearOptions}
                            value={academicYearOptions.find((o) => o.value === String(groupForm.academicYearID)) || null}
                            onChange={(opt) => setGroupForm((p) => ({ ...p, academicYearID: opt?.value || "" }))}
                            placeholder="Select Session"
                            isClearable
                        />

                        <Select
                            label="Status"
                            icon="ph:toggle-right-duotone"
                            options={STATUS_OPTIONS}
                            value={STATUS_OPTIONS.find((o) => o.value === groupForm.status) || STATUS_OPTIONS[0]}
                            onChange={(opt) => setGroupForm((p) => ({ ...p, status: opt?.value || "Open" }))}
                        />

                        <Textinput
                            type="date"
                            label="Start Date (Optional)"
                            name="groupStartDate"
                            icon="ph:calendar-blank-duotone"
                            value={groupForm.startDate}
                            onChange={(e) => setGroupForm((p) => ({ ...p, startDate: e.target.value }))}
                        />

                        <Textinput
                            type="date"
                            label="End Date (Optional)"
                            name="groupEndDate"
                            icon="ph:calendar-check-duotone"
                            value={groupForm.endDate}
                            onChange={(e) => setGroupForm((p) => ({ ...p, endDate: e.target.value }))}
                        />

                        <div className="sm:col-span-2">
                            <Textarea
                                label="Date Sheet Instructions / Notes (Optional)"
                                name="groupInstructions"
                                rows={3}
                                value={groupForm.instructions}
                                onChange={(e) => setGroupForm((p) => ({ ...p, instructions: e.target.value }))}
                                placeholder="Instructions printed at the bottom of the Date Sheet..."
                            />
                        </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            text="Cancel"
                            className="btn-light h-9 pl-4 pr-4 text-xs w-full sm:w-auto justify-center"
                            onClick={() => setGroupModalOpen(false)}
                            disabled={savingGroup}
                        />
                        <Button
                            type="submit"
                            text={savingGroup ? "Saving..." : editingGroup ? "Update Exam" : "Create Exam & Add Classes"}
                            icon="ph:check-circle-bold"
                            className="btn-primary h-9 pl-5 pr-5 text-xs w-full sm:w-auto justify-center"
                            isLoading={savingGroup}
                            disabled={savingGroup}
                        />
                    </div>
                </form>
            </Modal>

            {/* Modal 2: Add / Edit Class or Course + Subject Paper Dates inside Exam */}
            <Modal
                activeModal={sheetModalOpen}
                onClose={() => !savingSheet && setSheetModalOpen(false)}
                title={
                    editingSheet
                        ? `Edit Schedule — ${
                              editingSheet.TargetType === "course"
                                  ? `${editingSheet.CourseTitle} (${editingSheet.BatchName})`
                                  : `${editingSheet.ClassName} — Section ${editingSheet.SectionName}`
                          }`
                        : `Add Class / Course to "${activeGroup?.Title || "Exam"}"`
                }
                className="max-w-5xl"
                centered
            >
                <form onSubmit={handleSaveSheet} className="space-y-4">
                    {!editingSheet && (
                        <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
                                    {[
                                        { id: "class", label: "Class & Sections", icon: "ph:chalkboard-teacher-duotone" },
                                        { id: "course", label: "Course & Batch", icon: "ph:certificate-duotone" },
                                    ].map((t) => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() =>
                                                setSheetForm((p) => ({
                                                    ...p,
                                                    targetType: t.id,
                                                    classID: "",
                                                    sectionIDs: [],
                                                    courseID: "",
                                                    batchID: "",
                                                    subjects: [],
                                                }))
                                            }
                                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                                                sheetForm.targetType === t.id
                                                    ? "bg-white dark:bg-[#14161F] text-primary-600 shadow-sm"
                                                    : "text-slate-600 dark:text-slate-400"
                                            }`}
                                        >
                                            <Icon icon={t.icon} className="w-4 h-4" />
                                            <span>{t.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {sheetForm.targetType === "class" ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                                    <Select
                                        label="Select Class *"
                                        icon="ph:chalkboard-simple-duotone"
                                        options={classOptions}
                                        value={classOptions.find((o) => o.value === String(sheetForm.classID)) || null}
                                        onChange={(opt) => handleSelectClassForSheet(opt?.value || "")}
                                        placeholder="Choose a class to load its subjects..."
                                    />

                                    <div>
                                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                                            Sections Included *
                                        </label>
                                        {!sheetForm.classID ? (
                                            <div className="h-[46px] rounded-xl border border-dashed border-slate-200 dark:border-slate-700 px-3 flex items-center text-xs text-slate-400">
                                                Select a class first
                                            </div>
                                        ) : availableSections.length === 0 ? (
                                            <div className="h-[46px] rounded-xl border border-amber-200 bg-amber-50/50 px-3 flex items-center text-xs text-amber-700">
                                                No sections configured for this class
                                            </div>
                                        ) : (
                                            <div className="flex flex-wrap gap-1.5">
                                                {availableSections.map((sec) => {
                                                    const alreadyIn = existingSectionKeySet.has(`${sheetForm.classID}:${sec.ID}`);
                                                    const checked = sheetForm.sectionIDs.includes(String(sec.ID));
                                                    return (
                                                        <button
                                                            key={sec.ID}
                                                            type="button"
                                                            disabled={alreadyIn}
                                                            onClick={() => toggleSectionSelection(sec.ID)}
                                                            className={`px-3 py-2 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-all ${
                                                                alreadyIn
                                                                    ? "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 cursor-not-allowed"
                                                                    : checked
                                                                        ? "bg-primary-600 border-primary-600 text-white"
                                                                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary-400"
                                                            }`}
                                                        >
                                                            <Icon
                                                                icon={alreadyIn ? "ph:check-circle-fill" : checked ? "ph:check-square-fill" : "ph:square"}
                                                                className="w-3.5 h-3.5"
                                                            />
                                                            <span>
                                                                Section {sec.Name}
                                                                {alreadyIn ? " (Added)" : ""}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <Select
                                        label="Select Course *"
                                        icon="ph:certificate-duotone"
                                        options={courseOptions}
                                        value={courseOptions.find((o) => o.value === String(sheetForm.courseID)) || null}
                                        onChange={(opt) => handleSelectCourseForSheet(opt?.value || "")}
                                        placeholder="Select Course"
                                    />
                                    <Select
                                        label="Select Batch *"
                                        icon="ph:users-three-duotone"
                                        options={batchOptions.map((b) => ({
                                            ...b,
                                            label: existingBatchSet.has(b.value) ? `${b.label} (Already Added)` : b.label,
                                            isDisabled: existingBatchSet.has(b.value),
                                        }))}
                                        value={batchOptions.find((o) => o.value === String(sheetForm.batchID)) || null}
                                        onChange={(opt) => setSheetForm((p) => ({ ...p, batchID: opt?.value || "" }))}
                                        placeholder="Select Batch"
                                        isDisabled={!sheetForm.courseID}
                                    />
                                </div>
                            )}
                        </>
                    )}

                    {/* Default Timing Quick Apply + Subjects Section */}
                    <div className="space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                Subjects, Paper Dates &amp; Marks
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="w-32">
                                    <Textinput
                                        type="time"
                                        label="Default Start"
                                        name="defaultStartTime"
                                        value={defaultTiming.startTime}
                                        onChange={(e) => setDefaultTiming((p) => ({ ...p, startTime: e.target.value }))}
                                    />
                                </div>
                                <div className="w-32">
                                    <Textinput
                                        type="time"
                                        label="Default End"
                                        name="defaultEndTime"
                                        value={defaultTiming.endTime}
                                        onChange={(e) => setDefaultTiming((p) => ({ ...p, endTime: e.target.value }))}
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={applyDefaultTimingToAll}
                                    className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                                >
                                    Apply Timing
                                </button>
                                <button
                                    type="button"
                                    onClick={addSubjectRow}
                                    className="h-9 px-3 rounded-lg bg-primary-500/10 hover:bg-primary-500/20 text-primary-600 dark:text-primary-400 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                                >
                                    <Icon icon="ph:plus-bold" className="w-3.5 h-3.5" />
                                    <span>Add Subject</span>
                                </button>
                            </div>
                        </div>

                        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5 custom-scrollbar">
                            {sheetForm.subjects.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-400">
                                    Select a {sheetForm.targetType === "course" ? "course" : "class"} to automatically load its assigned subjects, or click &ldquo;Add Subject&rdquo;.
                                </div>
                            ) : (
                                sheetForm.subjects.map((sub, idx) => (
                                    <div
                                        key={idx}
                                        className="grid grid-cols-12 gap-2 items-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-2.5"
                                    >
                                        <div className="col-span-12 sm:col-span-3">
                                            <Textinput
                                                label="Subject *"
                                                name={`subName-${idx}`}
                                                icon="ph:book-open-text-duotone"
                                                value={sub.subjectName}
                                                onChange={(e) => updateSubjectRow(idx, { subjectName: e.target.value })}
                                                placeholder="e.g., Mathematics"
                                            />
                                        </div>
                                        <div className="col-span-6 sm:col-span-2">
                                            <Textinput
                                                type="date"
                                                label="Paper Date *"
                                                name={`subDate-${idx}`}
                                                value={sub.paperDate}
                                                onChange={(e) => updateSubjectRow(idx, { paperDate: e.target.value })}
                                            />
                                        </div>
                                        <div className="col-span-6 sm:col-span-2">
                                            <Textinput
                                                type="time"
                                                label="Start Time"
                                                name={`subStart-${idx}`}
                                                value={sub.startTime}
                                                onChange={(e) => updateSubjectRow(idx, { startTime: e.target.value })}
                                            />
                                        </div>
                                        <div className="col-span-6 sm:col-span-2">
                                            <Textinput
                                                type="time"
                                                label="End Time"
                                                name={`subEnd-${idx}`}
                                                value={sub.endTime}
                                                onChange={(e) => updateSubjectRow(idx, { endTime: e.target.value })}
                                            />
                                        </div>
                                        <div className="col-span-5 sm:col-span-1">
                                            <Textinput
                                                type="number"
                                                label="Max *"
                                                name={`subMax-${idx}`}
                                                min="1"
                                                step="any"
                                                placeholder="50"
                                                value={sub.maxMarks}
                                                onChange={(e) => updateSubjectRow(idx, { maxMarks: e.target.value })}
                                            />
                                        </div>
                                        <div className="col-span-5 sm:col-span-1">
                                            <Textinput
                                                type="number"
                                                label="Pass *"
                                                name={`subPass-${idx}`}
                                                min="0"
                                                step="any"
                                                placeholder="20"
                                                value={sub.passingMarks}
                                                onChange={(e) => updateSubjectRow(idx, { passingMarks: e.target.value })}
                                            />
                                        </div>
                                        <div className="col-span-2 sm:col-span-1 flex justify-end">
                                            <button
                                                type="button"
                                                onClick={() => removeSubjectRow(idx)}
                                                title="Remove Subject"
                                                className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                                            >
                                                <Icon icon="ph:trash-bold" className="w-[18px] h-[18px]" />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            text="Cancel"
                            className="btn-light h-9 pl-4 pr-4 text-xs w-full sm:w-auto justify-center"
                            onClick={() => setSheetModalOpen(false)}
                            disabled={savingSheet}
                        />
                        <Button
                            type="submit"
                            text={savingSheet ? "Saving..." : editingSheet ? "Update Schedule" : "Save Class & Date Sheet"}
                            icon="ph:check-circle-bold"
                            className="btn-primary h-9 pl-5 pr-5 text-xs w-full sm:w-auto justify-center"
                            isLoading={savingSheet}
                            disabled={savingSheet}
                        />
                    </div>
                </form>
            </Modal>

            {/* Printable Marksheet Modal */}
            <MarksheetPrintView
                isOpen={Boolean(quickPrint)}
                onClose={() => setQuickPrint(null)}
                school={quickPrint?.school}
                exam={quickPrint?.exam}
                subjects={quickPrint?.subjects || []}
                rows={quickPrint?.rows || []}
                summary={quickPrint?.summary || null}
                blank={Boolean(quickPrint?.blank)}
            />

            {/* Printable Date Sheet Modal */}
            <DateSheetPrintView
                isOpen={Boolean(dateSheetModal)}
                onClose={() => setDateSheetModal(null)}
                school={dateSheetModal?.school}
                title={dateSheetModal?.title}
                subtitle={dateSheetModal?.subtitle}
                academicYearName={dateSheetModal?.academicYearName}
                instructions={dateSheetModal?.instructions}
                targets={dateSheetModal?.targets || []}
                papers={dateSheetModal?.papers || []}
                mode={dateSheetModal?.mode || "list"}
                showTargetColumn={Boolean(dateSheetModal?.showTargetColumn)}
            />
        </div>
    );
};

export default Marksheets;
