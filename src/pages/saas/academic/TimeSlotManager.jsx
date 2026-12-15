import React, { useState, useEffect, useMemo } from "react";
import { get, post, del } from "@/lib/apiClient";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Checkbox from "@/components/ui/Checkbox";
import Modal from "@/components/ui/Modal";
import Dropdown from "@/components/ui/Dropdown";
import { Menu } from "@headlessui/react";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "react-toastify";

const PAGE_SIZE = 9;

const toMinutes = (t) => {
    if (!t) return null;
    const [h, m] = String(t).substring(0, 5).split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
};

const formatTime24 = (t) => (t ? String(t).substring(0, 5) : "");

const formatTime12 = (t) => {
    if (!t) return "--:--";
    const [hStr, mStr = "00"] = String(t).substring(0, 5).split(":");
    const h24 = Number(hStr);
    if (Number.isNaN(h24)) return String(t).substring(0, 5);
    const period = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 || 12;
    return `${String(h12).padStart(2, "0")}:${mStr} ${period}`;
};

const TimeSlotManager = () => {
    const [slots, setSlots] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);

    const [formData, setFormData] = useState({
        slotName: "",
        startTime: "08:00",
        endTime: "09:00",
        isBreak: false,
    });

    const fetchData = async () => {
        try {
            setLoading(true);
            const res = await get("/academic/timeslots");
            if (res?.data) setSlots(res.data);
        } catch (err) {
            toast.error("Failed to load time slots");
        } finally {
            setLoading(false);
        }
    };

    const fetchSchoolDefaults = async () => {
        try {
            const schoolRes = await get("/users/school/profile");
            const data = schoolRes?.data || schoolRes;
            if (data?.StartTime) {
                const start = data.StartTime.slice(0, 5) || "08:00";
                setFormData((prev) => ({ ...prev, startTime: start }));
            }
        } catch (err) {
            console.error("Failed to load school defaults", err);
        }
    };

    useEffect(() => {
        fetchData();
        fetchSchoolDefaults();
    }, []);

    const filteredSlots = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return slots;
        return slots.filter((s) => {
            const typeLabel = s.IsBreak ? "break recess" : "academic period";
            return (
                (s.SlotName || "").toLowerCase().includes(q) ||
                formatTime12(s.StartTime).toLowerCase().includes(q) ||
                formatTime12(s.EndTime).toLowerCase().includes(q) ||
                formatTime24(s.StartTime).includes(q) ||
                formatTime24(s.EndTime).includes(q) ||
                typeLabel.includes(q)
            );
        });
    }, [slots, searchQuery]);

    const totalPages = Math.max(1, Math.ceil(filteredSlots.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedSlots = useMemo(() => {
        const start = (safePage - 1) * PAGE_SIZE;
        return filteredSlots.slice(start, start + PAGE_SIZE);
    }, [filteredSlots, safePage]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery]);

    const openAddModal = () => {
        const lastSlot = slots[slots.length - 1];
        setFormData((prev) => ({
            slotName: "",
            startTime: lastSlot?.EndTime ? formatTime24(lastSlot.EndTime) : prev.startTime || "08:00",
            endTime: "",
            isBreak: false,
        }));
        setModalOpen(true);
    };

    const timeValidation = useMemo(() => {
        if (!formData.startTime || !formData.endTime) return { error: null };
        const newStart = toMinutes(formData.startTime);
        const newEnd = toMinutes(formData.endTime);
        if (newStart === null || newEnd === null) return { error: null };
        if (newEnd <= newStart) {
            return { error: "End time must be after start time." };
        }
        const conflict = slots.find((s) => {
            const sStart = toMinutes(s.StartTime);
            const sEnd = toMinutes(s.EndTime);
            if (sStart === null || sEnd === null) return false;
            return newStart < sEnd && newEnd > sStart;
        });
        if (conflict) {
            return {
                error: `Time conflict with "${conflict.SlotName}" (${formatTime12(conflict.StartTime)} – ${formatTime12(conflict.EndTime)}).`,
            };
        }
        return { error: null };
    }, [formData.startTime, formData.endTime, slots]);

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!formData.slotName || !formData.startTime || !formData.endTime) {
            return toast.error("All fields are required");
        }
        if (timeValidation.error) {
            return toast.error(timeValidation.error);
        }

        try {
            setSubmitting(true);
            await post("/academic/timeslots", formData);
            toast.success("Time slot created");
            setModalOpen(false);
            setFormData({ slotName: "", startTime: formData.endTime, endTime: "", isBreak: false });
            fetchData();
        } catch (err) {
            toast.error(err.response?.data || "Failed to create slot");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this time slot? This might affect existing timetable entries.")) return;
        try {
            await del(`/academic/timeslots/${id}`);
            toast.success("Slot deleted");
            fetchData();
        } catch (err) {
            toast.error("Delete failed");
        }
    };

    return (
        <div className="space-y-4 pb-8">
            <PageHeader
                icon="ph:calendar-check-bold"
                title="Time Slots & Periods"
                description="Manage academic periods and daily schedule slots."
            />

            {/* Single-Row Search & Add New Period Toolbar */}
            <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                    <Icon
                        icon="ph:magnifying-glass"
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-base pointer-events-none"
                    />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search periods or time..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl text-sm bg-white dark:bg-[#14161F] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-primary-500 transition-colors"
                    />
                </div>

                <Button
                    text="Add New Period"
                    icon="ph:plus-bold"
                    className="btn-primary px-4 py-2 rounded-xl text-xs whitespace-nowrap shrink-0"
                    onClick={openAddModal}
                />
            </div>

            {/* Period Cards Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div
                            key={i}
                            className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 border-l-4 border-l-primary-300 dark:border-l-primary-700 p-4 shadow-sm animate-pulse"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3 flex-1">
                                    <div className="h-9 w-9 rounded-xl bg-slate-200 dark:bg-slate-700 shrink-0" />
                                    <div className="space-y-2 flex-1">
                                        <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-700" />
                                        <div className="h-3.5 w-24 rounded bg-slate-100 dark:bg-slate-800" />
                                    </div>
                                </div>
                                <div className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0" />
                            </div>
                            <div className="mt-4 flex items-center justify-between pl-12">
                                <div className="h-6 w-32 rounded-full bg-slate-100 dark:bg-slate-800" />
                                <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : filteredSlots.length === 0 ? (
                <div className="text-center bg-white dark:bg-[#14161F] p-14 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                    <Icon icon="ph:clock-duotone" className="mx-auto text-5xl text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-base font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        {slots.length === 0 ? "No Time Slots Configured Yet" : "No Matching Periods"}
                    </p>
                    <p className="text-xs text-slate-400 mb-0">
                        {slots.length === 0
                            ? "Add your first academic period or break slot to build the daily schedule."
                            : "Try adjusting your search query."}
                    </p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {paginatedSlots.map((slot) => {
                            const globalIndex = slots.findIndex((s) => s.ID === slot.ID) + 1;
                            const isBreak = Boolean(slot.IsBreak);

                            return (
                                <div
                                    key={slot.ID}
                                    className={`relative rounded-2xl bg-gradient-to-br from-white via-white to-primary-50/40 dark:from-[#14161F] dark:via-[#14161F] dark:to-primary-500/5 border border-slate-200/80 dark:border-slate-800 border-l-4 ${
                                        isBreak ? "border-l-amber-400" : "border-l-primary-500"
                                    } p-4 shadow-sm hover:shadow-md transition-all`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-start gap-3 min-w-0 flex-1">
                                            <div
                                                className={`h-9 w-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                                                    isBreak
                                                        ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                                                        : "bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-300"
                                                }`}
                                            >
                                                {isBreak ? <Icon icon="ph:coffee-bold" className="text-base" /> : globalIndex}
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="text-base font-bold text-slate-900 dark:text-white leading-snug truncate mb-0">
                                                    {slot.SlotName}
                                                </h4>
                                                <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                                                    <Icon icon="ph:clock" className="text-sm text-slate-400 shrink-0" />
                                                    <span>
                                                        {formatTime12(slot.StartTime)} &ndash; {formatTime12(slot.EndTime)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="relative z-20 shrink-0">
                                            <Dropdown
                                                label={
                                                    <span className="h-7 w-7 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors">
                                                        <Icon icon="ph:dots-three-bold" className="text-base" />
                                                    </span>
                                                }
                                                classMenuItems="w-[160px] top-[34px] z-50 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F]"
                                            >
                                                <div className="p-1">
                                                    <Menu.Item>
                                                        {({ active }) => (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDelete(slot.ID)}
                                                                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left text-danger-600 dark:text-danger-400 ${
                                                                    active ? "bg-danger-50 dark:bg-danger-500/10" : ""
                                                                }`}
                                                            >
                                                                <Icon icon="ph:trash-bold" className="text-sm" />
                                                                Delete Period
                                                            </button>
                                                        )}
                                                    </Menu.Item>
                                                </div>
                                            </Dropdown>
                                        </div>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between gap-2 pl-12">
                                        <span
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                isBreak
                                                    ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                                    : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                            }`}
                                        >
                                            <Icon
                                                icon={isBreak ? "ph:coffee-duotone" : "ph:graduation-cap-duotone"}
                                                className="text-sm"
                                            />
                                            {isBreak ? "Break / Recess" : "Academic Period"}
                                        </span>

                                        <span className="h-8 w-8 rounded-full bg-primary-50/80 dark:bg-primary-500/10 text-primary-400 dark:text-primary-300/70 flex items-center justify-center shrink-0">
                                            <Icon
                                                icon={isBreak ? "ph:coffee-duotone" : "ph:hourglass-medium-duotone"}
                                                className="text-base"
                                            />
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="pt-2 flex items-center justify-end">
                            <div className="inline-flex items-center gap-1.5">
                                <button
                                    type="button"
                                    disabled={safePage <= 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    className="h-8 w-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] text-slate-600 dark:text-slate-300 flex items-center justify-center disabled:opacity-40 hover:border-primary-400 transition-colors"
                                >
                                    <Icon icon="ph:caret-left-bold" className="text-xs" />
                                </button>
                                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                                    <button
                                        key={page}
                                        type="button"
                                        onClick={() => setCurrentPage(page)}
                                        className={`h-8 w-8 rounded-full text-xs font-semibold flex items-center justify-center transition-colors ${
                                            page === safePage
                                                ? "bg-primary-600 text-white shadow-sm"
                                                : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] text-slate-600 dark:text-slate-300 hover:border-primary-400"
                                        }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    disabled={safePage >= totalPages}
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    className="h-8 w-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14161F] text-slate-600 dark:text-slate-300 flex items-center justify-center disabled:opacity-40 hover:border-primary-400 transition-colors"
                                >
                                    <Icon icon="ph:caret-right-bold" className="text-xs" />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Define New Period Popup Modal */}
            <Modal
                title="Define New Period"
                activeModal={modalOpen}
                onClose={() => !submitting && setModalOpen(false)}
                className="max-w-lg"
            >
                <form onSubmit={onSubmit} className="space-y-4">
                    <Textinput
                        label="Slot Name"
                        placeholder="e.g. Session 1, Period 1, Lunch Break"
                        value={formData.slotName}
                        onChange={(e) => setFormData({ ...formData, slotName: e.target.value })}
                        icon="ph:text-t-bold"
                        required
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Textinput
                            type="time"
                            label="Start Time"
                            value={formData.startTime}
                            onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                            icon="ph:clock-bold"
                            required
                        />
                        <Textinput
                            type="time"
                            label="End Time"
                            value={formData.endTime}
                            onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                            icon="ph:clock-afternoon-bold"
                            required
                        />
                    </div>
                    {timeValidation.error && (
                        <div className="p-3 rounded-xl bg-danger-500/10 border border-danger-500/25 flex items-start gap-2.5 text-xs text-danger-600 dark:text-danger-400">
                            <Icon icon="ph:warning-circle-fill" className="text-base shrink-0 mt-0.5" />
                            <span className="font-medium leading-snug">{timeValidation.error}</span>
                        </div>
                    )}
                    <div className="pt-1">
                        <Checkbox
                            label="This is a Break / Non-teaching slot"
                            value={formData.isBreak}
                            onChange={() => setFormData({ ...formData, isBreak: !formData.isBreak })}
                        />
                    </div>
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2.5">
                        <Button
                            type="button"
                            text="Cancel"
                            className="btn-light"
                            disabled={submitting}
                            onClick={() => setModalOpen(false)}
                        />
                        <Button
                            type="submit"
                            text="Save Time Slot"
                            icon="ph:check-bold"
                            className="btn-primary disabled:opacity-50"
                            loading={submitting}
                            disabled={Boolean(timeValidation.error) || submitting}
                        />
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default TimeSlotManager;
