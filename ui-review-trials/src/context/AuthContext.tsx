import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  TOKEN_KEY, clearToken, fetchMe, loginRequest, setToken, studentSignupRequest,
  type Role, type SignupPendingResponse, type UserProfile,
} from "@/api/client";

function readToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

type AuthState = {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  login: (username: string, password: string, role?: Role) => Promise<void>;
  signup: (body: { full_name: string; username: string; email: string; password: string; join_code: string; guardian_consent: boolean; policy_version: string }) => Promise<SignupPendingResponse>;
  logout: () => void;
  setUser: (u: UserProfile) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setTok] = useState<string | null>(() => readToken());
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    clearToken();
    setTok(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const t = readToken();
      if (!t) {
        setLoading(false);
        return;
      }
      try {
        const me = await fetchMe();
        if (!cancelled) setUser(me);
      } catch {
        if (!cancelled) {
          clearToken();
          setTok(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username: string, password: string, role?: Role) => {
    const res = await loginRequest(username, password, role);
    setToken(res.access_token);
    setTok(res.access_token);
    setUser(res.user);
  }, []);

  // Signup only files a pending request — no account exists yet, so there's
  // no token to store. The caller shows the returned message to the student.
  const signup = useCallback(async (body: { full_name: string; username: string; email: string; password: string; join_code: string; guardian_consent: boolean; policy_version: string }) => {
    return studentSignupRequest(body);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      signup,
      logout,
      setUser,
    }),
    [user, token, loading, login, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
