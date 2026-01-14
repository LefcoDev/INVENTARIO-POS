// Formatear precio en CLP
export const formatCLP = (amount) => {
  return `$ ${amount.toLocaleString('es-CL')}`;
};

// Formatear fecha
export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

// Formatear fecha y hora
export const formatDateTime = (date) => {
  return new Date(date).toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Calcular precio neto e IVA desde precio bruto
export const calculateTaxes = (brutAmount) => {
  const neto = brutAmount / 1.19;
  const iva = neto * 0.19;
  return {
    neto: Math.round(neto),
    iva: Math.round(iva),
    bruto: brutAmount
  };
};
