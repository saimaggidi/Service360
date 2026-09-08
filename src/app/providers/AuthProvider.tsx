import React, { createContext, useContext, useState, useEffect } from "react";
import { getActiveUser, setActiveUser as setRBACActiveUser } from "@/lib/permissions";
import type { UserSession, AuthState } from "@/types/auth.types";

interface AuthContextType extends AuthState {
  setUser: (user: UserSession) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<UserSession | null>(() => getActiveUser());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    const handleUpdate = () => {
      const active = getActiveUser();
      setUserState(active);
    };
    window.addEventListener("storage", handleUpdate);
    window.addEventListener("rbac-user-changed", handleUpdate);
    return () => {
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("rbac-user-changed", handleUpdate);
    };
  }, []);

  const setUser = (newUser: UserSession) => {
    setRBACActiveUser(newUser);
    setUserState(newUser);
    setIsAuthenticated(true);
  };

  const logout = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("service360_is_logged_in", "false");
    }
    setIsAuthenticated(false);
    setUserState(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
