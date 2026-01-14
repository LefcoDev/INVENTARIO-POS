const XLSX = require('xlsx');
const Product = require('../models/Product');

// Importar productos desde Excel/CSV
exports.importProducts = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No se recibió ningún archivo' });
    }

    // Leer archivo Excel
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    if (data.length === 0) {
      return res.status(400).json({ message: 'El archivo está vacío' });
    }

    const results = {
      success: [],
      errors: [],
      duplicates: [],
    };

    // Procesar cada fila
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const rowNumber = i + 2; // +2 porque Excel empieza en 1 y hay encabezado

      try {
        // Validar campos requeridos
        if (!row.sku || !row.nombre || !row.precio || !row.costo || !row.categoria) {
          results.errors.push({
            row: rowNumber,
            sku: row.sku || 'N/A',
            error: 'Faltan campos obligatorios (SKU, Nombre, Precio, Costo, Categoría)',
          });
          continue;
        }

        // Normalizar SKU
        const sku = String(row.sku).toUpperCase().trim();

        // Verificar si ya existe
        const existingProduct = await Product.findOne({ sku });
        if (existingProduct) {
          results.duplicates.push({
            row: rowNumber,
            sku: sku,
            nombre: row.nombre,
          });
          continue;
        }

        // Crear producto
        const product = new Product({
          sku: sku,
          name: row.nombre.trim(),
          category: row.categoria.trim(),
          price: parseFloat(row.precio),
          cost: parseFloat(row.costo),
          stock: parseInt(row.stock || 0),
          minStock: parseInt(row.stockMinimo || 5),
          createdBy: req.user.userId,
          tenantId: req.user.tenantId,
        });

        await product.save();
        results.success.push({
          row: rowNumber,
          sku: sku,
          nombre: row.nombre,
        });
      } catch (error) {
        results.errors.push({
          row: rowNumber,
          sku: row.sku || 'N/A',
          error: error.message,
        });
      }
    }

    // Disparar evento para actualizar notificaciones
    if (results.success.length > 0) {
      // Aquí se podría emitir un evento de socket.io si estuviera implementado
    }

    res.status(200).json({
      message: 'Importación completada',
      total: data.length,
      imported: results.success.length,
      duplicates: results.duplicates.length,
      errors: results.errors.length,
      details: results,
    });
  } catch (error) {
    console.error('Error en importación:', error);
    res.status(500).json({ message: 'Error al importar productos', error: error.message });
  }
};

// Exportar productos a Excel
exports.exportProducts = async (req, res) => {
  try {
    const { search, category, location } = req.query;

    // Construir query
    const query = { isActive: true };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
      ];
    }
    if (category) {
      query.category = category;
    }
    if (location && location !== 'TODAS') {
      query.location = location;
    }

    // Obtener productos
    const products = await Product.find(query).sort({ name: 1 });

    // Formatear datos para Excel
    const data = products.map((product) => {
      const imageUrl = product.image 
        ? `${process.env.BASE_URL || 'http://localhost:5000'}/${product.image}` 
        : '';
      
      return {
        SKU: product.sku,
        Nombre: product.name,
        Categoría: product.category,
        Ubicación: product.location || 'TIENDA',
        Precio: product.price,
        Costo: product.cost,
        'Margen %': (((product.price - product.cost) / product.price) * 100).toFixed(2),
        Stock: product.stock,
        'Stock Mínimo': product.minStock,
        Estado: product.stock === 0 ? 'AGOTADO' : product.stock <= product.minStock ? 'BAJO' : 'NORMAL',
        'Imagen URL': imageUrl,
        'Fecha Creación': new Date(product.createdAt).toLocaleDateString('es-CL'),
      };
    });

    // Crear workbook
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventario');

    // Ajustar ancho de columnas
    const columnWidths = [
      { wch: 15 }, // SKU
      { wch: 30 }, // Nombre
      { wch: 15 }, // Categoría
      { wch: 12 }, // Ubicación
      { wch: 12 }, // Precio
      { wch: 12 }, // Costo
      { wch: 12 }, // Margen
      { wch: 10 }, // Stock
      { wch: 15 }, // Stock Mínimo
      { wch: 12 }, // Estado
      { wch: 40 }, // Imagen URL
      { wch: 15 }, // Fecha
    ];
    worksheet['!cols'] = columnWidths;

    // Generar buffer
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    // Enviar archivo
    const fileName = `inventario_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}`);
    res.send(buffer);
  } catch (error) {
    console.error('Error en exportación:', error);
    res.status(500).json({ message: 'Error al exportar productos', error: error.message });
  }
};

// Generar plantilla Excel para importación
exports.downloadTemplate = (req, res) => {
  try {
    const templateData = [
      {
        sku: 'PROD001',
        nombre: 'Producto Ejemplo',
        categoria: 'Electrónica',
        precio: 15990,
        costo: 9990,
        stock: 50,
        stockMinimo: 10,
      },
      {
        sku: 'PROD002',
        nombre: 'Otro Producto',
        categoria: 'Alimentos',
        precio: 2990,
        costo: 1500,
        stock: 100,
        stockMinimo: 20,
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Plantilla');

    // Ajustar anchos
    worksheet['!cols'] = [
      { wch: 15 },
      { wch: 30 },
      { wch: 15 },
      { wch: 12 },
      { wch: 12 },
      { wch: 10 },
      { wch: 15 },
    ];

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="plantilla_productos.xlsx"');
    res.send(buffer);
  } catch (error) {
    console.error('Error al generar plantilla:', error);
    res.status(500).json({ message: 'Error al generar plantilla', error: error.message });
  }
};
