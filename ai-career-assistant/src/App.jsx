import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import FeaturePage from "./pages/FeaturePage";
import ResumePage from "./pages/ResumePage";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import ForgotPassword from "./pages/ForgotPassword";
import OAuthCallback from "./pages/OAuthCallback";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import { AuthProvider } from "./context/AuthContext";
import { ConversationProvider } from "./context/ConversationContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./components/ui/Toast";
import { NotificationProvider } from "./components/notifications/NotificationProvider";
import CookieConsent from "./components/layout/CookieConsent";
import SplashScreen from "./components/layout/SplashScreen";

export default function App() {
  return (
    <ThemeProvider>
      {/* Mounted once, at the very top, independent of auth/routing so it
          shows on every fresh load (including the login page) rather than
          only once signed in. It fades itself out and unmounts for good —
          it never reappears on client-side route changes. */}
      <SplashScreen />
      <ToastProvider>
        <AuthProvider>
          <ConversationProvider>
            <BrowserRouter>
              <Routes>
                <Route
                  path="/login"
                  element={
                    <NotificationProvider>
                      <SignIn />
                    </NotificationProvider>
                  }
                />
                <Route path="/signup" element={<SignUp />} />
                <Route
                  path="/forgot-password"
                  element={
                    <NotificationProvider>
                      <ForgotPassword />
                    </NotificationProvider>
                  }
                />
                <Route path="/oauth2/redirect" element={<OAuthCallback />} />
                {/* Public — reachable from CookieConsent's "Privacy Policy" button
                    (rendered outside BrowserRouter, so it navigates via
                    window.location.href) whether or not the person is signed in.
                    Previously unrouted entirely, so this URL rendered nothing
                    inside <Routes> — the reported blank page. */}
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route element={<ProtectedRoute />}>
                  <Route element={<AppShell />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/ask-anything" element={<FeaturePage featureKey="askAnything" />} />
                    <Route path="/roadmap" element={<FeaturePage featureKey="roadmap" />} />
                    <Route path="/interview" element={<FeaturePage featureKey="interview" />} />
                    <Route path="/resume" element={<ResumePage />} />
                    <Route path="/projects" element={<FeaturePage featureKey="projects" />} />
                    <Route path="/coding-review" element={<FeaturePage featureKey="codingReview" />} />
                    <Route path="/api-review" element={<FeaturePage featureKey="apiReview" />} />
                    <Route path="/linkedin" element={<FeaturePage featureKey="linkedin" />} />
                  </Route>
                </Route>
              </Routes>
            </BrowserRouter>
          </ConversationProvider>
        </AuthProvider>
      </ToastProvider>
      {/* App-wide, independent of auth — cookies are used on the
          login/signup pages too, not just once signed in. */}
      <CookieConsent />
    </ThemeProvider>
  );
}
