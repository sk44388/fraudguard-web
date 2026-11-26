import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Shell } from "./components/Shell";
import { Skeleton } from "./components/ui";
import { useAuth } from "./lib/auth";
import { AuthPage, ForgotPage, VerifyEmailPage } from "./pages/Auth";
import { PrivacyPage, TermsPage } from "./pages/Legal";

const Overview = lazy(() => import("./pages/Overview"));
const History = lazy(() => import("./pages/History"));
const AnalysisPage = lazy(() => import("./pages/AnalysisPage"));
const SmsPage = lazy(() => import("./pages/SmsPage"));
const OtpPage = lazy(() => import("./pages/OtpPage"));
const LinkPage = lazy(() => import("./pages/LinkPage"));
const PaymentPage = lazy(() => import("./pages/PaymentPage"));
const ModelPage = lazy(() => import("./pages/ModelPage"));
const MediaPage = lazy(() => import("./pages/MediaPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const ImpersonationPage = lazy(() => import("./pages/ImpersonationPage"));
const IntelPage = lazy(() => import("./pages/IntelPage"));
const AlertPage = lazy(() => import("./pages/AlertPage"));
const ReportsPage = lazy(() => import("./pages/ReportsPage"));
const DevicesPage = lazy(() => import("./pages/DevicesPage"));
const ModelsPage = lazy(() => import("./pages/ModelsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const SharePage = lazy(() => import("./pages/SharePage"));

function Protected({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const loc = useLocation();
  if (status === "loading") return <Boot />;
  if (status === "signed_out") return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (user && !user.emailVerified) return <VerifyEmailPage />;
  return <>{children}</>;
}

function Boot() {
  const { unreachable } = useAuth();
  if (unreachable)
    return (
      <div className="boot-off" role="status">
        <h1>Can't reach FraudGuard</h1>
        <p className="muted">Check your connection. We keep trying, and you stay signed in.</p>
      </div>
    );
  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: "100dvh" }}>
      <div style={{ width: 220 }} className="stack">
        <Skeleton h={10} />
        <Skeleton h={10} w="60%" />
      </div>
    </div>
  );
}

function PageFallback() {
  return (
    <div className="stack" style={{ maxWidth: 560 }}>
      <Skeleton h={22} w={220} />
      <Skeleton h={14} w="80%" />
      <Skeleton h={180} />
    </div>
  );
}

export function App() {
  const { status } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={status === "signed_in" ? <Navigate to="/" replace /> : <AuthPage mode="login" />} />
      <Route path="/forgot" element={<ForgotPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/register" element={status === "signed_in" ? <Navigate to="/" replace /> : <AuthPage mode="register" />} />
      <Route
        element={
          <Protected>
            <Shell />
          </Protected>
        }
      >
        {[
          ["/", <Overview />],
          ["/history", <History />],
          ["/analysis/:id", <AnalysisPage />],
          ["/messages/sms", <SmsPage />],
          ["/messages/otp", <OtpPage />],
          ["/messages/links", <LinkPage />],
          ["/financial/payment", <PaymentPage />],
          ["/financial/model", <ModelPage />],
          ["/media", <MediaPage />],
          ["/social/account", <AccountPage />],
          ["/social/impersonation", <ImpersonationPage />],
          ["/intel", <IntelPage />],
          ["/intel/:id", <AlertPage />],
          ["/reports", <ReportsPage />],
          ["/devices", <DevicesPage />],
          ["/models", <ModelsPage />],
          ["/settings/*", <SettingsPage />],
          ["/share", <SharePage />],
        ].map(([path, el]) => (
          <Route key={path as string} path={path as string} element={<Suspense fallback={<PageFallback />}>{el}</Suspense>} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
