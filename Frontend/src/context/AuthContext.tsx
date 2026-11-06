import {
  createContext, useContext, useEffect,
  useMemo, useState, type ReactNode
} from "react";
import type { User } from "../types/travel";

const BASE_URL  = "http://127.0.0.1:8000";
const TOKEN_KEY = "ghumgham_token";
const USER_KEY  = "ghumgham_user";

interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  country?: string;
}

interface AuthContextValue {
  currentUser: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
  updateProfile: (
    updates: Partial<Pick<User, "fullName" | "phone" | "country">>
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // ── Load saved session on app start ──────────
  useEffect(() => {
    const saved = localStorage.getItem(USER_KEY);
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved));
      } catch {
        localStorage.removeItem(USER_KEY);
      }
    }
  }, []);

  // ── Register → POST /auth/register ───────────
  const register = async (input: RegisterInput) => {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Registration failed");

    
  };

  // ── Login → POST /auth/login ──────────────────
    const login = async (email: string, password: string):Promise<User> => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Invalid email or password");

    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setCurrentUser(data.user);
    return data.user as User;
  };

  // ── Logout ────────────────────────────────────
  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setCurrentUser(null);
  };

  // ── Update Profile → PATCH /users/{id} ────────
  const updateProfile = async (
    updates: Partial<Pick<User, "fullName" | "phone" | "country">>
  ) => {
    if (!currentUser) return;
    const token = localStorage.getItem(TOKEN_KEY);

    const res = await fetch(`${BASE_URL}/users/${currentUser.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Update failed");

    const updated = { ...currentUser, ...data.user };
    localStorage.setItem(USER_KEY, JSON.stringify(updated));
    setCurrentUser(updated);
  };

  const value = useMemo(
    () => ({
      currentUser,
      isAuthenticated: !!currentUser,
      login,
      register,
      logout,
      updateProfile,
    }),
    [currentUser]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}