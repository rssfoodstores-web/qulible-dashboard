"use client";

import { createContext, useCallback, useContext, useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { User, Session } from "@supabase/supabase-js";
import { AdminRole, DashboardSection, dashboardSections } from "@/lib/admin-access";

type UserProfile = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  profile_picture_url: string | null;
  role: AdminRole;
};

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: AdminRole;
  profile: UserProfile | null;
  permissions: DashboardSection[];
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AdminRole>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [permissions, setPermissions] = useState<DashboardSection[]>([]);
  const [loading, setLoading] = useState(true);
  const initialized = useRef(false);

  const clearAuthState = useCallback(() => {
    setSession(null);
    setUser(null);
    setRole(null);
    setProfile(null);
    setPermissions([]);
  }, []);

  const fetchUserRole = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id,first_name,last_name,phone_number,profile_picture_url,role")
        .eq("id", userId)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          console.warn("No profile found for user:", userId);
          setRole(null);
          setProfile(null);
          setPermissions([]);
          return;
        }
        throw error;
      }

      const nextProfile = data as UserProfile;
      const nextRole = nextProfile.role;
      setRole(nextRole);
      setProfile(nextProfile);

      if (nextRole === "admin") {
        setPermissions(dashboardSections.map((section) => section.section));
        return;
      }

      if (nextRole === "subadmin") {
        const { data: permissionRows, error: permissionError } = await supabase
          .from("subadmin_permissions")
          .select("section")
          .eq("user_id", userId);

        if (permissionError) throw permissionError;
        setPermissions((permissionRows || []).map((row) => row.section as DashboardSection));
        return;
      }

      setPermissions([]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown role lookup error";
      console.warn("Error fetching user role:", message);
      setRole(null);
      setProfile(null);
      setPermissions([]);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const currentUser = user || session?.user;
    if (currentUser) {
      await fetchUserRole(currentUser.id);
    }
  }, [fetchUserRole, session?.user, user]);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const initSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          // Check for refresh token errors
          if (error.message.includes("Refresh Token Not Found") || error.status === 400) {
            console.warn("Auth initialization: Invalid refresh token, clearing local session.");
            clearAuthState();
          } else {
            console.error("Auth initialization error:", error);
          }
        } else {
          setSession(session);
          setUser(session?.user ?? null);
          if (session?.user) {
            await fetchUserRole(session.user.id);
          }
        }
      } catch (err) {
        console.error("Unexpected error during auth initialization:", err);
        clearAuthState();
      } finally {
        setLoading(false);
      }
    };

    initSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        clearAuthState();
      } else {
        setSession(session);
        setUser(session.user);
        window.setTimeout(() => {
          void fetchUserRole(session.user.id);
        }, 0);
      }

      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [clearAuthState, fetchUserRole]);

  const signOut = async () => {
    try {
      setLoading(true);
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Error during sign out:", error);
    } finally {
      clearAuthState();
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, role, profile, permissions, loading, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
