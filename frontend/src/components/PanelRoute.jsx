import { Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import useAuthStore from '../store/authStore';
import { Loader2 } from 'lucide-react';

/**
 * PanelRoute - Protege rutas verificando que el usuario tenga acceso al panel específico
 * @param {string} panel - Clave del panel requerido (ej: 'inventory', 'sales', 'reports')
 * @param {ReactNode} children - Componente hijo a renderizar
 */
export default function PanelRoute({ panel, children }) {
  const { isAuthenticated, user, verifyToken } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      await verifyToken();
      setIsLoading(false);
    };
    checkAuth();
  }, [verifyToken]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={48} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Verificar acceso al panel
  const hasAccess = checkPanelAccess(user, panel);

  if (!hasAccess) {
    // Redirigir al dashboard si no tiene acceso
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

/**
 * Verifica si el usuario tiene acceso a un panel específico
 */
function checkPanelAccess(user, panel) {
  if (!user) return false;

  // Superadmin solo puede acceder a license
  if (user.role === 'superadmin') {
    return panel === 'license';
  }

  // Si el usuario tiene panels definidos, verificar que incluya el panel
  if (Array.isArray(user.panels) && user.panels.length > 0) {
    return user.panels.includes(panel);
  }

  // Si es admin sin panels definidos, tiene acceso a todo (excepto license)
  if (user.role === 'admin') {
    return panel !== 'license';
  }

  // Usuarios normales sin panels: solo dashboard y pos
  return ['dashboard', 'pos'].includes(panel);
}
