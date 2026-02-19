import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';

const VISITOR_ID_KEY = 'lyrix_visitor_id';
const TRACKED_PAGES = ['/', '/search'];

function getOrCreateVisitorId(): string {
  let visitorId = localStorage.getItem(VISITOR_ID_KEY);
  
  if (!visitorId) {
    visitorId = crypto.randomUUID();
    localStorage.setItem(VISITOR_ID_KEY, visitorId);
  }
  
  return visitorId;
}

export function usePageTracking() {
  const location = useLocation();
  const lastTrackedRef = useRef<string | null>(null);
  const { isAdmin } = useAuth();

  useEffect(() => {
    // Don't track admin users - also clear their visitor cookie
    if (isAdmin) {
      localStorage.removeItem('lyrix_visitor_id');
      return;
    }

    // Only track home and search pages
    if (!TRACKED_PAGES.includes(location.pathname)) {
      return;
    }

    // Prevent double tracking (React StrictMode runs effects twice)
    if (lastTrackedRef.current === location.pathname) {
      return;
    }
    lastTrackedRef.current = location.pathname;

    const trackVisit = async () => {
      const visitorId = getOrCreateVisitorId();
      
      try {
        await supabase.from('page_visits').insert({
          visitor_id: visitorId,
          page_path: location.pathname,
          user_agent: navigator.userAgent,
          referrer: document.referrer || null,
        });
      } catch (error) {
        console.error('Failed to track page visit:', error);
      }
    };

    trackVisit();
  }, [location.pathname, isAdmin]);
}
