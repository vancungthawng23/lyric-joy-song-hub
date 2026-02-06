import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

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

  useEffect(() => {
    // Only track home and search pages
    if (!TRACKED_PAGES.includes(location.pathname)) {
      return;
    }

    // Prevent double tracking (React StrictMode runs effects twice)
    const trackKey = `${location.pathname}-${Date.now()}`;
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
        // Silently fail - don't disrupt user experience
        console.error('Failed to track page visit:', error);
      }
    };

    trackVisit();
  }, [location.pathname]);
}
