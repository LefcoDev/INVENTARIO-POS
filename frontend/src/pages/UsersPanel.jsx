import { useState, useEffect } from 'react';
import { UserPlus, Edit, Trash2, Lock } from 'lucide-react';
import Table from '../components/common/Table';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import toast from 'react-hot-toast';
import api from '../api/axios';
import useUiStore from '../store/uiStore';

export default function UsersPanel() {
  const [users, setUsers] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [securityPasswordData, setSecurityPasswordData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'cajero',
    panels: []
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const availablePanels = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'pos', label: 'Punto de Venta' },
    { key: 'inventory', label: 'Inventario' },
    { key: 'sales', label: 'Historial Ventas' },
    { key: 'returns', label: 'Devoluciones' },
    { key: 'suppliers', label: 'Proveedores' },
    { key: 'purchases', label: 'Compras' },
    { key: 'expenses', label: 'Gastos' },
    { key: 'reports', label: 'Reportes' },
    { key: 'settings', label: 'Configuración' }
  ];

  const fetchUsers = async () => {
    try {
      const response = await api.get('/auth/users');
      setUsers(response.data);
    } catch (error) {
      toast.error('Error al cargar usuarios');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await api.put(`/auth/users/${editingUser._id}`, formData);
        toast.success('Usuario actualizado');
      } else {
        await api.post('/auth/register', formData);
        toast.success('Usuario creado');
      }
      fetchUsers();
      closeModal();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al guardar usuario');
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await useUiStore.getState().openConfirm({ title: 'Eliminar usuario', message: '¿Estás seguro de eliminar este usuario?' });
    if (!confirmed) return;
    try {
      await api.delete(`/auth/users/${id}`);
      toast.success('Usuario eliminado');
      fetchUsers();
    } catch (error) {
      toast.error('Error al eliminar usuario');
    }
  };

  const openModal = (user = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        name: user.name,
        email: user.email,
        password: '',
        role: user.role,
        panels: user.panels || []
      });
    } else {
      setEditingUser(null);
      setFormData({
        name: '',
        email: '',
        password: '',
        role: 'cajero',
        panels: []
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'cajero',
      panels: []
    });
  };

  const handleSecurityPasswordSubmit = async (e) => {
    e.preventDefault();
    if (securityPasswordData.newPassword !== securityPasswordData.confirmPassword) {
      toast.error('Las contraseñas no coinciden');
      return;
    }
    if (securityPasswordData.newPassword.length < 4) {
      toast.error('La contraseña debe tener al menos 4 caracteres');
      return;
    }
    try {
      await api.put('/auth/security-password', {
        newPassword: securityPasswordData.newPassword
      });
      toast.success('Contraseña de seguridad configurada exitosamente');
      setIsSecurityModalOpen(false);
      setSecurityPasswordData({ newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al configurar contraseña');
    }
  };

  const columns = [
    { header: 'Nombre', accessor: 'name' },
    { header: 'Email', accessor: 'email' },
    {
      header: 'Rol',
      accessor: 'role',
      render: (row) => (
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
          row.role === 'admin'
            ? 'bg-purple-100 text-purple-800'
            : 'bg-blue-100 text-blue-800'
        }`}>
          {row.role === 'admin' ? 'Administrador' : 'Cajero'}
        </span>
      )
    },
    {
      header: 'Acciones',
      accessor: 'actions',
      render: (row) => (
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openModal(row)}
          >
            <Edit size={16} />
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => handleDelete(row._id)}
          >
            <Trash2 size={16} />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Usuarios</h1>
          <p className="text-slate-600 mt-1">Gestiona los usuarios del sistema</p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="secondary"
            onClick={() => setIsSecurityModalOpen(true)}
          >
            <Lock size={20} />
            Contraseña de Seguridad
          </Button>
          <Button onClick={() => openModal()}>
            <UserPlus size={20} />
            Nuevo Usuario
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200">
        <Table columns={columns} data={users} />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nombre"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
          />

          <Input
            label={editingUser ? 'Contraseña (dejar vacío para no cambiar)' : 'Contraseña'}
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required={!editingUser}
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Rol</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent"
              required
            >
              <option value="cajero">Cajero</option>
              <option value="admin">Administrador</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Permisos (Paneles del Sidebar)</label>
            <div className="grid grid-cols-2 gap-2">
              {availablePanels.map((p) => (
                <label key={p.key} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={formData.panels?.includes(p.key)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      const panels = new Set(formData.panels || []);
                      if (checked) panels.add(p.key);
                      else panels.delete(p.key);
                      setFormData({ ...formData, panels: Array.from(panels) });
                    }}
                    className="h-4 w-4 text-primary border-slate-300 rounded"
                  />
                  <span>{p.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancelar
            </Button>
            <Button type="submit">{editingUser ? 'Actualizar' : 'Crear'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
        title="Contraseña de Seguridad"
      >
        <form onSubmit={handleSecurityPasswordSubmit} className="space-y-4">
          <Input
            label="Nueva Contraseña"
            type="password"
            value={securityPasswordData.newPassword}
            onChange={(e) => setSecurityPasswordData({ ...securityPasswordData, newPassword: e.target.value })}
            required
          />

          <Input
            label="Confirmar Contraseña"
            type="password"
            value={securityPasswordData.confirmPassword}
            onChange={(e) => setSecurityPasswordData({ ...securityPasswordData, confirmPassword: e.target.value })}
            required
          />

          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="secondary" onClick={() => setIsSecurityModalOpen(false)}>Cancelar</Button>
            <Button type="submit">Guardar</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
