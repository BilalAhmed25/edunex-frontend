import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import { get } from "@/lib/apiClient";
import { isParentUser } from "@/configs/navigation";
import Icon from "@/components/ui/Icon";

const ParentPortalContext = createContext({
    parentInfo: null,
    childrenList: [],
    selectedChild: null,
    selectedChildId: null,
    setSelectedChildId: () => {},
    loadingChildren: false,
    refreshChildren: () => {},
});

export const ParentPortalProvider = ({ children }) => {
    const { user, isAuth } = useSelector((state) => state.auth);
    const isParent = isAuth && isParentUser(user);

    const [parentInfo, setParentInfo] = useState(null);
    const [childrenList, setChildrenList] = useState([]);
    const [selectedChildId, setSelectedChildIdState] = useState(() => {
        return localStorage.getItem("parent_selected_child") || null;
    });
    const [loadingChildren, setLoadingChildren] = useState(false);

    const refreshChildren = useCallback(async () => {
        if (!isParent) return;
        try {
            setLoadingChildren(true);
            const res = await get("/parent/children");
            const data = res.data || {};
            const list = Array.isArray(data.children) ? data.children : [];
            setParentInfo(data.parent || null);
            setChildrenList(list);

            setSelectedChildIdState((prev) => {
                if (prev && list.some((c) => String(c.ID) === String(prev))) {
                    return String(prev);
                }
                const firstId = list[0] ? String(list[0].ID) : null;
                if (firstId) localStorage.setItem("parent_selected_child", firstId);
                return firstId;
            });
        } catch (err) {
            console.error("Failed to load parent children:", err);
        } finally {
            setLoadingChildren(false);
        }
    }, [isParent]);

    useEffect(() => {
        if (isParent) {
            refreshChildren();
        } else {
            setChildrenList([]);
            setParentInfo(null);
        }
    }, [isParent, refreshChildren]);

    const setSelectedChildId = (id) => {
        const str = id ? String(id) : null;
        setSelectedChildIdState(str);
        if (str) localStorage.setItem("parent_selected_child", str);
        else localStorage.removeItem("parent_selected_child");
    };

    const selectedChild =
        childrenList.find((c) => String(c.ID) === String(selectedChildId)) ||
        childrenList[0] ||
        null;

    return (
        <ParentPortalContext.Provider
            value={{
                parentInfo,
                childrenList,
                selectedChild,
                selectedChildId: selectedChild ? String(selectedChild.ID) : null,
                setSelectedChildId,
                loadingChildren,
                refreshChildren,
            }}
        >
            {children}
        </ParentPortalContext.Provider>
    );
};

export const useParentPortal = () => useContext(ParentPortalContext);

export const ChildSwitcher = () => {
    const { childrenList, selectedChild, setSelectedChildId, loadingChildren } = useParentPortal();

    if (loadingChildren) {
        return (
            <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-3 animate-pulse h-16" />
        );
    }

    if (childrenList.length === 0) {
        return (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-4 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2.5">
                <Icon icon="ph:warning-circle-bold" className="w-5 h-5 shrink-0" />
                <span>No student profiles are linked to your phone/email yet. Please contact school management.</span>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-3 flex flex-wrap items-center gap-2.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-1.5 flex items-center gap-1.5 shrink-0">
                <Icon icon="ph:users-three-bold" className="w-4 h-4 text-primary-500" />
                <span>{childrenList.length > 1 ? "Select Child:" : "Child:"}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-1">
                {childrenList.map((child) => {
                    const active = selectedChild && String(child.ID) === String(selectedChild.ID);
                    const fullName = `${child.FirstName || ""} ${child.LastName || ""}`.trim();
                    const sub = child.ClassName
                        ? `${child.ClassName}${child.SectionName ? ` — ${child.SectionName}` : ""}`
                        : (child.Courses || []).map((c) => c.CourseTitle).join(", ") || "Course Only";
                    return (
                        <button
                            key={child.ID}
                            type="button"
                            onClick={() => setSelectedChildId(child.ID)}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all ${
                                active
                                    ? "bg-primary-500/10 border-primary-500 text-primary-700 dark:text-primary-300"
                                    : "bg-slate-50 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-700/70 text-slate-700 dark:text-slate-200 hover:border-primary-300"
                            }`}
                        >
                            <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                                {child.Photo ? (
                                    <img src={child.Photo} alt={fullName} className="h-full w-full object-cover" />
                                ) : (
                                    <Icon icon="ph:user-bold" className="w-4 h-4" />
                                )}
                            </div>
                            <div className="min-w-0 leading-tight">
                                <div className="text-xs font-bold truncate max-w-[160px]">{fullName}</div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                                    GR #: {child.GRNumber} &bull; {sub}
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};
