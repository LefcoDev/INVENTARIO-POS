import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { lazy, Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import PrivateRoute from './components/PrivateRoute';
import AdminRoute from './components/AdminRoute';
import ConfirmDialog from './components/common/ConfirmDialog';
import OfflineBanner from './components/common/OfflineBanner';
import { SocketProvider } from './context/SocketProvider';

// Lazy loading de páginas para optimizar carga inicial
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Inventory = lazy(() => import('./pages/Inventory'));
const POS = lazy(() => import('./pages/POS'));
const Sales = lazy(() => import('./pages/Sales'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));
const Expenses = lazy(() => import('./pages/Expenses'));
const Returns = lazy(() => import('./pages/Returns'));
const Suppliers = lazy(() => import('./pages/Suppliers'));
const Purchases = lazy(() => import('./pages/Purchases'));
const PurchaseOrders = lazy(() => import('./pages/PurchaseOrders'));

// Componente de loading global
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-slate-50">
    <div className="text-center">
      <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
      <p className="text-slate-600 text-sm">Cargando...</p>
    </div>
  </div>
);

function App() {
  return (
    <>
      <OfflineBanner />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#fff',
            color: '#334155',
            border: '1px solid #e2e8f0',
          },
          success: {
            iconTheme: {
              primary: '#16a34a',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#dc2626',
              secondary: '#fff',
            },
          },
        }}
      />
      <ConfirmDialog />
      
      <Router>
        <SocketProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<Login />} />
          
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          />
          
          <Route
            path="/inventory"
            element={
              <PrivateRoute>
                <Inventory />
              </PrivateRoute>
            }
          />
          
          <Route
            path="/pos"
            element={
              <PrivateRoute>
                <POS />
              </PrivateRoute>
            }
          />
          
          <Route
            path="/sales"
            element={
              <PrivateRoute>
                <Sales />
              </PrivateRoute>
            }
          />
          
          {/* Users moved into Settings (Configuración > Usuarios) */}
          
          <Route
            path="/reports"
            element={
              <PrivateRoute>
                <Reports />
              </PrivateRoute>
            }
          />
          
          <Route
            path="/expenses"
            element={
              <PrivateRoute>
                <Expenses />
              </PrivateRoute>
            }
          />
          
          <Route
            path="/returns"
            element={
              <PrivateRoute>
                <Returns />
              </PrivateRoute>
            }
          />
          
          <Route
            path="/suppliers"
            element={
              <PrivateRoute>
                <Suppliers />
              </PrivateRoute>
            }
          />
          
          <Route
            path="/purchases"
            element={
              <PrivateRoute>
                <Purchases />
              </PrivateRoute>
            }
          />

          <Route
            path="/purchase-orders"
            element={
              <PrivateRoute>
                <PurchaseOrders />
              </PrivateRoute>
            }
          />
          
          <Route
            path="/settings"
            element={
              <AdminRoute>
                <Settings />
              </AdminRoute>
            }
          />
          
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        </Suspense>
      </SocketProvider>
      </Router>
    </>
  );
}

export default App;
