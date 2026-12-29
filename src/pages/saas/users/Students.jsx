import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { get, post, put, del } from "@/lib/apiClient";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Tooltip from "@/components/ui/Tooltip";
import Select from "@/components/ui/Select";
import { toast } from "@/components/ui/NotificationCenter";
import DataTable from "@/components/ui/DataTable";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import ReportViewer from "@/components/ui/ReportViewer";
import EnrollmentReceipt from "@/components/ui/EnrollmentReceipt";
import { formatDate } from "@/lib/utils";

const StudentMoreActionsMenu = ({ items }) => {
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState({ top: 0, left: 0 });
    const btnRef = useRef(null);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!open) return;
        const handleOutside = (e) => {
            if (
                btnRef.current &&
                !btnRef.current.contains(e.target) &&
                menuRef.current &&
                !menuRef.current.contains(e.target)
            ) {
                setOpen(false);
            }
        };
        const handleClose = () => setOpen(false);
        const handleKey = (e) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("mousedown", handleOutside);
        window.addEventListener("scroll", handleClose, true);
        window.addEventListener("resize", handleClose);
        document.addEventListener("keydown", handleKey);
        return () => {
            document.removeEventListener("mousedown", handleOutside);
            window.removeEventListener("scroll", handleClose, true);
            window.removeEventListener("resize", handleClose);
            document.removeEventListener("keydown", handleKey);
        };
    }, [open]);

    const toggle = (e) => {
        e.stopPropagation();
        if (open) {
            setOpen(false);
            return;
        }
        const rect = btnRef.current?.getBoundingClientRect();
        if (!rect) return;
        const menuWidth = 224;
        const estimatedHeight = items.length * 40 + 16;
        const spaceBelow = window.innerHeight - rect.bottom;
        const top =
            spaceBelow < estimatedHeight && rect.top > estimatedHeight
                ? rect.top - estimatedHeight - 6
                : rect.bottom + 6;
        const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));
        setPos({ top, left });
        setOpen(true);
    };

    return (
        <>
            <button
                ref={btnRef}
                type="button"
                onClick={toggle}
                className="inline-flex items-center justify-center w-9 h-9 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white bg-slate-50 dark:bg-slate-700/50 rounded-lg transition-colors"
                title="More actions"
                aria-label="More actions"
            >
                <svg width="6" height="20" viewBox="0 0 6 20" fill="currentColor" aria-hidden="true">
                    <circle cx="3" cy="3" r="2.2" />
                    <circle cx="3" cy="10" r="2.2" />
                    <circle cx="3" cy="17" r="2.2" />
                </svg>
            </button>
            {open &&
                createPortal(
                    <div
                        ref={menuRef}
                        style={{ position: "fixed", top: pos.top, left: pos.left, width: 224, zIndex: 9999 }}
                        className="rounded-xl bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-slate-700 shadow-xl py-1.5"
                    >
                        {items.map((item, idx) => (
                            <React.Fragment key={item.label || idx}>
                                {item.dividerBefore && (
                                    <div className="my-1 border-t border-slate-100 dark:border-slate-700/80" />
                                )}
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setOpen(false);
                                        item.onClick?.();
                                    }}
                                    className={`w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2.5 transition-colors ${
                                        item.danger
                                            ? "text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                                            : item.tone === "emerald"
                                                ? "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                                                : item.tone === "amber"
                                                    ? "text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                                                    : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                                    }`}
                                >
                                    <Icon icon={item.icon} className="w-5 h-5 shrink-0" />
                                    <span className="truncate">{item.label}</span>
                                </button>
                            </React.Fragment>
                        ))}
                    </div>,
                    document.body
                )}
        </>
    );
};

const Students = () => {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isOpen, setIsOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [isConcessionOpen, setIsConcessionOpen] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [deleting, setDeleting] = useState(false);
    const [receiptData, setReceiptData] = useState(null);
    const [credTarget, setCredTarget] = useState(null);
    const [credResult, setCredResult] = useState(null);
    const [credResetParent, setCredResetParent] = useState(false);
    const [credSending, setCredSending] = useState(false);
    const [cancelTarget, setCancelTarget] = useState(null);
    const [cancelDate, setCancelDate] = useState(() => new Date().toISOString().split("T")[0]);
    const [cancelReason, setCancelReason] = useState("");
    const [cancelling, setCancelling] = useState(false);

    // Metadata
    const [classes, setClasses] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [sections, setSections] = useState([]);
    const [coursesList, setCoursesList] = useState([]);
    const [courseBatches, setCourseBatches] = useState([]);
    const [schoolInfo, setSchoolInfo] = useState(null);

    // Form States
    const [isEditMode, setIsEditMode] = useState(false);
    const [editId, setEditId] = useState(null);
    const [enrollmentMode, setEnrollmentMode] = useState("regular"); // 'regular' | 'course_only' | 'both'
    const [courseRows, setCourseRows] = useState([{ courseID: "", batchID: "" }]);

    const toMins = (t) => {
        if (!t) return null;
        const parts = String(t).slice(0, 5).split(":").map(Number);
        if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return null;
        return parts[0] * 60 + parts[1];
    };

    const formatBatchTime12 = (t) => {
        if (!t) return "";
        const parts = String(t).slice(0, 5).split(":").map(Number);
        if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return "";
        const period = parts[0] >= 12 ? "PM" : "AM";
        const h12 = parts[0] % 12 === 0 ? 12 : parts[0] % 12;
        return `${h12}:${String(parts[1]).padStart(2, "0")} ${period}`;
    };

    const getBatchTimingConflict = (candidate, otherBatchIDs) => {
        if (!candidate) return null;
        const cs = toMins(candidate.startTime);
        const ce = toMins(candidate.endTime);
        if (cs === null || ce === null) return null;
        for (const otherId of otherBatchIDs) {
            const other = courseBatches.find((b) => Number(b.value) === Number(otherId));
            if (!other) continue;
            const os = toMins(other.startTime);
            const oe = toMins(other.endTime);
            if (os !== null && oe !== null && cs < oe && os < ce) {
                return other;
            }
        }
        return null;
    };

    const syncCourseRows = (rows) => {
        setCourseRows(rows);
        const batchIDs = rows.map((r) => Number(r.batchID)).filter((n) => Number.isFinite(n) && n > 0);
        setFormData((p) => ({ ...p, courseBatchIDs: [...new Set(batchIDs)] }));
    };
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        fatherName: "",
        email: "",
        password: "",
        admissionNumber: "",
        rollNumber: "",
        dob: "",
        placeOfBirth: "",
        gender: "",
        bloodGroup: "",
        admissionDate: new Date().toISOString().split('T')[0],
        religion: "",
        classID: "",
        sectionID: "",
        academicYearID: "",
        courseBatchIDs: [],
        parentName: "",
        parentCNIC: "",
        parentPhone: "",
        parentEmail: "",
        parentOccupation: "",
        parentRelation: "Father",
        address: "",
        phone: "",
        photo: null
    });

    const [concessionData, setConcessionData] = useState({ amount: "", notes: "" });
    const [filters, setFilters] = useState({
        enrollmentType: "",
        yearID: "",
        classID: "",
        sectionID: "",
        courseID: "",
        batchID: "",
    });
    const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState("");
    const [filterSections, setFilterSections] = useState([]);

    const enrollmentTypeOptions = useMemo(() => [
        { value: "", label: "All Students" },
        { value: "regular", label: "Regular Classes" },
        { value: "course_only", label: "Extra Courses Only" },
    ], []);

    const enrollmentStatusOptions = useMemo(() => [
        { value: "", label: "All Statuses" },
        { value: "enrolled", label: "Currently Enrolled" },
        { value: "passed_out", label: "Passed Out" },
        { value: "cancelled", label: "Cancelled" },
    ], []);

    const filterBatchOptions = useMemo(() => {
        if (!filters.courseID) return [];
        const matched = coursesList.find((c) => String(c.ID) === String(filters.courseID));
        return (matched?.Batches || []).map((b) => ({
            value: b.ID,
            label: b.BatchName,
        }));
    }, [coursesList, filters.courseID]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const queryParams = new URLSearchParams();
            if (filters.enrollmentType) queryParams.append("enrollmentType", filters.enrollmentType);
            if (filters.yearID) queryParams.append("yearID", filters.yearID);
            if (filters.classID) queryParams.append("classID", filters.classID);
            if (filters.sectionID) queryParams.append("sectionID", filters.sectionID);
            if (filters.courseID) queryParams.append("courseID", filters.courseID);
            if (filters.batchID) queryParams.append("batchID", filters.batchID);

            const [stdRes, clsRes, sessRes, schoolRes, batchRes, coursesRes] = await Promise.all([
                get(`/users/students?${queryParams.toString()}`),
                get("/academic/classes"),
                get("/academic/years"),
                get("/users/school/profile"),
                get("/courses/batches/all").catch(() => ({ data: [] })),
                get("/courses").catch(() => ({ data: [] })),
            ]);
            if (stdRes?.data) {
                const getGrNum = (st) => {
                    const raw = String(st?.AdmissionNumber || st?.ID || "");
                    const tail = raw.split("-").pop() || raw;
                    const digits = tail.replace(/\D/g, "");
                    return digits ? Number(digits) : Number(st?.ID || 0);
                };
                setStudents([...stdRes.data].sort((a, b) => getGrNum(b) - getGrNum(a)));
            }
            if (clsRes?.data) setClasses(clsRes.data.map(c => ({ value: c.ID, label: c.Name, sections: c.sections })));
            if (sessRes?.data) setSessions(sessRes.data.map(s => ({ value: s.ID, label: s.Name })));
            if (schoolRes?.data || schoolRes) setSchoolInfo(schoolRes.data || schoolRes);
            if (Array.isArray(coursesRes?.data)) setCoursesList(coursesRes.data);
            if (batchRes?.data) {
                setCourseBatches(
                    batchRes.data.map(b => {
                        const timingLabel = b.StartTime && b.EndTime
                            ? `${formatBatchTime12(b.StartTime)} – ${formatBatchTime12(b.EndTime)}`
                            : (b.Schedule || "");
                        return {
                            value: b.ID,
                            label: `${b.BatchName || b.Name}${timingLabel ? ` (${timingLabel})` : ""}`,
                            fullLabel: `${b.CourseTitle} — ${b.BatchName || b.Name}${timingLabel ? ` (${timingLabel})` : ""}`,
                            courseID: b.CourseID,
                            courseTitle: b.CourseTitle,
                            batchName: b.BatchName || b.Name,
                            startTime: b.StartTime || null,
                            endTime: b.EndTime || null,
                            schedule: b.Schedule || "",
                        };
                    })
                );
            }
        } catch (err) {
            toast.error("Failed to load student data");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, [filters]);

    // Auto-fetch next GR & Roll
    useEffect(() => {
        const fetchNextNumbers = async () => {
            if (!formData.academicYearID || !formData.classID || !formData.sectionID || isEditMode) return;

            try {
                const res = await get(`/users/students/next-available?yearID=${formData.academicYearID}&classID=${formData.classID}&sectionID=${formData.sectionID}`);
                if (res?.data) {
                    const { nextGR, nextRoll } = res.data;
                    setFormData(prev => ({
                        ...prev,
                        admissionNumber: prev.admissionNumber || nextGR.toString(),
                        rollNumber: prev.rollNumber || nextRoll.toString()
                    }));
                }
            } catch (err) {
                console.error("Failed to suggest GR/Roll numbers", err);
            }
        };

        fetchNextNumbers();
    }, [formData.academicYearID, formData.classID, formData.sectionID, isEditMode, schoolInfo]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleClassChange = (selected) => {
        if (!selected) {
            setFormData(prev => ({ ...prev, classID: "", sectionID: "" }));
            setSections([]);
            return;
        }
        setFormData(prev => ({ ...prev, classID: selected.value, sectionID: "" }));
        const classSections = selected.sections ? (typeof selected.sections === 'string' ? JSON.parse(selected.sections) : selected.sections) : [];
        setSections(classSections.map(s => ({ value: s.ID, label: s.Name })));
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setFormData(prev => ({ ...prev, photo: reader.result }));
            reader.readAsDataURL(file);
        }
    };

    const onSubmit = async (e) => {
        e.preventDefault();

        // Validation logic
        if (!formData.firstName?.trim()) return toast.error("First Name is required");
        if (!formData.lastName?.trim()) return toast.error("Last Name is required");
        if (!isEditMode && !formData.classID && (!formData.courseBatchIDs || formData.courseBatchIDs.length === 0)) {
            return toast.error("Select a regular class or at least one extra-curricular course batch");
        }
        if (formData.classID && !formData.academicYearID) {
            return toast.error("Admission Year is required when assigning a regular class");
        }
        if (enrollmentMode !== "regular") {
            const incompleteRow = courseRows.find((r) => r.courseID && !r.batchID);
            if (incompleteRow) {
                return toast.error("Please select a batch for each chosen course");
            }
            const selectedBatchIDs = (formData.courseBatchIDs || []).map(Number).filter(Boolean);
            for (let i = 0; i < selectedBatchIDs.length; i++) {
                const candidate = courseBatches.find((b) => Number(b.value) === selectedBatchIDs[i]);
                const otherIDs = selectedBatchIDs.slice(i + 1);
                const conflict = getBatchTimingConflict(candidate, otherIDs);
                if (conflict) {
                    return toast.error(
                        `Batch timing conflict between "${candidate.courseTitle} (${candidate.batchName})" and "${conflict.courseTitle} (${conflict.batchName})".`
                    );
                }
            }
        }
        if (!formData.parentName?.trim()) return toast.error("Guardian Name is required");
        if (!formData.parentPhone?.trim()) return toast.error("Guardian contact number is required");

        try {
            setSubmitting(true);
            if (isEditMode) {
                await put(`/users/students/${editId}`, formData);
                toast.success("Student profile updated");
            } else {
                const res = await post("/users/students", formData);
                toast.success("Student admitted successfully");

                // Automatically open Enrollment Receipt for newly enrolled student
                const matchedClass = classes.find((c) => String(c.value) === String(formData.classID));
                const matchedSection = sections.find((s) => String(s.value) === String(formData.sectionID));
                const matchedSession = sessions.find((s) => String(s.value) === String(formData.academicYearID));
                const selectedCourses = courseBatches.filter((b) =>
                    (formData.courseBatchIDs || []).includes(b.value)
                );

                setReceiptData({
                    student: {
                        FirstName: formData.firstName,
                        LastName: formData.lastName,
                        FatherName: formData.fatherName,
                        AdmissionNumber: res?.data?.admissionNumber || formData.admissionNumber,
                        RollNumber: res?.data?.rollNumber || formData.rollNumber,
                        AdmissionDate: formData.admissionDate,
                        Dob: formData.dob,
                        PlaceOfBirth: formData.placeOfBirth,
                        Gender: formData.gender,
                        BloodGroup: formData.bloodGroup,
                        Religion: formData.religion,
                        Phone: formData.phone,
                        Email: formData.email,
                        Address: formData.address,
                        Photo: formData.photo,
                        ClassName: matchedClass?.label || "",
                        SectionName: matchedSection?.label || "",
                        AcademicYear: matchedSession?.label || "",
                        ParentName: formData.parentName,
                        ParentCNIC: formData.parentCNIC,
                        ParentPhone: formData.parentPhone,
                        ParentEmail: formData.parentEmail,
                        ParentOccupation: formData.parentOccupation,
                        ParentRelation: formData.parentRelation,
                    },
                    courses: selectedCourses,
                });
            }
            setIsOpen(false);
            resetForm();
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.message || err.message || "Operation failed");
        } finally {
            setSubmitting(false);
        }
    };

    const onConcessionSubmit = async (e) => {
        e.preventDefault();
        try {
            await put(`/users/students/${selectedStudent.ID}`, {
                concessionAmount: concessionData.amount,
                concessionNotes: concessionData.notes
            });
            toast.success("Concession updated");
            setIsConcessionOpen(false);
            fetchData();
        } catch (err) {
            toast.error("Failed to update concession");
        }
    };

    const handleConfirmDelete = async (e) => {
        e.preventDefault();
        if (!deleteTarget) return;
        const expectedName = `${deleteTarget.FirstName || ""} ${deleteTarget.LastName || ""}`.replace(/\s+/g, " ").trim();
        if (deleteConfirmText.replace(/\s+/g, " ").trim().toLowerCase() !== expectedName.toLowerCase()) {
            toast.warning(`Please type "${expectedName}" to confirm deletion.`);
            return;
        }
        try {
            setDeleting(true);
            const res = await del(`/users/students/${deleteTarget.ID}`);
            const cloudDeleted = res?.data?.cloudinary?.deleted || 0;
            toast.success(
                cloudDeleted > 0
                    ? `Student permanently deleted (${cloudDeleted} Cloudinary file${cloudDeleted > 1 ? "s" : ""} removed)`
                    : "Student and all associated records permanently deleted"
            );
            setDeleteTarget(null);
            setDeleteConfirmText("");
            fetchData();
        } catch (err) {
            toast.error(err.response?.data || "Failed to delete student");
        } finally {
            setDeleting(false);
        }
    };

    const resetForm = () => {
        setFormData({
            firstName: "", lastName: "", fatherName: "", email: "", password: "", admissionNumber: "", rollNumber: "",
            dob: "", placeOfBirth: "", gender: "", bloodGroup: "", admissionDate: new Date().toISOString().split('T')[0],
            religion: "", classID: "", sectionID: "", academicYearID: "", courseBatchIDs: [],
            parentName: "", parentCNIC: "", parentPhone: "", parentEmail: "", parentOccupation: "", parentRelation: "Father",
            address: "", phone: "", photo: null
        });
        setSections([]);
        setIsEditMode(false);
        setEditId(null);
        setEnrollmentMode("regular");
        setCourseRows([{ courseID: "", batchID: "" }]);
    };

    const columns = useMemo(() => [
        {
            Header: "Student",
            accessor: "AdmissionNumber",
            Cell: ({ row }) => {
                const isCancelled = String(row.original.EnrollmentStatus || "Active").toLowerCase() === "cancelled";
                return (
                    <div className="flex items-center space-x-3 min-w-[230px]">
                        <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center text-slate-500 shrink-0">
                            {row.original.Photo ? (
                                <img src={row.original.Photo} alt="Profile" className="h-full w-full object-cover" />
                            ) : (
                                <Icon icon="ph:user-bold" className="w-4 h-4" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                {row.original.FirstName} {row.original.LastName}
                            </div>
                            <div className="text-xs font-normal text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                GR No: {row.original.AdmissionNumber || row.original.ID}
                                {isCancelled && row.original.CancelledAt && (
                                    <span className="text-rose-500 dark:text-rose-400 ml-1.5">
                                        &bull; Left {formatDate(row.original.CancelledAt)}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                );
            }
        },
        {
            Header: "Class & Section",
            accessor: "ClassName",
            Cell: ({ row }) => (
                row.original.ClassName ? (
                    <div>
                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {row.original.ClassName}
                        </div>
                        <div className="text-xs font-normal text-slate-500 dark:text-slate-400">
                            Section: {row.original.SectionName || "None"}
                        </div>
                    </div>
                ) : (
                    <div className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                        Course Only
                    </div>
                )
            )
        },
        {
            Header: "Enrollment Status",
            accessor: "BatchEnrollmentStatus",
            Cell: ({ row }) => {
                const isCancelled = String(row.original.EnrollmentStatus || "Active").toLowerCase() === "cancelled";
                const isPassedOut = !isCancelled && row.original.BatchEnrollmentStatus === "Passed Out";
                const activeCourses = Array.isArray(row.original.ActiveCourses) ? row.original.ActiveCourses : [];
                const passedOutCourses = Array.isArray(row.original.PassedOutCourses) ? row.original.PassedOutCourses : [];
                const enrolledParts = [];
                if (row.original.ClassName) {
                    enrolledParts.push(
                        row.original.SectionName
                            ? `${row.original.ClassName} (${row.original.SectionName})`
                            : row.original.ClassName
                    );
                }
                for (const c of activeCourses) {
                    enrolledParts.push(`${c.courseTitle} (${c.batchName})`);
                }
                const passedOutParts = passedOutCourses.map((c) => `${c.courseTitle} (${c.batchName})`);

                return (
                    <div className="space-y-0.5 min-w-[220px] max-w-[320px]">
                        {isCancelled ? (
                            <Tooltip
                                content={`Cancelled on ${formatDate(row.original.CancelledAt)}${row.original.CancellationReason ? ` — ${row.original.CancellationReason}` : ""}`}
                                placement="top"
                                theme="dark"
                            >
                                <div className="text-sm font-semibold text-rose-600 dark:text-rose-400 cursor-help">
                                    Cancelled
                                </div>
                            </Tooltip>
                        ) : isPassedOut ? (
                            <div className="text-sm font-semibold text-violet-700 dark:text-violet-400">
                                Passed Out
                            </div>
                        ) : (
                            <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                                Currently Enrolled
                            </div>
                        )}

                        {enrolledParts.length > 0 && (
                            <div className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                                <span className="font-medium text-slate-500 dark:text-slate-400">Enrolled in: </span>
                                {enrolledParts.join(", ")}
                            </div>
                        )}
                        {passedOutParts.length > 0 && (
                            <div className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                                <span className="font-medium text-slate-500 dark:text-slate-400">Passed out from: </span>
                                {passedOutParts.join(", ")}
                            </div>
                        )}
                    </div>
                );
            }
        },
        {
            Header: "Guardian Details",
            accessor: "ParentName",
            Cell: ({ row }) => (
                <div>
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {row.original.ParentName || "No Info"}
                    </div>
                    <div className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        {row.original.ParentPhone || "---"}
                    </div>
                </div>
            )
        },
        {
            Header: "Concession",
            accessor: "ConcessionValue",
            Cell: ({ value, row }) => (
                <div onClick={() => { setSelectedStudent(row.original); setConcessionData({ amount: value || "", notes: "" }); setIsConcessionOpen(true); }} className="cursor-pointer group">
                    <div className="text-sm font-semibold text-success-600 dark:text-success-400">
                        PKR {value?.toLocaleString() || "0"}
                    </div>
                    <div className="text-xs font-normal text-slate-500 dark:text-slate-400 group-hover:underline">Update Concession</div>
                </div>
            )
        },
        {
            Header: "History",
            Cell: ({ row }) => (
                <button onClick={() => { setSelectedStudent(row.original); setIsHistoryOpen(true); }} className="text-primary-600 dark:text-primary-400 hover:text-primary-700 flex items-center gap-1.5 text-sm font-medium transition-colors">
                    <Icon icon="ph:clock-counter-clockwise-bold" className="w-4 h-4" /> Academic
                </button>
            )
        },
        {
            Header: "Actions",
            Cell: ({ row }) => {
                const student = row.original;
                const isCancelled = String(student.EnrollmentStatus || "Active").toLowerCase() === "cancelled";

                const handleEditClick = () => {
                    setEditId(student.ID);
                    const matchedClass = classes.find(c => c.value === student.ClassID);
                    const classSections = matchedClass?.sections
                        ? (typeof matchedClass.sections === 'string' ? JSON.parse(matchedClass.sections) : matchedClass.sections)
                        : [];
                    setSections(classSections.map(s => ({ value: s.ID, label: s.Name })));
                    const parsedCourseIDs = student.CourseIDs
                        ? String(student.CourseIDs).split(",").map(Number).filter(Boolean)
                        : [];
                    const parsedBatchIDs = student.BatchIDs
                        ? String(student.BatchIDs).split(",").map(Number).filter(Boolean)
                        : [];
                    const hasClass = Boolean(student.ClassID);
                    const hasCourse = parsedBatchIDs.length > 0 || Boolean(student.CourseSummary);
                    setEnrollmentMode(
                        hasClass && hasCourse
                            ? "both"
                            : !hasClass
                                ? "course_only"
                                : "regular"
                    );
                    const pairRows = student.CourseBatchPairs
                        ? String(student.CourseBatchPairs)
                            .split(",")
                            .map((pair) => {
                                const [cId, bId, rollNo] = pair.split(":");
                                const courseID = Number(cId);
                                const batchID = Number(bId);
                                return courseID && batchID
                                    ? { courseID, batchID, rollNumber: rollNo || "" }
                                    : null;
                            })
                            .filter(Boolean)
                        : parsedCourseIDs.map((cId, idx) => ({
                            courseID: cId,
                            batchID: parsedBatchIDs[idx] || "",
                            rollNumber: "",
                        }));
                    setCourseRows(pairRows.length > 0 ? pairRows : [{ courseID: "", batchID: "" }]);
                    const toLocalDateInput = (val) => {
                        if (!val) return "";
                        const s = String(val).trim();
                        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
                        const d = new Date(s);
                        if (Number.isNaN(d.getTime())) return s.split('T')[0] || "";
                        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    };
                    setFormData({
                        firstName: student.FirstName || "",
                        lastName: student.LastName || "",
                        fatherName: student.FatherName || "",
                        email: student.Email || "",
                        dob: toLocalDateInput(student.Dob),
                        placeOfBirth: student.PlaceOfBirth || "",
                        gender: student.Gender || "",
                        bloodGroup: student.BloodGroup || "",
                        admissionNumber: student.AdmissionNumber || (student.ID ? String(student.ID) : ""),
                        rollNumber: student.RollNumber || "",
                        admissionDate: toLocalDateInput(student.AdmissionDate),
                        religion: student.Religion || "",
                        classID: student.ClassID || "",
                        sectionID: student.SectionID || "",
                        academicYearID: student.AcademicYearID || "",
                        courseBatchIDs: parsedBatchIDs,
                        parentName: student.ParentName || "",
                        parentCNIC: student.ParentCNIC || "",
                        parentPhone: student.ParentPhone || "",
                        parentEmail: student.ParentEmail || "",
                        parentOccupation: student.ParentOccupation || "",
                        parentRelation: student.ParentRelation || "Father",
                        address: student.Address || "",
                        phone: student.Phone || "",
                        photo: student.Photo || null
                    });
                    setIsEditMode(true);
                    setIsOpen(true);
                };

                const moreItems = [
                    {
                        label: "Enrollment Receipt",
                        icon: "ph:receipt-bold",
                        onClick: () => setReceiptData({ student, courses: [] }),
                    },
                    {
                        label: "Portal Login Credentials",
                        icon: "ph:key-bold",
                        onClick: () => {
                            setCredTarget(student);
                            setCredResult(null);
                            setCredResetParent(false);
                        },
                    },
                    isCancelled
                        ? {
                              label: "Reactivate Enrollment",
                              icon: "ph:arrow-counter-clockwise-bold",
                              tone: "emerald",
                              onClick: async () => {
                                  if (!window.confirm(`Reactivate enrollment for ${student.FirstName} ${student.LastName}?`)) return;
                                  try {
                                      await post(`/users/students/${student.ID}/reactivate-enrollment`, {});
                                      toast.success("Enrollment reactivated");
                                      fetchData();
                                  } catch (err) {
                                      toast.error(err?.response?.data || "Failed to reactivate enrollment");
                                  }
                              },
                          }
                        : {
                              label: "Cancel Enrollment",
                              icon: "ph:user-minus-bold",
                              tone: "amber",
                              onClick: () => {
                                  setCancelTarget(student);
                                  setCancelDate(new Date().toISOString().split("T")[0]);
                                  setCancelReason("");
                              },
                          },
                    {
                        label: "Permanently Delete",
                        icon: "heroicons-outline:trash",
                        danger: true,
                        dividerBefore: true,
                        onClick: () => {
                            setDeleteTarget(student);
                            setDeleteConfirmText("");
                        },
                    },
                ];

                return (
                    <div className="flex items-center space-x-1.5">
                        <button
                            type="button"
                            onClick={handleEditClick}
                            className="inline-flex items-center justify-center w-9 h-9 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 bg-slate-50 dark:bg-slate-700/50 rounded-lg transition-colors"
                            title="Edit Student"
                        >
                            <Icon icon="ph:pencil-simple-bold" className="w-5 h-5" />
                        </button>
                        <StudentMoreActionsMenu items={moreItems} />
                    </div>
                );
            }
        }
    ], [classes, sessions, sections]);

    const filteredStudents = useMemo(() => {
        if (!enrollmentStatusFilter) return students;
        return students.filter((s) => {
            const isCancelled = String(s.EnrollmentStatus || "Active").toLowerCase() === "cancelled";
            if (enrollmentStatusFilter === "cancelled") return isCancelled;
            if (enrollmentStatusFilter === "passed_out") return !isCancelled && s.BatchEnrollmentStatus === "Passed Out";
            if (enrollmentStatusFilter === "enrolled") return !isCancelled && s.BatchEnrollmentStatus !== "Passed Out";
            return true;
        });
    }, [students, enrollmentStatusFilter]);

    const studentStats = useMemo(() => {
        let enrolled = 0;
        let passedOut = 0;
        let cancelled = 0;
        for (const s of students) {
            const isCancelled = String(s.EnrollmentStatus || "Active").toLowerCase() === "cancelled";
            if (isCancelled) {
                cancelled += 1;
            } else if (s.BatchEnrollmentStatus === "Passed Out") {
                passedOut += 1;
            } else {
                enrolled += 1;
            }
        }
        return {
            total: students.length,
            enrolled,
            passedOut,
            cancelled,
        };
    }, [students]);

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:student-bold"
                title="Student Management"
                description="Manage admissions, view academic history, and oversee fee concessions for all students."
            />

            {/* KPI Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-2xl border border-violet-300/70 dark:border-primary-500/35 bg-gradient-to-br from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Total Students
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : studentStats.total}
                        </h3>
                    </div>
                    <Icon icon="ph:users-three-duotone" className="w-14 h-14 text-primary-600/80 dark:text-primary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Currently Enrolled
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : studentStats.enrolled}
                        </h3>
                    </div>
                    <Icon icon="ph:student-duotone" className="w-14 h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-sky-300/70 dark:border-secondary-500/35 bg-gradient-to-br from-sky-200/80 via-sky-100/55 to-sky-50/40 dark:from-secondary-500/30 dark:via-secondary-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Passed Out
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : studentStats.passedOut}
                        </h3>
                    </div>
                    <Icon icon="ph:graduation-cap-duotone" className="w-14 h-14 text-secondary-600/80 dark:text-secondary-400 shrink-0" />
                </div>

                <div className="rounded-2xl border border-rose-300/70 dark:border-rose-500/35 bg-gradient-to-br from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F] p-4 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                            Cancelled
                        </p>
                        <h3 className="text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                            {loading ? "—" : studentStats.cancelled}
                        </h3>
                    </div>
                    <Icon icon="ph:user-minus-duotone" className="w-14 h-14 text-rose-600/80 dark:text-rose-400 shrink-0" />
                </div>
            </div>

            {/* Academic & Extra-Course Filter Bar */}
            <div className="flex flex-wrap gap-3 items-center">
                <div className="flex-1 min-w-[160px]">
                    <Select
                        options={enrollmentTypeOptions}
                        value={enrollmentTypeOptions.find((o) => o.value === filters.enrollmentType) || enrollmentTypeOptions[0]}
                        onChange={(s) => {
                            const nextType = s?.value || "";
                            setFilters((p) => ({
                                ...p,
                                enrollmentType: nextType,
                                ...(nextType === "course_only"
                                    ? { yearID: "", classID: "", sectionID: "" }
                                    : nextType === "regular"
                                        ? { courseID: "", batchID: "" }
                                        : {}),
                            }));
                            if (nextType === "course_only") setFilterSections([]);
                        }}
                        label="Enrollment"
                        icon="ph:funnel-duotone"
                    />
                </div>

                {filters.enrollmentType !== "course_only" && (
                    <>
                        <div className="flex-1 min-w-[150px]">
                            <Select options={sessions} value={sessions.find(s => s.value === filters.yearID) || null} onChange={(s) => setFilters(p => ({ ...p, yearID: s?.value || "" }))} isClearable label="Session" className="" icon="ph:calendar-blank-duotone" />
                        </div>
                        <div className="flex-1 min-w-[150px]">
                            <Select options={classes} value={classes.find(c => c.value === filters.classID) || null} onChange={(s) => {
                                setFilters(p => ({ ...p, classID: s?.value || "", sectionID: "" }));
                                if (s) {
                                    const cls = classes.find(c => c.value === s.value);
                                    const classSections = cls?.sections ? (typeof cls.sections === 'string' ? JSON.parse(cls.sections) : cls.sections) : [];
                                    setFilterSections(classSections.map(sec => ({ value: sec.ID, label: sec.Name })));
                                } else {
                                    setFilterSections([]);
                                }
                            }} isClearable label="Class" className="" icon="ph:chalkboard-duotone" />
                        </div>
                        <div className="flex-1 min-w-[150px]">
                            <Select options={filterSections} value={filterSections.find(s => s.value === filters.sectionID) || null} onChange={(s) => setFilters(p => ({ ...p, sectionID: s?.value || "" }))} isClearable label="Section" className="" icon="ph:layout-duotone" />
                        </div>
                    </>
                )}

                {filters.enrollmentType !== "regular" && (
                    <div className="flex-1 min-w-[160px]">
                        <Select
                            options={coursesList.map((c) => ({ value: c.ID, label: c.Title }))}
                            value={
                                filters.courseID
                                    ? {
                                        value: filters.courseID,
                                        label: coursesList.find((c) => String(c.ID) === String(filters.courseID))?.Title || "Course",
                                    }
                                    : null
                            }
                            onChange={(s) => setFilters((p) => ({ ...p, courseID: s?.value || "", batchID: "" }))}
                            isClearable
                            label="Extra Course"
                            icon="ph:certificate-duotone"
                        />
                    </div>
                )}

                {filters.enrollmentType === "course_only" && (
                    <div className="flex-1 min-w-[150px]">
                        <Select
                            options={filterBatchOptions}
                            value={filterBatchOptions.find((b) => String(b.value) === String(filters.batchID)) || null}
                            onChange={(s) => setFilters((p) => ({ ...p, batchID: s?.value || "" }))}
                            isClearable
                            isDisabled={!filters.courseID}
                            label="Batch"
                            icon="ph:stack-duotone"
                        />
                    </div>
                )}

                <div className="flex-1 min-w-[165px]">
                    <Select
                        options={enrollmentStatusOptions}
                        value={enrollmentStatusOptions.find((o) => o.value === enrollmentStatusFilter) || enrollmentStatusOptions[0]}
                        onChange={(s) => setEnrollmentStatusFilter(s?.value || "")}
                        label="Enrollment Status"
                        icon="ph:user-check-duotone"
                    />
                </div>

                <button
                    type="button"
                    title="Reset Filters"
                    aria-label="Reset Filters"
                    onClick={() => {
                        setFilters({ enrollmentType: "", yearID: "", classID: "", sectionID: "", courseID: "", batchID: "" });
                        setEnrollmentStatusFilter("");
                        setFilterSections([]);
                    }}
                    className="h-[48px] w-[48px] rounded-[10px] border border-[#e1e9f1] dark:border-[#2f3336] bg-white dark:bg-[#111111] text-slate-600 dark:text-slate-300 hover:border-primary-500 hover:text-primary-600 flex items-center justify-center flex-shrink-0 transition-colors"
                >
                    <Icon icon="ph:arrow-counter-clockwise-bold" className="text-lg" />
                </button>
                <Button
                    text="Admit New Student"
                    icon="ph:plus-bold"
                    className="btn-primary h-[48px] px-4 rounded-[10px] text-xs font-semibold whitespace-nowrap flex-shrink-0"
                    onClick={() => { resetForm(); setIsOpen(true); }}
                />
            </div>

            <div className="bg-white dark:bg-[#111111] rounded-2xl border dark:border-[#2f3336] shadow-sm overflow-hidden transition-all">
                {loading ? <SkeletonTable count={7} /> : (
                    <DataTable columns={columns} data={filteredStudents} pageSize={10} className="" />
                )}
            </div>

            {/* Admission Modal */}
            <Modal
                title={isEditMode ? `Edit Student Profile: ${formData.firstName}` : "New Student Admission"}
                activeModal={isOpen}
                onClose={() => setIsOpen(false)}
                className="max-w-7xl overflow-hidden rounded-3xl"
            >
                <form onSubmit={onSubmit} className="space-y-8 p-1">
                    <div className="space-y-8">
                        {/* SECTION 1: PERSONAL DETAILS */}
                        <div className="space-y-4">
                            <div className="flex items-center space-x-3 pb-2 border-b dark:border-slate-700/50">
                                <div className="h-9 w-9 rounded-xl bg-primary-500/10 flex items-center justify-center text-primary-500">
                                    <Icon icon="ph:user-bold" className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Personal Journey</h4>
                                    <p className="text-xs text-slate-400 font-medium">Official identity and demographic information of the student.</p>
                                </div>
                            </div>
                            <div className="flex flex-col md:flex-row gap-6">
                                {/* PHOTO UPLOAD - Auto Width */}
                                <div className="flex-shrink-0">
                                    <div className="flex flex-col items-center">
                                        <div className="h-32 w-28 rounded-xl border-2 border-white dark:border-slate-700 shadow-lg overflow-hidden relative group transition-transform hover:scale-105 active:scale-95 cursor-pointer bg-slate-200 dark:bg-slate-700">
                                            {formData.photo ? (
                                                <img src={formData.photo} alt="Preview" className="h-full w-full object-cover" />
                                            ) : (
                                                <div className="h-full w-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 text-xs text-center px-2 font-bold">
                                                    <Icon icon="ph:user-circle-plus-duotone" className="w-10 h-10 mb-1 opacity-50" />
                                                    Upload Photo
                                                </div>
                                            )}
                                            <input type="file" accept="image/*" onChange={handlePhotoChange} className="absolute inset-0 opacity-0 cursor-pointer" title="Upload passport size photo" />
                                        </div>
                                    </div>
                                </div>

                                {/* FORM FIELDS - Grow to fill */}
                                <div className="flex-grow grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-3">
                                    <Textinput name="firstName" label="First Name *" placeholder="Student's legal first name" value={formData.firstName} onChange={handleChange} required className="" icon="ph:user-bold" />
                                    <Textinput name="lastName" label="Last Name *" placeholder="Legal last name" value={formData.lastName} onChange={handleChange} required className="" icon="ph:user-bold" />
                                    <Textinput name="fatherName" label="Father's Name" placeholder="Father's full name" value={formData.fatherName} onChange={handleChange} className="" icon="ph:user-circle-bold" />
                                    <Textinput type="date" name="dob" label="Date of Birth" value={formData.dob} onChange={handleChange} className="" icon="ph:calendar-bold" />
                                    <Textinput name="placeOfBirth" label="Place of Birth" placeholder="City / District" value={formData.placeOfBirth} onChange={handleChange} className="" icon="ph:map-pin-area-bold" />
                                    <Select label="Gender" options={[{ value: 'Male', label: 'Male' }, { value: 'Female', label: 'Female' }, { value: 'Other', label: 'Other' }]} value={formData.gender ? { value: formData.gender, label: formData.gender } : null} onChange={(s) => setFormData(p => ({ ...p, gender: s.value }))} className="" icon="ph:gender-intersex-bold" />
                                    <Select label="Blood Group" options={['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(b => ({ value: b, label: b }))} value={formData.bloodGroup ? { value: formData.bloodGroup, label: formData.bloodGroup } : null} onChange={(s) => setFormData(p => ({ ...p, bloodGroup: s.value }))} className="" icon="ph:drop-bold" />
                                    <Textinput name="phone" label="Contact (Personal)" placeholder="Personal contact if any" value={formData.phone} onChange={handleChange} className="" icon="ph:phone-bold" />
                                    <Textinput type="email" name="email" label="Student Email" placeholder="student@example.com" value={formData.email} onChange={handleChange} className="" icon="ph:envelope-simple-bold" />
                                </div>
                            </div>
                        </div>

                        {/* SECTION 2: ACADEMIC ASSIGNMENT */}
                        <div className="space-y-4 bg-slate-50/50 dark:bg-slate-800/10 p-4 rounded-3xl border dark:border-slate-700/50">
                            <div className="flex items-center space-x-3 pb-2">
                                <div className="h-9 w-9 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500">
                                    <Icon icon="ph:chalkboard-teacher-bold" className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Academic & Course Enrollment</h4>
                                    <p className="text-xs text-slate-400 font-medium">Enroll into a regular class, extra-curricular course batch(es), or both.</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-3 pt-2">
                                <div className="md:col-span-3">
                                    <Select
                                        label="Enrollment Type *"
                                        options={[
                                            { value: "regular", label: "Regular Class" },
                                            { value: "course_only", label: "Course Only (Extra-Curricular)" },
                                            { value: "both", label: "Regular Class + Extra Course" },
                                        ]}
                                        value={{
                                            value: enrollmentMode,
                                            label:
                                                enrollmentMode === "course_only"
                                                    ? "Course Only (Extra-Curricular)"
                                                    : enrollmentMode === "both"
                                                        ? "Regular Class + Extra Course"
                                                        : "Regular Class",
                                        }}
                                        onChange={(opt) => {
                                            const mode = opt?.value || "regular";
                                            setEnrollmentMode(mode);
                                            if (mode === "course_only") {
                                                setFormData((p) => ({ ...p, academicYearID: "", classID: "", sectionID: "" }));
                                            } else if (mode === "regular") {
                                                setCourseRows([{ courseID: "", batchID: "" }]);
                                                setFormData((p) => ({ ...p, courseBatchIDs: [] }));
                                            }
                                        }}
                                        icon="ph:student-bold"
                                    />
                                </div>

                                {enrollmentMode !== "course_only" && (
                                    <>
                                        <Select
                                            label="Admission Year *"
                                            options={sessions}
                                            value={sessions.find(s => s.value === formData.academicYearID) || null}
                                            onChange={(s) => setFormData(p => ({ ...p, academicYearID: s?.value || "" }))}
                                            isClearable
                                            isSearchable
                                            className=""
                                            icon="ph:calendar-bold"
                                        />
                                        <Select
                                            label="Target Class *"
                                            options={classes}
                                            value={classes.find(c => c.value === formData.classID) || null}
                                            onChange={handleClassChange}
                                            isClearable
                                            isSearchable
                                            className=""
                                            icon="ph:chalkboard-bold"
                                        />
                                        <Select
                                            label="Section"
                                            options={sections}
                                            value={sections.find(s => s.value === formData.sectionID) || null}
                                            onChange={(s) => setFormData(p => ({ ...p, sectionID: s?.value || "" }))}
                                            isClearable
                                            isSearchable
                                            className=""
                                            icon="ph:layout-bold"
                                        />
                                    </>
                                )}

                                {enrollmentMode !== "regular" && (
                                    <div className="md:col-span-3 space-y-3">
                                        {courseRows.map((row, idx) => {
                                            const otherCourseIDs = new Set(
                                                courseRows
                                                    .filter((_, i) => i !== idx)
                                                    .map((r) => Number(r.courseID))
                                                    .filter(Boolean)
                                            );
                                            const otherBatchIDs = courseRows
                                                .filter((_, i) => i !== idx)
                                                .map((r) => Number(r.batchID))
                                                .filter(Boolean);

                                            const courseOptions = coursesList
                                                .filter((c) => !otherCourseIDs.has(Number(c.ID)) || Number(c.ID) === Number(row.courseID))
                                                .map((c) => ({ value: c.ID, label: c.Title }));

                                            const batchOptions = courseBatches
                                                .filter((b) => Number(b.courseID) === Number(row.courseID))
                                                .map((b) => {
                                                    const conflict = getBatchTimingConflict(b, otherBatchIDs);
                                                    return {
                                                        ...b,
                                                        isDisabled: Boolean(conflict),
                                                        label: conflict
                                                            ? `${b.label} — Conflicts with ${conflict.batchName}`
                                                            : b.label,
                                                    };
                                                });

                                            const selectedBatchObj = batchOptions.find((b) => Number(b.value) === Number(row.batchID)) || null;
                                            const activeConflict = selectedBatchObj ? getBatchTimingConflict(selectedBatchObj, otherBatchIDs) : null;

                                            return (
                                                <div key={idx} className="space-y-1.5">
                                                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                                                        <div className="md:col-span-6">
                                                            <Select
                                                                label={`Extra-Curricular Course ${courseRows.length > 1 ? `#${idx + 1} ` : ""}*`}
                                                                options={courseOptions}
                                                                value={courseOptions.find((c) => Number(c.value) === Number(row.courseID)) || null}
                                                                onChange={(opt) => {
                                                                    const next = [...courseRows];
                                                                    next[idx] = { courseID: opt?.value || "", batchID: "" };
                                                                    syncCourseRows(next);
                                                                }}
                                                                isSearchable
                                                                isClearable
                                                                placeholder="Select an extra-curricular course..."
                                                                icon="ph:certificate-bold"
                                                            />
                                                        </div>
                                                        <div className={courseRows.length > 1 ? "md:col-span-5" : "md:col-span-6"}>
                                                            <Select
                                                                label="Course Batch *"
                                                                options={batchOptions}
                                                                value={selectedBatchObj}
                                                                onChange={(opt) => {
                                                                    if (opt?.isDisabled) {
                                                                        toast.error("This batch conflicts with another selected course timing.");
                                                                        return;
                                                                    }
                                                                    const next = [...courseRows];
                                                                    next[idx] = { ...next[idx], batchID: opt?.value || "" };
                                                                    syncCourseRows(next);
                                                                }}
                                                                isDisabled={!row.courseID}
                                                                isSearchable
                                                                isClearable
                                                                placeholder={row.courseID ? "Select batch..." : "Select course first"}
                                                                icon="ph:clock-bold"
                                                            />
                                                        </div>
                                                        {courseRows.length > 1 && (
                                                            <div className="md:col-span-1 flex justify-end">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const next = courseRows.filter((_, i) => i !== idx);
                                                                        syncCourseRows(next.length > 0 ? next : [{ courseID: "", batchID: "" }]);
                                                                    }}
                                                                    className="h-[46px] w-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-danger-500 hover:border-danger-300 flex items-center justify-center transition-colors"
                                                                    title="Remove course"
                                                                >
                                                                    <Icon icon="ph:trash-bold" className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                    {activeConflict && (
                                                        <p className="text-xs text-danger-600 dark:text-danger-400 mb-0 flex items-center gap-1.5">
                                                            <Icon icon="ph:warning-circle-bold" className="w-3.5 h-3.5 shrink-0" />
                                                            Conflicts with {activeConflict.courseTitle} ({activeConflict.batchName})
                                                        </p>
                                                    )}
                                                    {row.courseID && row.batchID && (
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 pl-1">
                                                            Course Roll #:{" "}
                                                            <strong className="text-slate-700 dark:text-slate-200">
                                                                {row.rollNumber || "Auto-assigned on save"}
                                                            </strong>
                                                        </p>
                                                    )}
                                                </div>
                                            );
                                        })}

                                        <div className="flex justify-start">
                                            <button
                                                type="button"
                                                onClick={() => syncCourseRows([...courseRows, { courseID: "", batchID: "" }])}
                                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
                                                disabled={courseRows.length >= coursesList.length && coursesList.length > 0}
                                            >
                                                <Icon icon="ph:plus-circle-bold" className="w-4 h-4" />
                                                Add Another Course
                                            </button>
                                        </div>
                                    </div>
                                )}
                                <div className="space-y-1">
                                    <Textinput
                                        name="admissionNumber"
                                        label="Admission Number (GR)"
                                        placeholder="e.g. 501"
                                        value={formData.admissionNumber}
                                        onChange={(e) => {
                                            const val = e.target.value.replace(/[^0-9]/g, '');
                                            setFormData(p => ({ ...p, admissionNumber: val }));
                                        }}
                                        className="text-primary-500 font-bold"
                                        icon="ph:identification-card-bold"
                                    />
                                </div>
                                {enrollmentMode !== "course_only" && (
                                    <Textinput
                                        name="rollNumber"
                                        label={enrollmentMode === "both" ? "Class Roll Number" : "Roll Number"}
                                        placeholder="Auto-calculated"
                                        value={formData.rollNumber}
                                        onChange={handleChange}
                                        className="font-bold"
                                        icon="ph:hash-bold"
                                    />
                                )}
                                <Textinput type="date" name="admissionDate" label="Admission Date" value={formData.admissionDate} onChange={handleChange} className="" icon="ph:calendar-plus-bold" />
                            </div>
                        </div>

                        {/* SECTION 3: GUARDIAN & CONTACT INFO */}
                        <div className="space-y-4 lg:pb-6">
                            <div className="flex items-center space-x-3 pb-2 border-b dark:border-slate-700/50">
                                <div className="h-9 w-9 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                                    <Icon icon="ph:users-three-bold" className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Guardian & Governance</h4>
                                    <p className="text-xs text-slate-400 font-medium">Primary contact for emergency and regular communications.</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-3">
                                <Textinput name="parentName" label="Guardian Name *" placeholder="Full name as per ID card" value={formData.parentName} onChange={handleChange} required className="" icon="ph:user-circle-gear-bold" />
                                <Textinput name="parentCNIC" label="Guardian CNIC" placeholder="XXXXX-XXXXXXX-X" value={formData.parentCNIC} onChange={handleChange} className="" icon="ph:identification-badge-bold" />
                                <Select label="Relation" options={['Father', 'Mother', 'Brother', 'Sister', 'Uncle', 'Other'].map(r => ({ value: r, label: r }))} value={formData.parentRelation ? { value: formData.parentRelation, label: formData.parentRelation } : null} onChange={(s) => setFormData(p => ({ ...p, parentRelation: s.value }))} className="" icon="ph:users-three-bold" />
                                <Textinput name="parentPhone" label="Primary Contact *" placeholder="+92 XXX XXXXXXX" value={formData.parentPhone} onChange={handleChange} required className="" icon="ph:phone-bold" />
                                <Textinput type="email" name="parentEmail" label="Guardian Email" placeholder="parent@institution.edu" value={formData.parentEmail} onChange={handleChange} className="" icon="ph:envelope-bold" />
                                <Textinput name="parentOccupation" label="Occupation" placeholder="e.g. Educationist" value={formData.parentOccupation} onChange={handleChange} className="" icon="ph:briefcase-bold" />
                                <Textinput name="address" label="Home Residence" placeholder="Secondary contact / emergency phone" value={formData.address} onChange={handleChange} classGroup="md:col-span-3" className="" icon="ph:map-pin-bold" />
                            </div>
                        </div>
                    </div>

                    <div className="pt-8 border-t dark:border-slate-700 flex justify-end items-center space-x-4">
                        <span className="text-xs text-slate-400 font-medium hidden md:block">* All data is encrypted and strictly used for academic administration.</span>
                        <Button type="button" text="Cancel" className="btn-light px-8 text-xs" onClick={() => setIsOpen(false)} />
                        <Button
                            type="submit"
                            text={submitting ? "Please wait..." : (isEditMode ? "Propagate Changes" : "Confirm Enrollment")}
                            className="btn-primary px-12 text-xs transition-all active:scale-95"
                            disabled={submitting}
                        />
                    </div>
                </form>
            </Modal>

            {/* Academic History Modal */}
            <Modal title={selectedStudent ? `Academic History: ${selectedStudent.FirstName}` : "History"} activeModal={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} className="max-w-2xl">
                <div className="space-y-4 py-2">
                    <div className="bg-primary-50 dark:bg-primary-900/10 p-4 rounded-xl border border-primary-100 dark:border-primary-800/30 flex items-center justify-between">
                        <div>
                            <div className="text-xs font-bold text-primary-600 dark:text-primary-400">Admitted Date</div>
                            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{formatDate(selectedStudent?.AdmissionDate)}</div>
                        </div>
                        <div className="text-right">
                            <div className="text-xs font-bold text-primary-600 dark:text-primary-400">Status</div>
                            <Badge label="Active Student" className="badge-soft-success" />
                        </div>
                    </div>

                    <div className="border-t dark:border-slate-700 pt-4">
                        <h5 className="text-xs font-bold text-slate-400 mb-3 pl-1">Promotion & Batch Log</h5>
                        <div className="space-y-3">
                            {(selectedStudent?.AcademicHistory ? (typeof selectedStudent.AcademicHistory === 'string' ? JSON.parse(selectedStudent.AcademicHistory) : selectedStudent.AcademicHistory) : []).map((h, i) => (
                                <div key={i} className="flex items-start space-x-3 p-3 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-800/40 relative">
                                    <div className="h-full w-0.5 absolute left-6 top-10 bottom-0 bg-slate-200 dark:bg-slate-700 -z-10"></div>
                                    <div className="h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0 border dark:border-slate-600 mt-1">
                                        <div className="h-2 w-2 rounded-full bg-primary-500"></div>
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between">
                                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{h.Action} to {h.ClassName || 'New Class'}</span>
                                            <span className="text-xs text-slate-400 font-bold">{formatDate(h.Date)}</span>
                                        </div>
                                        <div className="text-xs text-slate-500 mt-0.5">{h.Notes}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </Modal>

            {/* Permanently Delete Student Confirmation Modal */}
            <Modal
                title="Permanently Delete Student"
                activeModal={Boolean(deleteTarget)}
                onClose={() => {
                    if (!deleting) {
                        setDeleteTarget(null);
                        setDeleteConfirmText("");
                    }
                }}
                className="max-w-xl"
            >
                {deleteTarget && (() => {
                    const fullName = `${deleteTarget.FirstName || ""} ${deleteTarget.LastName || ""}`.replace(/\s+/g, " ").trim();
                    const isMatch = deleteConfirmText.replace(/\s+/g, " ").trim().toLowerCase() === fullName.toLowerCase();
                    return (
                        <form onSubmit={handleConfirmDelete} className="space-y-4">
                            <div className="p-3.5 rounded-xl bg-danger-500/10 border border-danger-500/25 flex items-start gap-3">
                                <Icon icon="ph:warning-octagon-duotone" className="text-2xl text-danger-500 shrink-0 mt-0.5" />
                                <div className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
                                    <p className="font-semibold text-danger-600 dark:text-danger-400 mb-0">
                                        This action is permanent and cannot be undone.
                                    </p>
                                    <p className="mb-0 leading-relaxed">
                                        Deleting <strong>{fullName}</strong> (GR: {deleteTarget.AdmissionNumber || deleteTarget.ID || "N/A"}) will permanently erase their profile, login account, attendance, fee vouchers &amp; payments, assignments, assessments, extra-curricular enrollments, and all associated Cloudinary files (profile photo &amp; uploads).
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
                                <div className="h-11 w-11 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center text-slate-500 shrink-0">
                                    {deleteTarget.Photo ? (
                                        <img src={deleteTarget.Photo} alt={fullName} className="h-full w-full object-cover" />
                                    ) : (
                                        <Icon icon="ph:user-bold" className="w-5 h-5" />
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                        {fullName}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                        {deleteTarget.ClassName
                                            ? `${deleteTarget.ClassName}${deleteTarget.SectionName ? ` — ${deleteTarget.SectionName}` : ""}`
                                            : "Course Only (Extra-curricular)"}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <p className="text-xs text-slate-600 dark:text-slate-300 mb-0">
                                    Type <span className="font-semibold text-danger-600 dark:text-danger-400 select-all">{fullName}</span> below to confirm:
                                </p>
                                <Textinput
                                    label="Confirm Student Name"
                                    placeholder={fullName}
                                    value={deleteConfirmText}
                                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                                    icon="ph:shield-warning-bold"
                                    autoFocus
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                                <Button
                                    type="button"
                                    text="Cancel"
                                    className="btn-light"
                                    disabled={deleting}
                                    onClick={() => {
                                        setDeleteTarget(null);
                                        setDeleteConfirmText("");
                                    }}
                                />
                                <Button
                                    type="submit"
                                    text={deleting ? "Deleting..." : "Permanently Delete"}
                                    icon="ph:trash-bold"
                                    className="btn-danger"
                                    disabled={!isMatch || deleting}
                                />
                            </div>
                        </form>
                    );
                })()}
            </Modal>

            {/* Fee Concession Modal */}
            <Modal title={selectedStudent ? `Fee Concession: ${selectedStudent.FirstName}` : "Concession"} activeModal={isConcessionOpen} onClose={() => setIsConcessionOpen(false)} className="max-w-lg">
                <div className="space-y-4 py-2">
                    <form onSubmit={onConcessionSubmit} className="dark:bg-slate-800/20 p-4 rounded-xl border dark:border-slate-700 space-y-4">
                        <Textinput type="number" label="Monthly Concession Amount (PKR)" placeholder="e.g. 1500" value={concessionData.amount} onChange={(e) => setConcessionData({ ...concessionData, amount: e.target.value })} />
                        <Textinput label="Reason / Notes" placeholder="Special scholarship..." value={concessionData.notes} onChange={(e) => setConcessionData({ ...concessionData, notes: e.target.value })} />
                        <Button type="submit" text="Apply Concession" className="btn-primary w-full shadow-lg" />
                    </form>

                    <div className="pt-2">
                        <h5 className="text-xs font-bold text-slate-400 mb-3 pl-1">Concession History</h5>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                            {(selectedStudent?.ConcessionHistory ? (typeof selectedStudent.ConcessionHistory === 'string' ? JSON.parse(selectedStudent.ConcessionHistory) : selectedStudent.ConcessionHistory) : []).map((h, i) => (
                                <div key={i} className="flex justify-between items-center p-3 rounded-lg border dark:border-slate-700 bg-slate-50 dark:bg-slate-800/20 text-xs ">
                                    <div className="font-bold text-success-500">PKR {h.Amount?.toLocaleString()}</div>
                                    <div className="text-slate-400">{formatDate(h.Date)}</div>
                                    <div className="text-right truncate max-w-[150px] italic text-slate-500">{h.Notes}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </Modal>
            {/* Cancel Enrollment Modal */}
            <Modal
                title={cancelTarget ? `Cancel Enrollment — ${cancelTarget.FirstName} ${cancelTarget.LastName}` : "Cancel Enrollment"}
                activeModal={Boolean(cancelTarget)}
                onClose={() => !cancelling && setCancelTarget(null)}
                className="max-w-lg"
            >
                {cancelTarget && (
                    <form
                        onSubmit={async (e) => {
                            e.preventDefault();
                            if (!cancelReason.trim()) {
                                return toast.error("Please enter a cancellation reason");
                            }
                            try {
                                setCancelling(true);
                                await post(`/users/students/${cancelTarget.ID}/cancel-enrollment`, {
                                    cancelledAt: cancelDate,
                                    reason: cancelReason.trim(),
                                });
                                toast.success("Student enrollment cancelled");
                                setCancelTarget(null);
                                fetchData();
                            } catch (err) {
                                toast.error(err?.response?.data || "Failed to cancel enrollment");
                            } finally {
                                setCancelling(false);
                            }
                        }}
                        className="space-y-4"
                    >
                        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                            <Icon icon="ph:warning-circle-bold" className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>
                                Cancelling enrollment marks this student as <strong>Cancelled</strong> as of the selected date. Any unpaid fee dues up to the cancellation date will continue to appear in the <strong>Fee Dues</strong> list with a Cancelled indicator.
                            </span>
                        </div>

                        <Textinput
                            type="date"
                            label="Cancellation Date *"
                            value={cancelDate}
                            onChange={(e) => setCancelDate(e.target.value)}
                            icon="ph:calendar-blank-bold"
                            required
                        />

                        <Textarea
                            label="Cancellation Reason *"
                            placeholder="e.g. Left mid-course, relocated to another city, personal reasons..."
                            row={3}
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            required
                        />

                        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                            <Button
                                type="button"
                                text="Keep Active"
                                className="btn-light px-5 text-xs"
                                onClick={() => setCancelTarget(null)}
                                disabled={cancelling}
                            />
                            <Button
                                type="submit"
                                text={cancelling ? "Cancelling..." : "Confirm Cancellation"}
                                icon="ph:prohibit-bold"
                                className="btn-danger px-5 text-xs"
                                disabled={cancelling}
                            />
                        </div>
                    </form>
                )}
            </Modal>

            {/* Student & Parent Portal Credentials Modal */}
            <Modal
                title={credTarget ? `Portal Access — ${credTarget.FirstName} ${credTarget.LastName}` : "Portal Access"}
                activeModal={Boolean(credTarget)}
                onClose={() => !credSending && setCredTarget(null)}
                className="max-w-lg"
            >
                {credTarget && (
                    <div className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                            <div><span className="text-slate-400">Student GR #:</span> <strong className="text-slate-800 dark:text-slate-100">{credTarget.AdmissionNumber || credTarget.ID}</strong></div>
                            <div><span className="text-slate-400">Parent Email:</span> <strong className="text-slate-800 dark:text-slate-100">{credTarget.ParentEmail || "Not registered"}</strong></div>
                            <div><span className="text-slate-400">Parent Phone:</span> <strong className="text-slate-800 dark:text-slate-100">{credTarget.ParentPhone || credTarget.Phone || "Not registered"}</strong></div>
                        </div>

                        {!credResult ? (
                            <div className="space-y-3">
                                <p className="text-xs text-slate-600 dark:text-slate-300 mb-0 leading-relaxed">
                                    This generates a fresh Student Portal password (GR # login), ensures the Parent Portal account is linked for all siblings under the same phone/email, emails the detailed login guide to the parent&apos;s email, and queues an SMS.
                                </p>
                                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={credResetParent}
                                        onChange={(e) => setCredResetParent(e.target.checked)}
                                        className="rounded border-slate-300 text-primary-600"
                                    />
                                    <span>Also reset existing Parent Portal password (if parent account already exists)</span>
                                </label>
                                <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                                    <Button
                                        type="button"
                                        text="Cancel"
                                        className="btn-light px-5 text-xs"
                                        onClick={() => setCredTarget(null)}
                                        disabled={credSending}
                                    />
                                    <Button
                                        type="button"
                                        text={credSending ? "Sending..." : "Generate & Send Guide"}
                                        icon="ph:paper-plane-tilt-bold"
                                        className="btn-primary px-5 text-xs"
                                        disabled={credSending}
                                        onClick={async () => {
                                            try {
                                                setCredSending(true);
                                                const res = await post(`/users/students/${credTarget.ID}/portal-credentials`, {
                                                    resetStudentPassword: true,
                                                    resetParentPassword: credResetParent,
                                                });
                                                setCredResult(res.data || res);
                                                toast.success(res.data?.message || "Portal credentials ready");
                                            } catch (err) {
                                                toast.error(err?.response?.data || "Failed to generate credentials");
                                            } finally {
                                                setCredSending(false);
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                                    {credResult.message}
                                </div>
                                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                                    <div className="font-semibold text-primary-600 dark:text-primary-400">Student Login (/portal/login &rarr; Student)</div>
                                    <div>GR Number: <strong>{credResult.studentGR}</strong></div>
                                    <div>Password: <strong>{credResult.studentPassword || "Unchanged"}</strong></div>
                                    <hr className="border-slate-200 dark:border-slate-700 my-1.5" />
                                    <div className="font-semibold text-secondary-600 dark:text-secondary-400">Parent Login (/portal/login &rarr; Parent)</div>
                                    <div>Phone / Email: <strong>{credResult.parentLogin || "Not set"}</strong></div>
                                    <div>
                                        Password:{" "}
                                        <strong>
                                            {credResult.parentPassword
                                                ? credResult.parentPassword
                                                : credResult.parentExistingAccount
                                                    ? "Existing parent password kept"
                                                    : "No parent phone/email on file"}
                                        </strong>
                                    </div>
                                </div>
                                <div className="flex justify-end pt-1">
                                    <Button
                                        type="button"
                                        text="Done"
                                        className="btn-primary px-6 text-xs"
                                        onClick={() => setCredTarget(null)}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* Enrollment Receipt Viewer */}
            {receiptData && (
                <ReportViewer
                    title={`Enrollment Receipt - ${receiptData.student?.FirstName || ""} ${receiptData.student?.LastName || ""}`.trim()}
                    onClose={() => setReceiptData(null)}
                >
                    <EnrollmentReceipt
                        student={receiptData.student}
                        school={schoolInfo}
                        courses={receiptData.courses}
                    />
                </ReportViewer>
            )}
        </div >
    );
};

export default Students;
