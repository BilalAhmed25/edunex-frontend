import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import Icon from "@/components/ui/Icon";
import Badge from "@/components/ui/Badge";
import AutoNotificationsModal from "@/components/notifications/AutoNotificationsModal";
import { get, post, del } from "@/lib/apiClient";
import moment from "moment";

const TARGET_OPTIONS = [
    { value: "all", label: "All (Students & Teachers)" },
    { value: "all_students", label: "All Students" },
    { value: "teachers", label: "Teachers / Staff" },
    { value: "class", label: "Specific Class" },
    { value: "course", label: "Specific Course" },
    { value: "batch", label: "Specific Batch of Course" },
];

const Announcements = () => {
    const [classes, setClasses] = useState([]);
    const [courses, setCourses] = useState([]);
    const [batches, setBatches] = useState([]);
    const [loadingMeta, setLoadingMeta] = useState(true);

    const [targetType, setTargetType] = useState("all");
    const [classID, setClassID] = useState("");
    const [courseID, setCourseID] = useState("");
    const [batchID, setBatchID] = useState("");
    const [sendEmailChannel, setSendEmailChannel] = useState(true);
    const [sendSmsChannel, setSendSmsChannel] = useState(true);
    const [isHoliday, setIsHoliday] = useState(false);
    const [holidayStartDate, setHolidayStartDate] = useState(moment().format("YYYY-MM-DD"));
    const [holidayEndDate, setHolidayEndDate] = useState(moment().format("YYYY-MM-DD"));
    const [holidays, setHolidays] = useState([]);
    const [loadingHolidays, setLoadingHolidays] = useState(false);
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [lastResult, setLastResult] = useState(null);
    const [autoModalOpen, setAutoModalOpen] = useState(false);

    const loadHolidays = async () => {
        try {
            setLoadingHolidays(true);
            const res = await get("/activity/holidays");
            setHolidays(Array.isArray(res?.data) ? res.data : []);
        } catch {
            setHolidays([]);
        } finally {
            setLoadingHolidays(false);
        }
    };

    useEffect(() => {
        const loadMeta = async () => {
            try {
                setLoadingMeta(true);
                const [clsRes, courseRes, batchRes] = await Promise.all([
                    get("/academic/classes").catch(() => ({ data: [] })),
                    get("/courses").catch(() => ({ data: [] })),
                    get("/courses/batches/all").catch(() => ({ data: [] })),
                ]);
                setClasses(
                    (Array.isArray(clsRes?.data) ? clsRes.data : []).map((c) => ({
                        value: c.ID,
                        label: c.Name,
                    }))
                );
                setCourses(
                    (Array.isArray(courseRes?.data) ? courseRes.data : []).map((c) => ({
                        value: c.ID,
                        label: c.Title,
                    }))
                );
                setBatches(
                    (Array.isArray(batchRes?.data) ? batchRes.data : []).map((b) => ({
                        value: b.ID,
                        courseID: b.CourseID,
                        label: `${b.BatchName}${b.CourseTitle ? ` — ${b.CourseTitle}` : ""}`,
                    }))
                );
            } finally {
                setLoadingMeta(false);
            }
        };
        loadMeta();
        loadHolidays();
    }, []);

    const filteredBatches = useMemo(() => {
        if (!courseID) return [];
        return batches.filter((b) => Number(b.courseID) === Number(courseID));
    }, [batches, courseID]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const channels = [];
        if (sendEmailChannel) channels.push("email");
        if (sendSmsChannel) channels.push("sms");

        if (!isHoliday && channels.length === 0) {
            return toast.warning("Please select at least one channel (Email or SMS)");
        }
        if ((sendEmailChannel || isHoliday) && !subject.trim()) {
            return toast.warning(isHoliday ? "Holiday title / subject is required" : "Subject is required when sending via Email");
        }
        if (!isHoliday && !message.trim()) {
            return toast.warning("Announcement message is required");
        }
        if (isHoliday && !holidayStartDate) {
            return toast.warning("Please select holiday start date");
        }
        if (isHoliday && holidayEndDate && holidayEndDate < holidayStartDate) {
            return toast.warning("Holiday end date must be on or after start date");
        }
        if (targetType === "class" && !classID) {
            return toast.warning("Please select a class");
        }
        if (targetType === "course" && !courseID) {
            return toast.warning("Please select a course");
        }
        if (targetType === "batch" && (!courseID || !batchID)) {
            return toast.warning("Please select a course and a batch");
        }

        try {
            setSubmitting(true);
            setLastResult(null);
            const res = await post("/activity/announcements", {
                targetType,
                classID: targetType === "class" ? classID : undefined,
                courseID: targetType === "course" || targetType === "batch" ? courseID : undefined,
                batchID: targetType === "batch" ? batchID : undefined,
                channels,
                subject: subject.trim(),
                message: message.trim() || (isHoliday ? `Holiday Notice: ${subject.trim()} (${moment(holidayStartDate).format("DD MMM YYYY")}${holidayEndDate && holidayEndDate !== holidayStartDate ? ` to ${moment(holidayEndDate).format("DD MMM YYYY")}` : ""}).` : ""),
                isHoliday,
                holidayStartDate: isHoliday ? holidayStartDate : undefined,
                holidayEndDate: isHoliday ? (holidayEndDate || holidayStartDate) : undefined,
            });
            const data = res?.data || {};
            setLastResult({
                emailCount: data.emailCount || 0,
                smsCount: data.smsCount || 0,
                holidaySaved: Boolean(isHoliday),
            });
            toast.success(data.message || "Announcement sent successfully");
            setSubject("");
            setMessage("");
            if (isHoliday) {
                setIsHoliday(false);
                loadHolidays();
            }
        } catch (err) {
            toast.error(err?.response?.data || "Failed to send announcement");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteHoliday = async (h) => {
        if (!window.confirm(`Remove holiday "${h.Title}" from calendar?`)) return;
        try {
            await del(`/activity/holidays/${h.ID}`);
            toast.success("Holiday removed");
            loadHolidays();
        } catch {
            toast.error("Failed to remove holiday");
        }
    };

    return (
        <div className="space-y-4 pb-6">
            <PageHeader
                title="Announcements"
                description="Send announcements to classes, courses, batches, teachers, or all students."
                icon="ph:megaphone-duotone"
            >
                <Button
                    type="button"
                    text="Auto Notifications"
                    icon="ph:bell-simple-ringing-bold"
                    className="btn-light h-10 px-4 text-xs whitespace-nowrap"
                    onClick={() => setAutoModalOpen(true)}
                />
            </PageHeader>

            <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4">
                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Audience Selection */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Select
                            label="Target Audience *"
                            icon="ph:users-three-duotone"
                            options={TARGET_OPTIONS}
                            value={TARGET_OPTIONS.find((o) => o.value === targetType) || TARGET_OPTIONS[0]}
                            onChange={(opt) => {
                                const next = opt?.value || "all";
                                setTargetType(next);
                                setClassID("");
                                setCourseID("");
                                setBatchID("");
                            }}
                        />

                        {targetType === "class" && (
                            <Select
                                label="Select Class *"
                                icon="ph:chalkboard-duotone"
                                options={classes}
                                value={classes.find((c) => Number(c.value) === Number(classID)) || null}
                                onChange={(opt) => setClassID(opt?.value || "")}
                                isDisabled={loadingMeta}
                                isSearchable
                                isClearable
                                placeholder="Choose a class..."
                            />
                        )}

                        {(targetType === "course" || targetType === "batch") && (
                            <Select
                                label="Select Course *"
                                icon="ph:certificate-duotone"
                                options={courses}
                                value={courses.find((c) => Number(c.value) === Number(courseID)) || null}
                                onChange={(opt) => {
                                    setCourseID(opt?.value || "");
                                    setBatchID("");
                                }}
                                isDisabled={loadingMeta}
                                isSearchable
                                isClearable
                                placeholder="Choose a course..."
                            />
                        )}

                        {targetType === "batch" && (
                            <Select
                                label="Select Batch *"
                                icon="ph:stack-duotone"
                                options={filteredBatches}
                                value={filteredBatches.find((b) => Number(b.value) === Number(batchID)) || null}
                                onChange={(opt) => setBatchID(opt?.value || "")}
                                isDisabled={!courseID || loadingMeta}
                                isSearchable
                                isClearable
                                placeholder={courseID ? "Choose a batch..." : "Select course first"}
                            />
                        )}
                    </div>

                    {/* Channels & Holiday Toggle */}
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="px-3.5 py-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center gap-x-5 gap-y-2 w-fit">
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                Delivery Channels {isHoliday ? "(optional)" : "*"}
                            </span>
                            <div className="flex flex-wrap items-center gap-4">
                                <Checkbox
                                    label="Email"
                                    value={sendEmailChannel}
                                    onChange={() => setSendEmailChannel((v) => !v)}
                                    activeClass="ring-primary-500 bg-primary-500"
                                />
                                <Checkbox
                                    label="SMS"
                                    value={sendSmsChannel}
                                    onChange={() => setSendSmsChannel((v) => !v)}
                                    activeClass="ring-primary-500 bg-primary-500"
                                />
                            </div>
                        </div>

                        <div
                            className={`px-3.5 py-2.5 rounded-xl border flex items-center gap-3 transition-colors ${
                                isHoliday
                                    ? "bg-amber-50/90 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/40"
                                    : "bg-slate-50/70 dark:bg-slate-800/30 border-slate-200/80 dark:border-slate-700/70"
                            }`}
                        >
                            <Checkbox
                                label="Holiday Announcement (counts in Attendance & Payroll)"
                                value={isHoliday}
                                onChange={() => setIsHoliday((v) => !v)}
                                activeClass="ring-amber-500 bg-amber-500"
                            />
                        </div>
                    </div>

                    {isHoliday && (
                        <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/30 space-y-3">
                            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                                <Icon icon="ph:calendar-star-bold" className="w-4 h-4 shrink-0" />
                                <span>
                                    Holiday Dates — Attendance will be marked as Holiday and staff payroll will count these as paid holiday days.
                                </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Textinput
                                    type="date"
                                    name="holiday-start-date"
                                    label="Holiday From *"
                                    icon="ph:calendar-blank-bold"
                                    value={holidayStartDate}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setHolidayStartDate(val);
                                        if (!holidayEndDate || holidayEndDate < val) {
                                            setHolidayEndDate(val);
                                        }
                                    }}
                                    required
                                />
                                <Textinput
                                    type="date"
                                    name="holiday-end-date"
                                    label="Holiday Till *"
                                    icon="ph:calendar-check-bold"
                                    value={holidayEndDate}
                                    onChange={(e) => setHolidayEndDate(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                    )}

                    {/* Subject & Message */}
                    <Textinput
                        name="announcement-subject"
                        label={isHoliday ? "Holiday Title / Subject *" : sendEmailChannel ? "Subject / Title *" : "Subject / Title (optional)"}
                        icon="ph:text-t-bold"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        required={sendEmailChannel || isHoliday}
                        disabled={submitting}
                    />

                    <div>
                        <label className="form-label flex items-center justify-between">
                            <span>Announcement Message {isHoliday ? "(optional if only saving to calendar)" : "*"}</span>
                            <span className="text-xs font-normal text-slate-400">
                                {message.length} characters
                            </span>
                        </label>
                        <textarea
                            rows={5}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder={isHoliday ? "Write holiday notice message for students/staff..." : "Write your announcement message here..."}
                            className="form-control py-3 text-sm"
                            disabled={submitting}
                            required={!isHoliday}
                        />
                    </div>

                    {lastResult && (
                        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-3 text-xs text-emerald-800 dark:text-emerald-300">
                            <Icon icon="ph:check-circle-fill" className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>
                                {lastResult.holidaySaved && <strong>Holiday saved to calendar. </strong>}
                                Dispatched <strong>{lastResult.emailCount}</strong> email{lastResult.emailCount !== 1 ? "s" : ""} and queued{" "}
                                <strong>{lastResult.smsCount}</strong> pending SMS message{lastResult.smsCount !== 1 ? "s" : ""}.
                            </span>
                        </div>
                    )}

                    <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            type="submit"
                            text={
                                submitting
                                    ? "Processing..."
                                    : isHoliday
                                        ? "Declare Holiday & Announce"
                                        : "Send Announcement"
                            }
                            icon={isHoliday ? "ph:calendar-star-bold" : "ph:paper-plane-tilt-bold"}
                            className="btn-primary w-full sm:w-auto justify-center px-8"
                            isLoading={submitting}
                            disabled={submitting}
                        />
                    </div>
                </form>
            </div>

            {/* Declared Holidays List */}
            <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3">
                    <div className="flex items-center gap-2">
                        <Icon icon="ph:calendar-star-duotone" className="w-5 h-5 text-amber-500 shrink-0" />
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                            Declared Holidays ({holidays.length})
                        </h4>
                    </div>
                    <span className="text-xs text-slate-400">
                        Automatically considered in Attendance &amp; Payroll
                    </span>
                </div>

                {loadingHolidays ? (
                    <div className="py-6 text-center text-xs text-slate-400">Loading holidays...</div>
                ) : holidays.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                        No holidays declared yet. Check &ldquo;Holiday Announcement&rdquo; above to declare one.
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {holidays.map((h) => {
                            const startFmt = moment(h.StartDate).format("DD MMM YYYY");
                            const endFmt = moment(h.EndDate).format("DD MMM YYYY");
                            const audienceLabel =
                                h.TargetType === "all"
                                    ? "All (Students & Staff)"
                                    : h.TargetType === "teachers"
                                        ? "Teachers / Staff"
                                        : h.TargetType === "all_students"
                                            ? "All Students"
                                            : h.TargetType === "class"
                                                ? `Class: ${h.ClassName || h.ClassID}`
                                                : h.TargetType === "batch"
                                                    ? `Batch: ${h.BatchName || h.BatchID}`
                                                    : `Course: ${h.CourseTitle || h.CourseID}`;
                            return (
                                <div key={h.ID} className="py-3 flex items-start sm:items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {h.Title}
                                            </span>
                                            <Badge
                                                label={startFmt === endFmt ? startFmt : `${startFmt} – ${endFmt}`}
                                                className="badge-soft-warning text-xs tracking-normal font-semibold"
                                            />
                                            <Badge
                                                label={audienceLabel}
                                                className="badge-soft-slate text-xs tracking-normal font-medium"
                                            />
                                        </div>
                                        {h.Notes && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0 truncate max-w-2xl">
                                                {h.Notes}
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteHoliday(h)}
                                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors shrink-0"
                                        title="Remove Holiday"
                                    >
                                        <Icon icon="ph:trash-bold" className="w-4 h-4" />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <AutoNotificationsModal
                activeModal={autoModalOpen}
                onClose={() => setAutoModalOpen(false)}
            />
        </div>
    );
};

export default Announcements;
