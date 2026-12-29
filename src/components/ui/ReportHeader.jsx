import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { QRCodeSVG } from "qrcode.react";
import { get } from "@/lib/apiClient";

export const DEFAULT_PORTRAIT_HEADER =
    "https://res.cloudinary.com/drfbtgfho/image/upload/v1798538247/edunex/header-placeholders/header-portrait-1600x320.png";
export const DEFAULT_LANDSCAPE_HEADER =
    "https://res.cloudinary.com/drfbtgfho/image/upload/v1798538248/edunex/header-placeholders/header-landscape-2400x320.png";

const ReportHeader = ({
    school: schoolProp = null,
    orientation = "portrait",
    compact = false,
    className = "",
    qrValue = null,
    qrLabel = "",
}) => {
    const cachedSchool = useSelector((state) => state.auth?.school);
    const [fetchedSchool, setFetchedSchool] = useState(null);

    useEffect(() => {
        if (schoolProp || cachedSchool) return;
        const fetchProfile = async () => {
            try {
                const res = await get("/users/school/profile");
                setFetchedSchool(res.data);
            } catch (err) {
                console.error("Failed to load school profile for report header");
            }
        };
        fetchProfile();
    }, [schoolProp, cachedSchool]);

    const school = schoolProp || cachedSchool || fetchedSchool;
    const isLandscape = orientation === "landscape";
    const headerImageUrl = isLandscape
        ? school?.HeaderLandscapeUrl || DEFAULT_LANDSCAPE_HEADER
        : school?.HeaderPortraitUrl || DEFAULT_PORTRAIT_HEADER;
    const schoolName = school?.Name || "Educational Institute";

    if (!qrValue) {
        return (
            <div className={`edunex-report-header w-full border-b border-slate-200 overflow-hidden ${className}`}>
                <img
                    src={headerImageUrl}
                    alt={`${schoolName} ${isLandscape ? "Landscape" : "Portrait"} Header`}
                    crossOrigin="anonymous"
                    className="w-full h-auto block object-cover"
                />
            </div>
        );
    }

    return (
        <div
            className={`edunex-report-header w-full border-b border-slate-200 flex items-center gap-3 overflow-hidden ${className}`}
        >
            <div className="flex-1 min-w-0">
                <img
                    src={headerImageUrl}
                    alt={`${schoolName} ${isLandscape ? "Landscape" : "Portrait"} Header`}
                    crossOrigin="anonymous"
                    className="w-full h-auto block object-cover"
                />
            </div>
            <div className="shrink-0 flex flex-col items-center justify-center pr-2 py-1">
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
        </div>
    );
};

export default ReportHeader;
