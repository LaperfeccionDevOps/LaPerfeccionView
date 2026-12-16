import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pencil } from 'lucide-react';
import AlertaComercial from './AlertaComercial';
import SeguimientosLead from './SeguimientosLead';
import AdjuntosLead from './AdjuntosLead';
import CotizacionesLead from './CotizacionesLead';
import EstadoLead from './EstadoLead';
import { usePermisosComercial } from './PermisosComercial';
import { obtenerLead, actualizarLead, obtenerOrigenesLead, obtenerLineasNegocio } from '@/services/comercialService';

const campo = 'w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-3 text-base sm:text-sm disabled:bg-gray-50 disabled:text-gray-700';
const campos = [['RazonSocial','Razón social',300,'text'],['NombreContacto','Nombre del contacto',250,'text'],['TelefonoContacto','Teléfono',100,'tel'],['CorreoElectronico','Correo electrónico',254,'email'],['OportunidadSAP','Oportunidad SAP',100,'text'],['Descripcion','Descripción',null,'textarea'],['Comentarios','Comentarios',null,'textarea']];
const finales = ['GANADA','PERDIDA','CANCELADA','NO_COTIZADO'];
const fecha = v => v ? new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Bogota'}).format(new Date(v)) : '—';
export default function GestionLeadView({ idLead, onVolver }) {
  const { puedeConsultar, puedeGestionar } = usePermisosComercial();
  const [lead,setLead] = useState(null);
  const [datos,setDatos] = useState({});
  const [catalogos,setCatalogos] = useState({origenes:[],lineas:[]});
  const [editando,setEditando] = useState(false);
  const [guardando,setGuardando] = useState(false);
  const [cerrandoLead,setCerrandoLead] = useState(false);
  const [cargando,setCargando] = useState(true);
  const [error,setError] = useState('');
  const [alerta,setAlerta] = useState(null);
  const [revision,setRevision] = useState(0);
  const bloqueo = useRef(false);
  useEffect(() => {
    if (!puedeConsultar) return;
    let vigente = true;
    setCargando(true); setError(''); setLead(null); setEditando(false);
    obtenerLead(idLead).then(l => { if(vigente) {setLead(l);setDatos(l);} })
      .catch(e => {if(vigente) setError(e.message || 'No fue posible consultar el Lead.');})
      .finally(() => {if(vigente) setCargando(false);});
    return () => {vigente=false;};
  },[idLead,puedeConsultar,revision]);
  const editable = puedeGestionar && lead && !finales.includes(lead.CodigoEstado);
  const actualizarVistaLead = (actualizado) => {
    if (!actualizado || actualizado.IdLead !== idLead) return;
    const aplicar = actual => {
      if (actual?.IdLead !== actualizado.IdLead) return actual;
      if (finales.includes(actual.CodigoEstado) && actual.CodigoEstado !== actualizado.CodigoEstado) return actual;
      if (actual.FechaActualizacion && actualizado.FechaActualizacion &&
          new Date(actual.FechaActualizacion) > new Date(actualizado.FechaActualizacion)) return actual;
      return actualizado;
    };
    setLead(aplicar);
    if (!editando) setDatos(aplicar);
  };
  const iniciarEdicion = async () => {
    if(!editable || bloqueo.current || cerrandoLead) return;
    bloqueo.current=true;setGuardando(true);
    try {
      const [origenes,lineas] = await Promise.all([obtenerOrigenesLead(),obtenerLineasNegocio()]);
      setCatalogos({origenes:origenes.filter(x=>x.Activo),lineas:lineas.filter(x=>x.Activo)});
      setDatos({...lead});setEditando(true);
    } catch(e) {setAlerta({tipo:'error',titulo:'No fue posible editar',mensaje:e.message});}
    finally {bloqueo.current=false;setGuardando(false);}
  };
  const cambiar = e => setDatos(d=>({...d,[e.target.name]:e.target.value}));
  const guardar = async e => {
    e.preventDefault(); if(!editable || !editando || bloqueo.current) return;
    const payload={};
    for(const [k] of campos){const v=String(datos[k]??'').trim()||null;if(v!==(lead[k]??null)) payload[k]=v;}
    for(const k of ['IdOrigenLead','IdLineaNegocio']){const v=Number(datos[k]);if(v!==lead[k])payload[k]=v;}
    if(!String(datos.RazonSocial??'').trim()) return;
    if(!Object.keys(payload).length){setEditando(false);return;}
    bloqueo.current=true;setGuardando(true);
    try {const actualizado=await actualizarLead(idLead,payload);setLead(actualizado);setDatos(actualizado);setEditando(false);setAlerta({tipo:'exito',titulo:'¡Actualización exitosa!',mensaje:'Los datos del Lead se guardaron correctamente.'});}
    catch(e){setAlerta({tipo:'error',titulo:'No fue posible actualizar',mensaje:e.message});}
    finally{bloqueo.current=false;setGuardando(false);}
  };
  if(!puedeConsultar)return null;
  return <section className="min-w-0 space-y-5">
    <AlertaComercial abierta={!!alerta} tipo={alerta?.tipo} titulo={alerta?.titulo} mensaje={alerta?.mensaje} onCerrar={()=>setAlerta(null)}/>
    <button type="button" disabled={guardando || cerrandoLead} onClick={onVolver} className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm"><ArrowLeft className="h-4 w-4"/> Volver a consultar Leads</button>
    {cargando ? <p role="status">Consultando Lead...</p> : error ? <p role="alert" className="text-red-700">{error} <button type="button" onClick={()=>setRevision(n=>n+1)} className="underline">Reintentar</button></p> : lead && <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-4">
        <div className="min-w-0"><p className="text-sm text-emerald-800">Lead #{lead.IdLead}</p><h2 className="break-words text-xl font-bold">{lead.RazonSocial}</h2><p className="text-sm">{lead.NombreEstado} · {lead.DiasGestion} día(s)</p></div>
        {editable && !editando && <button type="button" disabled={guardando || cerrandoLead} onClick={iniciarEdicion} className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm text-white"><Pencil className="h-4 w-4"/> Editar información</button>}
      </div>
      <dl className="grid grid-cols-1 gap-3 rounded-xl border p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">{[['Fecha de registro',fecha(lead.FechaCreacion)],['Responsable',lead.NombreResponsable],['Creado por',lead.NombreCreador],['Última actualización',fecha(lead.FechaActualizacion)]].map(([k,v])=><div key={k}><dt className="text-gray-500">{k}</dt><dd className="break-words font-medium">{v||'—'}</dd></div>)}</dl>
      <h3 className="font-semibold">Información general</h3>
      <form onSubmit={guardar}><fieldset disabled={!editando||!editable||guardando} className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
        {[['IdOrigenLead','Origen del Lead','NombreOrigen',catalogos.origenes],['IdLineaNegocio','Línea de negocio','NombreLineaNegocio',catalogos.lineas]].map(([k,label,nombre,opciones])=><label key={k} className="min-w-0 text-sm font-medium">{label}{editando?<select name={k} value={datos[k]} onChange={cambiar} className={campo} required>{!opciones.some(x=>x[k]===lead[k])&&<option value={lead[k]}>{lead[nombre]}</option>}{opciones.map(x=><option key={x[k]} value={x[k]}>{x.Nombre}</option>)}</select>:<input className={campo} value={lead[nombre]||''} readOnly/>}</label>)}
        {campos.map(([k,label,maxLength,type])=><label key={k} className={`min-w-0 text-sm font-medium ${type==='textarea'||k==='RazonSocial'?'md:col-span-2':''}`}>{label}{type==='textarea'?<textarea name={k} rows={3} value={datos[k]??''} onChange={cambiar} className={campo}/>:<input name={k} type={type} maxLength={maxLength} required={k==='RazonSocial'} value={datos[k]??''} onChange={cambiar} className={campo}/>}</label>)}
        {editando&&editable&&<div className="flex flex-wrap justify-end gap-2 md:col-span-2"><button type="button" onClick={()=>{setDatos(lead);setEditando(false);}} className="rounded-lg border px-4 py-2">Cancelar</button><button type="submit" className="rounded-lg bg-emerald-700 px-5 py-2 text-white">{guardando?'Guardando...':'Guardar cambios'}</button></div>}
      </fieldset></form>
      {!editable&&<p className="text-sm text-gray-500">Información de solo consulta.</p>}
      <SeguimientosLead key={lead.IdLead} idLead={lead.IdLead} esFinal={finales.includes(lead.CodigoEstado)} />
      <AdjuntosLead key={`adjuntos-${lead.IdLead}`} idLead={lead.IdLead} esFinal={finales.includes(lead.CodigoEstado)} />
      <CotizacionesLead key={`cotizaciones-${lead.IdLead}`} idLead={lead.IdLead} esFinal={finales.includes(lead.CodigoEstado)} correoLead={lead.CorreoElectronico} idCotizacionAceptada={lead.CodigoEstado === 'GANADA' ? lead.IdCotizacionAceptada : null} onLeadActualizado={actualizarVistaLead} />
      <EstadoLead key={`estado-${lead.IdLead}`} lead={lead} bloqueado={editando || guardando} onLeadActualizado={actualizarVistaLead} onCierreEnCurso={setCerrandoLead} />
    </>}
  </section>;
}
