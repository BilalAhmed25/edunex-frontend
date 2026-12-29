import React, { useEffect, useMemo, useState } from "react";
import moment from "moment";
import { toast } from "react-toastify";
import { get, post, put } from "@/lib/apiClient";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Modal from "@/components/ui/Modal";
import Tooltip from "@/components/ui/Tooltip";
import SkeletonTable from "@/components/skeleton/Table";
import CourseCertificateView from "@/components/courses/CourseCertificateView";

const CourseCertificates = () => {
    const [loading, setLoading] = useState(true);
    const [school, setSchool] = useState(null);
    const [completedBatches, setCompletedBatches] = useState([]);
    const [candidates, setCandidates] = useState([]);
    const [summary, setSummary] = useState({
        completedBatchesCount: 0,
        totalEnrolled: 0,
        eligibleCount: 0,
        pendingDuesCount: 0,
        publishedCount: 0,
    });

    // Filters
    const [selectedCourseId, setSelectedCourseId] = useState("");
    const [selectedBatchId, setSelectedBatchId] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");

    // Publish modal (single or bulk)
    const [publishModalOpen, setPublishModalOpen] = useState(false);
    const [publishTargets, setPublishTargets] = useState([]); // array of candidate rows
    const [publishBatchId, setPublishBatchId] = useState(null);
    const [issueDate, setIssueDate] = useState(moment().format("YYYY-MM-DD"));
    const [grade, setGrade] = useState("");
    const [remarks, setRemarks] = useState("");
    const [publishing, setPublishing] = useState(false);

    // Revoke confirmation modal
    const [revokeTarget, setRevokeTarget] = useState(null);
    const [revoking, setRevoking] = useState(false);

    // Print preview
    const [previewCert, setPreviewCert] = useState(null);

    const fetchCandidates = async () => {
        try {
            setLoading(true);
            const res = await get("/courses/certificates/candidates");
            const data = res?.data || res || {};
            setSchool(data.school || null);
            setCompletedBatches(Array.isArray(data.completedBatches) ? data.completedBatches : []);
            setCandidates(Array.isArray(data.candidates) ? data.candidates : []);
            if (data.summary) setSummary(data.summary);
        } catch (err) {
            toast.error("Failed to load certification records");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCandidates();
    }, []);

    // Course filter options derived from completed batches
    const courseOptions = useMemo(() => {
        const seen = new Map();
        completedBatches.forEach((b) => {
            if (!seen.has(b.CourseID)) {
                seen.set(b.CourseID, {
                    value: String(b.CourseID),
                    label: b.CourseTitle + (b.CourseCode ? ` (${b.CourseCode})` : ""),
                });
            }
        });
        return [{ value: "", label: "All Courses" }, ...Array.from(seen.values())];
    }, [completedBatches]);

    const batchOptions = useMemo(() => {
        const list = selectedCourseId
            ? completedBatches.filter((b) => String(b.CourseID) === String(selectedCourseId))
            : completedBatches;
        return [
            { value: "", label: "All Completed Batches" },
            ...list.map((b) => ({
                value: String(b.ID),
                label: `${b.BatchName} — ${b.CourseTitle}`,
            })),
        ];
    }, [completedBatches, selectedCourseId]);

    const statusOptions = [
        { value: "all", label: "All Students" },
        { value: "eligible", label: "Eligible (Ready to Publish)" },
        { value: "published", label: "Published" },
        { value: "dues", label: "Blocked (Pending Dues)" },
    ];

    const filteredCandidates = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return candidates.filter((c) => {
            if (selectedCourseId && String(c.CourseID) !== String(selectedCourseId)) return false;
            if (selectedBatchId && String(c.BatchID) !== String(selectedBatchId)) return false;
            if (statusFilter === "eligible" && !(c.IsEligible && !c.IsPublished)) return false;
            if (statusFilter === "published" && !c.IsPublished) return false;
            if (statusFilter === "dues" && !(c.PendingDues > 0 && !c.IsPublished)) return false;
            if (q) {
                const hay = [
                    c.FirstName,
                    c.LastName,
                    c.FatherName,
                    c.AdmissionNumber,
                    c.RollNumber,
                    c.CourseTitle,
                    c.BatchName,
                    c.CertificateNumber,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [candidates, selectedCourseId, selectedBatchId, statusFilter, searchQuery]);

    // Eligible unpublished students in the currently selected batch (for bulk publish)
    const bulkEligibleForSelectedBatch = useMemo(() => {
        if (!selectedBatchId) return [];
        return filteredCandidates.filter(
            (c) => String(c.BatchID) === String(selectedBatchId) && c.IsEligible && !c.IsPublished
        );
    }, [filteredCandidates, selectedBatchId]);

    const hasCertificateDesign = Boolean(school?.CertificateTemplate?.backgroundUrl);

    const openPublishModal = (rows, batchId) => {
        if (!hasCertificateDesign) {
            toast.warning("No certificate design found. Please design a certificate in Design Studio → Certificate Designer first.");
            return;
        }
        setPublishTargets(rows);
        setPublishBatchId(batchId);
        setIssueDate(moment().format("YYYY-MM-DD"));
        setGrade("");
        setRemarks("");
        setPublishModalOpen(true);
    };

    const handleConfirmPublish = async (e) => {
        e.preventDefault();
        if (!publishBatchId || publishTargets.length === 0) return;
        try {
            setPublishing(true);
            const res = await post("/courses/certificates/publish", {
                batchID: publishBatchId,
                studentIDs: publishTargets.map((t) => t.StudentID),
                issueDate,
                grade: grade.trim() || null,
                remarks: remarks.trim() || null,
            });
            const data = res?.data || res;
            toast.success(data?.message || "Certificate published successfully");
            setPublishModalOpen(false);
            fetchCandidates();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to publish certificate");
        } finally {
            setPublishing(false);
        }
    };

    const handleConfirmRevoke = async () => {
        if (!revokeTarget?.CertificateID) return;
        try {
            setRevoking(true);
            await put(`/courses/certificates/${revokeTarget.CertificateID}/revoke`);
            toast.success("Certificate revoked");
            setRevokeTarget(null);
            fetchCandidates();
        } catch (err) {
            toast.error(err?.response?.data || "Failed to revoke certificate");
        } finally {
            setRevoking(false);
        }
    };

    const statsCards = [
        {
            label: "Completed Batches",
            value: summary.completedBatchesCount,
            icon: "ph:check-circle-duotone",
            cardClass: "border-violet-300/70 dark:border-primary-500/35 from-violet-200/80 via-violet-100/55 to-violet-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F]",
            iconClass: "text-primary-600/80 dark:text-primary-400",
        },
        {
            label: "Eligible to Publish",
            value: summary.eligibleCount,
            icon: "ph:seal-check-duotone",
            cardClass: "border-emerald-300/70 dark:border-emerald-500/35 from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F]",
            iconClass: "text-emerald-600/80 dark:text-emerald-400",
        },
        {
            label: "Blocked (Pending Dues)",
            value: summary.pendingDuesCount,
            icon: "ph:warning-circle-duotone",
            cardClass: "border-rose-300/70 dark:border-rose-500/35 from-rose-200/80 via-rose-100/55 to-rose-50/40 dark:from-rose-500/30 dark:via-rose-500/15 dark:to-[#14161F]",
            iconClass: "text-rose-600/80 dark:text-rose-400",
        },
        {
            label: "Published Certificates",
            value: summary.publishedCount,
            icon: "ph:certificate-duotone",
            cardClass: "border-amber-300/70 dark:border-amber-500/35 from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F]",
            iconClass: "text-amber-600/80 dark:text-amber-400",
        },
    ];

    return (
        <div className="space-y-6 animate-fade-in">
            <PageHeader
                icon="ph:certificate-duotone"
                title="Course Certificates"
                description="Publish completion certificates for students in Completed batches with zero pending dues."
            />

            {/* Missing Certificate Design Notice */}
            {!loading && !hasCertificateDesign && (
                <div className="rounded-2xl border border-amber-300/80 dark:border-amber-500/40 bg-amber-50/90 dark:bg-amber-500/10 p-4 flex items-start gap-3">
                    <Icon icon="ph:warning-circle-duotone" className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                        <div className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                            No Certificate Design Configured
                        </div>
                        <p className="text-xs text-amber-800/90 dark:text-amber-300/90 mt-0.5 mb-0 leading-relaxed">
                            Publishing new certificates is disabled until a certificate design is created and saved under{" "}
                            <strong>Design Studio → Certificate Designer</strong>. Already published certificates remain viewable and printable as originally issued.
                        </p>
                    </div>
                </div>
            )}

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {statsCards.map((card) => (
                    <div
                        key={card.label}
                        className={`rounded-2xl bg-gradient-to-br border p-4 flex items-start justify-between gap-3 ${card.cardClass}`}
                    >
                        <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                                {card.label}
                            </div>
                            <div className="text-3xl font-bold text-slate-900 dark:text-white mt-1 leading-none tabular-nums">
                                {card.value}
                            </div>
                        </div>
                        <Icon icon={card.icon} className={`w-14 h-14 shrink-0 ${card.iconClass}`} />
                    </div>
                ))}
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="w-full lg:w-[220px] shrink-0">
                    <Select
                        label="Course"
                        icon="ph:certificate-bold"
                        options={courseOptions}
                        value={courseOptions.find((o) => o.value === selectedCourseId) || courseOptions[0]}
                        onChange={(opt) => {
                            setSelectedCourseId(opt?.value || "");
                            setSelectedBatchId("");
                        }}
                    />
                </div>
                <div className="w-full lg:w-[260px] shrink-0">
                    <Select
                        label="Completed Batch"
                        icon="ph:stack-bold"
                        options={batchOptions}
                        value={batchOptions.find((o) => o.value === selectedBatchId) || batchOptions[0]}
                        onChange={(opt) => setSelectedBatchId(opt?.value || "")}
                    />
                </div>
                <div className="w-full lg:w-[210px] shrink-0">
                    <Select
                        label="Status"
                        icon="ph:funnel-bold"
                        options={statusOptions}
                        value={statusOptions.find((o) => o.value === statusFilter) || statusOptions[0]}
                        onChange={(opt) => setStatusFilter(opt?.value || "all")}
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <Textinput
                        label="Search student, GR #, or certificate #"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        icon="ph:magnifying-glass-bold"
                    />
                </div>
                {bulkEligibleForSelectedBatch.length > 0 && (
                    <Tooltip
                        content={
                            hasCertificateDesign
                                ? "Publish certificates for all eligible students in this batch"
                                : "Design a certificate in Design Studio → Certificate Designer before publishing"
                        }
                    >
                        <div className="w-full sm:w-auto shrink-0">
                            <Button
                                text={`Publish All Eligible (${bulkEligibleForSelectedBatch.length})`}
                                icon="ph:certificate-bold"
                                className={`h-[48px] pl-4 pr-4 whitespace-nowrap w-full sm:w-auto ${
                                    hasCertificateDesign
                                        ? "btn-primary"
                                        : "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                                }`}
                                disabled={!hasCertificateDesign}
                                onClick={() => openPublishModal(bulkEligibleForSelectedBatch, Number(selectedBatchId))}
                            />
                        </div>
                    </Tooltip>
                )}
            </div>

            {/* Main Table / Empty State */}
            {loading ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4">
                    <SkeletonTable count={6} />
                </div>
            ) : completedBatches.length === 0 ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-10 text-center">
                    <Icon icon="ph:certificate-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        No Completed Batches Yet
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                        Mark a course batch status as Completed under Training &amp; Courses → Courses &amp; Batches to publish certificates.
                    </p>
                </div>
            ) : filteredCandidates.length === 0 ? (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-10 text-center">
                    <Icon icon="ph:student-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                        No Matching Students
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                        Try adjusting your course, batch, status filter, or search query.
                    </p>
                </div>
            ) : (
                <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800">
                            <thead className="bg-slate-50/80 dark:bg-slate-900/50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        Student
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider min-w-[230px] whitespace-nowrap">
                                        Course &amp; Completed Batch
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        Dues Status
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider min-w-[210px] whitespace-nowrap">
                                        Certificate
                                    </th>
                                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                {filteredCandidates.map((row) => {
                                    const fullName = `${row.FirstName || ""} ${row.LastName || ""}`.trim();
                                    return (
                                        <tr
                                            key={`${row.BatchID}-${row.StudentID}`}
                                            className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                                        >
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    {row.Photo ? (
                                                        <img
                                                            src={row.Photo}
                                                            alt={fullName}
                                                            className="h-10 w-10 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                                                        />
                                                    ) : (
                                                        <div className="h-10 w-10 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                                                            <Icon icon="ph:user-bold" className="w-5 h-5" />
                                                        </div>
                                                    )}
                                                    <div className="min-w-0">
                                                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                            {fullName}
                                                        </div>
                                                        {row.FatherName && (
                                                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                                                {row.FatherName}
                                                            </div>
                                                        )}
                                                        <div className="text-[11px] text-slate-400">
                                                            GR #: {row.AdmissionNumber || row.StudentID}
                                                            {row.RollNumber ? ` • Roll #: ${row.RollNumber}` : ""}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 min-w-[230px]">
                                                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                                                    {row.CourseTitle}
                                                </div>
                                                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                                    <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                                        {row.BatchName}
                                                    </span>
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                                        Completed
                                                    </span>
                                                </div>
                                                {(row.BatchStartDate || row.BatchEndDate) && (
                                                    <div className="text-[11px] text-slate-400 mt-0.5 whitespace-nowrap">
                                                        {row.BatchStartDate ? moment(row.BatchStartDate).format("DD MMM YYYY") : "—"}
                                                        {" → "}
                                                        {row.BatchEndDate ? moment(row.BatchEndDate).format("DD MMM YYYY") : "—"}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                {row.PendingDues > 0 ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                                                        <Icon icon="ph:warning-circle-bold" className="w-3.5 h-3.5" />
                                                        Rs. {row.PendingDues.toLocaleString()} Due
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                                        <Icon icon="ph:check-circle-bold" className="w-3.5 h-3.5" />
                                                        No Dues
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 min-w-[210px] whitespace-nowrap">
                                                {row.IsPublished ? (
                                                    <div>
                                                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400 whitespace-nowrap">
                                                            <Icon icon="ph:seal-check-fill" className="w-4 h-4 shrink-0" />
                                                            <span>{row.CertificateNumber}</span>
                                                        </div>
                                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                                                            Issued {row.IssueDate ? moment(row.IssueDate).format("DD MMM YYYY") : "—"}
                                                            {row.Grade ? ` • Grade: ${row.Grade}` : ""}
                                                        </div>
                                                    </div>
                                                ) : row.CertificateStatus === "Revoked" ? (
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                                        Revoked
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-slate-400">Not published</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-2">
                                                    {row.IsPublished ? (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => setPreviewCert(row)}
                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500/20 text-xs font-semibold transition-colors"
                                                                title="View / Print Certificate"
                                                            >
                                                                <Icon icon="ph:printer-bold" className="w-4 h-4" />
                                                                <span>View / Print</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setRevokeTarget(row)}
                                                                className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                                                                title="Revoke Certificate"
                                                            >
                                                                <Icon icon="ph:prohibit-bold" className="w-4 h-4" />
                                                            </button>
                                                        </>
                                                    ) : row.IsEligible ? (
                                                        hasCertificateDesign ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => openPublishModal([row], row.BatchID)}
                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                                                            >
                                                                <Icon icon="ph:certificate-bold" className="w-4 h-4" />
                                                                <span>Publish</span>
                                                            </button>
                                                        ) : (
                                                            <Tooltip content="Design a certificate in Design Studio → Certificate Designer first">
                                                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold cursor-not-allowed">
                                                                    <Icon icon="ph:paint-brush-bold" className="w-3.5 h-3.5" />
                                                                    <span>No Design</span>
                                                                </span>
                                                            </Tooltip>
                                                        )
                                                    ) : (
                                                        <Tooltip content={`Cannot publish: ${row.EligibilityReason}`}>
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 text-xs font-semibold cursor-not-allowed">
                                                                <Icon icon="ph:lock-simple-bold" className="w-3.5 h-3.5" />
                                                                <span>Dues Pending</span>
                                                            </span>
                                                        </Tooltip>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Publish Certificate Modal */}
            <Modal
                activeModal={publishModalOpen}
                onClose={() => !publishing && setPublishModalOpen(false)}
                title={
                    publishTargets.length === 1
                        ? `Publish Certificate — ${publishTargets[0].FirstName} ${publishTargets[0].LastName}`
                        : `Publish Certificates (${publishTargets.length} Students)`
                }
                className="max-w-2xl"
            >
                <form onSubmit={handleConfirmPublish} className="space-y-4">
                    <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 p-3 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                        <Icon icon="ph:seal-check-bold" className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                            Once published, {publishTargets.length === 1 ? "this certificate" : `these ${publishTargets.length} certificates`} will immediately become visible on the Student and Parent portals for viewing and printing.
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Textinput
                            type="date"
                            label="Issue Date *"
                            value={issueDate}
                            onChange={(e) => setIssueDate(e.target.value)}
                            required
                            icon="ph:calendar-bold"
                        />
                        <Textinput
                            label="Grade / Distinction (Optional)"
                            placeholder="e.g. A+, Distinction, Pass"
                            value={grade}
                            onChange={(e) => setGrade(e.target.value)}
                            icon="ph:medal-bold"
                        />
                    </div>

                    <Textarea
                        label="Remarks (Optional)"
                        placeholder="e.g. Awarded for outstanding performance and active participation."
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        row={3}
                    />

                    <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <Button
                            type="button"
                            text="Cancel"
                            className="btn-outline-secondary"
                            onClick={() => setPublishModalOpen(false)}
                            disabled={publishing}
                        />
                        <Button
                            type="submit"
                            text={publishing ? "Publishing..." : "Publish Certificate"}
                            icon="ph:certificate-bold"
                            className="btn-primary"
                            disabled={publishing}
                        />
                    </div>
                </form>
            </Modal>

            {/* Revoke Confirmation Modal */}
            <Modal
                activeModal={Boolean(revokeTarget)}
                onClose={() => !revoking && setRevokeTarget(null)}
                title="Revoke Certificate"
                className="max-w-md"
            >
                {revokeTarget && (
                    <div className="space-y-4">
                        <p className="text-sm text-slate-600 dark:text-slate-300 mb-0">
                            Are you sure you want to revoke certificate{" "}
                            <strong className="text-slate-900 dark:text-white">{revokeTarget.CertificateNumber}</strong> for{" "}
                            <strong className="text-slate-900 dark:text-white">
                                {revokeTarget.FirstName} {revokeTarget.LastName}
                            </strong>
                            ? It will no longer appear on the Student or Parent portal.
                        </p>
                        <div className="flex items-center justify-end gap-2.5 pt-2">
                            <Button
                                type="button"
                                text="Cancel"
                                className="btn-outline-secondary"
                                onClick={() => setRevokeTarget(null)}
                                disabled={revoking}
                            />
                            <Button
                                type="button"
                                text={revoking ? "Revoking..." : "Revoke"}
                                icon="ph:prohibit-bold"
                                className="btn-danger"
                                onClick={handleConfirmRevoke}
                                disabled={revoking}
                            />
                        </div>
                    </div>
                )}
            </Modal>

            {/* Printable Certificate Preview */}
            <CourseCertificateView
                isOpen={Boolean(previewCert)}
                onClose={() => setPreviewCert(null)}
                certificate={previewCert}
                school={school}
            />
        </div>
    );
};

export default CourseCertificates;
