const validarRut = (rut) => {
  if (!rut) return false;
  
  const clean = String(rut).replace(/[^0-9kK]/g, '');
  if (clean.length < 2) return false;
  
  const cuerpo = clean.slice(0, -1);
  const dv = clean.slice(-1).toUpperCase();
  
  let suma = 0;
  let multiplo = 2;
  
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += parseInt(cuerpo[i]) * multiplo;
    multiplo = multiplo === 7 ? 2 : multiplo + 1;
  }
  
  const dvEsperado = 11 - (suma % 11);
  const dvCalculado = dvEsperado === 11 ? '0' : dvEsperado === 10 ? 'K' : String(dvEsperado);
  
  return dv === dvCalculado;
};

const formatearRut = (rut) => {
  if (!rut) return '';
  
  const clean = String(rut).replace(/[^0-9kK]/g, '');
  if (clean.length < 2) return clean;
  
  const cuerpo = clean.slice(0, -1);
  const dv = clean.slice(-1).toUpperCase();
  
  const cuerpoFormateado = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cuerpoFormateado}-${dv}`;
};

const normalizarRut = (rut) => {
  if (!rut) return '';
  return String(rut).replace(/[^0-9kK]/g, '').toUpperCase();
};

module.exports = { validarRut, formatearRut, normalizarRut };
