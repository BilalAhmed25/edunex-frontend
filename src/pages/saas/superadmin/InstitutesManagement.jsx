import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from "recharts";
import { get, post, put, del } from "@/lib/apiClient";
import { logOut } from "@/store/api/auth/authSlice";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/ui/Icon";
import Badge from "@/components/ui/Badge";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Checkbox from "@/components/ui/Checkbox";
import { toast } from "react-toastify";
import LogoLight from "@/assets/images/logo/logo-light.png";

const generateStrongPassword = (length = 12) => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$!";
    let pass = "";
    for (let i = 0; i < length; i++) {
        pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pass;
};

const formatMinutes = (mins) => {
    const n = Number(mins || 0);
    if (n <= 0) return "0m";
    if (n < 60) return `${Math.round(n)}m`;
    const hrs = Math.floor(n / 60);
    const rem = Math.round(n % 60);
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
};

const formatDateTime = (val) => {
    if (!val) return "—";
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getStatusBadgeClass = (status) => {
    switch ((status || "").toLowerCase()) {
        case "active":
            return "bg-success-500/15 text-success-600 dark:text-success-400";
        case "suspended":
        case "inactive":
            return "bg-danger-500/15 text-danger-600 dark:text-danger-400";
        default:
            return "bg-slate-500/15 text-slate-600 dark:text-slate-300";
    }
};

const emptyOnboardForm = {
    name: "",
    email: "",
    phone: "",
    address: "",
    adminEmail: "",
    adminPassword: "",
    notes: "",
    sendWelcomeEmail: false,
};

const InstitutesManagement = () => {
    const { isAuth, user } = useSelector((state) => state.auth);
    const isSuperAdmin = Boolean(
        isAuth &&
            user &&
            (String(user.RoleName || "").trim().toLowerCase().replace(/\s+/g, "") === "superadmin" ||
                Number(user.RoleID) === 1)
    );
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [schools, setSchools] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState("traffic");

    // Selected institute & details full-screen popup
    const [selectedSchoolId, setSelectedSchoolId] = useState(null);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [analytics, setAnalytics] = useState({ timeline: [], recentSessions: [] });
    const [analyticsLoading, setAnalyticsLoading] = useState(false);
    const [chartMetric, setChartMetric] = useState("traffic"); // 'traffic' | 'time'

    // Inline admin actions inside selected institute panel
    const [resetTargetAdmin, setResetTargetAdmin] = useState(null);
    const [resetNewPassword, setResetNewPassword] = useState("");
    const [resetSendEmail, setResetSendEmail] = useState(false);
    const [showResetPass, setShowResetPass] = useState(false);
    const [resetSubmitting, setResetSubmitting] = useState(false);

    const [showAddAdminForm, setShowAddAdminForm] = useState(false);
    const [newAdminForm, setNewAdminForm] = useState({
        email: "",
        password: "",
        sendWelcomeEmail: false,
    });
    const [addingAdmin, setAddingAdmin] = useState(false);

    // Onboard Modal
    const [onboardOpen, setOnboardOpen] = useState(false);
    const [onboardForm, setOnboardForm] = useState(emptyOnboardForm);
    const [showOnboardPass, setShowOnboardPass] = useState(false);
    const [onboardSubmitting, setOnboardSubmitting] = useState(false);

    // Edit Institute Modal
    const [editOpen, setEditOpen] = useState(false);
    const [editForm, setEditForm] = useState({});
    const [editSubmitting, setEditSubmitting] = useState(false);
    const [exportingSchoolId, setExportingSchoolId] = useState(null);

    // Delete Institute Confirmation Modal
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [deletingSchool, setDeletingSchool] = useState(false);

    // Delete Admin Account & Record Migration Modal
    const [deleteAdminModalOpen, setDeleteAdminModalOpen] = useState(false);
    const [deleteTargetAdmin, setDeleteTargetAdmin] = useState(null);
    const [adminRefsLoading, setAdminRefsLoading] = useState(false);
    const [adminRefs, setAdminRefs] = useState({ totalRecords: 0, tables: [], eligibleAdmins: [] });
    const [migrateToUserId, setMigrateToUserId] = useState("");
    const [deletingAdmin, setDeletingAdmin] = useState(false);

    // Quick Reset Password Modal (any institute)
    const [quickResetOpen, setQuickResetOpen] = useState(false);
    const [quickResetSchoolId, setQuickResetSchoolId] = useState("");
    const [quickResetAdminId, setQuickResetAdminId] = useState("");
    const [quickResetPassword, setQuickResetPassword] = useState("");
    const [quickResetSendEmail, setQuickResetSendEmail] = useState(false);
    const [showQuickResetPass, setShowQuickResetPass] = useState(false);
    const [quickResetSubmitting, setQuickResetSubmitting] = useState(false);

    // Guard: redirect to dedicated Master Admin login if not authenticated as SuperAdmin
    useEffect(() => {
        if (!isSuperAdmin) {
            navigate("/superadmin/login", { replace: true });
        }
    }, [isSuperAdmin, navigate]);

    const fetchSchools = async () => {
        try {
            setLoading(true);
            const res = await get("/superadmin/schools");
            const list = Array.isArray(res.data) ? res.data : [];
            setSchools(list);
        } catch (err) {
            toast.error(err.response?.data || "Failed to load institutes");
        } finally {
            setLoading(false);
        }
    };

    const openDetailsModal = (school) => {
        setSelectedSchoolId(school.ID);
        setDetailsOpen(true);
    };

    useEffect(() => {
        if (isSuperAdmin) {
            fetchSchools();
        }
    }, [isSuperAdmin]);

    const fetchInstituteAnalytics = async (schoolId) => {
        if (!schoolId) return;
        try {
            setAnalyticsLoading(true);
            const res = await get(`/superadmin/schools/${schoolId}/analytics`);
            setAnalytics(res.data || { timeline: [], recentSessions: [] });
        } catch (err) {
            setAnalytics({ timeline: [], recentSessions: [] });
        } finally {
            setAnalyticsLoading(false);
        }
    };

    useEffect(() => {
        if (detailsOpen && selectedSchoolId && isSuperAdmin) {
            setResetTargetAdmin(null);
            setShowAddAdminForm(false);
            fetchInstituteAnalytics(selectedSchoolId);
        }
    }, [detailsOpen, selectedSchoolId, isSuperAdmin]);

    const selectedSchool = useMemo(
        () => schools.find((s) => s.ID === selectedSchoolId) || null,
        [schools, selectedSchoolId]
    );

    const platformStats = useMemo(() => {
        const totalInstitutes = schools.length;
        const activeInstitutes = schools.filter(
            (s) => (s.Status || "active").toLowerCase() === "active"
        ).length;
        const totalPageViews30d = schools.reduce((sum, s) => sum + Number(s.PageViews30d || 0), 0);
        const totalRequests30d = schools.reduce((sum, s) => sum + Number(s.TotalRequests30d || 0), 0);
        const totalTraffic30d = totalPageViews30d + totalRequests30d;

        const withLoginData = schools.filter((s) => Number(s.AvgDailyLoginMinutes || 0) > 0);
        const avgLoginMinutes =
            withLoginData.length > 0
                ? withLoginData.reduce((sum, s) => sum + Number(s.AvgDailyLoginMinutes || 0), 0) /
                withLoginData.length
                : 0;

        const sortedByTraffic = [...schools].sort(
            (a, b) => Number(b.TrafficScore30d || 0) - Number(a.TrafficScore30d || 0)
        );
        const topTrafficSchool = sortedByTraffic[0] || null;

        return {
            totalInstitutes,
            activeInstitutes,
            totalPageViews30d,
            totalRequests30d,
            totalTraffic30d,
            avgLoginMinutes,
            topTrafficSchool,
            trafficLeaderboard: sortedByTraffic.slice(0, 6),
        };
    }, [schools]);

    const filteredSchools = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const filtered = schools.filter((s) => {
            if (!q) return true;
            const adminMatch = (s.Admins || []).some(
                (a) => (a.Email || "").toLowerCase().includes(q) || String(a.ID).includes(q)
            );
            return (
                String(s.ID).includes(q) ||
                (s.Name || "").toLowerCase().includes(q) ||
                (s.Email || "").toLowerCase().includes(q) ||
                adminMatch
            );
        });

        return filtered.sort((a, b) => {
            if (sortBy === "traffic") return Number(b.TrafficScore30d || 0) - Number(a.TrafficScore30d || 0);
            if (sortBy === "time") return Number(b.AvgDailyLoginMinutes || 0) - Number(a.AvgDailyLoginMinutes || 0);
            if (sortBy === "students") return Number(b.StudentCount || 0) - Number(a.StudentCount || 0);
            return Number(b.ID) - Number(a.ID);
        });
    }, [schools, searchQuery, sortBy]);

    const quickResetSchoolObj = useMemo(
        () => schools.find((s) => String(s.ID) === String(quickResetSchoolId)),
        [schools, quickResetSchoolId]
    );

    const copyToClipboard = (text, label = "Copied") => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        toast.info(`${label} copied to clipboard`);
    };

    const handleSignOut = () => {
        dispatch(logOut());
        navigate("/superadmin/login", { replace: true });
    };

    // â”€â”€ Onboard New Institute â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const handleOnboardSubmit = async (e) => {
        e.preventDefault();
        if (!onboardForm.name || !onboardForm.adminEmail || !onboardForm.adminPassword) {
            toast.warning("Please fill in institute name and admin credentials.");
            return;
        }
        try {
            setOnboardSubmitting(true);
            const res = await post("/superadmin/create-school", onboardForm);
            toast.success(`Institute onboarded (#${res.data?.schoolID})`);
            setOnboardOpen(false);
            setOnboardForm(emptyOnboardForm);
            await fetchSchools();
            if (res.data?.schoolID) setSelectedSchoolId(res.data.schoolID);
        } catch (err) {
            toast.error(err.response?.data || "Failed to onboard institute");
        } finally {
            setOnboardSubmitting(false);
        }
    };

    // â”€â”€ Edit Selected Institute â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const openEditModal = (school) => {
        setEditForm({
            name: school.Name || "",
            email: school.Email || "",
            phone: school.Phone || "",
            address: school.Address || "",
            status: school.Status || "active",
            notes: school.Notes || "",
        });
        setEditOpen(true);
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (!selectedSchool) return;
        try {
            setEditSubmitting(true);
            await put(`/superadmin/schools/${selectedSchool.ID}`, {
                ...editForm,
                subscriptionStatus: editForm.status === "active" ? "active" : "suspended",
            });
            toast.success("Institute updated");
            setEditOpen(false);
            fetchSchools();
        } catch (err) {
            toast.error(err.response?.data || "Failed to update institute");
        } finally {
            setEditSubmitting(false);
        }
    };

    const handleQuickToggleSchoolStatus = async (school) => {
        const nextStatus = (school.Status || "active") === "active" ? "suspended" : "active";
        try {
            await put(`/superadmin/schools/${school.ID}`, {
                name: school.Name,
                email: school.Email,
                phone: school.Phone,
                address: school.Address,
                status: nextStatus,
                subscriptionStatus: nextStatus,
                notes: school.Notes,
            });
            toast.success(`${school.Name} marked ${nextStatus}`);
            fetchSchools();
        } catch (err) {
            toast.error(err.response?.data || "Failed to update status");
        }
    };

    const handleExportInstituteData = async (school) => {
        if (!school) return;
        try {
            setExportingSchoolId(school.ID);
            const res = await get(`/superadmin/schools/${school.ID}/export`, {
                responseType: "blob",
            });
            const disposition = res.headers?.["content-disposition"] || "";
            const match = disposition.match(/filename="?([^"]+)"?/i);
            const filename =
                match?.[1] ||
                `edunex_institute_${school.ID}_export_${new Date().toISOString().split("T")[0]}.zip`;

            const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/zip" }));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            toast.success(`Exported ${school.Name} (SQL + XLSX archive)`);
        } catch (err) {
            toast.error("Failed to export institute data");
        } finally {
            setExportingSchoolId(null);
        }
    };

    const handleDeleteInstitute = async (e) => {
        e.preventDefault();
        if (!selectedSchool) return;
        const expected = (selectedSchool.Name || "").trim().toLowerCase();
        if (deleteConfirmText.trim().toLowerCase() !== expected) {
            toast.warning(`Please type "${expected}" to confirm permanent deletion.`);
            return;
        }
        try {
            setDeletingSchool(true);
            const res = await del(`/superadmin/schools/${selectedSchool.ID}`);
            const data = res.data || {};
            const cloudInfo = data.cloudinary
                ? `, ${data.cloudinary.deleted || 0} Cloudinary file(s) removed`
                : "";
            toast.success(
                `Deleted "${selectedSchool.Name}" (${data.rowsDeleted || 0} DB rows${cloudInfo})`
            );
            setDeleteModalOpen(false);
            setDeleteConfirmText("");
            setDetailsOpen(false);
            setSelectedSchoolId(null);
            fetchSchools();
        } catch (err) {
            toast.error(err.response?.data || "Failed to delete institute");
        } finally {
            setDeletingSchool(false);
        }
    };

    // â”€â”€ Inline Admin Actions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const handleResetAdminPassword = async (e) => {
        e.preventDefault();
        if (!resetTargetAdmin) return;
        if (!resetNewPassword || resetNewPassword.length < 6) {
            toast.warning("Password must be at least 6 characters.");
            return;
        }
        try {
            setResetSubmitting(true);
            const res = await put(`/superadmin/admins/${resetTargetAdmin.ID}/reset-password`, {
                newPassword: resetNewPassword,
                sendEmailNotification: resetSendEmail,
            });
            toast.success(
                `Password reset for ${resetTargetAdmin.Email}` +
                (resetSendEmail ? (res.data?.emailSent ? " (email sent)" : " (SMTP not configured)") : "")
            );
            setResetTargetAdmin(null);
            setResetNewPassword("");
            setResetSendEmail(false);
        } catch (err) {
            toast.error(err.response?.data || "Failed to reset password");
        } finally {
            setResetSubmitting(false);
        }
    };

    const handleToggleAdminStatus = async (admin) => {
        const nextStatus = admin.Status === "active" ? "inactive" : "active";
        try {
            await put(`/superadmin/admins/${admin.ID}/status`, { status: nextStatus });
            toast.success(`${admin.Email} marked ${nextStatus}`);
            fetchSchools();
        } catch (err) {
            toast.error(err.response?.data || "Failed to update admin status");
        }
    };

    const openDeleteAdminModal = async (admin) => {
        setDeleteTargetAdmin(admin);
        setAdminRefs({ totalRecords: 0, tables: [], eligibleAdmins: [] });
        setMigrateToUserId("");
        setDeleteAdminModalOpen(true);

        try {
            setAdminRefsLoading(true);
            const res = await get(`/superadmin/admins/${admin.ID}/references`);
            const data = res.data || { totalRecords: 0, tables: [], eligibleAdmins: [] };
            setAdminRefs(data);
            if (data.totalRecords > 0 && data.eligibleAdmins?.length > 0) {
                setMigrateToUserId(String(data.eligibleAdmins[0].ID));
            }
        } catch (err) {
            toast.error(err.response?.data || "Failed to check associated records");
        } finally {
            setAdminRefsLoading(false);
        }
    };

    const handleConfirmDeleteAdmin = async (e) => {
        e.preventDefault();
        if (!deleteTargetAdmin) return;
        try {
            setDeletingAdmin(true);
            const res = await del(`/superadmin/admins/${deleteTargetAdmin.ID}`, {
                data: { migrateToUserId: migrateToUserId ? Number(migrateToUserId) : null },
            });
            toast.success(res.data?.message || `Admin ${deleteTargetAdmin.Email} deleted`);
            setDeleteAdminModalOpen(false);
            setDeleteTargetAdmin(null);
            fetchSchools();
        } catch (err) {
            toast.error(err.response?.data || "Failed to delete admin account");
        } finally {
            setDeletingAdmin(false);
        }
    };

    const handleAddAdmin = async (e) => {
        e.preventDefault();
        if (!selectedSchool) return;
        try {
            setAddingAdmin(true);
            await post(`/superadmin/schools/${selectedSchool.ID}/admins`, newAdminForm);
            toast.success(`Admin ${newAdminForm.email} added`);
            setShowAddAdminForm(false);
            setNewAdminForm({ email: "", password: "", sendWelcomeEmail: false });
            fetchSchools();
        } catch (err) {
            toast.error(err.response?.data || "Failed to add admin");
        } finally {
            setAddingAdmin(false);
        }
    };

    // â”€â”€ Quick Reset Password Modal (Any Institute) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const openQuickResetModal = () => {
        const target = selectedSchool || schools[0];
        setQuickResetSchoolId(target ? String(target.ID) : "");
        setQuickResetAdminId(target?.Admins?.[0] ? String(target.Admins[0].ID) : "");
        setQuickResetPassword(generateStrongPassword());
        setQuickResetSendEmail(false);
        setShowQuickResetPass(true);
        setQuickResetOpen(true);
    };

    const handleQuickSchoolChange = (schoolId) => {
        setQuickResetSchoolId(schoolId);
        const found = schools.find((s) => String(s.ID) === String(schoolId));
        setQuickResetAdminId(found?.Admins?.[0] ? String(found.Admins[0].ID) : "");
    };

    const handleQuickResetSubmit = async (e) => {
        e.preventDefault();
        if (!quickResetAdminId || quickResetPassword.length < 6) {
            toast.warning("Select an admin and enter at least 6 characters.");
            return;
        }
        try {
            setQuickResetSubmitting(true);
            await put(`/superadmin/admins/${quickResetAdminId}/reset-password`, {
                newPassword: quickResetPassword,
                sendEmailNotification: quickResetSendEmail,
            });
            toast.success("Admin password reset successfully");
            setQuickResetOpen(false);
        } catch (err) {
            toast.error(err.response?.data || "Failed to reset password");
        } finally {
            setQuickResetSubmitting(false);
        }
    };

    if (!isSuperAdmin) return null;

    return (
        <div className="min-h-screen bg-[#F5F6FA] dark:bg-[#0B0D14] text-slate-900 dark:text-slate-100">
            {/* ── Standalone Top Bar (No Sidebar) ──────────────────────────── */}
            <header className="sticky top-0 z-30 bg-gradient-to-r from-[#1A0A4A] via-[#3B158A] to-[#5B21B6] text-white shadow-md">
                <div className="w-full pl-3.5 pr-3.5 sm:pl-8 sm:pr-8 h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
                    <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                        <img
                            src={LogoLight}
                            alt="Edunex"
                            className="h-10 sm:h-11 md:h-12 w-auto object-contain shrink-0"
                        />
                        <span className="hidden sm:inline-block h-5 w-px bg-white/20" />
                        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-secondary-300 truncate">
                            Master Console
                        </span>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                        <button
                            type="button"
                            onClick={openQuickResetModal}
                            title="Reset Admin Password"
                            aria-label="Reset Admin Password"
                            className="inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors"
                        >
                            <Icon icon="ph:key-bold" className="text-base sm:text-sm" />
                            <span className="hidden md:inline">Reset Admin Password</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setOnboardForm({
                                    ...emptyOnboardForm,
                                    adminPassword: generateStrongPassword(),
                                });
                                setShowOnboardPass(true);
                                setOnboardOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 h-9 sm:h-auto px-2.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-semibold bg-secondary-500 hover:bg-secondary-600 text-white shadow-sm transition-colors whitespace-nowrap"
                        >
                            <Icon icon="ph:plus-bold" className="text-sm" />
                            <span className="hidden sm:inline">Onboard Institute</span>
                            <span className="sm:hidden">Onboard</span>
                        </button>

                        <button
                            type="button"
                            onClick={fetchSchools}
                            title="Refresh data"
                            aria-label="Refresh data"
                            className="inline-flex items-center justify-center h-9 w-9 sm:h-auto sm:w-auto sm:p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                        >
                            <Icon icon="ph:arrows-clockwise-bold" className="text-base" />
                        </button>

                        <button
                            type="button"
                            onClick={handleSignOut}
                            title="Sign out"
                            aria-label="Sign out"
                            className="inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:w-auto sm:h-auto sm:px-3 sm:py-2 rounded-lg text-xs font-medium bg-danger-500/20 hover:bg-danger-500/35 text-red-100 border border-red-400/25 transition-colors"
                        >
                            <Icon icon="ph:sign-out-bold" className="text-base sm:text-sm" />
                            <span className="hidden md:inline">Sign out</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* ── Main Content Container ───────────────────────────────────── */}
            <main className="w-full pl-3.5 pr-3.5 sm:pl-8 sm:pr-8 py-4 sm:py-5 space-y-4 sm:space-y-5">
                {/* Platform Summary Strip */}
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4">
                    <div className="rounded-xl border border-primary-300/70 dark:border-primary-500/35 bg-gradient-to-br from-primary-200/80 via-primary-100/55 to-primary-50/40 dark:from-primary-500/30 dark:via-primary-500/15 dark:to-[#14161F] p-3 sm:px-3.5 sm:py-3">
                        <div className="flex items-start sm:items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mb-0 truncate">
                                    Institutes
                                </p>
                                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mt-1">
                                    <h3 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                        {platformStats.totalInstitutes}
                                    </h3>
                                    <span className="text-[11px] sm:text-xs text-primary-600 dark:text-primary-400 font-medium">
                                        {platformStats.activeInstitutes} active
                                    </span>
                                </div>
                            </div>
                            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-primary-500/12 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                                <Icon icon="ph:buildings-duotone" className="text-lg sm:text-xl" />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-secondary-300/70 dark:border-secondary-500/35 bg-gradient-to-br from-secondary-200/80 via-secondary-100/55 to-secondary-50/40 dark:from-secondary-500/30 dark:via-secondary-500/15 dark:to-[#14161F] p-3 sm:px-3.5 sm:py-3">
                        <div className="flex items-start sm:items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mb-0 truncate">
                                    30d Traffic
                                </p>
                                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mt-1">
                                    <h3 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                        {platformStats.totalTraffic30d.toLocaleString()}
                                    </h3>
                                    <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                                        {platformStats.totalPageViews30d.toLocaleString()} views
                                    </span>
                                </div>
                            </div>
                            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-secondary-500/12 text-secondary-600 dark:text-secondary-400 flex items-center justify-center shrink-0">
                                <Icon icon="ph:chart-line-up-duotone" className="text-lg sm:text-xl" />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-amber-300/70 dark:border-amber-500/35 bg-gradient-to-br from-amber-200/80 via-amber-100/55 to-amber-50/40 dark:from-amber-500/30 dark:via-amber-500/15 dark:to-[#14161F] p-3 sm:px-3.5 sm:py-3">
                        <div className="flex items-start sm:items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mb-0 truncate">
                                    Avg. Login / Day
                                </p>
                                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mt-1">
                                    <h3 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-none mb-0">
                                        {formatMinutes(platformStats.avgLoginMinutes)}
                                    </h3>
                                    <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                                        per institute
                                    </span>
                                </div>
                            </div>
                            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                <Icon icon="ph:clock-duotone" className="text-lg sm:text-xl" />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-emerald-300/70 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-200/80 via-emerald-100/55 to-emerald-50/40 dark:from-emerald-500/30 dark:via-emerald-500/15 dark:to-[#14161F] p-3 sm:px-3.5 sm:py-3">
                        <div className="flex items-start sm:items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mb-0 truncate">
                                    Top Traffic
                                </p>
                                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mt-1">
                                    <h3 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-white truncate max-w-full leading-tight mb-0">
                                        {platformStats.topTrafficSchool?.Name || "—"}
                                    </h3>
                                    <span className="text-[11px] sm:text-xs text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">
                                        {platformStats.topTrafficSchool
                                            ? `${platformStats.topTrafficSchool.TrafficSharePct || 0}%`
                                            : "0%"}
                                    </span>
                                </div>
                            </div>
                            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                <Icon icon="ph:trophy-duotone" className="text-lg sm:text-xl" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Institutes Directory List (Full Width) ─────────────────── */}
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 overflow-hidden">
                    <div className="pb-3.5 sm:pb-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-0">
                                Institutes
                            </h2>
                            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-300">
                                {filteredSchools.length}
                            </span>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <div className="relative sm:w-72">
                                <Icon
                                    icon="ph:magnifying-glass"
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base"
                                />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search institute, ID, or admin..."
                                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary-500"
                                />
                            </div>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary-500"
                            >
                                <option value="traffic">Sort: Highest Traffic</option>
                                <option value="time">Sort: Avg. Login Time</option>
                                <option value="students">Sort: Students</option>
                                <option value="newest">Sort: Newest</option>
                            </select>
                        </div>
                    </div>

                    {loading ? (
                        <div className="py-16 text-center text-sm text-slate-500">
                            Loading institutes...
                        </div>
                    ) : filteredSchools.length === 0 ? (
                        <div className="py-16 text-center text-sm text-slate-500">
                            No institutes found.
                        </div>
                    ) : (
                        <>
                            {/* Mobile / Tablet Card View */}
                            <div className="lg:hidden divide-y divide-slate-100 dark:divide-slate-800/80 pt-1">
                                {filteredSchools.map((school) => {
                                    const initials = (school.Name || "IN")
                                        .split(" ")
                                        .map((w) => w[0])
                                        .join("")
                                        .slice(0, 2)
                                        .toUpperCase();
                                    return (
                                        <div
                                            key={school.ID}
                                            className="py-3.5 first:pt-3 last:pb-1 space-y-3"
                                        >
                                            <div className="flex items-start justify-between gap-2.5">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    {school.LogoUrl ? (
                                                        <img
                                                            src={school.LogoUrl}
                                                            alt={school.Name}
                                                            className="h-11 w-11 rounded-xl object-contain bg-white border border-slate-200 dark:border-slate-700 p-1 shrink-0"
                                                        />
                                                    ) : (
                                                        <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-primary-100 to-secondary-100 dark:from-primary-500/20 dark:to-secondary-500/20 border border-primary-200/60 dark:border-primary-500/20 text-primary-700 dark:text-primary-300 font-bold text-sm flex items-center justify-center shrink-0">
                                                            {initials}
                                                        </div>
                                                    )}
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                            <span className="text-[11px] font-mono font-semibold text-slate-400 shrink-0">
                                                                #{school.ID}
                                                            </span>
                                                            <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                                {school.Name}
                                                            </span>
                                                        </div>
                                                        <div className="text-xs text-slate-500 truncate mt-0.5">
                                                            {school.Email || school.Phone || "No contact info"}
                                                        </div>
                                                    </div>
                                                </div>
                                                <Badge
                                                    label={school.Status || "active"}
                                                    className={`capitalize shrink-0 ${getStatusBadgeClass(school.Status || "active")}`}
                                                />
                                            </div>

                                            <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 p-2.5 text-xs">
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-medium text-slate-400 mb-0.5">Users</p>
                                                    <p className="font-semibold text-slate-800 dark:text-slate-100 mb-0 truncate">
                                                        {school.StudentCount ?? 0} stu
                                                    </p>
                                                    <p className="text-[11px] text-slate-500 mb-0 truncate">
                                                        {school.StaffCount ?? 0} staff
                                                    </p>
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-medium text-slate-400 mb-0.5">30d Traffic</p>
                                                    <div className="flex items-baseline gap-1">
                                                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                                                            {Number(school.TrafficScore30d || 0).toLocaleString()}
                                                        </span>
                                                        <span className="text-[10px] font-semibold text-primary-600 dark:text-primary-400">
                                                            {school.TrafficSharePct || 0}%
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden mt-1">
                                                        <div
                                                            className="h-full rounded-full bg-gradient-to-r from-primary-500 to-secondary-500"
                                                            style={{
                                                                width: `${Math.min(100, Math.max(2, school.TrafficSharePct || 0))}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-medium text-slate-400 mb-0.5">Avg. Login</p>
                                                    <p className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100 mb-0">
                                                        <Icon icon="ph:clock" className="text-primary-500 shrink-0" />
                                                        <span>{formatMinutes(school.AvgDailyLoginMinutes)}</span>
                                                    </p>
                                                    <p className="text-[11px] text-slate-500 mb-0">
                                                        {(school.Admins || []).length} admin(s)
                                                    </p>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => openDetailsModal(school)}
                                                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white shadow-sm transition-colors"
                                            >
                                                <Icon icon="ph:eye-bold" className="text-sm" />
                                                View Details
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Desktop Table View */}
                            <div className="hidden lg:block overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-200/80 dark:divide-slate-800">
                                    <thead className="bg-slate-50/80 dark:bg-slate-900/50">
                                        <tr>
                                            <th className="px-3.5 py-3 text-left text-xs font-semibold text-slate-500">
                                                Institute
                                            </th>
                                            <th className="px-3.5 py-3 text-left text-xs font-semibold text-slate-500">
                                                Users
                                            </th>
                                            <th className="px-3.5 py-3 text-left text-xs font-semibold text-slate-500">
                                                30d Traffic Share
                                            </th>
                                            <th className="px-3.5 py-3 text-left text-xs font-semibold text-slate-500">
                                                Avg. Login / Day
                                            </th>
                                            <th className="px-3.5 py-3 text-left text-xs font-semibold text-slate-500">
                                                Status
                                            </th>
                                            <th className="px-3.5 py-3 text-right text-xs font-semibold text-slate-500">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                        {filteredSchools.map((school) => {
                                            const initials = (school.Name || "IN")
                                                .split(" ")
                                                .map((w) => w[0])
                                                .join("")
                                                .slice(0, 2)
                                                .toUpperCase();
                                            return (
                                                <tr
                                                    key={school.ID}
                                                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
                                                >
                                                    <td className="px-3.5 py-3.5">
                                                        <div className="flex items-center gap-3.5">
                                                            {school.LogoUrl ? (
                                                                <img
                                                                    src={school.LogoUrl}
                                                                    alt={school.Name}
                                                                    className="h-11 w-11 rounded-xl object-contain bg-white border border-slate-200 dark:border-slate-700 p-1 shrink-0"
                                                                />
                                                            ) : (
                                                                <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-primary-100 to-secondary-100 dark:from-primary-500/20 dark:to-secondary-500/20 border border-primary-200/60 dark:border-primary-500/20 text-primary-700 dark:text-primary-300 font-bold text-sm flex items-center justify-center shrink-0">
                                                                    {initials}
                                                                </div>
                                                            )}
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-xs font-mono font-semibold text-slate-400">
                                                                        #{school.ID}
                                                                    </span>
                                                                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                                        {school.Name}
                                                                    </span>
                                                                </div>
                                                                <div className="text-xs text-slate-500 truncate">
                                                                    {school.Email || school.Phone || "No contact info"}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="px-3.5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                                                        <div className="font-semibold text-slate-800 dark:text-slate-100">
                                                            {school.StudentCount ?? 0} students
                                                        </div>
                                                        <div className="text-xs text-slate-500">
                                                            {school.StaffCount ?? 0} staff &bull; {(school.Admins || []).length} admin(s)
                                                        </div>
                                                    </td>

                                                    <td className="px-3.5 py-3.5">
                                                        <div className="w-44 space-y-1">
                                                            <div className="flex items-center justify-between text-xs">
                                                                <span className="font-semibold text-slate-800 dark:text-slate-100">
                                                                    {Number(school.TrafficScore30d || 0).toLocaleString()}
                                                                </span>
                                                                <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                                                                    {school.TrafficSharePct || 0}%
                                                                </span>
                                                            </div>
                                                            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                                <div
                                                                    className="h-full rounded-full bg-gradient-to-r from-primary-500 to-secondary-500"
                                                                    style={{
                                                                        width: `${Math.min(100, Math.max(2, school.TrafficSharePct || 0))}%`,
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="px-3.5 py-3.5">
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                                                            <Icon icon="ph:clock" className="text-primary-500" />
                                                            {formatMinutes(school.AvgDailyLoginMinutes)}
                                                        </span>
                                                    </td>

                                                    <td className="px-3.5 py-3.5">
                                                        <Badge
                                                            label={school.Status || "active"}
                                                            className={`capitalize ${getStatusBadgeClass(school.Status || "active")}`}
                                                        />
                                                    </td>

                                                    <td className="px-3.5 py-3.5 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => openDetailsModal(school)}
                                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white shadow-sm transition-colors"
                                                        >
                                                            <Icon icon="ph:eye-bold" className="text-sm" />
                                                            View Details
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            </main>

            {/* â”€â”€ Almost-Full-Screen Institute Details Popup (Shared Modal) â”€â”€ */}
            <Modal
                activeModal={detailsOpen}
                onClose={() => setDetailsOpen(false)}
                title={
                    selectedSchool
                        ? `${selectedSchool.Name} (#${selectedSchool.ID})`
                        : "Institute Details"
                }
                fullScreen
            >
                {selectedSchool && (
                    <div className="space-y-4 sm:space-y-6">
                        {/* Institute Header Card */}
                        <div className="rounded-2xl bg-slate-50/70 dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4">
                            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 sm:gap-5">
                                <div className="flex flex-col sm:flex-row sm:items-stretch gap-3.5 sm:gap-5 min-w-0">
                                    {selectedSchool.LogoUrl ? (
                                        <div className="flex items-center shrink-0">
                                            <img
                                                src={selectedSchool.LogoUrl}
                                                alt={selectedSchool.Name}
                                                className="h-14 sm:h-full max-h-[120px] w-auto object-contain rounded-xl"
                                            />
                                        </div>
                                    ) : (
                                        <div className="h-14 w-14 sm:h-auto sm:w-20 rounded-xl bg-gradient-to-tr from-primary-100 to-secondary-100 dark:from-primary-500/20 dark:to-secondary-500/20 text-primary-700 dark:text-primary-300 font-bold text-lg sm:text-xl flex items-center justify-center shrink-0">
                                            {(selectedSchool.Name || "IN").slice(0, 2).toUpperCase()}
                                        </div>
                                    )}
                                    <div className="flex flex-col justify-center min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
                                                ID #{selectedSchool.ID}
                                            </span>
                                            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-0 break-words">
                                                {selectedSchool.Name}
                                            </h2>
                                            <Badge
                                                label={selectedSchool.Status || "active"}
                                                className={`capitalize ${getStatusBadgeClass(selectedSchool.Status || "active")}`}
                                            />
                                        </div>

                                        <div className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                                            {selectedSchool.Email && (
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <Icon icon="ph:envelope-simple-duotone" className="text-sm text-primary-500 shrink-0" />
                                                    <span className="break-all">{selectedSchool.Email}</span>
                                                </div>
                                            )}
                                            {selectedSchool.Phone && (
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <Icon icon="ph:phone-duotone" className="text-sm text-primary-500 shrink-0" />
                                                    <span className="break-words">{selectedSchool.Phone}</span>
                                                </div>
                                            )}
                                            {selectedSchool.Address && (
                                                <div className="flex items-start gap-2 min-w-0">
                                                    <Icon icon="ph:map-pin-duotone" className="text-sm text-primary-500 shrink-0 mt-0.5" />
                                                    <span className="break-words">{selectedSchool.Address}</span>
                                                </div>
                                            )}
                                            {selectedSchool.Notes && (
                                                <div className="flex items-start gap-2 min-w-0">
                                                    <Icon icon="ph:note-duotone" className="text-sm text-primary-500 shrink-0 mt-0.5" />
                                                    <span className="break-words">{selectedSchool.Notes}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:flex-wrap shrink-0">
                                    <button
                                        type="button"
                                        disabled={exportingSchoolId === selectedSchool.ID}
                                        onClick={() => handleExportInstituteData(selectedSchool)}
                                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-secondary-500/12 text-secondary-700 dark:text-secondary-400 hover:bg-secondary-500/20 disabled:opacity-60 transition-colors"
                                    >
                                        <Icon
                                            icon={
                                                exportingSchoolId === selectedSchool.ID
                                                    ? "ph:spinner-gap-bold"
                                                    : "ph:download-simple-bold"
                                            }
                                            className={exportingSchoolId === selectedSchool.ID ? "animate-spin" : ""}
                                        />
                                        {exportingSchoolId === selectedSchool.ID ? "Exporting..." : "Export Data"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(selectedSchool)}
                                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500/20 transition-colors"
                                    >
                                        <Icon icon="ph:pencil-simple-bold" />
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleQuickToggleSchoolStatus(selectedSchool)}
                                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${(selectedSchool.Status || "active") === "active"
                                                ? "bg-danger-500/10 text-danger-600 hover:bg-danger-500/20"
                                                : "bg-success-500/10 text-success-600 hover:bg-success-500/20"
                                            }`}
                                    >
                                        <Icon
                                            icon={
                                                (selectedSchool.Status || "active") === "active"
                                                    ? "ph:prohibit-bold"
                                                    : "ph:check-circle-bold"
                                            }
                                        />
                                        {(selectedSchool.Status || "active") === "active"
                                            ? "Suspend"
                                            : "Activate"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDeleteConfirmText("");
                                            setDeleteModalOpen(true);
                                        }}
                                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-danger-600 hover:bg-danger-700 text-white transition-colors"
                                    >
                                        <Icon icon="ph:trash-bold" />
                                        Delete
                                    </button>
                                </div>
                            </div>

                            {/* Selected Institute KPIs */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mt-4 sm:mt-5">
                                <div className="rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/80 p-3 sm:p-3.5">
                                    <p className="text-[11px] sm:text-xs font-medium text-slate-500 mb-1">Users</p>
                                    <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-0">
                                        {selectedSchool.StudentCount ?? 0}{" "}
                                        <span className="text-[11px] sm:text-xs font-normal text-slate-500">students</span>
                                    </p>
                                    <p className="text-[11px] sm:text-xs text-slate-500 mb-0">
                                        {selectedSchool.StaffCount ?? 0} staff &bull; {selectedSchool.UserCount ?? 0} logins
                                    </p>
                                </div>

                                <div className="rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/80 p-3 sm:p-3.5">
                                    <p className="text-[11px] sm:text-xs font-medium text-slate-500 mb-1">
                                        Avg. Login / Day
                                    </p>
                                    <p className="text-base sm:text-lg font-bold text-primary-600 dark:text-primary-400 mb-0">
                                        {formatMinutes(selectedSchool.AvgDailyLoginMinutes)}
                                    </p>
                                    <p className="text-[11px] sm:text-xs text-slate-500 mb-0">
                                        {selectedSchool.TotalSessions30d ?? 0} sessions (30d)
                                    </p>
                                </div>

                                <div className="rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/80 p-3 sm:p-3.5">
                                    <p className="text-[11px] sm:text-xs font-medium text-slate-500 mb-1">
                                        30d Traffic Share
                                    </p>
                                    <p className="text-base sm:text-lg font-bold text-secondary-600 dark:text-secondary-400 mb-0">
                                        {selectedSchool.TrafficSharePct || 0}%
                                    </p>
                                    <p className="text-[11px] sm:text-xs text-slate-500 mb-0">
                                        {Number(selectedSchool.PageViews30d || 0).toLocaleString()} views &bull;{" "}
                                        {Number(selectedSchool.TotalRequests30d || 0).toLocaleString()} hits
                                    </p>
                                </div>

                                <div className="rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/80 p-3 sm:p-3.5">
                                    <p className="text-[11px] sm:text-xs font-medium text-slate-500 mb-1">
                                        Active Today
                                    </p>
                                    <p className="text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 mb-0">
                                        {selectedSchool.ActiveUsersToday ?? 0}{" "}
                                        <span className="text-[11px] sm:text-xs font-normal text-slate-500">users</span>
                                    </p>
                                    <p className="text-[11px] sm:text-xs text-slate-500 mb-0">
                                        {selectedSchool.LoginsToday ?? 0} logins &bull;{" "}
                                        {selectedSchool.PageViewsToday ?? 0} views
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* 14-Day Traffic & Daily Login Time Chart */}
                        <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                        14-Day Activity &amp; Traffic Trend
                                    </h3>
                                    <p className="text-xs text-slate-500 mb-0">
                                        Track ad-monetizable page views, API activity, and daily login duration
                                    </p>
                                </div>
                                <div className="grid grid-cols-2 sm:inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1 w-full sm:w-auto">
                                    <button
                                        type="button"
                                        onClick={() => setChartMetric("traffic")}
                                        className={`px-3 py-1.5 sm:py-1 rounded-md text-xs font-medium transition-colors ${chartMetric === "traffic"
                                                ? "bg-white dark:bg-slate-700 text-primary-600 dark:text-white shadow-sm"
                                                : "text-slate-500"
                                            }`}
                                    >
                                        Traffic &amp; Views
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setChartMetric("time")}
                                        className={`px-3 py-1.5 sm:py-1 rounded-md text-xs font-medium transition-colors ${chartMetric === "time"
                                                ? "bg-white dark:bg-slate-700 text-primary-600 dark:text-white shadow-sm"
                                                : "text-slate-500"
                                            }`}
                                    >
                                        Login Time
                                    </button>
                                </div>
                            </div>

                            {analyticsLoading ? (
                                <div className="h-[200px] sm:h-[240px] flex items-center justify-center text-xs text-slate-500">
                                    Loading analytics...
                                </div>
                            ) : (
                                <div className="h-[200px] sm:h-[240px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={analytics.timeline || []} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="gradPrimary" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                                                </linearGradient>
                                                <linearGradient id="gradSecondary" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                                            <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                            <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" allowDecimals={false} />
                                            <Tooltip
                                                contentStyle={{
                                                    borderRadius: "10px",
                                                    border: "1px solid #e2e8f0",
                                                    fontSize: "12px",
                                                }}
                                            />
                                            {chartMetric === "traffic" ? (
                                                <>
                                                    <Area
                                                        type="monotone"
                                                        dataKey="totalRequests"
                                                        name="Total Requests"
                                                        stroke="#7C3AED"
                                                        strokeWidth={2}
                                                        fill="url(#gradPrimary)"
                                                    />
                                                    <Area
                                                        type="monotone"
                                                        dataKey="pageViews"
                                                        name="Page Views"
                                                        stroke="#06B6D4"
                                                        strokeWidth={2}
                                                        fill="url(#gradSecondary)"
                                                    />
                                                </>
                                            ) : (
                                                <Area
                                                    type="monotone"
                                                    dataKey="totalMinutes"
                                                    name="Total Login Mins"
                                                    stroke="#7C3AED"
                                                    strokeWidth={2}
                                                    fill="url(#gradPrimary)"
                                                />
                                            )}
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </div>

                        {/* Admin Accounts & Password Reset for Selected Institute */}
                        <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                        Institute Admin Accounts
                                    </h3>
                                    <p className="text-xs text-slate-500 mb-0">
                                        Reset passwords, add new admins, or manage access
                                    </p>
                                </div>
                                <Button
                                    text={showAddAdminForm ? "Close" : "Add Admin"}
                                    icon={showAddAdminForm ? "ph:x" : "ph:user-plus-bold"}
                                    className="btn-primary py-1.5 px-3 text-xs w-full sm:w-auto justify-center"
                                    onClick={() => {
                                        setShowAddAdminForm((v) => !v);
                                        setResetTargetAdmin(null);
                                        setNewAdminForm({
                                            email: "",
                                            password: generateStrongPassword(),
                                            sendWelcomeEmail: false,
                                        });
                                    }}
                                />
                            </div>

                            {showAddAdminForm && (
                                <form
                                    onSubmit={handleAddAdmin}
                                    className="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <input
                                            type="email"
                                            required
                                            placeholder="admin@institute.edu"
                                            value={newAdminForm.email}
                                            onChange={(e) =>
                                                setNewAdminForm({ ...newAdminForm, email: e.target.value })
                                            }
                                            className="form-control py-2 text-xs"
                                        />
                                        <div className="flex gap-1.5 min-w-0">
                                            <input
                                                type="text"
                                                required
                                                minLength={6}
                                                value={newAdminForm.password}
                                                onChange={(e) =>
                                                    setNewAdminForm({ ...newAdminForm, password: e.target.value })
                                                }
                                                className="form-control py-2 text-xs min-w-0"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => copyToClipboard(newAdminForm.password, "Password")}
                                                className="px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                                            >
                                                <Icon icon="ph:copy" />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <Button
                                            type="submit"
                                            text={addingAdmin ? "Creating..." : "Create Admin"}
                                            className="btn-primary py-1.5 px-4 text-xs w-full sm:w-auto justify-center"
                                            isLoading={addingAdmin}
                                        />
                                    </div>
                                </form>
                            )}

                            {resetTargetAdmin && (
                                <form
                                    onSubmit={handleResetAdminPassword}
                                    className="p-3.5 sm:p-4 rounded-xl bg-amber-500/5 border border-amber-500/30 space-y-3"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <span className="text-xs font-bold text-amber-700 dark:text-amber-400 break-all">
                                            Reset Password for {resetTargetAdmin.Email} (#{resetTargetAdmin.ID})
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setResetTargetAdmin(null)}
                                            className="text-slate-400 hover:text-slate-600 shrink-0"
                                        >
                                            <Icon icon="ph:x" />
                                        </button>
                                    </div>
                                    <div className="flex items-stretch gap-1.5 sm:gap-2">
                                        <div className="relative flex-1 min-w-0">
                                            <input
                                                type={showResetPass ? "text" : "password"}
                                                required
                                                minLength={6}
                                                value={resetNewPassword}
                                                onChange={(e) => setResetNewPassword(e.target.value)}
                                                placeholder="New password (min 6 chars)"
                                                className="form-control py-2 pr-9 text-xs"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowResetPass((v) => !v)}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                                            >
                                                <Icon icon={showResetPass ? "ph:eye-slash" : "ph:eye"} />
                                            </button>
                                        </div>
                                        <button
                                            type="button"
                                            title="Generate"
                                            onClick={() => {
                                                setResetNewPassword(generateStrongPassword());
                                                setShowResetPass(true);
                                            }}
                                            className="px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                                        >
                                            <Icon icon="ph:arrows-clockwise" />
                                        </button>
                                        <button
                                            type="button"
                                            title="Copy"
                                            onClick={() => copyToClipboard(resetNewPassword, "Password")}
                                            className="px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                                        >
                                            <Icon icon="ph:copy" />
                                        </button>
                                    </div>
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={resetSendEmail}
                                                onChange={(e) => setResetSendEmail(e.target.checked)}
                                                className="rounded"
                                            />
                                            Email new password to admin
                                        </label>
                                        <Button
                                            type="submit"
                                            text={resetSubmitting ? "Resetting..." : "Confirm Reset"}
                                            className="btn-warning py-1.5 px-4 text-xs w-full sm:w-auto justify-center"
                                            isLoading={resetSubmitting}
                                        />
                                    </div>
                                </form>
                            )}

                            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
                                {(selectedSchool.Admins || []).length === 0 ? (
                                    <div className="p-6 text-center text-xs text-slate-500">
                                        No admin accounts found for this institute.
                                    </div>
                                ) : (
                                    (selectedSchool.Admins || []).map((admin) => (
                                        <div
                                            key={admin.ID}
                                            className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-xs font-mono text-slate-400">
                                                        #{admin.ID}
                                                    </span>
                                                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 break-all">
                                                        {admin.Email}
                                                    </span>
                                                    <Badge
                                                        label={admin.Status}
                                                        className={`capitalize text-xs ${getStatusBadgeClass(admin.Status)}`}
                                                    />
                                                </div>
                                                <p className="text-xs text-slate-500 mb-0 mt-0.5">
                                                    Role: {admin.RoleName}
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setResetTargetAdmin(admin);
                                                        setResetNewPassword(generateStrongPassword());
                                                        setShowResetPass(true);
                                                        setShowAddAdminForm(false);
                                                    }}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25"
                                                >
                                                    <Icon icon="ph:key-bold" />
                                                    Reset Password
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleAdminStatus(admin)}
                                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium ${admin.Status === "active"
                                                            ? "bg-danger-500/10 text-danger-600 hover:bg-danger-500/20"
                                                            : "bg-success-500/10 text-success-600 hover:bg-success-500/20"
                                                        }`}
                                                >
                                                    {admin.Status === "active" ? "Deactivate" : "Activate"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openDeleteAdminModal(admin)}
                                                    title="Delete Admin Account"
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-danger-600 hover:bg-danger-700 text-white transition-colors"
                                                >
                                                    <Icon icon="ph:trash-bold" />
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Bottom Row: Traffic Share Leaderboard + Recent Sessions */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Traffic Leaderboard (for Google Ads planning) */}
                            <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                                    Traffic Share by Institute (30d)
                                </h3>
                                <p className="text-xs text-slate-500 mb-4">
                                    Top traffic generators for ad monetization
                                </p>
                                <div className="space-y-3">
                                    {platformStats.trafficLeaderboard.map((s) => (
                                        <div key={s.ID} className="space-y-1">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-medium text-slate-700 dark:text-slate-200 truncate pr-2">
                                                    #{s.ID} {s.Name}
                                                </span>
                                                <span className="font-semibold text-primary-600 dark:text-primary-400 shrink-0">
                                                    {s.TrafficSharePct || 0}% ({Number(s.TrafficScore30d || 0).toLocaleString()})
                                                </span>
                                            </div>
                                            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                <div
                                                    className="h-full rounded-full bg-gradient-to-r from-primary-600 to-secondary-500"
                                                    style={{
                                                        width: `${Math.min(100, Math.max(2, s.TrafficSharePct || 0))}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Recent Login Sessions */}
                            <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                                    Recent Logins ({selectedSchool.Name})
                                </h3>
                                <p className="text-xs text-slate-500 mb-4">
                                    Latest user sessions &amp; active duration
                                </p>
                                {(analytics.recentSessions || []).length === 0 ? (
                                    <p className="text-xs text-slate-400 py-6 text-center">
                                        No sessions recorded yet. Sessions appear as users sign in.
                                    </p>
                                ) : (
                                    <div className="space-y-2.5 max-h-[220px] overflow-y-auto">
                                        {analytics.recentSessions.map((sess) => (
                                            <div
                                                key={sess.ID}
                                                className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60"
                                            >
                                                <div className="min-w-0 pr-2">
                                                    <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                                        {sess.Email}
                                                    </div>
                                                    <div className="text-xs text-slate-500">
                                                        {sess.RoleName} &bull; {formatDateTime(sess.LoginAt)}
                                                    </div>
                                                </div>
                                                <span className="px-2 py-0.5 rounded bg-primary-500/10 text-primary-600 dark:text-primary-400 font-semibold shrink-0">
                                                    {formatMinutes(sess.DurationMinutes)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </Modal>

            {/* â”€â”€ Modal 1: Onboard New Institute â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            <Modal
                activeModal={onboardOpen}
                onClose={() => setOnboardOpen(false)}
                title="Onboard New Institute"
                className="max-w-3xl"
            >
                <form onSubmit={handleOnboardSubmit} className="space-y-3.5 max-h-[80vh] overflow-y-auto px-1">
                    <div>
                        <h4 className="text-xs font-bold text-slate-400 mb-2">
                            Institute Details
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3.5 gap-y-2.5">
                            <div className="sm:col-span-2">
                                <Textinput
                                    name="onboard-name"
                                    type="text"
                                    label="Institute Name *"
                                    icon="ph:buildings-duotone"
                                    required
                                    value={onboardForm.name}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, name: e.target.value })}
                                    disabled={onboardSubmitting}
                                />
                            </div>
                            <Textinput
                                name="onboard-email"
                                type="email"
                                label="Contact Email"
                                icon="ph:envelope-simple-duotone"
                                value={onboardForm.email}
                                onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                                disabled={onboardSubmitting}
                            />
                            <Textinput
                                name="onboard-phone"
                                type="text"
                                label="Phone"
                                icon="ph:phone-duotone"
                                value={onboardForm.phone}
                                onChange={(e) => setOnboardForm({ ...onboardForm, phone: e.target.value })}
                                disabled={onboardSubmitting}
                            />
                            <div className="sm:col-span-2">
                                <Textinput
                                    name="onboard-address"
                                    type="text"
                                    label="Address"
                                    icon="ph:map-pin-duotone"
                                    value={onboardForm.address}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, address: e.target.value })}
                                    disabled={onboardSubmitting}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-slate-200 dark:border-slate-700 pt-3.5">
                        <h4 className="text-xs font-bold text-slate-400 mb-2">
                            Initial Admin Credentials
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3.5 gap-y-2.5">
                            <Textinput
                                name="onboard-admin-email"
                                type="email"
                                label="Admin Login Email *"
                                icon="ph:user-circle-duotone"
                                required
                                value={onboardForm.adminEmail}
                                onChange={(e) => setOnboardForm({ ...onboardForm, adminEmail: e.target.value })}
                                disabled={onboardSubmitting}
                            />
                            <div className="flex items-start gap-2">
                                <div className="flex-1 min-w-0">
                                    <Textinput
                                        name="onboard-admin-password"
                                        type="password"
                                        label="Admin Password *"
                                        icon="ph:lock-key-duotone"
                                        required
                                        minLength={6}
                                        value={onboardForm.adminPassword}
                                        onChange={(e) =>
                                            setOnboardForm({ ...onboardForm, adminPassword: e.target.value })
                                        }
                                        disabled={onboardSubmitting}
                                        hasicon
                                    />
                                </div>
                                <button
                                    type="button"
                                    title="Generate Password"
                                    onClick={() =>
                                        setOnboardForm({ ...onboardForm, adminPassword: generateStrongPassword() })
                                    }
                                    className="h-[48px] px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shrink-0"
                                >
                                    <Icon icon="ph:arrows-clockwise" className="text-lg" />
                                </button>
                                <button
                                    type="button"
                                    title="Copy Password"
                                    onClick={() => copyToClipboard(onboardForm.adminPassword, "Password")}
                                    className="h-[48px] px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shrink-0"
                                >
                                    <Icon icon="ph:copy" className="text-lg" />
                                </button>
                            </div>
                        </div>

                        <div className="mt-2.5">
                            <Checkbox
                                id="onboard-send-welcome"
                                label="Email login credentials to this admin"
                                value={onboardForm.sendWelcomeEmail}
                                onChange={() =>
                                    setOnboardForm({
                                        ...onboardForm,
                                        sendWelcomeEmail: !onboardForm.sendWelcomeEmail,
                                    })
                                }
                            />
                        </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                        <Button text="Cancel" className="btn-outline-dark w-full sm:w-auto justify-center" onClick={() => setOnboardOpen(false)} />
                        <Button
                            type="submit"
                            text={onboardSubmitting ? "Onboarding..." : "Onboard Institute"}
                            className="btn-primary w-full sm:w-auto justify-center"
                            isLoading={onboardSubmitting}
                        />
                    </div>
                </form>
            </Modal>

            {/* ── Modal 2: Edit Institute ──────────────────────────────────── */}
            <Modal
                activeModal={editOpen}
                onClose={() => setEditOpen(false)}
                title={selectedSchool ? `Edit Institute #${selectedSchool.ID}` : "Edit Institute"}
                className="max-w-2xl"
            >
                <form onSubmit={handleEditSubmit} className="space-y-3.5">
                    {(() => {
                        const statusOptions = [
                            { value: "active", label: "Active" },
                            { value: "suspended", label: "Suspended" },
                            { value: "inactive", label: "Inactive" },
                        ];
                        const selectedStatusOption =
                            statusOptions.find((o) => o.value === (editForm.status || "active")) ||
                            statusOptions[0];

                        return (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3.5 gap-y-2.5">
                                <div className="sm:col-span-2">
                                    <Textinput
                                        name="edit-name"
                                        type="text"
                                        label="Institute Name *"
                                        icon="ph:buildings-duotone"
                                        required
                                        value={editForm.name || ""}
                                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                        disabled={editSubmitting}
                                    />
                                </div>
                                <Textinput
                                    name="edit-email"
                                    type="email"
                                    label="Contact Email"
                                    icon="ph:envelope-simple-duotone"
                                    value={editForm.email || ""}
                                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                                    disabled={editSubmitting}
                                />
                                <Textinput
                                    name="edit-phone"
                                    type="text"
                                    label="Phone"
                                    icon="ph:phone-duotone"
                                    value={editForm.phone || ""}
                                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                                    disabled={editSubmitting}
                                />
                                <Select
                                    label="Status"
                                    icon="ph:toggle-right-duotone"
                                    options={statusOptions}
                                    value={selectedStatusOption}
                                    onChange={(opt) =>
                                        setEditForm({ ...editForm, status: opt ? opt.value : "active" })
                                    }
                                    isDisabled={editSubmitting}
                                    menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                />
                                <Textinput
                                    name="edit-address"
                                    type="text"
                                    label="Address"
                                    icon="ph:map-pin-duotone"
                                    value={editForm.address || ""}
                                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                                    disabled={editSubmitting}
                                />
                                <div className="sm:col-span-2">
                                    <Textarea
                                        name="edit-notes"
                                        label="Notes"
                                        row={3}
                                        value={editForm.notes || ""}
                                        onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                                        disabled={editSubmitting}
                                    />
                                </div>
                            </div>
                        );
                    })()}
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                        <Button text="Cancel" className="btn-outline-dark w-full sm:w-auto justify-center" onClick={() => setEditOpen(false)} />
                        <Button
                            type="submit"
                            text={editSubmitting ? "Saving..." : "Save Changes"}
                            className="btn-primary w-full sm:w-auto justify-center"
                            isLoading={editSubmitting}
                        />
                    </div>
                </form>
            </Modal>

            {/* â”€â”€ Modal 3: Quick Reset Admin Password (Any Institute) â”€â”€â”€â”€â”€â”€â”€â”€ */}
            <Modal
                activeModal={quickResetOpen}
                onClose={() => setQuickResetOpen(false)}
                title="Reset Institute Admin Password"
                className="max-w-2xl"
            >
                <form onSubmit={handleQuickResetSubmit} className="space-y-5">
                    {(() => {
                        const schoolOptions = schools.map((s) => ({
                            value: String(s.ID),
                            label: `#${s.ID} — ${s.Name}`,
                        }));
                        const selectedSchoolOption =
                            schoolOptions.find((o) => o.value === String(quickResetSchoolId)) || null;

                        const adminOptions = (quickResetSchoolObj?.Admins || []).map((adm) => ({
                            value: String(adm.ID),
                            label: `#${adm.ID} — ${adm.Email} (${adm.RoleName})`,
                        }));
                        const selectedAdminOption =
                            adminOptions.find((o) => o.value === String(quickResetAdminId)) || null;

                        return (
                            <>
                                <Select
                                    label="Select Institute *"
                                    icon="ph:buildings-duotone"
                                    options={schoolOptions}
                                    value={selectedSchoolOption}
                                    onChange={(opt) => handleQuickSchoolChange(opt ? opt.value : "")}
                                    isSearchable
                                    isDisabled={quickResetSubmitting}
                                    menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                    placeholder="Search and select an institute..."
                                />

                                <Select
                                    label="Select Admin Account *"
                                    icon="ph:user-circle-duotone"
                                    options={adminOptions}
                                    value={selectedAdminOption}
                                    onChange={(opt) => setQuickResetAdminId(opt ? opt.value : "")}
                                    isSearchable
                                    isDisabled={
                                        quickResetSubmitting ||
                                        !quickResetSchoolObj ||
                                        adminOptions.length === 0
                                    }
                                    menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                    placeholder={
                                        !quickResetSchoolObj
                                            ? "Select an institute first..."
                                            : adminOptions.length === 0
                                                ? "No admin accounts found"
                                                : "Search and select an admin..."
                                    }
                                />
                            </>
                        );
                    })()}

                    <div className="flex items-start gap-2">
                        <div className="flex-1 min-w-0">
                            <Textinput
                                name="quick-reset-password"
                                type="password"
                                label="New Password *"
                                icon="ph:lock-key-duotone"
                                required
                                minLength={6}
                                value={quickResetPassword}
                                onChange={(e) => setQuickResetPassword(e.target.value)}
                                disabled={quickResetSubmitting}
                                hasicon
                            />
                        </div>
                        <button
                            type="button"
                            title="Generate Password"
                            onClick={() => setQuickResetPassword(generateStrongPassword())}
                            className="h-[48px] px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shrink-0"
                        >
                            <Icon icon="ph:arrows-clockwise" className="text-lg" />
                        </button>
                        <button
                            type="button"
                            title="Copy Password"
                            onClick={() => copyToClipboard(quickResetPassword, "Password")}
                            className="h-[48px] px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shrink-0"
                        >
                            <Icon icon="ph:copy" className="text-lg" />
                        </button>
                    </div>

                    <Checkbox
                        id="quick-reset-send-email"
                        label="Email new credentials to this admin"
                        value={quickResetSendEmail}
                        onChange={() => setQuickResetSendEmail((v) => !v)}
                    />

                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <Button text="Cancel" className="btn-outline-dark w-full sm:w-auto justify-center" onClick={() => setQuickResetOpen(false)} />
                        <Button
                            type="submit"
                            text={quickResetSubmitting ? "Resetting..." : "Reset Password"}
                            className="btn-primary w-full sm:w-auto justify-center"
                            isLoading={quickResetSubmitting}
                        />
                    </div>
                </form>
            </Modal>

            {/* â”€â”€ Modal 4: Permanent Delete Institute Confirmation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            <Modal
                activeModal={deleteModalOpen}
                onClose={() => !deletingSchool && setDeleteModalOpen(false)}
                title="Permanently Delete Institute"
                className="max-w-2xl"
            >
                {selectedSchool && (
                    <form onSubmit={handleDeleteInstitute} className="space-y-4">
                        <div className="rounded-xl bg-danger-500/10 border border-danger-500/25 p-4 text-xs text-danger-700 dark:text-danger-300 space-y-1.5">
                            <div className="flex items-center gap-2 font-bold text-sm">
                                <Icon icon="ph:warning-octagon-bold" className="text-lg shrink-0" />
                                <span>This action cannot be undone</span>
                            </div>
                            <p className="mb-0 leading-relaxed">
                                Deleting <strong>{selectedSchool.Name}</strong> (#{selectedSchool.ID}) will permanently erase:
                            </p>
                            <ul className="list-disc pl-5 space-y-0.5 mb-0">
                                <li>All database records (users, students, staff, attendance, finance, payroll, logs, analytics)</li>
                                <li>All Cloudinary media assets (institute logo, staff &amp; student profile pictures, attachments)</li>
                            </ul>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                            Need a backup first? Close this popup and click <strong>Export Data</strong> to download the SQL + XLSX archive.
                        </p>

                        <div>
                            <label className="form-label">
                                Type{" "}
                                <span className="font-mono font-bold text-danger-600 dark:text-danger-400">
                                    {selectedSchool.Name}
                                </span>{" "}
                                to confirm
                            </label>
                            <input
                                type="text"
                                required
                                autoComplete="off"
                                value={deleteConfirmText}
                                onChange={(e) => setDeleteConfirmText(e.target.value)}
                                placeholder={selectedSchool.Name}
                                disabled={deletingSchool}
                                className="form-control py-2"
                            />
                        </div>

                        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                            <Button
                                text="Cancel"
                                className="btn-outline-dark w-full sm:w-auto justify-center"
                                disabled={deletingSchool}
                                onClick={() => setDeleteModalOpen(false)}
                            />
                            <Button
                                type="submit"
                                text={deletingSchool ? "Deleting..." : "Permanently Delete"}
                                icon="ph:trash-bold"
                                className="btn-danger w-full sm:w-auto justify-center"
                                disabled={
                                    deletingSchool ||
                                    deleteConfirmText.trim().toLowerCase() !==
                                    (selectedSchool.Name || "").trim().toLowerCase()
                                }
                                isLoading={deletingSchool}
                            />
                        </div>
                    </form>
                )}
            </Modal>

            {/* â”€â”€ Modal 5: Delete Admin Account & Record Migration â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            <Modal
                activeModal={deleteAdminModalOpen}
                onClose={() => !deletingAdmin && setDeleteAdminModalOpen(false)}
                title="Delete Admin Account"
                className="max-w-xl"
            >
                {deleteTargetAdmin && (
                    <form onSubmit={handleConfirmDeleteAdmin} className="space-y-4">
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs">
                            <div className="font-semibold text-slate-900 dark:text-white">
                                {deleteTargetAdmin.Email}
                            </div>
                            <div className="text-slate-500 mt-0.5">
                                User #{deleteTargetAdmin.ID} &bull; Role: {deleteTargetAdmin.RoleName}
                            </div>
                        </div>

                        {adminRefsLoading ? (
                            <div className="py-6 text-center text-xs text-slate-500">
                                Checking records associated with this account...
                            </div>
                        ) : adminRefs.totalRecords > 0 ? (
                            <div className="space-y-4">
                                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                                    <div className="flex items-center gap-2 font-bold">
                                        <Icon icon="ph:warning-bold" className="text-base shrink-0" />
                                        <span>
                                            {adminRefs.totalRecords} associated record(s) found for this account
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {adminRefs.tables.map((t) => (
                                            <span
                                                key={`${t.table}.${t.column}`}
                                                className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/70 border border-amber-500/20 font-medium"
                                            >
                                                {t.table}: <strong>{t.count}</strong>
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    {(() => {
                                        const migrationOptions = [
                                            ...adminRefs.eligibleAdmins.map((adm) => ({
                                                value: String(adm.ID),
                                                label: `#${adm.ID} — ${adm.Email} (${adm.RoleName})`,
                                            })),
                                            {
                                                value: "",
                                                label: "Do not migrate — permanently delete associated records",
                                            },
                                        ];
                                        const selectedMigrationOption =
                                            migrationOptions.find((o) => o.value === String(migrateToUserId)) ||
                                            migrationOptions[migrationOptions.length - 1];

                                        return (
                                            <Select
                                                label="Where would you like to migrate these associated records?"
                                                icon="ph:user-switch-duotone"
                                                options={migrationOptions}
                                                value={selectedMigrationOption}
                                                onChange={(opt) => setMigrateToUserId(opt ? opt.value : "")}
                                                isSearchable
                                                isDisabled={deletingAdmin}
                                                menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                                                placeholder="Search admin account..."
                                            />
                                        );
                                    })()}
                                    {adminRefs.eligibleAdmins.length === 0 && (
                                        <p className="mt-1.5 text-xs text-slate-500 mb-0">
                                            No other admin accounts exist in this institute. Add another admin first if you want to migrate records before deleting.
                                        </p>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-600 dark:text-slate-300 mb-0">
                                No associated records were found for this admin account. Are you sure you want to permanently delete it?
                            </p>
                        )}

                        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                            <Button
                                text="Cancel"
                                className="btn-outline-dark w-full sm:w-auto justify-center"
                                disabled={deletingAdmin}
                                onClick={() => setDeleteAdminModalOpen(false)}
                            />
                            <Button
                                type="submit"
                                text={
                                    deletingAdmin
                                        ? "Deleting..."
                                        : migrateToUserId
                                            ? "Migrate & Delete Admin"
                                            : "Delete Admin"
                                }
                                icon="ph:trash-bold"
                                className="btn-danger w-full sm:w-auto justify-center"
                                disabled={deletingAdmin || adminRefsLoading}
                                isLoading={deletingAdmin}
                            />
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
};

export default InstitutesManagement;
