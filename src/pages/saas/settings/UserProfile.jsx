import React, { useState, useEffect, useRef } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Modal from "@/components/ui/Modal";
import ImageCropModal from "@/components/ui/ImageCropModal";
import Select from "@/components/ui/Select";
import { get, post, put } from "@/lib/apiClient";
import { toast } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import { setUser } from "@/store/api/auth/authSlice";
import UserAvatar from "@/assets/images/placeholder/blank-profile.png";
import { useLocation } from "react-router-dom";
import moment from "moment";
import PageHeader from "@/components/ui/PageHeader";

const UserProfile = () => {
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.auth);
    const location = useLocation();
    const [profileData, setProfileData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [photoHovered, setPhotoHovered] = useState(false);
    const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
    const [loadingCurrentPhoto, setLoadingCurrentPhoto] = useState(false);
    const [cropModalOpen, setCropModalOpen] = useState(false);
    const [rawPhotoSrc, setRawPhotoSrc] = useState("");
    const photoFileInputRef = useRef(null);
    const photoMenuRef = useRef(null);

    // Edit Profile Form State
    const [editForm, setEditForm] = useState({
        firstName: "",
        lastName: "",
        phone: "",
        address: "",
        photo: "",
        gender: "",
        dob: "",
        qualification: "",
        experience: "",
        bio: ""
    });

    const genderOptions = [
        { value: "male", label: "Male" },
        { value: "female", label: "Female" },
        { value: "other", label: "Other" }
    ];

    const qualificationOptions = [
        { value: "Matriculation", label: "Matriculation" },
        { value: "Intermediate", label: "Intermediate" },
        { value: "Bachelors", label: "Bachelors" },
        { value: "Masters", label: "Masters" },
        { value: "PhD", label: "PhD" },
        { value: "Other", label: "Other" }
    ];

    // Password Update State
    const [passwordStep, setPasswordStep] = useState(1);
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: "",
        otp: "",
        newPassword: "",
        confirmPassword: ""
    });

    useEffect(() => {
        fetchProfile();
        const params = new URLSearchParams(location.search);
        if (params.get('tab') === 'password') {
            setIsPasswordModalOpen(true);
        }
    }, [location]);

    const fetchProfile = async () => {
        try {
            const res = await get("/users/profile");
            const data = res.data || res;
            setProfileData(data);
            syncEditForm(data);
            if (user && data) {
                dispatch(
                    setUser({
                        ...user,
                        FirstName: data.FirstName ?? user.FirstName ?? null,
                        LastName: data.LastName ?? user.LastName ?? null,
                        Photo: data.Photo ?? user.Photo ?? null,
                    })
                );
            }
        } catch (error) {
            console.error("Fetch profile error:", error);
            toast.error("Failed to fetch profile");
        } finally {
            setIsLoading(false);
        }
    };

    const syncEditForm = (data) => {
        setEditForm({
            firstName: data?.FirstName || "",
            lastName: data?.LastName || "",
            phone: data?.Phone || "",
            address: data?.Address || "",
            photo: data?.Photo || "",
            gender: data?.Gender || "",
            dob: data?.DOB ? data.DOB.split('T')[0] : "",
            qualification: data?.Qualification || "",
            experience: data?.Experience || "",
            bio: data?.Bio || ""
        });
    };

    useEffect(() => {
        if (!photoMenuOpen) return;
        const handleClickOutside = (event) => {
            if (photoMenuRef.current && !photoMenuRef.current.contains(event.target)) {
                setPhotoMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [photoMenuOpen]);

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setRawPhotoSrc(reader.result);
                setCropModalOpen(true);
            };
            reader.readAsDataURL(file);
        }
        e.target.value = "";
    };

    const handleEditCurrentPhoto = async () => {
        const currentUrl = editForm.photo || profileData?.Photo;
        setPhotoMenuOpen(false);
        if (!currentUrl) {
            photoFileInputRef.current?.click();
            return;
        }
        if (currentUrl.startsWith("data:")) {
            setRawPhotoSrc(currentUrl);
            setCropModalOpen(true);
            return;
        }
        try {
            setLoadingCurrentPhoto(true);
            const res = await fetch(currentUrl, { mode: "cors", cache: "no-store" });
            if (!res.ok) throw new Error("Fetch failed");
            const blob = await res.blob();
            const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
            setRawPhotoSrc(dataUrl);
            setCropModalOpen(true);
        } catch {
            const sep = currentUrl.includes("?") ? "&" : "?";
            setRawPhotoSrc(`${currentUrl}${sep}cors=${Date.now()}`);
            setCropModalOpen(true);
        } finally {
            setLoadingCurrentPhoto(false);
        }
    };

    const handlePhotoClick = () => {
        if (isSubmitting || loadingCurrentPhoto) return;
        if (editForm.photo || profileData?.Photo) {
            setPhotoMenuOpen((prev) => !prev);
        } else {
            photoFileInputRef.current?.click();
        }
    };

    const handleApplyCrop = (croppedDataUrl) => {
        setEditForm((prev) => ({ ...prev, photo: croppedDataUrl }));
        setCropModalOpen(false);
        setRawPhotoSrc("");
    };

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        try {
            setIsSubmitting(true);
            await put("/users/profile", editForm);
            if (user) {
                dispatch(
                    setUser({
                        ...user,
                        FirstName: editForm.firstName || user.FirstName || null,
                        LastName: editForm.lastName || user.LastName || null,
                        Photo: editForm.photo || user.Photo || null,
                    })
                );
            }
            toast.success("Profile updated successfully");
            setIsEditModalOpen(false);
            await fetchProfile();
        } catch (error) {
            console.error("Update profile error:", error);
            toast.error(error.response?.data || "Update failed");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePasswordInit = async (e) => {
        e.preventDefault();
        try {
            setIsSubmitting(true);
            await post("/auth/change-password-init", { currentPassword: passwordForm.currentPassword });
            toast.success("OTP sent to your email");
            setPasswordStep(2);
        } catch (error) {
            toast.error(error.response?.data || "Verification failed");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePasswordVerify = async (e) => {
        e.preventDefault();
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            return toast.error("Passwords do not match");
        }
        try {
            setIsSubmitting(true);
            await post("/auth/change-password-verify", {
                otp: passwordForm.otp,
                newPassword: passwordForm.newPassword
            });
            toast.success("Password changed successfully");
            setIsPasswordModalOpen(false);
            setPasswordStep(1);
            setPasswordForm({ currentPassword: "", otp: "", newPassword: "", confirmPassword: "" });
        } catch (error) {
            toast.error(error.response?.data || "Verification failed");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) return <div className="text-center py-20  text-slate-500">Loading profile data...</div>;

    const displayName = profileData?.FirstName ? `${profileData.FirstName} ${profileData.LastName || ''}` : "Set Your Name";
    const displayRole = profileData?.RoleName || "User";

    return (
        <div className="space-y-6 animate-fade-in pb-10">
            <PageHeader
                icon="ph:user-gear"
                title="Account Settings"
                description="Manage your professional identity and security settings."
            />

            {/* Unified Full Profile Card */}
            <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                {/* Card Header */}
                <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                        <Icon icon="ph:identification-card-duotone" className="w-7 h-7 text-primary-600 dark:text-primary-400 shrink-0" />
                        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-0">
                            Full Profile Details
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={() => { syncEditForm(profileData); setIsEditModalOpen(true); }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-colors"
                    >
                        <Icon icon="ph:pencil-simple" className="text-sm" />
                        <span>Edit Profile</span>
                    </button>
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-5">
                    {/* Profile Identity Banner */}
                    <div className="rounded-xl bg-slate-50/80 dark:bg-slate-900/50 p-3 flex flex-col sm:flex-row items-center sm:items-center gap-4 mb-[1.9rem]">
                        <div className="relative shrink-0">
                            <div className="h-24 w-24 rounded-full border-2 border-white dark:border-slate-700 shadow-sm overflow-hidden bg-slate-100 dark:bg-slate-800">
                                <img
                                    src={profileData?.Photo || UserAvatar}
                                    alt={displayName}
                                    className="h-full w-full object-cover"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => { syncEditForm(profileData); setIsEditModalOpen(true); }}
                                className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-primary-600 hover:bg-primary-700 text-white border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-sm transition-transform hover:scale-105"
                                title="Change Photo"
                            >
                                <Icon icon="ph:camera-bold" className="text-sm" />
                            </button>
                        </div>

                        <div className="text-center sm:text-left min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-0">
                                    {displayName}
                                </h2>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-500/10 text-primary-600 dark:text-primary-400">
                                    {displayRole}
                                </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <span className={profileData?.Bio ? "" : "italic"}>
                                    {profileData?.Bio || "No bio added yet. Tell us a bit about yourself!"}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => { syncEditForm(profileData); setIsEditModalOpen(true); }}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 transition-colors"
                                >
                                    <Icon icon="ph:pencil-simple" className="text-xs" />
                                    <span>{profileData?.Bio ? "Edit bio" : "Add bio"}</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* 3-Column Details Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-0 lg:divide-x divide-slate-100 dark:divide-slate-800 pb-6 border-b border-slate-100 dark:border-slate-800">
                        {/* Column 1: Academic & Experience */}
                        <div className="lg:pr-6 space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-0">
                                Academic &amp; Experience
                            </h4>

                            <div className="flex items-center gap-3">
                                <Icon icon="ph:student-duotone" className="w-6 h-6 text-slate-500 dark:text-slate-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-400 mb-0">Qualification</p>
                                    <p className={`text-sm mt-0.5 mb-0 ${profileData?.Qualification ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"}`}>
                                        {profileData?.Qualification || "Not provided"}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <Icon icon="ph:chart-bar-duotone" className="w-6 h-6 text-slate-500 dark:text-slate-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-400 mb-0">Experience</p>
                                    <p className={`text-sm mt-0.5 mb-0 ${profileData?.Experience ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"}`}>
                                        {profileData?.Experience || "Not provided"}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Column 2: Personal Identity */}
                        <div className="lg:px-6 space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-0">
                                Personal Identity
                            </h4>

                            <div className="flex items-center gap-3">
                                <Icon icon="ph:gender-intersex-duotone" className="w-6 h-6 text-slate-500 dark:text-slate-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-400 mb-0">Gender</p>
                                    <p className={`text-sm mt-0.5 mb-0 capitalize ${profileData?.Gender ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"}`}>
                                        {profileData?.Gender || "Not Set"}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <Icon icon="ph:calendar-blank-duotone" className="w-6 h-6 text-slate-500 dark:text-slate-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-400 mb-0">Date of Birth</p>
                                    <p className={`text-sm mt-0.5 mb-0 ${profileData?.DOB ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"}`}>
                                        {profileData?.DOB ? moment(profileData.DOB).format("DD MMMM YYYY") : "Not Set"}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Column 3: Contact & Location */}
                        <div className="lg:pl-6 space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-0">
                                Contact &amp; Location
                            </h4>

                            <div className="flex items-center gap-3">
                                <Icon icon="ph:envelope-simple-duotone" className="w-6 h-6 text-primary-600 dark:text-primary-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-400 mb-0">Email Address</p>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5 mb-0 break-all">
                                        {profileData?.Email || "Not Set"}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <Icon icon="ph:phone-duotone" className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-400 mb-0">Contact Number</p>
                                    <p className={`text-sm mt-0.5 mb-0 ${profileData?.Phone ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"}`}>
                                        {profileData?.Phone || "Not Set"}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <Icon icon="ph:map-pin-duotone" className="w-6 h-6 text-slate-500 dark:text-slate-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-400 mb-0">Residential Address</p>
                                    <p className={`text-sm mt-0.5 mb-0 ${profileData?.Address ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400 italic"}`}>
                                        {profileData?.Address || "Please provide your residential address for official records."}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Security Section */}
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                            Quick Security
                        </h4>
                        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                                <Icon icon="ph:shield-check-duotone" className="w-8 h-8 text-amber-500 shrink-0" />
                                <div className="min-w-0">
                                    <h5 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                        Update Password
                                    </h5>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 mt-0.5">
                                        Secure your account
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => { setIsPasswordModalOpen(true); setPasswordStep(1); }}
                                className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
                            >
                                <span>Manage</span>
                                <Icon icon="ph:arrow-right-bold" className="text-xs" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Profile Modal */}
            <Modal
                activeModal={isEditModalOpen && !cropModalOpen}
                onClose={() => {
                    if (!cropModalOpen) setIsEditModalOpen(false);
                }}
                title="Update Personal Identity"
                className="max-w-3xl"
            >
                <form onSubmit={handleUpdateProfile} className="space-y-6">
                    <div className="flex flex-col items-center mb-4">
                        <div className="relative" ref={photoMenuRef}>
                            <input
                                ref={photoFileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoChange}
                                className="hidden"
                                disabled={isSubmitting}
                            />
                            <button
                                type="button"
                                onClick={handlePhotoClick}
                                onMouseEnter={() => setPhotoHovered(true)}
                                onMouseLeave={() => setPhotoHovered(false)}
                                disabled={isSubmitting || loadingCurrentPhoto}
                                className="relative block h-32 w-32 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-800 cursor-pointer"
                                title="Change Photo"
                            >
                                <img
                                    src={editForm.photo || profileData?.Photo || UserAvatar}
                                    alt="Preview"
                                    className="h-full w-full object-cover block"
                                />
                                <div
                                    style={{ opacity: photoHovered || photoMenuOpen || loadingCurrentPhoto ? 1 : 0 }}
                                    className="absolute inset-0 z-10 bg-black/55 transition-opacity duration-200 flex flex-col items-center justify-center pointer-events-none"
                                >
                                    <Icon
                                        icon={loadingCurrentPhoto ? "ph:spinner-gap-bold" : "ph:camera-bold"}
                                        className={`text-white text-2xl ${loadingCurrentPhoto ? "animate-spin" : ""}`}
                                    />
                                    <span className="text-xs text-white font-semibold mt-1 flex items-center gap-1">
                                        {loadingCurrentPhoto ? "Loading..." : "Change Photo"}
                                        {!loadingCurrentPhoto && (editForm.photo || profileData?.Photo) && (
                                            <Icon icon="ph:caret-down-bold" className="w-3 h-3" />
                                        )}
                                    </span>
                                </div>
                            </button>

                            {photoMenuOpen && (
                                <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-48 rounded-xl bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-slate-700 shadow-lg py-1.5 z-30">
                                    <button
                                        type="button"
                                        onClick={handleEditCurrentPhoto}
                                        className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
                                    >
                                        <Icon icon="ph:crop-bold" className="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0" />
                                        <span>Edit Current Photo</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPhotoMenuOpen(false);
                                            photoFileInputRef.current?.click();
                                        }}
                                        className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
                                    >
                                        <Icon icon="ph:upload-simple-bold" className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        <span>Upload New Photo</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Textinput label="First Name" value={editForm.firstName} onChange={(e) => setEditForm(prev => ({ ...prev, firstName: e.target.value }))} required disabled={isSubmitting} icon="ph:user-bold" />
                        <Textinput label="Last Name" value={editForm.lastName} onChange={(e) => setEditForm(prev => ({ ...prev, lastName: e.target.value }))} required disabled={isSubmitting} icon="ph:user-bold" />
                        <Textinput label="Phone Number" value={editForm.phone} onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))} disabled={isSubmitting} icon="ph:phone-bold" />
                        <Select
                            label="Gender"
                            options={genderOptions}
                            value={genderOptions.find(o => o.value === editForm.gender)}
                            onChange={(val) => setEditForm(prev => ({ ...prev, gender: val?.value }))}
                            icon="ph:gender-intersex-bold"
                            disabled={isSubmitting}
                        />
                        <Textinput label="Date of Birth" type="date" value={editForm.dob} onChange={(e) => setEditForm(prev => ({ ...prev, dob: e.target.value }))} disabled={isSubmitting} icon="ph:calendar-bold" />
                        <Select
                            label="Qualification"
                            options={qualificationOptions}
                            value={qualificationOptions.find(o => o.value === editForm.qualification) || (editForm.qualification ? { value: editForm.qualification, label: editForm.qualification } : null)}
                            onChange={(val) => setEditForm(prev => ({ ...prev, qualification: val?.value }))}
                            icon="ph:student-bold"
                            disabled={isSubmitting}
                        />
                    </div>

                    <div className="space-y-4">
                        <Textinput label="Professional Bio" placeholder="Tell us about yourself..." value={editForm.bio} onChange={(e) => setEditForm(prev => ({ ...prev, bio: e.target.value }))} disabled={isSubmitting} icon="ph:note-pencil-bold" />
                        <Textinput label="Work Experience" placeholder="Briefly describe your experience" value={editForm.experience} onChange={(e) => setEditForm(prev => ({ ...prev, experience: e.target.value }))} disabled={isSubmitting} icon="ph:chart-bar-bold" />
                        <Textinput label="Residential Address" value={editForm.address} onChange={(e) => setEditForm(prev => ({ ...prev, address: e.target.value }))} disabled={isSubmitting} icon="ph:map-pin-bold" />
                    </div>

                    <div className="flex justify-end pt-4">
                        <Button type="submit" text={isSubmitting ? "Updating Profile..." : "Save Account Updates"} className="btn-primary w-full rounded-lg" disabled={isSubmitting} />
                    </div>
                </form>
            </Modal>

            {/* Change Password Modal */}
            <Modal
                activeModal={isPasswordModalOpen}
                onClose={() => setIsPasswordModalOpen(false)}
                title="Account Security"
                className="max-w-md"
            >
                {passwordStep === 1 && (
                    <form onSubmit={handlePasswordInit} className="space-y-6">
                        <div className="bg-indigo-50 dark:bg-indigo-500/10 p-3 rounded-2xl flex items-center space-x-3">
                            <Icon icon="ph:info-bold" className="text-indigo-500 text-xl" />
                            <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">Please enter your current password to receive a verification code.</p>
                        </div>
                        <Textinput
                            type="password"
                            label="Current Password"
                            placeholder="Type here..."
                            value={passwordForm.currentPassword}
                            onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                            required
                            icon="ph:key-bold"
                            disabled={isSubmitting}
                        />
                        <Button type="submit" text={isSubmitting ? "Please wait..." : "Request Security Code"} className="btn-primary w-full py-3" disabled={isSubmitting} />
                    </form>
                )}

                {passwordStep === 2 && (
                    <form onSubmit={(e) => { e.preventDefault(); setPasswordStep(3); }} className="space-y-6">
                        <div className="bg-yellow-50 dark:bg-yellow-500/10 p-3 rounded-2xl flex items-center space-x-3">
                            <Icon icon="ph:paper-plane-tilt-bold" className="text-yellow-500 text-xl" />
                            <p className="text-xs text-yellow-600 dark:text-yellow-400 font-medium">A 6-digit code has been sent to your registered email address.</p>
                        </div>
                        <Textinput
                            label="OTP Verification Code"
                            placeholder="000000"
                            value={passwordForm.otp}
                            onChange={(e) => setPasswordForm(prev => ({ ...prev, otp: e.target.value }))}
                            required
                            maxLength={6}
                            icon="ph:password-bold"
                            disabled={isSubmitting}
                        />
                        <Button type="submit" text={isSubmitting ? "Please wait..." : "Continue to New Password"} className="btn-warning w-full py-3 text-white" disabled={isSubmitting} />
                        <button type="button" onClick={() => setPasswordStep(1)} className="text-xs text-slate-500 hover:underline w-full text-center" disabled={isSubmitting}>Back to current password</button>
                    </form>
                )}

                {passwordStep === 3 && (
                    <form onSubmit={handlePasswordVerify} className="space-y-4">
                        <div className="bg-green-50 dark:bg-green-500/10 p-3 rounded-2xl flex items-center space-x-3 mb-4">
                            <Icon icon="ph:check-circle-bold" className="text-green-500 text-xl" />
                            <p className="text-xs text-green-600 dark:text-green-400 font-medium">Security verified! You can now set your new password.</p>
                        </div>
                        <Textinput
                            type="password"
                            label="New Secure Password"
                            placeholder="Min 8 characters"
                            value={passwordForm.newPassword}
                            onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                            required
                            icon="ph:lock-bold"
                            disabled={isSubmitting}
                        />
                        <Textinput
                            type="password"
                            label="Confirm Security Code"
                            placeholder="Repeat password"
                            value={passwordForm.confirmPassword}
                            onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                            required
                            icon="ph:lock-bold"
                            disabled={isSubmitting}
                        />
                        <Button type="submit" text={isSubmitting ? "Please wait..." : "Complete Account Recovery"} className="btn-success w-full mt-4 py-3" disabled={isSubmitting} />
                    </form>
                )}
            </Modal>

            <ImageCropModal
                activeModal={cropModalOpen}
                imageSrc={rawPhotoSrc}
                onClose={() => {
                    setCropModalOpen(false);
                    setRawPhotoSrc("");
                }}
                onCrop={handleApplyCrop}
                title="Crop Profile Photo"
                circular
            />
        </div>
    );
};

export default UserProfile;
