const BusinessSettings = require('../models/BusinessSettings');

// @desc    Obtener configuración del negocio
// @route   GET /api/business-settings
// @access  Private
exports.getBusinessSettings = async (req, res) => {
  try {
    let settings = await BusinessSettings.findOne({ isActive: true });
    
    // Si no existe, crear configuración por defecto
    if (!settings) {
      settings = await BusinessSettings.create({
        businessName: 'Mi Negocio',
        rut: '00.000.000-0',
        giro: 'Comercio al por menor',
        address: '',
        city: '',
        region: '',
        phone: '',
        email: '',
        website: '',
        ticketFooter: '¡Gracias por su compra!',
        showLogoOnTickets: true,
        taxRate: 19,
        sidebarOrder: [
          'dashboard',
          'pos',
          'inventory',
          'sales',
          'returns',
          'suppliers',
          'purchases',
          'expenses',
          'reports',
          'settings'
        ],
        isActive: true,
        tenantId: req.user.tenantId
      });
    }
    
    res.json(settings);
  } catch (error) {
    console.error('Error al obtener configuración:', error);
    res.status(500).json({ message: 'Error al obtener configuración', error: error.message });
  }
};

// @desc    Actualizar configuración del negocio
// @route   PUT /api/business-settings
// @access  Private (Admin)
exports.updateBusinessSettings = async (req, res) => {
  try {
    const { 
      businessName, 
      rut, 
      giro,
      address, 
      city, 
      region,
      phone, 
      email, 
      website,
      ticketFooter,
      showLogoOnTickets,
      taxRate
    } = req.body;
    
    let settings = await BusinessSettings.findOne({ isActive: true });
    
    if (!settings) {
      // Crear nueva configuración
      settings = await BusinessSettings.create({
        businessName: businessName || 'Mi Negocio',
        rut: rut || '00.000.000-0',
        giro: giro || '',
        address: address || '',
        city: city || '',
        region: region || '',
        phone: phone || '',
        email: email || '',
        website: website || '',
        ticketFooter: ticketFooter || '¡Gracias por su compra!',
        showLogoOnTickets: showLogoOnTickets !== undefined ? showLogoOnTickets : true,
        taxRate: taxRate || 19,
        sidebarOrder: req.body.sidebarOrder || [
          'dashboard',
          'pos',
          'inventory',
          'sales',
          'returns',
          'suppliers',
          'purchases',
          'expenses',
          'reports',
          'settings'
        ],
        isActive: true,
        tenantId: req.user.tenantId
      });
    } else {
      // Actualizar configuración existente
      if (businessName !== undefined) settings.businessName = businessName;
      if (rut !== undefined) settings.rut = rut;
      if (giro !== undefined) settings.giro = giro;
      if (address !== undefined) settings.address = address;
      if (city !== undefined) settings.city = city;
      if (region !== undefined) settings.region = region;
      if (phone !== undefined) settings.phone = phone;
      if (email !== undefined) settings.email = email;
      if (website !== undefined) settings.website = website;
      if (ticketFooter !== undefined) settings.ticketFooter = ticketFooter;
      if (showLogoOnTickets !== undefined) settings.showLogoOnTickets = showLogoOnTickets;
      if (taxRate !== undefined) settings.taxRate = taxRate;
      if (req.body.sidebarOrder !== undefined) settings.sidebarOrder = req.body.sidebarOrder;
      
      await settings.save();
    }
    
    res.json({
      message: 'Configuración actualizada exitosamente',
      settings
    });
  } catch (error) {
    console.error('Error al actualizar configuración:', error);
    res.status(500).json({ message: 'Error al actualizar configuración', error: error.message });
  }
};
