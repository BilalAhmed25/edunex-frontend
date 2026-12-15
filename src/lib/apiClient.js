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

axiosApi.interceptors.response.use(
    (response) => response,
    (error) => { throw error; } //Promise.reject(error)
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