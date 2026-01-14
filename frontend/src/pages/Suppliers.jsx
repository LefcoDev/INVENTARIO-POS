import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Building2 } from 'lucide-react';
import Layout from '../components/layout/Layout';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import toast from 'react-hot-toast';
import api from '../api/axios';
import useUiStore from '../store/uiStore';

const PAYMENT_TERMS = {
  CONTADO: 'Contado',
  CREDITO_7: 'Crédito 7 días',
  CREDITO_15: 'Crédito 15 días',
  CREDITO_30: 'Crédito 30 días',
  CREDITO_60: 'Crédito 60 días',
  OTRO: 'Otro'
};

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [search, setSearch] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    businessName: '',
    rut: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    contactPerson: '',
    paymentTerms: 'CONTADO',
    notes: ''
  });

  useEffect(() => {
    fetchSuppliers();
  }, [search]);

  const fetchSuppliers = async () => {
    try {
      const response = await api.get('/suppliers', {
        params: { search, isActive: true, limit: 100 }
      });
      setSuppliers(response.data.suppliers);
    } catch (error) {
      console.error('Error al cargar proveedores:', error);
      toast.error('Error al cargar proveedores');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingSupplier) {
        await api.put(`/suppliers/${editingSupplier._id}`, formData);
        toast.success('Proveedor actualizado');
      } else {
        await api.post('/suppliers', formData);
        toast.success('Proveedor creado');
      }
      
      fetchSuppliers();
      closeModal();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al guardar proveedor');
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await useUiStore.getState().openConfirm({ title: 'Eliminar proveedor', message: '¿Estás seguro de eliminar este proveedor?' });
    if (!confirmed) return;

    try {
      await api.delete(`/suppliers/${id}`);
      toast.success('Proveedor eliminado');
      fetchSuppliers();
    } catch (error) {
      toast.error('Error al eliminar proveedor');
    }
  };

  const openModal = (supplier = null) => {
    if (supplier) {
      setEditingSupplier(supplier);
      setFormData({
        name: supplier.name || '',
        businessName: supplier.businessName || '',
        rut: supplier.rut || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        address: supplier.address || '',
        city: supplier.city || '',
        contactPerson: supplier.contactPerson || '',
        paymentTerms: supplier.paymentTerms || 'CONTADO',
        notes: supplier.notes || ''
      });
    } else {
      setEditingSupplier(null);
      setFormData({
        name: '',
        businessName: '',
        rut: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        contactPerson: '',
        paymentTerms: 'CONTADO',
        notes: ''
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSupplier(null);
  };

  return (
    <Layout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Proveedores</h1>
          <p className="text-slate-600 mt-1">Gestiona tus proveedores y contactos</p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus size={20} />
          Nuevo Proveedor
        </Button>
      </div>

      {/* Búsqueda */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <Input
          type="text"
          placeholder="Buscar por nombre, RUT o razón social..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Lista de Proveedores */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {suppliers.map((supplier) => (
          <div key={supplier._id} className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Building2 className="text-blue-600" size={24} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">{supplier.name}</h3>
                  {supplier.businessName && (
                    <p className="text-sm text-slate-500">{supplier.businessName}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => openModal(supplier)}
                  className="text-blue-600 hover:text-blue-800"
                  title="Editar"
                >
                  <Edit size={18} />
                </button>
                <button
                  onClick={() => handleDelete(supplier._id)}
                  className="text-red-600 hover:text-red-800"
                  title="Eliminar"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              {supplier.rut && (
                <p className="text-slate-600">
                  <span className="font-medium">RUT:</span> {supplier.rut}
                </p>
              )}
              {supplier.contactPerson && (
                <p className="text-slate-600">
                  <span className="font-medium">Contacto:</span> {supplier.contactPerson}
                </p>
              )}
              {supplier.phone && (
                <p className="text-slate-600">
                  <span className="font-medium">Teléfono:</span> {supplier.phone}
                </p>
              )}
              {supplier.email && (
                <p className="text-slate-600">
                  <span className="font-medium">Email:</span> {supplier.email}
                </p>
              )}
              {supplier.city && (
                <p className="text-slate-600">
                  <span className="font-medium">Ciudad:</span> {supplier.city}
                </p>
              )}
              <p className="text-slate-600">
                <span className="font-medium">Condición:</span> {PAYMENT_TERMS[supplier.paymentTerms]}
              </p>
            </div>
          </div>
        ))}
      </div>

      {suppliers.length === 0 && (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center">
          <Building2 size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500">No hay proveedores registrados</p>
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingSupplier ? 'Editar Proveedor' : 'Nuevo Proveedor'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Nombre *"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <Input
              label="Razón Social"
              value={formData.businessName}
              onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="RUT"
              value={formData.rut}
              onChange={(e) => setFormData({ ...formData, rut: e.target.value })}
              placeholder="12.345.678-9"
            />
            <Input
              label="Persona de Contacto"
              value={formData.contactPerson}
              onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Teléfono"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+56 9 1234 5678"
            />
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Ciudad"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Condiciones de Pago
              </label>
              <select
                value={formData.paymentTerms}
                onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                {Object.entries(PAYMENT_TERMS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Dirección"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notas
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows="3"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder="Información adicional del proveedor..."
            />
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancelar
            </Button>
            <Button type="submit">
              {editingSupplier ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
