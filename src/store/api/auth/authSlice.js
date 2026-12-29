import { createSlice } from "@reduxjs/toolkit";

// Safe helper to get initial user
const getInitialUser = () => {
    try {
        const item = localStorage.getItem("user");
        return item && item !== "undefined" ? JSON.parse(item) : null;
    } catch (error) {
        console.error("Failed to parse user from localStorage", error);
        return null;
    }
};

// Safe helper to get initial school branding (name, logo, etc.)
const getInitialSchool = () => {
    try {
        const item = localStorage.getItem("school");
        return item && item !== "undefined" && item !== "null" ? JSON.parse(item) : null;
    } catch (error) {
        console.error("Failed to parse school from localStorage", error);
        return null;
    }
};

const initialUser = getInitialUser();
const initialSchool = getInitialSchool();

export const authSlice = createSlice({
    name: "auth",
    initialState: {
        user: initialUser,
        school: initialSchool,
        isAuth: !!initialUser,
    },
    reducers: {
        setUser: (state, action) => {
            state.user = action.payload;
            state.isAuth = true;
            localStorage.setItem("user", JSON.stringify(action.payload));
        },
        setSchool: (state, action) => {
            state.school = action.payload || null;
            if (action.payload) {
                localStorage.setItem("school", JSON.stringify(action.payload));
            } else {
                localStorage.removeItem("school");
            }
        },
        logOut: (state) => {
            state.user = null;
            state.school = null;
            state.isAuth = false;
            localStorage.removeItem("user");
            localStorage.removeItem("token");
            localStorage.removeItem("school");
            localStorage.removeItem("parent_selected_child");
        },
    },
});

export const { setUser, setSchool, logOut } = authSlice.actions;
export default authSlice.reducer;
