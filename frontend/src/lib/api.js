import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

function messageFrom(error) {
  return error.response?.data?.detail ?? "Something went wrong. Please try again.";
}

export async function signUp(credentials) {
  try {
    const { data } = await api.post("/api/auth/signup", credentials);
    return data;
  } catch (error) {
    throw new Error(messageFrom(error), { cause: error });
  }
}

export async function signIn(credentials) {
  try {
    const { data } = await api.post("/api/auth/login", credentials);
    return data;
  } catch (error) {
    throw new Error(messageFrom(error), { cause: error });
  }
}

export async function getCurrentUser() {
  try {
    const { data } = await api.get("/api/auth/me");
    return data.user;
  } catch (error) {
    if (error.response?.status === 401) return null;
    throw new Error(messageFrom(error), { cause: error });
  }
}

export async function signOut() {
  try {
    await api.post("/api/auth/logout");
  } catch (error) {
    throw new Error(messageFrom(error), { cause: error });
  }
}
