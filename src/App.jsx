import React from 'react';
import {api} from './api.js';
import {filtrarServicios,filtrarProductos,dinero,fechaLegible,referencia,fechasReserva,validarRegistro,datosFormulario} from './logica.js';
const publicas=['inicio','registro','login'];
const menu=[['dashboard','Inicio'],['mascotas','Mascotas'],['servicios','Servicios'],['reservas','Reservas'],['productos','Productos']];
export function Boton({children,onClick,tipo='primary',submit=false,disabled=false}) {
  return <button type={submit?'submit':'button'} className={'btn '+tipo} onClick={onClick} disabled={disabled}>{children}</button>;
}
export function Marca() { return <><div className="brand"><span className="pet">Pet</span><span className="care">Care</span></div><div className="tag">Tu espacio de confianza para consentir y cuidar a tu peludo.</div></>; }
export function Campo({titulo,nombre,tipo='text',valor='',opcional=false,opciones,...atributos}) {
  return <div className="field"><label htmlFor={nombre}>{titulo}</label>{opciones ? <select id={nombre} name={nombre} defaultValue={valor} required={!opcional} {...atributos}>{opciones.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select> : tipo==='textarea' ? <textarea id={nombre} name={nombre} defaultValue={valor} required={!opcional} {...atributos}/> : <input id={nombre} name={nombre} type={tipo} defaultValue={valor} required={!opcional} {...atributos}/>}</div>;
}
export function TarjetaReserva({reserva}) { return <><h3>{reserva.service}</h3><p><strong>Mascota:</strong> {reserva.pet}</p><p><strong>Fecha:</strong> {fechaLegible(reserva.day)}</p><p><strong>Hora:</strong> {reserva.slot}</p><p><strong>Valor:</strong> {dinero(reserva.price)}</p><p className="status">{reserva.status} · {referencia(reserva.id)}</p></>; }
export function ListaServicios({servicios,categoria,busqueda,elegir}) {
  const lista=filtrarServicios(servicios,categoria,busqueda);
  return <div className="catalogo" aria-live="polite">{lista.length ? lista.map(s=><article className="item service" key={s.id}><h3>{s.name}</h3><p className="muted">{s.title} · {s.location}</p><p className="muted">{s.hours} · ★ {s.rating}</p><p className="price">Desde {dinero(s.price)}</p><Boton onClick={()=>elegir(s)}>Ver detalle</Boton></article>) : <p>No se encontraron servicios. Prueba otra búsqueda.</p>}</div>;
}
// Un componente central administra las pantallas y los datos. Los componentes pequeños son reutilizables.
export default class App extends React.Component {
  state={pagina:'inicio',usuario:null,mascotas:[],servicios:[],productos:[],reservas:[],servicio:null,mascota:null,categoria:'',busqueda:'',categoriaProducto:'',confirmacion:null,fecha:fechasReserva().min,horarios:[],error:'',aviso:'',ocupado:false,cargando:true,cargandoHorarios:false,regreso:false};
  solicitudHorario=0;
  consulta=(ruta,datos)=> (this.props.consulta || api)(ruta,datos);
  async componentDidMount(){
    try {const {user}=await this.consulta('me'); if(user){await new Promise(resolve=>this.setState({usuario:user},resolve));await this.ir('dashboard');}}
    catch(e){this.setState({aviso:e.message});} finally{this.setState({cargando:false});}
  }
  componentDidUpdate(_,prev){if(prev.pagina!==this.state.pagina){const h=document.getElementById('titulo');if(h)h.focus();}}
  async ir(pagina){
    if(!publicas.includes(pagina)&&!this.state.usuario) pagina='login';
    if(['detalle','reserva'].includes(pagina)&&!this.state.servicio)pagina='servicios';
    try{
      const cambios={pagina,error:'',aviso:''};
      if(['dashboard','mascotas','reserva'].includes(pagina)) cambios.mascotas=await this.consulta('pets');
      if(pagina==='servicios') cambios.servicios=await this.consulta('services');
      if(pagina==='productos') cambios.productos=await this.consulta('products');
      if(pagina==='reservas') cambios.reservas=await this.consulta('bookings');
      await new Promise(resolve=>this.setState(cambios,resolve));
      if(pagina==='reserva') await this.horarios(this.state.fecha);
    }catch(e){this.setState({aviso:e.message});}
  }
  elegir=(servicio)=>{this.setState({servicio,fecha:fechasReserva().min},()=>this.ir('detalle'));};
  editar=(mascota=null)=>{this.setState({mascota,regreso:this.state.pagina==='reserva'},()=>this.ir('mascota'));};
  async horarios(fecha){
    const solicitud=++this.solicitudHorario;
    this.setState({fecha,horarios:[],cargandoHorarios:true,error:''});
    try{const horarios=fecha ? await this.consulta(`slots?service=${this.state.servicio.id}&day=${encodeURIComponent(fecha)}`):[];
      if(solicitud===this.solicitudHorario)this.setState({horarios,cargandoHorarios:false});
    }catch(e){if(solicitud===this.solicitudHorario)this.setState({error:e.message,cargandoHorarios:false});}
  }
  enviar=async(e,accion)=>{
    e.preventDefault(); if(this.state.ocupado)return;
    const datos=datosFormulario(e.currentTarget);this.setState({ocupado:true,error:''});
    try{await accion(datos);}catch(err){this.setState({error:err.message});}finally{this.setState({ocupado:false});}
  };
  acceso=async(datos,registro)=>{
    const {user}=await this.consulta(registro?'register':'login',registro?validarRegistro(datos):datos);
    // Esperar a que React actualice el usuario antes de navegar.
    await new Promise(resolve=>this.setState({usuario:user},resolve));await this.ir('dashboard');
  };
  guardar=async(datos)=>{await this.consulta('pets',datos);await this.ir(this.state.regreso?'reserva':'mascotas');this.setState({regreso:false,aviso:'Información de la mascota guardada.'});};
  reservar=async(datos)=>{
    const s=this.state.servicio;const mascota=this.state.mascotas.find(p=>String(p.id)===datos.pet_id);
    if(!mascota)throw new Error('Selecciona una mascota.');
    if(!datos.slot || !this.state.horarios.includes(datos.slot))throw new Error('Selecciona un horario disponible.');
    try{const b=await this.consulta('bookings',{...datos,service_id:s.id});this.setState({confirmacion:{id:b.id,service:s.name,pet:mascota.name,day:datos.day,slot:datos.slot,price:s.price,status:'Confirmada'}});await this.ir('confirmacion');}
    catch(e){await this.horarios(datos.day);throw e;}
  };
  salir=async()=>{try{await this.consulta('logout',{});this.solicitudHorario++;this.setState({usuario:null,mascotas:[],reservas:[],servicio:null,confirmacion:null,mascota:null,pagina:'inicio',aviso:'',error:'',categoria:'',busqueda:''});}catch(e){this.setState({aviso:e.message});}};
  titulo(texto){return <h2 id="titulo" tabIndex={-1}>{texto}</h2>;}
  formulario(accion,texto,campos){return <form onSubmit={e=>this.enviar(e,accion)}>{campos}{this.state.error&&<p className="error" role="alert">{this.state.error}</p>}<Boton submit disabled={this.state.ocupado}>{this.state.ocupado?'Guardando…':texto}</Boton></form>;}
  render(){
    const s=this.state;const ir=p=>()=>this.ir(p);const b=(texto,p,tipo)=> <Boton tipo={tipo} onClick={ir(p)}>{texto}</Boton>;const mascota=s.mascota||{};const servicio=s.servicio;let contenido;
    const back={registro:'inicio',login:'inicio',mascota:s.regreso?'reserva':'mascotas',detalle:'servicios',reserva:'detalle'}[s.pagina]||'dashboard';
    switch(s.pagina){
      case 'inicio': contenido=<><div className="hero hero-home"><img src="./assets/bienvenida.webp" alt="Perros y gatos PetCare"/></div><div className="content center"><Marca/><h1 id="titulo" tabIndex={-1}>Cuidar a tu peludo<br/> empieza aquí.</h1><p className="muted">Registra a tu mascota, encuentra servicios y organiza su próxima cita con PetCare.</p><div className="box"><strong>Su bienestar, paso a paso</strong><div>Registra · Encuentra · Reserva</div></div>{b('Comenzar','registro')}{b('Iniciar sesión','login','secondary')}<p className="muted demo">MVP académico · Datos de demostración · No uses datos personales reales.</p></div></>;break;
      case 'registro': contenido=<>{this.titulo('Registro del propietario')}<p className="muted">Crea tu cuenta para cuidar a tu mascota.</p>{this.formulario(d=>this.acceso(d,true),'Registrarme',<><Campo titulo="Nombre completo" nombre="name" maxLength={100}/><Campo titulo="Correo electrónico" nombre="email" tipo="email" maxLength={150}/><Campo titulo="Teléfono" nombre="phone" tipo="tel" maxLength={25}/><Campo titulo="Contraseña" nombre="password" tipo="password" minLength={8} maxLength={72} autoComplete="new-password"/><p className="muted">Mínimo 8 caracteres. Usa una contraseña exclusiva de prueba.</p><Campo titulo="Confirmar contraseña" nombre="confirm" tipo="password" minLength={8} autoComplete="new-password"/></>)}{b('Ya tengo una cuenta','login','secondary')}</>;break;
      case 'login': contenido=<>{this.titulo('Iniciar sesión')}<p className="muted">Qué bueno tenerte de vuelta.</p>{this.formulario(d=>this.acceso(d,false),'Ingresar',<><Campo titulo="Correo electrónico" nombre="email" tipo="email" autoComplete="username"/><Campo titulo="Contraseña" nombre="password" tipo="password" autoComplete="current-password"/></>)}{b('Registrarme','registro','secondary')}<div className="login-pet"><img src="./assets/gato.webp" alt="Gato negro"/></div></>;break;
      case 'dashboard': contenido=<>{this.titulo('Hola, '+s.usuario.name.split(' ')[0]+', te damos la bienvenida a PetCare')}<p className="muted">¿Qué necesitas hoy?</p><div className="card"><strong>{s.mascotas.length?'El bienestar de tu mascota':'Primero, registra a tu mascota'}</strong><p>{s.mascotas.length?`Tienes ${s.mascotas.length} mascota(s) registrada(s).`:'Así podrás agendar servicios y llevar su información.'}</p></div><Boton onClick={()=>this.editar()}>Registrar mascota</Boton><div className="dash-grid">{[['mascotas','🐾 Mis mascotas'],['servicios','Buscar servicios'],['reservas','Mis reservas'],['productos','Productos / Tienda']].map(([p,t])=><button key={p} className="menu" onClick={ir(p)}>{t}</button>)}</div><div className="hamster"><img src="./assets/hamster.webp" alt="Hámster"/></div></>;break;
      case 'mascota': contenido=<>{this.titulo(s.mascota?'Editar mascota':'Registrar mascota')}<p className="muted">Cuéntanos un poco sobre tu peludo.</p>{this.formulario(this.guardar,'Guardar mascota',<><input type="hidden" name="id" value={mascota.id||''} readOnly/><Campo titulo="Nombre de la mascota" nombre="name" valor={mascota.name} maxLength={80}/><Campo titulo="Especie" nombre="species" valor={mascota.species} opciones={[["","Selecciona"],...["Perro","Gato","Otro"].map(t=>[t,t])]}/><Campo titulo="Raza (opcional)" nombre="breed" valor={mascota.breed} opcional maxLength={80}/><Campo titulo="Edad en años" nombre="age" valor={mascota.age} tipo="number" min="0" max="100"/><Campo titulo="Observaciones (opcional)" nombre="notes" valor={mascota.notes} tipo="textarea" opcional rows="3" maxLength={500}/></>)}</>;break;
      case 'mascotas': contenido=<>{this.titulo('Mis mascotas')}<p className="muted">Consulta la información de tus compañeros.</p>{s.mascotas.length?s.mascotas.map(p=><article className="item" key={p.id}><h3>{p.name}</h3><p>{p.species}{p.breed?' · '+p.breed:''} · {p.age} año(s)</p>{p.notes&&<p>{p.notes}</p>}<Boton tipo="secondary" onClick={()=>this.editar(p)}>Editar información</Boton></article>):<p>Aún no tienes mascotas registradas. Agrega la primera.</p>}<Boton onClick={()=>this.editar()}>Registrar mascota</Boton></>;break;
      case 'servicios': contenido=<><div className="services-pet"><img src="./assets/perros.webp" alt="Perros"/></div>{this.titulo('Servicios')}<p className="muted">Encuentra el cuidado que tu mascota necesita.</p><label htmlFor="buscar">Buscar servicio</label><input id="buscar" className="search" placeholder="Servicio o ubicación…" value={s.busqueda} onChange={e=>this.setState({busqueda:e.target.value})}/><h3 className="small-heading">Categorías</h3><div className="cats">{['','Veterinaria','Peluquería','Guardería','Paseos'].map(c=><button key={c} className={'cat '+(s.categoria===c?'selected':'')} aria-pressed={s.categoria===c} onClick={()=>this.setState({categoria:c})}>{c||'Todos'}</button>)}</div><ListaServicios servicios={s.servicios} categoria={s.categoria} busqueda={s.busqueda} elegir={this.elegir}/><p className="muted demo">Catálogo ficticio para validar el MVP.</p></>;break;
      case 'detalle': contenido=<>{this.titulo('Detalle del servicio')}<div className="card"><strong>{servicio.category}</strong><h3>{servicio.name}</h3><p>{servicio.title}</p><p className="price">{dinero(servicio.price)}</p></div><article className="item"><h3>Información del servicio</h3><p>{servicio.description}</p><p><strong>Ubicación:</strong> {servicio.location}</p><p><strong>Horario:</strong> {servicio.hours}</p><p><strong>Calificación de ejemplo:</strong> ★ {servicio.rating} / 5</p></article>{b('Reservar servicio','reserva')}{b('Ver otros servicios','servicios','secondary')}</>;break;
      case 'reserva':{const rango=fechasReserva();contenido=<>{this.titulo('Reserva')}<p className="muted">Selecciona tu mascota, fecha y hora.</p><div className="card"><strong>{servicio.name}</strong><p>{servicio.title} · {dinero(servicio.price)}</p></div>{this.formulario(this.reservar,'Confirmar reserva',<><Campo titulo="Mascota" nombre="pet_id" valor={s.mascotas.length===1?String(s.mascotas[0].id):''} opciones={[["","Selecciona tu mascota"],...s.mascotas.map(p=>[String(p.id),p.name])]}/><button type="button" className="link" onClick={()=>this.editar()}>+ Registrar mascota</button><div className="field"><label htmlFor="day">Fecha</label><input id="day" type="date" name="day" min={rango.min} max={rango.max} value={s.fecha} onChange={e=>this.horarios(e.target.value)} required/></div><Campo key={s.fecha+'-'+s.horarios.join(',')} titulo="Horario disponible" nombre="slot" opciones={[["",s.cargandoHorarios?'Consultando disponibilidad…':s.horarios.length?'Selecciona un horario':'No hay horarios disponibles'],...s.horarios.map(h=>[h,h])]} disabled={s.cargandoHorarios}/></>)}<p className="muted demo">Reserva de demostración. No se envía a una clínica real.</p></>;break;}
      case 'confirmacion': contenido=<div className="center"><div className="check-circle" aria-hidden="true">✓</div>{this.titulo('¡Reserva confirmada!')}<p className="muted">Tu solicitud ha quedado registrada en PetCare.</p><div className="card confirmation"><TarjetaReserva reserva={s.confirmacion}/></div>{b('Ver mis reservas','reservas')}{b('Volver al inicio','dashboard','secondary')}</div>;break;
      case 'reservas': contenido=<>{this.titulo('Mis reservas')}<p className="muted">Consulta tus solicitudes registradas.</p>{s.reservas.length?s.reservas.map(r=><article className="item" key={r.id}><TarjetaReserva reserva={r}/></article>):<p>Todavía no tienes reservas.</p>}{b('Buscar servicios','servicios')}</>;break;
      case 'productos': contenido=<>{this.titulo('Productos')}<p className="muted">Todo para consentir a tu peludo.</p><label htmlFor="categoriaProducto">Categoría</label><select id="categoriaProducto" value={s.categoriaProducto} onChange={e=>this.setState({categoriaProducto:e.target.value})}>{['','Alimentos','Accesorios','Higiene','Medicamentos'].map(c=><option key={c} value={c}>{c||'Todas'}</option>)}</select><div className="catalogo">{filtrarProductos(s.productos,s.categoriaProducto).map(p=><article className="item" key={p.id}><h3>{p.name}</h3><p>{p.category}</p><p className="price">{dinero(p.price)}</p></article>)}</div><p className="muted demo">Catálogo de demostración. No incluye compras ni pagos.</p></>;break;
      default: contenido=null;
    }
    return <div className="wrap"><main className={'phone '+(s.pagina==='inicio'?'bienvenida':'')}>
      {s.cargando?<div className="content" role="status">Cargando PetCare…</div>:<><section className="screen active" key={s.pagina}>{s.pagina==='inicio'?contenido:<><header className="top"><div className="topline">{s.pagina!=='dashboard'?<button className="back" onClick={ir(back)}>← {back==='dashboard'?'Inicio':'Volver'}</button>:<span/>}{s.usuario&&<button className="link" onClick={this.salir}>Cerrar sesión</button>}</div><Marca/></header><div className="content">{contenido}</div></>}</section>{s.usuario&&!publicas.includes(s.pagina)&&<nav aria-label="Navegación principal">{menu.map(([p,t])=><button key={p} aria-current={s.pagina===p?'page':undefined} onClick={ir(p)}>{t}</button>)}</nav>}</>}{s.aviso&&<p id="notice" role="status" onClick={()=>this.setState({aviso:''})}>{s.aviso} <button className="cerrar-aviso" aria-label="Cerrar aviso">×</button></p>}</main></div>;
  }
}
