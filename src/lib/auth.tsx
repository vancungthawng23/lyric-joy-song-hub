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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const hasTrackedLogin = useRef(false);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          // Track login location on SIGNED_IN event (not on token refresh)
          if (event === 'SIGNED_IN' && !hasTrackedLogin.current) {
            hasTrackedLogin.current = true;
            
            // Check roles first, then conditionally track
            const { data: rolesData } = await supabase
              .from('user_roles')
              .select('role')
              .eq('user_id', session.user.id);
            const roles = rolesData?.map(r => r.role) || [];
            const userIsAdmin = roles.includes('admin') || roles.includes('super_admin');
            
            // Clear visitor cookie for admins so their visits are never counted
            if (userIsAdmin) {
              localStorage.removeItem('lyrix_visitor_id');
            } else {
              trackLoginLocation(session);
            }
            // Show welcome message from site settings
            supabase
              .from('site_settings')
              .select('welcome_message')
              .single()
              .then(({ data }) => {
                toast(data?.welcome_message || 'Welcome back! 👋', { duration: 2000 });
              });
          }
          
          // Check user roles
          setTimeout(async () => {
            const { data } = await supabase
              .from('user_roles')
              .select('role')
              .eq('user_id', session.user.id);
            const roles = data?.map(r => r.role) || [];
            setIsAdmin(roles.includes('admin') || roles.includes('super_admin'));
            setIsSuperAdmin(roles.includes('super_admin'));
          }, 0);
        } else {
          setIsAdmin(false);
          setIsSuperAdmin(false);
          hasTrackedLogin.current = false;
        }
        
        setLoading(false);
      }
    );

    // THEN check for existing session with a timeout fallback
    // to prevent auth lock from blocking the entire app on refresh
    const sessionTimeout = setTimeout(() => {
      setLoading(false); // Unblock the app if auth takes too long
    }, 3000);

    supabase.auth.getSession().then(({ data: { session } }) => {
      clearTimeout(sessionTimeout);
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', session.user.id)
          .then(({ data }) => {
            const roles = data?.map(r => r.role) || [];
            setIsAdmin(roles.includes('admin') || roles.includes('super_admin'));
            setIsSuperAdmin(roles.includes('super_admin'));
          });
      }
      
      setLoading(false);
    }).catch(() => {
      clearTimeout(sessionTimeout);
      setLoading(false);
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
