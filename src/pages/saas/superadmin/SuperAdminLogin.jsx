import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import { toast } from "react-toastify";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { setUser } from "@/store/api/auth/authSlice";
import { post } from "@/lib/apiClient";
import LogoLight from "@/assets/images/logo/logo-light.png";

const isSuperAdminAccount = (u) => {
    if (!u) return false;
    const norm = String(u.RoleName || "").trim().toLowerCase().replace(/\s+/g, "");
    return norm === "superadmin" || Number(u.RoleID) === 1;
};

const SuperAdminLogin = () => {
    const { isAuth, user } = useSelector((state) => state.auth);
    const isSuperAdmin = Boolean(isAuth && isSuperAdminAccount(user));

    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({ email: "", password: "" });
    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (isSuperAdmin) {
            navigate("/superadmin/institutes", { replace: true });
        }
    }, [isSuperAdmin, navigate]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const nextErrors = {};
        if (!formData.email.trim()) nextErrors.email = "Email is required.";
        if (!formData.password) nextErrors.password = "Password is required.";
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;

        try {
            setIsLoading(true);
            const res = await post("/auth/login", {
                email: formData.email.trim(),
                password: formData.password,
                portal: "superadmin",
            });
            const data = res.data || res;
            const loggedUser = data.user;

            const hasSuperRole = isSuperAdminAccount(loggedUser);

            if (!hasSuperRole) {
                toast.error("Access denied: This portal is restricted to Master Admin accounts.");
                return;
            }

            dispatch(setUser(loggedUser));
            localStorage.setItem("user", JSON.stringify(loggedUser));
            localStorage.setItem("token", data.token);
            navigate("/superadmin/institutes", { replace: true });
        } catch (error) {
            const errData = error?.response?.data;
            const message =
                typeof errData === "string"
                    ? errData
                    : errData?.message || "Invalid Master Admin credentials.";
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="relative min-h-screen w-full flex flex-col bg-[#F5F6FA] dark:bg-[#0B0D14]">
            {/* Upper Brand Horizon Band */}
            <div className="relative h-[42vh] min-h-[270px] w-full overflow-hidden bg-gradient-to-br from-[#120738] via-[#3B158A] to-[#6D28D9]">
                <div className="pointer-events-none absolute -top-20 right-1/4 h-72 w-72 rounded-full bg-secondary-400/25 blur-[95px]" />
                <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-primary-400/25 blur-[85px]" />
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.07]"
                    style={{
                        backgroundImage:
                            "repeating-linear-gradient(135deg, rgba(255,255,255,0.6) 0px, rgba(255,255,255,0.6) 1px, transparent 1px, transparent 28px)",
                    }}
                />
                <svg
                    className="pointer-events-none absolute bottom-0 left-0 w-full h-12 sm:h-16 text-[#F5F6FA] dark:text-[#0B0D14]"
                    viewBox="0 0 1440 80"
                    preserveAspectRatio="none"
                >
                    <path
                        fill="currentColor"
                        d="M0,48 C360,92 1080,0 1440,56 L1440,80 L0,80 Z"
                    />
                </svg>

                <div className="relative z-10 flex flex-col items-center justify-center pt-10 sm:pt-12 px-4 gap-2">
                    <img
                        src={LogoLight}
                        alt="Edunex"
                        className="h-14 sm:h-16 w-auto object-contain drop-shadow-[0_4px_18px_rgba(0,0,0,0.28)]"
                    />
                </div>
            </div>

            {/* Overlapping Master Admin Card */}
            <div className="relative z-20 flex-1 flex flex-col items-center px-4 pb-10 -mt-28 sm:-mt-32">
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="w-full max-w-[440px]"
                >
                    <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-7 sm:p-9 shadow-[0_24px_60px_-15px_rgba(34,14,99,0.22)] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)]">
                        <div className="flex items-center gap-3.5 mb-7">
                            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-primary-500/15 to-secondary-500/15 border border-primary-500/20 flex items-center justify-center text-primary-600 dark:text-primary-400 shrink-0">
                                <Icon icon="ph:shield-star-duotone" className="text-2xl" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                                    Master Admin
                                </h1>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                    Sign in to manage institutes &amp; platform traffic
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                            <Textinput
                                name="email"
                                type="email"
                                label="Master Admin Email"
                                prepend={<Icon icon="ph:envelope-open" />}
                                value={formData.email}
                                onChange={handleChange}
                                error={errors.email ? { message: errors.email } : null}
                                disabled={isLoading}
                            />

                            <Textinput
                                name="password"
                                type="password"
                                label="Password"
                                prepend={<Icon icon="ph:lock-simple" />}
                                value={formData.password}
                                onChange={handleChange}
                                error={errors.password ? { message: errors.password } : null}
                                disabled={isLoading}
                                hasicon
                            />

                            <div className="pt-2">
                                <Button
                                    type="submit"
                                    text="Sign in to Console"
                                    icon="ph:arrow-right-bold"
                                    iconPosition="right"
                                    className="btn w-full py-2.5 rounded-xl font-semibold text-white bg-primary-600 hover:bg-primary-700 border-0 shadow-md shadow-primary-600/25 transition-all"
                                    isLoading={isLoading}
                                />
                            </div>
                        </form>
                    </div>

                    <p className="mt-6 text-center text-xs text-slate-400">
                        &copy; {new Date().getFullYear()} Edunex Master Console
                    </p>
                </motion.div>
            </div>
        </div>
    );
};

export default SuperAdminLogin;
