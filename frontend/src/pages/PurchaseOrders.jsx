import { useEffect, useState, useRef } from 'react';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import axios from '../api/axios';
import toast from 'react-hot-toast';
import useUiStore from '../store/uiStore';

export default function PurchaseOrders() {
  const [pos, setPos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPo, setSelectedPo] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editablePo, setEditablePo] = useState(null);
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [productSearchResults, setProductSearchResults] = useState([]);
  const [productSearchLoading, setProductSearchLoading] = useState(false);
  const searchTimeoutRef = useRef(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const fetchPOs = async () => {
    try {
      setLoading(true);
      const resp = await axios.get('/purchase-orders', { params: { status: statusFilter || undefined, page } });
      setPos(resp.data.pos || []);
      setPages(resp.data.pages || 1);
    } catch (err) {
      console.error('Error fetching POs', err);
      toast.error('No se pudieron cargar órdenes de compra');
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (id) => {
    try {
      const resp = await axios.get(`/purchase-orders/${id}`);
      setSelectedPo(resp.data.po);
      setEditing(false);
      setEditablePo(null);
    } catch (err) {
      console.error('Error fetching PO', err);
      toast.error('No se pudo obtener la orden');
    }
  };

  const startEdit = () => {
    if (!selectedPo) return;
    // create a deep copy to edit
    const copy = JSON.parse(JSON.stringify(selectedPo));
    setEditablePo(copy);
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditablePo(null);
    setEditing(false);
  };

  const updateEditableLine = (index, changes) => {
    setEditablePo(po => {
      const items = po.items.map((it, i) => i === index ? { ...it, ...changes } : it);
      return { ...po, items };
    });
  };

  const removeEditableLine = (index) => {
    setEditablePo(po => {
      const items = po.items.filter((_, i) => i !== index);
      return { ...po, items };
    });
  };

  const calculateEditableTotal = (po) => {
    if (!po || !po.items) return 0;
    return po.items.reduce((acc, it) => acc + (Number(it.quantity || 0) * Number(it.unitCost || 0)), 0);
  };

  const saveEdits = async () => {
    try {
      if (!editablePo) return;
      // validate
      if (!editablePo.items || editablePo.items.length === 0) {
        toast.error('La orden debe tener al menos un ítem');
        return;
      }
      for (const it of editablePo.items) {
        if (!it.quantity || Number(it.quantity) <= 0) { toast.error('Todas las cantidades deben ser mayores que 0'); return; }
        if (it.unitCost === undefined || isNaN(Number(it.unitCost)) || Number(it.unitCost) < 0) { toast.error('Unit cost inválido'); return; }
      }
      const payload = { items: editablePo.items.map(i => ({ productId: i.product || i.productId || i.productId, quantity: Number(i.quantity), unitCost: Number(i.unitCost) })), notes: editablePo.notes };
      await axios.put(`/purchase-orders/${editablePo._id}`, payload);
      toast.success('Orden actualizada');
      setEditing(false);
      setEditablePo(null);
      fetchPOs();
      setSelectedPo(null);
    } catch (err) {
      console.error('Error saving PO edits', err);
      toast.error('Error al guardar cambios');
    }
  };

  // Partial receive modal state
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [receiveMap, setReceiveMap] = useState({});
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [audits, setAudits] = useState([]);

  const fetchAudits = async (poId) => {
    try {
      const resp = await axios.get(`/purchase-orders/${poId}/audits`);
      setAudits(resp.data.audits || []);
      setShowAuditModal(true);
    } catch (err) {
      console.error('Error fetching audits', err);
      toast.error('No se pudieron cargar auditorías');
    }
  };

  const openReceiveModal = () => {
    if (!selectedPo) return;
    const map = {};
    (selectedPo.items || []).forEach(it => {
      const remaining = (it.quantity || 0) - (it.receivedQuantity || 0);
      map[it.product?._id || it.product || it.productId || it._id] = Math.max(0, remaining);
    });
    setReceiveMap(map);
    setShowReceiveModal(true);
  };

  const changeReceiveQty = (key, val) => {
    setReceiveMap(m => ({ ...m, [key]: Number(val) }));
  };

  const submitPartialReceive = async () => {
    try {
      const items = Object.keys(receiveMap).map(k => ({ productId: k, quantity: Number(receiveMap[k] || 0) }));
      const toSend = items.filter(i => Number(i.quantity) > 0);
      if (toSend.length === 0) { toast.error('Ingrese cantidades a recibir'); return; }
      await axios.post(`/purchase-orders/${selectedPo._id}/receive`, { receivedItems: toSend });
      toast.success('Recepción parcial procesada');
      setShowReceiveModal(false);
      fetchPOs();
      setSelectedPo(null);
    } catch (err) {
      console.error('Error submitting partial receive', err);
      toast.error('Error en recepción parcial');
    }
  };

  const handleReceive = async (id) => {
    try {
      const confirmed = await useUiStore.getState().openConfirm({ title: 'Recibir orden', message: '¿Confirmar recepción de esta orden y actualizar stock?' });
      if (!confirmed) return;
      await axios.post(`/purchase-orders/${id}/receive`);
      toast.success('Orden recibida y stock actualizado');
      fetchPOs();
      setSelectedPo(null);
    } catch (err) {
      console.error('Error receiving PO', err);
      toast.error('Error al recibir la orden');
    }
  };

  useEffect(() => {
    fetchPOs();
  }, []);

  useEffect(() => {
    if (!editing) return;
    if (!productSearchQuery) { setProductSearchResults([]); return; }
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        setProductSearchLoading(true);
        const resp = await axios.get(`/products/search?q=${encodeURIComponent(productSearchQuery)}`);
        setProductSearchResults(resp.data.products || []);
      } catch (err) {
        console.error('Error searching products', err);
        setProductSearchResults([]);
      } finally {
        setProductSearchLoading(false);
      }
    }, 350);
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [productSearchQuery, editing]);

  useEffect(() => {
    fetchPOs();
  }, [statusFilter, page]);

  return (
    <Layout>
      <div className="space-y-6">
        <Card>
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold">Órdenes de Compra</h3>
            <div className="flex items-center gap-2">
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="border rounded p-2">
                  <option value="">Todos</option>
                  <option value="DRAFT">Borrador</option>
                  <option value="OPEN">Abierto</option>
                  <option value="RECEIVED">Recibido</option>
                  <option value="CANCELLED">Cancelado</option>
                </select>
                <Button onClick={() => { setPage(1); fetchPOs(); }} variant="secondary">Refrescar</Button>
            </div>
          </div>

          <div className="mt-4">
            {loading ? (
              <p>Cargando...</p>
            ) : pos.length === 0 ? (
              <p className="text-sm text-slate-500">No hay órdenes de compra.</p>
            ) : (
              <div className="space-y-2">
                {pos.map(po => (
                  <div key={po._id} className="p-3 bg-white border rounded flex justify-between items-center">
                    <div>
                      <div className="font-medium">{po.supplier?.name || 'Sin proveedor'}</div>
                      <div className="text-sm text-slate-500">Items: {po.items?.length || 0} • Total: {po.total || 0}</div>
                      <div className="mb-4">
                        <div className="flex items-center gap-2">
                          <Button onClick={() => handleView(po._id)} variant="secondary">Ver</Button>
                          {po.status !== 'RECEIVED' && (
                            <Button onClick={() => handleReceive(po._id)}>Recibir</Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-slate-500">Página {page} / {pages}</div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>Anterior</Button>
              <Button variant="secondary" onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page >= pages}>Siguiente</Button>
            </div>
          </div>
        </Card>

        {selectedPo && (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold">Orden: {selectedPo._id}</h4>
              <div className="text-sm text-slate-500">Proveedor: {selectedPo.supplier?.name}</div>
            </div>

            {!editing ? (
              <>
                <div className="space-y-2">
                  {selectedPo.items.map(it => (
                      <div key={it._id || it.product} className="flex justify-between items-center p-2 border rounded">
                        <div>
                          <div className="font-medium">{it.name}</div>
                          <div className="text-sm text-slate-500">SKU: {it.sku}</div>
                        </div>
                        <div className="text-right">
                          <div>Qty: {it.quantity} {it.receivedQuantity ? <>• Recibido: {it.receivedQuantity}</> : null}</div>
                          <div>UnitCost: {it.unitCost}</div>
                          <div className="text-sm text-slate-500">Subtotal: {(Number(it.quantity || 0) * Number(it.unitCost || 0)).toLocaleString()}</div>
                        </div>
                      </div>
                  ))}
                </div>

                <div className="mt-4 flex justify-end gap-2">
                  {selectedPo.status !== 'RECEIVED' && (
                    <Button onClick={() => handleReceive(selectedPo._id)}>Marcar como recibida</Button>
                  )}
                  {selectedPo.status !== 'RECEIVED' && (
                    <Button variant="secondary" onClick={startEdit}>Editar</Button>
                  )}
                  {selectedPo.status !== 'RECEIVED' && (
                    <Button variant="secondary" onClick={openReceiveModal}>Recepción parcial</Button>
                  )}
                  <Button variant="secondary" onClick={() => fetchAudits(selectedPo._id)}>Ver auditoría</Button>
                  <Button onClick={() => setSelectedPo(null)} variant="secondary">Cerrar</Button>
                </div>
              </>
            ) : (
              <>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">Agregar producto</label>
                  <div className="flex items-center gap-2">
                    <input type="text" placeholder="Buscar por nombre o SKU" value={productSearchQuery} onChange={(e) => setProductSearchQuery(e.target.value)} className="border rounded p-2 flex-1" />
                    <div>
                      <Button variant="secondary" onClick={() => setProductSearchQuery('')}>Limpiar</Button>
                    </div>
                  </div>
                  <div className="mt-2">
                    {productSearchLoading ? (
                      <div className="text-sm text-slate-500">Buscando...</div>
                    ) : productSearchResults.length > 0 ? (
                      <div className="bg-white border rounded max-h-48 overflow-auto">
                        {productSearchResults.map(p => (
                          <div key={p._id} className="p-2 flex items-center justify-between hover:bg-slate-50">
                            <div>
                              <div className="font-medium">{p.name}</div>
                              <div className="text-sm text-slate-500">SKU: {p.sku} • Stock: {p.stock}</div>
                            </div>
                            <div>
                              <Button onClick={() => {
                                // add product to editablePo
                                setEditablePo(po => {
                                  const exists = po.items.find(it => (it.product || it.productId || it.product) === p._id || it.sku === p.sku);
                                  if (exists) {
                                    return { ...po, items: po.items.map(it => it.sku === p.sku || (it.product || it.productId || it.product) === p._id ? { ...it, quantity: Number(it.quantity || 0) + 1 } : it) };
                                  }
                                  const newItem = { product: p._id, productId: p._id, sku: p.sku, name: p.name, quantity: 1, unitCost: p.cost || 0 };
                                  return { ...po, items: [...po.items, newItem] };
                                });
                                setProductSearchQuery('');
                                setProductSearchResults([]);
                              }}>Agregar</Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : productSearchQuery ? (
                      <div className="text-sm text-slate-500">No se encontraron productos.</div>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2">
                  {editablePo.items.map((it, idx) => (
                    <div key={it._id || it.product} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex-1">
                        <div className="font-medium">{it.name}</div>
                        <div className="text-sm text-slate-500">SKU: {it.sku}</div>
                      </div>
                      <div className="w-28">
                        <input type="number" value={it.quantity} onChange={(e) => updateEditableLine(idx, { quantity: Number(e.target.value) })} className="w-full border rounded p-1" />
                      </div>
                      <div className="w-32">
                        <input type="number" value={it.unitCost} onChange={(e) => updateEditableLine(idx, { unitCost: Number(e.target.value) })} className="w-full border rounded p-1" />
                      </div>
                      <div>
                        <Button variant="danger" onClick={() => removeEditableLine(idx)}>Eliminar</Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 text-right">
                  <div className="text-sm text-slate-600">Total (editable): <strong>{calculateEditableTotal(editablePo).toLocaleString()}</strong></div>
                </div>

                <div className="mt-4 flex justify-end gap-2">
                  <Button variant="secondary" onClick={cancelEdit}>Cancelar</Button>
                  <Button onClick={saveEdits}>Guardar cambios</Button>
                </div>
              </>
            )}
          </Card>
        )}
        {/* Partial receive modal */}
        {showReceiveModal && selectedPo && (
          <div>
            <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setShowReceiveModal(false)} />
            <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
              <div className="w-full max-w-2xl bg-white rounded shadow-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold">Recepción parcial - {selectedPo._id}</h3>
                  <button onClick={() => setShowReceiveModal(false)} className="text-slate-500">Cerrar</button>
                </div>
                <div className="max-h-72 overflow-auto border rounded">
                  {(selectedPo.items || []).map(it => {
                    const key = it.product?._id || it.product || it.productId || it._id;
                    const remaining = (it.quantity || 0) - (it.receivedQuantity || 0);
                    return (
                      <div key={key} className="flex items-center justify-between p-3 border-b">
                        <div>
                          <div className="font-medium">{it.name}</div>
                          <div className="text-sm text-slate-500">SKU: {it.sku}</div>
                        </div>
                        <div className="w-36">
                          <input type="number" min="0" max={remaining} value={receiveMap[key] || 0} onChange={(e) => changeReceiveQty(key, e.target.value)} className="w-full border rounded p-1" />
                          <div className="text-xs text-slate-400">Pendiente: {remaining}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <Button variant="secondary" onClick={() => setShowReceiveModal(false)}>Cancelar</Button>
                  <Button onClick={submitPartialReceive}>Procesar recepción</Button>
                </div>
              </div>
            </div>
          </div>
        )}
        {showAuditModal && (
          <Modal isOpen={showAuditModal} onClose={() => setShowAuditModal(false)} title={`Auditoría PO ${selectedPo?._id || ''}`}>
            <div className="space-y-3">
              {audits.length === 0 ? (
                <p className="text-sm text-slate-500">No hay registros de auditoría.</p>
              ) : (
                <div className="max-h-80 overflow-auto">
                  {audits.map(a => (
                    <div key={a._id} className="p-3 border-b">
                      <div className="text-sm text-slate-600">{new Date(a.createdAt).toLocaleString()}</div>
                      <div className="font-medium">{a.action} por {a.user?.name || 'Sistema'}</div>
                      <div className="text-xs text-slate-500 mt-1">Cambios: {a.changes?.length || 0}</div>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end mt-3">
                <Button variant="secondary" onClick={() => setShowAuditModal(false)}>Cerrar</Button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </Layout>
  );
}

