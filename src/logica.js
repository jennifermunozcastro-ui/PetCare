// Funciones independientes de la interfaz: fáciles de probar y explicar.
export function filtrarServicios(servicios, categoria, busqueda) {
  const texto = busqueda.trim().toLocaleLowerCase('es');
  return servicios.filter(s => (!categoria || s.category === categoria) &&
    (!texto || [s.name,s.title,s.location,s.category].join(' ').toLocaleLowerCase('es').includes(texto)));
}
export function filtrarProductos(productos, categoria) {
  return productos.filter(p => !categoria || p.category === categoria);
}
export function dinero(valor) {
  return valor == null ? 'Consultar' : new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(valor);
}
export function fechaLegible(valor) {
  return new Date(valor+'T12:00:00').toLocaleDateString('es-CO',{year:'numeric',month:'long',day:'numeric'});
}
export function referencia(id) { return 'PC-'+String(id).padStart(4,'0'); }
export function fechasReserva(ahora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(ahora);
  const obtener = tipo => partes.find(p=>p.type===tipo).value;
  const hoy = `${obtener('year')}-${obtener('month')}-${obtener('day')}`;
  const limite = new Date(hoy+'T12:00:00Z'); limite.setUTCDate(limite.getUTCDate()+90);
  return {min:hoy,max:limite.toISOString().slice(0,10)};
}
export function validarRegistro(datos) {
  if (datos.password !== datos.confirm) throw new Error('Las contraseñas no coinciden.');
  const {confirm,...registro}=datos; return registro;
}
export function datosFormulario(formulario) { return Object.fromEntries(new FormData(formulario)); }
