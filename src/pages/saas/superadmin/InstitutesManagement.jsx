import React, { useState, useEffect, useMemo } from "react";
import { get, post, put } from "@/lib/apiClient";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/ui/Icon";
import Badge from "@/components/ui/Badge";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";

const SUBSCRIPTION_PLANS = ["Trial", "Basic", "Standard", "Pro", "Enterprise"];
const SUBSCRIPTION_STATUSES = ["active", "trial", "expired", "suspended"];

const generateStrongPassword = (length = 12) => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$!";
    let pass = "";
    for (let i = 0; i < length; i++) {
        pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pass;
};

const formatDateInput = (val) => {
    if (!val) return "";
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().split("T")[0];
};

const formatDateDisplay = (val) => {
    if (!val) return "—";
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

const getStatusBadgeClass = (status) => {
    switch ((status || "").toLowerCase()) {
        case "active":
            return "bg-success-500/15 text-success-600 dark:text-success-400";
        case "trial":
            return "bg-info-500/15 text-info-600 dark:text-info-400";
        case "expired":
            return "bg-warning-500/15 text-warning-600 dark:text-warning-400";
        case "suspended":
        case "inactive":
            return "bg-danger-500/15 text-danger-600 dark:text-danger-400";
        default:
            return "bg-slate-500/15 text-slate-600 dark:text-slate-300";
    }
};

const emptyOnboardForm = {
    name: "",
    subdomain: "",
    email: "",
    phone: "",
    address: "",
    adminEmail: "",
    adminPassword: "",
    subscriptionPlan: "Standard",
    subscriptionStatus: "active",
    subscriptionStart: new Date().toISOString().split("T")[0],
    subscriptionEnd: "",
    maxStudents: "",
    maxStaff: "",
    notes: "",
    sendWelcomeEmail: false,
};

const InstitutesManagement = () => {
    const { user } = useSelector((state) => state.auth);
    const isSuperAdmin = user?.RoleName === "SuperAdmin" || Number(user?.RoleID) === 1;

    const [schools, setSchools] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    // Onboard Modal
    const [onboardOpen, setOnboardOpen] = useState(false);
    const [onboardForm, setOnboardForm] = useState(emptyOnboardForm);
    const [showOnboardPass, setShowOnboardPass] = useState(false);
    const [onboardSubmitting, setOnboardSubmitting] = useState(false);

    // Edit School & Subscription Modal
    const [editOpen, setEditOpen] = useState(false);
    const [editingSchool, setEditingSchool] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [editSubmitting, setEditSubmitting] = useState(false);

    // Manage Admins & Reset Password Modal (per school)
    const [adminsModalOpen, setAdminsModalOpen] = useState(false);
    const [selectedSchool, setSelectedSchool] = useState(null);
    const [schoolAdmins, setSchoolAdmins] = useState([]);
    const [adminsLoading, setAdminsLoading] = useState(false);

    // Inline Reset Password state inside Manage Admins Modal
    const [resetTargetAdmin, setResetTargetAdmin] = useState(null);
    const [resetNewPassword, setResetNewPassword] = useState("");
    const [resetSendEmail, setResetSendEmail] = useState(false);
    const [showResetPass, setShowResetPass] = useState(false);
    const [resetSubmitting, setResetSubmitting] = useState(false);

    // Add Admin state inside Manage Admins Modal
    const [showAddAdminForm, setShowAddAdminForm] = useState(false);
    const [newAdminForm, setNewAdminForm] = useState({
        email: "",
        password: "",
        sendWelcomeEmail: false,
    });
    const [addingAdmin, setAddingAdmin] = useState(false);

    // Quick Reset Password Modal (across any institution)
    const [quickResetOpen, setQuickResetOpen] = useState(false);
    const [quickResetSchoolId, setQuickResetSchoolId] = useState("");
    const [quickResetAdminId, setQuickResetAdminId] = useState("");
    const [quickResetPassword, setQuickResetPassword] = useState("");
    const [quickResetSendEmail, setQuickResetSendEmail] = useState(false);
    const [showQuickResetPass, setShowQuickResetPass] = useState(false);
    const [quickResetSubmitting, setQuickResetSubmitting] = useState(false);

    const fetchSchools = async () => {
        try {
            setLoading(true);
            const res = await get("/superadmin/schools");
            setSchools(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            toast.error(err.response?.data || "Failed to load institutions");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isSuperAdmin) {
            fetchSchools();
        } else {
            setLoading(false);
        }
    }, [isSuperAdmin]);

    const stats = useMemo(() => {
        const total = schools.length;
        const active = schools.filter(
            (s) => (s.SubscriptionStatus || s.Status || "active").toLowerCase() === "active"
        ).length;
        const trial = schools.filter(
            (s) => (s.SubscriptionStatus || "").toLowerCase() === "trial"
        ).length;
        const inactive = schools.filter((s) => {
            const sub = (s.SubscriptionStatus || "").toLowerCase();
            const st = (s.Status || "").toLowerCase();
            return sub === "suspended" || sub === "expired" || st !== "active";
        }).length;
        return { total, active, trial, inactive };
    }, [schools]);

    const filteredSchools = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return schools.filter((s) => {
            const subStatus = (s.SubscriptionStatus || s.Status || "active").toLowerCase();
            if (statusFilter !== "all" && subStatus !== statusFilter) return false;
            if (!q) return true;
            const adminMatch = (s.Admins || []).some(
                (a) =>
                    (a.Email || "").toLowerCase().includes(q) ||
                    String(a.ID).includes(q)
            );
            return (
                String(s.ID).includes(q) ||
                (s.Name || "").toLowerCase().includes(q) ||
                (s.Subdomain || "").toLowerCase().includes(q) ||
                (s.Email || "").toLowerCase().includes(q) ||
                (s.SubscriptionPlan || "").toLowerCase().includes(q) ||
                adminMatch
            );
        });
    }, [schools, searchQuery, statusFilter]);

    const quickResetSchoolObj = useMemo(
        () => schools.find((s) => String(s.ID) === String(quickResetSchoolId)),
        [schools, quickResetSchoolId]
    );

    const copyToClipboard = (text, label = "Copied") => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        toast.info(`${label} copied to clipboard`);
    };

    // ── Onboard New Institution ─────────────────────────────────────────────
    const handleOnboardSubmit = async (e) => {
        e.preventDefault();
        if (!onboardForm.name || !onboardForm.subdomain || !onboardForm.adminEmail || !onboardForm.adminPassword) {
            toast.warning("Please fill in institution name, subdomain, and admin credentials.");
            return;
        }
        try {
            setOnboardSubmitting(true);
            const res = await post("/superadmin/create-school", onboardForm);
            toast.success(
                `Institution onboarded! (School ID: #${res.data?.schoolID})` +
                    (onboardForm.sendWelcomeEmail
                        ? res.data?.emailSent
                            ? " — Welcome email sent."
                            : " — Email could not be sent (check SMTP)."
                        : "")
            );
            setOnboardOpen(false);
            setOnboardForm(emptyOnboardForm);
            fetchSchools();
        } catch (err) {
            toast.error(err.response?.data || "Failed to onboard institution");
        } finally {
            setOnboardSubmitting(false);
        }
    };

    // ── Edit Institution & Subscription ─────────────────────────────────────
    const openEditModal = (school) => {
        setEditingSchool(school);
        setEditForm({
            name: school.Name || "",
            subdomain: school.Subdomain || "",
            email: school.Email || "",
            phone: school.Phone || "",
            address: school.Address || "",
            status: school.Status || "active",
            subscriptionPlan: school.SubscriptionPlan || "Standard",
            subscriptionStatus: school.SubscriptionStatus || "active",
            subscriptionStart: formatDateInput(school.SubscriptionStart),
            subscriptionEnd: formatDateInput(school.SubscriptionEnd),
            maxStudents: school.MaxStudents ?? "",
            maxStaff: school.MaxStaff ?? "",
            notes: school.Notes || "",
        });
        setEditOpen(true);
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (!editingSchool) return;
        try {
            setEditSubmitting(true);
            await put(`/superadmin/schools/${editingSchool.ID}`, editForm);
            toast.success("Institution & subscription updated");
            setEditOpen(false);
            fetchSchools();
        } catch (err) {
            toast.error(err.response?.data || "Failed to update institution");
        } finally {
            setEditSubmitting(false);
        }
    };

    // ── Manage Admins & Reset Password (Per School) ─────────────────────────
    const openAdminsModal = async (school) => {
        setSelectedSchool(school);
        setResetTargetAdmin(null);
        setResetNewPassword("");
        setResetSendEmail(false);
        setShowAddAdminForm(false);
        setNewAdminForm({ email: "", password: "", sendWelcomeEmail: false });
        setAdminsModalOpen(true);

        try {
            setAdminsLoading(true);
            const res = await get(`/superadmin/schools/${school.ID}/admins`);
            setSchoolAdmins(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            toast.error("Failed to load institution admins");
            setSchoolAdmins(school.Admins || []);
        } finally {
            setAdminsLoading(false);
        }
    };

    const refreshSelectedSchoolAdmins = async (schoolId) => {
        try {
            const res = await get(`/superadmin/schools/${schoolId}/admins`);
            setSchoolAdmins(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            // ignore
        }
    };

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
                    (resetSendEmail
                        ? res.data?.emailSent
                            ? " (email sent)"
                            : " (SMTP not configured — copy password manually)"
                        : "")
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
            if (selectedSchool) {
                await refreshSelectedSchoolAdmins(selectedSchool.ID);
            }
            fetchSchools();
        } catch (err) {
            toast.error(err.response?.data || "Failed to update admin status");
        }
    };

    const handleAddAdmin = async (e) => {
        e.preventDefault();
        if (!selectedSchool) return;
        if (!newAdminForm.email || !newAdminForm.password) {
            toast.warning("Email and password are required.");
            return;
        }
        try {
            setAddingAdmin(true);
            await post(`/superadmin/schools/${selectedSchool.ID}/admins`, newAdminForm);
            toast.success(`Admin ${newAdminForm.email} added to ${selectedSchool.Name}`);
            setShowAddAdminForm(false);
            setNewAdminForm({ email: "", password: "", sendWelcomeEmail: false });
            await refreshSelectedSchoolAdmins(selectedSchool.ID);
            fetchSchools();
        } catch (err) {
            toast.error(err.response?.data || "Failed to add admin");
        } finally {
            setAddingAdmin(false);
        }
    };

    // ── Quick Reset Password (Any Institution) ──────────────────────────────
    const openQuickResetModal = () => {
        const firstSchool = schools[0];
        setQuickResetSchoolId(firstSchool ? String(firstSchool.ID) : "");
        setQuickResetAdminId(firstSchool?.Admins?.[0] ? String(firstSchool.Admins[0].ID) : "");
        setQuickResetPassword("");
        setQuickResetSendEmail(false);
        setShowQuickResetPass(false);
        setQuickResetOpen(true);
    };

    const handleQuickSchoolChange = (schoolId) => {
        setQuickResetSchoolId(schoolId);
        const found = schools.find((s) => String(s.ID) === String(schoolId));
        setQuickResetAdminId(found?.Admins?.[0] ? String(found.Admins[0].ID) : "");
    };

    const handleQuickResetSubmit = async (e) => {
        e.preventDefault();
        if (!quickResetAdminId) {
            toast.warning("Please select an institution admin.");
            return;
        }
        if (!quickResetPassword || quickResetPassword.length < 6) {
            toast.warning("New password must be at least 6 characters.");
            return;
        }
        try {
            setQuickResetSubmitting(true);
            const res = await put(`/superadmin/admins/${quickResetAdminId}/reset-password`, {
                newPassword: quickResetPassword,
                sendEmailNotification: quickResetSendEmail,
            });
            const adminObj = quickResetSchoolObj?.Admins?.find(
                (a) => String(a.ID) === String(quickResetAdminId)
            );
            toast.success(
                `Password reset for ${adminObj?.Email || "admin"}` +
                    (quickResetSendEmail
                        ? res.data?.emailSent
                            ? " (email sent)"
                            : " (SMTP not configured — copy password manually)"
                        : "")
            );
            setQuickResetOpen(false);
            setQuickResetPassword("");
        } catch (err) {
            toast.error(err.response?.data || "Failed to reset password");
        } finally {
            setQuickResetSubmitting(false);
        }
    };

    if (!isSuperAdmin) {
        return (
            <div className="flex flex-col items-center justify-center p-20 text-center space-y-4">
                <Icon icon="ph:shield-warning-bold" className="text-6xl text-slate-300" />
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Master Admin Only</h2>
                <p className="text-slate-500 max-w-md">
                    Institution onboarding, subscription management, and admin password resets are restricted to Master Administrators.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-10">
            <PageHeader
                icon="ph:buildings-bold"
                title="Institutes & Onboarding"
                description="Onboard institutions, manage subscriptions, and reset institution admin passwords."
                buttonText="Onboard Institute"
                buttonIcon="ph:plus-bold"
                onButtonClick={() => {
                    setOnboardForm({
                        ...emptyOnboardForm,
                        adminPassword: generateStrongPassword(),
                    });
                    setShowOnboardPass(true);
                    setOnboardOpen(true);
                }}
            >
                <Button
                    text="Reset Admin Password"
                    icon="ph:key-bold"
                    className="btn-outline-dark dark:border-slate-600 dark:text-slate-200 px-4 py-2.5 rounded-lg text-xs"
                    onClick={openQuickResetModal}
                />
            </PageHeader>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card bodyClass="p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Institutes</p>
                            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.total}</h3>
                        </div>
                        <div className="h-11 w-11 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center">
                            <Icon icon="ph:buildings-duotone" className="text-2xl" />
                        </div>
                    </div>
                </Card>

                <Card bodyClass="p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Active Subscriptions</p>
                            <h3 className="text-2xl font-bold text-success-600 dark:text-success-400 mt-1">{stats.active}</h3>
                        </div>
                        <div className="h-11 w-11 rounded-xl bg-success-500/10 text-success-500 flex items-center justify-center">
                            <Icon icon="ph:check-circle-duotone" className="text-2xl" />
                        </div>
                    </div>
                </Card>

                <Card bodyClass="p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Trial Accounts</p>
                            <h3 className="text-2xl font-bold text-info-600 dark:text-info-400 mt-1">{stats.trial}</h3>
                        </div>
                        <div className="h-11 w-11 rounded-xl bg-info-500/10 text-info-500 flex items-center justify-center">
                            <Icon icon="ph:clock-countdown-duotone" className="text-2xl" />
                        </div>
                    </div>
                </Card>

                <Card bodyClass="p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Suspended / Expired</p>
                            <h3 className="text-2xl font-bold text-danger-600 dark:text-danger-400 mt-1">{stats.inactive}</h3>
                        </div>
                        <div className="h-11 w-11 rounded-xl bg-danger-500/10 text-danger-500 flex items-center justify-center">
                            <Icon icon="ph:warning-circle-duotone" className="text-2xl" />
                        </div>
                    </div>
                </Card>
            </div>

            {/* Search & Filter + Table */}
            <Card>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
                    <div className="relative flex-1 max-w-md">
                        <Icon
                            icon="ph:magnifying-glass"
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg"
                        />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by ID, institute name, subdomain, or admin email..."
                            className="form-control pl-10 py-2 text-sm w-full"
                        />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {["all", ...SUBSCRIPTION_STATUSES].map((st) => (
                            <button
                                key={st}
                                type="button"
                                onClick={() => setStatusFilter(st)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                                    statusFilter === st
                                        ? "bg-primary-500 text-white"
                                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                                }`}
                            >
                                {st}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div className="py-16 text-center text-slate-500 text-sm">Loading institutions...</div>
                ) : filteredSchools.length === 0 ? (
                    <div className="py-16 text-center text-slate-500 text-sm">
                        No institutions found matching your filters.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                            <thead className="bg-slate-50 dark:bg-slate-800/60">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        ID &amp; Institute
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Admin Account(s)
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Subscription
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Usage
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {filteredSchools.map((school) => {
                                    const admins = school.Admins || [];
                                    const subStatus = school.SubscriptionStatus || school.Status || "active";
                                    return (
                                        <tr
                                            key={school.ID}
                                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                                        >
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                                                        #{school.ID}
                                                    </span>
                                                    <div>
                                                        <div className="font-semibold text-sm text-slate-900 dark:text-white">
                                                            {school.Name}
                                                        </div>
                                                        <div className="text-xs text-slate-500">
                                                            {school.Subdomain}
                                                            {school.Phone ? ` • ${school.Phone}` : ""}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                {admins.length === 0 ? (
                                                    <span className="text-xs text-slate-400 italic">No admin user</span>
                                                ) : (
                                                    <div className="space-y-1">
                                                        {admins.slice(0, 2).map((adm) => (
                                                            <div key={adm.ID} className="flex items-center gap-1.5 text-xs">
                                                                <span className="font-mono text-slate-400">#{adm.ID}</span>
                                                                <span className="text-slate-700 dark:text-slate-200 font-medium">
                                                                    {adm.Email}
                                                                </span>
                                                                {adm.Status !== "active" && (
                                                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-danger-500/15 text-danger-600">
                                                                        inactive
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ))}
                                                        {admins.length > 2 && (
                                                            <span className="text-[11px] text-primary-500 font-medium">
                                                                +{admins.length - 2} more admin(s)
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                                                    {school.SubscriptionPlan || "Standard"}
                                                </div>
                                                <div className="text-[11px] text-slate-500">
                                                    Ends: {formatDateDisplay(school.SubscriptionEnd)}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                                                <div>
                                                    Students: <strong>{school.StudentCount ?? 0}</strong>
                                                    {school.MaxStudents ? ` / ${school.MaxStudents}` : ""}
                                                </div>
                                                <div>
                                                    Staff: <strong>{school.StaffCount ?? 0}</strong>
                                                    {school.MaxStaff ? ` / ${school.MaxStaff}` : ""}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <Badge
                                                    label={subStatus}
                                                    className={`capitalize ${getStatusBadgeClass(subStatus)}`}
                                                />
                                            </td>
                                            <td className="px-4 py-3.5 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openAdminsModal(school)}
                                                        title="Manage Admins & Reset Password"
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition-colors"
                                                    >
                                                        <Icon icon="ph:key-bold" className="text-sm" />
                                                        Admins / Reset
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(school)}
                                                        title="Edit Institute & Subscription"
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500/20 transition-colors"
                                                    >
                                                        <Icon icon="ph:pencil-simple-bold" className="text-sm" />
                                                        Edit
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* ── Modal 1: Onboard New Institution ───────────────────────────── */}
            <Modal
                activeModal={onboardOpen}
                onClose={() => setOnboardOpen(false)}
                title="Onboard New Institution"
                className="max-w-2xl"
                scrollContent
            >
                <form onSubmit={handleOnboardSubmit} className="space-y-5">
                    <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                            Institution Details
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="form-label">Institution Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={onboardForm.name}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, name: e.target.value })}
                                    placeholder="e.g. Beaconhouse Academy"
                                    className="form-control py-2"
                                />
                            </div>
                            <div>
                                <label className="form-label">Subdomain / Unique Code *</label>
                                <input
                                    type="text"
                                    required
                                    value={onboardForm.subdomain}
                                    onChange={(e) =>
                                        setOnboardForm({
                                            ...onboardForm,
                                            subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                                        })
                                    }
                                    placeholder="e.g. beaconhouse"
                                    className="form-control py-2"
                                />
                            </div>
                            <div>
                                <label className="form-label">Official Contact Email</label>
                                <input
                                    type="email"
                                    value={onboardForm.email}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                                    placeholder="info@school.edu"
                                    className="form-control py-2"
                                />
                            </div>
                            <div>
                                <label className="form-label">Contact Phone</label>
                                <input
                                    type="text"
                                    value={onboardForm.phone}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, phone: e.target.value })}
                                    placeholder="+92 300 1234567"
                                    className="form-control py-2"
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="form-label">Address</label>
                                <input
                                    type="text"
                                    value={onboardForm.address}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, address: e.target.value })}
                                    placeholder="Campus address"
                                    className="form-control py-2"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                            Subscription &amp; Limits
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="form-label">Plan</label>
                                <select
                                    value={onboardForm.subscriptionPlan}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, subscriptionPlan: e.target.value })}
                                    className="form-control py-2"
                                >
                                    {SUBSCRIPTION_PLANS.map((p) => (
                                        <option key={p} value={p}>
                                            {p}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="form-label">Subscription Status</label>
                                <select
                                    value={onboardForm.subscriptionStatus}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, subscriptionStatus: e.target.value })}
                                    className="form-control py-2 capitalize"
                                >
                                    {SUBSCRIPTION_STATUSES.map((s) => (
                                        <option key={s} value={s}>
                                            {s}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="form-label">Start Date</label>
                                <input
                                    type="date"
                                    value={onboardForm.subscriptionStart}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, subscriptionStart: e.target.value })}
                                    className="form-control py-2"
                                />
                            </div>
                            <div>
                                <label className="form-label">Expiry Date</label>
                                <input
                                    type="date"
                                    value={onboardForm.subscriptionEnd}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, subscriptionEnd: e.target.value })}
                                    className="form-control py-2"
                                />
                            </div>
                            <div>
                                <label className="form-label">Max Students (optional)</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={onboardForm.maxStudents}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, maxStudents: e.target.value })}
                                    placeholder="Unlimited"
                                    className="form-control py-2"
                                />
                            </div>
                            <div>
                                <label className="form-label">Max Staff (optional)</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={onboardForm.maxStaff}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, maxStaff: e.target.value })}
                                    placeholder="Unlimited"
                                    className="form-control py-2"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                            Initial Institution Admin Account
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="form-label">Admin Login Email *</label>
                                <input
                                    type="email"
                                    required
                                    value={onboardForm.adminEmail}
                                    onChange={(e) => setOnboardForm({ ...onboardForm, adminEmail: e.target.value })}
                                    placeholder="admin@school.edu"
                                    className="form-control py-2"
                                />
                            </div>
                            <div>
                                <label className="form-label">Admin Password *</label>
                                <div className="flex gap-1.5">
                                    <div className="relative flex-1">
                                        <input
                                            type={showOnboardPass ? "text" : "password"}
                                            required
                                            minLength={6}
                                            value={onboardForm.adminPassword}
                                            onChange={(e) =>
                                                setOnboardForm({ ...onboardForm, adminPassword: e.target.value })
                                            }
                                            placeholder="Min 6 characters"
                                            className="form-control py-2 pr-9"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowOnboardPass((v) => !v)}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        >
                                            <Icon icon={showOnboardPass ? "ph:eye-slash" : "ph:eye"} />
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        title="Generate Password"
                                        onClick={() =>
                                            setOnboardForm({ ...onboardForm, adminPassword: generateStrongPassword() })
                                        }
                                        className="px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                        <Icon icon="ph:arrows-clockwise" />
                                    </button>
                                    <button
                                        type="button"
                                        title="Copy Password"
                                        onClick={() => copyToClipboard(onboardForm.adminPassword, "Password")}
                                        className="px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                        <Icon icon="ph:copy" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        <label className="flex items-center gap-2 mt-3 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={onboardForm.sendWelcomeEmail}
                                onChange={(e) =>
                                    setOnboardForm({ ...onboardForm, sendWelcomeEmail: e.target.checked })
                                }
                                className="rounded"
                            />
                            Send welcome email with login credentials to this admin
                        </label>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            text="Cancel"
                            className="btn-outline-dark"
                            onClick={() => setOnboardOpen(false)}
                        />
                        <Button
                            type="submit"
                            text={onboardSubmitting ? "Onboarding..." : "Onboard Institute"}
                            className="btn-primary"
                            isLoading={onboardSubmitting}
                        />
                    </div>
                </form>
            </Modal>

            {/* ── Modal 2: Edit Institution & Subscription ────────────────────── */}
            <Modal
                activeModal={editOpen}
                onClose={() => setEditOpen(false)}
                title={editingSchool ? `Edit Institute #${editingSchool.ID} — ${editingSchool.Name}` : "Edit Institute"}
                className="max-w-2xl"
                scrollContent
            >
                <form onSubmit={handleEditSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="form-label">Institution Name *</label>
                            <input
                                type="text"
                                required
                                value={editForm.name || ""}
                                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                className="form-control py-2"
                            />
                        </div>
                        <div>
                            <label className="form-label">Subdomain *</label>
                            <input
                                type="text"
                                required
                                value={editForm.subdomain || ""}
                                onChange={(e) =>
                                    setEditForm({
                                        ...editForm,
                                        subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                                    })
                                }
                                className="form-control py-2"
                            />
                        </div>
                        <div>
                            <label className="form-label">Contact Email</label>
                            <input
                                type="email"
                                value={editForm.email || ""}
                                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                                className="form-control py-2"
                            />
                        </div>
                        <div>
                            <label className="form-label">Phone</label>
                            <input
                                type="text"
                                value={editForm.phone || ""}
                                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                                className="form-control py-2"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="form-label">Address</label>
                            <input
                                type="text"
                                value={editForm.address || ""}
                                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                                className="form-control py-2"
                            />
                        </div>
                        <div>
                            <label className="form-label">Account Status</label>
                            <select
                                value={editForm.status || "active"}
                                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                                className="form-control py-2"
                            >
                                <option value="active">Active</option>
                                <option value="suspended">Suspended</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                        <div>
                            <label className="form-label">Subscription Plan</label>
                            <select
                                value={editForm.subscriptionPlan || "Standard"}
                                onChange={(e) => setEditForm({ ...editForm, subscriptionPlan: e.target.value })}
                                className="form-control py-2"
                            >
                                {SUBSCRIPTION_PLANS.map((p) => (
                                    <option key={p} value={p}>
                                        {p}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="form-label">Subscription Status</label>
                            <select
                                value={editForm.subscriptionStatus || "active"}
                                onChange={(e) => setEditForm({ ...editForm, subscriptionStatus: e.target.value })}
                                className="form-control py-2 capitalize"
                            >
                                {SUBSCRIPTION_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="form-label">Start Date</label>
                            <input
                                type="date"
                                value={editForm.subscriptionStart || ""}
                                onChange={(e) => setEditForm({ ...editForm, subscriptionStart: e.target.value })}
                                className="form-control py-2"
                            />
                        </div>
                        <div>
                            <label className="form-label">Expiry Date</label>
                            <input
                                type="date"
                                value={editForm.subscriptionEnd || ""}
                                onChange={(e) => setEditForm({ ...editForm, subscriptionEnd: e.target.value })}
                                className="form-control py-2"
                            />
                        </div>
                        <div>
                            <label className="form-label">Max Students</label>
                            <input
                                type="number"
                                min="0"
                                value={editForm.maxStudents ?? ""}
                                onChange={(e) => setEditForm({ ...editForm, maxStudents: e.target.value })}
                                placeholder="Unlimited"
                                className="form-control py-2"
                            />
                        </div>
                        <div>
                            <label className="form-label">Max Staff</label>
                            <input
                                type="number"
                                min="0"
                                value={editForm.maxStaff ?? ""}
                                onChange={(e) => setEditForm({ ...editForm, maxStaff: e.target.value })}
                                placeholder="Unlimited"
                                className="form-control py-2"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="form-label">Internal Notes</label>
                            <textarea
                                rows={2}
                                value={editForm.notes || ""}
                                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                                placeholder="Billing notes, contract details, etc."
                                className="form-control py-2"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <Button text="Cancel" className="btn-outline-dark" onClick={() => setEditOpen(false)} />
                        <Button
                            type="submit"
                            text={editSubmitting ? "Saving..." : "Save Changes"}
                            className="btn-primary"
                            isLoading={editSubmitting}
                        />
                    </div>
                </form>
            </Modal>

            {/* ── Modal 3: Manage Institution Admins & Reset Password ─────────── */}
            <Modal
                activeModal={adminsModalOpen}
                onClose={() => setAdminsModalOpen(false)}
                title={
                    selectedSchool
                        ? `Admins — ${selectedSchool.Name} (#${selectedSchool.ID})`
                        : "Institution Admins"
                }
                className="max-w-2xl"
                scrollContent
            >
                <div className="space-y-5">
                    <div className="flex items-center justify-between">
                        <p className="text-xs text-slate-500">
                            Reset passwords, toggle status, or add new administrators for this institution.
                        </p>
                        <Button
                            text={showAddAdminForm ? "Close Form" : "Add Admin"}
                            icon={showAddAdminForm ? "ph:x" : "ph:user-plus-bold"}
                            className="btn-primary btn-sm text-xs"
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

                    {/* Add New Admin Form */}
                    {showAddAdminForm && (
                        <form
                            onSubmit={handleAddAdmin}
                            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
                        >
                            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                                Add New Institution Admin
                            </h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="form-label">Admin Email *</label>
                                    <input
                                        type="email"
                                        required
                                        value={newAdminForm.email}
                                        onChange={(e) =>
                                            setNewAdminForm({ ...newAdminForm, email: e.target.value })
                                        }
                                        placeholder="newadmin@school.edu"
                                        className="form-control py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="form-label">Password *</label>
                                    <div className="flex gap-1.5">
                                        <input
                                            type="text"
                                            required
                                            minLength={6}
                                            value={newAdminForm.password}
                                            onChange={(e) =>
                                                setNewAdminForm({ ...newAdminForm, password: e.target.value })
                                            }
                                            className="form-control py-2 text-sm"
                                        />
                                        <button
                                            type="button"
                                            title="Copy Password"
                                            onClick={() => copyToClipboard(newAdminForm.password, "Password")}
                                            className="px-2.5 rounded-lg border border-slate-200 dark:border-slate-700"
                                        >
                                            <Icon icon="ph:copy" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-1">
                                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={newAdminForm.sendWelcomeEmail}
                                        onChange={(e) =>
                                            setNewAdminForm({
                                                ...newAdminForm,
                                                sendWelcomeEmail: e.target.checked,
                                            })
                                        }
                                        className="rounded"
                                    />
                                    Email credentials to admin
                                </label>
                                <Button
                                    type="submit"
                                    text={addingAdmin ? "Adding..." : "Create Admin"}
                                    className="btn-primary btn-sm text-xs"
                                    isLoading={addingAdmin}
                                />
                            </div>
                        </form>
                    )}

                    {/* Inline Reset Password Panel */}
                    {resetTargetAdmin && (
                        <form
                            onSubmit={handleResetAdminPassword}
                            className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/30 space-y-3"
                        >
                            <div className="flex items-center justify-between">
                                <h5 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                                    Reset Password for {resetTargetAdmin.Email} (User #{resetTargetAdmin.ID})
                                </h5>
                                <button
                                    type="button"
                                    onClick={() => setResetTargetAdmin(null)}
                                    className="text-slate-400 hover:text-slate-600"
                                >
                                    <Icon icon="ph:x" />
                                </button>
                            </div>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <input
                                        type={showResetPass ? "text" : "password"}
                                        required
                                        minLength={6}
                                        value={resetNewPassword}
                                        onChange={(e) => setResetNewPassword(e.target.value)}
                                        placeholder="Enter new password (min 6 chars)"
                                        className="form-control py-2 pr-9 text-sm"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowResetPass((v) => !v)}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        <Icon icon={showResetPass ? "ph:eye-slash" : "ph:eye"} />
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    title="Generate Strong Password"
                                    onClick={() => {
                                        setResetNewPassword(generateStrongPassword());
                                        setShowResetPass(true);
                                    }}
                                    className="px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                                >
                                    <Icon icon="ph:arrows-clockwise" />
                                </button>
                                <button
                                    type="button"
                                    title="Copy Password"
                                    onClick={() => copyToClipboard(resetNewPassword, "New password")}
                                    className="px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                                >
                                    <Icon icon="ph:copy" />
                                </button>
                            </div>
                            <div className="flex items-center justify-between">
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
                                    text={resetSubmitting ? "Resetting..." : "Confirm Password Reset"}
                                    className="btn-warning btn-sm text-xs"
                                    isLoading={resetSubmitting}
                                />
                            </div>
                        </form>
                    )}

                    {/* Admins List */}
                    {adminsLoading ? (
                        <div className="py-8 text-center text-sm text-slate-500">Loading admin accounts...</div>
                    ) : schoolAdmins.length === 0 ? (
                        <div className="py-8 text-center text-sm text-slate-500">
                            No admin accounts found for this institution.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-200 dark:divide-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                            {schoolAdmins.map((admin) => (
                                <div
                                    key={admin.ID}
                                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900/40"
                                >
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-mono text-slate-400">#{admin.ID}</span>
                                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                {admin.Email}
                                            </span>
                                            <Badge
                                                label={admin.Status}
                                                className={`capitalize text-[10px] ${getStatusBadgeClass(admin.Status)}`}
                                            />
                                        </div>
                                        <p className="text-xs text-slate-500 mt-0.5">Role: {admin.RoleName}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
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
                                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
                                                admin.Status === "active"
                                                    ? "bg-danger-500/10 text-danger-600 hover:bg-danger-500/20"
                                                    : "bg-success-500/10 text-success-600 hover:bg-success-500/20"
                                            }`}
                                        >
                                            {admin.Status === "active" ? "Deactivate" : "Activate"}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </Modal>

            {/* ── Modal 4: Quick Reset Admin Password (Any Institution) ──────── */}
            <Modal
                activeModal={quickResetOpen}
                onClose={() => setQuickResetOpen(false)}
                title="Reset Institution Admin Password"
                className="max-w-lg"
            >
                <form onSubmit={handleQuickResetSubmit} className="space-y-4">
                    <div>
                        <label className="form-label">Select Institution *</label>
                        <select
                            required
                            value={quickResetSchoolId}
                            onChange={(e) => handleQuickSchoolChange(e.target.value)}
                            className="form-control py-2"
                        >
                            <option value="">-- Choose an institution --</option>
                            {schools.map((s) => (
                                <option key={s.ID} value={s.ID}>
                                    #{s.ID} — {s.Name} ({s.Subdomain})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="form-label">Select Admin Account *</label>
                        <select
                            required
                            value={quickResetAdminId}
                            onChange={(e) => setQuickResetAdminId(e.target.value)}
                            disabled={!quickResetSchoolObj || (quickResetSchoolObj.Admins || []).length === 0}
                            className="form-control py-2"
                        >
                            {!quickResetSchoolObj ? (
                                <option value="">Select an institution first</option>
                            ) : (quickResetSchoolObj.Admins || []).length === 0 ? (
                                <option value="">No admin accounts found for this institution</option>
                            ) : (
                                quickResetSchoolObj.Admins.map((adm) => (
                                    <option key={adm.ID} value={adm.ID}>
                                        #{adm.ID} — {adm.Email} ({adm.RoleName})
                                    </option>
                                ))
                            )}
                        </select>
                    </div>

                    <div>
                        <label className="form-label">New Password *</label>
                        <div className="flex gap-1.5">
                            <div className="relative flex-1">
                                <input
                                    type={showQuickResetPass ? "text" : "password"}
                                    required
                                    minLength={6}
                                    value={quickResetPassword}
                                    onChange={(e) => setQuickResetPassword(e.target.value)}
                                    placeholder="Min 6 characters"
                                    className="form-control py-2 pr-9"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowQuickResetPass((v) => !v)}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    <Icon icon={showQuickResetPass ? "ph:eye-slash" : "ph:eye"} />
                                </button>
                            </div>
                            <button
                                type="button"
                                title="Generate Strong Password"
                                onClick={() => {
                                    setQuickResetPassword(generateStrongPassword());
                                    setShowQuickResetPass(true);
                                }}
                                className="px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                <Icon icon="ph:arrows-clockwise" />
                            </button>
                            <button
                                type="button"
                                title="Copy Password"
                                onClick={() => copyToClipboard(quickResetPassword, "New password")}
                                className="px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                <Icon icon="ph:copy" />
                            </button>
                        </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={quickResetSendEmail}
                            onChange={(e) => setQuickResetSendEmail(e.target.checked)}
                            className="rounded"
                        />
                        Email the new credentials to this admin
                    </label>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            text="Cancel"
                            className="btn-outline-dark"
                            onClick={() => setQuickResetOpen(false)}
                        />
                        <Button
                            type="submit"
                            text={quickResetSubmitting ? "Resetting..." : "Reset Password"}
                            className="btn-primary"
                            isLoading={quickResetSubmitting}
                        />
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default InstitutesManagement;
