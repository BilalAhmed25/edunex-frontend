import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { toast } from "react-toastify";
import { get } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import IdCardRenderer from "@/components/design/IdCardRenderer";

const IdCards = () => {
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState("staff"); // "staff" | "student"
    const [studentMode, setStudentMode] = useState("course"); // "course" | "class"

    // Filter options
    const [courses, setCourses] = useState([]);
    const [batches, setBatches] = useState([]);
    const [classes, setClasses] = useState([]);

    const [selectedCourseId, setSelectedCourseId] = useState("");
    const [selectedBatchId, setSelectedBatchId] = useState("");
    const [selectedClassId, setSelectedClassId] = useState("");
    const [selectedSectionId, setSelectedSectionId] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    // Loaded data
    const [loading, setLoading] = useState(true);
    const [school, setSchool] = useState(null);
    const [activeTemplate, setActiveTemplate] = useState(null);
    const [members, setMembers] = useState([]);
    const [selectedIds, setSelectedIds] = useState(new Set());

    // Preview modal
    const [previewMember, setPreviewMember] = useState(null);

    // PDF generation state
    const [generating, setGenerating] = useState(false);
    const [genProgress, setGenProgress] = useState({ current: 0, total: 0 });
    const [renderTarget, setRenderTarget] = useState(null); // { member, side }
    const captureRef = useRef(null);

    // Load courses, batches, and classes once
    useEffect(() => {
        const loadMeta = async () => {
            try {
                const [clsRes, crsRes, batchRes] = await Promise.all([
                    get("/academic/classes").catch(() => ({ data: [] })),
                    get("/courses").catch(() => ({ data: [] })),
                    get("/courses/batches/all").catch(() => ({ data: [] })),
                ]);
                if (Array.isArray(clsRes?.data)) setClasses(clsRes.data);
                if (Array.isArray(crsRes?.data)) setCourses(crsRes.data);
                if (Array.isArray(batchRes?.data)) setBatches(batchRes.data);
            } catch {
                // ignore
            }
        };
        loadMeta();
    }, []);

    // Fetch active template + members whenever tab or filters change
    useEffect(() => {
        let cancelled = false;
        const fetchMembers = async () => {
            try {
                setLoading(true);
                const params = new URLSearchParams({ type: activeTab });
                if (activeTab === "student") {
                    params.set("mode", studentMode);
                    if (studentMode === "course") {
                        if (selectedCourseId) params.set("courseID", selectedCourseId);
                        if (selectedBatchId) params.set("batchID", selectedBatchId);
                    } else {
                        if (selectedClassId) params.set("classID", selectedClassId);
                        if (selectedSectionId) params.set("sectionID", selectedSectionId);
                    }
                }
                const res = await get(`/design/id-cards/members?${params.toString()}`);
                const data = res?.data || res || {};
                if (cancelled) return;
                setSchool(data.school || null);
                setActiveTemplate(data.template || null);
                const list = Array.isArray(data.members) ? data.members : [];
                setMembers(list);
                setSelectedIds(new Set(list.map((m) => m.id)));
            } catch (err) {
                if (!cancelled) toast.error("Failed to load ID card data");
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        fetchMembers();
        return () => {
            cancelled = true;
        };
    }, [activeTab, studentMode, selectedCourseId, selectedBatchId, selectedClassId, selectedSectionId]);

    const availableBatches = useMemo(() => {
        if (!selectedCourseId) return batches;
        return batches.filter((b) => String(b.CourseID) === String(selectedCourseId));
    }, [batches, selectedCourseId]);

    const availableSections = useMemo(() => {
        if (!selectedClassId) return [];
        const cls = classes.find((c) => String(c.ID) === String(selectedClassId));
        return Array.isArray(cls?.sections) ? cls.sections : [];
    }, [classes, selectedClassId]);

    const filteredMembers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return members;
        return members.filter((m) => {
            const hay = [
                m.fullName,
                m.employeeId,
                m.designation,
                m.department,
                m.grNumber,
                m.rollNumber,
                m.classOrCourse,
                m.sectionOrBatch,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            return hay.includes(q);
        });
    }, [members, searchQuery]);

    const hasActiveDesign = Boolean(activeTemplate?.front?.backgroundUrl || activeTemplate?.front?.overlayUrl);
    const hasBackSide = Boolean(activeTemplate?.back?.backgroundUrl || activeTemplate?.back?.overlayUrl);

    const selectedVisibleMembers = useMemo(
        () => filteredMembers.filter((m) => selectedIds.has(m.id)),
        [filteredMembers, selectedIds]
    );

    const allVisibleSelected =
        filteredMembers.length > 0 && selectedVisibleMembers.length === filteredMembers.length;

    const toggleSelectAll = () => {
        if (allVisibleSelected) {
            const next = new Set(selectedIds);
            filteredMembers.forEach((m) => next.delete(m.id));
            setSelectedIds(next);
        } else {
            const next = new Set(selectedIds);
            filteredMembers.forEach((m) => next.add(m.id));
            setSelectedIds(next);
        }
    };

    const toggleMember = (id) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    const waitNextFrame = () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const waitImagesLoaded = async (containerEl) => {
        if (!containerEl) return;
        const imgs = Array.from(containerEl.querySelectorAll("img"));
        await Promise.all(
            imgs.map(
                (img) =>
                    img.complete
                        ? Promise.resolve()
                        : new Promise((res) => {
                              img.onload = res;
                              img.onerror = res;
                          })
            )
        );
    };

    const downloadCardsPdf = async (targetMembers, fileNameOverride = null) => {
        if (!hasActiveDesign) {
            toast.error("No active ID card design is published.");
            return;
        }
        if (!targetMembers || targetMembers.length === 0) {
            toast.error("Please select at least one member to download.");
            return;
        }

        const safeW = Math.max(1, Math.min(12, Number(activeTemplate.widthIn) || 2.125));
        const safeH = Math.max(1, Math.min(12, Number(activeTemplate.heightIn) || 3.375));
        const pdfOrient = safeW >= safeH ? "landscape" : "portrait";
        const sides = hasBackSide ? ["front", "back"] : ["front"];

        try {
            setGenerating(true);
            setGenProgress({ current: 0, total: targetMembers.length });

            const pdf = new jsPDF({
                orientation: pdfOrient,
                unit: "in",
                format: [safeW, safeH],
                compress: true,
            });

            let pageIndex = 0;

            for (let i = 0; i < targetMembers.length; i++) {
                const member = targetMembers[i];
                setGenProgress({ current: i + 1, total: targetMembers.length });

                for (const side of sides) {
                    setRenderTarget({ member, side });
                    await waitNextFrame();
                    await waitImagesLoaded(captureRef.current);
                    if (document.fonts?.ready) {
                        await document.fonts.ready;
                    }

                    const el = captureRef.current;
                    if (!el) continue;

                    const canvas = await html2canvas(el, {
                        scale: 2,
                        useCORS: true,
                        allowTaint: false,
                        backgroundColor: "#ffffff",
                        logging: false,
                        onclone: (clonedDoc) => {
                            // Compensate for html2canvas's downward text baseline shift in Tailwind layouts
                            clonedDoc.querySelectorAll('[data-idcard-text="true"]').forEach((node) => {
                                node.style.transform = "translateY(-0.22em)";
                            });
                        },
                    });

                    const imgData = canvas.toDataURL("image/png");
                    if (pageIndex > 0) {
                        pdf.addPage([safeW, safeH], pdfOrient);
                    }
                    pdf.addImage(imgData, "PNG", 0, 0, safeW, safeH, undefined, "FAST");
                    pageIndex++;
                }
            }

            const defaultFileName =
                fileNameOverride ||
                (activeTab === "staff"
                    ? `Active_Staff_ID_Cards_${targetMembers.length}.pdf`
                    : `Student_ID_Cards_${targetMembers.length}.pdf`);

            pdf.save(defaultFileName);
            toast.success(
                `Downloaded ${targetMembers.length} ID ${targetMembers.length === 1 ? "card" : "cards"}${hasBackSide ? " (Front & Back)" : ""}!`
            );
        } catch (err) {
            console.error("ID card PDF generation error:", err);
            toast.error("Failed to generate ID cards PDF");
        } finally {
            setRenderTarget(null);
            setGenerating(false);
            setGenProgress({ current: 0, total: 0 });
        }
    };

    const handleTabChange = (nextTab) => {
        setActiveTab(nextTab);
        setSearchQuery("");
    };

    return (
        <div className="space-y-4 animate-fade-in">
            <PageHeader
                icon="ph:identification-badge-duotone"
                title="ID Cards"
                description="Download print-ready Front & Back ID cards for active staff and students by course/batch or class/section."
            />

            {/* Top Controls Row: Staff / Students Tabs + Design Status + Bulk Download */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Tab Switcher */}
                    <div className="inline-flex h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] p-1">
                        {[
                            { id: "staff", label: "Active Staff", icon: "ph:chalkboard-teacher-duotone" },
                            { id: "student", label: "Students", icon: "ph:student-duotone" },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => handleTabChange(tab.id)}
                                className={`px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${activeTab === tab.id
                                    ? "bg-primary-600 text-white shadow-sm"
                                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                                    }`}
                            >
                                <Icon icon={tab.icon} className="w-4 h-4" />
                                <span>{tab.label}</span>
                            </button>
                        ))}
                    </div>

                    {/* Active Design Badge */}
                    {!loading && (
                        <span
                            className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold border whitespace-nowrap ${hasActiveDesign
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
                                : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30"
                                }`}
                        >
                            <Icon
                                icon={hasActiveDesign ? "ph:check-circle-fill" : "ph:warning-circle-duotone"}
                                className="w-4 h-4 shrink-0"
                            />
                            {hasActiveDesign ? (
                                <span>
                                    Active Design v{activeTemplate.version || 1}
                                    {hasBackSide ? " · Front & Back" : " · Front Only"}
                                </span>
                            ) : (
                                <span>No Active Design</span>
                            )}
                        </span>
                    )}
                </div>

                {hasActiveDesign && (
                    <Button
                        text={
                            generating
                                ? `Generating ${genProgress.current} / ${genProgress.total}...`
                                : `Download ${selectedVisibleMembers.length} ID ${selectedVisibleMembers.length === 1 ? "Card" : "Cards"} (PDF)`
                        }
                        icon="ph:download-simple-bold"
                        className="btn-primary h-10 pl-4 pr-4 text-xs w-full md:w-auto justify-center whitespace-nowrap"
                        onClick={() => downloadCardsPdf(selectedVisibleMembers)}
                        isLoading={generating}
                        disabled={generating || loading || selectedVisibleMembers.length === 0}
                    />
                )}
            </div>

            {/* Fallback Message when No Active Design Exists */}
            {!loading && !hasActiveDesign ? (
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-amber-200 dark:border-amber-500/30 p-8 sm:p-12 text-center">
                    <div className="max-w-md mx-auto">
                        <Icon
                            icon="ph:identification-card-duotone"
                            className="w-16 h-16 text-amber-500 mx-auto mb-3"
                        />
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
                            No Active {activeTab === "staff" ? "Staff" : "Student"} ID Card Design
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                            There is currently no published ID card design in the{" "}
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                                {activeTab === "staff" ? "Staff" : "Students"}
                            </span>{" "}
                            folder. Please design and publish a Front &amp; Back ID card template in the ID Card Designer before downloading cards.
                        </p>
                        <Button
                            text="Open ID Card Designer"
                            icon="ph:paint-brush-broad-bold"
                            className="btn-primary h-10 pl-5 pr-5 text-xs justify-center mx-auto"
                            onClick={() => navigate("/design/id-cards")}
                        />
                    </div>
                </div>
            ) : (
                <>
                    {/* Filters Bar */}
                    <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
                        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                            {activeTab === "student" && (
                                <>
                                    {/* Course vs Class Mode Toggle */}
                                    <div className="inline-flex h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-1 shrink-0 w-full sm:w-auto">
                                        {[
                                            { id: "course", label: "By Courses / Batches", icon: "ph:stack-duotone" },
                                            { id: "class", label: "By Classes / Sections", icon: "ph:chalkboard-duotone" },
                                        ].map((m) => (
                                            <button
                                                key={m.id}
                                                type="button"
                                                onClick={() => {
                                                    setStudentMode(m.id);
                                                    setSelectedCourseId("");
                                                    setSelectedBatchId("");
                                                    setSelectedClassId("");
                                                    setSelectedSectionId("");
                                                }}
                                                className={`flex-1 sm:flex-none px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${studentMode === m.id
                                                    ? "bg-primary-600 text-white shadow-sm"
                                                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                                                    }`}
                                            >
                                                <Icon icon={m.icon} className="w-4 h-4 shrink-0" />
                                                <span>{m.label}</span>
                                            </button>
                                        ))}
                                    </div>

                                    {studentMode === "course" ? (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                                            <select
                                                value={selectedCourseId}
                                                onChange={(e) => {
                                                    setSelectedCourseId(e.target.value);
                                                    setSelectedBatchId("");
                                                }}
                                                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                            >
                                                <option value="">All Courses</option>
                                                {courses.map((c) => (
                                                    <option key={c.ID} value={c.ID}>
                                                        {c.Title}
                                                    </option>
                                                ))}
                                            </select>

                                            <select
                                                value={selectedBatchId}
                                                onChange={(e) => setSelectedBatchId(e.target.value)}
                                                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                            >
                                                <option value="">All Batches</option>
                                                {availableBatches.map((b) => (
                                                    <option key={b.ID} value={b.ID}>
                                                        {b.CourseTitle ? `${b.CourseTitle} — ${b.BatchName}` : b.BatchName}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                                            <select
                                                value={selectedClassId}
                                                onChange={(e) => {
                                                    setSelectedClassId(e.target.value);
                                                    setSelectedSectionId("");
                                                }}
                                                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                            >
                                                <option value="">All Classes</option>
                                                {classes.map((c) => (
                                                    <option key={c.ID} value={c.ID}>
                                                        {c.Name}
                                                    </option>
                                                ))}
                                            </select>

                                            <select
                                                value={selectedSectionId}
                                                onChange={(e) => setSelectedSectionId(e.target.value)}
                                                disabled={!selectedClassId}
                                                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500 disabled:opacity-50"
                                            >
                                                <option value="">All Sections</option>
                                                {availableSections.map((s) => (
                                                    <option key={s.ID} value={s.ID}>
                                                        {s.Name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                </>
                            )}

                            {/* Search Input */}
                            <div className={`relative ${activeTab === "staff" ? "flex-1 max-w-md" : "w-full lg:w-64"}`}>
                                <Icon
                                    icon="ph:magnifying-glass-bold"
                                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                                />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={
                                        activeTab === "staff"
                                            ? "Search active staff by name, ID, role..."
                                            : "Search student by name, GR #, roll #..."
                                    }
                                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                />
                            </div>

                            {/* Select All Toggle */}
                            <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
                                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={allVisibleSelected}
                                        onChange={toggleSelectAll}
                                        disabled={filteredMembers.length === 0}
                                        className="h-4 w-4 rounded accent-primary-600 cursor-pointer"
                                    />
                                    <span>
                                        Select All ({selectedVisibleMembers.length}/{filteredMembers.length})
                                    </span>
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* Members Grid */}
                    {loading ? (
                        <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-slate-400">
                            <Icon icon="ph:spinner-gap-bold" className="w-8 h-8 animate-spin text-primary-500" />
                            <span className="text-sm font-medium">Loading active {activeTab === "staff" ? "employees" : "students"}...</span>
                        </div>
                    ) : filteredMembers.length === 0 ? (
                        <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-10 text-center">
                            <Icon
                                icon={activeTab === "staff" ? "ph:users-three-duotone" : "ph:student-duotone"}
                                className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-2"
                            />
                            <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                                No active {activeTab === "staff" ? "employees" : "students"} found
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                                {activeTab === "student"
                                    ? "Try selecting a different course/batch or class/section filter."
                                    : "No active staff members match your search."}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                            {filteredMembers.map((member) => {
                                const isChecked = selectedIds.has(member.id);
                                return (
                                    <div
                                        key={member.id}
                                        className={`rounded-2xl border bg-white dark:bg-[#14161F] p-3.5 transition-all flex flex-col justify-between gap-3 ${isChecked
                                            ? "border-primary-300 dark:border-primary-500/50 ring-1 ring-primary-500/15"
                                            : "border-slate-200/80 dark:border-slate-800"
                                            }`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() => toggleMember(member.id)}
                                                className="mt-1 h-4 w-4 rounded accent-primary-600 cursor-pointer shrink-0"
                                            />
                                            <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                                                {member.photo ? (
                                                    <img
                                                        src={member.photo}
                                                        alt={member.fullName}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <Icon
                                                        icon={activeTab === "staff" ? "ph:user-tie-duotone" : "ph:user-duotone"}
                                                        className="w-6 h-6 text-slate-400"
                                                    />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                                    {member.fullName}
                                                </div>
                                                {activeTab === "staff" ? (
                                                    <>
                                                        <div className="text-xs text-primary-600 dark:text-primary-400 font-medium truncate">
                                                            {member.designation || "Staff Member"}
                                                        </div>
                                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                            {member.employeeId}
                                                            {member.department ? ` · ${member.department}` : ""}
                                                        </div>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="text-xs text-primary-600 dark:text-primary-400 font-medium truncate">
                                                            {member.classOrCourse || "—"}
                                                            {member.sectionOrBatch ? ` · ${member.sectionOrBatch}` : ""}
                                                        </div>
                                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                            {member.grNumber ? `GR #: ${member.grNumber}` : ""}
                                                            {member.rollNumber ? ` · Roll #: ${member.rollNumber}` : ""}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                            <button
                                                type="button"
                                                onClick={() => setPreviewMember(member)}
                                                className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors"
                                            >
                                                <Icon icon="ph:eye-bold" className="w-3.5 h-3.5" />
                                                <span>Preview</span>
                                            </button>
                                            <button
                                                type="button"
                                                disabled={generating}
                                                onClick={() =>
                                                    downloadCardsPdf(
                                                        [member],
                                                        `${(member.fullName || "Member").replace(/\s+/g, "_")}_ID_Card.pdf`
                                                    )
                                                }
                                                className="flex-1 h-8 px-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
                                            >
                                                <Icon icon="ph:download-simple-bold" className="w-3.5 h-3.5" />
                                                <span>Download</span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </>
            )}

            {/* Preview Front & Back Modal */}
            <Modal
                title={previewMember ? `${previewMember.fullName} — ID Card Preview` : "ID Card Preview"}
                activeModal={Boolean(previewMember)}
                onClose={() => setPreviewMember(null)}
                className="max-w-3xl"
            >
                {previewMember && activeTemplate && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-center gap-6 py-2">
                            <div className="flex flex-col items-center gap-2">
                                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                                    Front Side
                                </span>
                                <div className="rounded-xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-700">
                                    <IdCardRenderer
                                        template={activeTemplate}
                                        side="front"
                                        member={previewMember}
                                        school={school}
                                        scale={0.85}
                                    />
                                </div>
                            </div>

                            {hasBackSide && (
                                <div className="flex flex-col items-center gap-2">
                                    <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                                        Back Side
                                    </span>
                                    <div className="rounded-xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-700">
                                        <IdCardRenderer
                                            template={activeTemplate}
                                            side="back"
                                            member={previewMember}
                                            school={school}
                                            scale={0.85}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                            <Button
                                text="Close"
                                className="btn-light h-9 pl-4 pr-4 text-xs"
                                onClick={() => setPreviewMember(null)}
                            />
                            <Button
                                text={generating ? "Generating..." : "Download PDF"}
                                icon="ph:download-simple-bold"
                                className="btn-primary h-9 pl-4 pr-4 text-xs"
                                isLoading={generating}
                                disabled={generating}
                                onClick={() =>
                                    downloadCardsPdf(
                                        [previewMember],
                                        `${(previewMember.fullName || "Member").replace(/\s+/g, "_")}_ID_Card.pdf`
                                    )
                                }
                            />
                        </div>
                    </div>
                )}
            </Modal>

            {/* Hidden Off-Screen 1:1 Capture Stage for html2canvas -> jsPDF */}
            {renderTarget && activeTemplate && (
                <div
                    aria-hidden="true"
                    style={{
                        position: "fixed",
                        left: "-9999px",
                        top: 0,
                        zIndex: -1,
                        pointerEvents: "none",
                    }}
                >
                    <IdCardRenderer
                        ref={captureRef}
                        template={activeTemplate}
                        side={renderTarget.side}
                        member={renderTarget.member}
                        school={school}
                        scale={1}
                    />
                </div>
            )}
        </div>
    );
};

export default IdCards;
