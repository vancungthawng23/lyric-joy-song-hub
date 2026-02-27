import { createContext, useContext, useEffect, useState, useRef, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Track login location
async function trackLoginLocation(session: Session) {
  try {
    await supabase.functions.invoke('track-login-location', {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });
  } catch (error) {
    console.error('Failed to track login location:', error);
  }
}

// Check user roles - extracted to avoid duplication
async function checkUserRoles(userId: string) {
  try {
    const { data } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);
    const roles = data?.map(r => r.role) || [];
    return {
      isAdmin: roles.includes('admin') || roles.includes('super_admin'),
      isSuperAdmin: roles.includes('super_admin'),
    };
  } catch {
    return { isAdmin: false, isSuperAdmin: false };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const hasTrackedLogin = useRef(false);
  const initDone = useRef(false);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false); // Always unblock immediately on any auth event
        
        if (session?.user) {
          // Check roles in background - don't block rendering
          checkUserRoles(session.user.id).then(({ isAdmin: admin, isSuperAdmin: superAdmin }) => {
            setIsAdmin(admin);
            setIsSuperAdmin(superAdmin);
            
            // Track login location on SIGNED_IN event (not on token refresh)
            if (event === 'SIGNED_IN' && !hasTrackedLogin.current) {
              hasTrackedLogin.current = true;
              
              // Clear visitor cookie for admins
              if (admin) {
                localStorage.removeItem('lyrix_visitor_id');
              } else {
                trackLoginLocation(session);
              }
              // Show welcome message
              supabase
                .from('site_settings')
                .select('welcome_message')
                .single()
                .then(({ data }) => {
                  toast(data?.welcome_message || 'Welcome back! 👋', { duration: 2000 });
                });
            }
          });
        } else {
          setIsAdmin(false);
          setIsSuperAdmin(false);
          hasTrackedLogin.current = false;
        }
      }
    );

    // THEN check for existing session
    // Use a short timeout to unblock the app quickly if auth hangs
    const sessionTimeout = setTimeout(() => {
      if (!initDone.current) {
        initDone.current = true;
        setLoading(false);
      }
    }, 1000);

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!initDone.current) {
        initDone.current = true;
        clearTimeout(sessionTimeout);
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
        
        if (session?.user) {
          checkUserRoles(session.user.id).then(({ isAdmin: admin, isSuperAdmin: superAdmin }) => {
            setIsAdmin(admin);
            setIsSuperAdmin(superAdmin);
          });
        }
      }
    }).catch(() => {
      if (!initDone.current) {
        initDone.current = true;
        clearTimeout(sessionTimeout);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    const { error } = await lovable.auth.signInWithOAuth('google', {
      redirect_uri: window.location.href,
    });
    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isAdmin, isSuperAdmin, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
