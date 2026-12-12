import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { StationFinderPage } from './pages/StationFinderPage';
import { StationDetailsPage } from './pages/StationDetailsPage';
import { CityHubsPage } from './pages/CityHubsPage';
import { HighwaysPage } from './pages/HighwaysPage';
import { SavingsCalculatorPage } from './pages/SavingsCalculatorPage';
import { DriverDashboardPage } from './pages/DriverDashboardPage';
import { AnalyticsDashboardPage } from './pages/AnalyticsDashboardPage';
import { OperatorDashboardPage } from './pages/OperatorDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { PricingPage } from './pages/PricingPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/finder" element={<StationFinderPage />} />
              <Route path="/cities" element={<CityHubsPage />} />
              <Route path="/highways" element={<HighwaysPage />} />
              <Route path="/calculator" element={<SavingsCalculatorPage />} />
              <Route path="/stations/:id" element={<StationDetailsPage />} />
              <Route path="/analytics" element={<AnalyticsDashboardPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DriverDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/operator"
                element={
                  <ProtectedRoute allowedRoles={['operator', 'admin']}>
                    <OperatorDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
