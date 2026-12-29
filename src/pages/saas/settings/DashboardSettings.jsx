import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { get, post } from "@/lib/apiClient";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import { getAccessibleWidgetGroups } from "@/configs/dashboardWidgets";

const TYPE_BADGE_STYLES = {
    "KPI Card": "bg-primary-500/10 text-primary-700 dark:text-primary-300",
    Chart: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
    "List Panel": "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    "Activity Feed": "bg-sky-500/10 text-sky-700 dark:text-sky-300",
};

const DashboardSettings = () => {
    const { user } = useSelector((state) => state.auth);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    // Empty by default — user picks exactly what they want on their dashboard
    const [config, setConfig] = useState({});

    const accessibleGroups = useMemo(
        () => getAccessibleWidgetGroups(user?.Access),
        [user?.Access]
    );

    const accessibleWidgets = useMemo(
        () => accessibleGroups.flatMap((g) => g.widgets),
        [accessibleGroups]
    );

    const accessibleIds = useMemo(
        () => new Set(accessibleWidgets.map((w) => w.id)),
        [accessibleWidgets]
    );

    useEffect(() => {
        const fetchSettings = async () => {
            setLoading(true);
            try {
                const res = await get("/users/dashboard-settings");
                if (res.data?.config && typeof res.data.config === "object") {
                    setConfig(res.data.config);
                } else {
                    setConfig({});
                }
            } catch (err) {
                console.error("Failed to load dashboard settings", err);
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
    }, []);

    const enabledCount = useMemo(
        () => accessibleWidgets.filter((w) => Boolean(config[w.id])).length,
        [accessibleWidgets, config]
    );

    const handleToggle = (widgetId) => {
        setConfig((prev) => ({
            ...prev,
            [widgetId]: !prev[widgetId],
        }));
    };

    const setGroupSelection = (group, selected) => {
        setConfig((prev) => {
            const next = { ...prev };
            for (const w of group.widgets) {
                next[w.id] = selected;
            }
            return next;
        });
    };

    const applyPreset = (groupIds) => {
        const next = {};
        for (const group of accessibleGroups) {
            const include = groupIds === "all" || (Array.isArray(groupIds) && groupIds.includes(group.id));
            for (const w of group.widgets) {
                next[w.id] = include;
            }
        }
        setConfig(next);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            // Persist only valid accessible widget booleans
            const sanitized = {};
            for (const id of accessibleIds) {
                if (config[id]) sanitized[id] = true;
            }
            await post("/users/dashboard-settings", { config: sanitized });
            setConfig(sanitized);
            toast.success("Dashboard preferences saved");
        } catch (err) {
            toast.error("Failed to save changes");
        } finally {
            setSaving(false);
        }
    };

    const hasGroup = (id) => accessibleGroups.some((g) => g.id === id);

    return (
        <div className="space-y-4 pb-8">
            <PageHeader
                icon="ph:squares-four-bold"
                title="Dashboard Customizer"
                description="Build your own dashboard by enabling widgets from the modules you have access to."
            />

            {/* Top Action & Presets Bar */}
            <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <Icon icon="ph:sliders-horizontal-duotone" className="w-8 h-8 text-primary-600 dark:text-primary-400 shrink-0" />
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                    Active Widgets
                                </h3>
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-500/10 text-primary-700 dark:text-primary-300">
                                    {enabledCount} / {accessibleWidgets.length} selected
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                Your dashboard starts empty by default. Pick any KPI cards, charts, or activity panels below and click Save.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto shrink-0">
                        <Link
                            to="/dashboard"
                            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                        >
                            <Icon icon="ph:eye-bold" className="w-4 h-4" />
                            <span>View Dashboard</span>
                        </Link>
                        <Button
                            text={saving ? "Saving..." : "Save Preferences"}
                            icon="ph:floppy-disk-bold"
                            className="btn-primary h-10 pl-5 pr-5 w-full sm:w-auto justify-center whitespace-nowrap"
                            onClick={handleSave}
                            isLoading={saving}
                            disabled={loading || saving}
                        />
                    </div>
                </div>

                {/* Role-Aware Quick Presets */}
                {accessibleGroups.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-400 mr-1">Quick Presets:</span>
                        <button
                            type="button"
                            onClick={() => applyPreset([])}
                            className="px-3 py-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-rose-300 hover:text-rose-600 transition-colors"
                        >
                            Clear All (Empty)
                        </button>
                        <button
                            type="button"
                            onClick={() => applyPreset("all")}
                            className="px-3 py-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-primary-400 hover:text-primary-600 transition-colors"
                        >
                            Select All ({accessibleWidgets.length})
                        </button>
                        {hasGroup("accounts") && (
                            <button
                                type="button"
                                onClick={() => applyPreset(["accounts"])}
                                className="px-3 py-1 rounded-lg text-xs font-medium border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-100/70 transition-colors"
                            >
                                Accounts Focus
                            </button>
                        )}
                        {(hasGroup("academics") || hasGroup("attendance") || hasGroup("users")) && (
                            <button
                                type="button"
                                onClick={() => applyPreset(["users", "academics", "attendance", "courses"])}
                                className="px-3 py-1 rounded-lg text-xs font-medium border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 transition-colors"
                            >
                                Academics &amp; Attendance
                            </button>
                        )}
                        {hasGroup("lms") && (
                            <button
                                type="button"
                                onClick={() => applyPreset(["lms", "attendance"])}
                                className="px-3 py-1 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-100/70 transition-colors"
                            >
                                LMS &amp; Teaching
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Module-Grouped Widget Cards */}
            {loading ? (
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-10 text-center text-sm text-slate-400">
                    Loading dashboard customization options...
                </div>
            ) : accessibleGroups.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#14161F] border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center space-y-2">
                    <Icon icon="ph:lock-key-duotone" className="w-14 h-14 mx-auto text-slate-300 dark:text-slate-600" />
                    <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-0">
                        No Module Widgets Available
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-0">
                        Your current role does not have access to any dashboard modules. Contact your administrator to grant module permissions.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {accessibleGroups.map((group) => {
                        const groupEnabled = group.widgets.filter((w) => Boolean(config[w.id])).length;
                        const allSelected = groupEnabled === group.widgets.length;

                        return (
                            <div
                                key={group.id}
                                className="rounded-2xl bg-white dark:bg-[#14161F] border border-slate-200/80 dark:border-slate-800 p-4 space-y-3.5"
                            >
                                {/* Module Group Header */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <Icon icon={group.icon} className={`w-7 h-7 shrink-0 ${group.accent}`} />
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-0">
                                                    {group.title}
                                                </h4>
                                                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                                    {groupEnabled} / {group.widgets.length}
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0">
                                                {group.description}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => setGroupSelection(group, !allSelected)}
                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-primary-400 hover:text-primary-600 transition-colors"
                                        >
                                            {allSelected ? "Clear Module" : "Select All"}
                                        </button>
                                    </div>
                                </div>

                                {/* Module Widgets Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                                    {group.widgets.map((widget) => {
                                        const isChecked = Boolean(config[widget.id]);
                                        const typeStyle =
                                            TYPE_BADGE_STYLES[widget.typeLabel] ||
                                            "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";

                                        return (
                                            <button
                                                key={widget.id}
                                                type="button"
                                                onClick={() => handleToggle(widget.id)}
                                                className={`text-left flex items-start gap-3 p-3.5 rounded-xl border transition-all ${
                                                    isChecked
                                                        ? "bg-primary-50/70 border-primary-400 dark:bg-primary-500/10 dark:border-primary-500/50 shadow-sm"
                                                        : "bg-slate-50/40 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                                                }`}
                                            >
                                                <div
                                                    className={`mt-0.5 h-5 w-5 rounded flex items-center justify-center shrink-0 border transition-all ${
                                                        isChecked
                                                            ? "bg-primary-600 border-primary-600 text-white"
                                                            : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                                                    }`}
                                                >
                                                    {isChecked && <Icon icon="ph:check-bold" className="w-3 h-3" />}
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                            <Icon
                                                                icon={widget.icon}
                                                                className={`w-4 h-4 shrink-0 ${
                                                                    isChecked
                                                                        ? "text-primary-600 dark:text-primary-400"
                                                                        : "text-slate-400"
                                                                }`}
                                                            />
                                                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                                                                {widget.title}
                                                            </span>
                                                        </div>
                                                        <span
                                                            className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap shrink-0 ${typeStyle}`}
                                                        >
                                                            {widget.typeLabel}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed mb-0">
                                                        {widget.description}
                                                    </p>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}

                    {/* Bottom Save Footer */}
                    <div className="flex justify-end pt-2">
                        <Button
                            text={saving ? "Saving..." : "Save Preferences"}
                            icon="ph:floppy-disk-bold"
                            className="btn-primary h-11 pl-6 pr-6 w-full sm:w-auto justify-center"
                            onClick={handleSave}
                            isLoading={saving}
                            disabled={loading || saving}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashboardSettings;
