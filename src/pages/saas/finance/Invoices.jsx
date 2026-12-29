import React, { useState, useMemo, useRef, useEffect } from "react";
import { get, post, put } from "@/lib/apiClient";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import Icon from "@/components/ui/Icon";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import { toast } from "react-toastify";
import moment from "moment";
import FeeVoucher from "@/components/finance/FeeVoucher";
import ReportViewer from "@/components/ui/ReportViewer";
import ReportHeader from "@/components/ui/ReportHeader";
import BlankProfile from "@/assets/images/placeholder/blank-profile.png";

const Invoices = () => {
    const [loading, setLoading] = useState(false);
    const [years, setYears] = useState([]);
    const [selectedYear, setSelectedYear] = useState("");

    // Search & Student Info
    const [admNo, setAdmNo] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [suggestionsOpen, setSuggestionsOpen] = useState(false);
    const [searchingSuggestions, setSearchingSuggestions] = useState(false);
    const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
    const searchWrapRef = useRef(null);
    const skipNextSuggestRef = useRef(false);
    const [student, setStudent] = useState(null);
    const [classFeeStructures, setClassFeeStructures] = useState([]);
    const [paidFees, setPaidFees] = useState([]); // [{ FeeType, Month }]
    const [studentHistory, setStudentHistory] = useState([]);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [duesSummary, setDuesSummary] = useState(null);

    // Voucher Creation State
    const [selectedFees, setSelectedFees] = useState([]); // [{ type, amount, months: [] }]
    const [voucherDate, setVoucherDate] = useState(moment().format("YYYY-MM-DD"));
    const [spotDiscount, setSpotDiscount] = useState("");
    const [discountReason, setDiscountReason] = useState("");

    // Modal for Voucher Preview
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [activeVoucher, setActiveVoucher] = useState(null);
    const [isLedgerPrintOpen, setIsLedgerPrintOpen] = useState(false);

    // Search Voucher by Number
    const [voucherSearch, setVoucherSearch] = useState("");
    const [searchingVoucher, setSearchingVoucher] = useState(false);

    // Pending Vouchers Queue (Accountant Review)
    const [pendingVouchers, setPendingVouchers] = useState([]);
    const [loadingPending, setLoadingPending] = useState(false);
    const [updatingVoucherId, setUpdatingVoucherId] = useState(null);

    const fetchPendingVouchers = async (targetStudentId) => {
        if (!targetStudentId) {
            setPendingVouchers([]);
            return;
        }
        try {
            setLoadingPending(true);
            const res = await get(`/finance/vouchers?status=Pending&studentID=${targetStudentId}`);
            setPendingVouchers(Array.isArray(res?.data) ? res.data : []);
        } catch {
            setPendingVouchers([]);
        } finally {
            setLoadingPending(false);
        }
    };

    const handleUpdatePendingStatus = async (voucher, nextStatus) => {
        if (
            nextStatus === "Cancelled" &&
            !window.confirm(`Cancel pending voucher ${voucher.VoucherNumber} for ${voucher.FirstName} ${voucher.LastName}?`)
        ) {
            return;
        }
        try {
            setUpdatingVoucherId(voucher.ID);
            await put(`/finance/vouchers/${voucher.ID}/status`, { status: nextStatus });
            toast.success(
                nextStatus === "Paid"
                    ? `Voucher ${voucher.VoucherNumber} marked as Paid`
                    : `Voucher ${voucher.VoucherNumber} cancelled`
            );
            if (student && Number(student.ID) === Number(voucher.StudentID)) {
                await handleSearchStudent(String(student.AdmissionNumber || student.ID));
            } else {
                await fetchPendingVouchers(student?.ID);
            }
        } catch (err) {
            toast.error(err?.response?.data || "Failed to update voucher status");
        } finally {
            setUpdatingVoucherId(null);
        }
    };

    const handleSearchVoucher = async () => {
        const q = voucherSearch.trim();
        if (!q) return toast.warning("Enter a voucher number (e.g. VCH-2026-000015)");
        try {
            setSearchingVoucher(true);
            const res = await get(`/finance/vouchers/by-number/${encodeURIComponent(q)}`);
            if (!res?.data) {
                toast.error("Voucher not found");
                return;
            }
            setActiveVoucher(res.data);
            setIsPreviewOpen(true);
        } catch (err) {
            toast.error(err?.response?.data || "Voucher not found");
        } finally {
            setSearchingVoucher(false);
        }
    };

    const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ].map(m => ({ value: m, label: m }));

    const fetchSessions = async () => {
        try {
            const res = await get('/academic/years');
            const mapped = res.data.map(y => ({ value: y.ID, label: y.Name, isActive: y.IsActive }));
            setYears(mapped);
            const active = mapped.find(y => y.isActive) || mapped[0];
            if (active) setSelectedYear(active);
        } catch (err) {
            toast.error("Failed to load sessions");
        }
    };

    React.useEffect(() => {
        fetchSessions();
    }, []);

    useEffect(() => {
        const handleOutside = (e) => {
            if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
                setSuggestionsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    useEffect(() => {
        if (skipNextSuggestRef.current) {
            skipNextSuggestRef.current = false;
            return;
        }
        const q = admNo.trim();
        if (q.length < 2) {
            setSuggestions([]);
            setSuggestionsOpen(false);
            setActiveSuggestionIdx(-1);
            return;
        }
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                setSearchingSuggestions(true);
                const res = await get(`/finance/student-search?q=${encodeURIComponent(q)}`);
                if (cancelled) return;
                const list = Array.isArray(res?.data) ? res.data : [];
                setSuggestions(list);
                setSuggestionsOpen(list.length > 0);
                setActiveSuggestionIdx(-1);
            } catch {
                if (!cancelled) {
                    setSuggestions([]);
                    setSuggestionsOpen(false);
                }
            } finally {
                if (!cancelled) setSearchingSuggestions(false);
            }
        }, 220);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [admNo]);

    const getEarliestDateCap = (...dateCandidates) => {
        let earliest = null;
        for (const d of dateCandidates) {
            if (!d) continue;
            const m = moment(d);
            if (!m.isValid()) continue;
            if (!earliest || m.isBefore(earliest, "day")) {
                earliest = m;
            }
        }
        return earliest ? earliest.format("YYYY-MM-DD") : null;
    };

    const getDueMonthsFromDate = (startDateStr, feeType, paidFeeRows, endDateStr = null, feeDueDay = null) => {
        if (!startDateStr) return [];
        const start = moment(startDateStr).startOf("month");
        const now = moment();
        const dueDayNum = feeDueDay !== null && feeDueDay !== undefined ? Number(feeDueDay) : null;
        const latestDueMonth =
            dueDayNum && dueDayNum >= 1 && dueDayNum <= 28 && now.date() <= dueDayNum
                ? now.clone().subtract(1, "month").startOf("month")
                : now.clone().startOf("month");
        let end = latestDueMonth;
        if (endDateStr) {
            const capMonth = moment(endDateStr).startOf("month");
            if (capMonth.isValid() && capMonth.isBefore(latestDueMonth, "month")) {
                end = capMonth;
            }
        }
        if (!start.isValid() || start.isAfter(end)) return [];

        const isMultiYear = start.year() !== end.year();
        const cursor = start.clone();
        const due = [];
        let safety = 0;

        while (cursor.isSameOrBefore(end, "month") && safety < 36) {
            const monthName = cursor.format("MMMM");
            const year = cursor.year();
            const label = isMultiYear ? `${monthName} ${year}` : monthName;
            const value = label;

            const isPaid = paidFeeRows.some(
                (pf) =>
                    pf.FeeType === feeType &&
                    (pf.Month === value || pf.Month === `${monthName} ${year}` || (!isMultiYear && pf.Month === monthName))
            );
            if (!isPaid) {
                due.push({ value, label });
            }
            cursor.add(1, "month");
            safety += 1;
        }
        return due;
    };

    const getSelectableMonthsForCharge = (charge) => {
        const isCourseBased = charge?.source === "course" || charge?.source === "course_fee";
        if (isCourseBased && charge.batchStartDate && charge.batchEndDate) {
            const start = moment(charge.batchStartDate).startOf("month");
            const end = moment(charge.batchEndDate).startOf("month");
            if (start.isValid() && end.isValid() && !start.isAfter(end, "month")) {
                const isMultiYear = start.year() !== end.year();
                const cursor = start.clone();
                const opts = [];
                let safety = 0;
                while (cursor.isSameOrBefore(end, "month") && safety < 36) {
                    const monthName = cursor.format("MMMM");
                    const year = cursor.year();
                    const label = isMultiYear ? `${monthName} ${year}` : monthName;
                    const alreadyPaid = paidFees.some(
                        (pf) =>
                            pf.FeeType === charge.FeeType &&
                            (pf.Month === label || pf.Month === `${monthName} ${year}` || (!isMultiYear && pf.Month === monthName))
                    );
                    if (!alreadyPaid) {
                        opts.push({ value: label, label });
                    }
                    cursor.add(1, "month");
                    safety += 1;
                }
                const extraSelected = (charge.months || []).filter(
                    (sm) => !opts.some((o) => o.value === sm.value)
                );
                return [...opts, ...extraSelected];
            }
        }
        return [
            ...months.filter((m) => !paidFees.some((pf) => pf.FeeType === charge.FeeType && pf.Month === m.value)),
            ...(charge.months || []).filter((sm) => !months.some((m) => m.value === sm.value)),
        ];
    };

    const handleSearchStudent = async (overrideGr = null) => {
        const lookupVal = (typeof overrideGr === "string" ? overrideGr : admNo).trim();
        if (!lookupVal) return;

        setSuggestionsOpen(false);
        setLoading(true);
        try {
            const res = await get(`/finance/student-lookup/${encodeURIComponent(lookupVal)}`);
            const st = res.data;
            setStudent(st);
            fetchPendingVouchers(st.ID);

            // Auto-detect enrollment type: regular | course_only | both
            const hasClass = Boolean(st.ClassID);
            const enrolledCourses = Array.isArray(st.EnrolledCourses) ? st.EnrolledCourses : [];

            let classCharges = [];
            if (hasClass) {
                const yearID = st.AcademicYearID || selectedYear?.value || selectedYear;
                if (yearID) {
                    const fsRes = await get(`/finance/fee-structures?academicYearID=${yearID}&classID=${st.ClassID}`);
                    classCharges = (Array.isArray(fsRes.data) ? fsRes.data : []).map((fs) => ({
                        ...fs,
                        source: "class",
                    }));
                }
            }

            const courseCharges = enrolledCourses.map((c) => ({
                ID: `course-${c.CourseID}-${c.BatchID}`,
                FeeType: `Course Fee: ${c.CourseTitle}`,
                Amount: Number(c.Fee || 0),
                IsOneTime: Boolean(c.FeeIsOneTime),
                DueDayOfMonth: c.DueDayOfMonth ?? null,
                SubmissionFrom: c.SubmissionFrom || null,
                SubmissionTill: c.SubmissionTill || null,
                source: "course",
                courseTitle: c.CourseTitle,
                batchName: c.BatchName,
                batchStartDate: c.BatchStartDate || null,
                batchEndDate: c.BatchEndDate || null,
                enrolledAt: c.EnrolledAt,
            }));

            const enrolledBatchFees = Array.isArray(st.EnrolledBatchFees) ? st.EnrolledBatchFees : [];
            const extraBatchCharges = enrolledBatchFees.map((bf) => ({
                ID: `batchfee-${bf.ID}`,
                FeeType: `${bf.FeeType}: ${bf.CourseTitle}`,
                Amount: Number(bf.Amount || 0),
                IsOneTime: Boolean(bf.IsOneTime),
                DueDayOfMonth: bf.DueDayOfMonth ?? null,
                SubmissionFrom: bf.SubmissionFrom,
                SubmissionTill: bf.SubmissionTill,
                source: "course_fee",
                courseTitle: `${bf.FeeType} — ${bf.CourseTitle}`,
                batchName: bf.BatchName,
                batchStartDate: bf.BatchStartDate || null,
                batchEndDate: bf.BatchEndDate || null,
                enrolledAt: st.AdmissionDate,
            }));

            const allCharges = [...classCharges, ...courseCharges, ...extraBatchCharges];
            setClassFeeStructures(allCharges);

            // Fetch already paid fees to filter months
            const paidRes = await get(`/finance/student-paid-fees/${st.ID}`);
            const paidList = Array.isArray(paidRes.data) ? paidRes.data : [];
            setPaidFees(paidList);

            // Auto-calculate unpaid monthly dues + overdue one-time fees
            const autoSelected = [];
            let totalDueMonths = 0;
            let totalDueAmount = 0;
            const todayEnd = new Date();
            todayEnd.setHours(0, 0, 0, 0);
            const isCancelled = String(st.EnrollmentStatus || "Active").toLowerCase() === "cancelled";
            const cancelledCap = isCancelled && st.CancelledAt ? st.CancelledAt : null;

            allCharges.forEach((charge) => {
                const isCourseBased = charge.source === "course" || charge.source === "course_fee";
                if (isMonthlyCharge(charge)) {
                    const startDate = isCourseBased
                        ? (charge.batchStartDate || charge.enrolledAt || st.AdmissionDate)
                        : st.AdmissionDate;
                    const endCap = isCourseBased
                        ? getEarliestDateCap(charge.batchEndDate, cancelledCap)
                        : cancelledCap;
                    const effectiveDueDay = charge.DueDayOfMonth ?? st.FeeDueDay ?? null;
                    const dueMonths = getDueMonthsFromDate(startDate, charge.FeeType, paidList, endCap, effectiveDueDay);
                    if (dueMonths.length > 0) {
                        autoSelected.push({ ...charge, months: dueMonths });
                        totalDueMonths += dueMonths.length;
                        totalDueAmount += parseFloat(charge.Amount || 0) * dueMonths.length;
                    }
                } else if (charge.IsOneTime && charge.SubmissionTill) {
                    const tillDate = new Date(charge.SubmissionTill);
                    tillDate.setHours(23, 59, 59, 999);
                    const alreadyPaid = paidList.some(
                        (pf) => String(pf.FeeType || "").toLowerCase() === String(charge.FeeType || "").toLowerCase()
                    );
                    if (!alreadyPaid && todayEnd > tillDate) {
                        autoSelected.push({ ...charge, months: [] });
                        totalDueMonths += 1;
                        totalDueAmount += parseFloat(charge.Amount || 0);
                    }
                }
            });

            setSelectedFees(autoSelected);
            setDuesSummary({
                fromDate: st.AdmissionDate || null,
                totalMonths: totalDueMonths,
                totalAmount: totalDueAmount,
            });

            if (totalDueMonths > 0) {
                toast.success(
                    `Synced — ${totalDueMonths} due month${totalDueMonths > 1 ? "s" : ""} auto-loaded (Rs. ${totalDueAmount.toLocaleString()})`
                );
            } else {
                toast.success("Student records synchronized — no pending monthly dues");
            }
        } catch (err) {
            toast.error("Student not found or lookup failed");
            setStudent(null);
            setPendingVouchers([]);
            setClassFeeStructures([]);
            setSelectedFees([]);
            setDuesSummary(null);
        } finally {
            setLoading(false);
        }
    };

    const fetchStudentHistory = async () => {
        if (!student || loadingHistory) return;
        setLoadingHistory(true);
        try {
            const res = await get(`/finance/student-history/${student.ID}`);
            setStudentHistory(res.data);
            setIsHistoryOpen(true);
        } catch (err) {
            toast.error("Failed to load history");
        } finally {
            setLoadingHistory(false);
        }
    };

    const handleAddFeeType = (fee) => {
        if (selectedFees.find(f => f.FeeType === fee.FeeType)) {
            return toast.info("Fee type already added");
        }
        setSelectedFees(prev => [...prev, { ...fee, months: [] }]);
    };

    const handleRemoveFeeType = (type) => {
        setSelectedFees(prev => prev.filter(f => f.FeeType !== type));
    };

    const handleMonthChange = (type, selectedMonths) => {
        setSelectedFees(prev => prev.map(f =>
            f.FeeType === type ? { ...f, months: selectedMonths || [] } : f
        ));
    };

    const isMonthlyCharge = (feeObj) => {
        if (feeObj && feeObj.IsOneTime !== undefined && feeObj.IsOneTime !== null) {
            return !Boolean(feeObj.IsOneTime);
        }
        return isMonthlyFee(feeObj?.FeeType);
    };

    const isMonthlyFee = (feeType) => {
        const lower = String(feeType || "").toLowerCase();
        return lower.includes("monthly") || lower.startsWith("course fee:");
    };

    const availableCharges = useMemo(() => {
        const paidTypeSet = new Set(
            (paidFees || []).map((pf) => String(pf.FeeType || "").toLowerCase()).filter(Boolean)
        );
        return (classFeeStructures || []).filter((fs) => {
            if (isMonthlyCharge(fs)) return true;
            return !paidTypeSet.has(String(fs.FeeType || "").toLowerCase());
        });
    }, [classFeeStructures, paidFees]);

    const calculation = useMemo(() => {
        let total = 0;
        selectedFees.forEach(f => {
            if (isMonthlyCharge(f)) {
                const count = f.months?.length || 0;
                total += parseFloat(f.Amount || 0) * count;
            } else {
                total += parseFloat(f.Amount || 0);
            }
        });
        const concession = parseFloat(student?.ConcessionValue || 0);
        const afterConcession = Math.max(0, total - concession);
        const parsedSpot = Math.max(0, parseFloat(spotDiscount || 0) || 0);
        const appliedSpot = Math.min(afterConcession, parsedSpot);
        const payable = Math.max(0, afterConcession - appliedSpot);
        return { total, concession, spotDiscount: appliedSpot, maxSpotDiscount: afterConcession, payable };
    }, [selectedFees, student, spotDiscount]);

    const handleGenerateVoucher = async () => {
        if (selectedFees.length === 0) return toast.warning("Select at least one fee type");
        if (selectedFees.some(f => isMonthlyCharge(f) && f.months.length === 0)) {
            return toast.warning("Select month(s) for Monthly Fee");
        }
        if (calculation.spotDiscount > 0 && !discountReason.trim()) {
            return toast.warning("Please enter a reason for the on-the-spot discount");
        }

        try {
            setLoading(true);
            const items = [];
            selectedFees.forEach(f => {
                if (isMonthlyCharge(f)) {
                    f.months.forEach(m => {
                        items.push({ feeType: f.FeeType, month: m.value, amount: f.Amount });
                    });
                } else {
                    items.push({ feeType: f.FeeType, month: null, amount: f.Amount });
                }
            });

            const payload = {
                studentID: student.ID,
                academicYearID: student.EnrollmentType === "course_only"
                    ? null
                    : (student.AcademicYearID || selectedYear?.value || selectedYear || null),
                totalAmount: calculation.total,
                concessionAmount: calculation.concession,
                spotDiscount: calculation.spotDiscount,
                discountReason: calculation.spotDiscount > 0 ? discountReason.trim() : null,
                payableAmount: calculation.payable,
                voucherDate: voucherDate || undefined,
                items: items
            };

            const res = await post('/finance/vouchers', payload);
            toast.success("Invoice generated successfully");

            // Clear current view
            setAdmNo("");
            setStudent(null);
            setPendingVouchers([]);
            setSelectedFees([]);
            setDuesSummary(null);
            setSpotDiscount("");
            setDiscountReason("");
            setVoucherDate(moment().format("YYYY-MM-DD"));

            // Fetch voucher for preview
            const vRes = await get(`/finance/vouchers/${res.data.voucherID}`);
            setActiveVoucher(vRes.data);
            setIsPreviewOpen(true);
        } catch (err) {
            toast.error("Failed to generate voucher");
        } finally {
            setLoading(false);
        }
    };

    const historyColumns = useMemo(() => [
        {
            Header: "Voucher #",
            accessor: "VoucherNumber",
            Cell: ({ value }) => <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">{value}</span>,
        },
        {
            Header: "Date",
            accessor: "CreatedAt",
            Cell: ({ value }) => <span className="text-xs text-slate-600 dark:text-slate-300">{moment(value).format("DD MMM YYYY")}</span>,
        },
        {
            Header: "Session",
            accessor: "AcademicYearName",
            Cell: ({ value }) => <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{value || "—"}</span>,
        },
        {
            Header: "Amount",
            accessor: "PayableAmount",
            Cell: ({ value }) => <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Rs. {parseFloat(value || 0).toLocaleString()}</span>,
        },
        {
            Header: "Status",
            accessor: "Status",
            Cell: ({ value }) => (
                <Badge
                    label={value}
                    className={value === "Paid" ? "badge-soft-success" : "badge-soft-warning"}
                />
            ),
        },
        {
            Header: "Actions",
            accessor: "ID",
            Cell: ({ row }) => (
                <button
                    type="button"
                    onClick={async () => {
                        const res = await get(`/finance/vouchers/${row.original.ID}`);
                        setActiveVoucher(res.data);
                        setIsPreviewOpen(true);
                    }}
                    title="Print Voucher"
                    className="h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-primary-600 hover:border-primary-300 hover:bg-primary-50/60 dark:hover:bg-primary-500/10 transition-colors"
                >
                    <Icon icon="ph:printer-bold" className="w-5 h-5" />
                </button>
            ),
        },
    ], []);

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:receipt-bold"
                title="Fees & Invoicing"
                description="Generate student fee vouchers and manage collection records."
            />

            {/* Cardless Filter & Student Lookup Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="w-full lg:w-[220px] shrink-0">
                    <Select
                        options={years}
                        value={selectedYear}
                        onChange={(val) => setSelectedYear(val)}
                        icon="ph:calendar-bold"
                        label="Academic Session"
                    />
                </div>
                <div className="flex-1 min-w-0 relative" ref={searchWrapRef}>
                    <Textinput
                        label="Search by GR # or student name"
                        value={admNo}
                        onChange={(e) => setAdmNo(e.target.value)}
                        onFocus={() => {
                            if (suggestions.length > 0) setSuggestionsOpen(true);
                        }}
                        onKeyDown={(e) => {
                            if (suggestionsOpen && suggestions.length > 0) {
                                if (e.key === "ArrowDown") {
                                    e.preventDefault();
                                    setActiveSuggestionIdx((prev) => (prev + 1) % suggestions.length);
                                    return;
                                }
                                if (e.key === "ArrowUp") {
                                    e.preventDefault();
                                    setActiveSuggestionIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
                                    return;
                                }
                                if (e.key === "Escape") {
                                    setSuggestionsOpen(false);
                                    return;
                                }
                                if (e.key === "Enter" && activeSuggestionIdx >= 0) {
                                    e.preventDefault();
                                    const picked = suggestions[activeSuggestionIdx];
                                    const grVal = String(picked.AdmissionNumber || picked.ID);
                                    skipNextSuggestRef.current = true;
                                    setAdmNo(grVal);
                                    setSuggestionsOpen(false);
                                    handleSearchStudent(grVal);
                                    return;
                                }
                            }
                            if (e.key === "Enter" && !loading) {
                                e.preventDefault();
                                handleSearchStudent();
                            }
                        }}
                        icon="ph:identification-card-bold"
                    />

                    {suggestionsOpen && suggestions.length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden max-h-72 overflow-y-auto">
                            {suggestions.map((item, idx) => {
                                const grVal = String(item.AdmissionNumber || item.ID);
                                const fullName = `${item.FirstName || ""} ${item.LastName || ""}`.trim();
                                const isActive = idx === activeSuggestionIdx;
                                return (
                                    <button
                                        key={item.ID}
                                        type="button"
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            skipNextSuggestRef.current = true;
                                            setAdmNo(grVal);
                                            setSuggestionsOpen(false);
                                            handleSearchStudent(grVal);
                                        }}
                                        className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 border-b last:border-b-0 border-slate-100 dark:border-slate-800 transition-colors ${
                                            isActive
                                                ? "bg-primary-50 dark:bg-primary-500/15"
                                                : "hover:bg-slate-50 dark:hover:bg-slate-800/70"
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <img
                                                src={item.Photo || BlankProfile}
                                                alt={fullName}
                                                className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                                            />
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                                                    {fullName}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                                    {item.FatherName ? `Father: ${item.FatherName}` : "—"}
                                                    {item.ClassName ? ` · ${item.ClassName}` : " · Course Only"}
                                                </div>
                                            </div>
                                        </div>
                                        <span className="text-xs font-semibold text-primary-600 dark:text-primary-400 whitespace-nowrap shrink-0">
                                            GR # {grVal}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                    <Button
                        text={loading ? "Syncing..." : "Sync"}
                        isLoading={loading}
                        className="btn-primary h-[48px] pl-5 pr-5 whitespace-nowrap w-full sm:w-auto justify-center"
                        onClick={() => handleSearchStudent()}
                        disabled={loading || loadingHistory}
                        icon="ph:magnifying-glass-bold"
                    />
                    <Button
                        text={loadingHistory ? "Loading..." : "Account Ledger"}
                        isLoading={loadingHistory}
                        loadingClass="text-slate-600"
                        className="btn-light h-[48px] pl-4 pr-4 whitespace-nowrap border-dashed w-full sm:w-auto justify-center"
                        onClick={fetchStudentHistory}
                        icon="ph:book-bold"
                        disabled={!student || loading || loadingHistory}
                    />
                </div>
            </div>

            {/* Quick Voucher Number Lookup Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="w-full sm:max-w-sm">
                    <Textinput
                        label="Search Voucher by Number"
                        placeholder="e.g. VCH-2026-000015"
                        value={voucherSearch}
                        onChange={(e) => setVoucherSearch(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !searchingVoucher) {
                                e.preventDefault();
                                handleSearchVoucher();
                            }
                        }}
                        icon="ph:receipt-bold"
                    />
                </div>
                <Button
                    text={searchingVoucher ? "Searching..." : "Find Voucher"}
                    isLoading={searchingVoucher}
                    className="btn-light h-[48px] pl-4 pr-4 whitespace-nowrap w-full sm:w-auto justify-center shrink-0"
                    icon="ph:magnifying-glass-bold"
                    onClick={handleSearchVoucher}
                    disabled={searchingVoucher || !voucherSearch.trim()}
                />
            </div>

            {/* Pending Vouchers Queue for Searched Student (Accountant Review) */}
            {student && pendingVouchers.length > 0 && (
                <div className="rounded-2xl border border-amber-300/80 dark:border-amber-500/40 bg-white dark:bg-[#111111] overflow-hidden shadow-sm">
                    <div className="px-4 py-3 bg-amber-50/90 dark:bg-amber-500/10 border-b border-amber-200/80 dark:border-amber-500/30 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <Icon icon="ph:clock-countdown-duotone" className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                            <div>
                                <div className="text-sm font-bold text-amber-950 dark:text-amber-200">
                                    Pending Vouchers — Accountant Review ({pendingVouchers.length})
                                </div>
                                <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mb-0">
                                    Review pending fee vouchers for this student to preview, verify payment, or cancel.
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => fetchPendingVouchers(student.ID)}
                            disabled={loadingPending}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/15 transition-colors"
                        >
                            <Icon icon="ph:arrows-clockwise-bold" className={`w-3.5 h-3.5 ${loadingPending ? "animate-spin" : ""}`} />
                            <span>Refresh</span>
                        </button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800 text-left">
                            <thead className="bg-slate-50/80 dark:bg-slate-900/40">
                                <tr>
                                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Voucher #</th>
                                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Student</th>
                                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Date</th>
                                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-right">Payable</th>
                                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-right">Review Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                {pendingVouchers.map((pv) => {
                                    const fullName = `${pv.FirstName || ""} ${pv.LastName || ""}`.trim();
                                    const isBusy = updatingVoucherId === pv.ID;
                                    return (
                                        <tr key={pv.ID} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                                                    {pv.VoucherNumber}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                    {fullName}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    GR #: {pv.AdmissionNumber || pv.StudentID}
                                                    {pv.FatherName ? ` · ${pv.FatherName}` : ""}
                                                    {pv.ClassName ? ` · ${pv.ClassName}` : ""}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                                                {pv.CreatedAt ? moment(pv.CreatedAt).format("DD MMM YYYY") : "—"}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                                                Rs. {parseFloat(pv.PayableAmount || 0).toLocaleString()}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={async () => {
                                                            try {
                                                                const res = await get(`/finance/vouchers/${pv.ID}`);
                                                                setActiveVoucher(res.data);
                                                                setIsPreviewOpen(true);
                                                            } catch {
                                                                toast.error("Failed to load voucher preview");
                                                            }
                                                        }}
                                                        title="Preview / Print Voucher"
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-primary-400 hover:text-primary-600 transition-colors"
                                                    >
                                                        <Icon icon="ph:printer-bold" className="w-3.5 h-3.5" />
                                                        <span>View</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => handleUpdatePendingStatus(pv, "Paid")}
                                                        title="Verify & Mark Paid"
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors disabled:opacity-50"
                                                    >
                                                        <Icon icon="ph:check-circle-bold" className="w-3.5 h-3.5" />
                                                        <span>{isBusy ? "Updating..." : "Mark Paid"}</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => handleUpdatePendingStatus(pv, "Cancelled")}
                                                        title="Cancel Voucher"
                                                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                                                    >
                                                        <Icon icon="ph:x-bold" className="w-3.5 h-3.5" />
                                                    </button>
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

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start lg:items-stretch">
                {/* INVOICE GENERATOR */}
                <div className="lg:col-span-8 flex flex-col">
                    <Card
                        title="Voucher Generator"
                        className="border dark:border-[#2f3336] flex-1"
                        headerslot={
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                    Voucher Date
                                </span>
                                <input
                                    type="date"
                                    value={voucherDate}
                                    max={moment().format("YYYY-MM-DD")}
                                    onChange={(e) => setVoucherDate(e.target.value)}
                                    className="text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#16181c] border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 outline-none focus:border-primary-500 transition-colors"
                                    title="Select voucher date (supports back-dating)"
                                />
                            </div>
                        }
                    >
                        {student ? (
                            <div className="space-y-5 animate-fade-in">
                                {/* Student Quick Info */}
                                <div className="bg-slate-50/80 dark:bg-slate-800/30 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700/50 flex flex-wrap gap-4 items-center justify-between">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary-500/15 to-secondary-500/15 flex items-center justify-center text-primary-600 dark:text-primary-400 shrink-0">
                                            <Icon icon="ph:student-duotone" className="w-5 h-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate mb-0">
                                                    {student.FirstName} {student.LastName}
                                                </h4>
                                                <span
                                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${student.EnrollmentType === "both"
                                                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                                                        : student.EnrollmentType === "course_only"
                                                            ? "bg-primary-500/10 text-primary-600 dark:text-primary-400"
                                                            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                                        }`}
                                                >
                                                    {student.EnrollmentType === "both"
                                                        ? "Regular + Course"
                                                        : student.EnrollmentType === "course_only"
                                                            ? "Course Only"
                                                            : "Regular Class"}
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 mt-0.5">
                                                {student.EnrollmentType === "course_only"
                                                    ? (student.CourseSummary || "No courses enrolled")
                                                    : student.EnrollmentType === "both"
                                                        ? `${student.ClassName}${student.AcademicYearName ? ` • ${student.AcademicYearName}` : ""}${student.CourseSummary ? ` • ${student.CourseSummary}` : ""}`
                                                        : `${student.ClassName || "—"}${student.AcademicYearName ? ` • ${student.AcademicYearName}` : ""}`}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-5 border-l border-slate-200 dark:border-slate-700/60 pl-4">
                                        {student.AdmissionDate && (
                                            <div>
                                                <div className="text-xs text-slate-400">Admitted</div>
                                                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                                    {moment(student.AdmissionDate).format("DD MMM YYYY")}
                                                </div>
                                            </div>
                                        )}
                                        <div className={student.AdmissionDate ? "pl-4 border-l border-slate-200 dark:border-slate-700/60" : ""}>
                                            <div className="text-xs text-slate-400">Auto Dues</div>
                                            <div className={`text-sm font-semibold whitespace-nowrap ${duesSummary?.totalAmount > 0 ? "text-danger-600 dark:text-danger-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                                                {duesSummary?.totalAmount > 0
                                                    ? `Rs. ${duesSummary.totalAmount.toLocaleString()}`
                                                    : "Clear"}
                                            </div>
                                        </div>
                                        <div className="pl-4 border-l border-slate-200 dark:border-slate-700/60">
                                            <div className="text-xs text-slate-400">Concession</div>
                                            <div className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                                                Rs. {parseFloat(student.ConcessionValue || 0).toLocaleString()}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Fee Type Selection */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <h5 className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-0">
                                                <Icon icon="ph:plus-circle-bold" className="text-emerald-500 w-4 h-4" />
                                                Available Charges
                                            </h5>
                                            <span className="text-xs text-slate-400">{availableCharges.length} items</span>
                                        </div>
                                        <div className="grid grid-cols-1 gap-2 max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
                                            {availableCharges.map((fs) => {
                                                const isAdded = selectedFees.some((f) => f.FeeType === fs.FeeType);
                                                return (
                                                    <button
                                                        key={fs.ID}
                                                        type="button"
                                                        onClick={() => handleAddFeeType(fs)}
                                                        className={`flex items-center justify-between p-3 rounded-xl border transition-all text-left group ${isAdded
                                                            ? "border-primary-300 bg-primary-50/50 dark:bg-primary-500/10 dark:border-primary-500/40"
                                                            : "border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#111111] hover:border-primary-400"
                                                            }`}
                                                    >
                                                        <div className="flex items-center gap-2.5 min-w-0">
                                                            <div
                                                                className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${isAdded
                                                                    ? "bg-primary-500 text-white"
                                                                    : "bg-slate-100 dark:bg-slate-800 text-slate-400 group-hover:text-primary-600"
                                                                    }`}
                                                            >
                                                                <Icon icon={isAdded ? "ph:check-bold" : "ph:plus-bold"} className="w-3.5 h-3.5" />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                                                                        {fs.source === "course" || fs.source === "course_fee" ? fs.courseTitle : fs.FeeType}
                                                                    </span>
                                                                    {fs.source === "course_fee" ? (
                                                                        <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                                                                            Batch
                                                                        </span>
                                                                    ) : fs.source === "course" ? (
                                                                        <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-300">
                                                                            Course
                                                                        </span>
                                                                    ) : (
                                                                        <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                                            Class
                                                                        </span>
                                                                    )}
                                                                    {Boolean(fs.IsOneTime) && (
                                                                        <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                                                                            One-Time
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="text-xs text-slate-400">
                                                                    {isAdded
                                                                        ? "Added to voucher"
                                                                        : Boolean(fs.IsOneTime) && fs.SubmissionTill
                                                                            ? `Submit till ${moment(fs.SubmissionTill).format("DD MMM YYYY")}`
                                                                            : (fs.source === "course" || fs.source === "course_fee") && fs.batchStartDate
                                                                                ? `${fs.batchName ? `${fs.batchName} · ` : ""}${moment(fs.batchStartDate).format("DD MMM YYYY")}${fs.batchEndDate ? ` – ${moment(fs.batchEndDate).format("DD MMM YYYY")}` : ""}`
                                                                                : "Click to add"}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap ml-2">
                                                            Rs. {parseFloat(fs.Amount || 0).toLocaleString()}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                            {availableCharges.length === 0 && (
                                                <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                                                    {classFeeStructures.length > 0
                                                        ? "All one-time charges have already been paid."
                                                        : student.EnrollmentType === "course_only"
                                                            ? "No enrolled courses found for this student. Set course fees under Fee Setup → Course Fees."
                                                            : "No fee structures found for this class."}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <h5 className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-0">
                                                <Icon icon="ph:list-checks-bold" className="text-primary-500 w-4 h-4" />
                                                Selected Charges
                                            </h5>
                                            <span className="text-xs text-slate-400">{selectedFees.length} selected</span>
                                        </div>
                                        <div className="space-y-2.5">
                                            {selectedFees.length === 0 && (
                                                <div className="py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center text-slate-400">
                                                    <Icon icon="ph:receipt-duotone" className="w-9 h-9 opacity-40" />
                                                    <p className="text-xs mt-2 mb-0">Select charges from the left to build voucher</p>
                                                </div>
                                            )}
                                            {selectedFees.map((f) => {
                                                const monthly = isMonthlyCharge(f);
                                                return (
                                                    <div key={f.FeeType} className="bg-white dark:bg-[#111111] rounded-xl border border-slate-200/80 dark:border-slate-700/70 p-3 space-y-2.5">
                                                        <div className="flex justify-between items-start gap-2">
                                                            <div>
                                                                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{f.FeeType}</div>
                                                                {f.batchName && (
                                                                    <div className="text-xs text-slate-500 dark:text-slate-400">
                                                                        {f.batchName}
                                                                        {f.batchStartDate && (
                                                                            <span className="text-slate-400">
                                                                                {" · "}
                                                                                {moment(f.batchStartDate).format("DD MMM YYYY")}
                                                                                {f.batchEndDate ? ` – ${moment(f.batchEndDate).format("DD MMM YYYY")}` : ""}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )}
                                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                                    {monthly ? (
                                                                        <>
                                                                            Rs. {parseFloat(f.Amount || 0).toLocaleString()} / month
                                                                            {f.months.length > 0 && (
                                                                                <span className="ml-2 font-semibold text-primary-600 dark:text-primary-400">
                                                                                    • Subtotal: Rs. {(f.Amount * f.months.length).toLocaleString()}
                                                                                </span>
                                                                            )}
                                                                        </>
                                                                    ) : (
                                                                        <>Rs. {parseFloat(f.Amount || 0).toLocaleString()} • One-time charge</>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveFeeType(f.FeeType)}
                                                                className="p-1 rounded-lg text-slate-400 hover:text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-500/10 transition-colors"
                                                                title="Remove charge"
                                                            >
                                                                <Icon icon="ph:trash-bold" className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                        {monthly && (
                                                            <Select
                                                                label="Select Month(s)"
                                                                isMulti
                                                                options={getSelectableMonthsForCharge(f)}
                                                                value={f.months}
                                                                onChange={(m) => handleMonthChange(f.FeeType, m)}
                                                                className="text-xs"
                                                                icon="ph:calendar-bold"
                                                            />
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="py-20 text-center">
                                <Icon icon="ph:user-focus-duotone" className="w-14 h-14 mx-auto mb-3 text-slate-400 opacity-70" />
                                <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-1">
                                    No Student Loaded
                                </h4>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                                    Enter an admission number above and click Sync to generate a fee voucher.
                                </p>
                            </div>
                        )}
                    </Card>
                </div>

                {/* SUMMARY & ACTIONS */}
                <div className="lg:col-span-4 flex flex-col">
                    <Card
                        title="Payment Summary"
                        className="border dark:border-[#2f3336] flex-1 flex flex-col"
                        bodyClass="p-4 flex-1 flex flex-col justify-between gap-5"
                    >
                        <div className="space-y-4">
                            {/* Breakdown Section */}
                            {selectedFees.length > 0 && (
                                <div className="space-y-2.5 pb-3.5 border-b border-slate-100 dark:border-slate-800">
                                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                                        <span>Fee Breakdown</span>
                                        <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full text-slate-600 dark:text-slate-300">
                                            {selectedFees.length} {selectedFees.length === 1 ? "item" : "items"}
                                        </span>
                                    </div>
                                    {selectedFees.map((f) => {
                                        const monthly = isMonthlyCharge(f);
                                        const itemTotal = monthly ? parseFloat(f.Amount || 0) * f.months.length : parseFloat(f.Amount || 0);
                                        return (
                                            <div key={f.FeeType} className="flex justify-between items-start gap-3">
                                                <div className="min-w-0 flex-1">
                                                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                                                        {f.FeeType}
                                                    </div>
                                                    <div className="text-xs text-slate-400 truncate">
                                                        {monthly
                                                            ? f.months.length > 0
                                                                ? f.months.map(m => m.label).join(", ")
                                                                : "No months selected"
                                                            : "One-time charge"}
                                                    </div>
                                                </div>
                                                <div className="text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                                    Rs. {itemTotal.toLocaleString()}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="space-y-2.5">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-slate-500 dark:text-slate-400">Gross Total</span>
                                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                                        Rs. {calculation.total.toLocaleString()}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-slate-500 dark:text-slate-400">Fee Concession</span>
                                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                        - Rs. {calculation.concession.toLocaleString()}
                                    </span>
                                </div>

                                {/* On-the-Spot Discount (Voucher-only) */}
                                {student && selectedFees.length > 0 && (
                                    <div className="pt-2.5 mt-1 border-t border-dashed border-slate-200 dark:border-slate-800 space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                                                <Icon icon="ph:tag-bold" className="w-3.5 h-3.5 text-amber-500" />
                                                On-the-Spot Discount
                                            </span>
                                            {calculation.spotDiscount > 0 && (
                                                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                                    - Rs. {calculation.spotDiscount.toLocaleString()}
                                                </span>
                                            )}
                                        </div>
                                        <Textinput
                                            type="number"
                                            min="0"
                                            max={calculation.maxSpotDiscount}
                                            label="Discount Amount (Rs.)"
                                            placeholder="0"
                                            value={spotDiscount}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                if (val === "") {
                                                    setSpotDiscount("");
                                                    return;
                                                }
                                                const num = Math.max(0, parseFloat(val) || 0);
                                                setSpotDiscount(String(Math.min(calculation.maxSpotDiscount, num)));
                                            }}
                                            icon="ph:currency-circle-dollar-bold"
                                        />
                                        {calculation.spotDiscount > 0 && (
                                            <Textinput
                                                label="Discount Reason *"
                                                placeholder="e.g. Paid Rs. 1,300 on request"
                                                value={discountReason}
                                                onChange={(e) => setDiscountReason(e.target.value)}
                                                icon="ph:note-pencil-bold"
                                                required
                                            />
                                        )}
                                    </div>
                                )}

                                <div className="pt-3 mt-1 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center">
                                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">Net Payable</span>
                                    <span className="text-xl font-bold text-primary-600 dark:text-primary-400">
                                        Rs. {calculation.payable.toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <Button
                            text={loading ? "Generating..." : "Finalize & Issue Voucher"}
                            className="btn-primary w-full"
                            disabled={loading || !student || selectedFees.length === 0}
                            onClick={handleGenerateVoucher}
                            icon="ph:paper-plane-tilt-bold"
                        />
                    </Card>
                </div>
            </div>

            {/* VOUCHER HISTORY MODAL */}
            <Modal
                title="Student Voucher History"
                activeModal={isHistoryOpen}
                onClose={() => setIsHistoryOpen(false)}
                className="max-w-5xl"
            >
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="text-sm text-slate-500 dark:text-slate-400">
                            {student && (
                                <>
                                    Showing vouchers for{" "}
                                    <strong className="font-semibold text-slate-800 dark:text-slate-100">
                                        {student.FirstName} {student.LastName}
                                    </strong>{" "}
                                    (GR #{student.AdmissionNumber})
                                </>
                            )}
                        </div>
                        <Button
                            text="Print Student Ledger"
                            icon="ph:printer-bold"
                            className="btn-primary h-10 px-4 whitespace-nowrap"
                            disabled={studentHistory.length === 0}
                            onClick={() => setIsLedgerPrintOpen(true)}
                        />
                    </div>
                    <div className="border border-slate-200/80 dark:border-[#2f3336] rounded-2xl overflow-hidden">
                        <DataTable
                            columns={historyColumns}
                            data={studentHistory}
                            pageSize={10}
                        />
                    </div>
                </div>
            </Modal>

            {/* SINGLE STUDENT LEDGER PRINT VIEWER */}
            {isLedgerPrintOpen && student && (
                <ReportViewer
                    title={`Student Ledger — ${student.FirstName} ${student.LastName}`}
                    onClose={() => setIsLedgerPrintOpen(false)}
                >
                    {(() => {
                        const totalBilled = studentHistory.reduce((s, v) => s + parseFloat(v.PayableAmount || 0), 0);
                        const totalPaid = studentHistory
                            .filter((v) => v.Status === "Paid")
                            .reduce((s, v) => s + parseFloat(v.PayableAmount || 0), 0);
                        const balanceDue = Math.max(0, totalBilled - totalPaid);
                        const printedOn = moment().format("DD MMM YYYY - hh:mm A");
                        return (
                            <div className="printable-paper bg-white w-[210mm] min-w-[210mm] min-h-[297mm] text-slate-900 mx-auto border border-slate-200 print:border-0 flex flex-col justify-between overflow-hidden">
                                <div>
                                    <div className="h-2 w-full bg-gradient-to-r from-primary-600 via-indigo-600 to-secondary-500" />
                                    <ReportHeader className="px-8" />

                                    <div className="px-8 py-5 space-y-5">
                                        <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-slate-200">
                                            <h2 className="text-lg font-bold text-slate-900 mb-0">Student Fee Ledger</h2>
                                            <span className="text-xs text-slate-500">Generated: {printedOn}</span>
                                        </div>

                                        {/* Student Identity */}
                                        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                                            <div className="flex items-center gap-4">
                                                <img
                                                    src={student.Photo || BlankProfile}
                                                    alt={`${student.FirstName} ${student.LastName}`}
                                                    crossOrigin="anonymous"
                                                    className="h-16 w-14 rounded-lg object-cover ring-1 ring-slate-200 bg-slate-50 shrink-0"
                                                />
                                                <div>
                                                    <div className="text-base font-bold text-slate-900">
                                                        {student.FirstName} {student.LastName}
                                                    </div>
                                                    <div className="text-xs text-slate-500 mt-0.5">
                                                        GR #: <strong className="text-slate-800">{student.AdmissionNumber}</strong>
                                                        {student.ClassName ? ` • ${student.ClassName}` : ""}
                                                        {student.AcademicYearName ? ` • ${student.AcademicYearName}` : ""}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-6 text-right">
                                                <div>
                                                    <div className="text-[11px] text-slate-400">Total Billed</div>
                                                    <div className="text-sm font-bold text-slate-900">Rs. {totalBilled.toLocaleString()}</div>
                                                </div>
                                                <div>
                                                    <div className="text-[11px] text-slate-400">Total Paid</div>
                                                    <div className="text-sm font-bold text-emerald-600">Rs. {totalPaid.toLocaleString()}</div>
                                                </div>
                                                <div>
                                                    <div className="text-[11px] text-slate-400">Balance Due</div>
                                                    <div className={`text-sm font-bold ${balanceDue > 0 ? "text-rose-600" : "text-slate-800"}`}>
                                                        Rs. {balanceDue.toLocaleString()}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Voucher Ledger Table */}
                                        <table className="w-full text-left border-collapse border border-slate-300 text-xs">
                                            <thead>
                                                <tr className="bg-slate-50 border-b border-slate-300">
                                                    <th className="px-3 py-2 border border-slate-300 font-semibold text-slate-700">Date</th>
                                                    <th className="px-3 py-2 border border-slate-300 font-semibold text-slate-700">Voucher #</th>
                                                    <th className="px-3 py-2 border border-slate-300 font-semibold text-slate-700">Session</th>
                                                    <th className="px-3 py-2 border border-slate-300 font-semibold text-slate-700 text-right">Amount (Rs.)</th>
                                                    <th className="px-3 py-2 border border-slate-300 font-semibold text-slate-700 text-center">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {studentHistory.map((v) => (
                                                    <tr key={v.ID} className="border-b border-slate-200">
                                                        <td className="px-3 py-2 border border-slate-300 whitespace-nowrap">
                                                            {moment(v.CreatedAt).format("DD MMM YYYY")}
                                                        </td>
                                                        <td className="px-3 py-2 border border-slate-300 font-semibold text-slate-900">
                                                            {v.VoucherNumber}
                                                        </td>
                                                        <td className="px-3 py-2 border border-slate-300 text-slate-600">
                                                            {v.AcademicYearName || "—"}
                                                        </td>
                                                        <td className="px-3 py-2 border border-slate-300 text-right font-semibold text-slate-900">
                                                            Rs. {parseFloat(v.PayableAmount || 0).toLocaleString()}
                                                        </td>
                                                        <td className="px-3 py-2 border border-slate-300 text-center font-semibold">
                                                            <span className={v.Status === "Paid" ? "text-emerald-700" : "text-amber-700"}>
                                                                {v.Status}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div className="px-8 pb-6 pt-3 text-center text-[11px] text-slate-400">
                                    Computer-generated student fee ledger
                                </div>
                            </div>
                        );
                    })()}
                </ReportViewer>
            )}

            {/* VOUCHER PREVIEW REPORT VIEWER */}
            {isPreviewOpen && activeVoucher && (
                <ReportViewer
                    title={`Official Invoice #${activeVoucher.VoucherNumber}`}
                    onClose={() => setIsPreviewOpen(false)}
                >
                    <FeeVoucher voucher={activeVoucher} copyTitle="Student Copy" />
                </ReportViewer>
            )}
        </div>
    );
};

export default Invoices;
