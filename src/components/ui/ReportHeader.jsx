import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { get } from "@/lib/apiClient";
import BrandLogo from "@/assets/images/logo/logo.png";

const ReportHeader = ({ school: schoolProp = null, compact = false, className = "", logoClassName = "", qrValue = null, qrLabel = "" }) => {
    const [fetchedSchool, setFetchedSchool] = useState(null);

    useEffect(() => {
        if (schoolProp) return;
        const fetchProfile = async () => {
            try {
                const res = await get("/users/school/profile");
                setFetchedSchool(res.data);
            } catch (err) {
                console.error("Failed to load school profile for report header");
            }
        };
        fetchProfile();
    }, [schoolProp]);

    const school = schoolProp || fetchedSchool;
    const schoolName = school?.Name || "Educational Institute";
    const schoolLogo = school?.LogoUrl || BrandLogo;
    const schoolAddress = school?.Address || "";
    const schoolPhone = school?.Phone || "";
    const schoolEmail = school?.Email || "";

    return (
        <div
            className={`edunex-report-header w-full border-b border-slate-200 flex items-center ${
                compact ? "pt-3 pb-2.5 gap-3" : "pt-4 pb-3 gap-4"
            } ${className}`}
        >
            <img
                src={schoolLogo}
                alt={schoolName}
                crossOrigin="anonymous"
                className={`h-auto object-contain object-left shrink-0 ${
                    logoClassName || (compact ? "w-28 max-h-16" : "w-44 max-h-28")
                }`}
            />
            <div className={`min-w-0 flex-1 text-left ${compact ? "space-y-0.5" : "space-y-1"}`}>
                <h1
                    className={`font-bold uppercase tracking-wide text-slate-900 leading-tight mb-0 ${
                        compact ? "text-lg" : "text-3xl"
                    }`}
                >
                    {schoolName}
                </h1>
                {schoolAddress && (
                    <p
                        className={`text-slate-600 mb-0 leading-snug ${
                            compact ? "text-[10px]" : "text-xs leading-relaxed"
                        }`}
                    >
                        {schoolAddress}
                    </p>
                )}
                {(schoolPhone || schoolEmail) && (
                    <p className={`text-slate-600 mb-0 ${compact ? "text-[10px]" : "text-xs"}`}>
                        {[schoolPhone, schoolEmail].filter(Boolean).join(" • ")}
                    </p>
                )}
            </div>
            {qrValue && (
                <div className="shrink-0 flex flex-col items-center justify-center pl-2">
                    <div className="p-1 bg-white">
                        <QRCodeSVG
                            value={qrValue}
                            size={compact ? 54 : 74}
                            level="M"
                        />
                    </div>
                    {qrLabel && (
                        <span className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                            {qrLabel}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
};

export default ReportHeader;
