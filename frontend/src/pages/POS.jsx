import { useState, useEffect, useRef } from 'react';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import BarcodeScanner from '../components/common/BarcodeScanner';
import TicketPrint from '../components/common/TicketPrint';
import { Search, Trash2, Plus, Minus, X, Camera, Percent, DollarSign, Tag } from 'lucide-react';
import { formatCLP } from '../utils/formatters';
import { PAYMENT_METHODS } from '../utils/constants';
import useCartStore from '../store/cartStore';
import axios from '../api/axios';
import toast from 'react-hot-toast';
import useUiStore from '../store/uiStore';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export default function POS() {
  const isOnline = useOnlineStatus();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showOpenCashModal, setShowOpenCashModal] = useState(false);
  const [showCloseCashModal, setShowCloseCashModal] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [completedSale, setCompletedSale] = useState(null);
  const [discountTarget, setDiscountTarget] = useState(null); // null = general, productId = item
  const [discountType, setDiscountType] = useState('PERCENT');
  const [discountValue, setDiscountValue] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('EFECTIVO');
  const [amountPaid, setAmountPaid] = useState('');
  const [cashRegister, setCashRegister] = useState(null);
  const [openingAmount, setOpeningAmount] = useState('');
  const [openingPassword, setOpeningPassword] = useState('');
  const [closingAmount, setClosingAmount] = useState('');
  const [closingPassword, setClosingPassword] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const [todayExpenses, setTodayExpenses] = useState([]);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const searchInputRef = useRef(null);

  const { items, addItem, updateQuantity, removeItem, clearCart, getTotal, getSubtotal, generalDiscount, applyItemDiscount, removeItemDiscount, applyGeneralDiscount, removeGeneralDiscount } = useCartStore();

  useEffect(() => {
    checkActiveCashRegister();
  }, []);

  useEffect(() => {
    if (search) {
      fetchProducts();
    } else {
      setProducts([]);
    }
  }, [search]);

  useEffect(() => {
    // Auto-focus en el input de búsqueda
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [items]);

  // Atajos de teclado
  useEffect(() => {
    const handleKeyDown = (e) => {
      // F2: Focus en búsqueda
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      
      // F4: Abrir modal de pago (solo si hay items y hay conexión)
      if (e.key === 'F4') {
        e.preventDefault();
        if (items.length > 0 && isOnline) {
          handleOpenPayment();
        } else if (!isOnline) {
          toast.error('No hay conexión a internet');
        }
      }
      
      // Esc: Cerrar modal si está abierto
      if (e.key === 'Escape' && showPaymentModal) {
        setShowPaymentModal(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [items, showPaymentModal, isOnline]);

  const checkActiveCashRegister = async () => {
    try {
      const response = await axios.get('/cash-register/active');
      if (response.data.cashRegister) {
        setCashRegister(response.data.cashRegister);
      } else {
        setShowOpenCashModal(true);
      }
    } catch (error) {
      console.error('Error al verificar caja:', error);
      toast.error('Error al verificar estado de caja');
    }
  };

  const handleOpenCash = async (e) => {
    e.preventDefault();
    
    if (!openingPassword.trim()) {
      toast.error('Debe ingresar la contraseña de seguridad');
      return;
    }
    
    try {
      const response = await axios.post('/cash-register/open', {
        openingAmount: parseFloat(openingAmount),
        securityPassword: openingPassword
      });
      setCashRegister(response.data.cashRegister);
      setShowOpenCashModal(false);
      toast.success('Caja abierta exitosamente');
      setOpeningAmount('');
      setOpeningPassword('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al abrir caja');
    }
  };

  const handleCloseCash = async (e) => {
    e.preventDefault();
    
    if (!closingPassword.trim()) {
      toast.error('Debe ingresar la contraseña de seguridad');
      return;
    }
    
    try {
      await axios.post('/cash-register/close', {
        closingAmount: parseFloat(closingAmount),
        notes: closingNotes,
        securityPassword: closingPassword
      });
      setShowCloseCashModal(false);
      toast.success('Caja cerrada exitosamente');
      setCashRegister(null);
      setClosingAmount('');
      setClosingPassword('');
      setClosingNotes('');
      setTodayExpenses([]);
      setTotalExpenses(0);
      checkActiveCashRegister();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al cerrar caja');
    }
  };

  const fetchTodayExpenses = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await axios.get(`/expenses?startDate=${today}&endDate=${today}`);
      setTodayExpenses(response.data);
      const total = response.data.reduce((sum, exp) => sum + exp.amount, 0);
      setTotalExpenses(total);
    } catch (error) {
      console.error('Error al cargar gastos:', error);
    }
  };

  const openCloseCashModal = () => {
    fetchTodayExpenses();
    setShowCloseCashModal(true);
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`/products?search=${search}&limit=8`);
      setProducts(response.data.products.filter(p => p.isActive));
    } catch (error) {
      console.error('Error al buscar productos');
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = (product) => {
    if (!cashRegister) {
      toast.error('Debes abrir la caja primero');
      return;
    }
    
    if (product.stock === 0) {
      toast.error('Producto sin stock');
      return;
    }

    addItem(product);
    toast.success(`${product.name} agregado`);
    setSearch('');
    setProducts([]);
  };

  const handleScanBarcode = async (barcode) => {
    try {
      // Normalizar el código escaneado
      const raw = String(barcode || '').trim();
      // Mostrar en UI para depuración rápida qué se escaneó (8s)
      toast('Código escaneado: ' + raw, { duration: 8000 });
      const code = raw.replace(/\s+/g, '');

      // 1) Intento búsqueda amplia (nombre/sku/barcode)
      let response = await axios.get(`/products?search=${encodeURIComponent(code)}`);
      let matchingProduct = response.data.products.find((p) => {
        if (!p) return false;
        const skuMatch = p.sku && p.sku.toString().toUpperCase() === code.toString().toUpperCase();
        const barcodeMatch = p.barcode && p.barcode.toString() === code.toString();
        const altMatch = p.altBarcodes && Array.isArray(p.altBarcodes) && p.altBarcodes.includes(code);
        return skuMatch || barcodeMatch || altMatch;
      });

      // 2) Si no hay match, intentar endpoint exacto /products/sku/:sku (backend intenta SKU luego barcode)
      if (!matchingProduct) {
        try {
          const exact = await axios.get(`/products/sku/${encodeURIComponent(code)}`);
          matchingProduct = exact.data.product;
        } catch (e) {
          // ignorar
        }
      }

      // 3) Si aún no hay, probar variantes: solo dígitos y sin ceros a la izquierda
      if (!matchingProduct) {
        const digits = code.replace(/\D+/g, '');
        if (digits && digits !== code) {
          try {
            const exact2 = await axios.get(`/products/sku/${encodeURIComponent(digits)}`);
            matchingProduct = exact2.data.product;
          } catch (e) {}
        }

        if (!matchingProduct && digits) {
          const noLeadingZeros = digits.replace(/^0+/, '') || digits;
          if (noLeadingZeros !== digits) {
            try {
              const exact3 = await axios.get(`/products/sku/${encodeURIComponent(noLeadingZeros)}`);
              matchingProduct = exact3.data.product;
            } catch (e) {}
          }
        }
      }

      if (matchingProduct) {
        handleAddProduct(matchingProduct);
        setShowScanner(false);
      } else {
        toast.error('Producto no encontrado');
      }
    } catch (error) {
      toast.error('Error al buscar producto');
    }
  };

  const handleClearCart = async () => {
    if (items.length === 0) return;
    const confirmed = await useUiStore.getState().openConfirm({ title: 'Cancelar venta', message: '¿Cancelar venta actual?' });
    if (!confirmed) return;
    clearCart();
    toast.success('Venta cancelada');
  };

  const handleOpenDiscountModal = (productId = null) => {
    setDiscountTarget(productId);
    setDiscountType('PERCENT');
    setDiscountValue('');
    setShowDiscountModal(true);
  };

  const handleApplyDiscount = () => {
    const value = parseFloat(discountValue);
    if (!value || value <= 0) {
      toast.error('Ingrese un valor válido');
      return;
    }

    if (discountType === 'PERCENT' && value > 100) {
      toast.error('El porcentaje no puede ser mayor a 100%');
      return;
    }

    if (discountTarget) {
      // Descuento por item
      applyItemDiscount(discountTarget, discountType, value);
      toast.success('Descuento aplicado al producto');
    } else {
      // Descuento general
      applyGeneralDiscount(discountType, value);
      toast.success('Descuento general aplicado');
    }

    setShowDiscountModal(false);
    setDiscountValue('');
  };

  const handleOpenPayment = () => {
    if (items.length === 0) {
      toast.error('Agregue productos al carrito');
      return;
    }
    setShowPaymentModal(true);
    setAmountPaid('');
  };

  const calculateChange = () => {
    if (paymentMethod !== 'EFECTIVO') return 0;
    const paid = parseFloat(amountPaid) || 0;
    const total = getTotal();
    return paid - total;
  };

  const handleConfirmSale = async () => {
    const total = getTotal();
    
    if (paymentMethod === 'EFECTIVO') {
      const paid = parseFloat(amountPaid) || 0;
      if (paid < total) {
        toast.error('Monto insuficiente');
        return;
      }
    }

    try {
      const saleData = {
        items: items.map(item => ({
          productId: item.productId,
          qty: item.qty,
          discount: item.discount
        })),
        paymentMethod,
        amountPaid: paymentMethod === 'EFECTIVO' ? parseFloat(amountPaid) : total,
        generalDiscount
      };

      const response = await axios.post('/sales', saleData);
      // Usar el desglose autoritativo proveniente del servidor
      const authoritativeSale = response.data.sale;
      setCompletedSale(authoritativeSale);
      // limpiar carrito y cerrar modal de pago
      clearCart();
      setShowPaymentModal(false);
      setShowTicketModal(true);
      setPaymentMethod('EFECTIVO');
      setAmountPaid('');

      // Notificar al resto de la app que el stock cambió
      window.dispatchEvent(new Event('stockUpdated'));

      toast.success(`Venta registrada: ${authoritativeSale.ticketId}`);
    } catch (error) {
      const msg = error.response?.data?.message || 'Error al registrar venta';
      toast.error(msg);

      // Si el error se debe a stock o monto insuficiente, refrescar inventario/estado
      if (msg.includes('Stock insuficiente') || msg.includes('Monto recibido insuficiente')) {
        window.dispatchEvent(new Event('stockUpdated'));
      }
    }
  };

  return (
    <Layout>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Punto de Venta</h1>
          <p className="text-slate-600 mt-1">Escanea productos o búscalos manualmente</p>
        </div>
        <div className="flex items-center gap-4">
          {!cashRegister && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowOpenCashModal(true)}
            >
              Abrir Caja
            </Button>
          )}
          {cashRegister && (
            <Button
              variant="danger"
              size="sm"
              onClick={openCloseCashModal}
            >
              Cerrar Caja
            </Button>
          )}
          <div className="text-sm text-slate-500 space-y-1 text-right">
            <p><kbd className="px-2 py-1 bg-slate-200 rounded text-xs font-mono">F2</kbd> Buscar</p>
            <p><kbd className="px-2 py-1 bg-slate-200 rounded text-xs font-mono">F4</kbd> Pagar</p>
            <p><kbd className="px-2 py-1 bg-slate-200 rounded text-xs font-mono">Esc</kbd> Cancelar</p>
          </div>
        </div>
      </div>

      {!cashRegister && (
        <div className="mb-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <DollarSign className="text-yellow-600 mt-0.5" size={20} />
            <div>
              <p className="font-medium text-yellow-800">Caja no abierta</p>
              <p className="text-sm text-yellow-700 mt-1">
                Para realizar ventas debes abrir la caja primero. Haz clic en "Abrir Caja" o navega a otras secciones.
              </p>
            </div>
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-12 gap-6 h-[calc(100vh-200px)]">
        {/* Panel Izquierdo - Búsqueda y Productos */}
        <div className="col-span-8 space-y-4">
          <Card>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Buscar por nombre o escanear código de barras..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-24 py-3 text-lg border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none disabled:bg-slate-100 disabled:cursor-not-allowed"
                autoFocus
                disabled={!cashRegister}
              />
              <Button
                variant="primary"
                size="sm"
                className="absolute right-2 top-1/2 transform -translate-y-1/2"
                onClick={() => setShowScanner(true)}
                disabled={!cashRegister}
              >
                <Camera className="w-4 h-4 mr-1" />
                Escanear
              </Button>
            </div>
          </Card>

          {/* Grilla de Productos */}
          {loading ? (
            <Card>
              <p className="text-center py-8 text-slate-500">Buscando...</p>
            </Card>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {products.map((product) => (
                <Card
                  key={product._id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => handleAddProduct(product)}
                >
                  <div>
                    <p className="font-semibold text-slate-900 truncate">{product.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{product.sku}</p>
                    <p className="text-lg font-bold text-primary mt-2">{formatCLP(product.price)}</p>
                    <p className="text-sm text-slate-600">Stock: {product.stock}</p>
                  </div>
                </Card>
              ))}
            </div>
          ) : null}
        </div>

        {/* Panel Derecho - Carrito */}
        <div className="col-span-4">
          <Card className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b">
              <h2 className="text-xl font-semibold">Venta Actual</h2>
              <button
                onClick={handleClearCart}
                className="text-danger hover:text-danger-hover"
                disabled={items.length === 0}
              >
                <Trash2 size={20} />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-500">
                  <Search size={48} className="mb-2 opacity-50" />
                  <p>Sin productos</p>
                </div>
              ) : (
                items.map((item) => (
                  <div key={item.productId} className="bg-slate-50 rounded-md p-3">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">{item.name}</p>
                        <p className="text-sm text-slate-500">{formatCLP(item.price)} × {item.qty}</p>
                        {item.discount.type !== 'NONE' && (
                          <div className="flex items-center gap-1 mt-1">
                            <Tag size={12} className="text-success" />
                            <span className="text-xs text-success font-medium">
                              -{item.discount.type === 'PERCENT' ? `${item.discount.value}%` : formatCLP(item.discount.value)}
                            </span>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => removeItem(item.productId)}
                        className="text-slate-400 hover:text-danger"
                      >
                        <X size={18} />
                      </button>
                    </div>
                    
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.productId, item.qty - 1)}
                          className="p-1 rounded bg-slate-200 hover:bg-slate-300"
                          disabled={item.qty <= 1}
                        >
                          <Minus size={16} />
                        </button>
                        <span className="w-8 text-center font-semibold">{item.qty}</span>
                        <button
                          onClick={() => updateQuantity(item.productId, item.qty + 1)}
                          className="p-1 rounded bg-slate-200 hover:bg-slate-300"
                          disabled={item.qty >= item.stock}
                        >
                          <Plus size={16} />
                        </button>
                        {item.discount.type === 'NONE' ? (
                          <button
                            onClick={() => handleOpenDiscountModal(item.productId)}
                            className="p-1 rounded bg-success/10 text-success hover:bg-success/20"
                            title="Aplicar descuento"
                          >
                            <Percent size={16} />
                          </button>
                        ) : (
                          <button
                            onClick={() => removeItemDiscount(item.productId)}
                            className="p-1 rounded bg-slate-200 hover:bg-slate-300"
                            title="Quitar descuento"
                          >
                            <X size={16} />
                          </button>
                        )}
                      </div>
                      <p className="font-bold text-slate-900">{formatCLP(item.subtotal)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="pt-4 border-t space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Subtotal:</span>
                <span className="font-medium">{formatCLP(getSubtotal())}</span>
              </div>

              {generalDiscount.type !== 'NONE' && (
                <div className="flex items-center justify-between text-sm text-success">
                  <div className="flex items-center gap-1">
                    <Tag size={14} />
                    <span>Descuento general ({generalDiscount.type === 'PERCENT' ? `${generalDiscount.value}%` : formatCLP(generalDiscount.value)}):</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">-{formatCLP(generalDiscount.amount)}</span>
                    <button
                      onClick={removeGeneralDiscount}
                      className="text-slate-400 hover:text-danger"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              )}

              {items.length > 0 && generalDiscount.type === 'NONE' && (
                <Button
                  onClick={() => handleOpenDiscountModal(null)}
                  variant="secondary"
                  size="sm"
                  className="w-full"
                >
                  <Percent className="w-4 h-4 mr-2" />
                  Aplicar Descuento General
                </Button>
              )}

              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-lg font-medium">Total:</span>
                <span className="text-3xl font-bold text-primary">{formatCLP(getTotal())}</span>
              </div>
              
              <Button
                onClick={handleOpenPayment}
                variant="success"
                className="w-full py-4 text-lg"
                disabled={items.length === 0 || !isOnline}
                title={!isOnline ? 'No hay conexión a internet' : ''}
              >
                Pagar
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Modal de Pago */}
      <Modal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        title="Finalizar Venta"
        maxWidth="max-w-md"
      >
        <div className="space-y-6">
          <div className="bg-slate-50 p-4 rounded-lg">
            <p className="text-sm text-slate-600 mb-1">Total a Pagar</p>
            <p className="text-3xl font-bold text-primary">{formatCLP(getTotal())}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Método de Pago *</label>
            <div className="space-y-2">
              {PAYMENT_METHODS.map((method) => (
                <label
                  key={method.value}
                  className="flex items-center p-3 border rounded-md cursor-pointer hover:bg-slate-50"
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method.value}
                    checked={paymentMethod === method.value}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mr-3"
                  />
                  <span className="font-medium">{method.label}</span>
                </label>
              ))}
            </div>
          </div>

          {paymentMethod === 'EFECTIVO' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Monto Recibido *</label>
              <input
                type="number"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="w-full px-3 py-2 text-lg border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="0"
                min="0"
                autoFocus
              />
              
              {amountPaid && (
                <div className="mt-3 p-3 bg-slate-50 rounded-md">
                  <p className="text-sm text-slate-600">Vuelto</p>
                  <p className="text-xl font-bold text-slate-900">
                    {formatCLP(calculateChange())}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button onClick={handleConfirmSale} variant="success" className="flex-1">
              Confirmar Venta
            </Button>
            <Button
              onClick={() => setShowPaymentModal(false)}
              variant="secondary"
            >
              Cancelar
            </Button>
          </div>
        </div>
      </Modal>

      {/* Scanner Modal */}
      {showScanner && (
        <BarcodeScanner
          onScan={handleScanBarcode}
          onClose={() => setShowScanner(false)}
        />
      )}

      {/* Modal Apertura de Caja */}
      <Modal
        isOpen={showOpenCashModal}
        onClose={() => setShowOpenCashModal(false)}
        title="Apertura de Caja"
      >
        <form onSubmit={handleOpenCash} className="space-y-4">
          <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
            <p className="text-sm text-yellow-800">
              <strong>Antes de comenzar:</strong> Ingresa el monto inicial de efectivo en caja
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Monto inicial de apertura *
            </label>
            <input
              type="number"
              value={openingAmount}
              onChange={(e) => setOpeningAmount(e.target.value)}
              className="w-full px-3 py-2 text-lg border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              placeholder="Ej: 50000"
              min="0"
              step="1000"
              required
              autoFocus
            />
            <p className="text-xs text-slate-500 mt-1">
              Ingresa el efectivo disponible para dar vueltos
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Contraseña de Seguridad *
            </label>
            <input
              type="password"
              value={openingPassword}
              onChange={(e) => setOpeningPassword(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              placeholder="Ingrese contraseña de seguridad"
              required
            />
            <p className="text-xs text-slate-500 mt-1">
              Solo cajeros autorizados pueden abrir caja
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" variant="success" className="flex-1">
              Abrir Caja y Comenzar
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Cierre de Caja */}
      {cashRegister && (
        <Modal
          isOpen={showCloseCashModal}
          onClose={() => setShowCloseCashModal(false)}
          title="Cierre de Caja"
        >
          <form onSubmit={handleCloseCash} className="space-y-4">
            <div className="bg-slate-50 p-4 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-600">Apertura:</span>
                <span className="font-semibold">{formatCLP(cashRegister.openingAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Ventas totales:</span>
                <span className="font-semibold">
                  {formatCLP(cashRegister.currentTotalSales || 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Efectivo en ventas:</span>
                <span className="font-semibold">
                  {formatCLP(cashRegister.currentPaymentBreakdown?.efectivo || 0)}
                </span>
              </div>
              
              {/* Gastos del día */}
              {todayExpenses.length > 0 && (
                <div className="border-t pt-2 mt-2">
                  <div className="flex justify-between text-red-600">
                    <span className="font-medium">Gastos del día:</span>
                    <span className="font-semibold">-{formatCLP(totalExpenses)}</span>
                  </div>
                  <div className="mt-2 max-h-32 overflow-y-auto">
                    {todayExpenses.map((expense, idx) => (
                      <div key={idx} className="flex justify-between text-xs text-slate-600 py-1">
                        <span>{expense.category}: {expense.description}</span>
                        <span>-{formatCLP(expense.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="flex justify-between border-t pt-2">
                <span className="text-slate-800 font-semibold">Esperado en caja:</span>
                <span className="font-bold text-lg text-primary">
                  {formatCLP((cashRegister.currentExpectedAmount || 0) - totalExpenses)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Conteo físico de efectivo *
              </label>
              <input
                type="number"
                value={closingAmount}
                onChange={(e) => setClosingAmount(e.target.value)}
                className="w-full px-3 py-2 text-lg border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="Monto real en caja"
                min="0"
                step="100"
                required
                autoFocus
              />
              {closingAmount && (
                <div className="mt-2">
                  {parseFloat(closingAmount) - ((cashRegister.currentExpectedAmount || 0) - totalExpenses) === 0 ? (
                    <p className="text-success font-medium">✓ Caja cuadrada</p>
                  ) : (
                    <p className={parseFloat(closingAmount) > ((cashRegister.currentExpectedAmount || 0) - totalExpenses) ? 'text-success' : 'text-danger'}>
                      Diferencia: {formatCLP(parseFloat(closingAmount) - ((cashRegister.currentExpectedAmount || 0) - totalExpenses))}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Observaciones (opcional)
              </label>
              <textarea
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                rows="3"
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="Notas sobre el cierre..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Contraseña de Seguridad *
              </label>
              <input
                type="password"
                value={closingPassword}
                onChange={(e) => setClosingPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-danger focus:border-danger outline-none"
                placeholder="Ingrese contraseña de seguridad"
                required
              />
              <p className="text-xs text-slate-500 mt-1">
                Solo cajeros autorizados pueden cerrar caja
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" variant="danger" className="flex-1">
                Cerrar Caja
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowCloseCashModal(false)}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal de Descuento */}
      <Modal
        isOpen={showDiscountModal}
        onClose={() => setShowDiscountModal(false)}
        title={discountTarget ? "Descuento por Producto" : "Descuento General"}
      >
        <div className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-blue-800">
              {discountTarget 
                ? "Aplica un descuento a este producto específico" 
                : "Aplica un descuento al total de la venta"}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Tipo de descuento
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDiscountType('PERCENT')}
                className={`p-3 rounded-lg border-2 flex items-center justify-center gap-2 transition-colors ${
                  discountType === 'PERCENT'
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-slate-300 hover:border-slate-400'
                }`}
              >
                <Percent size={20} />
                <span className="font-medium">Porcentaje</span>
              </button>
              <button
                type="button"
                onClick={() => setDiscountType('FIXED')}
                className={`p-3 rounded-lg border-2 flex items-center justify-center gap-2 transition-colors ${
                  discountType === 'FIXED'
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-slate-300 hover:border-slate-400'
                }`}
              >
                <DollarSign size={20} />
                <span className="font-medium">Monto Fijo</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {discountType === 'PERCENT' ? 'Porcentaje (%)' : 'Monto ($)'}
            </label>
            <input
              type="number"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full px-3 py-2 text-lg border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              placeholder={discountType === 'PERCENT' ? 'Ej: 10' : 'Ej: 5000'}
              min="0"
              max={discountType === 'PERCENT' ? '100' : undefined}
              step={discountType === 'PERCENT' ? '1' : '100'}
              autoFocus
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleApplyDiscount} variant="success" className="flex-1">
              Aplicar Descuento
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowDiscountModal(false)}
            >
              Cancelar
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal de Ticket */}
      {completedSale && (
        <Modal
          isOpen={showTicketModal}
          onClose={() => {
            setShowTicketModal(false);
            setCompletedSale(null);
          }}
          title="Venta Completada"
        >
          <TicketPrint
            sale={completedSale}
            onClose={() => {
              setShowTicketModal(false);
              setCompletedSale(null);
            }}
            onPrint={() => {
              // El ticket se imprimirá automáticamente
            }}
          />
        </Modal>
      )}
    </Layout>
  );
}
