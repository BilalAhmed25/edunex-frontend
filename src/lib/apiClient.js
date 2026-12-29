import axios from "axios";

const hostname = typeof window !== "undefined" ? window.location.hostname : "";
const isLocalOrLan =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".local") ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname);

const API_URL = isLocalOrLan ? `http://${hostname}:3000` : "https://edunex-api.creavics.com";

const axiosApi = axios.create({
    baseURL: API_URL,
});


// const token = localStorage.getItem('authToken');
// axiosApi.defaults.headers.common["Authorization"] = `Bearer ${token}`;
axiosApi.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {

        config.headers.Authorization = `Bearer ${token}`;

    }
    return config;
});

let isHandlingExpiredSession = false;

const PUBLIC_AUTH_ENDPOINTS = [
    "/auth/login",
    "/auth/portal-login",
    "/auth/super-admin-login",
    "/auth/mobile-login",
    "/auth/forgot-password",
    "/auth/reset-password",
    "/auth/change-password",
];

const getLoginPathForStoredUser = () => {
    try {
        const rawUser = localStorage.getItem("user");
        const parsed = rawUser ? JSON.parse(rawUser) : null;
        const normRole = String(parsed?.RoleName || "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "");
        if (normRole === "student" || normRole === "parent") return "/portal/login";
        if (normRole === "superadmin" || Number(parsed?.RoleID) === 1) return "/super-admin/login";
    } catch (_) {
        // fallback to default login
    }
    return "/";
};

axiosApi.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;
        const reqUrl = String(error?.config?.url || "").toLowerCase();
        const isPublicAuthCall = PUBLIC_AUTH_ENDPOINTS.some((ep) => reqUrl.includes(ep));
        const errData = typeof error?.response?.data === "string" ? error.response.data.toLowerCase() : "";
        const isMissingAuthHeader =
            status === 403 &&
            (errData.includes("authorization header missing") || errData.includes("token missing"));

        if ((status === 401 || isMissingAuthHeader) && !isPublicAuthCall && typeof window !== "undefined") {
            const currentPath = window.location.pathname || "/";
            const alreadyOnLogin =
                currentPath === "/" ||
                currentPath === "/portal/login" ||
                currentPath === "/super-admin/login" ||
                currentPath === "/forgot-password";

            if (!alreadyOnLogin && !isHandlingExpiredSession) {
                isHandlingExpiredSession = true;
                const targetLogin = getLoginPathForStoredUser();
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                localStorage.removeItem("school");
                localStorage.removeItem("parent_selected_child");
                window.location.replace(targetLogin);
            }
        }

        return Promise.reject(error);
    }
);

export async function get(url, config = {}) {
    return await axiosApi
        .get(url, { ...config })
        .then((response) => response);
}

// export async function post(url, data, config = {}) {
// 	return axiosApi
// 		.post(url, { ...data }, { ...config })
// 		.then((response) => response);
// }

export async function post(url, data, config = {}) {
    const isFormData = data instanceof FormData;
    return axiosApi.post(
        url,
        isFormData ? data : { ...data },
        {
            ...config,
            headers: {
                ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
                ...(config.headers || {}),
            },
        }
    );
}

export async function put(url, data, config = {}) {
    return axiosApi
        .put(url, { ...data }, { ...config })
        .then((response) => response);
}

export async function del(url, config = {}) {
    return await axiosApi
        .delete(url, { ...config })
        .then((response) => response);
}