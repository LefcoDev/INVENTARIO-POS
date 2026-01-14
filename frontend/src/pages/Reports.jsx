import { useState, useEffect } from 'react';
import { BarChart3, TrendingDown, DollarSign, Calendar, Download } from 'lucide-react';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Table from '../components/common/Table';
import { formatCLP, formatDate } from '../utils/formatters';
import api from '../api/axios';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

export default function Reports() {
  const [topProducts, setTopProducts] = useState([]);
  const [lowRotation, setLowRotation] = useState([]);
  const [productMargins, setProductMargins] = useState([]);
  const [period, setPeriod] = useState('month');
  const [customDates, setCustomDates] = useState({
    startDate: '',
    endDate: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchReports();
  }, [period]);

  const getDateRange = () => {
    const now = new Date();
    let startDate, endDate;

    switch (period) {
      case 'today':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        endDate = new Date(now.setHours(23, 59, 59, 999));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        endDate = new Date();
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        endDate = new Date();
        break;
      case 'custom':
        startDate = customDates.startDate ? new Date(customDates.startDate) : null;
        endDate = customDates.endDate ? new Date(customDates.endDate) : null;
        break;
      default:
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        endDate = new Date();
    }

    return { startDate, endDate };
  };

  const fetchReports = async () => {
    if (period === 'custom' && (!customDates.startDate || !customDates.endDate)) {
      return;
    }

    setLoading(true);
    try {
      const { startDate, endDate } = getDateRange();
      
      // Top productos vendidos
      const topResponse = await api.get('/reports/products/top-selling', {
        params: {
          startDate: startDate?.toISOString(),
          endDate: endDate?.toISOString(),
          limit: 10
        }
      });
      setTopProducts(topResponse.data.products || []);

      // Productos con baja rotación
      const lowRotationResponse = await api.get('/reports/products/low-rotation', {
        params: {
          startDate: startDate?.toISOString(),
          endDate: endDate?.toISOString(),
          limit: 10
        }
      });
      setLowRotation(lowRotationResponse.data.products || []);

      // Márgenes de ganancia
      const marginsResponse = await api.get('/reports/products/profit-margin', {
        params: {
          startDate: startDate?.toISOString(),
          endDate: endDate?.toISOString(),
          limit: 20,
          sortBy: 'profit'
        }
      });
      setProductMargins(marginsResponse.data.products || []);

    } catch (error) {
      toast.error('Error al cargar reportes');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomDateSubmit = () => {
    if (customDates.startDate && customDates.endDate) {
      fetchReports();
    } else {
      toast.error('Por favor seleccione ambas fechas');
    }
  };

  // Exportar a Excel (XLSX)
  const exportToExcel = async () => {
    if (topProducts.length === 0 && productMargins.length === 0 && lowRotation.length === 0) {
      toast.error('No hay datos para exportar');
      return;
    }

    try {
      // Obtener datos de ventas y devoluciones del periodo
      const { startDate, endDate } = getDateRange();
      
      const [salesResponse, returnsResponse] = await Promise.all([
        api.get('/sales', {
          params: {
            startDate: startDate?.toISOString(),
            endDate: endDate?.toISOString(),
            limit: 1000
          }
        }),
        api.get('/returns', {
          params: {
            startDate: startDate?.toISOString().split('T')[0],
            endDate: endDate?.toISOString().split('T')[0],
            limit: 1000
          }
        })
      ]);

      // Crear un nuevo libro de trabajo
      const workbook = XLSX.utils.book_new();

      // Hoja 1: Ventas Detalladas (cada producto en una fila)
      if (salesResponse.data?.sales?.length > 0) {
        const salesData = [];
        
        salesResponse.data.sales.forEach(sale => {
          sale.items.forEach(item => {
            salesData.push({
              'Fecha': new Date(sale.createdAt).toLocaleDateString('es-CL'),
              'Hora': new Date(sale.createdAt).toLocaleTimeString('es-CL'),
              'Ticket': sale.ticketNumber,
              'Cajero': sale.user?.name || 'N/A',
              'Producto': item.name,
              'SKU': item.sku,
              'Cantidad': item.quantity,
              'Precio Unit.': item.price,
              'Subtotal': item.subtotal,
              'Descuento Venta': sale.discount || 0,
              'Total Venta': sale.total,
              'Método Pago': sale.paymentMethod === 'CASH' ? 'Efectivo' : sale.paymentMethod === 'CARD' ? 'Tarjeta' : sale.paymentMethod === 'TRANSFER' ? 'Transferencia' : 'Crédito',
              'Estado': sale.status === 'COMPLETED' ? 'Completada' : sale.status === 'RETURNED' ? 'Devuelta' : 'Parcialmente Devuelta'
            });
          });
        });
        
        const ws1 = XLSX.utils.json_to_sheet(salesData);
        
        // Ajustar anchos de columna
        ws1['!cols'] = [
          { wch: 12 }, // Fecha
          { wch: 10 }, // Hora
          { wch: 25 }, // Ticket
          { wch: 20 }, // Cajero
          { wch: 30 }, // Producto
          { wch: 15 }, // SKU
          { wch: 10 }, // Cantidad
          { wch: 12 }, // Precio Unit.
          { wch: 12 }, // Subtotal
          { wch: 12 }, // Descuento
          { wch: 12 }, // Total Venta
          { wch: 15 }, // Método Pago
          { wch: 20 }  // Estado
        ];
        
        XLSX.utils.book_append_sheet(workbook, ws1, 'Ventas');
      }

      // Hoja 2: Devoluciones
      if (returnsResponse.data?.length > 0) {
        const returnsData = returnsResponse.data.map(ret => ({
          'Fecha': new Date(ret.createdAt).toLocaleDateString('es-CL'),
          'Ticket Venta': ret.saleId?.ticketNumber || 'N/A',
          'Tipo': ret.returnType === 'TOTAL' ? 'Total' : 'Parcial',
          'Monto': ret.refundAmount,
          'Estado': ret.status === 'PENDING' ? 'Pendiente' : ret.status === 'APPROVED' ? 'Aprobada' : 'Rechazada',
          'Procesamiento': ret.wasteType === 'RESTORE' ? 'Stock Restaurado' : 'Merma',
          'Motivo': ret.reason,
          'Productos': ret.items.length
        }));
        const ws2 = XLSX.utils.json_to_sheet(returnsData);
        XLSX.utils.book_append_sheet(workbook, ws2, 'Devoluciones');
      }

      // Hoja 3: Top Productos Más Vendidos
      if (topProducts.length > 0) {
        const topProductsData = topProducts.map(p => ({
          'Producto': p.name,
          'SKU': p.sku,
          'Unidades Vendidas': p.totalSold,
          'Ingresos': p.revenue
        }));
        const ws3 = XLSX.utils.json_to_sheet(topProductsData);
        XLSX.utils.book_append_sheet(workbook, ws3, 'Top Productos');
      }

      // Hoja 4: Productos Baja Rotación
      if (lowRotation.length > 0) {
        const lowRotationData = lowRotation.map(p => ({
          'Producto': p.name,
          'SKU': p.sku,
          'Categoría': p.category,
          'Stock': p.stock,
          'Precio': p.price
        }));
        const ws4 = XLSX.utils.json_to_sheet(lowRotationData);
        XLSX.utils.book_append_sheet(workbook, ws4, 'Baja Rotación');
      }

      // Hoja 5: Márgenes de Ganancia
      if (productMargins.length > 0) {
        const marginsData = productMargins.map(p => ({
          'Producto': p.name,
          'SKU': p.sku,
          'Precio Venta': p.price,
          'Costo': p.cost,
          'Margen': p.margin,
          '% Margen': p.marginPercent
        }));
        const ws5 = XLSX.utils.json_to_sheet(marginsData);
        XLSX.utils.book_append_sheet(workbook, ws5, 'Márgenes');
      }

      // Generar archivo Excel
      const getPeriodLabel = () => {
        switch(period) {
          case 'today':
            return 'Hoy';
          case 'week':
            return 'Ultima_Semana';
          case 'month':
            const now = new Date();
            const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
                          'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
            return months[now.getMonth()];
          case 'custom':
            return `${customDates.startDate}_${customDates.endDate}`;
          default:
            return 'Reporte';
        }
      };
      
      const periodText = getPeriodLabel();
      
      XLSX.writeFile(workbook, `Reporte_Completo_${periodText}_${Date.now()}.xlsx`);
      
      toast.success('Reporte Excel descargado exitosamente');
    } catch (error) {
      console.error('Error al exportar:', error);
      toast.error('Error al generar el reporte Excel');
    }
  };

  const topProductsColumns = [
    { header: 'Producto', accessor: 'name' },
    { header: 'SKU', accessor: 'sku' },
    { 
      header: 'Unidades Vendidas', 
      accessor: 'totalSold',
      render: (row) => <span className="font-semibold">{row.totalSold}</span>
    },
    { 
      header: 'Ingresos', 
      accessor: 'revenue',
      render: (row) => <span className="text-success font-semibold">{formatCLP(row.revenue)}</span>
    }
  ];

  const lowRotationColumns = [
    { header: 'Producto', accessor: 'name' },
    { header: 'SKU', accessor: 'sku' },
    { header: 'Categoría', accessor: 'category' },
    { 
      header: 'Unidades Vendidas', 
      accessor: 'totalSold',
      render: (row) => <span className="text-warning font-semibold">{row.totalSold || 0}</span>
    },
    { 
      header: 'Stock Actual', 
      accessor: 'stock',
      render: (row) => <span className={row.stock > 0 ? 'text-slate-700' : 'text-danger font-semibold'}>{row.stock}</span>
    },
    { 
      header: 'Precio', 
      accessor: 'price',
      render: (row) => formatCLP(row.price)
    }
  ];

  const marginColumns = [
    { header: 'Producto', accessor: 'name' },
    { header: 'SKU', accessor: 'sku' },
    { header: 'Categoría', accessor: 'category' },
    { 
      header: 'Vendidas', 
      accessor: 'totalSold',
      render: (row) => <span className="font-semibold">{row.totalSold}</span>
    },
    { 
      header: 'Precio Venta', 
      accessor: 'price',
      render: (row) => formatCLP(row.price)
    },
    { 
      header: 'Costo Unit.', 
      accessor: 'cost',
      render: (row) => formatCLP(row.cost)
    },
    { 
      header: 'Margen Unit.', 
      accessor: 'unitMargin',
      render: (row) => (
        <span className="font-semibold text-success">{formatCLP(row.unitMargin)}</span>
      )
    },
    { 
      header: '% Margen', 
      accessor: 'unitMarginPercent',
      render: (row) => (
        <span className={`font-semibold ${row.unitMarginPercent > 30 ? 'text-success' : row.unitMarginPercent > 15 ? 'text-warning' : 'text-danger'}`}>
          {row.unitMarginPercent.toFixed(1)}%
        </span>
      )
    },
    { 
      header: 'Ganancia Total', 
      accessor: 'totalProfit',
      render: (row) => (
        <span className="font-bold text-green-600">{formatCLP(row.totalProfit)}</span>
      )
    }
  ];

  return (
    <Layout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reportes Detallados</h1>
          <p className="text-slate-600 mt-1">Análisis de productos y rentabilidad</p>
        </div>
        <Button onClick={exportToExcel} variant="success">
          <Download size={20} className="mr-2" />
          Exportar a Excel
        </Button>
      </div>

      {/* Selector de período */}
      <Card className="mb-6">
        <div className="flex items-center gap-4 flex-wrap">
          <Calendar size={20} className="text-slate-600" />
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="today">Hoy</option>
            <option value="week">Última Semana</option>
            <option value="month">Último Mes</option>
            <option value="custom">Personalizado</option>
          </select>

          {period === 'custom' && (
            <>
              <input
                type="date"
                value={customDates.startDate}
                onChange={(e) => setCustomDates({ ...customDates, startDate: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <span>hasta</span>
              <input
                type="date"
                value={customDates.endDate}
                onChange={(e) => setCustomDates({ ...customDates, endDate: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <button
                onClick={handleCustomDateSubmit}
                className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-hover transition-colors"
              >
                Aplicar
              </button>
            </>
          )}
        </div>
      </Card>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="text-slate-600 mt-2">Cargando reportes...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Productos más vendidos */}
          <Card>
            <div className="flex items-center gap-3 mb-4">
              <BarChart3 size={24} className="text-success" />
              <h2 className="text-xl font-bold text-slate-900">Top 10 Productos Más Vendidos</h2>
            </div>
            {topProducts.length > 0 ? (
              <Table columns={topProductsColumns} data={topProducts} />
            ) : (
              <p className="text-slate-500 text-center py-8">No hay datos para el período seleccionado</p>
            )}
          </Card>

          {/* Productos con menor rotación */}
          <Card>
            <div className="flex items-center gap-3 mb-4">
              <TrendingDown size={24} className="text-warning" />
              <h2 className="text-xl font-bold text-slate-900">Productos con Menor Rotación</h2>
            </div>
            {lowRotation.length > 0 ? (
              <Table columns={lowRotationColumns} data={lowRotation} />
            ) : (
              <p className="text-slate-500 text-center py-8">No hay productos con baja rotación</p>
            )}
          </Card>

          {/* Margen de ganancia */}
          <Card>
            <div className="flex items-center gap-3 mb-4">
              <DollarSign size={24} className="text-primary" />
              <h2 className="text-xl font-bold text-slate-900">Top 20 Productos por Rentabilidad</h2>
            </div>
            <p className="text-slate-600 text-sm mb-4">
              Productos ordenados por ganancia total en el período seleccionado
            </p>
            {productMargins.length > 0 ? (
              <Table columns={marginColumns} data={productMargins} />
            ) : (
              <p className="text-slate-500 text-center py-8">No hay datos disponibles</p>
            )}
          </Card>
        </div>
      )}
    </Layout>
  );
}
