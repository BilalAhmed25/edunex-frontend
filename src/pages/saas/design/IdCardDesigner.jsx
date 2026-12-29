import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import Icon from "@/components/ui/Icon";

const PLANNED_CAPABILITIES = [
    {
        icon: "ph:student-duotone",
        title: "Student & Staff ID Cards",
        desc: "Separate reusable templates for Students and Staff members with portrait or landscape orientation.",
    },
    {
        icon: "ph:cards-duotone",
        title: "Front & Back Canvas",
        desc: "Upload custom front and back card backgrounds and drag-and-drop photos, names, GR #, and roles.",
    },
    {
        icon: "ph:qr-code-duotone",
        title: "QR / Barcode & Verification",
        desc: "Place scannable QR codes or barcodes for instant attendance and campus verification.",
    },
    {
        icon: "ph:printer-duotone",
        title: "Bulk Print & Snapshot Preservation",
        desc: "Generate print-ready multi-card sheets while preserving the exact design of previously issued cards.",
    },
];

const IdCardDesigner = () => {
    return (
        <div className="space-y-6 animate-fade-in">
            <PageHeader
                icon="ph:identification-badge-duotone"
                title="ID Card Designer"
                description="Design custom Student and Staff ID cards with drag-and-drop layouts, photos, and QR codes."
            />

            <div className="rounded-2xl bg-white dark:bg-[#111111] border border-slate-200/80 dark:border-[#2f3336] p-6 sm:p-10 text-center">
                <div className="max-w-xl mx-auto">
                    <div className="inline-flex items-center justify-center mb-4">
                        <Icon
                            icon="ph:identification-card-duotone"
                            className="w-16 h-16 text-primary-500"
                        />
                    </div>
                    <div className="mb-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300 border border-primary-200/70 dark:border-primary-500/30">
                            <Icon icon="ph:sparkle-bold" className="w-3.5 h-3.5" />
                            Coming Soon
                        </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                        ID Card Visual Designer
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
                        This standalone workspace will let authorized designers upload custom Student &amp; Staff ID card backgrounds, position dynamic fields visually, and print ID cards in bulk.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-left max-w-5xl mx-auto">
                    {PLANNED_CAPABILITIES.map((item) => (
                        <div
                            key={item.title}
                            className="rounded-xl border border-slate-200/80 dark:border-[#2f3336] bg-slate-50/60 dark:bg-[#161820] p-4 space-y-2"
                        >
                            <Icon icon={item.icon} className="w-7 h-7 text-primary-500" />
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-0">
                                {item.title}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 leading-relaxed">
                                {item.desc}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default IdCardDesigner;
