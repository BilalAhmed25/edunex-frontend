import React, { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import { get, put } from "@/lib/apiClient";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import SchoolPlaceholder from "@/assets/images/logo/logo.jpeg"; // Fallback logo
import PageHeader from "@/components/ui/PageHeader";

const SchoolProfile = () => {
    const { user } = useSelector((state) => state.auth);
    const [schoolData, setSchoolData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [logoHovered, setLogoHovered] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        logoUrl: "",
        address: "",
        phone: "",
        email: "",
        startTime: "08:00",
        endTime: "14:00"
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
            setSchoolData(data);
            setFormData({
                name: data.Name || "",
                logoUrl: data.LogoUrl || "",
                address: data.Address || "",
                phone: data.Phone || "",
                email: data.Email || "",
                startTime: data.StartTime || "08:00",
                endTime: data.EndTime || "14:00"
            });
        } catch (error) {
            toast.error("Failed to load institutional profile");
        } finally {
            setLoading(false);
        }
    };

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setFormData(prev => ({ ...prev, logoUrl: reader.result }));
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSubmitting(true);
            await put("/users/school/profile", formData);
            toast.success("Institutional settings updated successfully");
            fetchSchoolProfile();
        } catch (error) {
            toast.error(error.response?.data || "Update failed");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="text-center py-20  text-slate-500">Loading school metadata...</div>;

    if (!isAuthorized) {
        return (
            <div className="flex flex-col items-center justify-center p-20 text-center space-y-4">
                <Icon icon="ph:lock-key-bold" className="text-6xl text-slate-300" />
                <h2 className="text-2xl font-bold text-slate-800">Restricted Access</h2>
                <p className="text-slate-500 max-w-md">Institutional profile management is reserved for School Administrators. Please contact your system head for assistance.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in  pb-10">
            <PageHeader
                icon="ph:buildings-bold"
                title="Institutional Profile"
                description="Configure global school identity, branding, and contact details."
            />

            <form onSubmit={handleSubmit} className="space-y-6">
                <Card className="border border-slate-100 dark:border-slate-800 shadow-sm rounded-3xl">
                    <div className="flex flex-col md:flex-row gap-6 items-start">
                        {/* Institute Logo (No padding, border line only, hover overlay) */}
                        <div className="shrink-0">
                            <label
                                onMouseEnter={() => setLogoHovered(true)}
                                onMouseLeave={() => setLogoHovered(false)}
                                className="relative block h-36 w-36 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900 cursor-pointer"
                                title="Change Logo"
                            >
                                <img
                                    src={formData.logoUrl || SchoolPlaceholder}
                                    alt="Institute Logo"
                                    className="h-full w-full object-contain block"
                                />
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleLogoChange}
                                    className="hidden"
                                    disabled={submitting}
                                />
                                <div
                                    style={{ opacity: logoHovered ? 1 : 0 }}
                                    className="absolute inset-0 z-10 bg-black/60 transition-opacity duration-200 flex flex-col items-center justify-center pointer-events-none"
                                >
                                    <Icon icon="ph:upload-simple-bold" className="text-white text-2xl mb-1" />
                                    <span className="text-xs text-white font-semibold">Change Logo</span>
                                </div>
                            </label>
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
                                    label="Business Start Hours (e.g. 08:00 AM)"
                                    value={formData.startTime}
                                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                                    disabled={submitting}
                                    icon="ph:clock-bold"
                                />
                                <Textinput
                                    type="time"
                                    label="Business End Hours (e.g. 02:00 PM)"
                                    value={formData.endTime}
                                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                                    disabled={submitting}
                                    icon="ph:clock-afternoon-bold"
                                />
                            </div>
                            <div className="pt-3 border-t dark:border-slate-700 flex justify-end">
                                <Button
                                    type="submit"
                                    text={submitting ? "Applying Changes..." : "Update Institutional Profile"}
                                    className="btn-primary px-8 text-sm shadow-xl shadow-indigo-100 dark:shadow-none"
                                    disabled={submitting}
                                    icon="ph:cloud-arrow-up-bold"
                                />
                            </div>
                        </div>
                    </div>
                </Card>

                <div className="bg-yellow-50 dark:bg-yellow-500/10 p-3 rounded-2xl border border-yellow-100 dark:border-yellow-500/20 flex items-start space-x-4">
                    <div className="h-10 w-10 bg-white dark:bg-slate-800 text-yellow-500 rounded-xl flex items-center justify-center flex-none shadow-sm">
                        <Icon icon="ph:info-bold" className="text-xl" />
                    </div>
                    <div>
                        <h4 className="text-sm font-semibold text-yellow-800 dark:text-yellow-400">Profile Integrity Notice</h4>
                        <p className="text-xs text-yellow-700 dark:text-yellow-500/80 leading-relaxed mt-1">Changes made here will be reflected across all institutional documents, invoices, and the student admission gateway immediately. Please ensure all details are legally accurate.</p>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default SchoolProfile;
