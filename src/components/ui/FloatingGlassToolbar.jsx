import React, { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";

/**
 * Reusable floating glassmorphism icon-only toolbar with optional popover panels.
 *
 * Each entry in `items` can be:
 * - `{ type: "divider" }`
 * - `{
 *     id: string,
 *     icon: string,
 *     title?: string,
 *     panel?: string,            // toggles this popover panel id when clicked
 *     onClick?: () => void,      // direct action when no `panel` is set
 *     active?: boolean,          // highlight button as active (toggle state)
 *     danger?: boolean,          // rose destructive hover/tint
 *     muted?: boolean,           // muted appearance (e.g. hidden state)
 *     disabled?: boolean,
 *     badge?: string | number,   // small corner counter pill
 *     colorDot?: string,         // small corner color swatch dot
 *     hidden?: boolean,          // skip rendering when true
 *   }`
 */
const FloatingGlassToolbar = ({
    items = [],
    renderPopover,
    activePanel: controlledPanel,
    onActivePanelChange,
    positionClass = "absolute bottom-0 inset-x-0 sm:inset-x-auto sm:bottom-4 sm:left-1/2 sm:-translate-x-1/2 z-30",
    popoverWidthClass = "w-[calc(100%-16px)] sm:w-[360px] max-w-[96vw] sm:max-w-[92vw]",
    className = "",
}) => {
    const [uncontrolledPanel, setUncontrolledPanel] = useState(null);
    const isControlled = controlledPanel !== undefined;
    const activePanel = isControlled ? controlledPanel : uncontrolledPanel;

    const setActivePanel = (next) => {
        const resolved = typeof next === "function" ? next(activePanel) : next;
        if (isControlled) {
            onActivePanelChange?.(resolved);
        } else {
            setUncontrolledPanel(resolved);
        }
    };

    const dockRef = useRef(null);

    useEffect(() => {
        if (!activePanel) return;
        const handleOutside = (e) => {
            if (dockRef.current && !dockRef.current.contains(e.target)) {
                setActivePanel(null);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, [activePanel]);

    const visibleItems = items.filter((item) => item && !item.hidden);
    const popoverContent = activePanel && renderPopover ? renderPopover(activePanel, () => setActivePanel(null)) : null;

    return (
        <div
            ref={dockRef}
            className={`${positionClass} w-full sm:w-fit sm:max-w-[calc(100%-24px)] flex flex-col items-center ${className}`}
        >
            {popoverContent && (
                <div
                    className={`mb-2 sm:mb-2.5 ${popoverWidthClass} rounded-2xl bg-white/85 dark:bg-[#14161F]/85 backdrop-blur-2xl border border-white/70 dark:border-slate-700/70 shadow-[0_20px_50px_rgba(15,23,42,0.22)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)] p-4 space-y-3`}
                >
                    {popoverContent}
                </div>
            )}

            <div className="w-full sm:w-auto overflow-x-auto sm:overflow-visible px-2 py-1.5 rounded-none sm:rounded-2xl bg-white/80 sm:bg-white/70 dark:bg-[#14161F]/80 sm:dark:bg-[#14161F]/70 backdrop-blur-xl border-t sm:border border-white/70 dark:border-slate-700/70 shadow-[0_-6px_24px_rgba(15,23,42,0.12)] sm:shadow-[0_12px_36px_rgba(15,23,42,0.16)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.55)]">
                <div className="flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-center gap-1 mx-auto w-max sm:w-auto">
                {visibleItems.map((item, idx) => {
                    if (item.type === "divider") {
                        return (
                            <span
                                key={item.id || `div-${idx}`}
                                className="w-px h-6 shrink-0 bg-slate-300/70 dark:bg-slate-700/70 mx-0.5"
                            />
                        );
                    }

                    const isPanelOpen = Boolean(item.panel && activePanel === item.panel);
                    const isHighlighted = isPanelOpen || Boolean(item.active);

                    let stateClasses = "text-slate-700 dark:text-slate-200 hover:bg-slate-900/10 dark:hover:bg-white/10";
                    if (isPanelOpen) {
                        stateClasses = "bg-primary-600 text-white shadow-md";
                    } else if (item.danger) {
                        stateClasses = "text-rose-600 dark:text-rose-400 hover:bg-rose-500/15";
                    } else if (item.muted) {
                        stateClasses = "bg-slate-200/80 dark:bg-slate-800 text-slate-400 hover:text-emerald-600";
                    } else if (isHighlighted) {
                        stateClasses = "bg-primary-500/20 text-primary-700 dark:text-primary-300";
                    }

                    const handleClick = () => {
                        if (item.panel) {
                            setActivePanel((p) => (p === item.panel ? null : item.panel));
                        } else {
                            item.onClick?.();
                        }
                    };

                    return (
                        <button
                            key={item.id || idx}
                            type="button"
                            onClick={handleClick}
                            disabled={item.disabled}
                            title={item.title}
                            className={`relative h-10 w-10 shrink-0 rounded-xl inline-flex items-center justify-center disabled:opacity-40 transition-all ${stateClasses}`}
                        >
                            <Icon icon={item.icon} className="w-5 h-5" />
                            {item.badge !== undefined && item.badge !== null && (
                                <span
                                    className={`absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center ${isPanelOpen
                                        ? "bg-white text-primary-700"
                                        : "bg-primary-600 text-white"
                                        }`}
                                >
                                    {item.badge}
                                </span>
                            )}
                            {item.colorDot && (
                                <span
                                    className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border border-white shadow-sm"
                                    style={{ backgroundColor: item.colorDot }}
                                />
                            )}
                        </button>
                    );
                })}
                </div>
            </div>
        </div>
    );
};

export default FloatingGlassToolbar;
