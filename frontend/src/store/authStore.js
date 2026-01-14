import { create } from 'zustand';
import axios from '../api/axios';

const useAuthStore = create((set) => ({
  user: null,
  tenant: null,
  token: localStorage.getItem('pos_auth_token'),
  isAuthenticated: false,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await axios.post('/auth/login', { email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('pos_auth_token', token);
      set({ user, token, isAuthenticated: true, isLoading: false });
      
      // Cargar tenant después del login
      try {
        const verifyResponse = await axios.get('/auth/verify');
        set({ tenant: verifyResponse.data.tenant });
      } catch (e) {
        console.error('Error al cargar tenant:', e);
      }
      
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Error al iniciar sesión';
      set({ error: message, isLoading: false });
      return { success: false, message };
    }
  },

  logout: () => {
    localStorage.removeItem('pos_auth_token');
    set({ user: null, tenant: null, token: null, isAuthenticated: false });
  },

  verifyToken: async () => {
    const token = localStorage.getItem('pos_auth_token');
    if (!token) {
      set({ isAuthenticated: false });
      return;
    }

    try {
      const response = await axios.get('/auth/verify');
      set({ user: response.data.user, tenant: response.data.tenant, isAuthenticated: true });
    } catch (error) {
      localStorage.removeItem('pos_auth_token');
      set({ user: null, tenant: null, token: null, isAuthenticated: false });
    }
  },

  clearError: () => set({ error: null }),
}));

export { useAuthStore };
export default useAuthStore;
