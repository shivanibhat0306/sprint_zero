import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import ProtectedRoute, { PublicOnlyRoute } from './auth/ProtectedRoute.jsx';
import LoginPage from './auth/LoginPage.jsx';
import SignupPage from './auth/SignupPage.jsx';
import LandingPage from './marketing/LandingPage.jsx';
import NavBar from './components/NavBar.jsx';
import BudgetPage from './pages/BudgetPage.jsx';
import AccountsPage from './pages/AccountsPage.jsx';
import AccountPage from './pages/AccountPage.jsx';

// Signed-in shell: top nav + the current page.
function AppShell() {
  return (
    <ProtectedRoute>
      <NavBar />
      <main className="container">
        <Outlet />
      </main>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
      <Route path="/signup" element={<PublicOnlyRoute><SignupPage /></PublicOnlyRoute>} />
      <Route element={<AppShell />}>
        <Route path="/budget" element={<BudgetPage />} />
        <Route path="/accounts" element={<AccountsPage />} />
        <Route path="/accounts/:id" element={<AccountPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
