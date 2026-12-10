// El navegador se comunica con PHP; PHP es quien guarda los datos en MySQL.
export async function api(ruta, datos, enviar = fetch) {
  const [nombre,consulta] = ruta.split('?');
  const opciones = datos === undefined ? {credentials:'same-origin'} : {method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)};
  const respuesta = await enviar('/api/index.php?route='+encodeURIComponent(nombre)+(consulta?'&'+consulta:''),opciones);
  let resultado;
  try { resultado = await respuesta.json(); } catch { throw new Error('No se pudo leer la respuesta del servidor.'); }
  if (!respuesta.ok) throw new Error(resultado.error || 'No fue posible realizar la operación.');
  return resultado;
}
