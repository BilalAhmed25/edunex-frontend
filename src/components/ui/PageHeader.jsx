import React, { useEffect } from "react";
import { usePageHeader } from "@/context/HeaderContext";
import Button from "@/components/ui/Button";

/**
 * PageHeader lifts each page's title and icon into the unified full-width main Header,
 * while rendering page-level action buttons and filters directly inside the page on all viewports.
 */
const PageHeader = ({
    title,
    description,
    icon = "heroicons-outline:home",
    buttonText,
    buttonIcon = "heroicons-outline:plus",
    onButtonClick,
    children,
}) => {
    const { setHeaderConfig } = usePageHeader();

    useEffect(() => {
        setHeaderConfig({
            title,
            description,
            icon,
        });
    }, [title, description, icon, setHeaderConfig]);

    useEffect(() => {
        return () => setHeaderConfig(null);
    }, [setHeaderConfig]);

    if (!buttonText && !children) return null;

    return (
        <div className="flex flex-wrap items-center justify-end gap-2.5">
            {children}
            {buttonText && (
                <Button
                    text={buttonText}
                    icon={buttonIcon}
                    className="btn-primary px-4 py-2 rounded-lg text-xs whitespace-nowrap"
                    onClick={onButtonClick}
                />
            )}
        </div>
    );
};

export default PageHeader;
