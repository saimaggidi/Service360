import { useState, useEffect, useCallback } from "react";
import { authService } from "../services/auth.service";
import { getActiveUser, setActiveUser } from "@/lib/permissions";
import type { UserSession, RegisterInput, LoginInput, AuthResponse } from "@/types/auth.types";

export function useAuth() {
  const [user, setUserState] = useState<UserSession>(() => getActiveUser());
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => authService.isAuthenticated());
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleSync = () => {
      setUserState(getActiveUser());
      setIsLoggedIn(authService.isAuthenticated());
    };

    window.addEventListener("storage", handleSync);
    window.addEventListener("rbac-user-changed", handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("rbac-user-changed", handleSync);
    };
  }, []);

  const register = useCallback(async (payload: RegisterInput): Promise<AuthResponse> => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authService.register(payload);
      setUserState(getActiveUser());
      setIsLoggedIn(true);
      return res;
    } catch (err: any) {
      const msg = err?.message || "Registration failed. Please check your details.";
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (payload: LoginInput): Promise<AuthResponse> => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authService.login(payload);
      setUserState(getActiveUser());
      setIsLoggedIn(true);
      return res;
    } catch (err: any) {
      const msg = err?.message || "Login failed. Please check your credentials.";
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setIsLoggedIn(false);
  }, []);

  return {
    user,
    isLoggedIn,
    isLoading,
    error,
    register,
    login,
    logout,
    setUser: setActiveUser,
  };
}
