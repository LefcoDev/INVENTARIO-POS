import { useState, useEffect } from 'react';
import { Building2, Settings } from 'lucide-react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function BusinessSettingsPanel() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    businessName: '',
    rut: '',
    giro: '',
    address: '',
    city: '',
    region: '',
    phone: '',
    email: '',
    website: '',
    ticketFooter: '',
    showLogoOnTickets: true,
    taxRate: 19
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/business-settings');
      setFormData({
        businessName: data.businessName || '',
        rut: data.rut || '',
        giro: data.giro || '',
        address: data.address || '',
        city: data.city || '',
        region: data.region || '',
        phone: data.phone || '',
        email: data.email || '',
        website: data.website || '',
        ticketFooter: data.ticketFooter || '¡Gracias por su compra!',
        showLogoOnTickets: data.showLogoOnTickets !== undefined ? data.showLogoOnTickets : true,
        taxRate: data.taxRate || 19
      });
    } catch (error) {
      toast.error('Error al cargar configuración');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.businessName.trim()) {
      toast.error('El nombre del negocio es requerido');
      return;
    }
    if (!formData.rut.trim()) {
      toast.error('El RUT es requerido');
      return;
    }

    setSaving(true);
    try {
      await api.put('/business-settings', formData);
      toast.success('Configuración guardada exitosamente');
    } catch (error) {
      toast.error('Error al guardar configuración');
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-0">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Settings className="text-primary" size={32} />
          <h1 className="text-2xl font-bold text-slate-800">Configuración del Negocio</h1>
        </div>
        <p className="text-slate-600">Configura los datos de tu empresa que aparecerán en boletas y documentos</p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-4xl">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="text-primary" size={24} />
            <h2 className="text-xl font-semibold text-slate-800">Información de la Empresa</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del Negocio <span className="text-red-500">*</span></label>
              <input type="text" value={formData.businessName} onChange={(e) => setFormData({ ...formData, businessName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary" required />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">RUT <span className="text-red-500">*</span></label>
              <input type="text" value={formData.rut} onChange={(e) => setFormData({ ...formData, rut: e.target.value })} placeholder="12.345.678-9" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary" required />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Giro</label>
              <input type="text" value={formData.giro} onChange={(e) => setFormData({ ...formData, giro: e.target.value })} placeholder="Ej: Comercio al por menor" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Dirección</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Dirección</label>
              <input type="text" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} placeholder="Calle, número, depto" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ciudad</label>
              <input type="text" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} placeholder="Ej: Santiago" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Región</label>
              <input type="text" value={formData.region} onChange={(e) => setFormData({ ...formData, region: e.target.value })} placeholder="Ej: Metropolitana" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Información de Contacto</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono</label>
              <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="+56 9 1234 5678" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="contacto@negocio.cl" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Sitio Web</label>
              <input type="text" value={formData.website} onChange={(e) => setFormData({ ...formData, website: e.target.value })} placeholder="www.minegocio.cl" className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="submit" className="bg-primary text-white px-4 py-2 rounded-md">Guardar</button>
        </div>
      </form>
    </div>
  );
}
