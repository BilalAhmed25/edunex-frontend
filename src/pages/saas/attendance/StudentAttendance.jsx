import React, { useState, useEffect, useMemo } from "react";
import { get, post } from "@/lib/apiClient";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import SkeletonTable from "@/components/skeleton/Table";
import { formatDate } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import Checkbox from "@/components/ui/Checkbox";
import Tooltip from "@/components/ui/Tooltip";
import moment from "moment";

import { useSelector } from "react-redux";

const StudentAttendance = () => {
    const { user } = useSelector((state) => state.auth);
    const isAdmin = user?.RoleID <= 2;

    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [attendanceData, setAttendanceData] = useState([]);

    // History Modal
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [selectedStudentForHistory, setSelectedStudentForHistory] = useState(null);
    const [studentHistoryLog, setStudentHistoryLog] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    // Metadata & Permissions
    const [classes, setClasses] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [sections, setSections] = useState([]);
    const [courses, setCourses] = useState([]);
    const [batches, setBatches] = useState([]);
    const [myAssignments, setMyAssignments] = useState([]); // Array of {ClassID, SectionID}
    const [mode, setMode] = useState("class"); // "class" | "course"

    // Register Modal
    const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
    const [registerData, setRegisterData] = useState([]);
    const [loadingRegister, setLoadingRegister] = useState(false);
    const [registerRange, setRegisterRange] = useState({
        startDate: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split("T")[0],
        endDate: new Date().toISOString().split("T")[0]
    });

    const [selectedStudents, setSelectedStudents] = useState(new Set());
    const [dayHolidays, setDayHolidays] = useState([]);
    const [scheduleConfig, setScheduleConfig] = useState(null);

    // Filters
    const [filters, setFilters] = useState({
        yearID: "",
        classID: "",
        sectionID: "",
        courseID: "",
        batchID: "",
        date: new Date().toISOString().split("T")[0]
    });

    const fetchMetadata = async () => {
        try {
            setLoading(true);
            const [clsRes, sessRes, coursesRes, schRes] = await Promise.all([
                get("/academic/classes"),
                get("/academic/years"),
                get("/courses").catch(() => ({ data: [] })),
                get("/users/school/profile").catch(() => ({ data: null })),
            ]);

            if (schRes?.data?.ScheduleConfig) {
                let parsed = schRes.data.ScheduleConfig;
                if (typeof parsed === "string") {
                    try { parsed = JSON.parse(parsed); } catch { parsed = null; }
                }
                setScheduleConfig(parsed);
            }

            let fetchedClasses = clsRes?.data || [];
            let fetchedYears = sessRes?.data || [];
            const fetchedCourses = Array.isArray(coursesRes?.data) ? coursesRes.data : [];

            setSessions(fetchedYears.map(s => ({ value: s.ID, label: s.Name })));
            setCourses(fetchedCourses.map(c => ({
                value: c.ID,
                label: c.Title,
                batches: Array.isArray(c.Batches) ? c.Batches : (Array.isArray(c.batches) ? c.batches : [])
            })));

            // Role-based filtering
            if (!isAdmin) {
                // Fetch current user's profile to get StaffID
                const profileRes = await get("/users/profile");
                const staffID = profileRes?.StaffID;

                if (staffID) {
                    const assignRes = await get(`/academic/assignments?staffID=${staffID}`);
                    const assignments = assignRes?.data || [];
                    setMyAssignments(assignments);

                    const assignedClassIDs = new Set(assignments.map(a => a.ClassID));
                    fetchedClasses = fetchedClasses.filter(c => assignedClassIDs.has(c.ID));
                } else {
                    // No staff profile, no assignments
                    fetchedClasses = [];
                }
            }

            setClasses(fetchedClasses.map(c => ({ value: c.ID, label: c.Name, sections: c.sections })));

            // Default to Extra Course mode automatically if no regular classes exist
            if (fetchedClasses.length === 0 && fetchedCourses.length > 0) {
                setMode("course");
            }
        } catch (err) {
            toast.error("Failed to load metadata");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMetadata();
    }, []);

    useEffect(() => {
        if (!filters.date) {
            setDayHolidays([]);
            return;
        }
        get(`/activity/holidays?date=${filters.date}`)
            .then((res) => {
                const list = Array.isArray(res?.data) ? res.data : [];
                const relevant = list.filter((h) => {
                    if (h.TargetType === "all" || h.TargetType === "all_students") return true;
                    if (mode === "class" && h.TargetType === "class" && Number(h.ClassID) === Number(filters.classID)) return true;
                    if (mode === "course" && h.TargetType === "course" && Number(h.CourseID) === Number(filters.courseID)) return true;
                    if (mode === "course" && h.TargetType === "batch" && Number(h.BatchID) === Number(filters.batchID)) return true;
                    return false;
                });
                setDayHolidays(relevant);
            })
            .catch(() => setDayHolidays([]));
    }, [filters.date, filters.classID, filters.courseID, filters.batchID, mode]);

    const selectedWeekday = useMemo(
        () => (filters.date ? moment(filters.date, "YYYY-MM-DD").format("dddd") : ""),
        [filters.date]
    );

    const isOffDay = useMemo(() => {
        if (!selectedWeekday) return false;
        if (scheduleConfig?.days) {
            return scheduleConfig.days[selectedWeekday]?.status === "off";
        }
        return selectedWeekday === "Sunday";
    }, [scheduleConfig, selectedWeekday]);

    const isBlockedDate = isOffDay || dayHolidays.length > 0;

    const isBoardReady = mode === "course"
        ? Boolean(filters.courseID && filters.batchID)
        : Boolean(filters.yearID && filters.classID && filters.sectionID);

    const fetchStudentsAndAttendance = async () => {
        if (!isBoardReady) {
            setAttendanceData([]);
            return;
        }

        try {
            setLoading(true);
            const queryParams = mode === "course"
                ? new URLSearchParams({
                    courseID: filters.courseID,
                    batchID: filters.batchID
                })
                : new URLSearchParams({
                    yearID: filters.yearID,
                    classID: filters.classID,
                    sectionID: filters.sectionID
                });

            // Get students and current attendance
            const [studentsRes, attendRes] = await Promise.all([
                get(`/users/students?${queryParams.toString()}`),
                get(`/activity/attendance?date=${filters.date}`)
            ]);

            const students = studentsRes?.data || [];
            const attendanceMap = {};

            // Handle both array and object response styles
            const attendData = attendRes?.data || attendRes || [];
            if (Array.isArray(attendData)) {
                attendData.forEach(a => {
                    attendanceMap[a.StudentID] = a;
                });
            }

            // Initialize local attendance data
            const initialData = students.map(s => {
                const sID = s.StudentID || s.ID;
                const existing = attendanceMap[sID];
                let displayRoll = s.RollNumber;
                if (mode === "course" && s.CourseBatchPairs) {
                    const pairs = String(s.CourseBatchPairs).split(",");
                    const match = pairs.find((p) => {
                        const [cId, bId] = p.split(":");
                        return Number(cId) === Number(filters.courseID) && Number(bId) === Number(filters.batchID);
                    });
                    if (match) {
                        const [, , cRoll] = match.split(":");
                        if (cRoll) displayRoll = cRoll;
                    }
                }
                return {
                    studentID: sID,
                    firstName: s.FirstName,
                    lastName: s.LastName,
                    fatherName: s.FatherName || "",
                    admissionNumber: s.AdmissionNumber || sID,
                    rollNumber: displayRoll,
                    photo: s.Photo,
                    status: existing ? existing.Status : "Present",
                    remarks: existing ? (existing.Remarks || "") : "",
                    isLocked: Boolean(existing?.IsLocked) || String(existing?.Source || "").toLowerCase() === "mobile_qr",
                    source: existing?.Source || "web",
                    markedAt: existing?.MarkedAt || null,
                };
            });

            setAttendanceData(initialData);
        } catch (err) {
            toast.error("Failed to load student attendance board");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStudentsAndAttendance();
    }, [filters, mode]);

    const fetchStudentHistory = async (student) => {
        try {
            setLoadingHistory(true);
            setSelectedStudentForHistory(student);
            setIsHistoryModalOpen(true);
            const res = await get(`/activity/attendance?studentID=${student.studentID}`);
            setStudentHistoryLog(res?.data || res || []);
        } catch (err) {
            toast.error("Failed to load attendance history");
        } finally {
            setLoadingHistory(false);
        }
    };

    const handleStatusChange = (studentID, status) => {
        setAttendanceData(prev => prev.map(a => (a.studentID === studentID && !a.isLocked) ? { ...a, status } : a));
    };

    const handleMarkAll = (status) => {
        setAttendanceData(prev => prev.map(a => (a.isLocked ? a : { ...a, status })));
    };

    const markAttendance = async () => {
        try {
            const editableRows = attendanceData.filter(a => !a.isLocked);
            if (editableRows.length === 0) {
                toast.info("All attendance records for this date are locked by Mobile QR and cannot be modified.");
                return;
            }
            setSubmitting(true);
            const payload = {
                date: filters.date,
                classID: mode === "class" ? filters.classID : null,
                courseID: mode === "course" ? filters.courseID : null,
                batchID: mode === "course" ? filters.batchID : null,
                attendanceData: editableRows.map(a => ({
                    studentID: a.studentID,
                    status: a.status,
                    remarks: a.remarks
                }))
            };
            await post("/activity/mark-attendance", payload);
            toast.success("Attendance synchronized successfully");
            fetchStudentsAndAttendance();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to save attendance");
        } finally {
            setSubmitting(false);
        }
    };

    const statusOptions = [
        {
            value: "Present",
            label: "Present",
            icon: "ph:check-circle-fill",
            activeClass: "bg-emerald-500 text-white border-emerald-500",
            idleClass: "text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300",
        },
        {
            value: "Absent",
            label: "Absent",
            icon: "ph:x-circle-fill",
            activeClass: "bg-rose-500 text-white border-rose-500",
            idleClass: "text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300",
        },
        {
            value: "Late",
            label: "Late",
            icon: "ph:clock-fill",
            activeClass: "bg-amber-500 text-white border-amber-500",
            idleClass: "text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-300",
        },
        {
            value: "Leave",
            label: "Leave",
            icon: "ph:calendar-minus-fill",
            activeClass: "bg-sky-500 text-white border-sky-500",
            idleClass: "text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-300 hover:bg-sky-50 dark:hover:bg-sky-500/10 hover:text-sky-700 dark:hover:text-sky-300",
        },
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:clipboard-text-bold"
                title="Student Attendance"
                description="Monitor daily presence, mark status for entire classes, and review historical attendance trends."
            />

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                {/* Filtration Controls */}
                <div className="lg:col-span-1 min-w-0 max-w-full space-y-4 lg:sticky lg:top-20 lg:self-start">
                    <Card
                        title="Attendance Settings"
                        className="border-t-4 border-primary-500 shadow-sm rounded-xl"
                        bodyClass="px-4 py-3.5"
                    >
                        <div className="space-y-3">
                            <div className="inline-flex w-full rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-900 p-0.5">
                                {[
                                    { id: "class", label: "Regular Class" },
                                    { id: "course", label: "Extra Course" },
                                ].map((opt) => (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => {
                                            setMode(opt.id);
                                            setAttendanceData([]);
                                            setRegisterData([]);
                                        }}
                                        className={`flex-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                            mode === opt.id
                                                ? "bg-primary-500 text-white"
                                                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>

                            {mode === "class" ? (
                                <>
                                    <Select
                                        label="Session"
                                        options={sessions}
                                        value={sessions.find(s => s.value === filters.yearID) || null}
                                        onChange={(s) => setFilters(p => ({ ...p, yearID: s?.value || "" }))}
                                        placeholder="Select session..."
                                        icon="ph:calendar-bold"
                                    />
                                    <Select
                                        label="Class"
                                        options={classes}
                                        value={classes.find(c => c.value === filters.classID) || null}
                                        onChange={(s) => {
                                            setFilters(p => ({ ...p, classID: s?.value || "", sectionID: "" }));
                                            const cls = classes.find(c => c.value === s?.value);
                                            let classSections = cls?.sections ? (typeof cls.sections === 'string' ? JSON.parse(cls.sections) : cls.sections) : [];

                                            if (!isAdmin) {
                                                // Get sections specifically assigned for this ClassID
                                                const assignedSectionsForThisClass = myAssignments
                                                    .filter(a => a.ClassID === s?.value)
                                                    .map(a => a.SectionID);

                                                // If any assignment for this class has SectionID null, allow all sections. 
                                                // Otherwise, filter to only assigned section IDs.
                                                const hasAllSectionAccess = assignedSectionsForThisClass.includes(null);
                                                if (!hasAllSectionAccess) {
                                                    const assignedSet = new Set(assignedSectionsForThisClass);
                                                    classSections = classSections.filter(sec => assignedSet.has(sec.ID));
                                                }
                                            }

                                            setSections(classSections.map(sec => ({ value: sec.ID, label: sec.Name })));
                                        }}
                                        placeholder="Select class..."
                                        icon="ph:chalkboard-bold"
                                    />
                                    <Select
                                        label="Section"
                                        options={sections}
                                        value={sections.find(s => s.value === filters.sectionID) || null}
                                        onChange={(s) => setFilters(p => ({ ...p, sectionID: s?.value || "" }))}
                                        placeholder="Select section..."
                                        icon="ph:layout-bold"
                                    />
                                </>
                            ) : (
                                <>
                                    <Select
                                        label="Course"
                                        options={courses}
                                        value={courses.find(c => Number(c.value) === Number(filters.courseID)) || null}
                                        onChange={(opt) => {
                                            setFilters(p => ({ ...p, courseID: opt?.value || "", batchID: "" }));
                                            const courseObj = courses.find(c => Number(c.value) === Number(opt?.value));
                                            setBatches((courseObj?.batches || []).map(b => ({ value: b.ID, label: b.BatchName })));
                                        }}
                                        placeholder="Select course..."
                                        icon="ph:certificate-bold"
                                        isSearchable
                                    />
                                    <Select
                                        label="Batch"
                                        options={batches}
                                        value={batches.find(b => Number(b.value) === Number(filters.batchID)) || null}
                                        onChange={(opt) => setFilters(p => ({ ...p, batchID: opt?.value || "" }))}
                                        placeholder={filters.courseID ? "Select batch..." : "Select course first"}
                                        isDisabled={!filters.courseID}
                                        icon="ph:clock-bold"
                                        isSearchable
                                    />
                                </>
                            )}
                            <Textinput
                                type="date"
                                label="Attendance Date"
                                value={filters.date}
                                onChange={(e) => setFilters(p => ({ ...p, date: e.target.value }))}
                                icon="ph:calendar-plus-bold"
                            />

                            <Button
                                text="Mark All Present"
                                icon="ph:checks-bold"
                                className="btn-primary btn-sm w-full"
                                onClick={() => handleMarkAll("Present")}
                                disabled={loading || isBlockedDate || attendanceData.length === 0}
                            />
                        </div>
                    </Card>
                </div>

                {/* Main Content Board */}
                <div className="lg:col-span-3 min-w-0 space-y-6">
                    {isBlockedDate ? (
                        <div className="flex flex-col items-center justify-center p-16 text-center space-y-3 bg-amber-50/70 dark:bg-amber-500/10 rounded-2xl border border-amber-300/80 dark:border-amber-500/35">
                            <div className="h-14 w-14 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                                <Icon icon={isOffDay ? "ph:calendar-x-duotone" : "ph:calendar-star-duotone"} className="w-8 h-8" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-amber-900 dark:text-amber-200 mb-1">
                                    {isOffDay
                                        ? `Institute Off Day (${selectedWeekday})`
                                        : `Declared Holiday: ${dayHolidays.map((h) => h.Title).join(" • ")}`}
                                </h3>
                                <p className="text-xs text-amber-800/80 dark:text-amber-300/80 max-w-md mx-auto mb-0">
                                    {isOffDay
                                        ? `Attendance cannot be marked on ${selectedWeekday} because it is an institute off day. Please select a working date.`
                                        : "Attendance cannot be marked on a declared holiday. Please select a working date."}
                                </p>
                            </div>
                        </div>
                    ) : !isBoardReady ? (
                        <div className="flex flex-col items-center justify-center p-20 text-center space-y-4 bg-white dark:bg-[#111111] rounded-xl border dark:border-[#2f3336]">
                            <Icon icon="ph:users-three-duotone" className="text-6xl text-primary-500/30" />
                            <div>
                                <h3 className="text-xl font-semibold text-slate-800 dark:text-white">Board Initialization</h3>
                                <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
                                    {mode === "course"
                                        ? "Please select a Course and Batch from the panel to mark attendance for enrolled students."
                                        : "Please select Session, Class, and Section from the panel to initialize the student attendance ledger."}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* Live Statistics at the top */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 animate-fade-in">
                                <div className="rounded-2xl border border-sky-300/70 dark:border-secondary-500/35 bg-gradient-to-br from-sky-200/80 via-sky-100/55 to-sky-50/40 dark:from-secondary-500/30 dark:via-secondary-500/15 dark:to-[#14161F] p-3.5 sm:p-4 flex items-start justify-between gap-2 sm:gap-3">
                                    <div className="min-w-0">
                                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                            Total
                                        </p>
                                        <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                            {attendanceData.length}
                                        </h3>
                                    </div>
                                    <Icon icon="ph:users-duotone" className="w-10 h-10 sm:w-14 sm:h-14 text-secondary-600/80 dark:text-secondary-400 shrink-0" />
                                </div>
                                <div className="rounded-2xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-3.5 sm:p-4 flex items-start justify-between gap-2 sm:gap-3">
                                    <div className="min-w-0">
                                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                            Present
                                        </p>
                                        <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                            {attendanceData.filter(a => a.status === 'Present').length}
                                        </h3>
                                    </div>
                                    <Icon icon="ph:user-circle-check-duotone" className="w-10 h-10 sm:w-14 sm:h-14 text-emerald-600/80 dark:text-emerald-400 shrink-0" />
                                </div>
                                <div className="rounded-2xl border border-rose-300/70 dark:border-rose-500/35 bg-gradient-to-br from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F] p-3.5 sm:p-4 flex items-start justify-between gap-2 sm:gap-3">
                                    <div className="min-w-0">
                                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                            Absent
                                        </p>
                                        <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                            {attendanceData.filter(a => a.status === 'Absent').length}
                                        </h3>
                                    </div>
                                    <Icon icon="ph:user-circle-minus-duotone" className="w-10 h-10 sm:w-14 sm:h-14 text-rose-600/80 dark:text-rose-400 shrink-0" />
                                </div>
                                <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-3.5 sm:p-4 flex items-start justify-between gap-2 sm:gap-3">
                                    <div className="min-w-0">
                                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                            Late / Leave
                                        </p>
                                        <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                            {attendanceData.filter(a => a.status === 'Late' || a.status === 'Leave').length}
                                        </h3>
                                    </div>
                                    <Icon icon="ph:clock-countdown-duotone" className="w-10 h-10 sm:w-14 sm:h-14 text-amber-600/80 dark:text-amber-400 shrink-0" />
                                </div>
                            </div>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1 sm:px-2">
                                <div className="min-w-0">
                                    <h2 className="text-base sm:text-lg font-semibold text-slate-800 dark:text-white mb-0.5">Student Attendance Ledger</h2>
                                    <p className="text-xs text-slate-400 font-semibold flex items-center gap-1.5 mb-0">
                                        <Icon icon="ph:calendar-bold" className="text-base shrink-0" />
                                        {formatDate(filters.date)}
                                    </p>
                                </div>
                                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
                                    <Button
                                        text="Attendance Register"
                                        icon="ph:book-open-bold"
                                        className="bg-slate-800 hover:bg-slate-900 text-white rounded transition-all flex-1 sm:flex-none justify-center px-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap"
                                        onClick={() => setIsRegisterModalOpen(true)}
                                    />
                                    <Button
                                        text={submitting ? "Synchronizing..." : "Submit Attendance"}
                                        isLoading={submitting}
                                        icon="ph:cloud-arrow-up-fill"
                                        className="btn-primary flex-1 sm:flex-none justify-center px-3.5 sm:px-6 rounded transition-all active:scale-95 text-xs sm:text-sm whitespace-nowrap"
                                        disabled={loading || submitting || isBlockedDate || attendanceData.length === 0}
                                        onClick={markAttendance}
                                    />
                                </div>
                            </div>

                            {loading ? (
                                <SkeletonTable count={8} />
                            ) : attendanceData.length === 0 ? (
                                <div className="py-24 text-center bg-white dark:bg-[#111111] rounded-2xl border dark:border-slate-800 shadow-sm animate-fade-in">
                                    <Icon icon="ph:users-three-bold" className="w-20 h-20 text-slate-300 dark:text-slate-700 mx-auto mb-4" />
                                    <h3 className="text-slate-600 dark:text-slate-300 font-bold text-base mb-1">No student data found</h3>
                                    <p className="text-slate-400 dark:text-slate-500 text-xs max-w-[480px] mx-auto leading-relaxed">
                                        We couldn't find any students for the selected class and section. Please verify your filters or contact the administrator.
                                    </p>
                                </div>
                            ) : (
                                <>
                                    {/* Mobile Card View (< md) */}
                                    <div className="md:hidden bg-white dark:bg-[#111111] border dark:border-[#2f3336] rounded-2xl overflow-hidden shadow-sm divide-y divide-slate-100 dark:divide-slate-800">
                                        <div className="px-3.5 py-3 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between">
                                            <div className="flex items-center gap-2.5">
                                                <Checkbox
                                                    id="select-all-mobile"
                                                    value={selectedStudents.size === attendanceData.length && attendanceData.length > 0}
                                                    onChange={() => {
                                                        if (selectedStudents.size === attendanceData.length) {
                                                            setSelectedStudents(new Set());
                                                        } else {
                                                            setSelectedStudents(new Set(attendanceData.map(a => a.studentID)));
                                                        }
                                                    }}
                                                />
                                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                                    Select All ({attendanceData.length})
                                                </span>
                                            </div>
                                            <span className="text-[11px] font-medium text-slate-400">
                                                Tap status to mark
                                            </span>
                                        </div>

                                        {attendanceData.map((a) => (
                                            <div key={a.studentID} className="p-3.5 space-y-3">
                                                <div className="flex items-start justify-between gap-2.5">
                                                    <div className="flex items-start gap-2.5 min-w-0">
                                                        <div className="pt-1 shrink-0">
                                                            <Checkbox
                                                                id={`student-mobile-${a.studentID}`}
                                                                value={selectedStudents.has(a.studentID)}
                                                                onChange={() => {
                                                                    const next = new Set(selectedStudents);
                                                                    if (next.has(a.studentID)) next.delete(a.studentID);
                                                                    else next.add(a.studentID);
                                                                    setSelectedStudents(next);
                                                                }}
                                                            />
                                                        </div>
                                                        <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                                                            {a.photo ? <img src={a.photo} alt="" className="h-full w-full object-cover" /> : <Icon icon="ph:user-bold" className="w-4 h-4" />}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="font-semibold text-slate-800 dark:text-slate-100 text-sm leading-tight truncate">
                                                                {a.firstName} {a.lastName}
                                                            </div>
                                                            {a.fatherName && (
                                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                                                    {a.fatherName}
                                                                </div>
                                                            )}
                                                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                                GR #: <span className="font-semibold text-slate-700 dark:text-slate-200">{a.admissionNumber || a.studentID}</span>
                                                                <span className="mx-1.5 text-slate-300 dark:text-slate-600">&bull;</span>
                                                                Roll #: <span className="font-semibold text-slate-700 dark:text-slate-200">{a.rollNumber || "—"}</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() => fetchStudentHistory(a)}
                                                        title="View Attendance History"
                                                        className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-xl bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500 hover:text-white transition-all"
                                                    >
                                                        <Icon icon="ph:clock-counter-clockwise-fill" className="w-5 h-5" />
                                                    </button>
                                                </div>

                                                <div className="grid grid-cols-2 gap-1.5">
                                                    {statusOptions.map((opt) => {
                                                        const isActive = a.status === opt.value;
                                                        return (
                                                            <button
                                                                key={opt.value}
                                                                type="button"
                                                                disabled={a.isLocked}
                                                                title={a.isLocked ? "Marked via Mobile App QR — Locked" : `Mark ${opt.label}`}
                                                                onClick={() => handleStatusChange(a.studentID, opt.value)}
                                                                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-all ${
                                                                    isActive ? opt.activeClass : `bg-white dark:bg-[#16181c] ${opt.idleClass}`
                                                                } ${a.isLocked ? "opacity-75 cursor-not-allowed" : ""}`}
                                                            >
                                                                <Icon icon={opt.icon} className="w-4 h-4 shrink-0" />
                                                                <span>{opt.label}</span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                {a.isLocked && (
                                                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 text-[10.5px] font-semibold">
                                                        <Icon icon="ph:lock-key-fill" className="w-3 h-3" />
                                                        <span>
                                                            Mobile QR • Locked
                                                            {a.markedAt ? ` (${moment(a.markedAt).format("hh:mm A")})` : ""}
                                                        </span>
                                                    </div>
                                                )}

                                                <input
                                                    type="text"
                                                    disabled={a.isLocked}
                                                    placeholder={a.isLocked ? "Locked (Mobile QR)" : "Add remarks..."}
                                                    className={`w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary-500 placeholder:text-slate-400 ${a.isLocked ? "opacity-60 cursor-not-allowed" : ""}`}
                                                    value={a.remarks}
                                                    onChange={(e) => !a.isLocked && setAttendanceData(prev => prev.map(item => item.studentID === a.studentID ? { ...item, remarks: e.target.value } : item))}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    {/* Desktop Table View (md+) */}
                                    <div className="hidden md:block bg-white dark:bg-[#111111] border dark:border-[#2f3336] rounded-2xl overflow-hidden shadow-sm overflow-x-auto">
                                        <table className="w-full text-left border-collapse min-w-[800px]">
                                        <thead className="bg-slate-50 dark:bg-slate-900/50">
                                            <tr>
                                                <th className="p-4 w-12 border-b dark:border-slate-800">
                                                    <Checkbox
                                                        id="select-all"
                                                        value={selectedStudents.size === attendanceData.length && attendanceData.length > 0}
                                                        onChange={() => {
                                                            if (selectedStudents.size === attendanceData.length) {
                                                                setSelectedStudents(new Set());
                                                            } else {
                                                                setSelectedStudents(new Set(attendanceData.map(a => a.studentID)));
                                                            }
                                                        }}
                                                    />
                                                </th>
                                                <th className="p-4 text-xs font-semibold text-slate-400 border-b dark:border-slate-800">Student</th>
                                                <th className="p-4 text-xs font-semibold text-slate-400 border-b dark:border-slate-800 text-center">Status</th>
                                                <th className="p-4 text-xs font-semibold text-slate-400 border-b dark:border-slate-800">Remarks</th>
                                                <th className="p-4 text-xs font-semibold text-slate-400 border-b dark:border-slate-800 text-center">History</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {attendanceData.map((a) => (
                                                <tr key={a.studentID} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors group">
                                                    <td className="p-4 border-b dark:border-slate-800">
                                                        <Checkbox
                                                            id={`student-${a.studentID}`}
                                                            value={selectedStudents.has(a.studentID)}
                                                            onChange={() => {
                                                                const next = new Set(selectedStudents);
                                                                if (next.has(a.studentID)) next.delete(a.studentID);
                                                                else next.add(a.studentID);
                                                                setSelectedStudents(next);
                                                            }}
                                                        />
                                                    </td>
                                                    <td className="p-4 border-b dark:border-slate-800">
                                                        <div className="flex items-center space-x-3">
                                                            <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                                                                {a.photo ? <img src={a.photo} alt="" className="h-full w-full object-cover" /> : <Icon icon="ph:user-bold" className="w-4 h-4" />}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="font-semibold text-slate-800 dark:text-slate-100 text-sm leading-tight">
                                                                    {a.firstName} {a.lastName}
                                                                </div>
                                                                {a.fatherName && (
                                                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                                        {a.fatherName}
                                                                    </div>
                                                                )}
                                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                                                                    GR #: <span className="font-semibold text-slate-700 dark:text-slate-200">{a.admissionNumber || a.studentID}</span>
                                                                    <span className="mx-1.5 text-slate-300 dark:text-slate-600">&bull;</span>
                                                                    Roll #: <span className="font-semibold text-slate-700 dark:text-slate-200">{a.rollNumber || "—"}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="p-4 border-b dark:border-slate-800">
                                                        <div className="flex flex-col items-center gap-1.5">
                                                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                                                {statusOptions.map((opt) => {
                                                                    const isActive = a.status === opt.value;
                                                                    return (
                                                                        <button
                                                                            key={opt.value}
                                                                            type="button"
                                                                            disabled={a.isLocked}
                                                                            title={a.isLocked ? "Marked via Mobile App QR — Locked" : `Mark ${opt.label}`}
                                                                            onClick={() => handleStatusChange(a.studentID, opt.value)}
                                                                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all whitespace-nowrap ${
                                                                                isActive ? opt.activeClass : `bg-white dark:bg-[#16181c] ${opt.idleClass}`
                                                                            } ${a.isLocked ? "opacity-75 cursor-not-allowed" : ""}`}
                                                                        >
                                                                            <Icon icon={opt.icon} className="w-3.5 h-3.5 shrink-0" />
                                                                            <span>{opt.label}</span>
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                            {a.isLocked && (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 text-[10.5px] font-semibold">
                                                                    <Icon icon="ph:lock-key-fill" className="w-3 h-3" />
                                                                    Mobile QR • Locked
                                                                    {a.markedAt ? ` (${moment(a.markedAt).format("hh:mm A")})` : ""}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="p-4 border-b dark:border-slate-800">
                                                        <input
                                                            type="text"
                                                            disabled={a.isLocked}
                                                            placeholder={a.isLocked ? "Locked (Mobile QR)" : "Add remarks..."}
                                                            className={`w-full bg-transparent border-none text-xs text-slate-500 focus:outline-none focus:ring-0 placeholder:text-slate-400 placeholder ${a.isLocked ? "opacity-60 cursor-not-allowed" : ""}`}
                                                            value={a.remarks}
                                                            onChange={(e) => !a.isLocked && setAttendanceData(prev => prev.map(item => item.studentID === a.studentID ? { ...item, remarks: e.target.value } : item))}
                                                        />
                                                    </td>
                                                    <td className="p-4 border-b dark:border-slate-800 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => fetchStudentHistory(a)}
                                                            title="View Attendance History"
                                                            className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500 hover:text-white transition-all"
                                                        >
                                                            <Icon icon="ph:clock-counter-clockwise-fill" className="w-5 h-5" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Attendance History Modal */}
            <Modal
                title={selectedStudentForHistory ? `Attendance History: ${selectedStudentForHistory.firstName} ${selectedStudentForHistory.lastName}` : "History"}
                activeModal={isHistoryModalOpen}
                onClose={() => setIsHistoryModalOpen(false)}
                className="max-w-2xl"
            >
                <div className="space-y-6 py-2">
                    {loadingHistory ? (
                        <div className="py-10 text-center text-slate-400 font-bold animate-pulse">Retrieving Logs...</div>
                    ) : studentHistoryLog.length === 0 ? (
                        <div className="text-center py-10 opacity-40">
                            <Icon icon="ph:calendar-x" className="text-5xl mx-auto mb-2" />
                            <p className="text-xs">No attendance records found for this student.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3">
                            {studentHistoryLog.map((log, i) => (
                                <div key={i} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/40 rounded-xl border dark:border-slate-800">
                                    <div className="flex items-center gap-4">
                                        <div className={`h-10 w-10 flex items-center justify-center font-semibold text-xs ${log.Status === 'Present' ? 'bg-success-500/10 text-success-500 border border-success-500/20' :
                                            log.Status === 'Absent' ? 'bg-danger-500/10 text-danger-500 border border-danger-500/20' :
                                                log.Status === 'Late' ? 'bg-warning-500/10 text-warning-500 border border-warning-500/20' :
                                                    'bg-info-500/10 text-info-500 border border-info-500/20'
                                            }`}>
                                            {log.Status === 'Present' ? 'P' : log.Status === 'Absent' ? 'A' : log.Status === 'Late' ? 'L' : 'LV'}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{formatDate(log.Date)}</span>
                                                {(log.IsLocked || String(log.Source || "").toLowerCase() === "mobile_qr") && (
                                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 text-[10px] font-semibold">
                                                        <Icon icon="ph:lock-key-fill" className="w-2.5 h-2.5" />
                                                        Mobile QR
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-xs text-slate-400 font-bold">{log.Remarks || "No Remarks"}</div>
                                        </div>
                                    </div>
                                    <Badge
                                        label={log.Status}
                                        className={log.Status === 'Present' ? "badge-soft-success" : log.Status === 'Absent' ? "badge-soft-danger" : "badge-soft-warning"}
                                    />
                                </div>
                            )).reverse()}
                        </div>
                    )}
                </div>
            </Modal>

            {/* Attendance Register Modal */}
            <Modal
                title="Class Attendance Register"
                activeModal={isRegisterModalOpen}
                onClose={() => setIsRegisterModalOpen(false)}
                className="max-w-6xl"
            >
                <div className="space-y-6 py-2">
                    <div className="flex flex-wrap items-end gap-4 p-4 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border dark:border-slate-800">
                        <div className="flex-1 min-w-[150px]">
                            <Textinput
                                label="From"
                                type="date"
                                value={registerRange.startDate}
                                onChange={(e) => setRegisterRange(r => ({ ...r, startDate: e.target.value }))}
                            />
                        </div>
                        <div className="flex-1 min-w-[150px]">
                            <Textinput
                                label="To"
                                type="date"
                                value={registerRange.endDate}
                                onChange={(e) => setRegisterRange(r => ({ ...r, endDate: e.target.value }))}
                            />
                        </div>
                        <Button
                            text="Load Register"
                            isLoading={loadingRegister}
                            icon="ph:database-bold"
                            className="btn-primary transition-all rounded h-10 mb-1"
                            onClick={async () => {
                                try {
                                    setLoadingRegister(true);
                                    const params = mode === "course"
                                        ? new URLSearchParams({
                                            batchID: filters.batchID,
                                            startDate: registerRange.startDate,
                                            endDate: registerRange.endDate
                                        })
                                        : new URLSearchParams({
                                            classID: filters.classID,
                                            sectionID: filters.sectionID,
                                            startDate: registerRange.startDate,
                                            endDate: registerRange.endDate
                                        });
                                    const res = await get(`/activity/attendance-register?${params.toString()}`);
                                    setRegisterData(res?.data || res || []);
                                } catch (err) {
                                    toast.error("Failed to fetch register data");
                                } finally {
                                    setLoadingRegister(false);
                                }
                            }}
                            disabled={loadingRegister || !isBoardReady}
                        />
                    </div>

                    {loadingRegister ? (
                        <div className="py-20 text-center">
                            <Icon icon="ph:spinner-gap-bold" className="text-4xl text-primary-500 animate-spin mx-auto mb-4" />
                            <p className="text-slate-400 font-bold text-xs">Processing Register Data...</p>
                        </div>
                    ) : registerData.length === 0 ? (
                        <div className="py-20 text-center opacity-40">
                            <Icon icon="ph:files-bold" className="text-6xl mx-auto mb-4" />
                            <p className="font-bold text-sm">No records found for selected period.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto border dark:border-slate-800 rounded-2xl">
                            <table className="w-full text-left border-collapse min-w-max text-xs">
                                <thead className="bg-slate-100 dark:bg-slate-900 text-xs font-semibold text-slate-500">
                                    <tr>
                                        <th className="p-4 border-b dark:border-slate-800 sticky left-0 bg-slate-100 dark:bg-slate-900 z-10 w-48 font-semibold">Student</th>
                                        {[...new Set(registerData.map(d => d.Date.split("T")[0]))].sort().map(d => (
                                            <th key={d} className="p-3 border-b border-l dark:border-slate-800 text-center min-w-[50px] font-semibold">{d.split("-")[2]}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {Object.values(registerData.reduce((acc, curr) => {
                                        const sID = curr.StudentID;
                                        if (!acc[sID]) acc[sID] = { name: `${curr.FirstName} ${curr.LastName}`, roll: curr.RollNumber, attendance: {} };
                                        acc[sID].attendance[curr.Date.split("T")[0]] = curr.Status;
                                        return acc;
                                    }, {})).map((student, idx) => (
                                        <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                            <td className="p-4 border-b dark:border-slate-800 sticky left-0 bg-white dark:bg-[#111111] z-10 border-r dark:border-r-slate-800 shadow-[2px_0_5px_rgba(0,0,0,0.05)]">
                                                <div className="font-bold text-slate-700 dark:text-slate-200">{student.name}</div>
                                                <div className="text-xs text-slate-400 font-bold">Roll: {student.roll}</div>
                                            </td>
                                            {[...new Set(registerData.map(d => d.Date.split("T")[0]))].sort().map(d => {
                                                const status = student.attendance[d];
                                                return (
                                                    <td key={d} className="p-3 border-b border-l dark:border-slate-800 text-center">
                                                        {status === 'Present' ? <span className="text-success-500 font-semibold">P</span> :
                                                            status === 'Absent' ? <span className="text-danger-500 font-semibold">A</span> :
                                                                status === 'Late' ? <span className="text-warning-500 font-semibold">L</span> :
                                                                    status === 'Leave' ? <span className="text-info-500 font-semibold">LV</span> :
                                                                        <span className="text-slate-200 dark:text-slate-800">-</span>
                                                        }
                                                    </td>
                                                )
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </Modal>
        </div>
    );
};

export default StudentAttendance;
