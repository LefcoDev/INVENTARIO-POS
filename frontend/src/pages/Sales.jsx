import { useState, useEffect } from 'react';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import CreateReturnModal from '../components/common/CreateReturnModal';
import { formatCLP, formatDateTime } from '../utils/formatters';
import { FileText, CreditCard, DollarSign, Smartphone, RotateCcw, Download } from 'lucide-react';
import axios from '../api/axios';
import toast from 'react-hot-toast';

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);
  const [saleReturns, setSaleReturns] = useState({});

  useEffect(() => {
    fetchSales();
  }, [startDate, endDate]);

  const fetchSales = async () => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      
      const response = await axios.get(`/sales?${params}`);
      const salesData = response.data.sales || response.data || [];
      setSales(salesData);
      
      // Cargar devoluciones para cada venta
      const returnsMap = {};
      for (const sale of salesData) {
        try {
          const returnsResponse = await axios.get(`/returns/sale/${sale._id}`);
          if (returnsResponse.data.length > 0) {
            returnsMap[sale._id] = returnsResponse.data;
          }
        } catch (error) {
          console.error(`Error al cargar devoluciones de ${sale.ticketId}:`, error);
        }
      }
      setSaleReturns(returnsMap);
    } catch (error) {
      toast.error('Error al cargar ventas');
    } finally {
      setLoading(false);
    }
  };

  const getPaymentIcon = (method) => {
    const icons = {
      EFECTIVO: DollarSign,
      DEBITO: CreditCard,
      CREDITO: CreditCard,
      TRANSFERENCIA: Smartphone
    };
    return icons[method] || FileText;
  };

  const getPaymentBadgeColor = (method) => {
    const colors = {
      EFECTIVO: 'bg-green-100 text-green-800',
      DEBITO: 'bg-blue-100 text-blue-800',
      CREDITO: 'bg-purple-100 text-purple-800',
      TRANSFERENCIA: 'bg-orange-100 text-orange-800'
    };
    return colors[method] || 'bg-slate-100 text-slate-800';
  };

  const openReturnModal = (sale) => {
    setSelectedSale(sale);
    setShowReturnModal(true);
  };

  const getStatusBadge = (status) => {
    const badges = {
      COMPLETED: { label: 'Completada', color: 'bg-green-100 text-green-800' },
      PARTIALLY_RETURNED: { label: 'Dev. Parcial', color: 'bg-yellow-100 text-yellow-800' },
      FULLY_RETURNED: { label: 'Devuelta', color: 'bg-red-100 text-red-800' }
    };
    return badges[status] || badges.COMPLETED;
  };

  const exportToCSV = () => {
    if (sales.length === 0) {
      toast.error('No hay ventas para exportar');
      return;
    }

    // Preparar encabezados CSV
    const headers = ['Ticket ID', 'Fecha', 'Hora', 'Cajero', 'Total (CLP)', 'Método de Pago', 'Estado', 'Monto Pagado', 'Vuelto', 'Items'];
    
    // Preparar filas de datos
    const rows = sales.map(sale => {
      const date = new Date(sale.createdAt);
      const status = getStatusBadge(sale.status).label;
      const itemsCount = sale.items?.length || 0;
      
      return [
        sale.ticketId || '',
        date.toLocaleDateString('es-CL'),
        date.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }),
        sale.cashierId?.fullName || sale.cashierId?.name || 'N/A',
        sale.totalAmount || 0,
        sale.paymentMethod || '',
        status,
        sale.amountPaid || sale.totalAmount || 0,
        sale.change || 0,
        itemsCount
      ];
    });

    // Convertir a formato CSV
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => {
        // Escapar celdas que contienen comas o comillas
        const cellStr = String(cell);
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr.replace(/"/g, '""')}"`;
        }
        return cellStr;
      }).join(','))
    ].join('\n');

    // Crear blob y descargar archivo
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    const fileName = `ventas_${startDate || 'todas'}_${endDate || 'hasta_hoy'}.csv`;
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success(`Exportadas ${sales.length} ventas`);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-64">
          <p>Cargando...</p>
        </div>
      </Layout>
    );
  }

  return (
    <>
    <Layout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-900">Historial de Ventas</h1>

        {/* Filtros */}
        <Card>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Fecha Inicio</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Fecha Fin</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
            </div>
            
            <div className="flex justify-end">
              <Button
                onClick={exportToCSV}
                variant="secondary"
                disabled={loading || sales.length === 0}
              >
                <Download className="w-4 h-4 mr-2" />
                Exportar a CSV
              </Button>
            </div>
          </div>
        </Card>

        {/* Tabla de Ventas */}
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Ticket ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Fecha</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Cajero</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Total</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase">Método de Pago</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase">Estado</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase">Devoluciones</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {sales.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-8 text-center text-slate-500">
                      No se encontraron ventas
                    </td>
                  </tr>
                ) : (
                  sales.map((sale) => {
                    const PaymentIcon = getPaymentIcon(sale.paymentMethod);
                    const statusBadge = getStatusBadge(sale.status);
                    
                    return (
                      <tr key={sale._id} className="even:bg-slate-50 hover:bg-slate-100">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono font-medium text-primary">
                          {sale.ticketId}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                          {formatDateTime(sale.date)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                          {sale.cashierId?.name || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold">
                          {formatCLP(sale.totalAmount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${getPaymentBadgeColor(sale.paymentMethod)}`}>
                            <PaymentIcon size={14} />
                            {sale.paymentMethod}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded ${statusBadge.color}`}>
                            {statusBadge.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {saleReturns[sale._id] && saleReturns[sale._id].length > 0 ? (
                            <div className="space-y-1">
                              {saleReturns[sale._id].map((ret, idx) => (
                                <div key={idx} className="text-xs">
                                  <span className={`inline-flex items-center px-2 py-1 rounded ${
                                    ret.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                                    ret.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                                    'bg-red-100 text-red-800'
                                  }`}>
                                    {ret.returnType === 'TOTAL' ? 'Total' : 'Parcial'} - 
                                    {ret.status === 'PENDING' ? 'Pendiente' :
                                     ret.status === 'APPROVED' ? 'Aprobada' : 'Rechazada'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          {sale.status !== 'RETURNED' && (
                            <button
                              onClick={() => openReturnModal(sale)}
                              className="text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
                              title="Solicitar devolución"
                            >
                              <RotateCcw size={16} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Resumen */}
        {sales.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <p className="text-sm text-slate-500 mb-1">Total Ventas</p>
              <p className="text-2xl font-bold text-primary">
                {sales.length}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-slate-500 mb-1">Monto Total</p>
              <p className="text-2xl font-bold text-success">
                {formatCLP(sales.reduce((sum, sale) => sum + sale.totalAmount, 0))}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-slate-500 mb-1">Promedio por Venta</p>
              <p className="text-2xl font-bold text-slate-900">
                {formatCLP(sales.reduce((sum, sale) => sum + sale.totalAmount, 0) / sales.length)}
              </p>
            </Card>
          </div>
        )}
      </div>
    </Layout>

    {/* Modal de devolución */}
    {showReturnModal && selectedSale && (
      <CreateReturnModal
        sale={selectedSale}
        onClose={() => {
          setShowReturnModal(false);
          setSelectedSale(null);
        }}
        onSuccess={() => {
          toast.success('Devolución creada exitosamente');
          fetchSales();
        }}
      />
    )}
    </>
  );
}
