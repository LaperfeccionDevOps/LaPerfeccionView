import React, { useEffect, useRef, useState } from 'react';
import AlertaComercial from './AlertaComercial';
import ConsultaLeadsView from './ConsultaLeadsView';
import GestionLeadView from './GestionLeadView';
import { usePermisosComercial } from './PermisosComercial';
import { obtenerOrigenesLead, obtenerLineasNegocio, crearLead } from '@/services/comercialService';

const inicial = { IdOrigenLead: '', RazonSocial: '', IdLineaNegocio: '', Descripcion: '', NombreContacto: '', TelefonoContacto: '', CorreoElectronico: '', Comentarios: '', OportunidadSAP: '' };
const campo = 'w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-3 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600';
const fecha = () => new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', dateStyle: 'long' }).format(new Date());

export default function CreacionLeadsView() {
  const { puedeCrearLead, puedeConsultar } = usePermisosComercial();
  const [vista, setVista] = useState('crear');
  const [leadSeleccionado, setLeadSeleccionado] = useState(null);
  const [datos, setDatos] = useState(inicial);
  const [origenes, setOrigenes] = useState([]);
  const [lineas, setLineas] = useState([]);
  const [buscarLinea, setBuscarLinea] = useState('');
  const [cargando, setCargando] = useState(true);
  const [errorCatalogos, setErrorCatalogos] = useState('');
  const [intento, setIntento] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [resultado, setResultado] = useState(null);
  const bloqueo = useRef(false);
  useEffect(() => {
    if (!puedeCrearLead) return;
    let vigente = true;
    setCargando(true); setErrorCatalogos('');
    Promise.all([obtenerOrigenesLead(), obtenerLineasNegocio()]).then(([o,l]) => {
      if (!vigente) return;
      setOrigenes(o.filter(x => x.Activo)); setLineas(l.filter(x => x.Activo));
    }).catch(e => { if (vigente) setErrorCatalogos(e.message || 'No fue posible cargar los catálogos.'); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [puedeCrearLead, intento]);
  const cambiar = (e) => { const { name, value } = e.target; setDatos(d => ({ ...d, [name]: value })); };
  const guardar = async (e) => {
    e.preventDefault();
    if (!puedeCrearLead || bloqueo.current || cargando || errorCatalogos) return;
    setError(''); setResultado(null);
    if (!datos.RazonSocial.trim() || !datos.IdOrigenLead || !datos.IdLineaNegocio) { setError('Complete los campos obligatorios.'); return; }
    bloqueo.current = true; setGuardando(true);
    try {
      const payload = Object.fromEntries(Object.entries(datos).map(([k,v]) => [k, k === 'IdOrigenLead' || k === 'IdLineaNegocio' ? Number(v) : v.trim() || null]));
      const creado = await crearLead(payload);
      setResultado(creado); setDatos(inicial); setBuscarLinea('');
    } catch (e) { setError(e.message || 'No fue posible confirmar el registro. Consulte antes de reintentar.'); }
    finally { bloqueo.current = false; setGuardando(false); }
  };
  const mostrarCrear = puedeCrearLead && (vista === 'crear' || !puedeConsultar);
  const lineasVisibles = lineas.filter(x => String(x.IdLineaNegocio) === datos.IdLineaNegocio || x.Nombre.toLocaleLowerCase('es').includes(buscarLinea.toLocaleLowerCase('es')));
  return <section className="w-full min-w-0 rounded-xl border-t-4 border-emerald-700 bg-white p-3 shadow-sm sm:p-5 lg:p-6">
    <AlertaComercial
      abierta={!!resultado}
      tipo="exito"
      titulo="¡Creación exitosa!"
      mensaje="El Lead se ha registrado correctamente."
      detalle={resultado && <div className="space-y-2">
        <p className="text-xs text-gray-500">Número de Lead</p>
        <p className="text-3xl font-bold text-emerald-700">#{resultado.IdLead}</p>
        <p className="break-words font-semibold">{resultado.RazonSocial}</p>
        <p className="text-xs text-gray-600">Estado: Pendiente cotizar</p>
      </div>}
      onCerrar={() => setResultado(null)}
    />
    <AlertaComercial
      abierta={!!error}
      tipo="error"
      titulo="No fue posible registrar el Lead"
      mensaje={error}
      onCerrar={() => setError('')}
    />
    <h1 className="text-xl font-bold text-gray-900">Creación de Leads</h1>
    <p className="mt-1 text-sm text-gray-500">Registro y consulta de oportunidades comerciales.</p>
    <div className="my-5 flex flex-wrap gap-2">
      {puedeCrearLead && <button type="button" disabled={guardando} onClick={() => {setLeadSeleccionado(null);setVista('crear');}} className={`rounded-full px-5 py-2 text-sm font-medium ${mostrarCrear ? 'bg-emerald-700 text-white' : 'border text-gray-700'}`}>+ Crear Lead</button>}
      {puedeConsultar && <button type="button" disabled={guardando} onClick={() => {setLeadSeleccionado(null);setVista('consultar');}} className={`rounded-full px-5 py-2 text-sm font-medium ${!mostrarCrear ? 'bg-emerald-700 text-white' : 'border text-gray-700'}`}>Consultar Leads</button>}
    </div>
    {mostrarCrear ? <>
      {errorCatalogos && <div role="alert" className="mb-3 text-red-700">{errorCatalogos} <button type="button" className="underline" onClick={() => setIntento(n => n+1)}>Reintentar</button></div>}
      {cargando && <p role="status">Cargando catálogos...</p>}
      <form onSubmit={guardar}>
        <fieldset disabled={guardando || cargando || !!errorCatalogos} className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
          <label className="text-sm font-medium">Fecha de registro (automática)<input className={campo} value={fecha()} readOnly /></label>
          <label className="text-sm font-medium">Origen del Lead *<select className={campo} name="IdOrigenLead" value={datos.IdOrigenLead} onChange={cambiar} required><option value="">Seleccione</option>{origenes.map(x => <option key={x.IdOrigenLead} value={x.IdOrigenLead}>{x.Nombre}</option>)}</select></label>
          <label className="text-sm font-medium md:col-span-2">Razón social *<input className={campo} name="RazonSocial" value={datos.RazonSocial} onChange={cambiar} maxLength={300} required /></label>
          <div className="md:col-span-2 space-y-2"><label className="block text-sm font-medium">Buscar línea de negocio<input className={campo} value={buscarLinea} onChange={e => setBuscarLinea(e.target.value)} placeholder="Escriba para filtrar" /></label><label className="block text-sm font-medium">Línea de negocio *<select className={campo} name="IdLineaNegocio" value={datos.IdLineaNegocio} onChange={cambiar} required><option value="">Seleccione</option>{lineasVisibles.map(x => <option key={x.IdLineaNegocio} value={x.IdLineaNegocio}>{x.Nombre}</option>)}</select></label></div>
          <label className="text-sm font-medium md:col-span-2">Descripción<textarea className={campo} name="Descripcion" value={datos.Descripcion} onChange={cambiar} rows={3} /></label>
          {[['NombreContacto','Nombre del contacto',250,'text'],['TelefonoContacto','Teléfono',100,'tel'],['CorreoElectronico','Correo electrónico',254,'email'],['OportunidadSAP','Oportunidad SAP',100,'text']].map(([name,label,maxLength,type]) => <label key={name} className="text-sm font-medium">{label}<input className={campo} name={name} type={type} maxLength={maxLength} value={datos[name]} onChange={cambiar} /></label>)}
          <label className="text-sm font-medium md:col-span-2">Comentarios<textarea className={campo} name="Comentarios" value={datos.Comentarios} onChange={cambiar} rows={3} /></label>
          <p className="text-xs text-gray-500 md:col-span-2">El responsable, la fecha definitiva y el estado Pendiente cotizar se asignan automáticamente al guardar. Los campos con * son obligatorios.</p>
          <div className="flex flex-wrap justify-end gap-2 md:col-span-2"><button type="button" className="rounded-lg border px-4 py-2 text-sm" onClick={() => {setDatos(inicial);setBuscarLinea('');setError('');setResultado(null);}}>Limpiar</button><button type="submit" className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white disabled:opacity-50">{guardando ? 'Guardando...' : 'Guardar Lead'}</button></div>
        </fieldset>
      </form>
    </> : puedeConsultar ? leadSeleccionado !== null ? <GestionLeadView key={leadSeleccionado} idLead={leadSeleccionado} onVolver={() => setLeadSeleccionado(null)} /> : <ConsultaLeadsView onSeleccionar={setLeadSeleccionado} /> : null}
  </section>;
}
