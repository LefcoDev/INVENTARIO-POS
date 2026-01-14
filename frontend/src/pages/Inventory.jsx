import { useState, useEffect, useRef } from 'react';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Modal from '../components/common/Modal';
import BarcodeScanner from '../components/common/BarcodeScanner';
import { useSocket } from '../context/SocketProvider';
import useAuthStore from '../store/authStore';
import Barcode from 'react-barcode';
import { Plus, Search, Edit, Trash2, AlertCircle, CheckCircle, Shuffle, Tag, Barcode as BarcodeIcon, Printer, Camera, Upload, Download, FileText, History, Image as ImageIcon, X } from 'lucide-react';
import { formatCLP } from '../utils/formatters';
import axios from '../api/axios';
import toast from 'react-hot-toast';

export default function Inventory() {
  const { socket, connected } = useSocket();
  const { user } = useAuthStore();
  const isAdminOrSuper = user?.role === 'admin' || user?.role === 'superadmin';
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showCategoryListModal, setShowCategoryListModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraDevices, setCameraDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importResults, setImportResults] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [showMovementsModal, setShowMovementsModal] = useState(false);
  const [selectedProductForMovements, setSelectedProductForMovements] = useState(null);
  const [stockMovements, setStockMovements] = useState([]);
  const [loadingMovements, setLoadingMovements] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [selectedProductForBarcode, setSelectedProductForBarcode] = useState(null);
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });
  const [editingProduct, setEditingProduct] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImageUrl, setSelectedImageUrl] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode: '',
    altBarcodes: [],
    category: '',
    price: '',
    cost: '',
    stock: '',
    minStock: 5,
    stockAdjustment: ''
  });

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    // Solo cargar sugerencias de compra y proveedores si el usuario está cargado Y es admin o superadmin
    if (user && isAdminOrSuper) {
      fetchPoSuggestions();
      fetchSuppliers();
    }
  }, [search, category, location, user, isAdminOrSuper]);

  // Listener para eventos de socket en tiempo real
  useEffect(() => {
    const handleProductCreated = (event) => {
      console.log('Socket: Producto creado recibido', event.detail);
      fetchProducts(); // Recargar productos
    };

    const handleProductUpdated = (event) => {
      console.log('Socket: Producto actualizado recibido', event.detail);
      fetchProducts(); // Recargar productos
    };

    const handleProductDeleted = (event) => {
      console.log('Socket: Producto eliminado recibido', event.detail);
      fetchProducts(); // Recargar productos
    };

    const handleStockUpdated = (event) => {
      console.log('Socket: Stock actualizado recibido', event.detail);
      fetchProducts(); // Recargar productos
    };

    const handleCategoryCreated = (event) => {
      console.log('Socket: Categoría creada recibida', event.detail);
      fetchCategories(); // Recargar categorías
    };

    const handleCategoryUpdated = (event) => {
      console.log('Socket: Categoría actualizada recibida', event.detail);
      fetchCategories(); // Recargar categorías
    };

    const handleCategoryDeleted = (event) => {
      console.log('Socket: Categoría eliminada recibida', event.detail);
      fetchCategories(); // Recargar categorías
    };

    window.addEventListener('product:created', handleProductCreated);
    window.addEventListener('product:updated', handleProductUpdated);
    window.addEventListener('product:deleted', handleProductDeleted);
    window.addEventListener('stock:updated', handleStockUpdated);
    window.addEventListener('category:created', handleCategoryCreated);
    window.addEventListener('category:updated', handleCategoryUpdated);
    window.addEventListener('category:deleted', handleCategoryDeleted);

    return () => {
      window.removeEventListener('product:created', handleProductCreated);
      window.removeEventListener('product:updated', handleProductUpdated);
      window.removeEventListener('product:deleted', handleProductDeleted);
      window.removeEventListener('stock:updated', handleStockUpdated);
      window.removeEventListener('category:created', handleCategoryCreated);
      window.removeEventListener('category:updated', handleCategoryUpdated);
      window.removeEventListener('category:deleted', handleCategoryDeleted);
    };
  }, []);

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (category) params.append('category', category);
      if (location) params.append('location', location);
      
      const response = await axios.get(`/products?${params}`);
      setProducts(response.data.products);
    } catch (error) {
      toast.error('Error al cargar productos');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get('/categories');
      setCategories(response.data.categories);
    } catch (error) {
      console.error('Error al cargar categorías');
    }
  };

  // Generar SKU aleatorio alfanumérico
  const generateSKU = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let sku = '';
    for (let i = 0; i < 10; i++) {
      sku += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData({ ...formData, sku });
    toast.success('SKU generado');
  };

  // Detectar el tipo de código de barras
  const detectBarcodeType = (code) => {
    const cleaned = code.replace(/[^0-9]/g, '');
    const length = cleaned.length;
    
    // EAN-13 (más común en el mundo)
    if (length === 13) return { type: 'EAN-13', code: cleaned, priority: 1, searchable: true };
    
    // UPC-A (común en USA)
    if (length === 12) return { type: 'UPC-12', code: cleaned, priority: 2, searchable: true };
    
    // EAN-8 (versión corta)
    if (length === 8) return { type: 'EAN-8', code: cleaned, priority: 3, searchable: true };
    
    // Serial Number (letras y números, generalmente más largo)
    if (code.match(/[A-Z]/i) || length > 15) return { type: 'Serial/SKU', code, priority: 9, searchable: false };
    
    // Otros códigos numéricos
    if (length >= 6 && length <= 14) return { type: 'Code-' + length, code: cleaned, priority: 5, searchable: true };
    
    return { type: 'Unknown', code, priority: 10, searchable: false };
  };

  const handleScanSKU = async (barcode) => {
    // Normalize scanned code to match POS normalization and avoid duplicates
    const normalized = String(barcode || '').trim().replace(/\s+/g, '').replace(/[^\x20-\x7E]/g, '');
    
    // Detectar tipo de código
    const barcodeInfo = detectBarcodeType(normalized);
    console.log('📊 Código detectado:', barcodeInfo);
    
    // Buscar información del producto si es un código válido para búsqueda
    if (barcodeInfo.searchable && !editingProduct) {
      await searchProductInfo(barcodeInfo.code);
    } else if (!barcodeInfo.searchable) {
      console.log('ℹ️ Código tipo', barcodeInfo.type, '- No se buscará información (probablemente es un S/N)');
      toast.info(`Código ${barcodeInfo.type} escaneado. Ingresa el nombre manualmente.`, { duration: 3000 });
    }
    
    setFormData(fd => {
      const existing = Array.isArray(fd.altBarcodes) ? fd.altBarcodes : [];
      const nextAlt = [...existing];
      if (normalized && !nextAlt.includes(normalized)) nextAlt.push(normalized);
      
      // Si ya hay un barcode y este es mejor (EAN/UPC), usarlo como principal
      const currentInfo = fd.barcode ? detectBarcodeType(fd.barcode) : { priority: 10 };
      const useAsMain = !fd.barcode || barcodeInfo.priority < currentInfo.priority;
      
      return { 
        ...fd, 
        barcode: useAsMain ? normalized : fd.barcode,
        sku: fd.sku || normalized, 
        altBarcodes: nextAlt 
      };
    });
    setShowScannerModal(false);
    toast.success(`Código ${barcodeInfo.type} escaneado`);
  };

  // Buscar información del producto por código de barras
  const searchProductInfo = async (barcode) => {
    let toastId = null;
    try {
      console.log('🔍 Buscando producto con código:', barcode);
      toastId = toast.loading('🔍 Buscando producto en bases de datos...', { 
        duration: 10000 // Auto-desaparecer después de 10 segundos si no se actualiza
      });

      // Llamar al backend que hará la búsqueda (evita problemas de CORS)
      const response = await axios.get(`/products/barcode-lookup/${barcode}`);
      const data = response.data;

      if (data.found && data.name) {
        const updates = { name: data.name };
        
        // Si hay imagen, descargarla automáticamente
        if (data.imageUrl) {
          try {
            toast.loading('📥 Descargando imagen del producto...', { 
              id: toastId,
              duration: 10000
            });
            const imageResponse = await axios.post('/products/download-image', {
              imageUrl: data.imageUrl
            });
            
            if (imageResponse.data.success && imageResponse.data.imagePath) {
              updates.image = imageResponse.data.imagePath;
              // Mostrar preview de la imagen descargada
              const baseURL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
              // imagePath ya viene con / al inicio (ej: /uploads/products/...)
              setImagePreview(`${baseURL}${imageResponse.data.imagePath}`);
              console.log('📸 Imagen descargada y preview actualizado:', imageResponse.data.imagePath);
            }
          } catch (imageError) {
            console.log('⚠️ No se pudo descargar la imagen:', imageError);
            // Continuar aunque falle la imagen
          }
        }
        
        setFormData(fd => ({ ...fd, ...updates }));
        toast.success(`✅ Producto encontrado: ${data.name}`, { id: toastId, duration: 3000 });
        console.log('✅ Producto encontrado desde', data.source, ':', data.name);
      } else {
        // Limpiar el campo de nombre cuando no se encuentra
        setFormData(fd => ({ ...fd, name: '' }));
        toast.error('❌ Producto no encontrado. Ingresa el nombre manualmente.', { 
          id: toastId,
          duration: 4000 
        });
        console.log('ℹ️ Producto no encontrado en las bases de datos');
      }
    } catch (error) {
      // Limpiar el campo de nombre en caso de error
      setFormData(fd => ({ ...fd, name: '' }));
      toast.error('❌ Error al buscar producto. Ingresa el nombre manualmente.', { 
        id: toastId,
        duration: 4000 
      });
      console.error('Error al buscar información del producto:', error);
    }
  };

  // Crear o editar categoría
  const handleCreateCategory = async () => {
    if (!newCategory.name.trim()) {
      toast.error('El nombre de la categoría es obligatorio');
      return;
    }

    try {
      if (editingCategory) {
        await axios.put(`/categories/${editingCategory._id}`, newCategory);
        toast.success('Categoría actualizada exitosamente');
      } else {
        await axios.post('/categories', newCategory);
        toast.success('Categoría creada exitosamente');
      }
      setShowCategoryModal(false);
      setEditingCategory(null);
      setNewCategory({ name: '', description: '' });
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al crear categoría');
    }
  };

  const handleOpenModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        sku: product.sku,
        barcode: product.barcode || '',
        altBarcodes: product.altBarcodes || [],
        category: product.category,
        price: product.price,
        cost: product.cost,
        stock: product.stock,
        minStock: product.minStock,
        location: product.location || 'TIENDA',
        stockAdjustment: ''
      });
      const baseURL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
      // product.image ya viene con / al inicio (ej: /uploads/products/...)
      setImagePreview(product.image ? `${baseURL}${product.image}` : null);
    } else {
      setEditingProduct(null);
      // intentar restaurar borrador guardado
      try {
        const raw = localStorage.getItem('productDraft');
        if (raw) {
          const draft = JSON.parse(raw);
          setFormData({
            name: draft.name || '',
            sku: draft.sku || '',
            barcode: draft.barcode || '',
            altBarcodes: draft.altBarcodes || [],
            category: draft.category || '',
            price: draft.price || '',
            cost: draft.cost || '',
            stock: draft.stock || '',
            minStock: draft.minStock !== undefined ? draft.minStock : 5,
            location: draft.location || 'TIENDA',
            stockAdjustment: draft.stockAdjustment || ''
          });
        } else {
          setFormData({
            name: '',
            sku: '',
            barcode: '',
            altBarcodes: [],
            category: '',
            price: '',
            cost: '',
            stock: '',
            minStock: 5,
            location: 'TIENDA',
            stockAdjustment: ''
          });
        }
      } catch (err) {
        setFormData({
          name: '',
          sku: '',
          barcode: '',
          altBarcodes: [],
          category: '',
          price: '',
          cost: '',
          stock: '',
          minStock: 5,
          location: 'TIENDA',
          stockAdjustment: ''
        });
      }
      setImagePreview(null);
    }
    setImageFile(null);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    // si no está editando un producto, guardar borrador para continuar luego
    try {
      if (!editingProduct) {
        localStorage.setItem('productDraft', JSON.stringify(formData));
      }
    } catch (err) {
      console.warn('No se pudo guardar borrador', err.message);
    }
    setShowModal(false);
    // conservar formData para que el usuario pueda continuar al reabrir
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingProduct) {
        // Si hay ajuste de stock, usar el endpoint de ajuste
        if (formData.stockAdjustment && formData.stockAdjustment !== 0) {
          const newStock = editingProduct.stock + parseInt(formData.stockAdjustment);
          await axios.patch(`/products/${editingProduct._id}/stock`, {
            newStock: newStock,
            reason: 'Ajuste manual desde inventario'
          });
        }
        
        // Actualizar los demás datos del producto
        const updateData = { ...formData };
        delete updateData.stock; // No enviar stock en la actualización
        delete updateData.stockAdjustment; // Tampoco enviar el ajuste
        
        await axios.put(`/products/${editingProduct._id}`, updateData);
        
        // Si hay imagen nueva, subirla
        if (imageFile) {
          await handleImageUpload(editingProduct._id);
        }
        
        toast.success('Producto actualizado exitosamente');
        // limpiar borrador guardado
        try { localStorage.removeItem('productDraft'); } catch (e) {}
        
        // Disparar evento para actualizar notificaciones de stock
        window.dispatchEvent(new Event('stockUpdated'));
      } else {
        const response = await axios.post('/products', formData);
        const newProductId = response.data.product?._id;
        
        // Si hay imagen subida manualmente, subirla después de crear el producto
        if (imageFile && newProductId) {
          await handleImageUpload(newProductId);
        }
        // Si la imagen fue descargada automáticamente desde API, ya está guardada
        // No necesitamos hacer nada, el formData.image ya tiene la ruta
        
        toast.success('Producto creado exitosamente');
        // limpiar borrador guardado y resetear formulario
        try { localStorage.removeItem('productDraft'); } catch (e) {}
        
        // Resetear formulario después de crear exitosamente
        setFormData({
          name: '',
          sku: '',
          barcode: '',
          altBarcodes: [],
          category: '',
          price: '',
          cost: '',
          stock: '',
          minStock: 5,
          location: 'TIENDA',
          stockAdjustment: ''
        });
        setImagePreview(null);
        
        // Disparar evento para actualizar notificaciones de stock
        window.dispatchEvent(new Event('stockUpdated'));
      }
      
      handleCloseModal();
      await fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al guardar producto');
    }
  };

  // ------------------ Purchase Order suggestions UI helpers ------------------
  const [poSuggestions, setPoSuggestions] = useState([]);
  const [loadingPoSuggestions, setLoadingPoSuggestions] = useState(false);
  const [creatingPo, setCreatingPo] = useState(false);
  const [suppliers, setSuppliers] = useState([]);

  const fetchSuppliers = async () => {
    // Solo admin y superadmin pueden acceder a proveedores
    if (!isAdminOrSuper) return;
    
    try {
      const resp = await axios.get('/suppliers');
      // API may return { suppliers: [...] } or direct array
      setSuppliers(resp.data.suppliers || resp.data || []);
    } catch (err) {
      console.error('Error fetching suppliers', err);
    }
  };

  // PO create modal state
  const [showPoModal, setShowPoModal] = useState(false);
  const [poDraftItems, setPoDraftItems] = useState([]);
  const [selectedSupplierForPo, setSelectedSupplierForPo] = useState('');

  const openPoModalFromSuggestions = () => {
    // Initialize draft items from suggestions, prefill unitCost from loaded products when available
    const items = poSuggestions.map(s => {
      const prod = products.find(p => String(p._id) === String(s.productId));
      return {
        productId: s.productId,
        sku: s.sku,
        name: s.name,
        quantity: s.suggestedQty,
        unitCost: prod ? (prod.cost || 0) : 0
      };
    });
    setPoDraftItems(items);
    setShowPoModal(true);
  };

  const updateDraftItem = (index, changes) => {
    setPoDraftItems(items => items.map((it, i) => i === index ? { ...it, ...changes } : it));
  };

  const handleCreatePoFromDraft = async () => {
    try {
      if (!selectedSupplierForPo) { toast.error('Selecciona un proveedor'); return; }
      if (!poDraftItems.length) { toast.error('No hay ítems en la PO'); return; }
      // Validate quantities and unit costs
      for (const it of poDraftItems) {
        if (!it.quantity || Number(it.quantity) <= 0) {
          toast.error('Todas las cantidades deben ser mayores que 0');
          return;
        }
        if (it.unitCost === undefined || isNaN(Number(it.unitCost)) || Number(it.unitCost) < 0) {
          toast.error('Unit cost inválido en alguna línea');
          return;
        }
      }
      setCreatingPo(true);
      const items = poDraftItems.map(it => ({ productId: it.productId, quantity: Number(it.quantity || 0), unitCost: Number(it.unitCost || 0) }));
      const resp = await axios.post('/purchase-orders', { supplierId: selectedSupplierForPo, items, notes: 'Generado desde sugerencias' });
      toast.success('Orden de compra creada (borrador)');
      setShowPoModal(false);
      fetchPoSuggestions();
    } catch (err) {
      console.error('Error creating PO', err);
      toast.error('Error creando orden de compra');
    } finally {
      setCreatingPo(false);
    }
  };

  const poDraftTotal = poDraftItems.reduce((acc, it) => acc + (Number(it.quantity || 0) * Number(it.unitCost || 0)), 0);

  const fetchPoSuggestions = async () => {
    // Solo admin y superadmin pueden acceder a sugerencias de órdenes de compra
    if (!isAdminOrSuper) return;
    
    try {
      setLoadingPoSuggestions(true);
      const resp = await axios.get('/purchase-orders/suggestions');
      setPoSuggestions(resp.data.suggestions || []);
    } catch (err) {
      console.error('Error fetching PO suggestions', err);
      // No mostrar toast de error si es por permisos
      if (err.response?.status !== 403) {
        toast.error('No se pudieron obtener sugerencias de compra');
      }
    } finally {
      setLoadingPoSuggestions(false);
    }
  };

  const handleCreatePoFromSuggestion = async (supplierId) => {
    try {
      if (!supplierId) {
        toast.error('Selecciona un proveedor');
        return;
      }
      if (!poSuggestions.length) {
        toast.error('No hay sugerencias para crear PO');
        return;
      }
      setCreatingPo(true);
      const items = poSuggestions.map(s => ({ productId: s.productId, quantity: s.suggestedQty }));
      const resp = await axios.post('/purchase-orders', { supplierId, items });
      toast.success('Orden de compra creada (borrador)');
      // Optionally refresh suggestions/products
      fetchPoSuggestions();
    } catch (err) {
      console.error('Error creating PO', err);
      toast.error('Error creando orden de compra');
    } finally {
      setCreatingPo(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    setProductToDelete(product);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!productToDelete) return;

    try {
      await axios.delete(`/products/${productToDelete._id}`);
      toast.success('Producto eliminado exitosamente');
      fetchProducts();
      
      // Disparar evento para actualizar notificaciones de stock
      window.dispatchEvent(new Event('stockUpdated'));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al eliminar producto');
    } finally {
      setShowDeleteModal(false);
      setProductToDelete(null);
    }
  };

  // Manejar imagen
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        toast.error('Solo se permiten imágenes (JPEG, JPG, PNG, GIF, WEBP)');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        toast.error('La imagen no debe superar 5MB');
        return;
      }
      
      setImageFile(file);
      
      // Generar preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageUpload = async (productId) => {
    if (!imageFile) return;
    
    setUploadingImage(true);
    try {
      const imageFormData = new FormData();
      imageFormData.append('image', imageFile);
      
      await axios.post(`/products/${productId}/image`, imageFormData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
    } catch (error) {
      toast.error('Error al subir imagen');
      throw error;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDeleteImage = async (productId) => {
    try {
      await axios.delete(`/products/${productId}/image`);
      setImagePreview(null);
      setImageFile(null);
      toast.success('Imagen eliminada');
      fetchProducts();
    } catch (error) {
      toast.error('Error al eliminar imagen');
    }
  };

  const handleOpenImageModal = (imageUrl) => {
    setSelectedImageUrl(imageUrl);
    setShowImageModal(true);
  };

  const handleCloseImageModal = () => {
    setShowImageModal(false);
    setSelectedImageUrl(null);
  };

  const closeCamera = () => {
    setShowCameraModal(false);
    try {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    } catch (e) {
      // ignore
    }
  };

  const openCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast.error('getUserMedia no está disponible en este navegador');
      return;
    }

    try {
      // Enumerar dispositivos y preferir cámara trasera si existe
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((d) => d.kind === 'videoinput');
      setCameraDevices(videoDevices);

      // Seleccionar dispositivo por defecto:
      // 1) Si hay etiqueta con 'back' o 'rear' usarla (móvil)
      // 2) Usar selectedDeviceId si ya seleccionado
      // 3) Usar first device
      let deviceIdToUse = '';
      if (selectedDeviceId) {
        deviceIdToUse = selectedDeviceId;
      } else {
        const rear = videoDevices.find((d) => /back|rear|environment/i.test(d.label));
        deviceIdToUse = rear ? rear.deviceId : (videoDevices[0] && videoDevices[0].deviceId) || '';
        setSelectedDeviceId(deviceIdToUse);
      }

      // Abrir stream con deviceId si disponible, sino intentar facingMode
      let stream = null;
      if (deviceIdToUse) {
        stream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: deviceIdToUse } } });
      } else {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        } catch (e) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        }
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setShowCameraModal(true);
    } catch (err) {
      console.error('openCamera error', err);
      toast.error('No se pudo acceder a la cámara. Revisa permisos o dispositivo.');
    }
  };

  const takePhoto = async () => {
    try {
      if (!videoRef.current) return;
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
      if (!blob) {
        toast.error('No se pudo capturar la imagen');
        return;
      }
      const file = new File([blob], `capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
      setImageFile(file);
      setImagePreview(URL.createObjectURL(blob));
      closeCamera();
    } catch (err) {
      toast.error('Error al capturar imagen');
    }
  };

  const handleOpenCategoryList = () => {
    setShowCategoryListModal(true);
  };

  const handleEditCategory = (category) => {
    setEditingCategory(category);
    setNewCategory({ name: category.name, description: category.description || '' });
    setShowCategoryListModal(false);
    setShowCategoryModal(true);
  };

  const handleDeleteCategory = async (categoryId) => {
    if (!window.confirm('¿Estás seguro de eliminar esta categoría? Los productos asociados no se eliminarán.')) {
      return;
    }

    try {
      await axios.delete(`/categories/${categoryId}`);
      toast.success('Categoría eliminada exitosamente');
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al eliminar categoría');
    }
  };

  // Descargar plantilla Excel
  const handleDownloadTemplate = async () => {
    try {
      const response = await axios.get('/products/template', {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'plantilla_productos.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Plantilla descargada');
    } catch (error) {
      toast.error('Error al descargar plantilla');
    }
  };

  // Manejar selección de archivo
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
      if (!validTypes.includes(file.type)) {
        toast.error('Solo se permiten archivos Excel (.xlsx, .xls)');
        return;
      }
      setImportFile(file);
    }
  };

  // Importar productos
  const handleImport = async () => {
    if (!importFile) {
      toast.error('Selecciona un archivo primero');
      return;
    }

    setIsImporting(true);
    const formData = new FormData();
    formData.append('file', importFile);

    try {
      const response = await axios.post('/products/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setImportResults(response.data);
      
      if (response.data.imported > 0) {
        toast.success(`${response.data.imported} productos importados exitosamente`);
        fetchProducts();
        window.dispatchEvent(new Event('stockUpdated'));
      }
      
      if (response.data.errors.length > 0) {
        toast.error(`${response.data.errors.length} productos con errores`);
      }
      
      if (response.data.duplicates.length > 0) {
        toast.error(`${response.data.duplicates.length} productos duplicados omitidos`);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al importar productos');
    } finally {
      setIsImporting(false);
    }
  };

  // Exportar productos
  const handleExport = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (category) params.append('category', category);
      
      const response = await axios.get(`/products/export?${params}`, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const fileName = `inventario_${new Date().toISOString().split('T')[0]}.xlsx`;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Inventario exportado exitosamente');
    } catch (error) {
      toast.error('Error al exportar inventario');
    }
  };

  // Cerrar modal de importación
  const handleCloseImportModal = () => {
    setShowImportModal(false);
    setImportFile(null);
    setImportResults(null);
  };

  // Obtener historial de movimientos
  const handleOpenMovements = async (product) => {
    setSelectedProductForMovements(product);
    setShowMovementsModal(true);
    setLoadingMovements(true);
    
    try {
      const response = await axios.get(`/products/${product._id}/movements`);
      setStockMovements(response.data.movements);
    } catch (error) {
      toast.error('Error al cargar historial de movimientos');
      setStockMovements([]);
    } finally {
      setLoadingMovements(false);
    }
  };

  // Cerrar modal de movimientos
  const handleCloseMovements = () => {
    setShowMovementsModal(false);
    setSelectedProductForMovements(null);
    setStockMovements([]);
  };

  // Formatear tipo de movimiento
  const getMovementType = (type) => {
    const types = {
      'ENTRADA': { label: 'Entrada', color: 'text-green-700 bg-green-100' },
      'SALIDA': { label: 'Salida', color: 'text-red-700 bg-red-100' },
      'AJUSTE': { label: 'Ajuste', color: 'text-blue-700 bg-blue-100' },
      'VENTA': { label: 'Venta', color: 'text-purple-700 bg-purple-100' },
      'DEVOLUCION': { label: 'Devolución', color: 'text-yellow-700 bg-yellow-100' },
      'INICIAL': { label: 'Inicial', color: 'text-slate-700 bg-slate-100' },
      'TRANSFERENCIA': { label: 'Transferencia', color: 'text-orange-700 bg-orange-100' },
    };
    return types[type] || { label: type, color: 'text-slate-700 bg-slate-100' };
  };

  const getStockStatus = (product) => {
    if (product.stock === 0) {
      return { color: 'text-danger', icon: AlertCircle, label: 'AGOTADO' };
    } else if (product.stock <= product.minStock) {
      return { color: 'text-warning', icon: AlertCircle, label: 'Bajo' };
    } else {
      return { color: 'text-success', icon: CheckCircle, label: 'Normal' };
    }
  };

  const handleOpenBarcodeModal = (product) => {
    setSelectedProductForBarcode(product);
    setShowBarcodeModal(true);
  };

/*  const handlePrintBarcode = () => {
    const printContent = document.getElementById('barcode-for-print');
    const windowPrint = window.open('', '', 'width=800,height=600');
    
    windowPrint.document.write('<html><head><title>Etiqueta - ' + selectedProductForBarcode.name + '</title>');
    windowPrint.document.write('<style>body { text-align: center; padding: 20px; font-family: Arial; } h2 { margin: 10px 0; } .price { font-size: 24px; font-weight: bold; margin-top: 10px; }</style>');
    windowPrint.document.write('</head><body>');
    windowPrint.document.write('<h2>' + selectedProductForBarcode.name + '</h2>');
    windowPrint.document.write(printContent.innerHTML);
    windowPrint.document.write('<div class="price">' + formatCLP(selectedProductForBarcode.price) + '</div>');
    windowPrint.document.write('</body></html>');
    
    windowPrint.document.close();
    windowPrint.focus();
    
    setTimeout(() => {
      windowPrint.print();
      windowPrint.close();
    }, 250);
  };*/

  const handlePrintBarcode = () => {
    const printWindow = window.open('', '', 'width=400,height=300');
    const barcodeElement = document.getElementById('barcode-for-print');
    
    if (barcodeElement && printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Etiqueta - ${selectedProductForBarcode.name}</title>
            <style>
              body { 
                font-family: Arial, sans-serif; 
                padding: 20px;
                text-align: center;
              }
              .product-name {
                font-weight: bold;
                font-size: 14px;
                margin-bottom: 10px;
              }
              .product-price {
                font-size: 18px;
                font-weight: bold;
                margin-top: 10px;
              }
              .barcode-container {
                margin: 10px 0;
              }
            </style>
          </head>
          <body>
            <div class="product-name">${selectedProductForBarcode.name}</div>
            <div class="barcode-container">${barcodeElement.innerHTML}</div>
            <div class="product-price">${formatCLP(selectedProductForBarcode.price)}</div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-64">
          <p>Cargando...</p>
        </div>

        <Card className="mt-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-semibold">Sugerencias de Reorden</h4>
            <div className="flex items-center gap-2">
              <select id="supplier-select" className="rounded-md border p-2">
                <option value="">Seleccionar proveedor</option>
                {suppliers.map(s => (
                  <option key={s._id || s.id} value={s._id || s.id}>{s.name || s.businessName || s.name}</option>
                ))}
              </select>
              <Button onClick={() => fetchPoSuggestions()} variant="secondary">Refrescar</Button>
              <Button onClick={() => openPoModalFromSuggestions()} variant="primary">Editar y crear PO</Button>
            </div>
          </div>

          {loadingPoSuggestions ? (
            <p>Cargando sugerencias...</p>
          ) : poSuggestions.length === 0 ? (
            <p className="text-sm text-slate-500">No hay sugerencias actuales.</p>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              {poSuggestions.map(s => (
                <div key={s.productId} className="p-2 bg-white border rounded flex items-center justify-between">
                  <div>
                    <div className="font-medium">{s.name} <span className="text-xs text-slate-500">({s.sku})</span></div>
                    <div className="text-sm text-slate-500">Stock actual: {s.currentStock} • Min: {s.minStock}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm">Sugerido: <strong>{s.suggestedQty}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* PO Create Modal */}
        <Modal isOpen={showPoModal} onClose={() => setShowPoModal(false)} title="Crear Orden desde Sugerencias">
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Proveedor</label>
              <select value={selectedSupplierForPo} onChange={(e) => setSelectedSupplierForPo(e.target.value)} className="w-full border rounded p-2 mt-1">
                <option value="">Seleccionar proveedor</option>
                {suppliers.map(s => (
                  <option key={s._id || s.id} value={s._id || s.id}>{s.name || s.businessName}</option>
                ))}
              </select>
            </div>

            <div className="max-h-64 overflow-y-auto">
              {poDraftItems.map((it, idx) => (
                <div key={it.productId} className="flex items-center gap-3 p-2 border-b">
                  <div className="flex-1">
                    <div className="font-medium">{it.name}</div>
                    <div className="text-xs text-slate-500">{it.sku}</div>
                  </div>
                  <div className="w-28">
                    <input type="number" value={it.quantity} onChange={(e) => updateDraftItem(idx, { quantity: e.target.value })} className="w-full border rounded p-1" />
                  </div>
                  <div className="w-32">
                    <input type="number" value={it.unitCost} onChange={(e) => updateDraftItem(idx, { unitCost: e.target.value })} className="w-full border rounded p-1" />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-2 text-right">
              <div className="text-sm text-slate-600">Total (estimado): <strong>{poDraftTotal.toLocaleString()}</strong></div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowPoModal(false)}>Cancelar</Button>
              <Button onClick={handleCreatePoFromDraft} disabled={creatingPo}>{creatingPo ? 'Creando...' : 'Crear PO'}</Button>
            </div>
          </div>
        </Modal>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Inventario</h1>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={handleDownloadTemplate}>
              <FileText size={20} className="mr-2" />
              Plantilla
            </Button>
            <Button variant="secondary" onClick={() => setShowImportModal(true)}>
              <Upload size={20} className="mr-2" />
              Importar
            </Button>
            <Button variant="secondary" onClick={handleExport}>
              <Download size={20} className="mr-2" />
              Exportar
            </Button>
            <Button variant="secondary" onClick={handleOpenCategoryList}>
              <Tag size={20} className="mr-2" />
              Categorías
            </Button>
            <Button onClick={() => handleOpenModal()}>
              <Plus size={20} className="mr-2" />
              Producto
            </Button>
          </div>
        </div>

        {/* Filtros */}
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                placeholder="Buscar por nombre o SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
            </div>
            
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            >
              <option value="">Todas las categorías</option>
                altBarcodes: [],
              {categories.map((cat) => (
                <option key={cat._id} value={cat.name}>{cat.name}</option>
              ))}
            </select>

            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            >
              <option value="">Todas las ubicaciones</option>
              <option value="TIENDA">Tienda</option>
              <option value="BODEGA">Bodega</option>
            </select>
          </div>
        </Card>

        {/* Tabla de Productos */}
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Imagen</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">SKU</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Nombre</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Categoría</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Ubicación</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Precio</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase">Stock</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-8 text-center text-slate-500">
                      No se encontraron productos
                    </td>
                  </tr>
                ) : (
                  products.map((product) => {
                    const status = getStockStatus(product);
                    const StatusIcon = status.icon;
                    const baseURL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
                    // product.image ya viene con / al inicio (ej: /uploads/products/...)
                    const imageUrl = product.image ? `${baseURL}${product.image}` : null;
                    
                    const getLocationBadge = (loc) => {
                      const colors = {
                        'TIENDA': 'bg-blue-100 text-blue-700',
                        'BODEGA': 'bg-purple-100 text-purple-700',
                        'TODAS': 'bg-green-100 text-green-700'
                      };
                      return colors[loc] || 'bg-slate-100 text-slate-700';
                    };

                    return (
                      <tr key={product._id} className="even:bg-slate-50 hover:bg-slate-100">
                        <td className="px-6 py-4 whitespace-nowrap">
                          {imageUrl ? (
                            <img 
                              src={imageUrl} 
                              alt={product.name}
                              className="w-12 h-12 object-cover rounded cursor-pointer hover:opacity-75"
                              onClick={() => handleOpenImageModal(imageUrl)}
                            />
                          ) : (
                            <div className="w-12 h-12 bg-slate-100 rounded flex items-center justify-center">
                              <ImageIcon className="w-6 h-6 text-slate-400" />
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono">{product.sku}</td>
                        <td className="px-6 py-4 text-sm text-slate-900">{product.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded">
                            {product.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded ${getLocationBadge(product.location || 'TIENDA')}`}>
                            {product.location || 'TIENDA'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium">
                          {formatCLP(product.price)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <div className="flex items-center justify-center gap-2">
                            <StatusIcon size={16} className={status.color} />
                            <span className={`font-medium ${status.color}`}>
                              {product.stock}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleOpenMovements(product)}
                              className="text-slate-600 hover:text-slate-900"
                              title="Ver historial de movimientos"
                            >
                              <History size={18} />
                            </button>
                            <button
                              onClick={() => handleOpenBarcodeModal(product)}
                              className="text-slate-600 hover:text-slate-900"
                              title="Ver código de barras"
                            >
                              <BarcodeIcon size={18} />
                            </button>
                            <button
                              onClick={() => handleOpenModal(product)}
                              className="text-primary hover:text-primary-hover"
                              title="Editar producto"
                            >
                              <Edit size={18} />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(product)}
                              className="text-red-600 hover:text-red-700"
                              title="Eliminar producto"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Modal de Formulario */}
        <Modal
          isOpen={showModal}
          onClose={handleCloseModal}
          title={editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Nombre *"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">SKU *</label>
              <div className="flex gap-2">
                <Input
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                  disabled={editingProduct !== null}
                  required
                  className="flex-1"
                  placeholder="Escanea o ingresa manualmente"
                />
                {!editingProduct && (
                  <Button 
                    type="button" 
                    variant="secondary" 
                    onClick={generateSKU}
                    title="Generar SKU aleatorio"
                  >
                    <Shuffle size={18} />
                  </Button>
                )}
              </div>
              {editingProduct && <p className="text-xs text-slate-500 mt-1">El SKU no se puede modificar</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Código de Barras (opcional)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  onBlur={(e) => {
                    const code = e.target.value.trim();
                    if (code && code.length >= 8 && !editingProduct && !formData.name) {
                      const barcodeInfo = detectBarcodeType(code);
                      if (barcodeInfo.searchable) {
                        searchProductInfo(code);
                      }
                    }
                  }}
                  className="flex-1 border rounded p-2"
                  placeholder="Escanea o ingresa el código de barras (EAN/UPC)"
                />
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => setShowScannerModal(true)}
                  title="Escanear código de barras"
                >
                  <Camera size={18} />
                </Button>
                {formData.barcode && formData.barcode.length >= 8 && !editingProduct && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => searchProductInfo(formData.barcode)}
                    title="Buscar información del producto"
                  >
                    <Search size={18} />
                  </Button>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {formData.barcode && (() => {
                  const info = detectBarcodeType(formData.barcode);
                  return `Tipo: ${info.type} ${info.searchable ? '✓ Buscable' : '⚠ No buscable (usar solo como referencia)'}`;
                })() || 'Ingresa o escanea el código EAN/UPC para buscar automáticamente'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Códigos alternativos (escaneos POS)</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Ingresa o escanea y luego pulse 'Agregar' (opcional)"
                  id="altBarcodeInput"
                  className="flex-1 border rounded p-2"
                />
                <Button type="button" variant="secondary" onClick={() => {
                  const el = document.getElementById('altBarcodeInput');
                  if (!el) return;
                  const val = el.value?.trim();
                  if (!val) { toast.error('Ingrese un código'); return; }
                  setFormData(fd => ({ ...fd, altBarcodes: [...(fd.altBarcodes || []), val] }));
                  el.value = '';
                }}>Agregar</Button>
              </div>

              {(formData.altBarcodes || []).length > 0 && (
                <div className="mt-2 space-y-2">
                  {(formData.altBarcodes || []).map((ab, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-slate-50 p-2 rounded">
                      <div className="text-sm">{ab}</div>
                      <div>
                        <Button variant="danger" size="sm" onClick={() => setFormData(fd => ({ ...fd, altBarcodes: fd.altBarcodes.filter((_, i) => i !== idx) }))}>Eliminar</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Categoría *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              >
                <option value="">Seleccione...</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Precio *"
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
                min="0"
              />

              <Input
                label="Costo *"
                type="number"
                value={formData.cost}
                onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                required
                min="0"
              />
            </div>

            {!editingProduct ? (
              <Input
                label="Stock Inicial *"
                type="number"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                required
                min="0"
              />
            ) : (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Stock Actual: {editingProduct.stock}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Ajuste de Stock"
                    type="number"
                    value={formData.stockAdjustment || ''}
                    onChange={(e) => setFormData({ ...formData, stockAdjustment: e.target.value })}
                    placeholder="Ej: +10 o -5"
                  />
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Nuevo Stock
                    </label>
                    <div className="px-3 py-2 bg-slate-100 rounded-md text-slate-900 font-medium">
                      {formData.stockAdjustment 
                        ? editingProduct.stock + parseInt(formData.stockAdjustment || 0)
                        : editingProduct.stock}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <Input
              label="Stock Mínimo"
              type="number"
              value={formData.minStock}
              onChange={(e) => setFormData({ ...formData, minStock: e.target.value })}
              min="0"
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Ubicación
              </label>
              <select
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              >
                <option value="TIENDA">Tienda</option>
                <option value="BODEGA">Bodega</option>
                <option value="TODAS">Todas</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Imagen del Producto
              </label>
              <div className="flex items-center gap-4">
                {imagePreview && (
                  <div className="relative">
                    <img 
                      src={imagePreview} 
                      alt="Preview" 
                      className="w-24 h-24 object-cover rounded border"
                    />
                    {editingProduct && editingProduct.image && !imageFile && (
                      <button
                        type="button"
                        onClick={() => handleDeleteImage(editingProduct._id)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
                <div className="flex-1 space-y-2">
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="block w-full cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="block w-full text-sm text-slate-500 
                            file:mr-4 file:py-2 file:px-4
                            file:rounded file:border-0
                            file:text-sm file:font-medium
                            file:bg-blue-50 file:text-blue-700
                            hover:file:bg-blue-100 cursor-pointer"
                        />
                      </label>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={openCamera}
                        className="inline-flex items-center justify-center px-4 py-2 bg-green-50 text-green-700 rounded hover:bg-green-100 cursor-pointer text-sm font-medium"
                      >
                        <Camera className="w-4 h-4 mr-2" />
                        Cámara
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    JPG, PNG, GIF, WEBP (máx. 5MB). Usa el botón "Cámara" para tomar foto directamente
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" className="flex-1">
                {editingProduct ? 'Actualizar' : 'Crear'}
              </Button>
              <Button type="button" variant="secondary" onClick={handleCloseModal}>
                Cancelar
              </Button>
            </div>
          </form>
        </Modal>

        {/* Modal de Nueva Categoría */}
        <Modal
          isOpen={showCategoryModal}
          onClose={() => {
            setShowCategoryModal(false);
            setEditingCategory(null);
            setNewCategory({ name: '', description: '' });
          }}
          title={editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}
        >
          <div className="space-y-4">
            <Input
              label="Nombre de Categoría *"
              value={newCategory.name}
              onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
              placeholder="Ej: Electrónica, Alimentos, Limpieza..."
              required
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Descripción (opcional)
              </label>
              <textarea
                value={newCategory.description}
                onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                rows="3"
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="Descripción de la categoría..."
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button onClick={handleCreateCategory} className="flex-1">
                {editingCategory ? 'Actualizar' : 'Crear'} Categoría
              </Button>
              <Button 
                type="button" 
                variant="secondary" 
                onClick={() => {
                  setShowCategoryModal(false);
                  setEditingCategory(null);
                  setNewCategory({ name: '', description: '' });
                }}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </Modal>

        {/* Modal de Lista de Categorías */}
        <Modal
          isOpen={showCategoryListModal}
          onClose={() => setShowCategoryListModal(false)}
          title="Gestión de Categorías"
        >
          <div className="space-y-4">
            <Button 
              onClick={() => {
                setShowCategoryListModal(false);
                setEditingCategory(null);
                setNewCategory({ name: '', description: '' });
                setShowCategoryModal(true);
              }}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Nueva Categoría
            </Button>

            <div className="space-y-2">
              {categories.length === 0 ? (
                <p className="text-center text-slate-500 py-8">No hay categorías creadas</p>
              ) : (
                categories.map((cat) => (
                  <div 
                    key={cat._id} 
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100"
                  >
                    <div className="flex-1">
                      <h3 className="font-medium text-slate-900">{cat.name}</h3>
                      {cat.description && (
                        <p className="text-sm text-slate-600">{cat.description}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditCategory(cat)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title="Editar"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat._id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </Modal>

        {/* Modal de Código de Barras */}
        {selectedProductForBarcode && (
          <Modal
            isOpen={showBarcodeModal}
            onClose={() => {
              setShowBarcodeModal(false);
              setSelectedProductForBarcode(null);
            }}
            title="Código de Barras"
          >
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="font-semibold text-lg text-slate-900 mb-2">
                  {selectedProductForBarcode.name}
                </h3>
                <p className="text-sm text-slate-600 mb-4">
                  SKU: {selectedProductForBarcode.sku}
                </p>
                
                <div id="barcode-for-print" className="bg-white p-4 rounded-lg border-2 border-slate-200 inline-block">
                  <Barcode 
                    value={selectedProductForBarcode.sku} 
                    width={2}
                    height={80}
                    fontSize={14}
                    margin={10}
                  />
                </div>

                <p className="text-xl font-bold text-primary mt-4">
                  {formatCLP(selectedProductForBarcode.price)}
                </p>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Para usar el código:</strong>
                </p>
                <ul className="text-sm text-blue-700 mt-2 space-y-1 ml-4 list-disc">
                  <li>Imprime la etiqueta con el botón "Imprimir"</li>
                  <li>Pégala en el producto</li>
                  <li>Escanea en el POS para agregarlo rápidamente</li>
                </ul>
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  onClick={handlePrintBarcode}
                  variant="primary"
                  className="flex-1"
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Imprimir Etiqueta
                </Button>
                <Button 
                  variant="secondary" 
                  onClick={() => {
                    setShowBarcodeModal(false);
                    setSelectedProductForBarcode(null);
                  }}
                >
                  Cerrar
                </Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Modal Scanner para SKU */}
        {showScannerModal && (
          <BarcodeScanner
            onScan={handleScanSKU}
            onClose={() => setShowScannerModal(false)}
          />
        )}

        {/* Modal de Importación */}
        <Modal
          isOpen={showImportModal}
          onClose={handleCloseImportModal}
          title="Importar Productos desde Excel"
        >
          <div className="space-y-4">
            {!importResults ? (
              <>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-900 mb-2">📋 Instrucciones:</h4>
                  <ol className="text-sm text-blue-800 space-y-1 ml-4 list-decimal">
                    <li>Descarga la plantilla Excel usando el botón "Plantilla"</li>
                    <li>Completa los datos de tus productos</li>
                    <li>Sube el archivo aquí para importarlos</li>
                  </ol>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h4 className="font-semibold text-yellow-900 mb-2">⚠️ Campos obligatorios:</h4>
                  <ul className="text-sm text-yellow-800 space-y-1 ml-4 list-disc">
                    <li><strong>SKU:</strong> Código único (no debe existir)</li>
                    <li><strong>Nombre:</strong> Nombre del producto</li>
                    <li><strong>Categoría:</strong> Debe existir previamente</li>
                    <li><strong>Precio:</strong> Precio de venta</li>
                    <li><strong>Costo:</strong> Costo de adquisición</li>
                    <li><strong>Stock:</strong> Cantidad inicial (opcional, default: 0)</li>
                    <li><strong>Stock Mínimo:</strong> Alerta de stock bajo (opcional, default: 5)</li>
                  </ul>
                </div>

                <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center">
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <Upload size={48} className="mx-auto text-slate-400 mb-3" />
                    <p className="text-sm text-slate-600 mb-2">
                      {importFile ? (
                        <span className="font-medium text-primary">{importFile.name}</span>
                      ) : (
                        'Haz clic para seleccionar un archivo Excel'
                      )}
                    </p>
                    <p className="text-xs text-slate-500">Solo archivos .xlsx o .xls</p>
                  </label>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button 
                    onClick={handleImport}
                    disabled={!importFile || isImporting}
                    className="flex-1"
                  >
                    {isImporting ? 'Importando...' : 'Importar Productos'}
                  </Button>
                  <Button 
                    type="button" 
                    variant="secondary" 
                    onClick={handleCloseImportModal}
                  >
                    Cancelar
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h4 className="font-semibold text-green-900 mb-2">✅ Resumen de Importación</h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-green-700">Total procesados:</p>
                        <p className="font-bold text-green-900">{importResults.total}</p>
                      </div>
                      <div>
                        <p className="text-green-700">Importados:</p>
                        <p className="font-bold text-green-900">{importResults.imported}</p>
                      </div>
                      <div>
                        <p className="text-yellow-700">Duplicados:</p>
                        <p className="font-bold text-yellow-900">{importResults.duplicates}</p>
                      </div>
                      <div>
                        <p className="text-red-700">Errores:</p>
                        <p className="font-bold text-red-900">{importResults.errors}</p>
                      </div>
                    </div>
                  </div>

                  {importResults.details.success.length > 0 && (
                    <div className="bg-white border rounded-lg p-4">
                      <h5 className="font-semibold text-green-900 mb-2">
                        ✓ Productos importados ({importResults.details.success.length})
                      </h5>
                      <div className="max-h-40 overflow-y-auto">
                        {importResults.details.success.slice(0, 10).map((item, idx) => (
                          <p key={idx} className="text-sm text-slate-600">
                            Fila {item.row}: {item.sku} - {item.nombre}
                          </p>
                        ))}
                        {importResults.details.success.length > 10 && (
                          <p className="text-xs text-slate-500 mt-2">
                            ... y {importResults.details.success.length - 10} más
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {importResults.details.duplicates.length > 0 && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <h5 className="font-semibold text-yellow-900 mb-2">
                        ⚠ Productos duplicados ({importResults.details.duplicates.length})
                      </h5>
                      <div className="max-h-32 overflow-y-auto">
                        {importResults.details.duplicates.slice(0, 5).map((item, idx) => (
                          <p key={idx} className="text-sm text-yellow-700">
                            Fila {item.row}: {item.sku} ya existe
                          </p>
                        ))}
                        {importResults.details.duplicates.length > 5 && (
                          <p className="text-xs text-yellow-600 mt-2">
                            ... y {importResults.details.duplicates.length - 5} más
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {importResults.details.errors.length > 0 && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <h5 className="font-semibold text-red-900 mb-2">
                        ✗ Errores ({importResults.details.errors.length})
                      </h5>
                      <div className="max-h-32 overflow-y-auto">
                        {importResults.details.errors.slice(0, 5).map((item, idx) => (
                          <p key={idx} className="text-sm text-red-700">
                            Fila {item.row}: {item.error}
                          </p>
                        ))}
                        {importResults.details.errors.length > 5 && (
                          <p className="text-xs text-red-600 mt-2">
                            ... y {importResults.details.errors.length - 5} más
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-4">
                  <Button onClick={handleCloseImportModal} className="flex-1">
                    Cerrar
                  </Button>
                </div>
              </>
            )}
          </div>
        </Modal>

        {/* Modal de Historial de Movimientos */}
        <Modal
          isOpen={showMovementsModal}
          onClose={handleCloseMovements}
          title="Historial de Movimientos de Stock"
        >
          {selectedProductForMovements && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <h4 className="font-semibold text-slate-900 mb-1">{selectedProductForMovements.name}</h4>
                <p className="text-sm text-slate-600">SKU: {selectedProductForMovements.sku}</p>
                <p className="text-sm text-slate-600">Stock actual: <span className="font-bold">{selectedProductForMovements.stock}</span></p>
              </div>

              {loadingMovements ? (
                <div className="text-center py-8">
                  <p className="text-slate-600">Cargando movimientos...</p>
                </div>
              ) : stockMovements.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-500">No hay movimientos registrados</p>
                </div>
              ) : (
                <div className="max-h-96 overflow-y-auto">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Fecha</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Tipo</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-slate-500 uppercase">Cantidad</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-slate-500 uppercase">Stock</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">Motivo</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                      {stockMovements.map((movement) => {
                        const movementType = getMovementType(movement.type);
                        return (
                          <tr key={movement._id} className="hover:bg-slate-50">
                            <td className="px-3 py-3 text-sm text-slate-600">
                              {new Date(movement.createdAt).toLocaleString('es-CL', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </td>
                            <td className="px-3 py-3">
                              <span className={`px-2 py-1 text-xs font-medium rounded ${movementType.color}`}>
                                {movementType.label}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-sm text-right">
                              <span className={movement.type === 'ENTRADA' || movement.type === 'INICIAL' ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                                {movement.type === 'ENTRADA' || movement.type === 'INICIAL' ? '+' : '-'}{movement.quantity}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-sm text-right font-medium">
                              <span className="text-slate-400">{movement.previousStock}</span>
                              {' → '}
                              <span className="text-slate-900">{movement.newStock}</span>
                            </td>
                            <td className="px-3 py-3 text-sm text-slate-600">
                              <div className="max-w-xs truncate" title={movement.reason}>
                                {movement.reason}
                              </div>
                              {movement.user && (
                                <div className="text-xs text-slate-400 mt-1">
                                  Por: {movement.user.name || movement.user.username}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <Button onClick={handleCloseMovements} className="flex-1">
                  Cerrar
                </Button>
              </div>
            </div>
          )}
        </Modal>

        {/* Modal de Confirmación de Eliminación */}
        <Modal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false);
            setProductToDelete(null);
          }}
          title="Confirmar Eliminación"
        >
          <div className="space-y-4">
            <p className="text-slate-700">
              ¿Estás seguro de eliminar <strong>"{productToDelete?.name}"</strong>?
            </p>
            <p className="text-sm text-slate-500">
              Esta acción no se puede deshacer.
            </p>
            
            <div className="flex gap-3 pt-4">
              <Button 
                onClick={confirmDelete}
                className="flex-1 bg-red-600 hover:bg-red-700"
              >
                Eliminar
              </Button>
              <Button 
                type="button" 
                variant="secondary" 
                onClick={() => {
                  setShowDeleteModal(false);
                  setProductToDelete(null);
                }}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </Modal>

        {/* Modal de Cámara */}
        <Modal
          isOpen={showCameraModal}
          onClose={closeCamera}
          title="Cámara"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-slate-700">Seleccionar cámara</label>
              <select
                value={selectedDeviceId}
                onChange={async (e) => {
                  const id = e.target.value;
                  setSelectedDeviceId(id);
                  try {
                    if (streamRef.current) {
                      streamRef.current.getTracks().forEach((t) => t.stop());
                      streamRef.current = null;
                    }
                    if (id) {
                      const s = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: id } } });
                      streamRef.current = s;
                      if (videoRef.current) {
                        videoRef.current.srcObject = s;
                        await videoRef.current.play();
                      }
                    }
                  } catch (err) {
                    console.error('change device error', err);
                    toast.error('No se pudo abrir la cámara seleccionada');
                  }
                }}
                className="rounded-md border-slate-300 p-2"
              >
                {cameraDevices.length === 0 && <option value="">(Cargando...)</option>}
                {cameraDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>{d.label || `Cámara ${d.deviceId}`}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-center">
              <video ref={videoRef} className="w-full max-h-[60vh] bg-black" playsInline autoPlay />
            </div>
            <div className="flex gap-3">
              <Button onClick={takePhoto} className="flex-1">
                Tomar foto
              </Button>
              <Button type="button" variant="secondary" onClick={closeCamera}>
                Cancelar
              </Button>
            </div>
          </div>
        </Modal>

        {/* Modal para Ver Imagen Completa */}
        <Modal
          isOpen={showImageModal}
          onClose={handleCloseImageModal}
          title="Imagen del Producto"
        >
          {selectedImageUrl && (
            <div className="flex justify-center">
              <img 
                src={selectedImageUrl} 
                alt="Producto" 
                className="max-w-full max-h-[70vh] object-contain rounded"
              />
            </div>
          )}
        </Modal>
      </div>
    </Layout>
  );
}
