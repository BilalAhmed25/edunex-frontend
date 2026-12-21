import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { post } from "@/lib/apiClient";

const ForgotPass = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1: Enter identifier, 2: Enter OTP & new password
    const [identifier, setIdentifier] = useState("");
    const [schoolOptions, setSchoolOptions] = useState([]);
    const [selectedSchoolId, setSelectedSchoolId] = useState("");
    const [resetKey, setResetKey] = useState("");
    const [maskedEmail, setMaskedEmail] = useState("");
    const [portalType, setPortalType] = useState("staff");

    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const handleSendOtp = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        if (!identifier.trim()) {
            setErrorMsg("Please enter your Email, Phone Number, or GR Number.");
            return;
        }

        try {
            setLoading(true);
            const res = await post("/auth/forgot-password", {
                identifier: identifier.trim(),
                schoolId: selectedSchoolId || undefined,
            });
            const data = res.data || res;

            if (data?.requiresSchoolSelection && Array.isArray(data.schools)) {
                setSchoolOptions(data.schools);
                setSelectedSchoolId(String(data.schools[0]?.id || ""));
                toast.info("Multiple accounts matched — please select your institute.");
                return;
            }

            setResetKey(data.resetKey || "");
            setMaskedEmail(data.maskedEmail || "");
            setPortalType(data.portalType || "staff");
            setStep(2);
            toast.success(data.message || "Verification code sent to your registered email.");
        } catch (err) {
            const raw = err?.response?.data;
            const msg = typeof raw === "string" ? raw : raw?.message || "Failed to send verification code.";
            setErrorMsg(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        if (!otp.trim()) {
            setErrorMsg("Please enter the 6-digit verification code.");
            return;
        }
        if (newPassword.length < 6) {
            setErrorMsg("New password must be at least 6 characters.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setErrorMsg("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);
            await post("/auth/reset-password", {
                resetKey,
                otp: otp.trim(),
                newPassword,
            });
            toast.success("Password reset successfully! You can now sign in.");
            navigate(portalType === "portal" ? "/portal/login" : "/", { replace: true });
        } catch (err) {
            const raw = err?.response?.data;
            const msg = typeof raw === "string" ? raw : raw?.message || "Failed to reset password.";
            setErrorMsg(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    if (step === 2) {
        return (
            <form onSubmit={handleResetPassword} className="space-y-3.5" noValidate>
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                    <Icon icon="ph:envelope-simple-open-bold" className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                        A 6-digit verification code has been sent to <strong>{maskedEmail}</strong>. Enter it below along with your new password.
                    </span>
                </div>

                {errorMsg && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 font-medium">
                        {errorMsg}
                    </div>
                )}

                <Textinput
                    name="otp"
                    label="6-Digit Verification Code"
                    type="text"
                    prepend={<Icon icon="ph:shield-check" />}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    disabled={loading}
                />

                <Textinput
                    name="newPassword"
                    label="New Password"
                    type="password"
                    prepend={<Icon icon="ph:lock-simple" />}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={loading}
                    hasicon
                />

                <Textinput
                    name="confirmPassword"
                    label="Confirm New Password"
                    type="password"
                    prepend={<Icon icon="ph:lock-simple" />}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                    hasicon
                />

                <div className="pt-1">
                    <Button
                        type="submit"
                        text="Reset Password"
                        className="btn-primary w-full h-[48px] !rounded-full font-semibold text-white border-0 transition-all"
                        isLoading={loading}
                        disabled={loading}
                    />
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                    <button
                        type="button"
                        onClick={() => {
                            setStep(1);
                            setOtp("");
                            setErrorMsg("");
                        }}
                        className="text-slate-500 hover:text-primary-600 font-medium"
                    >
                        &larr; Change Email / Phone / GR #
                    </button>
                    <Link
                        to={portalType === "portal" ? "/portal/login" : "/"}
                        className="font-medium text-slate-700 dark:text-slate-300 hover:text-primary-600"
                    >
                        Back to sign in
                    </Link>
                </div>
            </form>
        );
    }

    return (
        <form onSubmit={handleSendOtp} className="space-y-3.5" noValidate>
            {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300 font-medium">
                    <Icon icon="ph:warning-circle-bold" className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                </div>
            )}

            <Textinput
                name="identifier"
                label="Email, Phone Number, or GR #"
                type="text"
                prepend={<Icon icon="ph:identification-card" />}
                value={identifier}
                onChange={(e) => {
                    setIdentifier(e.target.value);
                    setSchoolOptions([]);
                    setSelectedSchoolId("");
                    if (errorMsg) setErrorMsg("");
                }}
                disabled={loading}
            />

            {schoolOptions.length > 1 && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 space-y-2">
                    <label className="block text-xs font-semibold text-amber-800 dark:text-amber-300">
                        Select Account / Institute
                    </label>
                    <select
                        value={selectedSchoolId}
                        onChange={(e) => setSelectedSchoolId(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100"
                    >
                        {schoolOptions.map((s, i) => (
                            <option key={`${s.id}-${i}`} value={s.id}>
                                {s.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            <div className="pt-1">
                <Button
                    type="submit"
                    text="Send Verification Code"
                    className="btn-primary w-full h-[48px] !rounded-full font-semibold text-white border-0 transition-all"
                    isLoading={loading}
                    disabled={loading}
                />
            </div>

            <div className="flex items-center justify-center gap-4 pt-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                <Link
                    to="/"
                    className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                    Staff Login
                </Link>
                <span>&middot;</span>
                <Link
                    to="/portal/login"
                    className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                    Student &amp; Parent Login
                </Link>
            </div>
        </form>
    );
};

export default ForgotPass;
