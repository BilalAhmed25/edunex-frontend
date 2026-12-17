import React, { useState } from "react";
import { Link } from "react-router-dom";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";

const ForgotPass = () => {
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");

    const validate = () => {
        if (!email.trim()) {
            setError("Email is required.");
            return false;
        } else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email.trim())) {
            setError("Invalid email address.");
            return false;
        }
        setError("");
        return true;
    };

    const onSubmit = (e) => {
        e.preventDefault();
        if (validate()) {
            console.log({ email: email.trim() });
        }
    };

    return (
        <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
            <Textinput
                name="email"
                label="Email address"
                type="email"
                prepend={<Icon icon="ph:envelope-open" />}
                value={email}
                onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                }}
                error={error ? { message: error } : null}
            />

            <div className="pt-1">
                <Button
                    type="submit"
                    text="Send recovery email"
                    className="btn-primary w-full h-[48px] !rounded-full font-semibold text-white border-0 transition-all"
                />
            </div>

            <div className="text-center pt-1">
                <Link
                    to="/"
                    className="text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                    Back to sign in
                </Link>
            </div>
        </form>
    );
};

export default ForgotPass;
