
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});


// Automatically refresh expired access token once
let refreshPromise = null;

api.interceptors.response.use(
    (response) => response,
    async (error) => {
      
    if (error.response) {
    error.status = error.response.status;
    error.message =
        error.response.data?.message || error.message;
}

        const originalRequest = error.config;
        const url = originalRequest?.url || "";

        const excludedRoutes = [
            "/auth/login",
            "/auth/register",
            "/auth/google",
            "/auth/logout",
            "/auth/refresh-token",
        ];

        const shouldRefresh =
            error.response?.status === 401 &&
            originalRequest &&
            !originalRequest._retry &&
            !excludedRoutes.some((route) => url.includes(route));

        if (!shouldRefresh) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            if (!refreshPromise) {
                refreshPromise = api.post("/auth/refresh-token");
            }

            await refreshPromise;

            return api(originalRequest);
        } catch (refreshError) {
            return Promise.reject(refreshError);
        } finally {
            refreshPromise = null;
        }
    }
);

function getInitials(fullName) {
    if (!fullName || typeof fullName !== "string") return "U";

    return fullName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "U";
}

export function mapBackendUser(rawUser) {
    if (!rawUser || typeof rawUser !== "object") return null;

    const id = rawUser._id || rawUser.id;
    const email = (rawUser.email || rawUser.Email || "").trim();

    if (!id || !email) return null;

    const name = (
        rawUser.fullname ||
        rawUser.fullName ||
        rawUser.FullName ||
        rawUser.name ||
        ""
    ).trim() || email.split("@")[0];

    return {
        id: String(id),
        name,
        email,
        phone: rawUser.phone || "",
        initials: getInitials(name),
        avatarUrl: rawUser.avatar || "",
        authProvider: rawUser.googleId ? "google" : "local",
        verified: Boolean(rawUser.isEmailVerified),
        rating: 5.0,
    };
}

// Register
export async function registerUserApi({ fullname, email, password, phone }) {
    const response = await api.post("/auth/register", {
        fullname,
        email,
        password,
        ...(phone ? { phone } : {}),
    });

    return response.data;
}

// Login
export async function loginUserApi({ email, password }) {
    const response = await api.post("/auth/login", {
        email,
        password,
    });

    return response.data;
}

// Google Login
export async function googleAuthApi(credential) {
    const response = await api.post("/auth/google", {
        credential,
    });

    return response.data;
}

// Get Current User
export async function getCurrentUserApi() {
    const response = await api.get("/auth/me");
    return response.data;
}

// Logout
export async function logoutUserApi() {
    const response = await api.post("/auth/logout");
    return response.data;
}

export default api;
