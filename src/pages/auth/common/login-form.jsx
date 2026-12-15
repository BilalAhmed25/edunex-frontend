import React, { useState } from "react";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import Icon from "@/components/ui/Icon";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { setUser } from "@/store/api/auth/authSlice";
import { post } from "@/lib/apiClient";

const LoginForm = () => {
    const [isLoading, setIsLoading] = useState(false);
    const [checked, setChecked] = useState(false);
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
            });
            const data = response.data || response;

            dispatch(setUser(data.user));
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
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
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

            <div className="flex items-center justify-between pt-0.5 pb-1">
                <Checkbox
                    value={checked}
                    onChange={() => setChecked(!checked)}
                    id="remember-me"
                    label="Remember me"
                />
                <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-500 transition-colors"
                >
                    Forgot Password?
                </Link>
            </div>

            <Button
                type="submit"
                text="Sign in"
                icon="ph:arrow-right-bold"
                iconPosition="right"
                id="login-submit"
                className="btn w-full py-2.5 rounded-xl font-semibold text-white bg-primary-600 hover:bg-primary-700 border-0 shadow-md shadow-primary-600/25 transition-all"
                isLoading={isLoading}
            />
        </form>
    );
};

export default LoginForm;
