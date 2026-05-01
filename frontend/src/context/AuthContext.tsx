import { createContext, useContext, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/authStore";
import api from "@/services/api";

const AuthContext = createContext<null>(null);

async function fetchProfile(userId: string) {
  const { setProfile, setLoading } = useAuthStore.getState();
  try {
    const data = await api.get("/v1/auth/me").then((r) => r.data);
    setProfile(data);
  } catch {
    setProfile(null);
  } finally {
    setLoading(false);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, setProfile, setLoading } = useAuthStore();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        void fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        void fetchProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [setUser, setProfile, setLoading]);

  return <AuthContext.Provider value={null}>{children}</AuthContext.Provider>;
}

// Keep the old hook name so existing pages compile without changes
export function useAuth() {
  const { user, profile, isLoading, logout } = useAuthStore();
  return { user, profile, isLoading, logout };
}
