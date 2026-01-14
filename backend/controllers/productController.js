const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const socketEvents = require('../utils/socketEvents');
const fs = require('fs');
const path = require('path');

// Helper para agregar filtro de tenant a queries
const addTenantFilter = (query, req) => {
  if (!req.isSuperAdmin && req.tenantId) {
    query.tenantId = req.tenantId;
  }
  return query;
};

// @desc    Obtener todos los productos con filtros
// @route   GET /api/products
// @access  Private
const getProducts = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', category = '', lowStock = '', location = '' } = req.query;

    const query = { isActive: true };
    
    // Filtrar por tenant (aislamiento de datos)
    if (!req.isSuperAdmin && req.tenantId) {
      query.tenantId = req.tenantId;
    }

    // Filtro de búsqueda por nombre o SKU
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } },
        { altBarcodes: { $elemMatch: { $regex: search, $options: 'i' } } }
      ];
    }

    // Filtro por categoría
    if (category) {
      query.category = category;
    }

    // Filtro por ubicación
    if (location && location !== 'TODAS') {
      query.location = location;
    }

    // Filtro por stock
    if (lowStock === 'true') {
      query.$expr = { $lte: ['$stock', '$minStock'] };
    } else if (lowStock === 'zero') {
      query.stock = 0;
    }

    const products = await Product.find(query)
      .sort({ name: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Product.countDocuments(query);

    res.json({
      products,
      total: count,
      page: parseInt(page),
      pages: Math.ceil(count / limit)
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener productos', error: error.message });
  }
};

// @desc    Buscar productos (autocomplete / búsqueda rápida)
// @route   GET /api/products/search?q=
// @access  Private
const searchProducts = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ products: [] });
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    
    const query = {
      isActive: true,
      $or: [
        { name: { $regex: regex } },
        { sku: { $regex: regex } },
        { barcode: { $regex: regex } },
        { altBarcodes: { $elemMatch: { $regex: regex } } }
      ]
    };
    
    // Filtrar por tenant
    if (!req.isSuperAdmin && req.tenantId) {
      query.tenantId = req.tenantId;
    }
    
    const products = await Product.find(query)
      .select('name sku barcode altBarcodes cost stock location')
      .limit(25)
      .sort({ name: 1 });

    res.json({ products });
  } catch (error) {
    res.status(500).json({ message: 'Error al buscar productos', error: error.message });
  }
};

// @desc    Obtener un producto por ID
// @route   GET /api/products/:id
// @access  Private
const getProductById = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    addTenantFilter(query, req);
    
    const product = await Product.findOne(query);

    if (!product) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    res.json({ product });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener producto', error: error.message });
  }
};

// @desc    Buscar producto por SKU
// @route   GET /api/products/sku/:sku
// @access  Private
const getProductBySku = async (req, res) => {
  try {
    const raw = String(req.params.sku || '').trim();
    if (!raw) return res.status(400).json({ message: 'SKU inválido' });

    const skuOrBarcode = raw;
    // Try SKU (uppercase) first
    let query = { sku: skuOrBarcode.toUpperCase(), isActive: true };
    addTenantFilter(query, req);
    let product = await Product.findOne(query);
    if (!product) {
        // Try exact barcode
        query = { barcode: skuOrBarcode, isActive: true };
        addTenantFilter(query, req);
        product = await Product.findOne(query);
    }
    if (!product) {
      // Try digits-only variant
      const digits = skuOrBarcode.replace(/\D+/g, '');
      if (digits) {
          query = { barcode: digits, isActive: true };
          addTenantFilter(query, req);
          product = await Product.findOne(query);
      }
    }
      // try altBarcodes exact match
      if (!product) {
        query = { altBarcodes: skuOrBarcode, isActive: true };
        addTenantFilter(query, req);
        product = await Product.findOne(query);
      }
    // If still not found, try a regex substring search on sku or barcode
    if (!product) {
      try {
        const escaped = skuOrBarcode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');
        query = {
          isActive: true,
          $or: [ { sku: { $regex: regex } }, { barcode: { $regex: regex } }, { altBarcodes: { $elemMatch: { $regex: regex } } } ]
        };
        addTenantFilter(query, req);
        product = await Product.findOne(query);
      } catch (e) {
        // ignore regex errors
      }
    }

    if (!product) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    res.json({ product });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener producto', error: error.message });
  }
};

// @desc    Crear nuevo producto
// @route   POST /api/products
// @access  Private
const createProduct = async (req, res) => {
  try {
    const { name, sku, category, price, cost, stock, minStock, location, barcode, altBarcodes, image } = req.body;

    // Validar campos obligatorios
    if (!name || !sku || !category || price === undefined || cost === undefined) {
      return res.status(400).json({ message: 'Por favor complete todos los campos obligatorios' });
    }

    // Verificar si el SKU ya existe en el mismo tenant
    const skuQuery = { sku: sku.toUpperCase() };
    addTenantFilter(skuQuery, req);
    const skuExists = await Product.findOne(skuQuery);

    if (skuExists) {
      return res.status(400).json({ message: 'El SKU ya existe' });
    }

    // Crear producto
    const productData = {
      name,
      sku: sku.toUpperCase(),
      barcode: barcode ? String(barcode).trim() : undefined,
      altBarcodes: Array.isArray(altBarcodes) ? altBarcodes.map(String) : [],
      category,
      price,
      cost,
      stock: stock || 0,
      minStock: minStock || 5,
      location: location || 'TIENDA',
      image: image || undefined,
      createdBy: req.user.userId
    };
    
    // Asignar tenantId si no es superadmin
    if (!req.isSuperAdmin && req.tenantId) {
      productData.tenantId = req.tenantId;
    }
    
    const product = await Product.create(productData);

    // Registrar movimiento de stock inicial si hay stock
    if (product.stock > 0) {
      const movementData = {
        product: product._id,
        type: 'INICIAL',
        quantity: product.stock,
        previousStock: 0,
        newStock: product.stock,
        reason: 'Stock inicial al crear producto',
        user: req.user.userId
      };
      
      if (!req.isSuperAdmin && req.tenantId) {
        movementData.tenantId = req.tenantId;
      }
      
      await StockMovement.create(movementData);
    }

    // Emitir evento de socket
    socketEvents.emitProductCreated(product);

    res.status(201).json({
      message: 'Producto creado exitosamente',
      product
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al crear producto', error: error.message });
  }
};

// @desc    Actualizar producto
// @route   PUT /api/products/:id
// @access  Private
const updateProduct = async (req, res) => {
  try {
    const { name, category, price, cost, minStock, location, barcode, altBarcodes } = req.body;

    const query = { _id: req.params.id };
    addTenantFilter(query, req);
    const product = await Product.findOne(query);

    if (!product) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    // Actualizar campos (SKU no se puede modificar)
    product.name = name || product.name;
    product.category = category || product.category;
    product.price = price !== undefined ? price : product.price;
    product.cost = cost !== undefined ? cost : product.cost;
    product.minStock = minStock !== undefined ? minStock : product.minStock;
    product.location = location || product.location;
    if (barcode !== undefined) product.barcode = barcode ? String(barcode).trim() : null;
    if (altBarcodes !== undefined) product.altBarcodes = Array.isArray(altBarcodes) ? altBarcodes.map(String) : [];

    const updatedProduct = await product.save();

    // Emitir evento de socket
    socketEvents.emitProductUpdated(updatedProduct);

    res.json({
      message: 'Producto actualizado exitosamente',
      product: updatedProduct
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al actualizar producto', error: error.message });
  }
};

// @desc    Ajustar stock de producto
// @route   PATCH /api/products/:id/stock
// @access  Private
const adjustStock = async (req, res) => {
  try {
    const { newStock, reason } = req.body;

    if (newStock === undefined || newStock < 0) {
      return res.status(400).json({ message: 'Stock inválido' });
    }

    const query = { _id: req.params.id };
    addTenantFilter(query, req);
    const product = await Product.findOne(query);

    if (!product) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    const previousStock = product.stock;
    const quantity = newStock - previousStock;
    
    product.stock = newStock;
    await product.save();

    // Registrar movimiento de stock
    const movement = await StockMovement.create({
      product: product._id,
      type: quantity > 0 ? 'ENTRADA' : quantity < 0 ? 'SALIDA' : 'AJUSTE',
      quantity: Math.abs(quantity),
      previousStock,
      newStock,
      reason: reason || 'Ajuste manual desde inventario',
      user: req.user.userId,
      tenantId: req.user.tenantId,
    });

    // Emitir evento de socket
    socketEvents.emitStockUpdated(product, movement);

    res.json({
      message: 'Stock ajustado exitosamente',
      product,
      adjustment: {
        oldStock: previousStock,
        newStock,
        difference: quantity,
        reason: reason || 'Ajuste manual'
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al ajustar stock', error: error.message });
  }
};

// @desc    Desactivar producto (soft delete)
// @route   DELETE /api/products/:id
// @access  Private
const deleteProduct = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    addTenantFilter(query, req);
    const product = await Product.findOne(query);

    if (!product) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    // Eliminar imagen física si existe
    if (product.image) {
      const imagePath = path.join(__dirname, '..', product.image);
      try {
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      } catch (err) {
        console.warn('No se pudo eliminar imagen del producto:', err.message);
      }
    }

    // Eliminar movimientos de stock asociados
    try {
      await StockMovement.deleteMany({ product: product._id });
    } catch (err) {
      console.warn('No se pudieron eliminar movimientos de stock asociados:', err.message);
    }

    // Eliminar documento del producto (hard delete)
    const productId = product._id;
    await Product.deleteOne({ _id: product._id });

    // Emitir evento de socket
    socketEvents.emitProductDeleted(productId);

    res.json({ message: 'Producto eliminado permanentemente' });
  } catch (error) {
    res.status(500).json({ message: 'Error al desactivar producto', error: error.message });
  }
};

// @desc    Reactivar producto
// @route   PATCH /api/products/:id/activate
// @access  Private
const activateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    product.isActive = true;
    await product.save();

    res.json({ message: 'Producto activado exitosamente', product });
  } catch (error) {
    res.status(500).json({ message: 'Error al activar producto', error: error.message });
  }
};

// @desc    Obtener productos con stock bajo
// @route   GET /api/products/low-stock
// @access  Private
const getLowStockProducts = async (req, res) => {
  try {
    const query = {
      $expr: { $lte: ['$stock', '$minStock'] },
      isActive: true
    };
    addTenantFilter(query, req);
    
    const products = await Product.find(query)
    .select('name sku stock minStock category')
    .sort({ stock: 1 })
    .limit(50);

    res.json({ 
      products,
      count: products.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener productos con stock bajo', error: error.message });
  }
};

// @desc    Subir imagen de producto
// @route   POST /api/products/:id/image
// @access  Private
const uploadProductImage = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    addTenantFilter(query, req);
    const product = await Product.findOne(query);
    
    if (!product) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No se ha proporcionado ninguna imagen' });
    }

    // Si el producto ya tiene una imagen, eliminar la anterior
    if (product.image) {
      const oldImagePath = path.join(__dirname, '..', product.image);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    // Guardar la ruta relativa de la nueva imagen
    product.image = `uploads/products/${req.file.filename}`;
    await product.save();

    res.json({
      message: 'Imagen subida correctamente',
      image: product.image,
      imageUrl: `${req.protocol}://${req.get('host')}/${product.image}`
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al subir imagen', error: error.message });
  }
};

// @desc    Eliminar imagen de producto
// @route   DELETE /api/products/:id/image
// @access  Private
const deleteProductImage = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    addTenantFilter(query, req);
    const product = await Product.findOne(query);
    
    if (!product) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    if (!product.image) {
      return res.status(400).json({ message: 'El producto no tiene imagen' });
    }

    // Eliminar el archivo físico
    const imagePath = path.join(__dirname, '..', product.image);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    // Limpiar el campo de imagen en la base de datos
    product.image = null;
    await product.save();

    res.json({ message: 'Imagen eliminada correctamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error al eliminar imagen', error: error.message });
  }
};

// @desc    Obtener historial de movimientos de stock de un producto
// @route   GET /api/products/:id/movements
// @access  Private
const getStockMovements = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    const movements = await StockMovement.find({ product: req.params.id })
      .populate('user', 'name username')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await StockMovement.countDocuments({ product: req.params.id });

    res.json({
      movements,
      total: count,
      page: parseInt(page),
      pages: Math.ceil(count / limit),
      product: {
        _id: product._id,
        name: product.name,
        sku: product.sku,
        currentStock: product.stock,
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener movimientos', error: error.message });
  }
};

// @desc    Descargar imagen desde URL externa y guardarla localmente
// @route   POST /api/products/download-image
// @access  Private
const downloadProductImage = async (req, res) => {
  try {
    const { imageUrl } = req.body;
    
    if (!imageUrl) {
      return res.status(400).json({ message: 'URL de imagen requerida' });
    }

    console.log('📥 Descargando imagen desde:', imageUrl);
    const fetch = (await import('node-fetch')).default;
    const fs = require('fs').promises;
    const path = require('path');
    
    // Descargar la imagen
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error('No se pudo descargar la imagen');
    }

    const buffer = await response.buffer();
    
    // Generar nombre único para la imagen
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000000);
    const ext = path.extname(imageUrl).split('?')[0] || '.jpg'; // Obtener extensión, remover query params
    const filename = `product-${timestamp}-${random}${ext}`;
    const uploadDir = path.join(__dirname, '..', 'uploads', 'products');
    const filepath = path.join(uploadDir, filename);

    // Crear directorio si no existe
    await fs.mkdir(uploadDir, { recursive: true });

    // Guardar imagen
    await fs.writeFile(filepath, buffer);

    const imageDbPath = `/uploads/products/${filename}`;
    console.log('✅ Imagen guardada:', imageDbPath);

    res.json({
      success: true,
      imagePath: imageDbPath
    });
  } catch (error) {
    console.error('Error al descargar imagen:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error al descargar imagen', 
      error: error.message 
    });
  }
};

// @desc    Buscar información de producto por código de barras en APIs externas
// @route   GET /api/products/barcode-lookup/:barcode
// @access  Private
const barcodeProductLookup = async (req, res) => {
  try {
    const { barcode } = req.params;
    console.log('🔍 Buscando información para código:', barcode);
    const fetch = (await import('node-fetch')).default;

    // 1. Intentar con Barcode Lookup (productos generales y electrónicos)
    try {
      console.log('🔍 Buscando en Barcode Lookup...');
      const response = await fetch(`https://api.barcodelookup.com/v3/products?barcode=${barcode}&formatted=y&key=qzww86j8yvx7qgkxn2oxjz1lbvwf9g`);
      const data = await response.json();
      
      if (data.products && data.products.length > 0) {
        const product = data.products[0];
        const brand = product.brand || '';
        const productTitle = product.product_name || product.title || '';
        const productName = brand && productTitle ? `${brand} - ${productTitle}` : (productTitle || brand);
        
        if (productName) {
          const result = {
            found: true,
            name: productName,
            source: 'Barcode Lookup'
          };
          
          // Agregar imagen si está disponible
          if (product.images && product.images.length > 0) {
            result.imageUrl = product.images[0];
          }
          
          console.log('✅ Producto encontrado en Barcode Lookup:', productName);
          return res.json(result);
        }
      }
    } catch (error) {
      console.log('ℹ️ No encontrado en Barcode Lookup:', error.message);
    }

    // 2. Intentar con Open Food Facts API (alimentos y bebidas)
    try {
      console.log('🔍 Buscando en Open Food Facts...');
      const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
      const data = await response.json();

      if (data.status === 1 && data.product) {
        const product = data.product;
        const brand = product.brands || '';
        const productTitle = product.product_name || product.product_name_es || product.product_name_en || '';
        const productName = brand && productTitle ? `${brand} - ${productTitle}` : (productTitle || brand);
        
        if (productName) {
          const result = {
            found: true,
            name: productName,
            source: 'Open Food Facts'
          };
          
          // Agregar imagen si está disponible
          if (product.image_url) {
            result.imageUrl = product.image_url;
          } else if (product.image_front_url) {
            result.imageUrl = product.image_front_url;
          }
          
          console.log('✅ Producto encontrado en Open Food Facts:', productName);
          return res.json(result);
        }
      }
    } catch (error) {
      console.log('ℹ️ No encontrado en Open Food Facts:', error.message);
    }

    // 3. Intentar con UPC Database (productos generales)
    try {
      console.log('🔍 Buscando en UPC Database...');
      const response = await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`);
      const data = await response.json();
      
      if (data.items && data.items.length > 0) {
        const product = data.items[0];
        const brand = product.brand || '';
        const productTitle = product.title || '';
        const productName = brand && productTitle ? `${brand} - ${productTitle}` : (productTitle || brand);
        
        if (productName) {
          const result = {
            found: true,
            name: productName,
            source: 'UPC Database'
          };
          
          // Agregar imagen si está disponible
          if (product.images && product.images.length > 0) {
            result.imageUrl = product.images[0];
          }
          
          console.log('✅ Producto encontrado en UPC Database:', productName);
          return res.json(result);
        }
      }
    } catch (error) {
      console.log('ℹ️ No encontrado en UPC Database:', error.message);
    }

    // 4. Intentar con Open Library (libros - ISBN)
    try {
      console.log('🔍 Buscando en Open Library (libros)...');
      const response = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${barcode}&format=json&jscmd=data`);
      const data = await response.json();
      const bookKey = `ISBN:${barcode}`;
      
      if (data[bookKey]) {
        const book = data[bookKey];
        const title = book.title || '';
        const authors = book.authors ? book.authors.map(a => a.name).join(', ') : '';
        const productName = authors ? `${title} - ${authors}` : title;
        
        if (productName) {
          const result = {
            found: true,
            name: productName,
            source: 'Open Library (Libros)'
          };
          
          // Agregar imagen de portada si está disponible
          if (book.cover && book.cover.large) {
            result.imageUrl = book.cover.large;
          } else if (book.cover && book.cover.medium) {
            result.imageUrl = book.cover.medium;
          }
          
          console.log('✅ Libro encontrado en Open Library:', productName);
          return res.json(result);
        }
      }
    } catch (error) {
      console.log('ℹ️ No encontrado en Open Library:', error.message);
    }

    // 5. Intentar con Google Books API (libros - ISBN)
    try {
      console.log('🔍 Buscando en Google Books...');
      const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${barcode}`);
      const data = await response.json();
      
      if (data.items && data.items.length > 0) {
        const book = data.items[0].volumeInfo;
        const title = book.title || '';
        const authors = book.authors ? book.authors.join(', ') : '';
        const productName = authors ? `${title} - ${authors}` : title;
        
        if (productName) {
          const result = {
            found: true,
            name: productName,
            source: 'Google Books'
          };
          
          // Agregar imagen de portada si está disponible
          if (book.imageLinks) {
            result.imageUrl = book.imageLinks.thumbnail || book.imageLinks.smallThumbnail;
          }
          
          console.log('✅ Libro encontrado en Google Books:', productName);
          return res.json(result);
        }
      }
    } catch (error) {
      console.log('ℹ️ No encontrado en Google Books:', error.message);
    }

    // 6. Buscar en sitios de e-commerce chino (Temu, Shein, AliExpress)
    try {
      console.log('🔍 Buscando en sitios de e-commerce (Temu, Shein, AliExpress)...');
      const sites = ['temu.com', 'shein.com', 'aliexpress.com'];
      
      for (const site of sites) {
        try {
          const searchUrl = `https://www.google.com/search?q=site:${site}+${encodeURIComponent(barcode)}`;
          const response = await fetch(searchUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
          });
          const html = await response.text();
          
          // Buscar títulos en los resultados
          const patterns = [
            /<h3[^>]*>([^<]+)<\/h3>/i,
            /<div[^>]*class="[^"]*BNeawe[^"]*"[^>]*>([^<]+)<\/div>/i
          ];
          
          for (const pattern of patterns) {
            const match = html.match(pattern);
            if (match && match[1]) {
              let productName = match[1]
                .replace(/&amp;/g, '&')
                .replace(/&quot;/g, '"')
                .replace(/&#39;/g, "'")
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .trim();
              
              if (productName.length > 10 && productName.length < 200) {
                const siteName = site.split('.')[0].toUpperCase();
                console.log(`✅ Producto encontrado en ${siteName}:`, productName);
                return res.json({
                  found: true,
                  name: productName,
                  source: siteName
                });
              }
            }
          }
        } catch (siteError) {
          console.log(`ℹ️ No encontrado en ${site}`);
        }
      }
    } catch (error) {
      console.log('ℹ️ Error en búsqueda de e-commerce:', error.message);
    }

    // 7. Último recurso: Buscar en Google general (scraping básico)
    try {
      console.log('🔍 Buscando en Google como último recurso...');
      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(barcode)}&num=5`;
      const response = await fetch(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });
      const html = await response.text();
      
      // Buscar patrones comunes de títulos en resultados de Google
      // Intentar extraer el texto del primer resultado orgánico
      const patterns = [
        /<h3[^>]*class="[^"]*LC20lb[^"]*"[^>]*>([^<]+)<\/h3>/i,
        /<h3[^>]*>([^<]+)<\/h3>/i,
        /<div[^>]*class="[^"]*BNeawe[^"]*"[^>]*>([^<]+)<\/div>/i
      ];
      
      for (const pattern of patterns) {
        const match = html.match(pattern);
        if (match && match[1]) {
          let productName = match[1]
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .trim();
          
          // Filtrar resultados que parecen spam o no relacionados
          if (productName.length > 10 && productName.length < 150 && !productName.includes('...')) {
            console.log('✅ Producto encontrado en Google:', productName);
            return res.json({
              found: true,
              name: productName,
              source: 'Google Search'
            });
          }
        }
      }
    } catch (error) {
      console.log('ℹ️ No se pudo buscar en Google:', error.message);
    }

    // Si no se encontró en ninguna API
    console.log('❌ Producto no encontrado en ninguna base de datos');
    return res.json({
      found: false,
      message: 'Producto no encontrado en las bases de datos disponibles'
    });
  } catch (error) {
    console.error('Error en búsqueda de código de barras:', error);
    res.status(500).json({ 
      found: false,
      message: 'Error al buscar información del producto', 
      error: error.message 
    });
  }
};

module.exports = {
  getProducts,
  getProductById,
  getProductBySku,
  createProduct,
  updateProduct,
  adjustStock,
  deleteProduct,
  activateProduct,
  getLowStockProducts,
  getStockMovements,
  uploadProductImage,
  deleteProductImage,
  searchProducts,
  barcodeProductLookup,
  downloadProductImage
};
