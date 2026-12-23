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
import { isStudentUser, isParentUser } from "@/configs/navigation";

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
        <div className="flex items-center md:gap-2.5 cursor-pointer rounded-full md:border md:border-slate-200/90 md:dark:border-[#2f3336] md:bg-white/75 md:dark:bg-[#16181c] md:pl-1 md:pr-3 md:py-1 md:hover:bg-white md:dark:hover:bg-slate-800/80 transition-colors">
            <div className="h-11 w-11 rounded-full p-[1.5px] bg-gradient-to-br from-primary-500 to-secondary-500 shadow-sm shrink-0">
                <div className="h-full w-full rounded-full overflow-hidden bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-primary-500/15 dark:via-slate-900 dark:to-secondary-500/15">
                    <img
                        src={user?.Photo || UserAvatar}
                        alt="Avatar"
                        className="block w-full h-full object-cover"
                    />
                </div>
            </div>
            <div className="hidden md:block text-left leading-tight">
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 max-w-[160px] truncate">
                    {displayName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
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

    const isPortalAccount = isStudentUser(user) || isParentUser(user);

    const ProfileMenu = [
        ...(!isParentUser(user)
            ? [
                  {
                      label: "Update Profile",
                      icon: "ph:user-circle-bold",
                      color: "text-primary-600 dark:text-primary-400",
                      action: () => navigate("/user-profile"),
                  },
              ]
            : []),
        ...(!isPortalAccount
            ? [
                  {
                      label: "Customize Dashboard",
                      icon: "ph:squares-four-bold",
                      color: "text-secondary-600 dark:text-secondary-400",
                      action: () => navigate("/settings/dashboard"),
                  },
              ]
            : []),
        {
            label: "Update Password",
            icon: "ph:lock-key-bold",
            color: "text-amber-600 dark:text-amber-400",
            action: () => navigate(isParentUser(user) ? "/forgot-password" : "/user-profile?tab=password"),
        },
    ];

    const handleLogout = () => {
        const goPortal = isPortalAccount;
        dispatch(logOut());
        localStorage.removeItem("parent_selected_child");
        navigate(goPortal ? "/portal/login" : "/");
    };

    return (
        <Dropdown
            label={<ProfileLabel user={user} />}
            classMenuItems="edunex-dropdown-shadow w-[280px] top-[56px] rounded-2xl border border-slate-200 dark:border-[#32363c] bg-[#F5F3FC] dark:bg-[#1a1d24] overflow-hidden"
        >
            <div className="p-1.5 space-y-0.5">
                {ProfileMenu.map((item, index) => (
                    <Menu.Item key={index}>
                        {({ active }) => (
                            <button
                                type="button"
                                onClick={item.action}
                                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                                    active
                                        ? "bg-white dark:bg-slate-800 text-primary-600 dark:text-primary-400"
                                        : "text-slate-700 dark:text-slate-200"
                                }`}
                            >
                                <Icon icon={item.icon} className={`w-5 h-5 shrink-0 ${item.color}`} />
                                <span className="text-sm font-medium">{item.label}</span>
                            </button>
                        )}
                    </Menu.Item>
                ))}

                {/* Display Controls: Theme & Fullscreen */}
                <div className="my-1 border-t border-slate-200/70 dark:border-slate-800 pt-1 space-y-0.5">
                    <Menu.Item>
                        {({ active }) => (
                            <button
                                type="button"
                                onClick={() => setDarkMode(!isDark)}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors ${
                                    active
                                        ? "bg-white dark:bg-slate-800 text-primary-600 dark:text-primary-400"
                                        : "text-slate-700 dark:text-slate-200"
                                }`}
                            >
                                <span className="flex items-center gap-3">
                                    <Icon
                                        icon={isDark ? "ph:sun-bold" : "ph:moon-bold"}
                                        className="w-5 h-5 shrink-0 text-slate-500 dark:text-slate-300"
                                    />
                                    <span className="text-sm font-medium">
                                        {isDark ? "Light Theme" : "Dark Theme"}
                                    </span>
                                </span>
                                <span className="text-xs font-medium text-slate-400">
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
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors ${
                                    active
                                        ? "bg-white dark:bg-slate-800 text-primary-600 dark:text-primary-400"
                                        : "text-slate-700 dark:text-slate-200"
                                }`}
                            >
                                <span className="flex items-center gap-3">
                                    <Icon
                                        icon={isFullscreen ? "ph:arrows-in-bold" : "ph:arrows-out-bold"}
                                        className="w-5 h-5 shrink-0 text-slate-500 dark:text-slate-300"
                                    />
                                    <span className="text-sm font-medium">
                                        {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                                    </span>
                                </span>
                                <span className="text-xs font-medium text-slate-400">
                                    {isFullscreen ? "On" : "Off"}
                                </span>
                            </button>
                        )}
                    </Menu.Item>
                </div>

                {/* Logout */}
                <div className="border-t border-slate-200/70 dark:border-slate-800 pt-1 mt-1">
                    <Menu.Item>
                        {({ active }) => (
                            <button
                                type="button"
                                onClick={handleLogout}
                                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left text-red-600 dark:text-red-400 transition-colors ${
                                    active ? "bg-red-50 dark:bg-red-500/10" : ""
                                }`}
                            >
                                <Icon icon="ph:sign-out-bold" className="w-5 h-5 shrink-0" />
                                <span className="text-sm font-semibold">Logout</span>
                            </button>
                        )}
                    </Menu.Item>
                </div>
            </div>
        </Dropdown>
    );
};

export default Profile;
