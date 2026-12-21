import React, { useState, useEffect, useRef } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import { get, put } from "@/lib/apiClient";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import SchoolPlaceholder from "@/assets/images/logo/logo.png";
import PageHeader from "@/components/ui/PageHeader";
import ImageCropModal from "@/components/ui/ImageCropModal";

const WEEK_DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
];

const DEFAULT_SCHEDULE = {
    shiftsEnabled: false,
    shifts: [
        { id: "Morning", name: "Morning Shift", enabled: true, startTime: "08:00", endTime: "14:00" },
        { id: "Afternoon", name: "Afternoon Shift", enabled: false, startTime: "14:00", endTime: "19:00" },
    ],
    days: {
        Monday:    { status: "working", startTime: "08:00", endTime: "14:00", afternoonStart: "14:00", afternoonEnd: "19:00" },
        Tuesday:   { status: "working", startTime: "08:00", endTime: "14:00", afternoonStart: "14:00", afternoonEnd: "19:00" },
        Wednesday: { status: "working", startTime: "08:00", endTime: "14:00", afternoonStart: "14:00", afternoonEnd: "19:00" },
        Thursday:  { status: "working", startTime: "08:00", endTime: "14:00", afternoonStart: "14:00", afternoonEnd: "19:00" },
        Friday:    { status: "half",    startTime: "08:00", endTime: "12:30", afternoonStart: "14:30", afternoonEnd: "18:00" },
        Saturday:  { status: "off",     startTime: "08:00", endTime: "13:00", afternoonStart: "14:00", afternoonEnd: "18:00" },
        Sunday:    { status: "off",     startTime: "08:00", endTime: "13:00", afternoonStart: "14:00", afternoonEnd: "18:00" },
    },
};

const SchoolProfile = () => {
    const { user } = useSelector((state) => state.auth);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [logoHovered, setLogoHovered] = useState(false);
    const [logoMenuOpen, setLogoMenuOpen] = useState(false);
    const [loadingCurrentLogo, setLoadingCurrentLogo] = useState(false);
    const [cropModalOpen, setCropModalOpen] = useState(false);
    const [rawLogoSrc, setRawLogoSrc] = useState(null);
    const logoFileInputRef = useRef(null);
    const logoMenuRef = useRef(null);
    const [formData, setFormData] = useState({
        name: "",
        logoUrl: "",
        address: "",
        phone: "",
        email: "",
        startTime: "08:00",
        endTime: "14:00",
        scheduleConfig: DEFAULT_SCHEDULE,
    });

    const isAuthorized =
        user?.RoleID === 1 ||
        user?.RoleID === 2 ||
        String(user?.RoleName || "").trim().toLowerCase().replace(/\s+/g, "") === "schooladmin";

    useEffect(() => {
        if (isAuthorized) {
            fetchSchoolProfile();
        } else if (user) {
            setLoading(false);
        }
    }, [isAuthorized, user]);

    const fetchSchoolProfile = async () => {
        try {
            setLoading(true);
            const res = await get("/users/school/profile");
            const data = res.data || res;
            const parsedSchedule =
                data.ScheduleConfig && typeof data.ScheduleConfig === "object"
                    ? data.ScheduleConfig
                    : DEFAULT_SCHEDULE;

            setFormData({
                name: data.Name || "",
                logoUrl: data.LogoUrl || "",
                address: data.Address || "",
                phone: data.Phone || "",
                email: data.Email || "",
                startTime: data.StartTime ? String(data.StartTime).slice(0, 5) : "08:00",
                endTime: data.EndTime ? String(data.EndTime).slice(0, 5) : "14:00",
                scheduleConfig: {
                    ...DEFAULT_SCHEDULE,
                    ...parsedSchedule,
                    days: {
                        ...DEFAULT_SCHEDULE.days,
                        ...(parsedSchedule.days || {}),
                    },
                },
            });
        } catch (error) {
            toast.error("Failed to load institutional profile");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!logoMenuOpen) return;
        const handleClickOutside = (event) => {
            if (logoMenuRef.current && !logoMenuRef.current.contains(event.target)) {
                setLogoMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [logoMenuOpen]);

    const handleLogoChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            setRawLogoSrc(reader.result);
            setCropModalOpen(true);
        };
        reader.readAsDataURL(file);
        e.target.value = "";
    };

    const handleEditCurrentLogo = async () => {
        const currentUrl = formData.logoUrl;
        setLogoMenuOpen(false);
        if (!currentUrl) {
            logoFileInputRef.current?.click();
            return;
        }
        if (currentUrl.startsWith("data:")) {
            setRawLogoSrc(currentUrl);
            setCropModalOpen(true);
            return;
        }
        try {
            setLoadingCurrentLogo(true);
            const res = await fetch(currentUrl, { mode: "cors", cache: "no-store" });
            if (!res.ok) throw new Error("Fetch failed");
            const blob = await res.blob();
            const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
            setRawLogoSrc(dataUrl);
            setCropModalOpen(true);
        } catch {
            const sep = currentUrl.includes("?") ? "&" : "?";
            setRawLogoSrc(`${currentUrl}${sep}cors=${Date.now()}`);
            setCropModalOpen(true);
        } finally {
            setLoadingCurrentLogo(false);
        }
    };

    const handleLogoClick = () => {
        if (submitting || loadingCurrentLogo) return;
        if (formData.logoUrl) {
            setLogoMenuOpen((prev) => !prev);
        } else {
            logoFileInputRef.current?.click();
        }
    };

    const handleLogoCropped = (croppedDataUrl) => {
        setFormData((prev) => ({ ...prev, logoUrl: croppedDataUrl }));
        setCropModalOpen(false);
        setRawLogoSrc(null);
    };

    const toggleShiftsMode = (twoShifts) => {
        setFormData((prev) => {
            const sc = prev.scheduleConfig;
            return {
                ...prev,
                scheduleConfig: {
                    ...sc,
                    shiftsEnabled: twoShifts,
                    shifts: [
                        { ...(sc.shifts?.[0] || DEFAULT_SCHEDULE.shifts[0]), enabled: true },
                        { ...(sc.shifts?.[1] || DEFAULT_SCHEDULE.shifts[1]), enabled: twoShifts },
                    ],
                },
            };
        });
    };

    const updateDaySchedule = (day, patch) => {
        setFormData((prev) => ({
            ...prev,
            scheduleConfig: {
                ...prev.scheduleConfig,
                days: {
                    ...prev.scheduleConfig.days,
                    [day]: {
                        ...prev.scheduleConfig.days[day],
                        ...patch,
                    },
                },
            },
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSubmitting(true);
            await put("/users/school/profile", formData);
            toast.success("Institutional settings updated successfully");
            window.dispatchEvent(new Event("school-profile-updated"));
            fetchSchoolProfile();
        } catch (error) {
            toast.error(error.response?.data || "Update failed");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="text-center py-20 text-slate-500">Loading school metadata...</div>;

    if (!isAuthorized) {
        return (
            <div className="flex flex-col items-center justify-center p-20 text-center space-y-4">
                <Icon icon="ph:lock-key-bold" className="text-6xl text-slate-300" />
                <h2 className="text-2xl font-bold text-slate-800">Restricted Access</h2>
                <p className="text-slate-500 max-w-md">
                    Institutional profile management is reserved for School Administrators. Please contact your system head for assistance.
                </p>
            </div>
        );
    }

    const sc = formData.scheduleConfig || DEFAULT_SCHEDULE;

    return (
        <div className="space-y-4 animate-fade-in pb-10">
            <PageHeader
                icon="ph:buildings-bold"
                title="Institutional Profile"
                description="Configure global school identity, branding, weekly schedule, and contact details."
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Identity Card */}
                <Card className="border border-slate-100 dark:border-slate-800 shadow-sm rounded-2xl">
                    <div className="flex flex-col md:flex-row gap-6 items-start">
                        {/* Institute Logo (No padding, border line only, hover overlay + dropdown) */}
                        <div className="shrink-0 relative" ref={logoMenuRef}>
                            <input
                                ref={logoFileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleLogoChange}
                                className="hidden"
                                disabled={submitting}
                            />
                            <button
                                type="button"
                                onClick={handleLogoClick}
                                onMouseEnter={() => setLogoHovered(true)}
                                onMouseLeave={() => setLogoHovered(false)}
                                disabled={submitting || loadingCurrentLogo}
                                className="relative block h-28 w-44 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900 cursor-pointer"
                                title="Change Logo (PDF Header Ratio 11:7)"
                            >
                                <img
                                    src={formData.logoUrl || SchoolPlaceholder}
                                    alt="Institute Logo"
                                    className="h-full w-full object-contain block"
                                />
                                <div
                                    style={{ opacity: logoHovered || logoMenuOpen || loadingCurrentLogo ? 1 : 0 }}
                                    className="absolute inset-0 z-10 bg-black/60 transition-opacity duration-200 flex flex-col items-center justify-center pointer-events-none"
                                >
                                    <Icon
                                        icon={loadingCurrentLogo ? "ph:spinner-gap-bold" : "ph:camera-bold"}
                                        className={`text-white text-2xl mb-1 ${loadingCurrentLogo ? "animate-spin" : ""}`}
                                    />
                                    <span className="text-xs text-white font-semibold flex items-center gap-1">
                                        {loadingCurrentLogo ? "Loading..." : "Change Logo"}
                                        {!loadingCurrentLogo && formData.logoUrl && (
                                            <Icon icon="ph:caret-down-bold" className="w-3 h-3" />
                                        )}
                                    </span>
                                </div>
                            </button>

                            {logoMenuOpen && (
                                <div className="absolute left-0 top-full mt-2 w-48 rounded-xl bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-slate-700 shadow-lg py-1.5 z-30">
                                    <button
                                        type="button"
                                        onClick={handleEditCurrentLogo}
                                        className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
                                    >
                                        <Icon icon="ph:crop-bold" className="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0" />
                                        <span>Edit Current Logo</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setLogoMenuOpen(false);
                                            logoFileInputRef.current?.click();
                                        }}
                                        className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
                                    >
                                        <Icon icon="ph:upload-simple-bold" className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        <span>Upload New Logo</span>
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Identity Form Fields */}
                        <div className="flex-1 w-full grid grid-cols-1 gap-4">
                            <Textinput
                                label="Institution Legal Name"
                                placeholder="e.g. Cambridge International School"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                                disabled={submitting}
                                icon="ph:buildings-bold"
                            />
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Textinput
                                    label="Official Contact Number"
                                    placeholder="+92 300 0000000"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    disabled={submitting}
                                    icon="ph:phone-bold"
                                />
                                <Textinput
                                    label="Corporate Email Address"
                                    placeholder="administration@school.edu"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    disabled={submitting}
                                    icon="ph:envelope-bold"
                                />
                            </div>
                            <Textinput
                                label="Physical Campus Address"
                                placeholder="Complete street address, sector, and city"
                                value={formData.address}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                disabled={submitting}
                                icon="ph:map-pin-bold"
                            />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Textinput
                                    type="time"
                                    label="Default Start Time"
                                    value={formData.startTime}
                                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                                    disabled={submitting}
                                    icon="ph:clock-bold"
                                />
                                <Textinput
                                    type="time"
                                    label="Default End Time"
                                    value={formData.endTime}
                                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                                    disabled={submitting}
                                    icon="ph:clock-afternoon-bold"
                                />
                            </div>
                        </div>
                    </div>
                </Card>

                {/* Weekly Schedule, Shifts & Off Days Card */}
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2.5">
                            <span className="h-9 w-9 rounded-xl bg-primary-500/12 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                                <Icon icon="ph:calendar-blank-duotone" className="text-xl" />
                            </span>
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                    School Shifts, Daily Duration &amp; Off Days
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                                    Used automatically by Timetable &amp; Schedule for shifts, half-days, and off days.
                                </p>
                            </div>
                        </div>

                        {/* Shift Mode Switcher */}
                        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 self-start">
                            <button
                                type="button"
                                onClick={() => toggleShiftsMode(false)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                    !sc.shiftsEnabled
                                        ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                                }`}
                            >
                                Single Shift
                            </button>
                            <button
                                type="button"
                                onClick={() => toggleShiftsMode(true)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                    sc.shiftsEnabled
                                        ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                                }`}
                            >
                                2 Shifts (Morning &amp; Afternoon)
                            </button>
                        </div>
                    </div>

                    {/* Per-Day Schedule Rows */}
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/70 dark:border-slate-800 rounded-xl overflow-hidden">
                        {WEEK_DAYS.map((day) => {
                            const cfg = sc.days?.[day] || DEFAULT_SCHEDULE.days[day];
                            const isOff = cfg.status === "off";

                            return (
                                <div
                                    key={day}
                                    className={`px-3.5 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors ${
                                        isOff
                                            ? "bg-slate-50/70 dark:bg-slate-900/40"
                                            : "bg-white dark:bg-[#14161F]"
                                    }`}
                                >
                                    <div className="flex items-center justify-between lg:justify-start gap-3 shrink-0">
                                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 w-24 shrink-0">
                                            {day}
                                        </span>

                                        <div className="inline-flex shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-900 p-0.5">
                                            {[
                                                { id: "working", label: "Working", active: "bg-emerald-500 text-white" },
                                                { id: "half", label: "Half Day", active: "bg-amber-500 text-white" },
                                                { id: "off", label: "Off", active: "bg-slate-500 text-white" },
                                            ].map((opt) => (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() =>
                                                        updateDaySchedule(day, {
                                                            status: opt.id,
                                                            ...(opt.id === "half" && !sc.shiftsEnabled && cfg.endTime === formData.endTime
                                                                ? { endTime: "12:30" }
                                                                : {}),
                                                            ...(opt.id === "half" && sc.shiftsEnabled && !cfg.halfDayShift
                                                                ? { halfDayShift: "morning" }
                                                                : {}),
                                                        })
                                                    }
                                                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                                                        cfg.status === opt.id
                                                            ? opt.active
                                                            : "text-slate-500 dark:text-slate-400 hover:text-slate-800"
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>

                                        {sc.shiftsEnabled && cfg.status === "half" && (
                                            <div className="inline-flex shrink-0 rounded-lg border border-amber-200 dark:border-amber-500/30 overflow-hidden bg-amber-50/70 dark:bg-amber-500/10 p-0.5">
                                                {[
                                                    { id: "morning", label: "Morning Only" },
                                                    { id: "afternoon", label: "Afternoon Only" },
                                                ].map((shiftOpt) => {
                                                    const selectedHalfShift = cfg.halfDayShift || "morning";
                                                    return (
                                                        <button
                                                            key={shiftOpt.id}
                                                            type="button"
                                                            onClick={() => updateDaySchedule(day, { halfDayShift: shiftOpt.id })}
                                                            className={`px-2 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                                                                selectedHalfShift === shiftOpt.id
                                                                    ? "bg-amber-500 text-white"
                                                                    : "text-amber-700 dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-500/20"
                                                            }`}
                                                        >
                                                            {shiftOpt.label}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {isOff ? (
                                        <span className="text-xs text-slate-400 italic">
                                            Day off — excluded from weekly timetable
                                        </span>
                                    ) : (
                                        <div className="flex flex-wrap items-center gap-3 flex-1 lg:justify-end">
                                            {sc.shiftsEnabled && cfg.status === "half" && (cfg.halfDayShift || "morning") === "afternoon" ? (
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-medium text-slate-400 line-through">
                                                        Morning:
                                                    </span>
                                                    <span className="text-xs text-slate-400 italic px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800/70">
                                                        Off
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-medium text-slate-500">
                                                        {sc.shiftsEnabled ? "Morning:" : "Hours:"}
                                                    </span>
                                                    <input
                                                        type="time"
                                                        value={cfg.startTime || "08:00"}
                                                        onChange={(e) => updateDaySchedule(day, { startTime: e.target.value })}
                                                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                                    />
                                                    <span className="text-xs text-slate-400">to</span>
                                                    <input
                                                        type="time"
                                                        value={cfg.endTime || "14:00"}
                                                        onChange={(e) => updateDaySchedule(day, { endTime: e.target.value })}
                                                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                                    />
                                                </div>
                                            )}

                                            {sc.shiftsEnabled && (
                                                cfg.status === "half" && (cfg.halfDayShift || "morning") === "morning" ? (
                                                    <div className="flex items-center gap-2 pl-2 lg:border-l border-slate-200 dark:border-slate-700">
                                                        <span className="text-xs font-medium text-slate-400 line-through">
                                                            Afternoon:
                                                        </span>
                                                        <span className="text-xs text-slate-400 italic px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800/70">
                                                            Off
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2 pl-2 lg:border-l border-slate-200 dark:border-slate-700">
                                                        <span className="text-xs font-medium text-secondary-600 dark:text-secondary-400">
                                                            Afternoon:
                                                        </span>
                                                        <input
                                                            type="time"
                                                            value={cfg.afternoonStart || "14:00"}
                                                            onChange={(e) => updateDaySchedule(day, { afternoonStart: e.target.value })}
                                                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                                        />
                                                        <span className="text-xs text-slate-400">to</span>
                                                        <input
                                                            type="time"
                                                            value={cfg.afternoonEnd || "19:00"}
                                                            onChange={(e) => updateDaySchedule(day, { afternoonEnd: e.target.value })}
                                                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                                        />
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <div className="pt-2 flex justify-end">
                        <Button
                            type="submit"
                            text={submitting ? "Applying Changes..." : "Update Institutional Profile"}
                            className="btn-primary px-8 text-sm shadow-xl shadow-indigo-100 dark:shadow-none"
                            disabled={submitting}
                            icon="ph:cloud-arrow-up-bold"
                        />
                    </div>
                </div>

                <div className="bg-yellow-50 dark:bg-yellow-500/10 p-3 rounded-2xl border border-yellow-100 dark:border-yellow-500/20 flex items-start space-x-4">
                    <div className="h-10 w-10 bg-white dark:bg-slate-800 text-yellow-500 rounded-xl flex items-center justify-center flex-none shadow-sm">
                        <Icon icon="ph:info-bold" className="text-xl" />
                    </div>
                    <div>
                        <h4 className="text-sm font-semibold text-yellow-800 dark:text-yellow-400">Profile Integrity Notice</h4>
                        <p className="text-xs text-yellow-700 dark:text-yellow-500/80 leading-relaxed mt-1">
                            Changes made here will be reflected across all institutional documents, timetables, invoices, and the student admission gateway immediately.
                        </p>
                    </div>
                </div>
            </form>

            <ImageCropModal
                activeModal={cropModalOpen}
                imageSrc={rawLogoSrc}
                onClose={() => {
                    setCropModalOpen(false);
                    setRawLogoSrc(null);
                }}
                onCrop={handleLogoCropped}
                title="Crop Institute Logo"
                subtitle="Matched to the PDF header logo ratio (11:7). Drag to reposition and zoom to fit."
                circular={false}
                aspect={11 / 7}
                outputWidth={660}
                outputType="image/png"
            />
        </div>
    );
};

export default SchoolProfile;
