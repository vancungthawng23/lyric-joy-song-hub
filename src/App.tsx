import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/lib/auth";
import { usePageTracking } from "@/hooks/usePageTracking";
import { useScrollToTopOnNavigate } from "@/hooks/useScrollToTopOnNavigate";
import Index from "./pages/Index";
import Search from "./pages/Search";
import Song from "./pages/Song";
import Artist from "./pages/Artist";
import Request from "./pages/Request";
import MyRequests from "./pages/MyRequests";
import Admin from "./pages/Admin";
import ManageSongs from "./pages/ManageSongs";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
      staleTime: 1000 * 60 * 2, // 2 minutes
      gcTime: 1000 * 60 * 5, // Keep cache for 5 minutes
      networkMode: 'always', // Don't pause queries when offline detection triggers
      refetchOnWindowFocus: false, // Don't refetch on tab focus to reduce load
    },
  },
});

function AppRoutes() {
  usePageTracking();
  useScrollToTopOnNavigate();
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/search" element={<Search />} />
      <Route path="/song/:id" element={<Song />} />
      <Route path="/:artistSlug/:songSlug/:id" element={<Song />} />
      <Route path="/artist/:id" element={<Artist />} />
      
      <Route path="/request" element={<Request />} />
      <Route path="/my-requests" element={<MyRequests />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/admin/songs" element={<ManageSongs />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
