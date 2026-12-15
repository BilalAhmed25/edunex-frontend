import { useEffect } from "react";
import { usePageHeader } from "@/context/HeaderContext";

/**
 * PageHeader lifts each page's title, description, icon, filters (children),
 * and primary action button into the unified full-width main Header.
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
            buttonText,
            buttonIcon,
            onButtonClick,
            children,
        });
    }, [title, description, icon, buttonText, buttonIcon, onButtonClick, children, setHeaderConfig]);

    useEffect(() => {
        return () => setHeaderConfig(null);
    }, [setHeaderConfig]);

    return null;
};

export default PageHeader;
