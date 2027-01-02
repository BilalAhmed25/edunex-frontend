import React, { useState } from "react";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { setUser, setSchool } from "@/store/api/auth/authSlice";
import { post } from "@/lib/apiClient";

const LoginForm = () => {
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });
    const [errors, setErrors] = useState({});

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: "",
            }));
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.email.trim()) {
            newErrors.email = "Email is required.";
        } else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(formData.email.trim())) {
            newErrors.email = "Invalid email address.";
        }
        if (!formData.password) {
            newErrors.password = "Password is required.";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        try {
            setIsLoading(true);
            const response = await post("/auth/login", {
                email: formData.email.trim(),
                password: formData.password,
                portal: "staff",
            });
            const data = response.data || response;
            const roleNorm = String(data?.user?.RoleName || "").trim().toLowerCase().replace(/\s+/g, "");
            if (roleNorm === "superadmin" || Number(data?.user?.RoleID) === 1) {
                toast.error("Master Admin accounts cannot sign in here. Please use the Master Admin login.");
                return;
            }

            dispatch(setUser(data.user));
            dispatch(setSchool(data.school || null));
            localStorage.setItem("user", JSON.stringify(data.user));
            localStorage.setItem("token", data.token);
            const redirectTo = location.state?.from && location.state.from !== "/" ? location.state.from : "/dashboard";
            navigate(redirectTo, { replace: true });
        } catch (error) {
            const errData = error?.response?.data;
            const message =
                typeof errData === "string"
                    ? errData
                    : errData?.message || "Failed to login. Please check your credentials.";
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
            <Textinput
                name="email"
                type="email"
                label="Email address"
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

            <div className="pt-1">
                <Button
                    type="submit"
                    text="Log in"
                    id="login-submit"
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
    );
};

export default LoginForm;
