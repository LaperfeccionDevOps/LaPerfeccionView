import React, { useEffect, useState } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import { usePermisosComercial } from './PermisosComercial';
import { listarLeads } from '@/services/comercialService';

const estados = [
  ['TODOS', 'Todos'], ['PENDIENTE_COTIZAR', 'Pendiente cotizar'],
  ['COTIZADO', 'Cotizado'], ['GANADA', 'Ganada'], ['PERDIDA', 'Perdida'],
  ['CANCELADA', 'Cancelada'], ['NO_COTIZADO', 'No cotizado'],
];
const estadosGestionables = new Set(['PENDIENTE_COTIZAR', 'COTIZADO']);
const limite = 20;
const fecha = valor => valor ? new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', dateStyle: 'short' }).format(new Date(valor)) : '—';
const boton = 'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:opacity-50';

export default function ConsultaLeadsView({ onSeleccionar }) {
  const { puedeConsultar, puedeGestionar } = usePermisosComercial();
  const [filtro, setFiltro] = useState({ estado: 'PENDIENTE_COTIZAR', buscar: '', offset: 0 });
  const [texto, setTexto] = useState('');
  const [filas, setFilas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!puedeConsultar) return;
    const controller = new AbortController();
    let vigente = true;
    setCargando(true); setError(''); setFilas([]);
    listarLeads({ ...filtro, limite: limite + 1, signal: controller.signal })
      .then(datos => { if (vigente) setFilas(datos); })
      .catch(e => { if (vigente && e.name !== 'AbortError') setError(e.message || 'No fue posible consultar los Leads.'); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; controller.abort(); };
  }, [puedeConsultar, filtro, revision]);
  if (!puedeConsultar) return null;
  const buscar = e => { e.preventDefault(); setFiltro(f => ({ ...f, buscar: texto.trim(), offset: 0 })); };
  return (
    <section className="min-w-0 space-y-4" aria-label="Consultar Leads">
      <form onSubmit={buscar} className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 basis-full items-center sm:basis-auto sm:flex-1 gap-2 rounded-lg border border-gray-300 bg-white px-3">
          <Search className="h-4 w-4 text-gray-500" />
          <input aria-label="Buscar por razón social" value={texto} maxLength={300} onChange={e => setTexto(e.target.value)} placeholder="Buscar por razón social..." className="min-w-0 flex-1 bg-white py-2 text-sm outline-none" />
        </div>
        <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm text-white">Buscar</button>
        <button type="button" className={boton} onClick={() => { setTexto(''); setFiltro({ estado: 'PENDIENTE_COTIZAR', buscar: '', offset: 0 }); }}>Limpiar</button>
        <button type="button" className={boton} onClick={() => setRevision(r => r + 1)} aria-label="Actualizar consulta"><RefreshCw className="h-4 w-4" /></button>
      </form>
      <div className="flex flex-wrap gap-2" aria-label="Filtrar por estado">
        {estados.map(([codigo, nombre]) => <button key={codigo} type="button" aria-pressed={filtro.estado === codigo} onClick={() => setFiltro(f => ({ ...f, estado: codigo, offset: 0 }))} className={`rounded-full border px-3 py-2 text-xs font-medium ${filtro.estado === codigo ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-gray-200 bg-white text-gray-700'}`}>{nombre}</button>)}
      </div>
      {cargando ? <p role="status" className="py-8 text-center text-sm text-gray-500">Consultando Leads...</p> : error ? <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error} <button type="button" className="underline" onClick={() => setRevision(r => r + 1)}>Reintentar</button></div> : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-gray-200 xl:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-sm text-gray-600"><tr>{['ID','Fecha','Razón social','Origen','Línea de negocio','Responsable','Estado','Días', ...(onSeleccionar ? ['Acción'] : [])].map(t => <th key={t} scope="col" className="px-3 py-3">{t}</th>)}</tr></thead>
              <tbody className="divide-y divide-gray-100">
                {filas.slice(0, limite).map(l => <tr key={l.IdLead} className="bg-white hover:bg-gray-50">
                  <td className="px-3 py-3">#{l.IdLead}</td><td className="whitespace-nowrap px-3 py-3">{fecha(l.FechaCreacion)}</td><td className="px-3 py-3 font-medium">{l.RazonSocial}</td><td className="px-3 py-3">{l.NombreOrigen}</td><td className="px-3 py-3">{l.NombreLineaNegocio}</td><td className="px-3 py-3">{l.NombreResponsable}</td><td className="px-3 py-3"><span className="inline-block rounded-full bg-gray-100 px-2 py-1 text-xs">{l.NombreEstado}</span></td><td className="px-3 py-3 font-semibold text-emerald-700">{l.DiasGestion}</td>
                  {onSeleccionar && <td className="px-3 py-3"><button type="button" className="font-medium text-emerald-700" onClick={() => onSeleccionar(l.IdLead)}>{puedeGestionar && estadosGestionables.has(l.CodigoEstado) ? 'Gestionar' : 'Ver'}</button></td>}
                </tr>)}
                {!filas.length && <tr><td colSpan={onSeleccionar ? 9 : 8} className="p-8 text-center text-gray-500">No se encontraron Leads.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
            {filas.slice(0, limite).map(l => (
              <article key={l.IdLead} className="min-w-0 space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
                  <span>#{l.IdLead} · {fecha(l.FechaCreacion)}</span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">{l.DiasGestion} {l.DiasGestion === 1 ? 'día' : 'días'}</span>
                </div>
                <h3 className="break-words text-base font-semibold text-gray-900">{l.RazonSocial}</h3>
                <span className="inline-block rounded-full bg-gray-100 px-3 py-1 text-sm">{l.NombreEstado}</span>
                <dl className="space-y-2 break-words text-sm">
                  {[[ 'Origen', l.NombreOrigen ], [ 'Línea de negocio', l.NombreLineaNegocio ], [ 'Responsable', l.NombreResponsable ]].map(([nombre, valor]) => (
                    <div key={nombre}><dt className="text-xs text-gray-500">{nombre}</dt><dd className="font-medium text-gray-800">{valor || '—'}</dd></div>
                  ))}
                </dl>
                {onSeleccionar && <button type="button" className="w-full rounded-lg bg-emerald-700 px-4 py-3 text-sm font-medium text-white" onClick={() => onSeleccionar(l.IdLead)}>{puedeGestionar && estadosGestionables.has(l.CodigoEstado) ? 'Gestionar' : 'Ver'}</button>}
              </article>
            ))}
            {!filas.length && <p className="p-6 text-center text-sm text-gray-500">No se encontraron Leads.</p>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
            <span>{filas.length ? `${filtro.offset + 1}–${filtro.offset + Math.min(filas.length, limite)} registros` : 'Sin registros'}</span>
            <div className="flex gap-2"><button type="button" className={boton} disabled={!filtro.offset} onClick={() => setFiltro(f => ({ ...f, offset: Math.max(0, f.offset - limite) }))}>Anterior</button><button type="button" className={boton} disabled={filas.length <= limite} onClick={() => setFiltro(f => ({ ...f, offset: f.offset + limite }))}>Siguiente</button></div>
          </div>
        </>
      )}
    </section>
  );
}
