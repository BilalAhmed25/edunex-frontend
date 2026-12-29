import React, { useState, useEffect, useMemo } from "react";
import { get, post, put, del } from "@/lib/apiClient";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import DataTable from "@/components/ui/DataTable";
import SkeletonTable from "@/components/skeleton/Table";
import Icon from "@/components/ui/Icon";
import { toast } from "react-toastify";
import PageHeader from "@/components/ui/PageHeader";
import ReportViewer from "@/components/ui/ReportViewer";
import FeeStructureReport from "@/components/ui/FeeStructureReport";

const FeeStructures = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [printConfig, setPrintConfig] = useState(null);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editId, setEditId] = useState(null);

    const [academicYears, setAcademicYears] = useState([]);
    const [classes, setClasses] = useState([]);
    const [filterYearID, setFilterYearID] = useState("");

    const [formData, setFormData] = useState({
        academicYearID: "",
        classID: "",
        feeType: "",
        amount: "",
        isOneTime: "",
        dueDayOfMonth: "",
        submissionFrom: "",
        submissionTill: "",
    });

    const ordinalSuffix = (n) => {
        const s = ["th", "st", "nd", "rd"];
        const v = n % 100;
        return n + (s[(v - 20) % 10] || s[v] || s[0]);
    };

    const formatDueDayLabel = (day) => {
        const n = Number(day);
        if (!n) return "";
        return n === 31 ? "last day" : ordinalSuffix(n);
    };

    // PIVOT Logic: Group flat data by Class and Year
    const pivotedData = useMemo(() => {
        const groups = {};
        const allFeeTypes = new Set();

        const filtered = filterYearID
            ? data.filter(item => item.AcademicYearID === parseInt(filterYearID))
            : data;

        filtered.forEach(item => {
            const key = `${item.ClassID}_${item.AcademicYearID}`;
            if (!groups[key]) {
                groups[key] = {
                    classID: item.ClassID,
                    className: item.ClassName,
                    academicYearID: item.AcademicYearID,
                    academicYearName: item.AcademicYearName
                };
            }
            groups[key][item.FeeType] = item;
            allFeeTypes.add(item.FeeType);
        });

        return {
            rows: Object.values(groups),
            feeTypes: Array.from(allFeeTypes).sort()
        };
    }, [data, filterYearID]);

    const columns = useMemo(() => {
        const cols = [
            {
                Header: "Session",
                accessor: "academicYearName",
                Cell: ({ value }) => <span className="text-xs font-bold text-slate-400 tracking-tight">{value}</span>
            },
            {
                Header: "Class",
                accessor: "className",
                Cell: ({ value }) => <Badge label={value} className="badge-soft-primary px-3 py-1 text-xs font-bold" />
            }
        ];

        // Add dynamically generated fee type columns
        pivotedData.feeTypes.forEach(type => {
            cols.push({
                Header: type,
                accessor: type,
                Cell: ({ value }) => value ? (
                    <div className="group relative cursor-pointer" onClick={() => handleEdit(value)}>
                        <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100 group-hover:text-primary-500 transition-colors">
                            <span className="text-xs text-slate-400 font-medium">Rs. </span>
                            {parseFloat(value.Amount).toLocaleString()}
                        </div>
                        {Boolean(value.IsOneTime) ? (
                            <div className="text-[10px] text-amber-600 dark:text-amber-400 font-medium leading-tight mt-0.5 whitespace-nowrap">
                                One-Time{value.SubmissionTill ? ` • Till ${new Date(value.SubmissionTill).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}` : ""}
                            </div>
                        ) : (
                            <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium leading-tight mt-0.5 whitespace-nowrap">
                                Recurring{value.DueDayOfMonth ? ` • After ${formatDueDayLabel(value.DueDayOfMonth)}` : ""}
                            </div>
                        )}
                        <div className="absolute -top-8 left-0 invisible group-hover:visible bg-slate-900 border border-slate-700 text-white text-xs px-2 py-1 rounded-md  whitespace-nowrap z-50 shadow-2xl opacity-0 group-hover:opacity-100 transition-all translate-y-1 group-hover:translate-y-0">
                            <span className="flex items-center gap-1">
                                <Icon icon="heroicons-outline:pencil" className="w-3 h-3" /> Click to Edit
                            </span>
                        </div>
                    </div>
                ) : <span className="text-slate-300 dark:text-slate-700  text-xs">--</span>
            });
        });

        cols.push({
            Header: "Manage",
            Cell: ({ row }) => (
                <div className="flex space-x-2">
                    <button
                        onClick={() => {
                            resetForm();
                            setFormData(prev => ({
                                ...prev,
                                academicYearID: row.original.academicYearID,
                                classID: row.original.classID
                            }));
                            setIsOpen(true);
                        }}
                        className="text-primary-500 hover:text-primary-600 p-1.5 bg-primary-50 dark:bg-primary-900/10 rounded-md transition-all duration-200"
                        title="Add Another Fee to this Class"
                    >
                        <Icon icon="heroicons-outline:plus-circle" className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => setPrintConfig({ mode: "class", row: row.original })}
                        className="text-slate-500 hover:text-primary-600 p-1.5 bg-slate-50 dark:bg-slate-800 rounded-md transition-all duration-200"
                        title="Print Class Fee Structure (A5)"
                    >
                        <Icon icon="ph:printer-bold" className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => handleDeleteClassFees(row.original)}
                        className="text-slate-500 hover:text-danger-500 p-1.5 bg-slate-50 dark:bg-slate-800 rounded-md transition-all duration-200"
                        title="Delete Class Fee Profile"
                    >
                        <Icon icon="heroicons-outline:trash" className="w-5 h-5" />
                    </button>
                </div>
            )
        });

        return cols;
    }, [pivotedData]);

    const fetchFeeStructures = async () => {
        try {
            setLoading(true);
            const res = await get("/finance/fee-structures");
            if (res?.data) {
                setData(res.data);
            }
        } catch (err) {
            toast.error("Failed to load fee structures");
        } finally {
            setLoading(false);
        }
    };

    const fetchDropdowns = async () => {
        try {
            const [yearsRes, classesRes] = await Promise.all([
                get("/academic/years"),
                get("/academic/classes")
            ]);

            if (yearsRes?.data) {
                const yearOpts = yearsRes.data.map(y => ({ value: y.ID, label: y.Name }));
                setAcademicYears(yearOpts);

                const activeYear = yearsRes.data.find(y => y.IsActive) || yearsRes.data[0];
                if (activeYear) {
                    setFilterYearID((prev) => prev || activeYear.ID);
                    if (!isEditMode && !formData.academicYearID) {
                        setFormData(prev => ({ ...prev, academicYearID: activeYear.ID }));
                    }
                }
            }
            if (classesRes?.data) {
                setClasses(classesRes.data.map(c => ({ value: c.ID, label: c.Name })));
            }
        } catch (err) {
            toast.error("Failed to load configuration data");
        }
    };

    useEffect(() => {
        fetchFeeStructures();
        fetchDropdowns();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleEdit = (item) => {
        setEditId(item.ID);
        setFormData({
            academicYearID: item.AcademicYearID,
            classID: item.ClassID,
            feeType: item.FeeType,
            amount: item.Amount,
            isOneTime: Boolean(item.IsOneTime),
            dueDayOfMonth: item.DueDayOfMonth ? String(item.DueDayOfMonth) : "",
            submissionFrom: item.SubmissionFrom ? String(item.SubmissionFrom).slice(0, 10) : "",
            submissionTill: item.SubmissionTill ? String(item.SubmissionTill).slice(0, 10) : "",
        });
        setIsEditMode(true);
        setIsOpen(true);
    };

    const handleDeleteClassFees = async (row) => {
        if (!window.confirm(`Delete all fee structures for class ${row.className} in session ${row.academicYearName}?`)) return;

        try {
            // Find all IDs to delete
            const idsToDelete = pivotedData.feeTypes
                .map(type => row[type]?.ID)
                .filter(id => id);

            for (const id of idsToDelete) {
                await del(`/finance/fee-structures/${id}`);
            }
            toast.success("Class fee profile cleared");
            fetchFeeStructures();
        } catch (err) {
            toast.error("Partial failure during deletion");
        }
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (formData.isOneTime === "") {
            return toast.warning("Please select Fee Type (Recurring or One-Time)");
        }
        if (formData.isOneTime === false) {
            const d = Number(formData.dueDayOfMonth);
            if (!formData.dueDayOfMonth || !Number.isInteger(d) || d < 1 || d > 31) {
                return toast.warning("Please enter a valid due day between 1 and 31 (31 = last day of every month)");
            }
        }
        setIsSubmitting(true);
        try {
            const payload = {
                ...formData,
                isOneTime: Boolean(formData.isOneTime),
                dueDayOfMonth: formData.isOneTime ? null : Number(formData.dueDayOfMonth),
            };
            if (isEditMode) {
                await put(`/finance/fee-structures/${editId}`, payload);
                toast.success("Fee structure successfully synchronized");
            } else {
                await post("/finance/fee-structures", payload);
                toast.success("New fee structure established");
            }
            setIsOpen(false);
            resetForm();
            fetchFeeStructures();
        } catch (err) {
            toast.error(err.response?.data || "Operation failed");
        } finally {
            setIsSubmitting(false);
        }
    };

    const resetForm = () => {
        setFormData(prev => ({
            ...prev,
            feeType: "",
            amount: "",
            isOneTime: "",
            dueDayOfMonth: "",
            submissionFrom: "",
            submissionTill: "",
        }));
        setIsEditMode(false);
        setEditId(null);
    };

    return (
        <div className="space-y-6">
            <PageHeader
                icon="ph:wallet-bold"
                title="Fee Structures"
                description="Consolidate and define fee components across different academic tracks."
            />

            {/* Filter & Action Bar (Cardless, Single Row) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="w-full sm:w-[280px]">
                    <Select
                        name="filterYear"
                        label="Filter by Session"
                        options={academicYears}
                        value={academicYears.find(y => y.value === (filterYearID ? parseInt(filterYearID) : null)) || null}
                        onChange={(opt) => setFilterYearID(opt ? opt.value : "")}
                        placeholder="Select Session..."
                        icon="ph:calendar-blank-duotone"
                    />
                </div>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full sm:w-auto sm:shrink-0">
                    <Button
                        text="Print All"
                        icon="ph:printer-bold"
                        className="btn-light h-[48px] px-3.5 sm:px-4 flex-1 sm:flex-none justify-center whitespace-nowrap"
                        disabled={pivotedData.rows.length === 0}
                        onClick={() => setPrintConfig({ mode: "complete" })}
                    />
                    <Button
                        text="Add Fee Structure"
                        icon="ph:plus-bold"
                        className="btn-primary h-[48px] pl-4 pr-4 sm:pl-5 sm:pr-5 flex-1 sm:flex-none justify-center whitespace-nowrap"
                        onClick={() => {
                            resetForm();
                            setIsOpen(true);
                        }}
                    />
                </div>
            </div>

            {loading ? (
                <div className="card p-4 border dark:border-[#2f3336] bg-white dark:bg-[#111111] rounded-xl shadow-none">
                    <SkeletonTable count={5} />
                </div>
            ) : (
                <div className="card border dark:border-[#2f3336] rounded-xl overflow-hidden bg-white dark:bg-[#111111] shadow-none">
                    <DataTable
                        columns={columns}
                        data={pivotedData.rows}
                        pageSize={10}
                    />
                </div>
            )}

            <Modal
                title={isEditMode ? "Modify Fee Entity" : "Establish New Fee Entity"}
                activeModal={isOpen}
                onClose={() => setIsOpen(false)}
                className="max-w-xl"
            >
                <form onSubmit={onSubmit} className="space-y-6">
                    <div className="bg-primary-50 dark:bg-primary-900/10 text-primary-600 dark:text-primary-400 p-4 py-3 rounded-xl text-xs flex items-start gap-3 border border-primary-100 dark:border-primary-800/30 font-medium leading-relaxed">
                        <Icon icon="ph:info-bold" className="w-5 h-5 flex-shrink-0 mt-0.5" />
                        <span>
                            Fee structures define the standard amounts formatted in <b>Rs.</b> per class for a specific academic year.
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-left">
                        <Select
                            name="academicYearID"
                            label="Academic Year"
                            options={academicYears}
                            value={academicYears.find(opt => opt.value === formData.academicYearID)}
                            onChange={(opt) => setFormData(p => ({ ...p, academicYearID: opt ? opt.value : "" }))}
                            placeholder="Search Year..."
                            required
                            icon="ph:calendar-bold"
                        />
                        <Select
                            name="classID"
                            label="Target Class"
                            options={classes}
                            value={classes.find(opt => opt.value === formData.classID)}
                            onChange={(opt) => setFormData(p => ({ ...p, classID: opt ? opt.value : "" }))}
                            placeholder="Search Class..."
                            required
                            icon="ph:chalkboard-bold"
                        />
                    </div>

                    <Textinput
                        name="feeType"
                        label="Fee Type / Entity Title"
                        placeholder="e.g. Monthly Tuition, Annual Maintenance"
                        value={formData.feeType}
                        onChange={handleChange}
                        required
                        icon="ph:tag-bold"
                    />

                    <Textinput
                        name="amount"
                        label="Standard Amount (Rs.)"
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        value={formData.amount}
                        onChange={handleChange}
                        required
                        className="text-lg"
                        icon="ph:money-bold"
                    />

                    {/* Frequency Toggle: Recurring vs One-Time */}
                    <div className="space-y-3">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Fee Type (One-Time or Recurring) *
                        </div>
                        <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
                            <button
                                type="button"
                                onClick={() => setFormData((p) => ({ ...p, isOneTime: false, submissionFrom: "", submissionTill: "" }))}
                                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                                    formData.isOneTime === false
                                        ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                        : "text-slate-500"
                                }`}
                            >
                                Recurring (Monthly)
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormData((p) => ({ ...p, isOneTime: true, dueDayOfMonth: "" }))}
                                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                                    formData.isOneTime === true
                                        ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
                                        : "text-slate-500"
                                }`}
                            >
                                One-Time Fee
                            </button>
                        </div>

                        {formData.isOneTime === false && (
                            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2.5">
                                <Textinput
                                    type="number"
                                    name="dueDayOfMonth"
                                    label="Due After Date of Every Month (1–31) *"
                                    icon="ph:calendar-check-bold"
                                    min={1}
                                    max={31}
                                    step={1}
                                    placeholder="e.g. 10 (or 31 for last day of month)"
                                    value={formData.dueDayOfMonth}
                                    onChange={(e) => {
                                        const raw = e.target.value;
                                        if (raw === "") {
                                            setFormData((p) => ({ ...p, dueDayOfMonth: "" }));
                                            return;
                                        }
                                        const num = Math.min(31, Math.max(1, parseInt(raw, 10) || 1));
                                        setFormData((p) => ({ ...p, dueDayOfMonth: String(num) }));
                                    }}
                                    required
                                />
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-0">
                                    Enter a day from <strong>1 to 31</strong> (<strong>31</strong> = last day of every month). After this day passes, unpaid students are automatically counted in <strong>Fee Dues &amp; Reminders</strong>.
                                </p>
                            </div>
                        )}

                        {formData.isOneTime === true && (
                            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Textinput
                                        type="date"
                                        name="submissionFrom"
                                        label="Submission From *"
                                        value={formData.submissionFrom}
                                        onChange={handleChange}
                                        icon="ph:calendar-blank-bold"
                                        required
                                    />
                                    <Textinput
                                        type="date"
                                        name="submissionTill"
                                        label="Submission Till *"
                                        value={formData.submissionTill}
                                        onChange={handleChange}
                                        icon="ph:calendar-check-bold"
                                        required
                                    />
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-0">
                                    Students can pay during this window. After the <strong>Submission Till</strong> date passes, unpaid students are automatically counted in <strong>Fee Dues &amp; Reminders</strong>.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="pt-4 flex items-center justify-end space-x-3 border-t dark:border-slate-800">
                        <Button
                            text="Cancel"
                            disabled={isSubmitting}
                            className="btn-light px-8 h-[44px] rounded-xl"
                            onClick={() => setIsOpen(false)}
                        />
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="btn-primary px-10 h-[44px] rounded-xl flex items-center gap-2"
                            text={isSubmitting ? "Please wait..." : (isEditMode ? "Synchronize Updates" : "Create Structure")}
                        />
                    </div>
                </form>
            </Modal>

            {printConfig && (
                <ReportViewer
                    title={
                        printConfig.mode === "class" && printConfig.row
                            ? `Fee Structure — ${printConfig.row.className}`
                            : "Complete Fee Structure"
                    }
                    format="a5"
                    orientation="portrait"
                    onClose={() => setPrintConfig(null)}
                >
                    <FeeStructureReport
                        mode={printConfig.mode}
                        rows={pivotedData.rows}
                        feeTypes={pivotedData.feeTypes}
                        selectedRow={printConfig.row || null}
                        sessionLabel={
                            filterYearID
                                ? academicYears.find((y) => y.value === parseInt(filterYearID))?.label || "Selected Session"
                                : "All Sessions"
                        }
                    />
                </ReportViewer>
            )}
        </div>
    );
};

export default FeeStructures;
