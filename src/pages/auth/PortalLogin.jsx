import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import BrandLogo from "@/assets/images/logo/logo.png";
import BrandLogoLight from "@/assets/images/logo/logo-light.png";
import LoginCollage from "@/assets/images/auth/edunex-login-collage.png";
import useDarkMode from "@/hooks/useDarkMode";
import { setUser, setSchool } from "@/store/api/auth/authSlice";
import { post } from "@/lib/apiClient";

const PortalLogin = () => {
    const [isDark] = useDarkMode();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const [loginType, setLoginType] = useState("student"); // student | parent
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [schoolOptions, setSchoolOptions] = useState([]);
    const [selectedSchoolId, setSelectedSchoolId] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const switchTab = (nextType) => {
        setLoginType(nextType);
        setIdentifier("");
        setSchoolOptions([]);
        setSelectedSchoolId("");
        setErrors({});
    };

    const validate = () => {
        const next = {};
        if (!identifier.trim()) {
            next.identifier =
                loginType === "student"
                    ? "GR Number is required."
                    : "Phone number or email is required.";
        }
        if (!password) {
            next.password = "Password is required.";
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        try {
            setIsLoading(true);
            const res = await post("/auth/portal-login", {
                loginType,
                identifier: identifier.trim(),
                password,
                schoolId: selectedSchoolId || undefined,
            });
            const data = res.data || res;

            if (data?.requiresSchoolSelection && Array.isArray(data.schools)) {
                setSchoolOptions(data.schools);
                setSelectedSchoolId(String(data.schools[0]?.id || ""));
                toast.info("Multiple institutes found — please select your institute and continue.");
                return;
            }

            dispatch(setUser(data.user));
            dispatch(setSchool(data.school || null));
            localStorage.setItem("user", JSON.stringify(data.user));
            localStorage.setItem("token", data.token);
            if (Array.isArray(data.children) && data.children.length > 0) {
                localStorage.setItem("parent_selected_child", String(data.children[0].ID));
            }
            const redirectTo =
                location.state?.from &&
                location.state.from !== "/" &&
                location.state.from !== "/portal/login"
                    ? location.state.from
                    : "/dashboard";
            navigate(redirectTo, { replace: true });
        } catch (error) {
            const errData = error?.response?.data;
            const message =
                typeof errData === "string"
                    ? errData
                    : errData?.message || "Invalid credentials. Please try again.";
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex flex-col lg:flex-row bg-white dark:bg-[#111111]">
            {/* Left Showcase Column */}
            <div className="hidden lg:flex lg:w-[52%] xl:w-[54%] relative flex-col justify-between p-8 xl:p-12 bg-gradient-to-br from-white via-[#f7f4ff] to-[#eef8ff] dark:from-[#0d0f14] dark:via-[#0d0f14] dark:to-[#111420] border-r border-slate-200/80 dark:border-[#24272c] overflow-hidden">
                <div className="relative z-10">
                    <Link to="/portal/login" className="inline-flex items-center">
                        <img
                            src={isDark ? BrandLogoLight : BrandLogo}
                            alt="Edunex"
                            className="h-14 w-auto object-contain"
                        />
                    </Link>
                </div>

                <div className="flex-1 flex items-start justify-end pl-16 xl:pl-24 -mt-4 xl:-mt-6">
                    <img
                        src={LoginCollage}
                        alt="Edunex Student & Parent Portal"
                        className="w-full max-w-[660px] 2xl:max-w-[760px] max-h-[72vh] h-auto object-contain select-none mix-blend-multiply dark:mix-blend-normal"
                    />
                </div>

                <div className="relative z-10 lg:-mt-36 xl:-mt-44 pb-1">
                    <h2 className="text-4xl xl:text-[52px] font-bold text-slate-900 dark:text-white leading-[1.08] tracking-tight mb-0">
                        Stay
                        <br />
                        connected
                        <br />
                        with every
                        <br />
                        <span className="bg-gradient-to-r from-primary-600 via-indigo-600 to-secondary-500 bg-clip-text text-transparent">
                            milestone.
                        </span>
                    </h2>
                </div>
            </div>

            {/* Right Login Column */}
            <div className="flex-1 flex flex-col px-6 py-8 sm:px-12 xl:px-16 bg-gradient-to-br from-[#faf8ff] via-white to-[#f0f9ff] dark:from-[#111111] dark:via-[#111111] dark:to-[#131620]">
                <div className="flex justify-start lg:hidden pb-4">
                    <Link to="/portal/login" className="inline-flex items-center">
                        <img
                            src={isDark ? BrandLogoLight : BrandLogo}
                            alt="Edunex"
                            className="h-14 w-auto object-contain"
                        />
                    </Link>
                </div>

                <div className="flex-1 flex items-center justify-center">
                    <div className="w-full space-y-5">
                        <div>
                            <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-1">
                                Student &amp; Parent Portal
                            </h1>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                                {loginType === "student"
                                    ? "Sign in with your GR Number to view classes, diary, assignments & results."
                                    : "Sign in with your registered Phone Number or Email to track your children."}
                            </p>
                        </div>

                        {/* Student / Parent Toggle */}
                        <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70">
                            <button
                                type="button"
                                onClick={() => switchTab("student")}
                                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all ${
                                    loginType === "student"
                                        ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                }`}
                            >
                                <Icon icon="ph:student-bold" className="w-4 h-4" />
                                <span>Student</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => switchTab("parent")}
                                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all ${
                                    loginType === "parent"
                                        ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                }`}
                            >
                                <Icon icon="ph:users-three-bold" className="w-4 h-4" />
                                <span>Parent</span>
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                            <Textinput
                                name="identifier"
                                type="text"
                                label={loginType === "student" ? "GR Number" : "Phone Number or Email"}
                                prepend={
                                    <Icon
                                        icon={
                                            loginType === "student"
                                                ? "ph:identification-card"
                                                : "ph:phone"
                                        }
                                    />
                                }
                                value={identifier}
                                onChange={(e) => {
                                    setIdentifier(e.target.value);
                                    if (errors.identifier) setErrors((p) => ({ ...p, identifier: "" }));
                                }}
                                error={errors.identifier ? { message: errors.identifier } : null}
                                disabled={isLoading}
                            />

                            <Textinput
                                name="password"
                                type="password"
                                label="Password"
                                prepend={<Icon icon="ph:lock-simple" />}
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    if (errors.password) setErrors((p) => ({ ...p, password: "" }));
                                }}
                                error={errors.password ? { message: errors.password } : null}
                                disabled={isLoading}
                                hasicon
                            />

                            {schoolOptions.length > 1 && (
                                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 space-y-2">
                                    <label className="block text-xs font-semibold text-amber-800 dark:text-amber-300">
                                        Select Your Institute
                                    </label>
                                    <select
                                        value={selectedSchoolId}
                                        onChange={(e) => setSelectedSchoolId(e.target.value)}
                                        className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100"
                                    >
                                        {schoolOptions.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="pt-1">
                                <Button
                                    type="submit"
                                    text={loginType === "student" ? "Sign in as Student" : "Sign in as Parent"}
                                    className="btn-primary w-full h-[48px] !rounded-full font-semibold text-white border-0 transition-all"
                                    isLoading={isLoading}
                                    disabled={isLoading}
                                />
                            </div>

                            <div className="text-center pt-1">
                                <Link
                                    to="/forgot-password"
                                    className="text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                                >
                                    Forgotten password?
                                </Link>
                            </div>
                        </form>

                        <div className="pt-1">
                            <Link
                                to="/"
                                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-[#2a2d34] bg-white/80 dark:bg-[#16181f] hover:border-primary-400 dark:hover:border-primary-500 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-primary-600 dark:hover:text-primary-400 transition-all"
                            >
                                <span>&larr; Staff / Teacher / Admin Login</span>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="pt-5 border-t border-slate-200/80 dark:border-[#24272c] flex flex-col items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-3">
                        <Link
                            to="/terms"
                            className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors font-medium"
                        >
                            Terms &amp; Conditions
                        </Link>
                        <span>&middot;</span>
                        <Link
                            to="/privacy"
                            className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors font-medium"
                        >
                            Privacy Policy
                        </Link>
                    </div>
                    <span className="text-slate-400 dark:text-slate-500">
                        &copy; {new Date().getFullYear()} Edunex
                    </span>
                </div>
            </div>
        </div>
    );
};

export default PortalLogin;
