import React, { useState } from "react";
import ReactSelect from "react-select";
import Icon from "@/components/ui/Icon";

const Select = ({
    label,
    options,
    value,
    onChange,
    isMulti = false,
    placeholder = "Select...",
    error,
    description,
    icon,
    className = "",
    classGroup = "",
    onFocus,
    onBlur,
    onInputChange,
    ...rest
}) => {
    const [isFocused, setIsFocused] = useState(false);
    const [inputVal, setInputVal] = useState("");
    const [showErrorTooltip, setShowErrorTooltip] = useState(false);

    const hasValue = isMulti
        ? Array.isArray(value) && value.length > 0
        : value !== null && value !== undefined && value !== "";

    const isFloated = !label || isFocused || hasValue || Boolean(inputVal);

    const customStyles = {
        control: (base) => ({
            ...base,
            minHeight: "54px",
            borderRadius: "10px",
            border: "none",
            boxShadow: "none",
            backgroundColor: "transparent",
            cursor: rest.isDisabled ? "not-allowed" : "pointer",
        }),
        valueContainer: (base) => ({
            ...base,
            paddingLeft: icon ? "3rem" : "0.75rem",
            paddingRight: "0.25rem",
            paddingTop: label ? (isMulti && hasValue ? "24px" : "22px") : "10px",
            paddingBottom: label ? (isMulti && hasValue ? "6px" : "4px") : "10px",
            gap: isMulti ? "2px" : "0px",
        }),
        singleValue: (base) => ({
            ...base,
            color: "inherit",
            fontSize: "0.9375rem",
            lineHeight: "1.35",
            margin: 0,
            padding: 0,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
        }),
        input: (base) => ({
            ...base,
            color: "inherit",
            fontSize: "0.9375rem",
            lineHeight: "1.35",
            margin: 0,
            padding: 0,
        }),
        placeholder: (base) => ({
            ...base,
            fontSize: "0.9375rem",
            lineHeight: "1.35",
            color: label && !isFloated ? "transparent" : "#64748b",
            margin: 0,
            padding: 0,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
        }),
        menuPortal: (base) => ({
            ...base,
            zIndex: 999999,
        }),
        menu: (base) => ({
            ...base,
            backgroundColor: "var(--select-menu-bg, #ffffff)",
            borderRadius: "10px",
            boxShadow: "0 16px 24px -6px rgba(15, 23, 42, 0.12), 0 4px 8px -2px rgba(15, 23, 42, 0.05)",
            padding: "6px",
            border: "1px solid #e1e9f1",
            zIndex: 9999,
            marginTop: "6px",
        }),
        option: (base, state) => ({
            ...base,
            backgroundColor: state.isSelected ? "#7C3AED" : state.isFocused ? "#f8fafc" : "transparent",
            color: state.isSelected ? "#ffffff" : "#334155",
            fontSize: "0.84375rem",
            fontWeight: "400",
            padding: "7px 10px",
            borderRadius: "8px",
            cursor: "pointer",
            margin: "2px 0",
        }),
        multiValue: (base) => ({
            ...base,
            backgroundColor: "#f1f5f9",
            borderRadius: "6px",
            margin: "2px 4px 2px 0",
        }),
        multiValueLabel: (base) => ({
            ...base,
            fontSize: "0.8125rem",
            fontWeight: "600",
            color: "#475569",
        }),
        indicatorsContainer: (base) => ({
            ...base,
            paddingRight: error ? "2.25rem" : "4px",
        }),
        dropdownIndicator: (base) => ({
            ...base,
            color: "#94a3b8",
            padding: "6px 8px",
            "&:hover": { color: "#64748b" },
        }),
        clearIndicator: (base) => ({
            ...base,
            color: "#94a3b8",
            padding: "6px 4px",
            "&:hover": { color: "#64748b" },
        }),
        indicatorSeparator: () => ({ display: "none" }),
    };

    return (
        <div className={classGroup}>
            <div className="relative">
                <div
                    className={`edunex-select-floating relative text-slate-700 dark:text-slate-100 ${
                        icon ? "has-leading-icon" : ""
                    } ${isFocused ? "is-focused" : ""} ${
                        isFloated ? "is-floated" : ""
                    } ${error ? "is-invalid" : ""}`}
                >
                    {icon && (
                        <span className="edunex-leading-icon position-absolute start-0 top-50 translate-middle-y ms-3.5 text-slate-500 dark:text-slate-400 z-2 flex items-center pointer-events-none transition-colors duration-200">
                            <Icon icon={icon} className="w-5 h-5" />
                        </span>
                    )}

                    {label && (
                        <label className="edunex-select-label text-slate-600 dark:text-slate-300">
                            {label}
                        </label>
                    )}

                    <ReactSelect
                        options={options}
                        value={value}
                        onChange={onChange}
                        isMulti={isMulti}
                        placeholder={placeholder}
                        styles={customStyles}
                        menuPortalTarget={typeof document !== "undefined" ? document.body : null}
                        menuPosition="fixed"
                        classNamePrefix="edunex-select"
                        className={`edunex-select-container w-full ${className}`}
                        onFocus={(e) => {
                            setIsFocused(true);
                            onFocus?.(e);
                        }}
                        onBlur={(e) => {
                            setIsFocused(false);
                            onBlur?.(e);
                        }}
                        onInputChange={(val, meta) => {
                            setInputVal(val);
                            return onInputChange ? onInputChange(val, meta) : val;
                        }}
                        {...rest}
                    />

                    {error && (
                        <span
                            className="position-absolute end-0 top-50 translate-middle-y me-2.5 z-3 inline-flex items-center text-danger cursor-help"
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
                </div>

                {description && (
                    <div className="form-text text-muted mt-1 small">
                        {description}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Select;
