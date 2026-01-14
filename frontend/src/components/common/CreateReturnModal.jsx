import { useState } from 'react';
import { X, AlertCircle, Package } from 'lucide-react';
import axios from '../../api/axios';
import toast from 'react-hot-toast';
import { formatCLP } from '../../utils/formatters';

const CreateReturnModal = ({ sale, onClose, onSuccess }) => {
  const [returnType, setReturnType] = useState('TOTAL');
  const [reason, setReason] = useState('');
  const [refundMethod, setRefundMethod] = useState('EFECTIVO');
  const [selectedItems, setSelectedItems] = useState(
    sale.items.map(item => ({
      productId: item.productId._id || item.productId,
      productName: item.name,
      quantity: item.qty,
      maxQuantity: item.qty,
      unitPrice: item.price,
      subtotal: item.subtotal,
      selected: true
    }))
  );

  const handleQuantityChange = (index, newQuantity) => {
    const updated = [...selectedItems];
    const qty = Math.min(Math.max(0, parseInt(newQuantity) || 0), updated[index].maxQuantity);
    updated[index].quantity = qty;
    updated[index].subtotal = qty * updated[index].unitPrice;
    setSelectedItems(updated);
  };

  const handleToggleItem = (index) => {
    const updated = [...selectedItems];
    updated[index].selected = !updated[index].selected;
    if (!updated[index].selected) {
      updated[index].quantity = 0;
      updated[index].subtotal = 0;
    } else {
      updated[index].quantity = updated[index].maxQuantity;
      updated[index].subtotal = updated[index].maxQuantity * updated[index].unitPrice;
    }
    setSelectedItems(updated);
  };

  const getRefundAmount = () => {
    return selectedItems
      .filter(item => item.selected && item.quantity > 0)
      .reduce((sum, item) => sum + item.subtotal, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const itemsToReturn = selectedItems.filter(item => item.selected && item.quantity > 0);
    
    if (itemsToReturn.length === 0) {
      toast.error('Debe seleccionar al menos un producto para devolver');
      return;
    }

    if (!reason.trim()) {
      toast.error('Debe ingresar un motivo de devolución');
      return;
    }

    try {
      console.log('Creando devolución:', {
        saleId: sale._id,
        returnType,
        reason,
        refundMethod,
        itemsCount: itemsToReturn.length,
        refundAmount: getRefundAmount()
      });
      
      const response = await axios.post(`/returns`, {
        saleId: sale._id,
        returnType,
        reason,
        refundMethod,
        items: itemsToReturn.map(item => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal
        })),
        refundAmount: getRefundAmount()
      });
      
      console.log('Devolución creada exitosamente:', response.data);

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error al crear devolución:', error);
      console.error('Detalles del error:', error.response?.data);
      toast.error(error.response?.data?.message || 'Error al crear la devolución');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-800">
            Solicitar Devolución - {sale.ticketId}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Tipo de devolución */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipo de Devolución
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setReturnType('TOTAL');
                  setSelectedItems(selectedItems.map(item => ({
                    ...item,
                    selected: true,
                    quantity: item.maxQuantity,
                    subtotal: item.maxQuantity * item.unitPrice
                  })));
                }}
                className={`p-3 rounded-lg border-2 transition-colors ${
                  returnType === 'TOTAL'
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <span className="font-medium">Devolución Total</span>
                <p className="text-xs mt-1">Todos los productos</p>
              </button>
              <button
                type="button"
                onClick={() => setReturnType('PARTIAL')}
                className={`p-3 rounded-lg border-2 transition-colors ${
                  returnType === 'PARTIAL'
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <span className="font-medium">Devolución Parcial</span>
                <p className="text-xs mt-1">Seleccionar productos</p>
              </button>
            </div>
          </div>

          {/* Productos */}
          <div>
            <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <Package size={18} />
              Productos a Devolver
            </h3>
            <div className="border rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {returnType === 'PARTIAL' && (
                      <th className="px-4 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={selectedItems.every(item => item.selected)}
                          onChange={(e) => {
                            const allSelected = e.target.checked;
                            setSelectedItems(selectedItems.map(item => ({
                              ...item,
                              selected: allSelected,
                              quantity: allSelected ? item.maxQuantity : 0,
                              subtotal: allSelected ? item.maxQuantity * item.unitPrice : 0
                            })));
                          }}
                          className="w-4 h-4"
                        />
                      </th>
                    )}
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
                  {selectedItems.map((item, idx) => (
                    <tr key={idx} className={!item.selected ? 'opacity-50' : ''}>
                      {returnType === 'PARTIAL' && (
                        <td className="px-4 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={() => handleToggleItem(idx)}
                            className="w-4 h-4"
                          />
                        </td>
                      )}
                      <td className="px-4 py-2 text-sm">{item.productName}</td>
                      <td className="px-4 py-2 text-center">
                        {returnType === 'PARTIAL' && item.selected ? (
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => handleQuantityChange(idx, e.target.value)}
                            min="0"
                            max={item.maxQuantity}
                            className="w-16 px-2 py-1 border border-gray-300 rounded text-center"
                          />
                        ) : (
                          <span className="text-sm">{item.quantity}</span>
                        )}
                      </td>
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
                    <td
                      colSpan={returnType === 'PARTIAL' ? 4 : 3}
                      className="px-4 py-2 text-right font-semibold"
                    >
                      Total a Reembolsar:
                    </td>
                    <td className="px-4 py-2 text-right font-bold text-red-600">
                      {formatCLP(getRefundAmount())}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Motivo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Motivo de la Devolución *
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows="3"
              placeholder="Describa el motivo de la devolución..."
              required
            />
          </div>

          {/* Método de reembolso */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Método de Reembolso
            </label>
            <select
              value={refundMethod}
              onChange={(e) => setRefundMethod(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="EFECTIVO">Efectivo</option>
              <option value="TRANSFERENCIA">Transferencia</option>
              <option value="NOTA_CREDITO">Nota de Crédito</option>
            </select>
          </div>

          {/* Advertencia */}
          <div className="bg-yellow-50 p-4 rounded-lg flex gap-3">
            <AlertCircle className="text-yellow-600 flex-shrink-0" size={20} />
            <div className="text-sm text-yellow-800">
              <p className="font-medium">Esta solicitud requerirá aprobación</p>
              <p className="mt-1">
                Una vez aprobada, se reembolsará {formatCLP(getRefundAmount())} y se restaurará
                el stock de los productos devueltos.
              </p>
            </div>
          </div>

          {/* Botones */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              disabled={getRefundAmount() === 0}
            >
              Solicitar Devolución
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateReturnModal;
