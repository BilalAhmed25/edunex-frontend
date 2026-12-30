import React from "react";
import moment from "moment";
import { QRCodeSVG } from "qrcode.react";
import Icon from "@/components/ui/Icon";
import { ID_CARD_DPI } from "@/components/design/IdCardDesignerCanvas";

const getTransformForAlign = (align) => {
    if (align === "left") return "translate(0%, -50%)";
    if (align === "right") return "translate(-100%, -50%)";
    return "translate(-50%, -50%)";
};

const getPhotoRadiusClass = (shape) => {
    if (shape === "square") return "rounded-none";
    if (shape === "rounded") return "rounded-xl";
    return "rounded-full";
};

export const resolveIdCardFieldValue = (key, member, school) => {
    if (!member) return "";
    const isStaff = member.type === "staff";
    const validThruFormatted = member.validThru
        ? moment(member.validThru).format("MMM YYYY")
        : moment().add(1, "year").format("MMM YYYY");

    if (isStaff) {
        switch (key) {
            case "staffName":
                return member.fullName || "";
            case "designation":
                return member.designation || "";
            case "department":
                return member.department || "";
            case "employeeId":
                return member.employeeId ? `EMP #: ${member.employeeId}` : "";
            case "joiningDate":
                return member.joiningDate ? `Joined: ${moment(member.joiningDate).format("DD MMM YYYY")}` : "";
            case "bloodGroup":
                return member.bloodGroup ? `Blood Group: ${member.bloodGroup}` : "";
            case "validThru":
                return `Valid Thru: ${validThruFormatted}`;
            case "schoolName":
                return school?.Name || "";
            case "phone":
                return member.phone || "";
            case "email":
                return member.email || "";
            case "cnic":
                return member.cnic ? `CNIC: ${member.cnic}` : "";
            case "emergencyContact":
                return member.emergencyContact ? `Emergency: ${member.emergencyContact}` : "";
            case "address":
                return member.address || "";
            case "schoolPhone":
                return school?.Phone ? `Tel: ${school.Phone}` : "";
            case "instructions":
                return "Property of Institute. Return if found.";
            case "qrCode":
                return `EDUNEX-STAFF|${member.employeeId || member.id}|${member.fullName || ""}`;
            default:
                return "";
        }
    }

    // Student
    switch (key) {
        case "studentName":
            return member.fullName || "";
        case "fatherName":
            return member.fatherName ? `S/O ${member.fatherName}` : "";
        case "grNumber":
            return member.grNumber ? `GR #: ${member.grNumber}` : "";
        case "rollNumber":
            return member.rollNumber ? `Roll #: ${member.rollNumber}` : "";
        case "className":
            return member.classOrCourse || "";
        case "sectionOrBatch":
            return member.sectionOrBatch || "";
        case "bloodGroup":
            return member.bloodGroup ? `Blood Group: ${member.bloodGroup}` : "";
        case "validThru":
            return `Valid Thru: ${validThruFormatted}`;
        case "schoolName":
            return school?.Name || "";
        case "emergencyContact":
            return member.emergencyContact ? `Emergency: ${member.emergencyContact}` : "";
        case "cnicOrBForm":
            return member.cnicOrBForm ? `B-Form: ${member.cnicOrBForm}` : "";
        case "address":
            return member.address || "";
        case "schoolPhone":
            return school?.Phone ? `Tel: ${school.Phone}` : "";
        case "schoolAddress":
            return school?.Address || "";
        case "instructions":
            return "If found, please return to Admin Office";
        case "qrCode":
            return `EDUNEX-STUDENT|GR:${member.grNumber || member.studentId}|${member.fullName || ""}`;
        default:
            return "";
    }
};

/**
 * Renders a single Front or Back ID card at exact template aspect ratio.
 * Pass `scale` for previews (e.g. 0.75) or `scale={1}` for 1:1 html2canvas PDF capture.
 */
const IdCardRenderer = React.forwardRef(
    ({ template, side = "front", member, school, scale = 1, className = "" }, ref) => {
        if (!template) return null;
        const sideData = side === "back" ? template.back : template.front;
        if (!sideData?.backgroundUrl && !sideData?.overlayUrl) return null;

        const safeW = Math.max(1, Math.min(12, Number(template.widthIn) || 2.125));
        const safeH = Math.max(1, Math.min(12, Number(template.heightIn) || 3.375));
        const stageW = Math.round(safeW * ID_CARD_DPI);
        const stageH = Math.round(safeH * ID_CARD_DPI);
        const fields = Array.isArray(sideData.fields) ? sideData.fields : [];
        const isStaff = member?.type === "staff";

        return (
            <div
                style={{
                    width: Math.round(stageW * scale),
                    height: Math.round(stageH * scale),
                    position: "relative",
                    flexShrink: 0,
                }}
                className={className}
            >
                <div
                    ref={ref}
                    className="relative bg-white select-none overflow-hidden"
                    style={{
                        width: stageW,
                        height: stageH,
                        transform: scale !== 1 ? `scale(${scale})` : undefined,
                        transformOrigin: "top left",
                    }}
                >
                    {/* Layer 1: Base Background */}
                    {sideData.backgroundUrl && (
                        <img
                            data-idcard-bg="true"
                            src={sideData.backgroundUrl}
                            alt={`ID Card ${side}`}
                            crossOrigin="anonymous"
                            draggable={false}
                            style={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                width: "100%",
                                height: "100%",
                                display: "block",
                                zIndex: 0,
                            }}
                            className="pointer-events-none"
                        />
                    )}

                    {/* Layer 3: Foreground Overlay (Transparent PNG above behind-overlay photo, below text/QR) */}
                    {sideData.overlayUrl && (() => {
                        const ovBox = sideData.overlayBox || { x: 50, y: 50, width: 100, height: 100 };
                        const ovW = Number(ovBox.width ?? 100);
                        const ovH = Number(ovBox.height ?? 100);
                        const ovLeft = Number(ovBox.x ?? 50) - ovW / 2;
                        const ovTop = Number(ovBox.y ?? 50) - ovH / 2;
                        return (
                            <img
                                data-idcard-overlay="true"
                                src={sideData.overlayUrl}
                                alt={`ID Card ${side} Overlay`}
                                crossOrigin="anonymous"
                                draggable={false}
                                style={{
                                    position: "absolute",
                                    left: `${ovLeft}%`,
                                    top: `${ovTop}%`,
                                    width: `${ovW}%`,
                                    height: `${ovH}%`,
                                    display: "block",
                                    zIndex: 12,
                                }}
                                className="pointer-events-none"
                            />
                        );
                    })()}

                    {fields
                        .filter((f) => f.enabled)
                        .map((f) => {
                            const val = resolveIdCardFieldValue(f.key, member, school);
                            if (f.key !== "photo" && f.key !== "qrCode" && !val) return null;

                            const isBehindPhoto = f.key === "photo" && f.photoBehindOverlay !== false;
                            const photoW = Number(f.photoWidth ?? f.photoSize ?? 92);
                            const photoH = Number(f.photoHeight ?? f.photoSize ?? 92);
                            const showBorder = f.photoBorder !== false;

                            return (
                                <div
                                    key={f.key}
                                    style={{
                                        position: "absolute",
                                        left: `${f.x}%`,
                                        top: `${f.y}%`,
                                        width: f.key !== "photo" && f.key !== "qrCode" && Number(f.maxWidth) > 0 ? `${f.maxWidth}%` : undefined,
                                        transform: getTransformForAlign(f.align),
                                        zIndex: isBehindPhoto ? 5 : 20,
                                    }}
                                >
                                    {f.key === "qrCode" ? (
                                        <div data-idcard-qr="true" className="p-0.5">
                                            <QRCodeSVG
                                                value={val || "EDUNEX-ID"}
                                                size={Number(f.qrSize || 72)}
                                                level="M"
                                                bgColor="transparent"
                                                fgColor={f.color || "#0f172a"}
                                            />
                                        </div>
                                    ) : f.key === "photo" ? (
                                        <div
                                            data-idcard-photo="true"
                                            data-behind-overlay={isBehindPhoto ? "true" : "false"}
                                            data-photo-shape={f.photoShape || "circle"}
                                            data-photo-src={member?.photo || ""}
                                            className={`flex items-center justify-center bg-transparent overflow-hidden ${showBorder ? "border-2" : "border-0"} ${getPhotoRadiusClass(f.photoShape)}`}
                                            style={{
                                                width: photoW,
                                                height: photoH,
                                                borderColor: showBorder ? (f.color || "#4f46e5") : "transparent",
                                                backgroundImage: member?.photo ? `url("${member.photo}")` : undefined,
                                                backgroundSize: "cover",
                                                backgroundPosition: "center",
                                                backgroundRepeat: "no-repeat",
                                            }}
                                        >
                                            {!member?.photo && (
                                                <Icon
                                                    icon={isStaff ? "ph:user-tie-duotone" : "ph:user-duotone"}
                                                    className="w-1/2 h-1/2 text-slate-500"
                                                />
                                            )}
                                        </div>
                                    ) : (
                                        <div
                                            data-idcard-text="true"
                                            className={`px-1.5 py-0.5 ${Number(f.maxWidth) > 0 ? "w-full whitespace-normal break-words" : "whitespace-nowrap"}`}
                                            style={{
                                                fontSize: `${f.fontSize}px`,
                                                color: f.color,
                                                fontWeight: f.fontWeight,
                                                fontFamily: f.fontFamily,
                                                textAlign: f.align,
                                                textTransform: f.uppercase ? "uppercase" : "none",
                                                fontStyle: f.italic ? "italic" : "normal",
                                                lineHeight: 1.2,
                                            }}
                                        >
                                            {val}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                </div>
            </div>
        );
    }
);

IdCardRenderer.displayName = "IdCardRenderer";

export default IdCardRenderer;
