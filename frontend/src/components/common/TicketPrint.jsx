import { useState, useEffect } from 'react';
import { formatCLP, formatDateTime } from '../../utils/formatters';
import api from '../../api/axios';
import { Printer } from 'lucide-react';

export default function TicketPrint({ sale, onClose, onPrint }) {
  const [businessSettings, setBusinessSettings] = useState(null);

  useEffect(() => {
    fetchBusinessSettings();
  }, []);

  const fetchBusinessSettings = async () => {
    try {
      const { data } = await api.get('/business-settings');
      setBusinessSettings(data);
    } catch (error) {
      console.error('Error al cargar configuración del negocio:', error);
      // Usar valores por defecto si falla
      setBusinessSettings({
        businessName: 'Mi Negocio',
        rut: '00.000.000-0',
        address: 'Dirección Local',
        city: 'Comuna, Ciudad',
        phone: '+56 9 1234 5678',
        ticketFooter: '¡Gracias por su compra!',
        taxRate: 19
      });
    }
  };

  const handlePrint = () => {
    window.print();
    onPrint();
  };

  const calculateIVA = (amount) => {
    const taxRate = businessSettings?.taxRate || 19;
    return (amount * taxRate) / (100 + taxRate);
  };

  if (!businessSettings) {
    return null; // No renderizar hasta tener los datos
  }

  const neto = sale.totalAmount - calculateIVA(sale.totalAmount);
  const iva = calculateIVA(sale.totalAmount);

  return (
    <div>
      {/* Vista para pantalla */}
      <div className="print:hidden space-y-4">
        <div className="bg-slate-50 p-4 rounded-lg border-2 border-dashed border-slate-300 max-w-md mx-auto">
          <div id="ticket-content" className="font-mono text-sm bg-white p-4">
            {/* Header */}
            <div className="text-center mb-4 border-b-2 border-slate-900 pb-2">
              <h1 className="text-xl font-bold">{businessSettings.businessName}</h1>
              <p className="text-xs">RUT: {businessSettings.rut}</p>
              {businessSettings.giro && <p className="text-xs">{businessSettings.giro}</p>}
              {businessSettings.address && <p className="text-xs">{businessSettings.address}</p>}
              {businessSettings.city && <p className="text-xs">{businessSettings.city}</p>}
              {businessSettings.phone && <p className="text-xs">Tel: {businessSettings.phone}</p>}
            </div>

            {/* Info Venta */}
            <div className="mb-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span>TICKET:</span>
                <span className="font-bold">{sale.ticketId}</span>
              </div>
              <div className="flex justify-between">
                <span>FECHA:</span>
                <span>{formatDateTime(sale.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span>CAJERO:</span>
                <span>{sale.cashierId?.fullName || 'N/A'}</span>
              </div>
            </div>

            {/* Items */}
            <div className="border-t-2 border-b-2 border-slate-900 py-2 mb-3">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-400">
                    <th className="text-left">ITEM</th>
                    <th className="text-center">CANT</th>
                    <th className="text-right">PRECIO</th>
                    <th className="text-right">TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  {sale.items.map((item, index) => (
                    <tr key={index} className="border-b border-slate-200">
                      <td className="py-1">
                        <div>{item.name}</div>
                        <div className="text-[10px] text-slate-600">{item.sku}</div>
                        {item.discount?.type !== 'NONE' && (
                          <div className="text-[10px] text-green-600">
                            Desc: -{item.discount.type === 'PERCENT' 
                              ? `${item.discount.value}%` 
                              : formatCLP(item.discount.value)}
                          </div>
                        )}
                      </td>
                      <td className="text-center py-1">{item.qty}</td>
                      <td className="text-right py-1">{formatCLP(item.price)}</td>
                      <td className="text-right py-1 font-semibold">{formatCLP(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totales */}
            <div className="space-y-1 text-xs mb-3">
              {sale.subtotalBeforeDiscount > 0 && sale.subtotalBeforeDiscount !== sale.totalAmount && (
                <div className="flex justify-between">
                  <span>SUBTOTAL:</span>
                  <span>{formatCLP(sale.subtotalBeforeDiscount)}</span>
                </div>
              )}
              
              {sale.generalDiscount?.type !== 'NONE' && (
                <div className="flex justify-between text-green-600">
                  <span>DESCUENTO GENERAL:</span>
                  <span>-{formatCLP(sale.generalDiscount.amount)}</span>
                </div>
              )}

              <div className="flex justify-between border-t border-slate-400 pt-1">
                <span>NETO:</span>
                <span>{formatCLP(neto)}</span>
              </div>
              <div className="flex justify-between mb-1 text-emerald-600">
                <span>DESCUENTO GENERAL:</span>
                <span>-{formatCLP(sale.generalDiscount.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span>IVA ({businessSettings.taxRate}%):</span>
                <span>{formatCLP(iva)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold border-t-2 border-slate-900 pt-1">
                <span>TOTAL:</span>
                <span>{formatCLP(sale.totalAmount)}</span>
              </div>
            </div>

            {/* Pago */}
            <div className="border-t border-slate-900 pt-2 mb-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span>MÉTODO DE PAGO:</span>
                <span className="font-bold">{sale.paymentMethod}</span>
              </div>
              <div className="flex justify-between mb-1">
                <span>EFECTIVO:</span>
                <span>{formatCLP(sale.amountPaid)}</span>
              </div>
              {sale.paymentMethod === 'EFECTIVO' && (
                <>
                  <div className="flex justify-between">
                    <span>EFECTIVO:</span>
                    <span>{formatCLP(sale.amountPaid)}</span>
                  </div>
                  {sale.change > 0 && (
                    <div className="flex justify-between font-bold">
                      <span>VUELTO:</span>
                      <span>{formatCLP(sale.change)}</span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="text-center text-[10px] border-t border-slate-900 pt-2">
              <p className="mb-1">{businessSettings.ticketFooter || '¡GRACIAS POR SU COMPRA!'}</p>
              <p>Este ticket no es válido como factura</p>
              <p className="mt-2">Sistema POS v1.0</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-center">
          <button
            onClick={handlePrint}
            className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary-hover font-medium flex items-center"
          >
            <Printer size={16} className="mr-2" />
            Imprimir Ticket
          </button>
          <button
            onClick={onClose}
            className="px-6 py-3 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 font-medium"
          >
            Cerrar
          </button>
        </div>
      </div>

      {/* Vista para impresión */}
      <div className="hidden print:block">
        <style>{`
          @media print {
            @page {
              size: 80mm auto;
              margin: 0;
            }
            body {
              margin: 0;
              padding: 0;
            }
            * {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        `}</style>
        
        <div className="print-ticket">
          {/* Header */}
          <div className="header">
            <h1 className="text-[20px] font-bold m-0">{businessSettings.businessName}</h1>
            <p className="text-[10px] my-0">RUT: {businessSettings.rut}</p>
            {businessSettings.giro && <p className="text-[10px] my-0">{businessSettings.giro}</p>}
            {businessSettings.address && <p className="text-[10px] my-0">{businessSettings.address}</p>}
            {businessSettings.city && <p className="text-[10px] my-0">{businessSettings.city}</p>}
            {businessSettings.phone && <p className="text-[10px] my-0">Tel: {businessSettings.phone}</p>}
          </div>

          {/* Info Venta */}
          <div className="mb-4 text-[10px]">
            <div className="flex justify-between mb-1">
              <span>TICKET:</span>
              <span className="font-bold">{sale.ticketId}</span>
            </div>
            <div className="flex justify-between mb-1">
              <span>FECHA:</span>
              <span>{formatDateTime(sale.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span>CAJERO:</span>
              <span>{sale.cashierId?.fullName || 'N/A'}</span>
            </div>
          </div>

          {/* Items */}
          <div className="py-2 mb-3 border-t-2 border-b-2 border-black">
            {sale.items.map((item, index) => (
              <div key={index} className="item">
                <div className="font-bold">{item.name}</div>
                <div className="flex justify-between mt-1">
                  <span>{item.qty} x {formatCLP(item.price)}</span>
                  <span className="font-bold">{formatCLP(item.subtotal)}</span>
                </div>
                {item.discount?.type !== 'NONE' && (
                  <div className="text-[9px] text-emerald-600">
                    Desc: -{item.discount.type === 'PERCENT' 
                      ? `${item.discount.value}%` 
                      : formatCLP(item.discount.value)}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Totales */}
          <div className="totals">
            {sale.generalDiscount?.type !== 'NONE' && (
              <div className="flex justify-between mb-1 text-emerald-600">
                <span>DESCUENTO GENERAL:</span>
                <span>-{formatCLP(sale.generalDiscount.amount)}</span>
              </div>
            )}
            <div className="flex justify-between mb-1 border-t border-black pt-1">
              <span>NETO:</span>
              <span>{formatCLP(neto)}</span>
            </div>
            <div className="flex justify-between mb-1">
              <span>IVA ({businessSettings.taxRate}%):</span>
              <span>{formatCLP(iva)}</span>
            </div>
            <div className="flex justify-between text-[16px] font-bold border-t-2 border-black pt-1">
              <span>TOTAL:</span>
              <span>{formatCLP(sale.totalAmount)}</span>
            </div>
          </div>

          {/* Pago */}
          <div className="pt-2 mb-3 border-t border-black">
            <div className="flex justify-between mb-1">
              <span>MÉTODO DE PAGO:</span>
              <span className="font-bold">{sale.paymentMethod}</span>
            </div>
            {sale.paymentMethod === 'EFECTIVO' && (
              <>
                <div className="flex justify-between mb-1">
                  <span>Monto Recibido:</span>
                  <span>{formatCLP(sale.amountPaid)}</span>
                </div>
                {sale.change > 0 && (
                  <div className="flex justify-between font-bold">
                    <span>VUELTO:</span>
                    <span>{formatCLP(sale.change)}</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="footer">
            <p className="mb-1 font-bold">{businessSettings.ticketFooter || '¡GRACIAS POR SU COMPRA!'}</p>
            <p>Este ticket no es válido como factura</p>
            <p className="mt-2">Sistema POS v1.0</p>
          </div>
        </div>
      </div>
    </div>
  );
}
