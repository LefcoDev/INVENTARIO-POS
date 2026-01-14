import { useState } from 'react';
import axios from '../../api/axios';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const LicenseManagement = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [adminForm, setAdminForm] = useState({
    name: '',
    fullName: '',
    email: '',
    password: '',
    businessName: '',
    rut: '',
    phone: '',
    address: '',
    city: '',
    notes: '',
    modules: {
      inventory: { enabled: true, name: 'Inventario', description: 'Control avanzado de stock, movimientos y alertas' },
      purchase_orders: { enabled: false, name: 'Órdenes de Compra', description: 'Gestión de órdenes de compra y recepción de mercadería' },
      returns: { enabled: false, name: 'Devoluciones', description: 'Sistema de devoluciones y reembolsos' },
      advanced_reports: { enabled: false, name: 'Reportes Avanzados', description: 'Reportes de rentabilidad, rotación y análisis de productos' },
      expenses: { enabled: false, name: 'Gastos', description: 'Registro y seguimiento de gastos operacionales' },
      suppliers: { enabled: false, name: 'Proveedores', description: 'Administración de proveedores y compras' },
      multiple_users: { enabled: true, name: 'Usuarios', description: 'Gestión de múltiples cajeros y roles' },
      barcode_scanner: { enabled: true, name: 'Escáner de Códigos', description: 'Escaneo de códigos de barras y búsqueda automática' },
      sales: { enabled: true, name: 'Punto de Venta', description: 'Sistema de ventas y registro de transacciones' }
    }
  });
  const navigate = useNavigate();

  const createClientAdmin = async (e) => {
    e.preventDefault();
    
    if (!adminForm.name || !adminForm.email || !adminForm.password || !adminForm.businessName) {
      toast.error('Nombre, email, contraseña y nombre de empresa son obligatorios');
      return;
    }

    setSaving(true);
    try {
      const { data } = await axios.post('/license/create-admin', adminForm);
      toast.success(`Cliente creado: ${data.tenant.businessName} - Admin: ${data.admin.email}`);
      setShowCreateAdmin(false);
      setAdminForm({ 
        name: '', fullName: '', email: '', password: '',
        businessName: '', rut: '', phone: '', address: '', city: '', notes: '',
        modules: {
          inventory: { enabled: true, name: 'Inventario', description: 'Control avanzado de stock, movimientos y alertas' },
          purchase_orders: { enabled: false, name: 'Órdenes de Compra', description: 'Gestión de órdenes de compra y recepción de mercadería' },
          returns: { enabled: false, name: 'Devoluciones', description: 'Sistema de devoluciones y reembolsos' },
          advanced_reports: { enabled: false, name: 'Reportes Avanzados', description: 'Reportes de rentabilidad, rotación y análisis de productos' },
          expenses: { enabled: false, name: 'Gastos', description: 'Registro y seguimiento de gastos operacionales' },
          suppliers: { enabled: false, name: 'Proveedores', description: 'Administración de proveedores y compras' },
          multiple_users: { enabled: true, name: 'Usuarios', description: 'Gestión de múltiples cajeros y roles' },
          barcode_scanner: { enabled: true, name: 'Escáner de Códigos', description: 'Escaneo de códigos de barras y búsqueda automática' },
          sales: { enabled: true, name: 'Punto de Venta', description: 'Sistema de ventas y registro de transacciones' }
        }
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al crear cliente y admin');
    } finally {
      setSaving(false);
    }
  };

  const toggleAdminFormModule = (moduleName) => {
    setAdminForm(prev => ({
      ...prev,
      modules: {
        ...prev.modules,
        [moduleName]: {
          ...prev.modules[moduleName],
          enabled: !prev.modules[moduleName].enabled
        }
      }
    }));
  };

  const moduleNames = {
    inventory: 'Inventario',
    purchase_orders: 'Órdenes de Compra',
    returns: 'Devoluciones',
    advanced_reports: 'Reportes Avanzados',
    expenses: 'Gastos',
    suppliers: 'Proveedores',
    multiple_users: 'Usuarios',
    barcode_scanner: 'Escáner de Códigos',
    sales: 'Punto de Venta'
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="spinner-border text-blue-600" role="status">
              <span className="sr-only">Cargando...</span>
            </div>
            <p className="mt-2 text-gray-600">Procesando...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8 flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={24} className="text-gray-600" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Gestión de Clientes</h1>
            <p className="mt-2 text-gray-600">Crear nuevas cuentas de clientes con sus funcionalidades</p>
          </div>
        </div>

      {/* Crear Usuario Admin del Cliente */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">Crear Nuevo Cliente</h2>
            <p className="text-sm text-gray-600 mt-1">Crear empresa y su usuario administrador</p>
          </div>
          <button
            onClick={() => setShowCreateAdmin(!showCreateAdmin)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            <UserPlus size={20} />
            {showCreateAdmin ? 'Cancelar' : 'Crear Cliente'}
          </button>
        </div>

        {showCreateAdmin && (
          <form onSubmit={createClientAdmin} className="space-y-6 mt-4 border-t pt-4">
            {/* Información de la Empresa */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Información de la Empresa</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre de la Empresa <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={adminForm.businessName}
                    onChange={(e) => setAdminForm({ ...adminForm, businessName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    placeholder="Ej: Minimarket Los Andes"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    RUT de la Empresa
                  </label>
                  <input
                    type="text"
                    value={adminForm.rut}
                    onChange={(e) => setAdminForm({ ...adminForm, rut: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    placeholder="12.345.678-9"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    value={adminForm.phone}
                    onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    placeholder="+56 9 1234 5678"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dirección
                  </label>
                  <input
                    type="text"
                    value={adminForm.address}
                    onChange={(e) => setAdminForm({ ...adminForm, address: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    placeholder="Calle Principal 123"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ciudad
                  </label>
                  <input
                    type="text"
                    value={adminForm.city}
                    onChange={(e) => setAdminForm({ ...adminForm, city: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    placeholder="Santiago"
                  />
                </div>
              </div>
            </div>

            {/* Información del Administrador */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Usuario Administrador</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={adminForm.name}
                    onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    placeholder="Nombre del admin"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre Completo
                  </label>
                  <input
                    type="text"
                    value={adminForm.fullName}
                    onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    placeholder="Nombre completo (opcional)"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={adminForm.email}
                    onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    placeholder="admin@cliente.com"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contraseña <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    value={adminForm.password}
                    onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    placeholder="Mínimo 6 caracteres"
                    required
                    minLength={6}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notas Adicionales
                  </label>
                  <textarea
                    value={adminForm.notes}
                    onChange={(e) => setAdminForm({ ...adminForm, notes: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    placeholder="Módulos contratados, observaciones, etc..."
                    rows={3}
                  />
                </div>
              </div>
            </div>

            {/* Módulos/Funcionalidades a Habilitar */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Módulos Contratados <span className="text-sm text-gray-500 font-normal">(Funcionalidades que tendrá el cliente)</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(adminForm.modules).map(([moduleName, moduleData]) => (
                  <div
                    key={moduleName}
                    className={`border-2 rounded-lg p-3 transition-all cursor-pointer ${
                      moduleData.enabled
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-300 bg-gray-50'
                    }`}
                    onClick={() => toggleAdminFormModule(moduleName)}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={moduleData.enabled}
                        onChange={() => toggleAdminFormModule(moduleName)}
                        className="w-5 h-5 text-green-600 rounded focus:ring-2 focus:ring-green-500"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{moduleNames[moduleName]}</p>
                      </div>
                      {moduleData.enabled && (
                        <span className="text-green-600 text-sm font-semibold">✓</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-sm text-gray-500 mt-2">
                Selecciona los módulos que el cliente ha contratado. Solo podrá acceder a las funcionalidades habilitadas.
              </p>
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 font-medium"
              >
                {saving ? 'Creando...' : 'Crear Cliente y Administrador'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateAdmin(false);
                  setAdminForm({ 
                    name: '', fullName: '', email: '', password: '',
                    businessName: '', rut: '', phone: '', address: '', city: '', notes: '',
                    modules: {
                      inventory: { enabled: true, name: 'Inventario', description: 'Control avanzado de stock, movimientos y alertas' },
                      purchase_orders: { enabled: false, name: 'Órdenes de Compra', description: 'Gestión de órdenes de compra y recepción de mercadería' },
                      returns: { enabled: false, name: 'Devoluciones', description: 'Sistema de devoluciones y reembolsos' },
                      advanced_reports: { enabled: false, name: 'Reportes Avanzados', description: 'Reportes de rentabilidad, rotación y análisis de productos' },
                      expenses: { enabled: false, name: 'Gastos', description: 'Registro y seguimiento de gastos operacionales' },
                      suppliers: { enabled: false, name: 'Proveedores', description: 'Administración de proveedores y compras' },
                      multiple_users: { enabled: true, name: 'Usuarios', description: 'Gestión de múltiples cajeros y roles' },
                      barcode_scanner: { enabled: true, name: 'Escáner de Códigos', description: 'Escaneo de códigos de barras y búsqueda automática' },
                      sales: { enabled: true, name: 'Punto de Venta', description: 'Sistema de ventas y registro de transacciones' }
                    }
                  });
                }}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
              >
                Cancelar
              </button>
            </div>

            <div className="bg-blue-50 border-l-4 border-blue-400 p-3 rounded-md">
              <p className="text-sm text-blue-700">
                <strong>Nota:</strong> Se creará un nuevo tenant (empresa) con su propia licencia y un usuario administrador. Los datos estarán completamente aislados de otros clientes.
              </p>
            </div>
          </form>
        )}
      </div>


      </div>
    </Layout>
  );
};

export default LicenseManagement;
