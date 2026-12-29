import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { get, post } from "@/lib/apiClient";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import DataTable from "@/components/ui/DataTable";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import SkeletonTable from "@/components/skeleton/Table";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "react-toastify";
import moment from "moment";
import ReportViewer from "@/components/ui/ReportViewer";
import SalaryReceipt from "./SalaryReceipt";

const Payroll = () => {
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [payingId, setPayingId] = useState(null);
    const [staffList, setStaffList] = useState([]);
    const [selectedPeriod, setSelectedPeriod] = useState(moment().format('YYYY-MM'));
    const fetchSeqRef = useRef(0);

    // For Receipt Preview
    const [isReceiptOpen, setIsReceiptOpen] = useState(false);
    const [activeReceipt, setActiveReceipt] = useState(null);

    const [selectedYear, selectedMonth] = selectedPeriod.split('-');
    const monthName = moment(selectedPeriod, 'YYYY-MM').format('MMMM');
    const monthDays = moment(selectedPeriod, 'YYYY-MM').daysInMonth();

    const fetchStaffData = useCallback(async () => {
        const reqSeq = ++fetchSeqRef.current;
        try {
            setLoading(true);
            setStaffList([]);
            const res = await get(`/payroll/staff?month=${monthName}&year=${selectedYear}`);
            if (reqSeq !== fetchSeqRef.current) return;
            const data = res.data || [];

            const initialized = data.map(s => {
                const basic = parseFloat(s.BasicSalary) || 0;
                const scheduledDays = parseInt(s.ScheduledDays || s.attendance?.ScheduledDays || monthDays, 10) || monthDays;
                const pres = parseInt(s.attendance?.Present || 0, 10);
                const late = parseInt(s.attendance?.Late || 0, 10);
                const half = parseInt(s.attendance?.HalfDay || 0, 10);
                const holiday = parseInt(s.HolidayDays || s.attendance?.Holiday || 0, 10);

                const effectivePaid = Math.min(scheduledDays, pres + late + half * 0.5 + holiday);
                const isPaid = s.Status === 'Paid';
                const hasSavedAttSalary =
                    isPaid &&
                    s.SavedAttendanceSalary !== null &&
                    s.SavedAttendanceSalary !== undefined;
                const attendanceSalary = hasSavedAttSalary
                    ? parseFloat(s.SavedAttendanceSalary) || 0
                    : s.CalculatedAttendanceSalary !== undefined
                        ? parseFloat(s.CalculatedAttendanceSalary) || 0
                        : scheduledDays > 0
                            ? Math.round((basic / scheduledDays) * effectivePaid)
                            : 0;

                return {
                    ...s,
                    BasicSalary: basic,
                    ScheduledDays: scheduledDays,
                    HolidayDays: holiday,
                    EffectivePaidDays: effectivePaid,
                    AttendanceSalary: attendanceSalary,
                };
            });
            setStaffList(initialized);
        } catch (err) {
            if (reqSeq !== fetchSeqRef.current) return;
            console.error("Staff attendance load error:", err);
            toast.error("Failed to load payroll data");
        } finally {
            if (reqSeq === fetchSeqRef.current) {
                setLoading(false);
            }
        }
    }, [selectedPeriod, monthName, selectedYear, monthDays]);

    useEffect(() => {
        fetchStaffData();
    }, [fetchStaffData]);

    const handleAdjustmentChange = useCallback((staffId, field, value) => {
        setStaffList(prev => prev.map(s => {
            if (s.ID === staffId) {
                return { ...s, [field]: parseFloat(value) || 0 };
            }
            return s;
        }));
    }, []);

    const handleSavePayroll = async () => {
        if (loading || staffList.length === 0) return;
        try {
            setActionLoading(true);
            const payrollData = staffList.map(s => ({
                StaffID: s.ID,
                BasicSalary: s.BasicSalary,
                PresentDays: s.attendance.Present,
                AbsentDays: s.attendance.Absent,
                LateDays: s.attendance.Late,
                HalfDays: s.attendance.HalfDay,
                AttendanceSalary: s.AttendanceSalary,
                Bonus: s.Bonus,
                Deductions: s.Deductions,
                NetSalary: s.AttendanceSalary + s.Bonus - s.Deductions,
            }));

            await post('/payroll/generate', { month: monthName, year: selectedYear, payrollData });
            toast.success("Payroll records saved");
            await fetchStaffData();
        } catch (err) {
            toast.error("Save failed");
        } finally {
            setActionLoading(false);
        }
    };

    const handleDisburse = async (id) => {
        try {
            setPayingId(id);
            // First Save then Pay
            await handleSavePayroll();

            // Find the specific record in staffList to get its PayrollID
            const staff = staffList.find(s => s.ID === id);

            // We need to fetch again or use the returned ID if we changed the backend to return it.
            // But fetchStaffData is called in handleSavePayroll.
            // To be safe, we'll fetch again manually if needed, but fetchStaffData already does it.
            // Let's re-find after fetch
            const res = await get(`/payroll/staff?month=${monthName}&year=${selectedYear}`);
            const updatedStaff = res.data.find(s => s.ID === id);

            if (!updatedStaff?.PayrollID) {
                throw new Error("Could not find payroll ID after saving. Please try again.");
            }

            await post('/payroll/pay', { payrollID: updatedStaff.PayrollID });
            toast.success("Salary disbursed & notifications sent");
            fetchStaffData();
        } catch (err) {
            console.error(err);
            toast.error("Payment failed: " + (err.response?.data || err.message));
        } finally {
            setPayingId(null);
        }
    };

    const handleBulkDisburse = async () => {
        const toPay = staffList.filter(s => s.Status !== 'Paid' && s.PayrollID);
        if (toPay.length === 0) return toast.info("No saved records ready for disbursement");

        const totalCalculated = toPay.reduce((acc, s) => acc + (parseFloat(s.SavedNetSalary) || (s.AttendanceSalary + s.Bonus - s.Deductions)), 0);

        if (!window.confirm(`Confirm Bulk Disbursement?\n\nTotal staff to pay: ${toPay.length}\nTotal Outlay: Rs. ${totalCalculated.toLocaleString()}\n\nThis will send SMS and Email alerts to all recipients. Proceed?`)) return;

        try {
            setActionLoading(true);
            await post('/payroll/bulk-pay', { payrollIDs: toPay.map(s => s.PayrollID) });
            toast.success("Bulk disbursement completed");
            fetchStaffData();
        } catch (err) {
            toast.error("Bulk payment failed");
        } finally {
            setActionLoading(false);
        }
    };

    const openReceipt = (record) => {
        const isPaid = record.Status === 'Paid';
        const hasSavedSnapshot =
            isPaid &&
            record.SavedAttendanceSalary !== null &&
            record.SavedAttendanceSalary !== undefined;
        const receiptAttendanceSalary = hasSavedSnapshot
            ? parseFloat(record.SavedAttendanceSalary) || 0
            : record.AttendanceSalary;
        const receiptNetSalary = isPaid
            ? parseFloat(record.SavedNetSalary) || 0
            : (record.AttendanceSalary + record.Bonus - record.Deductions);

        // Build receipt data from staff record (always consistent between Gross & Net)
        const receiptData = {
            ...record,
            Month: monthName,
            Year: selectedYear,
            AttendanceSalary: receiptAttendanceSalary,
            NetSalary: receiptNetSalary,
            PresentDays: record.attendance.Present,
            LateDays: record.attendance.Late,
            HalfDays: record.attendance.HalfDay,
            AbsentDays: record.attendance.Absent,
            HolidayDays: record.HolidayDays || record.attendance.Holiday || 0,
            ScheduledDays: record.ScheduledDays || record.attendance.ScheduledDays || monthDays,
            EffectivePaidDays: record.EffectivePaidDays || record.attendance.EffectivePaidDays || 0,
        };
        setActiveReceipt(receiptData);
        setIsReceiptOpen(true);
    };

    const columns = useMemo(() => [
        {
            Header: "Staff Detail",
            accessor: "FirstName",
            Cell: ({ row }) => (
                <div className="flex items-center gap-3 min-w-[180px]">
                    <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                        {row.original.Photo ? (
                            <img
                                src={row.original.Photo}
                                alt={`${row.original.FirstName} ${row.original.LastName}`}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <Icon icon="ph:user-bold" className="w-4 h-4" />
                        )}
                    </div>
                    <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-slate-800 dark:text-slate-100 text-sm truncate">
                            {row.original.FirstName} {row.original.LastName}
                        </span>
                        <span className="text-xs text-primary-500 truncate">
                            {row.original.Designation || row.original.Role}
                        </span>
                    </div>
                </div>
            )
        },
        {
            Header: "Base Pay",
            accessor: "BasicSalary",
            Cell: ({ value }) => <span className="font-bold text-xs">Rs. {value.toLocaleString()}</span>
        },
        {
            Header: "Attendance Summary",
            accessor: "attendance",
            Cell: ({ value }) => {
                const scheduled = value.ScheduledDays || monthDays;
                const holiday = value.Holiday || 0;
                const effective = value.EffectivePaidDays !== undefined
                    ? value.EffectivePaidDays
                    : Math.min(scheduled, value.Present + value.Late + (value.HalfDay * 0.5) + holiday);
                const percentage = scheduled > 0 ? Math.min(100, Math.round((effective / scheduled) * 100)) : 0;
                const presentPct = scheduled > 0 ? (value.Present / scheduled) * 100 : 0;
                const holidayPct = scheduled > 0 ? (holiday / scheduled) * 100 : 0;
                const latePct = scheduled > 0 ? (value.Late / scheduled) * 100 : 0;
                const halfPct = scheduled > 0 ? ((value.HalfDay * 0.5) / scheduled) * 100 : 0;
                const absentPct = scheduled > 0 ? (value.Absent / scheduled) * 100 : 0;

                return (
                    <div className="min-w-[215px] py-1">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                {effective} <span className="font-normal text-slate-400">/ {scheduled} sched. days</span>
                            </span>
                            <span
                                className={`text-xs font-bold ${
                                    percentage >= 90
                                        ? "text-emerald-600 dark:text-emerald-400"
                                        : percentage >= 75
                                            ? "text-amber-600 dark:text-amber-400"
                                            : "text-rose-600 dark:text-rose-400"
                                }`}
                            >
                                {percentage}%
                            </span>
                        </div>
                        {/* Segmented Progress Bar */}
                        <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex mb-2">
                            {presentPct > 0 && (
                                <div className="h-full bg-emerald-500" style={{ width: `${presentPct}%` }} title={`Present: ${value.Present}`} />
                            )}
                            {holidayPct > 0 && (
                                <div className="h-full bg-sky-400" style={{ width: `${holidayPct}%` }} title={`Paid Holidays: ${holiday}`} />
                            )}
                            {latePct > 0 && (
                                <div className="h-full bg-amber-400" style={{ width: `${latePct}%` }} title={`Late: ${value.Late}`} />
                            )}
                            {halfPct > 0 && (
                                <div className="h-full bg-violet-500" style={{ width: `${halfPct}%` }} title={`Half Day: ${value.HalfDay}`} />
                            )}
                            {absentPct > 0 && (
                                <div className="h-full bg-rose-500" style={{ width: `${absentPct}%` }} title={`Absent: ${value.Absent}`} />
                            )}
                        </div>
                        {/* Clean Readable Breakdown */}
                        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                            <div className="flex items-center justify-between gap-1">
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                    Present
                                </span>
                                <span className="font-semibold text-slate-800 dark:text-slate-100">{value.Present}</span>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                    Absent
                                </span>
                                <span className="font-semibold text-slate-800 dark:text-slate-100">{value.Absent}</span>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                                    Late
                                </span>
                                <span className="font-semibold text-slate-800 dark:text-slate-100">{value.Late}</span>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
                                    Half Day
                                </span>
                                <span className="font-semibold text-slate-800 dark:text-slate-100">{value.HalfDay}</span>
                            </div>
                            {holiday > 0 && (
                                <div className="col-span-2 flex items-center justify-between gap-1 pt-0.5 border-t border-slate-100 dark:border-slate-800 mt-0.5">
                                    <span className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                                        <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
                                        Paid Holidays
                                    </span>
                                    <span className="font-semibold text-sky-700 dark:text-sky-300">{holiday}</span>
                                </div>
                            )}
                        </div>
                    </div>
                );
            }
        },
        {
            Header: "Pro-rated",
            accessor: "AttendanceSalary",
            Cell: ({ value }) => <span className="font-bold text-slate-600 dark:text-slate-400">Rs. {value.toLocaleString()}</span>
        },
        {
            Header: "Bonus (+)",
            Cell: ({ row }) => (
                <input
                    type="number"
                    disabled={row.original.Status === 'Paid'}
                    className="w-20 bg-slate-50 dark:bg-slate-900 border-0 rounded text-xs font-bold p-1 px-2 text-success-600 h-8 disabled:opacity-50"
                    value={row.original.Bonus}
                    onChange={(e) => handleAdjustmentChange(row.original.ID, "Bonus", e.target.value)}
                />
            )
        },
        {
            Header: "Deductions (-)",
            Cell: ({ row }) => (
                <input
                    type="number"
                    disabled={row.original.Status === 'Paid'}
                    className="w-20 bg-slate-50 dark:bg-slate-900 border-0 rounded text-xs font-bold p-1 px-2 text-rose-600 h-8 disabled:opacity-50"
                    value={row.original.Deductions}
                    onChange={(e) => handleAdjustmentChange(row.original.ID, "Deductions", e.target.value)}
                />
            )
        },
        {
            Header: "Net Payable",
            Cell: ({ row }) => {
                const net = row.original.Status === 'Paid' ? row.original.SavedNetSalary : (row.original.AttendanceSalary + row.original.Bonus - row.original.Deductions);
                return <span className="font-semibold text-primary-600 text-sm">Rs. {parseFloat(net).toLocaleString()}</span>;
            }
        },
        {
            Header: "Status",
            accessor: "Status",
            Cell: ({ value }) => (
                <div className={`px-3 py-1 rounded-full w-fit text-xs font-semibold ${value === 'Paid' ? 'bg-green-100 text-success-600' : value === 'Generated' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-500'}`}>
                    {value}
                </div>
            )
        },
        {
            Header: "Actions",
            Cell: ({ row }) => (
                <div className="flex items-center gap-2 min-w-[110px]">
                    {row.original.Status !== 'Paid' ? (
                        <button
                            onClick={() => handleDisburse(row.original.ID)}
                            disabled={payingId !== null || actionLoading}
                            className="h-8 px-3.5 rounded-lg bg-primary-600 text-white text-xs font-bold hover:bg-primary-700 shadow-lg shadow-primary-500/20 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                            {payingId === row.original.ID ? (
                                <><Icon icon="ph:circle-notch-bold" className="animate-spin w-3 h-3 shrink-0" /> Processing...</>
                            ) : "Pay Now"}
                        </button>
                    ) : (
                        <button
                            onClick={() => openReceipt(row.original)}
                            className="h-8 px-3.5 rounded-lg bg-slate-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                            <Icon icon="ph:file-pdf-bold" className="w-4 h-4 shrink-0" /> Receipt
                        </button>
                    )}
                </div>
            )
        }
    ], [monthDays, handleAdjustmentChange, payingId, actionLoading]);

    const totalOutlay = useMemo(() => {
        return staffList.reduce((acc, s) => {
            const net = s.Status === 'Paid' ? s.SavedNetSalary : (s.AttendanceSalary + s.Bonus - s.Deductions);
            return acc + parseFloat(net || 0);
        }, 0);
    }, [staffList]);

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:coins-bold"
                title="Payroll Management"
                description={`Process and manage staff remunerations for ${monthName} ${selectedYear}.`}
            />

            {/* Cardless Filter & Action Bar */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <input
                        type="month"
                        value={selectedPeriod}
                        onChange={(e) => setSelectedPeriod(e.target.value)}
                        aria-label="Payroll Period"
                        className="w-full sm:w-auto h-[48px] bg-white dark:bg-[#111111] border border-[#e1e9f1] dark:border-[#2f3336] rounded-[10px] text-sm text-slate-700 dark:text-slate-200 outline-none px-4 focus:border-primary-500 transition-all"
                    />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between xl:justify-end gap-3 w-full xl:w-auto">
                    <div className="flex items-center justify-between sm:block text-left xl:text-right px-3.5 py-2.5 sm:p-0 rounded-xl sm:rounded-none bg-white dark:bg-[#111111] sm:bg-transparent sm:dark:bg-transparent border border-slate-200/80 dark:border-[#2f3336] sm:border-0 sm:mr-1">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 sm:block whitespace-nowrap">
                            Total Monthly Outlay
                        </span>
                        <span className="text-base font-bold text-primary-600 whitespace-nowrap tabular-nums">
                            Rs. {totalOutlay.toLocaleString()}
                        </span>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto shrink-0">
                        <Button
                            text={actionLoading ? "Please wait..." : "Save Changes"}
                            disabled={loading || actionLoading || staffList.length === 0}
                            className="btn-light h-[48px] pl-5 pr-5 w-full sm:w-auto justify-center whitespace-nowrap border-dashed shrink-0"
                            icon={actionLoading ? "ph:circle-notch-bold" : "ph:floppy-disk-bold"}
                            onClick={handleSavePayroll}
                        />
                        <Button
                            text={actionLoading ? "Processing..." : "Bulk Disbursement"}
                            disabled={loading || actionLoading || staffList.length === 0}
                            className="btn-primary h-[48px] pl-5 pr-5 w-full sm:w-auto justify-center whitespace-nowrap shrink-0"
                            icon={actionLoading ? "ph:circle-notch-bold" : "ph:lightning-bold"}
                            onClick={handleBulkDisburse}
                        />
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <Card className="border dark:border-[#2f3336] !rounded-2xl overflow-hidden" bodyClass="p-0">
                {loading ? (
                    <SkeletonTable count={10} />
                ) : (
                    <DataTable
                        columns={columns}
                        data={staffList}
                        className="text-sm"
                    />
                )}
            </Card>

            {/* SALARY RECEIPT MODAL */}
            {isReceiptOpen && activeReceipt && (
                <ReportViewer
                    title="Salary Payment Advice"
                    onClose={() => setIsReceiptOpen(false)}
                >
                    <SalaryReceipt data={activeReceipt} />
                </ReportViewer>
            )}
        </div>
    );
};

export default Payroll;
