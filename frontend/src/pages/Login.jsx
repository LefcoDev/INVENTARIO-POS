import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import useAuthStore from '../store/authStore';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import toast from 'react-hot-toast';

const REMEMBER_EMAIL_KEY = 'pos_remember_email';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();

  // Cargar email guardado al montar el componente
  useEffect(() => {
    const savedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      toast.error('Por favor complete todos los campos');
      return;
    }

    const result = await login(email, password);

    if (result.success) {
      // Guardar o eliminar email según checkbox
      if (rememberMe) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email);
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      toast.success('Sesión iniciada exitosamente');
      // Redirigir según el rol
      const userRole = result.user?.role || 'cajero';
      if (userRole === 'superadmin') {
        navigate('/license');
      } else {
        navigate('/dashboard');
      }
    } else {
      toast.error(result.message);
    }
  };

  const handleRememberMeChange = (e) => {
    const checked = e.target.checked;
    setRememberMe(checked);
    
    // Si desmarca, eliminar email guardado inmediatamente
    if (!checked) {
      localStorage.removeItem(REMEMBER_EMAIL_KEY);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-md">
        <div className="flex items-center justify-center mb-8">
          <div className="bg-primary rounded-full p-3">
            <LogIn size={32} className="text-white" />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-center text-slate-900 mb-2">
          POS Sistema Chile
        </h1>
        <p className="text-sm text-center text-slate-500 mb-8">
          Ingrese sus credenciales para continuar
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ejemplo@correo.com"
            autoComplete="email"
            disabled={isLoading}
          />

          <Input
            label="Contraseña"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            disabled={isLoading}
          />

          <div className="flex items-center">
            <input
              id="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={handleRememberMeChange}
              disabled={isLoading}
              className="h-4 w-4 text-primary border-slate-300 rounded focus:ring-2 focus:ring-primary focus:ring-offset-0 cursor-pointer disabled:opacity-50"
            />
            <label
              htmlFor="remember-me"
              className="ml-2 block text-sm text-slate-700 cursor-pointer select-none"
            >
              Recordar mi cuenta
            </label>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? 'Ingresando...' : 'Ingresar'}
          </Button>
        </form>

        <p className="mt-6 text-xs text-center text-slate-500">
          Sistema de Punto de Venta e Inventario v1.0.0
        </p>
      </div>
    </div>
  );
}
