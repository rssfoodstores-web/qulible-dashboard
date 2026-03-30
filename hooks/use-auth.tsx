"use client";

import { createContext, useContext, useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { User, Session, AuthError } from "@supabase/supabase-js";

type UserRole = "admin" | "rider" | "restaurant" | "user" | null;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: UserRole;
  profile: any | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<UserRole>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const initSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          // Check for refresh token errors
          if (error.message.includes("Refresh Token Not Found") || error.status === 400) {
            console.warn("Auth initialization: Invalid refresh token, signing out locally.");
            await supabase.auth.signOut();
            setSession(null);
            setUser(null);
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
      } finally {
        setLoading(false);
      }
    };

    initSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("Auth state change:", event);

      if (event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        // Handle potential identity/token sync issues
        setSession(session);
        setUser(session?.user ?? null);
        if (!session) {
          setRole(null);
          setProfile(null);
        }
      } else if (session) {
        setSession(session);
        setUser(session.user);
        await fetchUserRole(session.user.id);
      } else {
        setSession(null);
        setUser(null);
        setRole(null);
        setProfile(null);
      }

      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchUserRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') { // Handled case: no profile found
          console.warn("No profile found for user:", userId);
        } else {
          throw error;
        }
      }

      if (data) {
        setRole(data.role as UserRole);
        setProfile(data);
      }
    } catch (error: any) {
      if (error.name === 'AbortError' || error?.message?.includes('aborted')) return;
      console.error("Error fetching user role:", error);
      setRole(null);
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Error during sign out:", error);
    } finally {
      setSession(null);
      setUser(null);
      setRole(null);
      setProfile(null);
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, role, profile, loading, signOut }}>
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
