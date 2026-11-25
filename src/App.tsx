import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import Login from './pages/Login';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Ponds = lazy(() => import('./pages/Ponds'));
const PondDetail = lazy(() => import('./pages/PondDetail'));
const Advisor = lazy(() => import('./pages/Advisor'));
const ImageLab = lazy(() => import('./pages/ImageLab'));
const Insights = lazy(() => import('./pages/Insights'));
const SiteAdvisor = lazy(() => import('./pages/SiteAdvisor'));
const Market = lazy(() => import('./pages/Market'));
const Learn = lazy(() => import('./pages/Learn'));
const Tools = lazy(() => import('./pages/Tools'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Alerts = lazy(() => import('./pages/Alerts'));
const SettingsPage = lazy(() => import('./pages/Settings'));

function Protected() {
  const { session, loading } = useAuth();
  if (loading) return <div className="grid h-screen place-items-center"><Spinner /></div>;
  return session ? <Outlet /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Suspense fallback={<div className="grid h-screen place-items-center"><Spinner /></div>}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Protected />}>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="ponds" element={<Ponds />} />
            <Route path="ponds/:id" element={<PondDetail />} />
            <Route path="advisor" element={<Advisor />} />
            <Route path="image-lab" element={<ImageLab />} />
            <Route path="insights" element={<Insights />} />
            <Route path="site-advisor" element={<SiteAdvisor />} />
            <Route path="market" element={<Market />} />
            <Route path="learn" element={<Learn />} />
            <Route path="learn/:slug" element={<Learn />} />
            <Route path="tools" element={<Tools />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="alerts" element={<Alerts />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
