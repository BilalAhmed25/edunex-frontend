import React, { useEffect, useState } from "react";
import { get } from "@/lib/apiClient";
import BrandLogo from "@/assets/images/logo/logo.png";

const ReportHeader = ({ school: schoolProp = null, className = "" }) => {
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
        <div className={`w-full pt-4 pb-3 border-b border-slate-200 flex items-center gap-4 ${className}`}>
            <img
                src={schoolLogo}
                alt={schoolName}
                crossOrigin="anonymous"
                className="w-44 h-auto max-h-28 object-contain object-left shrink-0"
            />
            <div className="min-w-0 flex-1 text-center space-y-1">
                <h1 className="text-3xl font-bold text-slate-900 leading-tight mb-0">
                    {schoolName}
                </h1>
                {schoolAddress && (
                    <p className="text-xs text-slate-600 mb-0 leading-relaxed">
                        {schoolAddress}
                    </p>
                )}
                {(schoolPhone || schoolEmail) && (
                    <p className="text-xs text-slate-600 mb-0">
                        {[schoolPhone, schoolEmail].filter(Boolean).join(" • ")}
                    </p>
                )}
            </div>
        </div>
    );
};

export default ReportHeader;
