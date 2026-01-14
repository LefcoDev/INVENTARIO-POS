import { useState, useEffect, createElement } from 'react';
import Layout from '../components/layout/Layout';
import {
  RotateCcw, Check, X, Clock, Filter, AlertCircle, Package,
  DollarSign, Calendar, FileText
} from 'lucide-react';
import axios from '../api/axios';
import toast from 'react-hot-toast';
import { formatCLP } from '../utils/formatters';

const STATUS_CONFIG = {
  PENDING: {
    label: 'Pendiente',
    color: 'bg-yellow-100 text-yellow-800',
    icon: Clock
  },
  APPROVED: {
    label: 'Aprobada',
    color: 'bg-green-100 text-green-800',
    icon: Check
  },
  REJECTED: {
    label: 'Rechazada',
    color: 'bg-red-100 text-red-800',
    icon: X
  }
};

const RETURN_TYPE_LABELS = {
  TOTAL: 'Devolución Total',
  PARTIAL: 'Devolución Parcial'
};

const REFUND_METHOD_LABELS = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  NOTA_CREDITO: 'Nota de Crédito'
};

const Returns = () => {
  const [returns, setReturns] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [securityPassword, setSecurityPassword] = useState('');
  const [wasteType, setWasteType] = useState('RESTORE');
  const [wasteReason, setWasteReason] = useState('');
  const [wastePhoto, setWastePhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  
  // Filtros
  const [filters, setFilters] = useState({
    status: '',
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    fetchReturns();
    fetchStats();
  }, [filters]);

  const fetchReturns = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);

      console.log('Fetching returns with filters:', filters);
      const response = await axios.get(`/returns?${params}`);
      console.log('Returns response:', response.data);
      console.log('Returns count:', response.data?.length);
      
      setReturns(response.data);
    } catch (error) {
      console.error('Error al cargar devoluciones:', error);
      toast.error('Error al cargar las devoluciones');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);

      console.log('Fetching stats with params:', params.toString());
      const response = await axios.get(`/returns/stats?${params}`);
      console.log('Stats response:', response.data);
      setStats(response.data);
    } catch (error) {
      console.error('Error al cargar estadísticas:', error);
    }
  };

  const openApproveModal = (returnDoc) => {
    setSelectedReturn(returnDoc);
    setShowApproveModal(true);
    setWasteType('RESTORE');
    setWasteReason('');
    setWastePhoto(null);
    setPhotoPreview(null);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('La imagen no debe superar los 5MB');
        return;
      }
      setWastePhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleApprove = async () => {
    if (!securityPassword.trim()) {
      toast.error('Debe ingresar la contraseña de seguridad');
      return;
    }

    if (wasteType === 'WASTE' && !wasteReason.trim()) {
      toast.error('Debe especificar el motivo de la merma');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('securityPassword', securityPassword);
      formData.append('wasteType', wasteType);
      if (wasteType === 'WASTE') {
        formData.append('wasteReason', wasteReason);
        if (wastePhoto) {
          formData.append('wastePhoto', wastePhoto);
        }
      }

      await axios.put(`/returns/${selectedReturn._id}/approve`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      const message = wasteType === 'RESTORE' 
        ? 'Devolución aprobada y stock restaurado exitosamente'
        : 'Devolución aprobada y marcada como merma';
      
      toast.success(message);
      
      // Disparar evento para actualizar notificaciones de stock
      window.dispatchEvent(new Event('stockUpdated'));
      
      setShowApproveModal(false);
      setSelectedReturn(null);
      setSecurityPassword('');
      setWasteType('RESTORE');
      setWasteReason('');
      setWastePhoto(null);
      setPhotoPreview(null);
      fetchReturns();
      fetchStats();
    } catch (error) {
      console.error('Error al aprobar:', error);
      toast.error(error.response?.data?.message || 'Error al aprobar la devolución');
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast.error('Debe ingresar un motivo de rechazo');
      return;
    }

    try {
      await axios.put(`/returns/${selectedReturn._id}/reject`, {
        rejectionReason
      });
      toast.success('Devolución rechazada');
      setShowRejectModal(false);
      setRejectionReason('');
      setSelectedReturn(null);
      fetchReturns();
      fetchStats();
    } catch (error) {
      console.error('Error al rechazar:', error);
      toast.error(error.response?.data?.message || 'Error al rechazar la devolución');
    }
  };

  const openRejectModal = (returnDoc) => {
    setSelectedReturn(returnDoc);
    setShowRejectModal(true);
  };

  const viewDetails = (returnDoc) => {
    setSelectedReturn(returnDoc);
    setShowDetailsModal(true);
  };

  return (
    <Layout>
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <RotateCcw className="text-blue-600" />
          Devoluciones y Cambios
        </h1>
        <p className="text-gray-600 mt-1">Gestión de devoluciones y notas de crédito</p>
      </div>

      {/* Estadísticas */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-6 rounded-lg shadow border-l-4 border-blue-500">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-600">Total Devoluciones</p>
                <p className="text-2xl font-bold text-blue-600">
                  {stats.totals.totalReturns}
                </p>
              </div>
              <RotateCcw className="text-blue-500" size={32} />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow border-l-4 border-red-500">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-600">Monto Reembolsado</p>
                <p className="text-2xl font-bold text-red-600">
                  {formatCLP(stats.totals.totalRefunded)}
                </p>
              </div>
              <DollarSign className="text-red-500" size={32} />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow border-l-4 border-yellow-500">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-600">Pendientes</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {stats.byStatus.find(s => s._id === 'PENDING')?.count || 0}
                </p>
              </div>
              <Clock className="text-yellow-500" size={32} />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow border-l-4 border-green-500">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-600">Aprobadas</p>
                <p className="text-2xl font-bold text-green-600">
                  {stats.byStatus.find(s => s._id === 'APPROVED')?.count || 0}
                </p>
              </div>
              <Check className="text-green-500" size={32} />
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={20} className="text-gray-600" />
          <h3 className="font-semibold text-gray-700">Filtros</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Estado
            </label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">Todos</option>
              <option value="PENDING">Pendiente</option>
              <option value="APPROVED">Aprobada</option>
              <option value="REJECTED">Rechazada</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Desde
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Hasta
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={() => setFilters({
                status: '',
                startDate: new Date().toISOString().split('T')[0],
                endDate: new Date().toISOString().split('T')[0]
              })}
              className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              Limpiar Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Tabla de devoluciones */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Fecha
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Ticket
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Tipo
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Motivo
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                Monto
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                Estado
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                  Cargando...
                </td>
              </tr>
            ) : returns.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                  No hay devoluciones registradas
                </td>
              </tr>
            ) : (
              returns.map(returnDoc => {
                const StatusIcon = STATUS_CONFIG[returnDoc.status].icon;
                return (
                  <tr key={returnDoc._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(returnDoc.createdAt).toLocaleDateString('es-CL')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                      {returnDoc.saleId?.ticketId || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {RETURN_TYPE_LABELS[returnDoc.returnType]}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                      {returnDoc.reason}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-semibold text-red-600">
                      {formatCLP(returnDoc.refundAmount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${STATUS_CONFIG[returnDoc.status].color}`}>
                        <StatusIcon size={14} />
                        {STATUS_CONFIG[returnDoc.status].label}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => viewDetails(returnDoc)}
                          className="text-blue-600 hover:text-blue-800"
                          title="Ver detalles"
                        >
                          <FileText size={18} />
                        </button>
                        {returnDoc.status === 'PENDING' && (
                          <>
                            <button
                              onClick={() => openApproveModal(returnDoc)}
                              className="text-green-600 hover:text-green-800"
                              title="Aprobar"
                            >
                              <Check size={18} />
                            </button>
                            <button
                              onClick={() => openRejectModal(returnDoc)}
                              className="text-red-600 hover:text-red-800"
                              title="Rechazar"
                            >
                              <X size={18} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal de detalles */}
      {showDetailsModal && selectedReturn && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-800">
                Detalles de Devolución
              </h2>
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedReturn(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Información general */}
              <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Ticket Original</p>
                    <p className="font-semibold">{selectedReturn.saleId?.ticketId}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Fecha de Solicitud</p>
                    <p className="font-semibold">
                      {new Date(selectedReturn.createdAt).toLocaleString('es-CL')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Tipo</p>
                    <p className="font-semibold">{RETURN_TYPE_LABELS[selectedReturn.returnType]}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Método de Reembolso</p>
                    <p className="font-semibold">{REFUND_METHOD_LABELS[selectedReturn.refundMethod]}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-600">Motivo</p>
                    <p className="font-semibold">{selectedReturn.reason}</p>
                  </div>
                </div>
              </div>

              {/* Productos devueltos */}
              <div>
                <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <Package size={18} />
                  Productos Devueltos
                </h3>
                <div className="border rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">
                          Producto
                        </th>
                        <th className="px-4 py-2 text-center text-xs font-medium text-gray-500">
                          Cantidad
                        </th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">
                          Precio Unit.
                        </th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">
                          Subtotal
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {selectedReturn.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2 text-sm">{item.productName}</td>
                          <td className="px-4 py-2 text-sm text-center">{item.quantity}</td>
                          <td className="px-4 py-2 text-sm text-right">
                            {formatCLP(item.unitPrice)}
                          </td>
                          <td className="px-4 py-2 text-sm text-right font-semibold">
                            {formatCLP(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gray-50">
                      <tr>
                        <td colSpan="3" className="px-4 py-2 text-right font-semibold">
                          Total a Reembolsar:
                        </td>
                        <td className="px-4 py-2 text-right font-bold text-red-600">
                          {formatCLP(selectedReturn.refundAmount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Estado y aprobación */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  {createElement(STATUS_CONFIG[selectedReturn.status].icon, { size: 20 })}
                  <span className="font-semibold">
                    Estado: {STATUS_CONFIG[selectedReturn.status].label}
                  </span>
                </div>
                {selectedReturn.status === 'APPROVED' && (
                  <div className="mt-2 text-sm text-gray-600 space-y-1">
                    <p>✓ Stock restaurado: {selectedReturn.stockRestored ? 'Sí' : 'No'}</p>
                    {selectedReturn.approvalDate && (
                      <p>Fecha de aprobación: {new Date(selectedReturn.approvalDate).toLocaleString('es-CL')}</p>
                    )}
                    {selectedReturn.wasteType === 'WASTE' && (
                      <>
                        <p className="text-orange-600 font-medium">⚠️ Marcado como Merma</p>
                        {selectedReturn.wasteReason && (
                          <p className="text-gray-700">Motivo: {selectedReturn.wasteReason}</p>
                        )}
                        {selectedReturn.wastePhoto && (
                          <div className="mt-3">
                            <p className="font-medium mb-2">Foto del producto:</p>
                            <button
                              onClick={() => window.open(`http://localhost:5000/uploads/waste-photos/${selectedReturn.wastePhoto}`, '_blank')}
                              className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors flex items-center gap-2"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                                <polyline points="21 15 16 10 5 21"></polyline>
                              </svg>
                              Ver Fotos
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
                {selectedReturn.status === 'REJECTED' && selectedReturn.rejectionReason && (
                  <div className="mt-2 text-sm">
                    <p className="text-red-600 font-medium">Motivo de rechazo:</p>
                    <p className="text-gray-700">{selectedReturn.rejectionReason}</p>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedReturn(null);
                }}
                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de rechazo */}
      {showRejectModal && selectedReturn && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                <AlertCircle className="text-red-600" />
                Rechazar Devolución
              </h2>
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedReturn(null);
                  setRejectionReason('');
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-sm text-red-800">
                  Está a punto de rechazar la devolución del ticket <strong>{selectedReturn.saleId?.ticketId}</strong>.
                  Debe proporcionar un motivo claro.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Motivo del Rechazo *
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                  rows="4"
                  placeholder="Explique por qué se rechaza esta devolución..."
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowRejectModal(false);
                    setSelectedReturn(null);
                    setRejectionReason('');
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleReject}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Rechazar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmación de Aprobación */}
      {showApproveModal && selectedReturn && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-green-100 rounded-full">
                <Check className="text-green-600" size={24} />
              </div>
              <h3 className="text-lg font-semibold">Confirmar Aprobación</h3>
            </div>

            <div className="mb-6">
              <p className="text-gray-700 mb-4">
                ¿Está seguro de aprobar esta devolución?
              </p>

              {/* Tipo de Procesamiento */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  ¿Qué hacer con los productos devueltos?
                </label>
                <div className="space-y-2">
                  <label className={`flex items-start p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${wasteType === 'RESTORE' ? 'border-emerald-500' : 'border-slate-200'}`}>
                    <input
                      type="radio"
                      name="wasteType"
                      value="RESTORE"
                      checked={wasteType === 'RESTORE'}
                      onChange={(e) => setWasteType(e.target.value)}
                      className="mt-1 mr-3"
                    />
                    <div>
                      <div className="font-medium text-gray-900">Restaurar Stock</div>
                      <div className="text-sm text-gray-600">Los productos están en buen estado y pueden venderse nuevamente</div>
                    </div>
                  </label>
                  <label className={`flex items-start p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${wasteType === 'WASTE' ? 'border-emerald-500' : 'border-slate-200'}`}>
                    <input
                      type="radio"
                      name="wasteType"
                      value="WASTE"
                      checked={wasteType === 'WASTE'}
                      onChange={(e) => setWasteType(e.target.value)}
                      className="mt-1 mr-3"
                    />
                    <div>
                      <div className="font-medium text-gray-900">Marcar como Merma</div>
                      <div className="text-sm text-gray-600">Productos rotos, dañados o en mal estado (no se restaura stock)</div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Motivo de Merma (condicional) */}
              {wasteType === 'WASTE' && (
                <>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Motivo de la Merma
                    </label>
                    <textarea
                      value={wasteReason}
                      onChange={(e) => setWasteReason(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                      rows="2"
                      placeholder="Ej: Producto con defecto de fábrica, empaque dañado, etc."
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Foto del Producto (Opcional)
                    </label>
                    <div className="flex flex-col gap-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                      />
                      {photoPreview && (
                        <div className="relative">
                          <img 
                            src={photoPreview} 
                            alt="Preview" 
                            className="w-full h-48 object-cover rounded-lg border-2 border-gray-300"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setWastePhoto(null);
                              setPhotoPreview(null);
                            }}
                            className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Máximo 5MB. Formatos: JPG, PNG, GIF, WEBP
                    </p>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contraseña de Seguridad
                </label>
                <input
                  type="password"
                  value={securityPassword}
                  onChange={(e) => setSecurityPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  placeholder="Ingrese contraseña de seguridad"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Solo el encargado de caja tiene esta contraseña
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowApproveModal(false);
                  setSelectedReturn(null);
                  setSecurityPassword('');
                  setWasteType('RESTORE');
                  setWasteReason('');
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Cancelar
              </button>
              <button
                onClick={handleApprove}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Aprobar Devolución
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </Layout>
  );
};

export default Returns;
