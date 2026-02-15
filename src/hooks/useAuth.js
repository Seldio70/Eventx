import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export const useAuth = ({ onSignedOut, onAdminSignedIn } = {}) => {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAdminLoading, setIsAdminLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const loadAdminRole = useCallback(async (userId) => {
    if (!userId) {
      setIsAdmin(false);
      setIsAdminLoading(false);
      return false;
    }

    setIsAdminLoading(true);

    const { data, error } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      setIsAdmin(false);
      setIsAdminLoading(false);
      return false;
    }

    const admin = Boolean(data?.user_id);
    setIsAdmin(admin);
    setIsAdminLoading(false);
    return admin;
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadSession = async () => {
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();

      if (isMounted) {
        setSession(currentSession);
        await loadAdminRole(currentSession?.user?.id || null);
      }
    };

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        onSignedOut?.();
      }

      loadAdminRole(nextSession?.user?.id || null);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadAdminRole, onSignedOut]);

  const openAuthModal = useCallback(() => {
    setAuthError("");
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError("");
    setIsAuthLoading(true);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      setAuthError(error.message || "Google sign-in failed.");
      setIsAuthLoading(false);
      return;
    }

    setIsAuthLoading(false);
  }, []);

  const handleAdminSignIn = useCallback(
    async (email, password) => {
      setAuthError("");
      setIsAuthLoading(true);

      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        setAuthError(error.message || "Admin sign-in failed.");
        setIsAuthLoading(false);
        return;
      }

      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();
      const adminAccess = await loadAdminRole(currentSession?.user?.id || null);

      if (!adminAccess) {
        await supabase.auth.signOut();
        setAuthError("This account is not authorized as admin.");
        setIsAuthLoading(false);
        return;
      }

      setIsAuthModalOpen(false);
      onAdminSignedIn?.();
      setIsAuthLoading(false);
    },
    [loadAdminRole, onAdminSignedIn],
  );

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
    onSignedOut?.();
  }, [onSignedOut]);

  return {
    session,
    isAdmin,
    isAdminLoading,
    isAuthModalOpen,
    isAuthLoading,
    authError,
    openAuthModal,
    closeAuthModal,
    handleGoogleSignIn,
    handleAdminSignIn,
    handleLogout,
  };
};
