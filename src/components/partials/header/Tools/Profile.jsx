import React, { useState, useEffect } from "react";
import Dropdown from "@/components/ui/Dropdown";
import Icon from "@/components/ui/Icon";
import { Menu } from "@headlessui/react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logOut, setUser } from "@/store/api/auth/authSlice";
import { get } from "@/lib/apiClient";
import useDarkMode from "@/hooks/useDarkMode";
import UserAvatar from "@/assets/images/placeholder/blank-profile.png";

const getDisplayName = (user) => {
    const full = `${user?.FirstName || ""} ${user?.LastName || ""}`.trim();
    if (full) return full;
    if (user?.FullName) return user.FullName;
    if (user?.Name) return user.Name;
    return user?.RoleName || "Account";
};

const ProfileLabel = ({ user }) => {
    const displayName = getDisplayName(user);
    return (
        <div className="flex items-center gap-2.5 cursor-pointer rounded-full pl-1 pr-2.5 py-1 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors">
            <div className="h-9 w-9 rounded-full border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden bg-slate-100 shrink-0">
                <img
                    src={user?.Photo || UserAvatar}
                    alt="Avatar"
                    className="block w-full h-full object-cover"
                />
            </div>
            <div className="hidden md:block text-left leading-tight">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[150px] truncate">
                    {displayName}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {user?.RoleName || "User"}
                </div>
            </div>
            <Icon icon="ph:caret-down-bold" className="text-xs text-slate-400 hidden md:block" />
        </div>
    );
};

const Profile = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.auth);
    const [isDark, setDarkMode] = useDarkMode();
    const [isFullscreen, setIsFullscreen] = useState(
        typeof document !== "undefined" && Boolean(document.fullscreenElement)
    );

    useEffect(() => {
        const handleFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener("fullscreenchange", handleFsChange);
        return () => document.removeEventListener("fullscreenchange", handleFsChange);
    }, []);

    // Hydrate full name & photo for existing sessions that predate login enrichment
    useEffect(() => {
        if (user?.ID && !user?.FirstName) {
            get("/users/profile")
                .then((res) => {
                    const p = res.data || res;
                    if (p && (p.FirstName || p.LastName || p.Photo)) {
                        dispatch(
                            setUser({
                                ...user,
                                FirstName: p.FirstName || user.FirstName || null,
                                LastName: p.LastName || user.LastName || null,
                                Photo: p.Photo || user.Photo || null,
                            })
                        );
                    }
                })
                .catch(() => {});
        }
    }, [user?.ID]);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
            document.exitFullscreen?.().catch(() => {});
        }
    };

    const ProfileMenu = [
        {
            label: "Update Profile",
            icon: "ph:user-circle-bold",
            color: "bg-primary-500/12 text-primary-600 dark:text-primary-400",
            action: () => navigate("/user-profile"),
        },
        {
            label: "Customize Dashboard",
            icon: "ph:squares-four-bold",
            color: "bg-secondary-500/12 text-secondary-600 dark:text-secondary-400",
            action: () => navigate("/settings/dashboard"),
        },
        {
            label: "Update Password",
            icon: "ph:lock-key-bold",
            color: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
            action: () => navigate("/user-profile?tab=password"),
        },
    ];

    const handleLogout = () => {
        dispatch(logOut());
        navigate("/");
    };

    return (
        <Dropdown
            label={<ProfileLabel user={user} />}
            classMenuItems="w-[300px] top-[56px] rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-[#14161F]/95 backdrop-blur-xl overflow-hidden"
        >
            <div className="flex items-center px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <div className="flex-none mr-3">
                    <div className="h-11 w-11 rounded-full border border-white dark:border-slate-700 bg-slate-100 shadow-sm overflow-hidden">
                        <img
                            src={user?.Photo || UserAvatar}
                            alt="Avatar"
                            className="block w-full h-full object-cover"
                        />
                    </div>
                </div>
                <div className="flex-1 min-w-0">
                    <span className="truncate block text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {getDisplayName(user)}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user?.RoleName ?? ""}
                    </span>
                </div>
            </div>

            <div className="p-2 space-y-1">
                {ProfileMenu.map((item, index) => (
                    <Menu.Item key={index}>
                        {({ active }) => (
                            <button
                                type="button"
                                onClick={item.action}
                                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors ${
                                    active
                                        ? "bg-slate-100 dark:bg-slate-800 text-primary-600 dark:text-primary-400"
                                        : "text-slate-700 dark:text-slate-200"
                                }`}
                            >
                                <span
                                    className={`flex-none h-8 w-8 inline-flex items-center justify-center rounded-lg text-lg ${item.color}`}
                                >
                                    <Icon icon={item.icon} />
                                </span>
                                <span className="text-xs font-medium">{item.label}</span>
                            </button>
                        )}
                    </Menu.Item>
                ))}

                {/* Display Controls: Theme & Fullscreen */}
                <div className="my-1.5 border-t border-slate-100 dark:border-slate-800 pt-1.5 space-y-1">
                    <Menu.Item>
                        {({ active }) => (
                            <button
                                type="button"
                                onClick={() => setDarkMode(!isDark)}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors ${
                                    active
                                        ? "bg-slate-100 dark:bg-slate-800 text-primary-600 dark:text-primary-400"
                                        : "text-slate-700 dark:text-slate-200"
                                }`}
                            >
                                <span className="flex items-center gap-3">
                                    <span className="flex-none h-8 w-8 inline-flex items-center justify-center rounded-lg text-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                        <Icon icon={isDark ? "ph:sun-bold" : "ph:moon-bold"} />
                                    </span>
                                    <span className="text-xs font-medium">
                                        {isDark ? "Light Theme" : "Dark Theme"}
                                    </span>
                                </span>
                                <span className="text-[11px] font-semibold text-slate-400">
                                    {isDark ? "Dark" : "Light"}
                                </span>
                            </button>
                        )}
                    </Menu.Item>

                    <Menu.Item>
                        {({ active }) => (
                            <button
                                type="button"
                                onClick={toggleFullscreen}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors ${
                                    active
                                        ? "bg-slate-100 dark:bg-slate-800 text-primary-600 dark:text-primary-400"
                                        : "text-slate-700 dark:text-slate-200"
                                }`}
                            >
                                <span className="flex items-center gap-3">
                                    <span className="flex-none h-8 w-8 inline-flex items-center justify-center rounded-lg text-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                        <Icon icon={isFullscreen ? "ph:arrows-in-bold" : "ph:arrows-out-bold"} />
                                    </span>
                                    <span className="text-xs font-medium">
                                        {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                                    </span>
                                </span>
                                <span className="text-[11px] font-semibold text-slate-400">
                                    {isFullscreen ? "On" : "Off"}
                                </span>
                            </button>
                        )}
                    </Menu.Item>
                </div>

                {/* Logout */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-1.5 mt-1.5">
                    <Menu.Item>
                        {({ active }) => (
                            <button
                                type="button"
                                onClick={handleLogout}
                                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left text-red-600 dark:text-red-400 transition-colors ${
                                    active ? "bg-red-50 dark:bg-red-500/10" : ""
                                }`}
                            >
                                <span className="flex-none h-8 w-8 bg-red-500/12 rounded-lg flex items-center justify-center text-lg">
                                    <Icon icon="ph:sign-out-bold" />
                                </span>
                                <span className="text-xs font-semibold">Logout</span>
                            </button>
                        )}
                    </Menu.Item>
                </div>
            </div>
        </Dropdown>
    );
};

export default Profile;
