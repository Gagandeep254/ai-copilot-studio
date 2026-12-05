import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import AuthPage from "./pages/AuthPage";
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Coding = lazy(() => import("./pages/Coding"));
const Mentor = lazy(() => import("./pages/Mentor"));
const Email = lazy(() => import("./pages/Email"));
const Content = lazy(() => import("./pages/Content"));
const Projects = lazy(() => import("./pages/Projects"));
const History = lazy(() => import("./pages/History"));
const Analytics = lazy(() => import("./pages/Analytics"));
const Settings = lazy(() => import("./pages/Settings"));

export default function App() {
  const { ready, user } = useAuth();
  if (!ready) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600" /></div>;

  const spinner = <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600" /></div>;
  return (
    <Suspense fallback={spinner}>
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <AuthPage mode="login" />} />
      <Route path="/signup" element={user ? <Navigate to="/" /> : <AuthPage mode="signup" />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/coding" element={<Coding />} />
        <Route path="/mentor" element={<Mentor />} />
        <Route path="/email" element={<Email />} />
        <Route path="/content" element={<Content />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/history" element={<History />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
    </Suspense>
  );
}
