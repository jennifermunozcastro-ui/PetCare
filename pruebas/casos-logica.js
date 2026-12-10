import {filtrarServicios,filtrarProductos,dinero,fechaLegible,referencia,fechasReserva,validarRegistro,datosFormulario} from '../src/logica.js';
import {api} from '../src/api.js';
const servicios=[{name:'Clínica Max',title:'Consulta',location:'Bogotá',category:'Veterinaria'},{name:'Baño',title:'Peluquería',location:'Cali',category:'Peluquería'}];
// Los casos se ejecutan tanto con Node (sin instalar nada) como con Vitest.
export function casos(test,assert){
 test('Sin filtro muestra todos',()=>assert.equal(filtrarServicios(servicios,'','').length,2));
 test('Filtra por categoría',()=>assert.deepEqual(filtrarServicios(servicios,'Veterinaria',''),[servicios[0]]));
 test('Busca sin distinguir mayúsculas y espacios',()=>assert.deepEqual(filtrarServicios(servicios,'',' BOGOTÁ '),[servicios[0]]));
 test('Categoría y texto incompatibles: lista vacía',()=>assert.deepEqual(filtrarServicios(servicios,'Veterinaria','baño'),[]));
 test('Productos: todos y categoría',()=>{const p=[{category:'Alimentos'},{category:'Higiene'}];assert.equal(filtrarProductos(p,'').length,2);assert.deepEqual(filtrarProductos(p,'Higiene'),[p[1]]);});
 test('Precio definido y precio por consultar',()=>{assert.match(dinero(50000),/50[.,]000/);assert.equal(dinero(null),'Consultar');});
 test('Fecha y referencia legibles',()=>{assert.match(fechaLegible('2026-12-10'),/10 de diciembre de 2026/);assert.equal(referencia(1),'PC-0001');assert.equal(referencia(12345),'PC-12345');});
 test('Fecha local de Bogotá y máximo 90 días',()=>assert.deepEqual(fechasReserva(new Date('2026-12-10T02:00:00Z')),{min:'2026-12-09',max:'2027-03-09'}));
 test('Registro válido: no envía confirmación al servidor',()=>assert.deepEqual(validarRegistro({name:'Laura',password:'abc12345',confirm:'abc12345'}),{name:'Laura',password:'abc12345'}));
 test('Registro inválido: contraseñas distintas',()=>assert.throws(()=>validarRegistro({password:'a',confirm:'b'}),/no coinciden/));
 test('API GET: ruta, parámetros y sesión',async()=>{const resultado=await api('slots?service=2&day=2026-12-10',undefined,async(url,op)=>{assert.equal(url,'/api/index.php?route=slots&service=2&day=2026-12-10');assert.equal(op.credentials,'same-origin');return {ok:true,json:async()=>['08:00']};});assert.deepEqual(resultado,['08:00']);});
 test('API POST: JSON y método',async()=>{await api('pets',{name:'Max'},async(url,op)=>{assert.equal(url,'/api/index.php?route=pets');assert.equal(op.method,'POST');assert.equal(op.headers['Content-Type'],'application/json');assert.deepEqual(JSON.parse(op.body),{name:'Max'});return {ok:true,json:async()=>({id:1})};});});
 test('API: error informado por el servidor',async()=>assert.rejects(api('login',{},async()=>({ok:false,json:async()=>({error:'Incorrecto'})})),/Incorrecto/));
 test('API: error sin mensaje',async()=>assert.rejects(api('login',{},async()=>({ok:false,json:async()=>({})})),/No fue posible/));
 test('API: respuesta no JSON',async()=>assert.rejects(api('me',undefined,async()=>({ok:true,json:async()=>{throw Error('JSON');}})),/No se pudo leer/));
 test('API: falla de red',async()=>assert.rejects(api('me',undefined,async()=>{throw Error('Sin conexión');}),/Sin conexión/));
}
