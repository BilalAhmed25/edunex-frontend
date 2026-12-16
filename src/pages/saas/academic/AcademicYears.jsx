import React, { useState, useEffect, useMemo } from "react";
import { get, post } from "@/lib/apiClient";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Checkbox from "@/components/ui/Checkbox";
import DataTable from "@/components/ui/DataTable";
import PageHeader from "@/components/ui/PageHeader";
import SkeletonTable from "@/components/skeleton/Table";
import { toast } from "react-toastify";

const formatShortDate = (val) => {
    if (!val) return "—";
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const getSessionProgress = (startVal, endVal) => {
    if (!startVal || !endVal) return { pct: 0, label: "No dates set", months: null };
    const start = new Date(startVal).getTime();
    const end = new Date(endVal).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
        return { pct: 0, label: "Invalid range", months: null };
    }
    const now = Date.now();
    const months = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24 * 30.4375)));
    if (now < start) return { pct: 0, label: "Upcoming", months };
    if (now >= end) return { pct: 100, label: "Completed", months };
    const pct = Math.min(100, Math.max(1, Math.round(((now - start) / (end - start)) * 100)));
    return { pct, label: `${pct}% elapsed`, months };
};

const AcademicYears = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [isOpen, setIsOpen] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        startDate: "",
        endDate: "",
        isActive: false,
    });

    const columns = useMemo(() => [
        {
            Header: "Session",
            accessor: "Name",
            Cell: ({ row }) => {
                const isActive = Boolean(row.original.IsActive);
                return (
                    <div className="flex items-center gap-3 min-w-[200px]">
                        <div
                            className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                                isActive
                                    ? "bg-gradient-to-br from-primary-500/15 to-secondary-500/15 text-primary-600 dark:text-primary-400"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                            }`}
                        >
                            <Icon
                                icon={isActive ? "ph:calendar-check-duotone" : "ph:calendar-blank-duotone"}
                                className="w-5 h-5"
                            />
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                                {row.original.Name}
                            </div>
                            <div className="text-xs text-slate-400">
                                Session #{row.original.ID}
                            </div>
                        </div>
                    </div>
                );
            }
        },
        {
            Header: "Duration",
            accessor: "StartDate",
            Cell: ({ row }) => {
                const { months } = getSessionProgress(row.original.StartDate, row.original.EndDate);
                return (
                    <div className="min-w-[210px]">
                        <div className="text-sm font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                            {formatShortDate(row.original.StartDate)} – {formatShortDate(row.original.EndDate)}
                        </div>
                        {months && (
                            <div className="text-xs text-slate-400 mt-0.5">
                                {months} {months === 1 ? "month" : "months"}
                            </div>
                        )}
                    </div>
                );
            }
        },
        {
            Header: "Timeline",
            accessor: "EndDate",
            Cell: ({ row }) => {
                const { pct, label } = getSessionProgress(row.original.StartDate, row.original.EndDate);
                return (
                    <div className="w-full max-w-[180px]">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-medium text-slate-600 dark:text-slate-300">{label}</span>
                            <span className="text-slate-400">{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all ${
                                    pct === 100
                                        ? "bg-emerald-500"
                                        : pct > 0
                                            ? "bg-gradient-to-r from-primary-500 to-secondary-500"
                                            : "bg-slate-300 dark:bg-slate-600"
                                }`}
                                style={{ width: `${pct}%` }}
                            />
                        </div>
                    </div>
                );
            }
        },
        {
            Header: "Status",
            accessor: "IsActive",
            Cell: ({ cell: { value } }) => (
                <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                        value
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                >
                    <span className={`h-1.5 w-1.5 rounded-full ${value ? "bg-emerald-500" : "bg-slate-400"}`} />
                    {value ? "Active Session" : "Inactive"}
                </span>
            )
        }
    ], []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const fetchYears = async () => {
        try {
            setLoading(true);
            const res = await get("/academic/years");
            if (res?.data) {
                setData(res.data);
            }
        } catch (err) {
            console.log(err)
            toast.error("Failed to load academic years");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchYears();
    }, []);

    const onSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setSubmitting(true);
        try {
            await post("/academic/years", formData);
            toast.success("Academic year created");
            setIsOpen(false);
            setFormData({
                name: "",
                startDate: "",
                endDate: "",
                isActive: false,
            });
            fetchYears();
        } catch (err) {
            toast.error(err.message || "Failed to create year");
        } finally {
            setSubmitting(false);
        }
    };

    const activeSession = data.find((y) => Boolean(y.IsActive));

    return (
        <div className="space-y-4">
            <PageHeader
                icon="ph:calendar-blank"
                title="Academic Sessions"
                description="Manage institutional academic years and active sessions."
            />

            {/* Cardless Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <span>
                        <strong className="font-semibold text-slate-800 dark:text-slate-100">{data.length}</strong>{" "}
                        {data.length === 1 ? "session" : "sessions"}
                    </span>
                    {activeSession && (
                        <>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 rounded-full">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Active: {activeSession.Name}
                            </span>
                        </>
                    )}
                </div>
                <Button
                    text="Add New Session"
                    icon="ph:plus-bold"
                    className="btn-primary h-[44px] px-5 whitespace-nowrap"
                    onClick={() => setIsOpen(true)}
                />
            </div>

            {loading ? (
                <div className="card p-4 border dark:border-[#2f3336] bg-white dark:bg-[#111111] rounded-2xl shadow-none">
                    <SkeletonTable count={data.length || 5} />
                </div>
            ) : (
                <div className="card border dark:border-[#2f3336] rounded-2xl overflow-hidden bg-white dark:bg-[#111111] shadow-none">
                    <DataTable
                        columns={columns}
                        data={data}
                        pageSize={10}
                    />
                </div>
            )}

            <Modal title="Create Academic Session" activeModal={isOpen} onClose={() => setIsOpen(false)} className="max-w-2xl">
                <form onSubmit={onSubmit} className="space-y-5 py-2">
                    <Textinput
                        name="name"
                        label="Session Name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        className=""
                    />
                    <div className="grid grid-cols-2 gap-4">
                        <Textinput
                            type="date"
                            name="startDate"
                            label="Start Date"
                            value={formData.startDate}
                            onChange={handleChange}
                            required
                            className=""
                        />
                        <Textinput
                            type="date"
                            name="endDate"
                            label="End Date"
                            value={formData.endDate}
                            onChange={handleChange}
                            required
                            className=""
                        />
                    </div>
                    <div className="mt-4 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border dark:border-slate-700">
                        <Checkbox
                            label="Set as Active Current Session"
                            name="isActive"
                            value={formData.isActive}
                            onChange={handleChange}
                            className="font-medium"
                        />
                        <p className="text-xs text-muted mt-1 ml-7  italic">Enabling this will set this session as the default for all active students.</p>
                    </div>
                    <Button
                        type="submit"
                        className="btn-primary block w-full text-center mt-6 fw-bold"
                        text={submitting ? "Saving..." : "Save Session"}
                        isLoading={submitting}
                        disabled={submitting}
                    />
                </form>
            </Modal>
        </div>
    );
};

export default AcademicYears;

