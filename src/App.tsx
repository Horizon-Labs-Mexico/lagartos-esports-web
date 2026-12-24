import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SiteContentProvider } from "@/hooks/useSiteContent";
import { InlineEditorProvider } from "@/components/InlineEditor";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import XboxGamePass from "./pages/XboxGamePass";
import Partners from "./pages/Partners";
import Teams from "./pages/Teams";
import Sustainability from "./pages/Sustainability";
import Auth from "./pages/Auth";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <SiteContentProvider><InlineEditorProvider>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/xbox-game-pass" element={<XboxGamePass />} />
              <Route path="/partners" element={<Partners />} />
              <Route path="/teams" element={<Teams />} />
              <Route path="/sustainability" element={<Sustainability />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin" element={<Navigate to="/" replace />} />

              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
            </InlineEditorProvider></SiteContentProvider>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;

