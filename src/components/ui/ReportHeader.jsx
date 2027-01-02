import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { QRCodeSVG } from "qrcode.react";
import { get } from "@/lib/apiClient";

export const DEFAULT_PORTRAIT_HEADER =
    "https://res.cloudinary.com/drfbtgfho/image/upload/v1798896876/edunex/header-placeholders/header-portrait-1600x200.png";
export const DEFAULT_LANDSCAPE_HEADER =
    "https://res.cloudinary.com/drfbtgfho/image/upload/v1798896877/edunex/header-placeholders/header-landscape-2400x200.png";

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

    const maxHeightClass = isLandscape
        ? compact
            ? "max-h-[72px]"
            : "max-h-[96px]"
        : compact
            ? "max-h-[76px]"
            : "max-h-[100px]";

    if (!qrValue) {
        return (
            <div className={`edunex-report-header w-full overflow-hidden flex justify-center ${className}`}>
                <img
                    src={headerImageUrl}
                    alt={`${schoolName} ${isLandscape ? "Landscape" : "Portrait"} Header`}
                    crossOrigin="anonymous"
                    className={`max-w-full w-auto h-auto ${maxHeightClass} block`}
                />
            </div>
        );
    }

    return (
        <div
            className={`edunex-report-header w-full flex items-center justify-between gap-3 overflow-hidden ${className}`}
        >
            <div className="flex-1 min-w-0 flex items-center">
                <img
                    src={headerImageUrl}
                    alt={`${schoolName} ${isLandscape ? "Landscape" : "Portrait"} Header`}
                    crossOrigin="anonymous"
                    className={`max-w-full w-auto h-auto ${maxHeightClass} block`}
                />
            </div>
            <div className="shrink-0 flex flex-col items-center justify-center pr-2 py-0.5">
                <div className="p-0.5 bg-white">
                    <QRCodeSVG
                        value={qrValue}
                        size={compact ? 48 : 64}
                        level="M"
                    />
                </div>
                {qrLabel && (
                    <span className="mt-0.5 text-[8.5px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                        {qrLabel}
                    </span>
                )}
            </div>
        </div>
    );
};

export default ReportHeader;
