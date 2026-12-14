import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './lib/AuthContext';
import LoginPage from './pages/Login';
import RegisterPage from './pages/Register';
import ForgotPasswordPage from './pages/ForgotPassword';
import ResetPasswordPage from './pages/ResetPassword';
import AdminDashboard from './pages/admin/Dashboard';
import SubmissionView from './pages/admin/SubmissionView';
import PortalLayout from './pages/portal/PortalLayout';
import MyForms from './pages/portal/MyForms';
import FormTypeSelect from './pages/portal/FormTypeSelect';
import { FMCS_TABS, FMCS_TAB_COMPONENTS } from './pages/portal/fmcsTabs';
import { ISI_TABS, ISI_TAB_COMPONENTS } from './pages/portal/isiTabs';
import { CRS_TABS, CRS_TAB_COMPONENTS } from './pages/portal/crsTabs';
import { WPC_TABS, WPC_TAB_COMPONENTS } from './pages/portal/wpcTabs';
import { PESO_TABS, PESO_TAB_COMPONENTS } from './pages/portal/pesoTabs';
import { ISI_RENEWAL_TABS, ISI_RENEWAL_TAB_COMPONENTS } from './pages/portal/isiRenewalTabs';

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="text-gray-500 text-sm">Loading...</div></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/portal'} replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'ADMIN' ? '/admin' : '/portal'} /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to={user.role === 'ADMIN' ? '/admin' : '/portal'} /> : <RegisterPage />} />
      <Route path="/forgot-password" element={user ? <Navigate to={user.role === 'ADMIN' ? '/admin' : '/portal'} /> : <ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={user ? <Navigate to={user.role === 'ADMIN' ? '/admin' : '/portal'} /> : <ResetPasswordPage />} />
      <Route path="/admin" element={<ProtectedRoute role="ADMIN"><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/submissions/:id" element={<ProtectedRoute role="ADMIN"><SubmissionView /></ProtectedRoute>} />
      <Route path="/portal" element={<ProtectedRoute role="CLIENT"><FormTypeSelect /></ProtectedRoute>} />
      <Route path="/portal/fmcs" element={<ProtectedRoute role="CLIENT"><MyForms formType="FMCS" basePath="/portal/fmcs" title="FMCS Forms" /></ProtectedRoute>} />
      <Route path="/portal/fmcs/:submissionId/*" element={<ProtectedRoute role="CLIENT"><PortalLayout basePath="/portal/fmcs" TABS={FMCS_TABS} tabComponents={FMCS_TAB_COMPONENTS} /></ProtectedRoute>} />
      <Route path="/portal/isi" element={<ProtectedRoute role="CLIENT"><MyForms formType="ISI" basePath="/portal/isi" title="ISI (BIS Standard Mark) Forms" /></ProtectedRoute>} />
      <Route path="/portal/isi/:submissionId/*" element={<ProtectedRoute role="CLIENT"><PortalLayout basePath="/portal/isi" TABS={ISI_TABS} tabComponents={ISI_TAB_COMPONENTS} /></ProtectedRoute>} />
      <Route path="/portal/crs" element={<ProtectedRoute role="CLIENT"><MyForms formType="CRS" basePath="/portal/crs" title="CRS Forms" /></ProtectedRoute>} />
      <Route path="/portal/crs/:submissionId/*" element={<ProtectedRoute role="CLIENT"><PortalLayout basePath="/portal/crs" TABS={CRS_TABS} tabComponents={CRS_TAB_COMPONENTS} /></ProtectedRoute>} />
      <Route path="/portal/wpc" element={<ProtectedRoute role="CLIENT"><MyForms formType="WPC" basePath="/portal/wpc" title="WPC Forms" /></ProtectedRoute>} />
      <Route path="/portal/wpc/:submissionId/*" element={<ProtectedRoute role="CLIENT"><PortalLayout basePath="/portal/wpc" TABS={WPC_TABS} tabComponents={WPC_TAB_COMPONENTS} /></ProtectedRoute>} />
      <Route path="/portal/isi-renewal" element={<ProtectedRoute role="CLIENT"><MyForms formType="ISI_RENEWAL" basePath="/portal/isi-renewal" title="ISI License Renewal Forms" /></ProtectedRoute>} />
      <Route path="/portal/isi-renewal/:submissionId/*" element={<ProtectedRoute role="CLIENT"><PortalLayout basePath="/portal/isi-renewal" TABS={ISI_RENEWAL_TABS} tabComponents={ISI_RENEWAL_TAB_COMPONENTS} /></ProtectedRoute>} />
      <Route path="/portal/peso" element={<ProtectedRoute role="CLIENT"><MyForms formType="PESO" basePath="/portal/peso" title="PESO Forms" /></ProtectedRoute>} />
      <Route path="/portal/peso/:submissionId/*" element={<ProtectedRoute role="CLIENT"><PortalLayout basePath="/portal/peso" TABS={PESO_TABS} tabComponents={PESO_TAB_COMPONENTS} /></ProtectedRoute>} />
      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster position="top-right" toastOptions={{ duration: 3000, style: { fontSize: '14px' } }} />
      </BrowserRouter>
    </AuthProvider>
  );
}
