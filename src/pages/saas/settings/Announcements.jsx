import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import Icon from "@/components/ui/Icon";
import AutoNotificationsModal from "@/components/notifications/AutoNotificationsModal";
import { get, post } from "@/lib/apiClient";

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
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [lastResult, setLastResult] = useState(null);
    const [autoModalOpen, setAutoModalOpen] = useState(false);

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

        if (channels.length === 0) {
            return toast.warning("Please select at least one channel (Email or SMS)");
        }
        if (sendEmailChannel && !subject.trim()) {
            return toast.warning("Subject is required when sending via Email");
        }
        if (!message.trim()) {
            return toast.warning("Announcement message is required");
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
                message: message.trim(),
            });
            const data = res?.data || {};
            setLastResult({
                emailCount: data.emailCount || 0,
                smsCount: data.smsCount || 0,
            });
            toast.success(data.message || "Announcement sent successfully");
            setSubject("");
            setMessage("");
        } catch (err) {
            toast.error(err?.response?.data || "Failed to send announcement");
        } finally {
            setSubmitting(false);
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

                    {/* Channels Selection */}
                    <div className="px-3.5 py-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center gap-x-5 gap-y-2 w-fit">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Delivery Channels *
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

                    {/* Subject & Message */}
                    <Textinput
                        name="announcement-subject"
                        label={sendEmailChannel ? "Subject / Title *" : "Subject / Title (optional)"}
                        icon="ph:text-t-bold"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        required={sendEmailChannel}
                        disabled={submitting}
                    />

                    <div>
                        <label className="form-label flex items-center justify-between">
                            <span>Announcement Message *</span>
                            <span className="text-xs font-normal text-slate-400">
                                {message.length} characters
                            </span>
                        </label>
                        <textarea
                            rows={5}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Write your announcement message here..."
                            className="form-control py-3 text-sm"
                            disabled={submitting}
                            required
                        />
                    </div>

                    {lastResult && (
                        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-3 text-xs text-emerald-800 dark:text-emerald-300">
                            <Icon icon="ph:check-circle-fill" className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>
                                Dispatched <strong>{lastResult.emailCount}</strong> email{lastResult.emailCount !== 1 ? "s" : ""} and queued{" "}
                                <strong>{lastResult.smsCount}</strong> pending SMS message{lastResult.smsCount !== 1 ? "s" : ""}. You can monitor delivery in{" "}
                                <strong>Notifications → Notification Logs</strong>.
                            </span>
                        </div>
                    )}

                    <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            type="submit"
                            text={submitting ? "Sending..." : "Send Announcement"}
                            icon="ph:paper-plane-tilt-bold"
                            className="btn-primary px-8"
                            isLoading={submitting}
                            disabled={submitting}
                        />
                    </div>
                </form>
            </div>

            <AutoNotificationsModal
                activeModal={autoModalOpen}
                onClose={() => setAutoModalOpen(false)}
            />
        </div>
    );
};

export default Announcements;
