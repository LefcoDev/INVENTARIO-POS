import axios from 'axios';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const axiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token en cada petición
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('pos_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para manejar errores de respuesta
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token inválido o expirado
      const isExpired = error.response?.data?.expired;
      const message = isExpired 
        ? 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.' 
        : 'No autorizado. Redirigiendo al login...';
      
      toast.error(message, { duration: 4000 });
      
      localStorage.removeItem('pos_auth_token');
      
      // Redirigir después de un pequeño delay para que el usuario vea el mensaje
      setTimeout(() => {
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }, 1000);
    }
    
    return Promise.reject(error);
  }
);

export default axiosInstance;
