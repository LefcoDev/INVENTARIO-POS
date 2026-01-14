const validateRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401);
      throw new Error('No autorizado');
    }

    // Comparación case-insensitive de roles
    const userRoleLower = req.user.role ? req.user.role.toLowerCase() : '';
    const rolesLower = roles.map(r => r.toLowerCase());

    if (!rolesLower.includes(userRoleLower)) {
      res.status(403);
      throw new Error('No tiene permisos para realizar esta acción');
    }

    next();
  };
};

module.exports = { validateRole };
