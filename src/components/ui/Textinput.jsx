import React, { useState } from "react";
import Icon from "@/components/ui/Icon";
import Cleave from "cleave.js/react";
import "cleave.js/dist/addons/cleave-phone.us";

const Textinput = ({
    type = "text",
    label,
    placeholder,
    className = "",
    classGroup = "",
    register,
    name,
    error,
    icon,
    prepend,
    append,
    hasicon, // Password visibility toggle
    isMask,
    options,
    value,
    onChange,
    id,
    disabled,
    readonly,
    validate,
    description,
    inputClass = "",
    ...rest
}) => {
    const [showPassword, setShowPassword] = useState(false);
    const [showErrorTooltip, setShowErrorTooltip] = useState(false);

    // Determine input component and ID
    const InputComponent = isMask ? Cleave : "input";
    const inputId = id || name;

    // Default placeholder to a single space if label is present to trigger floating animation
    const effectivePlaceholder = placeholder || (label ? " " : "");

    // Logic for leading icon/prepend
    const leadingIcon = icon || (prepend && React.isValidElement(prepend) && prepend.type === Icon ? prepend.props.icon : null);

    return (
        <div className={`${classGroup}`}>
            <div className="position-relative">
                <div
                    className={`form-floating edunex-floating 
                        ${(leadingIcon || prepend) ? "has-leading-icon" : ""} 
                        ${(hasicon || error || validate || append) ? "has-trailing-icons" : ""}
                        ${error ? "is-invalid" : ""} 
                        ${validate ? "is-valid" : ""}`}
                >
                    {/* Leading Element */}
                    {(leadingIcon || prepend) && (
                        <span className="edunex-leading-icon position-absolute start-0 top-50 translate-middle-y ms-3.5 text-slate-500 dark:text-slate-400 z-2 flex items-center pointer-events-none transition-colors duration-200">
                            {leadingIcon ? <Icon icon={leadingIcon} className="w-5 h-5" /> : prepend}
                        </span>
                    )}

                    <InputComponent
                        type={type === "password" && showPassword ? "text" : type}
                        id={inputId}
                        name={name}
                        value={value}
                        placeholder={effectivePlaceholder}
                        readOnly={readonly}
                        disabled={disabled}
                        className={`form-control text-sm text-slate-700 dark:text-slate-100 ${error ? "is-invalid" : ""} ${validate ? "is-valid" : ""} ${className} ${inputClass}`}
                        onChange={onChange}
                        {...(isMask ? { options } : {})}
                        {...(register && name ? register(name) : {})} // Minimal react-hook-form support
                        {...rest}
                    />

                    {label && (
                        <label htmlFor={inputId} className="text-slate-600 dark:text-slate-300 text-sm transition-all duration-200">
                            {label}
                        </label>
                    )}

                    {/* Trailing Elements */}
                    <div className="position-absolute end-0 top-50 translate-middle-y me-3 d-flex align-items-center gap-2 z-3">
                        {hasicon && type === "password" && (
                            <span
                                className="cursor-pointer text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 flex items-center"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                <Icon
                                    icon={showPassword ? "heroicons-outline:eye" : "heroicons-outline:eye-off"}
                                    style={{ fontSize: "1.25rem" }}
                                />
                            </span>
                        )}

                        {append && <span className="text-muted border-start ps-2">{append}</span>}
                        {error && (
                            <span
                                className="relative inline-flex items-center text-danger cursor-help"
                                aria-label={error.message || error}
                                onMouseEnter={() => setShowErrorTooltip(true)}
                                onMouseLeave={() => setShowErrorTooltip(false)}
                            >
                                <Icon icon="ph:warning-circle" style={{ fontSize: "1.25rem" }} />
                                {showErrorTooltip && (
                                    <span className="pointer-events-none absolute right-0 bottom-full mb-2 w-max max-w-[240px] rounded-lg bg-slate-900 text-white text-xs font-medium px-2.5 py-1.5 z-[9999] whitespace-normal shadow-lg">
                                        {error.message || error}
                                    </span>
                                )}
                            </span>
                        )}
                        {validate && <span className="text-success inline-flex items-center"><Icon icon="ph:check-circle-fill" style={{ fontSize: "1.25rem" }} /></span>}
                    </div>
                </div>

                {validate && <div className="valid-feedback d-block mt-1">{validate}</div>}
                {description && <div className="form-text text-muted mt-1 small">{description}</div>}
            </div>
        </div>
    );
};

export default Textinput;
