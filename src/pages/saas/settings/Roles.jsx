import React, { useState, useEffect } from "react";
import { get, post, put, del } from "@/lib/apiClient";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/ui/Icon";
import Badge from "@/components/ui/Badge";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "react-toastify";
import { masterNavigation } from "@/configs/navigation";

const RolesManagement = () => {
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [currentRole, setCurrentRole] = useState(null);
    const [formData, setFormData] = useState({ name: "", access: [] });

    const fetchRoles = async () => {
        setLoading(true);
        try {
            const res = await get("/roles");
            setRoles(res.data);
        } catch (err) {
            toast.error("Failed to load roles");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRoles();
    }, []);

    const handleOpenModal = (role = null) => {
        if (role) {
            setCurrentRole(role);
            setFormData({
                name: role.Name,
                access: Array.isArray(role.Access) ? Array.from(new Set([...role.Access.map(String), "1", "1.1"])) : ["1", "1.1"] // Ensure dashboard is always present
            });
        } else {
            setCurrentRole(null);
            setFormData({ name: "", access: ["1", "1.1"] });
        }
        setIsEditOpen(true);
    };

    const handlePermissionToggle = (id) => {
        const idStr = String(id);
        
        const findItem = (list, targetId) => {
            for (const item of list) {
                if (String(item.id) === String(targetId)) return item;
                if (item.child) {
                    const found = findItem(item.child, targetId);
                    if (found) return found;
                }
            }
            return null;
        };

        const targetItem = findItem(masterNavigation, id);
        if (!targetItem) return;

        const getAllDescendantIds = (item) => {
            let ids = [];
            if (item.child) {
                item.child.forEach(c => {
                    ids.push(String(c.id));
                    ids = [...ids, ...getAllDescendantIds(c)];
                });
            }
            return ids;
        };

        const findParentIds = (list, targetId, path = []) => {
            for (const item of list) {
                if (String(item.id) === String(targetId)) return path;
                if (item.child) {
                    const res = findParentIds(item.child, targetId, [...path, String(item.id)]);
                    if (res) return res;
                }
            }
            return null;
        };

        const descendants = getAllDescendantIds(targetItem);
        const parents = findParentIds(masterNavigation, id) || [];

        setFormData(prev => {
            const hasChildren = descendants.length > 0;
            const isSelected = hasChildren
                ? descendants.some(d => prev.access.includes(d)) || prev.access.includes(idStr)
                : prev.access.includes(idStr);
            let newAccess = [...prev.access];

            if (isSelected) {
                // UNCHECKING: Remove self and all descendants
                newAccess = newAccess.filter(a => a !== idStr && !descendants.includes(a));
            } else {
                // CHECKING: Add self, all descendants, and all parents up the tree
                newAccess = Array.from(new Set([...newAccess, idStr, ...descendants, ...parents]));
            }

            return { ...prev, access: newAccess };
        });
    };

    const handleSubmit = async () => {
        if (!formData.name.trim()) return toast.warning("Role name is required");

        try {
            setLoading(true);
            if (currentRole) {
                await put(`/roles/${currentRole.ID}`, formData);
                toast.success("Role updated successfully");
            } else {
                await post("/roles", formData);
                toast.success("New role created successfully");
            }
            setIsEditOpen(false);
            fetchRoles();
        } catch (err) {
            toast.error(err.response?.data || "Operation failed");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this role? This action cannot be undone.")) return;
        try {
            await del(`/roles/${id}`);
            toast.success("Role deleted successfully");
            fetchRoles();
        } catch (err) {
            toast.error(err.response?.data || "Deletion failed");
        }
    };

    const allSelectableIds = masterNavigation
        .filter((item) => !item.isHeadr && !item.superAdminOnly && !item.studentOnly && !item.parentOnly)
        .flatMap((item) => [
            String(item.id),
            ...(item.child ? item.child.map((c) => String(c.id)) : []),
        ]);

    const handleSelectAll = () => {
        setFormData((prev) => ({
            ...prev,
            access: Array.from(new Set(["1", "1.1", ...allSelectableIds])),
        }));
    };

    const handleResetAccess = () => {
        setFormData((prev) => ({
            ...prev,
            access: ["1", "1.1"],
        }));
    };

    const renderPermissionSection = (item) => {
        const isHeader = item.isHeadr;
        const idStr = String(item.id);
        const totalChildren = item.child?.length || 0;
        const selectedChildren = totalChildren
            ? item.child.filter((c) => formData.access.includes(String(c.id))).length
            : 0;
        const isSelected = totalChildren > 0 ? selectedChildren > 0 : formData.access.includes(idStr);
        const isRequired = ["1", "1.1"].includes(idStr);

        if (isHeader) {
            return (
                <div key={item.id} className="pt-2 pb-1">
                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                        {item.title}
                    </span>
                </div>
            );
        }

        return (
            <div
                key={item.id}
                className={`rounded-xl border transition-all overflow-hidden ${
                    isSelected
                        ? "border-primary-200 dark:border-primary-500/30 bg-white dark:bg-[#141414]"
                        : "border-slate-200/80 dark:border-[#2f3336] bg-white dark:bg-[#111111]"
                }`}
            >
                {/* Module Header */}
                <div
                    onClick={() => !isRequired && handlePermissionToggle(item.id)}
                    className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                        isRequired ? "cursor-default" : "cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                    } ${totalChildren > 0 ? "border-b border-slate-100 dark:border-[#222528]" : ""}`}
                >
                    <div className="flex items-center gap-3 min-w-0">
                        <div
                            className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isSelected
                                    ? "bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                            }`}
                        >
                            <Icon icon={item.icon || "ph:squares-four-bold"} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className={`text-sm font-semibold truncate ${isSelected ? "text-slate-900 dark:text-slate-100" : "text-slate-600 dark:text-slate-300"}`}>
                                    {item.title}
                                </span>
                                {isRequired && (
                                    <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400">
                                        Required
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        {totalChildren > 0 && (
                            <span className="text-xs font-medium text-slate-400">
                                {selectedChildren}/{totalChildren}
                            </span>
                        )}
                        <div
                            className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                                isSelected ? "bg-primary-500 justify-end" : "bg-slate-200 dark:bg-slate-700 justify-start"
                            } ${isRequired ? "opacity-60" : ""}`}
                        >
                            <div className="h-4 w-4 rounded-full bg-white shadow-sm" />
                        </div>
                    </div>
                </div>

                {/* Sub-modules Grid */}
                {totalChildren > 0 && (
                    <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 bg-slate-50/50 dark:bg-[#0d0d0d]">
                        {item.child.map((child) => {
                            const childIdStr = String(child.id);
                            const isChildSelected = formData.access.includes(childIdStr);
                            const isChildRequired = ["1", "1.1"].includes(childIdStr);
                            return (
                                <div
                                    key={child.id}
                                    onClick={() => !isChildRequired && handlePermissionToggle(child.id)}
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all ${
                                        isChildRequired ? "cursor-default" : "cursor-pointer"
                                    } ${
                                        isChildSelected
                                            ? "bg-primary-50/70 border-primary-300 dark:bg-primary-500/10 dark:border-primary-500/40"
                                            : "bg-white dark:bg-[#141414] border-slate-200/70 dark:border-[#25282c] hover:border-slate-300 dark:hover:border-slate-700"
                                    }`}
                                >
                                    <div
                                        className={`h-4 w-4 rounded flex items-center justify-center shrink-0 transition-all border ${
                                            isChildSelected
                                                ? "bg-primary-500 border-primary-500 text-white"
                                                : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                                        } ${isChildRequired ? "opacity-60" : ""}`}
                                    >
                                        {isChildSelected && <Icon icon="ph:check-bold" className="text-[10px]" />}
                                    </div>
                                    <span
                                        className={`text-xs truncate ${
                                            isChildSelected
                                                ? "text-primary-700 dark:text-primary-300 font-semibold"
                                                : "text-slate-600 dark:text-slate-400 font-normal"
                                        }`}
                                    >
                                        {child.childtitle}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    };

    const topModules = masterNavigation.filter((item) => !item.isHeadr);

    return (
        <div className="space-y-4">
            <PageHeader
                icon="ph:shield-check-bold"
                title="Roles & Access"
                description="Manage user roles and granular access permissions for your institution modules."
            />

            {/* Cardless Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{roles.length}</span> institutional roles configured
                </div>
                <Button
                    text="Create New Role"
                    icon="ph:plus-circle-bold"
                    className="btn-primary h-[44px] px-5 whitespace-nowrap"
                    onClick={() => handleOpenModal()}
                />
            </div>

            {/* Role Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {roles.map((role) => {
                    const isProtected =
                        Boolean(role.IsSystem) ||
                        ["schooladmin", "student"].includes(
                            String(role.Name || "").trim().toLowerCase().replace(/\s+/g, "")
                        );
                    const accessSet = new Set(Array.isArray(role.Access) ? role.Access.map(String) : []);
                    const matchedModules = topModules.filter(
                        (m) =>
                            accessSet.has(String(m.id)) ||
                            (Array.isArray(m.child) && m.child.some((c) => accessSet.has(String(c.id))))
                    );
                    const assignedCount = role.Access?.length || 0;
                    const coveragePct = topModules.length
                        ? Math.min(100, Math.round((matchedModules.length / topModules.length) * 100))
                        : 0;

                    return (
                        <div
                            key={role.ID}
                            className="bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] rounded-2xl p-4 flex flex-col justify-between gap-4 hover:border-primary-300 dark:hover:border-primary-500/40 transition-all"
                        >
                            {/* Card Header */}
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div
                                        className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${
                                            isProtected
                                                ? "bg-gradient-to-br from-primary-500/15 to-secondary-500/15 text-primary-600 dark:text-primary-400"
                                                : "bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                        }`}
                                    >
                                        <Icon
                                            icon={isProtected ? "ph:shield-star-duotone" : "ph:user-gear-duotone"}
                                            className="w-6 h-6"
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mb-0.5">
                                            {role.Name}
                                        </h4>
                                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                            <span>Role #{role.ID}</span>
                                            <span>•</span>
                                            <span
                                                className={`font-medium ${
                                                    role.IsSystem
                                                        ? "text-primary-600 dark:text-primary-400"
                                                        : "text-amber-600 dark:text-amber-400"
                                                }`}
                                            >
                                                {role.IsSystem ? "System Defined" : "Custom Role"}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {isProtected ? (
                                    <span
                                        className="h-8 w-8 rounded-lg bg-slate-50 dark:bg-slate-800/70 flex items-center justify-center text-slate-400 shrink-0"
                                        title="System-defined role cannot be modified or deleted"
                                    >
                                        <Icon icon="ph:lock-key-bold" className="w-4 h-4" />
                                    </span>
                                ) : (
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            onClick={() => handleOpenModal(role)}
                                            title="Edit Role"
                                            className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-primary-600 hover:border-primary-300 transition-colors"
                                        >
                                            <Icon icon="ph:pencil-simple-bold" className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(role.ID)}
                                            title="Delete Role"
                                            className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-danger-500 hover:border-danger-300 transition-colors"
                                        >
                                            <Icon icon="ph:trash-bold" className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Module Tags */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-500 dark:text-slate-400">Accessible Modules</span>
                                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                                        {assignedCount} Assigned
                                    </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                    <div
                                        className="h-full rounded-full bg-gradient-to-r from-primary-500 to-secondary-500 transition-all"
                                        style={{ width: `${Math.max(coveragePct, assignedCount > 0 ? 12 : 0)}%` }}
                                    />
                                </div>
                                {matchedModules.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        {matchedModules.slice(0, 4).map((m) => (
                                            <span
                                                key={m.id}
                                                className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                                            >
                                                {m.title}
                                            </span>
                                        ))}
                                        {matchedModules.length > 4 && (
                                            <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400">
                                                +{matchedModules.length - 4} more
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <Modal
                title={currentRole ? "Edit Role & Access Control" : "Create New Custom Role"}
                activeModal={isEditOpen}
                onClose={() => setIsEditOpen(false)}
                className="max-w-4xl"
                centered
            >
                <div className="space-y-5">
                    <Textinput
                        label="Role Name"
                        placeholder="e.g. Finance Head, Junior Registrar"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        icon="ph:identification-card-bold"
                    />

                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2">
                                <h5 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-0">
                                    Module Permissions
                                </h5>
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400">
                                    {formData.access.length} selected
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleSelectAll}
                                    className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline px-2 py-1"
                                >
                                    Select All
                                </button>
                                <span className="text-slate-300 dark:text-slate-700">|</span>
                                <button
                                    type="button"
                                    onClick={handleResetAccess}
                                    className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 px-2 py-1"
                                >
                                    Reset
                                </button>
                            </div>
                        </div>

                        <div className="max-h-[460px] overflow-y-auto pr-1 custom-scrollbar space-y-2.5">
                            {masterNavigation
                                .filter((item) => !item.superAdminOnly && !item.studentOnly && !item.parentOnly)
                                .map((item) => renderPermissionSection(item))}
                        </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-[#25282c]">
                        <Button
                            text="Cancel"
                            className="btn-light h-10 pl-5 pr-5 w-full sm:w-auto justify-center whitespace-nowrap"
                            onClick={() => setIsEditOpen(false)}
                        />
                        <Button
                            text={currentRole ? "Save Changes" : "Create Role"}
                            className="btn-primary h-10 pl-6 pr-6 w-full sm:w-auto justify-center whitespace-nowrap"
                            onClick={handleSubmit}
                            loading={loading}
                        />
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default RolesManagement;
