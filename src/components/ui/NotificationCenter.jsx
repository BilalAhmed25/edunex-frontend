import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Icon from "@/components/ui/Icon";

// Lightweight pub/sub store for global notifications
const listeners = new Set();
let notifications = [];
let nextId = 1;

const emitChange = () => {
    const snapshot = [...notifications];
    listeners.forEach((fn) => fn(snapshot));
};

const dismissNotification = (id) => {
    notifications = notifications.filter((n) => n.id !== id);
    emitChange();
};

const dismissAll = () => {
    notifications = [];
    emitChange();
};

const pushNotification = (message, type = "normal", options = {}) => {
    if (message === null || message === undefined || message === "") return null;
    const text =
        typeof message === "string"
            ? message
            : message?.message || String(message);

    const id = options.toastId || `ntf-${nextId++}`;
    const duration =
        typeof options.autoClose === "number"
            ? options.autoClose
            : options.autoClose === false
            ? 0
            : 4000;

    // Replace if same id exists, otherwise append (keep max 4 visible)
    notifications = [
        ...notifications.filter((n) => n.id !== id).slice(-3),
        { id, text, type, duration },
    ];
    emitChange();
    return id;
};

// Drop-in API compatible with both `notify` and `toast`
export const notify = Object.assign(
    (msg, opts) => pushNotification(msg, "normal", opts),
    {
        normal: (msg, opts) => pushNotification(msg, "normal", opts),
        info: (msg, opts) => pushNotification(msg, "normal", opts),
        success: (msg, opts) => pushNotification(msg, "success", opts),
        warning: (msg, opts) => pushNotification(msg, "warning", opts),
        warn: (msg, opts) => pushNotification(msg, "warning", opts),
        error: (msg, opts) => pushNotification(msg, "error", opts),
        dismiss: (id) => (id ? dismissNotification(id) : dismissAll()),
    }
);

export const toast = notify;

const TYPE_STYLES = {
    error: {
        icon: "ph:x-circle-fill",
        textClass: "text-red-600 dark:text-red-400",
        iconClass: "text-red-600 dark:text-red-400",
        borderClass: "border-red-500/25 dark:border-red-400/25",
    },
    warning: {
        icon: "ph:warning-fill",
        textClass: "text-amber-600 dark:text-amber-400",
        iconClass: "text-amber-500 dark:text-amber-400",
        borderClass: "border-amber-500/30 dark:border-amber-400/30",
    },
    success: {
        icon: "ph:check-circle-fill",
        textClass: "text-black dark:text-white",
        iconClass: "text-black dark:text-white",
        borderClass: "border-white/70 dark:border-white/15",
    },
    normal: {
        icon: "ph:info-fill",
        textClass: "text-black dark:text-white",
        iconClass: "text-black dark:text-white",
        borderClass: "border-white/70 dark:border-white/15",
    },
};

const NotificationItem = React.forwardRef(({ item, onDismiss }, ref) => {
    const [paused, setPaused] = useState(false);

    useEffect(() => {
        if (!item.duration || paused) return undefined;
        const timer = setTimeout(() => onDismiss(item.id), item.duration);
        return () => clearTimeout(timer);
    }, [item.id, item.duration, paused, onDismiss]);

    const style = TYPE_STYLES[item.type] || TYPE_STYLES.normal;

    return (
        <motion.div
            ref={ref}
            layout
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            role="status"
            className={`pointer-events-auto flex items-center gap-3 min-w-[280px] max-w-[460px] rounded-2xl px-4 py-3 bg-white/70 dark:bg-[#14161F]/75 backdrop-blur-xl border shadow-[0_14px_40px_-10px_rgba(15,23,42,0.24)] ${style.borderClass}`}
        >
            <Icon icon={style.icon} className={`text-lg shrink-0 ${style.iconClass}`} />
            <span className={`flex-1 text-sm font-medium leading-snug break-words ${style.textClass}`}>
                {item.text}
            </span>
            <button
                type="button"
                onClick={() => onDismiss(item.id)}
                aria-label="Close notification"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
            >
                <Icon icon="ph:x-bold" className="text-xs" />
            </button>
        </motion.div>
    );
});
NotificationItem.displayName = "NotificationItem";

export const NotificationCenter = () => {
    const [items, setItems] = useState(notifications);

    useEffect(() => {
        listeners.add(setItems);
        return () => {
            listeners.delete(setItems);
        };
    }, []);

    return (
        <div
            aria-live="polite"
            className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-[999999] flex flex-col items-center gap-2.5 px-4 w-full max-w-[500px]"
        >
            <AnimatePresence mode="popLayout">
                {items.map((item) => (
                    <NotificationItem
                        key={item.id}
                        item={item}
                        onDismiss={dismissNotification}
                    />
                ))}
            </AnimatePresence>
        </div>
    );
};

// Exported as ToastContainer alias for full drop-in compatibility
export const ToastContainer = NotificationCenter;

export default NotificationCenter;
