import { useState, useEffect } from 'react';
import { Package, Plus, Eye, DollarSign, Calendar, Building2, Search } from 'lucide-react';
import Layout from '../components/layout/Layout';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import { formatCLP } from '../utils/formatters';
import toast from 'react-hot-toast';
import api from '../api/axios';

export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');
  
  const [formData, setFormData] = useState({
    supplierId: '',
    items: [],
    tax: 0,
    invoiceNumber: '',
    paymentMethod: 'EFECTIVO',
    paymentStatus: 'PENDIENTE',
    paidAmount: 0,
    dueDate: '',
    notes: ''
  });
  
  const [searchProduct, setSearchProduct] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);

  useEffect(() => {
    fetchPurchases();
    fetchSuppliers();
    fetchStats();
  }, []);

  useEffect(() => {
    if (searchProduct) {
      fetchProducts();
    }
  }, [searchProduct]);

  const fetchPurchases = async () => {
    try {
      const response = await api.get('/purchases', { params: { limit: 100 } });
      setPurchases(response.data.purchases);
    } catch (error) {
      toast.error('Error al cargar compras');
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await api.get('/suppliers', { params: { isActive: true } });
      setSuppliers(response.data.suppliers);
    } catch (error) {
      toast.error('Error al cargar proveedores');
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products', { params: { search: searchProduct, limit: 10 } });
      setProducts(response.data.products);
    } catch (error) {
      console.error('Error al buscar productos');
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/purchases/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Error al cargar estadísticas');
    }
  };

  const addProduct = (product) => {
    if (selectedProducts.find(p => p.productId === product._id)) {
      toast.error('Producto ya agregado');
      return;
    }
    
    setSelectedProducts([...selectedProducts, {
      productId: product._id,
      name: product.name,
      sku: product.sku,
      quantity: 1,
      unitCost: product.cost || 0
    }]);
    setSearchProduct('');
    setProducts([]);
  };

  const updateProductQuantity = (productId, quantity) => {
    setSelectedProducts(selectedProducts.map(p =>
      p.productId === productId ? { ...p, quantity: parseInt(quantity) || 0 } : p
    ));
  };

  const updateProductCost = (productId, cost) => {
    setSelectedProducts(selectedProducts.map(p =>
      p.productId === productId ? { ...p, unitCost: parseFloat(cost) || 0 } : p
    ));
  };

  const removeProduct = (productId) => {
    setSelectedProducts(selectedProducts.filter(p => p.productId !== productId));
  };

  const calculateTotal = () => {
    const subtotal = selectedProducts.reduce((sum, p) => sum + (p.quantity * p.unitCost), 0);
    return subtotal + (formData.tax || 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (selectedProducts.length === 0) {
      toast.error('Debe agregar al menos un producto');
      return;
    }
    
    try {
      await api.post('/purchases', {
        ...formData,
        items: selectedProducts
      });
      
      toast.success('Compra registrada exitosamente');
      
      // Disparar evento para actualizar notificaciones de stock
      window.dispatchEvent(new Event('stockUpdated'));
      
      setShowCreateModal(false);
      resetForm();
      fetchPurchases();
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al registrar compra');
    }
  };

  const resetForm = () => {
    setFormData({
      supplierId: '',
      items: [],
      tax: 0,
      invoiceNumber: '',
      paymentMethod: 'EFECTIVO',
      paymentStatus: 'PENDIENTE',
      paidAmount: 0,
      dueDate: '',
      notes: ''
    });
    setSelectedProducts([]);
    setSearchProduct('');
  };

  const viewDetails = (purchase) => {
    setSelectedPurchase(purchase);
    setShowDetailsModal(true);
  };

  const getStatusColor = (status) => {
    const colors = {
      PENDIENTE: 'bg-yellow-100 text-yellow-800',
      PAGADO: 'bg-green-100 text-green-800',
      PARCIAL: 'bg-blue-100 text-blue-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status) => {
    const labels = {
      PENDIENTE: 'Pendiente',
      PAGADO: 'Pagado',
      PARCIAL: 'Parcial'
    };
    return labels[status] || status;
  };

  return (
    <Layout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Compras</h1>
          <p className="text-slate-600 mt-1">Registro de compras a proveedores</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus size={20} />
          Nueva Compra
        </Button>
      </div>

      {/* Estadísticas */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Compras</p>
                <p className="text-2xl font-bold text-slate-900">{stats.totalPurchases}</p>
              </div>
              <Package className="text-blue-600" size={32} />
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Monto Total</p>
                <p className="text-2xl font-bold text-slate-900">{formatCLP(stats.totalAmount)}</p>
              </div>
              <DollarSign className="text-green-600" size={32} />
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Pendientes</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <Calendar className="text-yellow-600" size={32} />
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Por Pagar</p>
                <p className="text-2xl font-bold text-red-600">{formatCLP(stats.pendingAmount)}</p>
              </div>
              <DollarSign className="text-red-600" size={32} />
            </div>
          </div>
        </div>
      )}

      {/* Lista de Compras */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Fecha</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">N° Compra</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Proveedor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Factura</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Total</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Estado</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {purchases.map((purchase) => (
              <tr key={purchase._id} className="hover:bg-slate-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                  {new Date(purchase.createdAt).toLocaleDateString('es-CL')}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                  {purchase.purchaseNumber}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                  {purchase.supplierName}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                  {purchase.invoiceNumber || '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-900">
                  {formatCLP(purchase.total)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(purchase.paymentStatus)}`}>
                    {getStatusLabel(purchase.paymentStatus)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <button
                    onClick={() => viewDetails(purchase)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <Eye size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {purchases.length === 0 && (
          <div className="text-center py-12">
            <Package size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">No hay compras registradas</p>
          </div>
        )}
      </div>

      {/* Modal Crear Compra */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          resetForm();
        }}
        title="Nueva Compra"
        size="large"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Proveedor *
              </label>
              <select
                value={formData.supplierId}
                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                required
              >
                <option value="">Seleccionar...</option>
                {suppliers.map((supplier) => (
                  <option key={supplier._id} value={supplier._id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                N° Factura
              </label>
              <input
                type="text"
                value={formData.invoiceNumber}
                onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                placeholder="F-001-00123"
              />
            </div>
          </div>

          {/* Buscar Productos */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Buscar Productos
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                value={searchProduct}
                onChange={(e) => setSearchProduct(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-md"
                placeholder="Buscar por nombre o SKU..."
              />
            </div>
            {products.length > 0 && (
              <div className="mt-2 border border-slate-200 rounded-md max-h-40 overflow-y-auto">
                {products.map((product) => (
                  <button
                    key={product._id}
                    type="button"
                    onClick={() => addProduct(product)}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex justify-between items-center"
                  >
                    <span className="font-medium">{product.name}</span>
                    <span className="text-sm text-slate-500">{product.sku}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Productos Seleccionados */}
          {selectedProducts.length > 0 && (
            <div className="border border-slate-200 rounded-md p-4">
              <h4 className="font-semibold mb-3">Productos ({selectedProducts.length})</h4>
              <div className="space-y-3">
                {selectedProducts.map((product) => (
                  <div key={product.productId} className="flex gap-3 items-center bg-slate-50 p-3 rounded">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-slate-500">{product.sku}</p>
                    </div>
                    <input
                      type="number"
                      value={product.quantity}
                      onChange={(e) => updateProductQuantity(product.productId, e.target.value)}
                      className="w-20 px-2 py-1 border border-slate-300 rounded text-sm"
                      min="1"
                      required
                    />
                    <input
                      type="number"
                      value={product.unitCost}
                      onChange={(e) => updateProductCost(product.productId, e.target.value)}
                      className="w-28 px-2 py-1 border border-slate-300 rounded text-sm"
                      min="0"
                      step="100"
                      required
                    />
                    <span className="w-28 text-sm font-semibold text-right">
                      {formatCLP(product.quantity * product.unitCost)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeProduct(product.productId)}
                      className="text-red-600 hover:text-red-800"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-200">
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>TOTAL:</span>
                  <span>{formatCLP(calculateTotal())}</span>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Método de Pago
              </label>
              <select
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              >
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="CHEQUE">Cheque</option>
                <option value="CREDITO">Crédito</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Estado de Pago
              </label>
              <select
                value={formData.paymentStatus}
                onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              >
                <option value="PENDIENTE">Pendiente</option>
                <option value="PAGADO">Pagado</option>
                <option value="PARCIAL">Parcial</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Monto Pagado
              </label>
              <input
                type="number"
                value={formData.paidAmount}
                onChange={(e) => setFormData({ ...formData, paidAmount: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
                min="0"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notas
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows="2"
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
              placeholder="Observaciones..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowCreateModal(false);
                resetForm();
              }}
            >
              Cancelar
            </Button>
            <Button type="submit">
              Registrar Compra
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Detalles */}
      {selectedPurchase && (
        <Modal
          isOpen={showDetailsModal}
          onClose={() => {
            setShowDetailsModal(false);
            setSelectedPurchase(null);
          }}
          title={`Compra ${selectedPurchase.purchaseNumber}`}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-600">Proveedor</p>
                <p className="font-semibold">{selectedPurchase.supplierName}</p>
              </div>
              <div>
                <p className="text-slate-600">Fecha</p>
                <p className="font-semibold">
                  {new Date(selectedPurchase.createdAt).toLocaleString('es-CL')}
                </p>
              </div>
              <div>
                <p className="text-slate-600">N° Factura</p>
                <p className="font-semibold">{selectedPurchase.invoiceNumber || '-'}</p>
              </div>
              <div>
                <p className="text-slate-600">Estado</p>
                <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(selectedPurchase.paymentStatus)}`}>
                  {getStatusLabel(selectedPurchase.paymentStatus)}
                </span>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Productos</h4>
              <div className="border border-slate-200 rounded-md overflow-hidden">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-left">Producto</th>
                      <th className="px-3 py-2 text-right">Cant.</th>
                      <th className="px-3 py-2 text-right">Costo Unit.</th>
                      <th className="px-3 py-2 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {selectedPurchase.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2">
                          <p className="font-medium">{item.productName}</p>
                          <p className="text-xs text-slate-500">{item.sku}</p>
                        </td>
                        <td className="px-3 py-2 text-right">{item.quantity}</td>
                        <td className="px-3 py-2 text-right">{formatCLP(item.unitCost)}</td>
                        <td className="px-3 py-2 text-right font-semibold">{formatCLP(item.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between text-lg font-bold">
                <span>TOTAL:</span>
                <span>{formatCLP(selectedPurchase.total)}</span>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
