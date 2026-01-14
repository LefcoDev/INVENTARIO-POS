import { useState, useEffect } from 'react';
import { Building2, Users, Package, ShoppingCart, Lock, Unlock, Trash2, Edit2, AlertTriangle } from 'lucide-react';
import axios from '../../api/axios';
import { toast } from 'react-hot-toast';
import ConfirmDialogWithProps from '../../components/common/ConfirmDialogWithProps';
import Layout from '../../components/layout/Layout';

export default function TenantManagement() {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showToggleConfirm, setShowToggleConfirm] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});

  useEffect(() => {
    loadTenants();
  }, []);

  const loadTenants = async () => {
    try {
      const res = await axios.get('/tenants');
      setTenants(res.data.data);
    } catch (error) {
      toast.error('Error al cargar tenants');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async () => {
    if (actionLoading) return;
    
    try {
      setActionLoading(true);
      await axios.patch(`/tenants/${selectedTenant._id}/toggle-active`);
      toast.success(
        selectedTenant.isActive 
          ? `Cuenta "${selectedTenant.name}" bloqueada. Los usuarios no podrán iniciar sesión.`
          : `Cuenta "${selectedTenant.name}" desbloqueada. Los usuarios pueden acceder nuevamente.`
      );
      await loadTenants();
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Error al cambiar estado de la cuenta';
      toast.error(errorMsg);
      console.error('Error en toggle active:', error);
    } finally {
      setActionLoading(false);
      setShowToggleConfirm(false);
      setSelectedTenant(null);
    }
  };

  const handleDelete = async () => {
    if (actionLoading) return;
    
    try {
      setActionLoading(true);
      const res = await axios.delete(`/tenants/${selectedTenant._id}`);
      const counts = res.data.deletedCounts;
      
      const totalRecords = Object.values(counts).reduce((sum, count) => sum + count, 0);
      
      toast.success(
        `Cuenta "${selectedTenant.name}" eliminada permanentemente. Se eliminaron ${totalRecords} registros en total.`,
        { duration: 6000 }
      );
      
      await loadTenants();
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Error al eliminar cuenta';
      toast.error(errorMsg);
      console.error('Error en delete:', error);
    } finally {
      setActionLoading(false);
      setShowDeleteConfirm(false);
      setSelectedTenant(null);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (actionLoading) return;
    
    try {
      setActionLoading(true);
      await axios.put(`/tenants/${selectedTenant._id}`, editForm);
      toast.success(`Cuenta "${editForm.name}" actualizada exitosamente`);
      await loadTenants();
      setShowEditModal(false);
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Error al actualizar cuenta';
      toast.error(errorMsg);
      console.error('Error en edit:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const openEditModal = (tenant) => {
    setSelectedTenant(tenant);
    setEditForm({
      name: tenant.name || '',
      businessName: tenant.businessName || '',
      rut: tenant.rut || '',
      email: tenant.email || '',
      phone: tenant.phone || '',
      address: tenant.address || '',
      city: tenant.city || '',
      notes: tenant.notes || '',
      newPassword: '', // Campo para cambiar contraseña
      modules: tenant.modules ? {
        inventory: { 
          enabled: tenant.modules.inventory?.enabled || false,
          name: tenant.modules.inventory?.name || 'Inventario',
          description: tenant.modules.inventory?.description || ''
        },
        purchase_orders: { 
          enabled: tenant.modules.purchase_orders?.enabled || false,
          name: tenant.modules.purchase_orders?.name || 'Órdenes de Compra',
          description: tenant.modules.purchase_orders?.description || ''
        },
        returns: { 
          enabled: tenant.modules.returns?.enabled || false,
          name: tenant.modules.returns?.name || 'Devoluciones',
          description: tenant.modules.returns?.description || ''
        },
        advanced_reports: { 
          enabled: tenant.modules.advanced_reports?.enabled || false,
          name: tenant.modules.advanced_reports?.name || 'Reportes Avanzados',
          description: tenant.modules.advanced_reports?.description || ''
        },
        expenses: { 
          enabled: tenant.modules.expenses?.enabled || false,
          name: tenant.modules.expenses?.name || 'Gastos',
          description: tenant.modules.expenses?.description || ''
        },
        suppliers: { 
          enabled: tenant.modules.suppliers?.enabled || false,
          name: tenant.modules.suppliers?.name || 'Proveedores',
          description: tenant.modules.suppliers?.description || ''
        },
        multiple_users: { 
          enabled: tenant.modules.multiple_users?.enabled || false,
          name: tenant.modules.multiple_users?.name || 'Usuarios',
          description: tenant.modules.multiple_users?.description || ''
        },
        barcode_scanner: { 
          enabled: tenant.modules.barcode_scanner?.enabled || false,
          name: tenant.modules.barcode_scanner?.name || 'Escáner de Códigos',
          description: tenant.modules.barcode_scanner?.description || ''
        },
        sales: { 
          enabled: tenant.modules.sales?.enabled || false,
          name: tenant.modules.sales?.name || 'Punto de Venta',
          description: tenant.modules.sales?.description || ''
        }
      } : {
        inventory: { enabled: true, name: 'Inventario', description: '' },
        purchase_orders: { enabled: false, name: 'Órdenes de Compra', description: '' },
        returns: { enabled: false, name: 'Devoluciones', description: '' },
        advanced_reports: { enabled: false, name: 'Reportes Avanzados', description: '' },
        expenses: { enabled: false, name: 'Gastos', description: '' },
        suppliers: { enabled: false, name: 'Proveedores', description: '' },
        multiple_users: { enabled: true, name: 'Usuarios', description: '' },
        barcode_scanner: { enabled: true, name: 'Escáner de Códigos', description: '' },
        sales: { enabled: true, name: 'Punto de Venta', description: '' }
      }
    });
    setShowEditModal(true);
  };

  const toggleModuleInEdit = (moduleName) => {
    setEditForm(prev => ({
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
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Gestión de Cuentas</h1>
            <p className="text-gray-600">Administrar empresas del sistema</p>
          </div>
          <div className="text-sm text-gray-500">
            Total: {tenants.length} cuentas
          </div>
        </div>

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Empresa
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contacto
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estadísticas
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Licencia
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {tenants.map((tenant) => (
                <tr key={tenant._id} className={!tenant.isActive ? 'bg-red-50' : ''}>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <Building2 className="h-5 w-5 text-gray-400 mr-3" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">{tenant.name}</div>
                        <div className="text-sm text-gray-500">{tenant.businessName}</div>
                        {tenant.rut && (
                          <div className="text-xs text-gray-400">RUT: {tenant.rut}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">{tenant.email}</div>
                    {tenant.phone && (
                      <div className="text-sm text-gray-500">{tenant.phone}</div>
                    )}
                    {tenant.city && (
                      <div className="text-xs text-gray-400">{tenant.city}</div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col space-y-1">
                      <div className="flex items-center text-sm text-gray-600">
                        <Users className="h-4 w-4 mr-1" />
                        <span>{tenant.userCount || 0} usuarios</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Package className="h-4 w-4 mr-1" />
                        <span>{tenant.productCount || 0} productos</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <ShoppingCart className="h-4 w-4 mr-1" />
                        <span>{tenant.salesCount || 0} ventas</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs font-mono text-gray-500 break-all max-w-[150px]">
                      {tenant.licenseKey}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        tenant.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {tenant.isActive ? 'Activa' : 'Bloqueada'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => openEditModal(tenant)}
                        disabled={actionLoading}
                        className="text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                        title="Editar información de la cuenta"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedTenant(tenant);
                          setShowToggleConfirm(true);
                        }}
                        disabled={actionLoading}
                        className={`${
                          tenant.isActive ? 'text-orange-600 hover:text-orange-800' : 'text-green-600 hover:text-green-800'
                        } disabled:opacity-50 disabled:cursor-not-allowed transition-opacity`}
                        title={tenant.isActive ? 'Bloquear cuenta (los usuarios no podrán iniciar sesión)' : 'Desbloquear cuenta (permitir acceso)'}
                      >
                        {tenant.isActive ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => {
                          setSelectedTenant(tenant);
                          setShowDeleteConfirm(true);
                        }}
                        disabled={actionLoading}
                        className="text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                        title="Eliminar cuenta permanentemente (incluye todos los datos)"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Confirm Toggle Dialog */}
        <ConfirmDialogWithProps
          isOpen={showToggleConfirm}
          onClose={() => setShowToggleConfirm(false)}
          onConfirm={handleToggleActive}
          title={selectedTenant?.isActive ? 'Bloquear Cuenta' : 'Desbloquear Cuenta'}
          message={
            selectedTenant?.isActive
              ? `¿Estás seguro de bloquear la cuenta "${selectedTenant?.name}"? Los usuarios de esta empresa no podrán acceder al sistema.`
              : `¿Estás seguro de desbloquear la cuenta "${selectedTenant?.name}"? Los usuarios podrán volver a acceder al sistema.`
          }
          confirmText={selectedTenant?.isActive ? 'Bloquear' : 'Desbloquear'}
          confirmColor={selectedTenant?.isActive ? 'red' : 'green'}
          isLoading={actionLoading}
        />

        {/* Confirm Delete Dialog */}
        <ConfirmDialogWithProps
          isOpen={showDeleteConfirm}
          onClose={() => setShowDeleteConfirm(false)}
          onConfirm={handleDelete}
          title="Eliminar Cuenta"
          message={
            <div>
              <div className="flex items-center text-red-600 mb-2">
                <AlertTriangle className="h-5 w-5 mr-2" />
                <span className="font-semibold">¡ADVERTENCIA! Esta acción no se puede deshacer.</span>
              </div>
              <p className="mb-2">
                ¿Estás seguro de eliminar la cuenta <strong>"{selectedTenant?.name}"</strong>?
              </p>
              <p className="text-sm text-gray-600">
                Se eliminarán <strong>TODOS</strong> los datos asociados:
              </p>
              <ul className="text-sm text-gray-600 list-disc list-inside mt-2 space-y-1">
                <li>Todos los usuarios de esta empresa</li>
                <li>Todos los productos</li>
                <li>Todas las ventas</li>
                <li>Movimientos de stock</li>
                <li>Categorías, proveedores, compras</li>
                <li>Gastos, devoluciones, cajas</li>
                <li>Configuraciones del negocio</li>
              </ul>
            </div>
          }
          confirmText="Eliminar Permanentemente"
          isLoading={actionLoading}
          confirmColor="red"
        />

        {/* Edit Modal */}
        {showEditModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h2 className="text-xl font-bold mb-4">Editar Cuenta</h2>
                <form onSubmit={handleEdit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nombre *
                      </label>
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Razón Social
                      </label>
                      <input
                        type="text"
                        value={editForm.businessName}
                        onChange={(e) => setEditForm({ ...editForm, businessName: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        RUT
                      </label>
                      <input
                        type="text"
                        value={editForm.rut}
                        onChange={(e) => setEditForm({ ...editForm, rut: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Teléfono
                      </label>
                      <input
                        type="text"
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Ciudad
                      </label>
                      <input
                        type="text"
                        value={editForm.city}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Dirección
                    </label>
                    <input
                      type="text"
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notas
                    </label>
                    <textarea
                      value={editForm.notes}
                      onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      rows="3"
                    ></textarea>
                  </div>

                  {/* Cambiar Contraseña del Admin */}
                  <div className="border-t pt-4">
                    <h3 className="text-md font-semibold text-gray-800 mb-3">Cambiar Contraseña del Administrador</h3>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nueva Contraseña <span className="text-xs text-gray-500">(dejar vacío para no cambiar)</span>
                      </label>
                      <input
                        type="password"
                        value={editForm.newPassword}
                        onChange={(e) => setEditForm({ ...editForm, newPassword: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Mínimo 6 caracteres"
                        minLength={6}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Solo se cambiará la contraseña del usuario administrador principal de esta cuenta.
                      </p>
                    </div>
                  </div>

                  {/* Módulos */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Módulos Habilitados
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {editForm.modules && Object.entries(editForm.modules).map(([moduleName, moduleData]) => (
                        <div
                          key={moduleName}
                          className={`border-2 rounded-lg p-2 transition-all cursor-pointer ${
                            moduleData.enabled
                              ? 'border-green-500 bg-green-50'
                              : 'border-gray-300 bg-gray-50'
                          }`}
                          onClick={() => toggleModuleInEdit(moduleName)}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={moduleData.enabled}
                              onChange={() => toggleModuleInEdit(moduleName)}
                              className="w-4 h-4 text-green-600 rounded focus:ring-2 focus:ring-green-500"
                              onClick={(e) => e.stopPropagation()}
                            />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900">{moduleNames[moduleName]}</p>
                            </div>
                            {moduleData.enabled && (
                              <span className="text-green-600 text-xs font-semibold">✓</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Cambia los módulos que el cliente tiene habilitados según su plan contratado.
                    </p>
                  </div>

                  <div className="flex justify-end space-x-3 mt-6">
                    <button
                      type="button"
                      onClick={() => setShowEditModal(false)}
                      disabled={actionLoading}
                      className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {actionLoading && (
                        <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      )}
                      Guardar Cambios
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
