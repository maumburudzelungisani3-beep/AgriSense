import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FarmProvider } from './context/FarmContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { PrivacyShieldProvider } from './context/PrivacyShieldContext';
import { OfflineProvider } from './context/OfflineContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Layout } from './components/layout/Layout';

// Lazy-loaded pages for fast initial load & mobile code splitting
const Login = lazy(() => import('./pages/Login').then(m => ({ default: m.Login })));
const Dashboard = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const ChiefFarmManager = lazy(() => import('./pages/ChiefFarmManager').then(m => ({ default: m.ChiefFarmManager })));
const AIAssistant = lazy(() => import('./pages/AIAssistant').then(m => ({ default: m.AIAssistant })));
const FarmsParcels = lazy(() => import('./pages/FarmsParcels').then(m => ({ default: m.FarmsParcels })));
const GISMapping = lazy(() => import('./pages/GISMapping').then(m => ({ default: m.GISMapping })));
const CropsManagement = lazy(() => import('./pages/CropsManagement').then(m => ({ default: m.CropsManagement })));
const DiseaseDetection = lazy(() => import('./pages/DiseaseDetection').then(m => ({ default: m.DiseaseDetection })));
const SoilManagement = lazy(() => import('./pages/SoilManagement').then(m => ({ default: m.SoilManagement })));
const LivestockManagement = lazy(() => import('./pages/LivestockManagement').then(m => ({ default: m.LivestockManagement })));
const FarmTasks = lazy(() => import('./pages/FarmTasks').then(m => ({ default: m.FarmTasks })));
const HarvestsTraceability = lazy(() => import('./pages/HarvestsTraceability').then(m => ({ default: m.HarvestsTraceability })));
const PublicTraceabilityView = lazy(() => import('./pages/PublicTraceabilityView').then(m => ({ default: m.PublicTraceabilityView })));
const InventoryManagement = lazy(() => import('./pages/InventoryManagement').then(m => ({ default: m.InventoryManagement })));
const Warehouses = lazy(() => import('./pages/Warehouses').then(m => ({ default: m.Warehouses })));
const Machinery = lazy(() => import('./pages/Machinery').then(m => ({ default: m.Machinery })));
const LabourManagement = lazy(() => import('./pages/LabourManagement').then(m => ({ default: m.LabourManagement })));
const SalesCustomers = lazy(() => import('./pages/SalesCustomers').then(m => ({ default: m.SalesCustomers })));
const FinancialManagement = lazy(() => import('./pages/FinancialManagement').then(m => ({ default: m.FinancialManagement })));
const MarketExplorer = lazy(() => import('./pages/MarketExplorer').then(m => ({ default: m.MarketExplorer })));
const WeatherIrrigation = lazy(() => import('./pages/WeatherIrrigation').then(m => ({ default: m.WeatherIrrigation })));
const ZimbabweIntelligence = lazy(() => import('./pages/ZimbabweIntelligence').then(m => ({ default: m.ZimbabweIntelligence })));
const LearningCenter = lazy(() => import('./pages/LearningCenter').then(m => ({ default: m.LearningCenter })));
const FarmerCommunity = lazy(() => import('./pages/FarmerCommunity').then(m => ({ default: m.FarmerCommunity })));
const Consultations = lazy(() => import('./pages/Consultations').then(m => ({ default: m.Consultations })));
const ReportsAnalytics = lazy(() => import('./pages/ReportsAnalytics').then(m => ({ default: m.ReportsAnalytics })));

const PageLoader: React.FC = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center">
    <div className="w-10 h-10 border-4 border-forest-600 border-t-transparent rounded-full animate-spin mb-3" />
    <p className="text-xs font-semibold text-slate-500">Loading module...</p>
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-forest-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-600 animate-pulse">Loading AgriSense AI...</p>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <FarmProvider>
            <CurrencyProvider>
              <PrivacyShieldProvider>
                <OfflineProvider>
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      {/* Public routes */}
                      <Route path="/login" element={<Login />} />
                      <Route path="/traceability/:token" element={<PublicTraceabilityView />} />

                      {/* Protected application routes */}
                      <Route
                        path="/"
                        element={
                          <ProtectedRoute>
                            <Layout />
                          </ProtectedRoute>
                        }
                      >
                        <Route index element={<Dashboard />} />
                        <Route path="chief-manager" element={<ChiefFarmManager />} />
                        <Route path="ai-assistant" element={<AIAssistant />} />
                        <Route path="farms" element={<FarmsParcels />} />
                        <Route path="gis-map" element={<GISMapping />} />
                        <Route path="crops" element={<CropsManagement />} />
                        <Route path="disease-scanner" element={<DiseaseDetection />} />
                        <Route path="soil" element={<SoilManagement />} />
                        <Route path="livestock" element={<LivestockManagement />} />
                        <Route path="tasks" element={<FarmTasks />} />
                        <Route path="harvests" element={<HarvestsTraceability />} />
                        <Route path="inventory" element={<InventoryManagement />} />
                        <Route path="warehouses" element={<Warehouses />} />
                        <Route path="machinery" element={<Machinery />} />
                        <Route path="labour" element={<LabourManagement />} />
                        <Route path="sales" element={<SalesCustomers />} />
                        <Route path="finance" element={<FinancialManagement />} />
                        <Route path="markets" element={<MarketExplorer />} />
                        <Route path="weather" element={<WeatherIrrigation />} />
                        <Route path="zimbabwe" element={<ZimbabweIntelligence />} />
                        <Route path="learning" element={<LearningCenter />} />
                        <Route path="community" element={<FarmerCommunity />} />
                        <Route path="consultations" element={<Consultations />} />
                        <Route path="reports" element={<ReportsAnalytics />} />
                      </Route>

                      {/* Fallback */}
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </OfflineProvider>
              </PrivacyShieldProvider>
            </CurrencyProvider>
          </FarmProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
