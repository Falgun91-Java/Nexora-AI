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
import { AuthProvider } from "./context/AuthContext";
import { ConversationProvider } from "./context/ConversationContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./components/ui/Toast";
import { NotificationProvider } from "./components/notifications/NotificationProvider";

export default function App() {
  return (
    <ThemeProvider>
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
                <Route element={<ProtectedRoute />}>
                  <Route element={<AppShell />}>
                    <Route path="/" element={<Dashboard />} />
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
    </ThemeProvider>
  );
}
