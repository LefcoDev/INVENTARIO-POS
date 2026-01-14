import { Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import useAuthStore from '../store/authStore';
import { Loader2 } from 'lucide-react';

export default function SuperAdminRoute({ children }) {
  const { isAuthenticated, verifyToken, user } = useAuthStore();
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

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  // Solo superadmin tiene acceso
  if (!user || user.role !== 'superadmin') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
