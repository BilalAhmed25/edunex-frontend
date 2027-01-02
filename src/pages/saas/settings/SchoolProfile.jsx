import React, { useState, useEffect, useRef } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import { get, put } from "@/lib/apiClient";
import { toast } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import { setSchool } from "@/store/api/auth/authSlice";
import SchoolPlaceholder from "@/assets/images/logo/logo.png";
import PageHeader from "@/components/ui/PageHeader";
import Tooltip from "@/components/ui/Tooltip";
import ImageCropModal from "@/components/ui/ImageCropModal";
import { DEFAULT_PORTRAIT_HEADER, DEFAULT_LANDSCAPE_HEADER } from "@/components/ui/ReportHeader";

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
        Monday: { status: "working", startTime: "08:00", endTime: "14:00", afternoonStart: "14:00", afternoonEnd: "19:00" },
        Tuesday: { status: "working", startTime: "08:00", endTime: "14:00", afternoonStart: "14:00", afternoonEnd: "19:00" },
        Wednesday: { status: "working", startTime: "08:00", endTime: "14:00", afternoonStart: "14:00", afternoonEnd: "19:00" },
        Thursday: { status: "working", startTime: "08:00", endTime: "14:00", afternoonStart: "14:00", afternoonEnd: "19:00" },
        Friday: { status: "half", startTime: "08:00", endTime: "12:30", afternoonStart: "14:30", afternoonEnd: "18:00" },
        Saturday: { status: "off", startTime: "08:00", endTime: "13:00", afternoonStart: "14:00", afternoonEnd: "18:00" },
        Sunday: { status: "off", startTime: "08:00", endTime: "13:00", afternoonStart: "14:00", afternoonEnd: "18:00" },
    },
};

const SchoolProfile = () => {
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.auth);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [logoHovered, setLogoHovered] = useState(false);
    const [logoMenuOpen, setLogoMenuOpen] = useState(false);
    const [loadingCurrentLogo, setLoadingCurrentLogo] = useState(false);
    const [cropModalOpen, setCropModalOpen] = useState(false);
    const [cropTarget, setCropTarget] = useState("logo");
    const [rawCropSrc, setRawCropSrc] = useState(null);
    const [loadingHeaderTarget, setLoadingHeaderTarget] = useState(null);
    const [dragTarget, setDragTarget] = useState(null);
    const logoFileInputRef = useRef(null);
    const portraitFileInputRef = useRef(null);
    const landscapeFileInputRef = useRef(null);
    const logoMenuRef = useRef(null);
    const [formData, setFormData] = useState({
        name: "",
        logoUrl: "",
        headerPortraitUrl: "",
        headerLandscapeUrl: "",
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
            dispatch(
                setSchool({
                    ID: data.ID || user?.SchoolID,
                    Name: data.Name || "",
                    LogoUrl: data.LogoUrl || null,
                    HeaderPortraitUrl: data.HeaderPortraitUrl || null,
                    HeaderLandscapeUrl: data.HeaderLandscapeUrl || null,
                    Address: data.Address || null,
                    Phone: data.Phone || null,
                    Email: data.Email || null,
                })
            );
            const parsedSchedule =
                data.ScheduleConfig && typeof data.ScheduleConfig === "object"
                    ? data.ScheduleConfig
                    : DEFAULT_SCHEDULE;

            setFormData({
                name: data.Name || "",
                logoUrl: data.LogoUrl || "",
                headerPortraitUrl: data.HeaderPortraitUrl || "",
                headerLandscapeUrl: data.HeaderLandscapeUrl || "",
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

    const openFileForCrop = (file, target) => {
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            setCropTarget(target);
            setRawCropSrc(reader.result);
            setCropModalOpen(true);
        };
        reader.readAsDataURL(file);
    };

    const handleLogoChange = (e) => {
        openFileForCrop(e.target.files?.[0], "logo");
        e.target.value = "";
    };

    const handleHeaderFileChange = (target) => (e) => {
        openFileForCrop(e.target.files?.[0], target);
        e.target.value = "";
    };

    const handleHeaderDrop = (target) => (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragTarget(null);
        const file = e.dataTransfer?.files?.[0];
        if (file && file.type.startsWith("image/")) {
            openFileForCrop(file, target);
        }
    };

    const openUrlForCrop = async (currentUrl, target, setBusy) => {
        if (!currentUrl) return;
        if (currentUrl.startsWith("data:")) {
            setCropTarget(target);
            setRawCropSrc(currentUrl);
            setCropModalOpen(true);
            return;
        }
        try {
            setBusy(true);
            const res = await fetch(currentUrl, { mode: "cors", cache: "no-store" });
            if (!res.ok) throw new Error("Fetch failed");
            const blob = await res.blob();
            const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
            setCropTarget(target);
            setRawCropSrc(dataUrl);
            setCropModalOpen(true);
        } catch {
            const sep = currentUrl.includes("?") ? "&" : "?";
            setCropTarget(target);
            setRawCropSrc(`${currentUrl}${sep}cors=${Date.now()}`);
            setCropModalOpen(true);
        } finally {
            setBusy(false);
        }
    };

    const handleEditCurrentLogo = async () => {
        const currentUrl = formData.logoUrl;
        setLogoMenuOpen(false);
        if (!currentUrl) {
            logoFileInputRef.current?.click();
            return;
        }
        await openUrlForCrop(currentUrl, "logo", setLoadingCurrentLogo);
    };

    const handleEditCurrentHeader = async (target) => {
        const currentUrl =
            target === "portrait"
                ? formData.headerPortraitUrl || DEFAULT_PORTRAIT_HEADER
                : formData.headerLandscapeUrl || DEFAULT_LANDSCAPE_HEADER;
        await openUrlForCrop(currentUrl, target, (busy) =>
            setLoadingHeaderTarget(busy ? target : null)
        );
    };

    const handleLogoClick = () => {
        if (submitting || loadingCurrentLogo) return;
        if (formData.logoUrl) {
            setLogoMenuOpen((prev) => !prev);
        } else {
            logoFileInputRef.current?.click();
        }
    };

    const handleImageCropped = (croppedDataUrl) => {
        if (cropTarget === "portrait") {
            setFormData((prev) => ({ ...prev, headerPortraitUrl: croppedDataUrl }));
        } else if (cropTarget === "landscape") {
            setFormData((prev) => ({ ...prev, headerLandscapeUrl: croppedDataUrl }));
        } else {
            setFormData((prev) => ({ ...prev, logoUrl: croppedDataUrl }));
        }
        setCropModalOpen(false);
        setRawCropSrc(null);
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
            dispatch(
                setSchool({
                    ID: user?.SchoolID,
                    Name: formData.name || "",
                    LogoUrl: formData.logoUrl || null,
                    HeaderPortraitUrl: formData.headerPortraitUrl || null,
                    HeaderLandscapeUrl: formData.headerLandscapeUrl || null,
                    Address: formData.address || null,
                    Phone: formData.phone || null,
                    Email: formData.email || null,
                })
            );
            toast.success("Institutional settings updated successfully");
            window.dispatchEvent(new Event("school-profile-updated"));
            await fetchSchoolProfile();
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
                                className="relative block h-28 w-28 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900 cursor-pointer"
                                title="Change Logo (Square 1:1)"
                            >
                                <img
                                    src={formData.logoUrl || SchoolPlaceholder}
                                    alt="Institute Logo"
                                    className="h-full w-full object-cover block"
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

                {/* Report & Document Header Images Card */}
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 space-y-4">
                    <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <Icon icon="ph:image-square-duotone" className="w-9 h-9 text-primary-600 dark:text-primary-400 shrink-0" />
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                Document &amp; Report Header Images
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                                Used across all fee vouchers, receipts, ledgers, salary slips, and timetables. Upload exact-ratio banners or crop to fit.
                            </p>
                        </div>
                    </div>

                    <input
                        ref={portraitFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleHeaderFileChange("portrait")}
                        className="hidden"
                        disabled={submitting}
                    />
                    <input
                        ref={landscapeFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleHeaderFileChange("landscape")}
                        className="hidden"
                        disabled={submitting}
                    />

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        {[
                            {
                                key: "portrait",
                                title: "Portrait Letterhead",
                                dims: "1600 × 200 px",
                                ratio: "8:1",
                                usage: "Fee Vouchers, Invoices, Receipts, Ledgers & Salary Slips",
                                icon: "ph:file-text-duotone",
                                url: formData.headerPortraitUrl,
                                defaultUrl: DEFAULT_PORTRAIT_HEADER,
                                inputRef: portraitFileInputRef,
                                aspectClass: "aspect-[8/1]",
                                sheetWidthClass: "max-w-[390px]",
                                accentText: "text-primary-600 dark:text-primary-400",
                                accentBg: "bg-primary-500/10",
                                isLandscape: false,
                            },
                            {
                                key: "landscape",
                                title: "Landscape Letterhead",
                                dims: "2400 × 200 px",
                                ratio: "12:1",
                                usage: "Marksheets, Date Sheets, Weekly Timetables & Wide Reports",
                                icon: "ph:table-duotone",
                                url: formData.headerLandscapeUrl,
                                defaultUrl: DEFAULT_LANDSCAPE_HEADER,
                                inputRef: landscapeFileInputRef,
                                aspectClass: "aspect-[12/1]",
                                sheetWidthClass: "max-w-[520px]",
                                accentText: "text-indigo-600 dark:text-indigo-400",
                                accentBg: "bg-indigo-500/10",
                                isLandscape: true,
                            },
                        ].map((variant) => {
                            const isCustom = Boolean(variant.url);
                            const isDragging = dragTarget === variant.key;
                            const isBusy = loadingHeaderTarget === variant.key;

                            return (
                                <div
                                    key={variant.key}
                                    onDragOver={(e) => {
                                        e.preventDefault();
                                        if (!submitting) setDragTarget(variant.key);
                                    }}
                                    onDragLeave={() => setDragTarget((prev) => (prev === variant.key ? null : prev))}
                                    onDrop={handleHeaderDrop(variant.key)}
                                    className={`rounded-2xl border transition-all overflow-hidden flex flex-col justify-between ${
                                        isDragging
                                            ? "border-primary-500 ring-2 ring-primary-500/20 bg-primary-50/40 dark:bg-primary-500/10"
                                            : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#14161F]"
                                    }`}
                                >
                                    {/* Top Meta Row */}
                                    <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <div className={`h-8 w-8 rounded-lg ${variant.accentBg} ${variant.accentText} flex items-center justify-center shrink-0`}>
                                                <Icon icon={variant.icon} className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                                                        {variant.title}
                                                    </span>
                                                    <span
                                                        className={`inline-flex items-center gap-1 text-[10.5px] font-semibold ${
                                                            isCustom
                                                                ? "text-emerald-600 dark:text-emerald-400"
                                                                : "text-slate-400 dark:text-slate-500"
                                                        }`}
                                                    >
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${
                                                                isCustom ? "bg-emerald-500" : "bg-slate-400"
                                                            }`}
                                                        />
                                                        {isCustom ? "Custom" : "Default"}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-0 truncate">
                                                    {variant.dims} · Ratio {variant.ratio}
                                                </p>
                                            </div>
                                        </div>

                                        <Tooltip content={variant.usage} placement="top" arrow>
                                            <span className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-help transition-colors shrink-0">
                                                <Icon icon="ph:info-bold" className="w-4 h-4" />
                                            </span>
                                        </Tooltip>
                                    </div>

                                    {/* Live Miniature A4 Paper Mockup Stage */}
                                    <div className="p-4 bg-gradient-to-b from-slate-100/90 to-slate-50/70 dark:from-slate-900/90 dark:to-slate-900/50 flex-1 flex flex-col justify-center">
                                        <div
                                            className={`w-full ${variant.sheetWidthClass} mx-auto rounded-lg bg-white shadow-[0_6px_22px_-8px_rgba(15,23,42,0.22)] border border-slate-200/90 overflow-hidden`}
                                        >
                                            {/* Interactive Header Banner Slot */}
                                            <div
                                                onClick={() => !submitting && variant.inputRef.current?.click()}
                                                className={`group relative w-full ${variant.aspectClass} bg-[#180d40] overflow-hidden cursor-pointer`}
                                                title={`Click or drop image to upload ${variant.title}`}
                                            >
                                                <img
                                                    src={variant.url || variant.defaultUrl}
                                                    alt={`${variant.title} Preview`}
                                                    className="w-full h-full object-cover block transition-transform duration-300 group-hover:scale-[1.01]"
                                                />
                                                <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
                                                    <span className="px-2.5 py-1 rounded-md bg-white/95 text-slate-900 text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm">
                                                        <Icon icon="ph:upload-simple-bold" className="w-3.5 h-3.5 text-primary-600" />
                                                        Replace Banner
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Subtle Miniature Document Body Lines (Shows Real Proportions) */}
                                            <div className="p-3 space-y-2 select-none pointer-events-none">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="h-2 w-28 rounded-full bg-slate-300/80" />
                                                    <div className="h-1.5 w-16 rounded-full bg-slate-200" />
                                                </div>
                                                {variant.isLandscape ? (
                                                    <div className="grid grid-cols-6 gap-1.5 pt-1">
                                                        <div className="col-span-6 h-3 rounded bg-slate-200/85" />
                                                        {[...Array(12)].map((_, idx) => (
                                                            <div key={idx} className="h-2 rounded bg-slate-100" />
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="space-y-1.5 pt-1">
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div className="h-2 rounded bg-slate-100" />
                                                            <div className="h-2 rounded bg-slate-100" />
                                                        </div>
                                                        <div className="h-2.5 rounded bg-slate-200/80" />
                                                        <div className="h-2 w-5/6 rounded bg-slate-100" />
                                                        <div className="h-2 w-4/6 rounded bg-slate-100" />
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <p className="text-[11px] text-center text-slate-400 dark:text-slate-500 mt-2.5 mb-0">
                                            {isDragging
                                                ? "Drop image here to crop & apply"
                                                : "Click banner or drag & drop an image to update"}
                                        </p>
                                    </div>

                                    {/* Bottom Action Footer */}
                                    <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-white dark:bg-[#14161F] flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[230px]">
                                            {variant.usage}
                                        </span>
                                        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                                            <button
                                                type="button"
                                                onClick={() => handleEditCurrentHeader(variant.key)}
                                                disabled={submitting || isBusy}
                                                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                                            >
                                                <Icon
                                                    icon={isBusy ? "ph:spinner-gap-bold" : "ph:crop-bold"}
                                                    className={`w-3.5 h-3.5 ${isBusy ? "animate-spin" : ""}`}
                                                />
                                                <span>Crop</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => variant.inputRef.current?.click()}
                                                disabled={submitting}
                                                className="h-8 px-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                                            >
                                                <Icon icon="ph:upload-simple-bold" className="w-3.5 h-3.5" />
                                                <span>Upload</span>
                                            </button>
                                            {isCustom && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setFormData((prev) => ({
                                                            ...prev,
                                                            [variant.key === "portrait"
                                                                ? "headerPortraitUrl"
                                                                : "headerLandscapeUrl"]: "",
                                                        }))
                                                    }
                                                    disabled={submitting}
                                                    className="h-8 w-8 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 inline-flex items-center justify-center transition-colors"
                                                    title="Revert to default placeholder"
                                                >
                                                    <Icon icon="ph:arrow-counter-clockwise-bold" className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Weekly Schedule, Shifts & Off Days Card */}
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                            <Icon icon="ph:calendar-blank-duotone" className="w-9 h-9 text-primary-600 dark:text-primary-400 shrink-0" />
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
                        <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-full sm:w-auto sm:self-start">
                            <button
                                type="button"
                                onClick={() => toggleShiftsMode(false)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap text-center transition-all ${!sc.shiftsEnabled
                                    ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                                    }`}
                            >
                                Single Shift
                            </button>
                            <button
                                type="button"
                                onClick={() => toggleShiftsMode(true)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap text-center transition-all ${sc.shiftsEnabled
                                    ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                                    }`}
                            >
                                <span className="sm:hidden">2 Shifts</span>
                                <span className="hidden sm:inline">2 Shifts (Morning &amp; Afternoon)</span>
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
                                    className={`px-3.5 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors ${isOff
                                        ? "bg-slate-50/70 dark:bg-slate-900/40"
                                        : "bg-white dark:bg-[#14161F]"
                                        }`}
                                >
                                    <div className="flex flex-wrap items-center justify-between lg:justify-start gap-2 sm:gap-3 shrink-0">
                                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 sm:w-24 shrink-0">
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
                                                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${cfg.status === opt.id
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
                                                            className={`px-2 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${selectedHalfShift === shiftOpt.id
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
                                                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                                                    <span className="text-xs font-medium text-slate-500 shrink-0">
                                                        {sc.shiftsEnabled ? "Morning:" : "Hours:"}
                                                    </span>
                                                    <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                                                        <input
                                                            type="time"
                                                            value={cfg.startTime || "08:00"}
                                                            onChange={(e) => updateDaySchedule(day, { startTime: e.target.value })}
                                                            className="flex-1 sm:flex-none min-w-0 px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                                        />
                                                        <span className="text-xs text-slate-400 shrink-0">to</span>
                                                        <input
                                                            type="time"
                                                            value={cfg.endTime || "14:00"}
                                                            onChange={(e) => updateDaySchedule(day, { endTime: e.target.value })}
                                                            className="flex-1 sm:flex-none min-w-0 px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                                        />
                                                    </div>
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
                                                    <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto lg:pl-2 lg:border-l border-slate-200 dark:border-slate-700">
                                                        <span className="text-xs font-medium text-secondary-600 dark:text-secondary-400 shrink-0">
                                                            Afternoon:
                                                        </span>
                                                        <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                                                            <input
                                                                type="time"
                                                                value={cfg.afternoonStart || "14:00"}
                                                                onChange={(e) => updateDaySchedule(day, { afternoonStart: e.target.value })}
                                                                className="flex-1 sm:flex-none min-w-0 px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                                            />
                                                            <span className="text-xs text-slate-400 shrink-0">to</span>
                                                            <input
                                                                type="time"
                                                                value={cfg.afternoonEnd || "19:00"}
                                                                onChange={(e) => updateDaySchedule(day, { afternoonEnd: e.target.value })}
                                                                className="flex-1 sm:flex-none min-w-0 px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                                            />
                                                        </div>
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
                            className="btn-primary w-full sm:w-auto justify-center px-8 text-sm shadow-xl shadow-indigo-100 dark:shadow-none"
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
                imageSrc={rawCropSrc}
                onClose={() => {
                    setCropModalOpen(false);
                    setRawCropSrc(null);
                }}
                onCrop={handleImageCropped}
                title={
                    cropTarget === "portrait"
                        ? "Crop Portrait Header (1600 × 200 px)"
                        : cropTarget === "landscape"
                            ? "Crop Landscape Header (2400 × 200 px)"
                            : "Crop Institute Logo"
                }
                subtitle={
                    cropTarget === "portrait"
                        ? "Exact 8:1 portrait document header (1600 × 200 px). Drag to reposition and zoom to fit."
                        : cropTarget === "landscape"
                            ? "Exact 12:1 landscape document header (2400 × 200 px). Drag to reposition and zoom to fit."
                            : "Cropped as a square (1:1) for the sidebar. Drag to reposition and zoom to fit."
                }
                circular={false}
                aspect={
                    cropTarget === "portrait"
                        ? 1600 / 200
                        : cropTarget === "landscape"
                            ? 2400 / 200
                            : 1
                }
                outputWidth={
                    cropTarget === "portrait"
                        ? 1600
                        : cropTarget === "landscape"
                            ? 2400
                            : 512
                }
                outputType="image/png"
            />
        </div>
    );
};

export default SchoolProfile;
