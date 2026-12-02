import React, { useEffect, useRef, useState } from 'react';

const base = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const API = `${base.endsWith('/api') ? base : `${base}/api`}/nomina-gestion-salarial`;
const PAGE = 50;
const button = 'px-4 py-2 rounded-lg bg-emerald-700 text-white font-medium disabled:opacity-40 disabled:cursor-not-allowed';
const secondary = 'px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 disabled:opacity-40';
const panel = 'bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4';
const field = 'border border-gray-300 rounded-lg p-2 w-full';
const money = value => value == null ? '—' : new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 2 }).format(Number(value));
const label = value => String(value ?? '—').replaceAll('_', ' ');
const dateLabel = value => value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';
const errorText = value => Array.isArray(value) ? value.map(v => typeof v === 'string' ? v : v.msg || JSON.stringify(v)).join('; ') : typeof value === 'string' ? value : JSON.stringify(value || 'Error inesperado');

async function request(path, body, download = false) {
  const token = localStorage.getItem('token');
  if(!token) throw new Error('La sesión no está disponible. Inicie sesión nuevamente.');
  const response = await fetch(`${API}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, Accept: download ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/json' },
    ...(body ? { body } : {}),
  });
  if(download && response.ok) return response.blob();
  const data = await response.json().catch(() => null);
  if(!response.ok || data === null) throw new Error(errorText(data?.detail || data?.mensaje || `Error HTTP ${response.status}`));
  return data;
}

function formData(file, date) {
  const data = new FormData();
  data.append('archivo', file);
  if(date) data.append('fecha_vigencia', date);
  return data;
}

function checkFile(file) {
  if(!file || !/\.xlsx$/i.test(file.name) || !file.size || file.size > 20 * 1024 * 1024) {
    throw new Error('Seleccione un Excel .xlsx no vacío de máximo 20 MB.');
  }
}

function Stats({ data, preview = false }) {
  const fields = preview ? [['TotalRegistros', 'Filas Excel'], ['TotalListos', 'Listos'], ['TotalPendientes', 'No listos en validación'], ['TotalFaltantesMaestro', 'Faltantes'], ['TotalYaProcesados', 'Ya procesados']] : [['TotalRegistros', 'Filas Excel'], ['TotalActualizados', 'Actualizados'], ['TotalSinCambios', 'Sin cambios'], ['TotalFaltantesMaestro', 'Faltantes originales'], ['TotalSolucionados', 'Solucionados'], ['TotalPendientes', 'Pendientes']];
  return <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
    {fields.filter(([key]) => data[key] != null).map(([key, name]) => <div key={key} className="rounded-xl bg-emerald-50 border border-emerald-200 p-4"><div className="text-xs text-gray-600">{name}</div><div className="text-2xl font-semibold">{data[key]}</div></div>)}
  </div>;
}

function Rows({ rows, consolidated = false, pendingIds = null }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('TODOS');
  const [page, setPage] = useState(0);
  const state = r => {
    if(consolidated && pendingIds && !pendingIds.has(String(r.IdCargaMaestroSalarialDetalle)) && !['ACTUALIZADO', 'SIN_CAMBIOS'].includes(r.EstadoAplicacion)) return 'SOLUCIONADO';
    if(r.EstadoValidacion === 'ERROR' && /trabajador ya procesado para esta vigencia/i.test(r.Observacion || '')) return 'YA_PROCESADO';
    return r.EstadoCorreccion || (r.EstadoAplicacion && r.EstadoAplicacion !== 'PENDIENTE' ? r.EstadoAplicacion : r.EstadoValidacion) || 'PENDIENTE';
  };
  const category = r => ['LISTO', 'VALIDADO'].includes(state(r)) ? 'LISTOS' : ['YA_PROCESADO', 'ACTUALIZADO', 'SIN_CAMBIOS', 'SOLUCIONADO'].includes(state(r)) ? 'PROCESADOS' : 'PENDIENTES';
  const filtered = rows.filter(r => (filter === 'TODOS' || category(r) === filter) && [r.NumeroIdentificacionExcel, r.NombreCompletoExcel, r.NombreCompletoAplicativo, state(r), r.Observacion].join(' ').toLowerCase().includes(search.toLowerCase()));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const current = Math.min(page, pages - 1);
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-3"><input className="border rounded-lg p-2 flex-1" placeholder="Buscar identificación, nombre o estado" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} /><select className="border rounded-lg p-2" value={filter} onChange={e => { setFilter(e.target.value); setPage(0); }}><option value="TODOS">Todos</option><option value="LISTOS">Listos</option><option value="PENDIENTES">Pendientes</option><option value="PROCESADOS">Procesados / solucionados</option></select></div>
    <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-emerald-50"><tr>{['Fila', 'Identificación', 'Trabajador', 'Salario anterior', 'Salario nuevo', 'Estado', 'Observación'].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{filtered.slice(current * PAGE, (current + 1) * PAGE).map((r, i) => <tr key={r.IdCargaMaestroSalarialDetalle ?? `${r.NumeroFilaExcel ?? 'faltante'}-${r.IdRegistroPersonal ?? i}`} className="border-b align-top hover:bg-gray-50"><td className="p-3">{r.NumeroFilaExcel ?? '—'}</td><td className="p-3">{r.NumeroIdentificacionExcel || '—'}</td><td className="p-3">{r.NombreCompletoAplicativo || r.NombreCompletoExcel || '—'}</td><td className="p-3 whitespace-nowrap">{money(r.SalarioAnterior)}</td><td className="p-3 whitespace-nowrap">{money(r.SalarioNuevo)}</td><td className="p-3"><span className={`inline-block rounded-full px-2 py-1 text-xs font-medium whitespace-nowrap ${state(r) === 'YA_PROCESADO' ? 'bg-gray-100 text-gray-700' : ['ERROR', 'NO_ENCONTRADO'].includes(state(r)) ? 'bg-red-100 text-red-800' : category(r) === 'PENDIENTES' ? 'bg-amber-100 text-amber-900' : 'bg-green-100 text-green-900'}`}>{label(state(r))}</span></td><td className="p-3 min-w-56">{r.Observacion || '—'}</td></tr>)}</tbody></table></div>
    {!filtered.length && <p className="text-gray-500">No hay registros para mostrar.</p>}
    <div className="flex items-center justify-between gap-2"><span className="text-sm">{filtered.length} registros · Página {current + 1} de {pages}</span><div className="flex gap-2"><button className={secondary} disabled={!current} onClick={() => setPage(current - 1)}>Anterior</button><button className={secondary} disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}>Siguiente</button></div></div>
  </div>;
}

function Preview({ data, correction }) {
  if(!data) return null;
  return <div className="space-y-4"><Stats data={data} preview />
    <p className="text-sm text-gray-600">Resultado de simulación: no modifica salarios. Los no listos de esta validación no equivalen a los pendientes consolidados del historial.</p>
    {!!data.ValidacionesPendientes?.length && <div className="bg-amber-50 border border-amber-200 rounded-lg p-3" role="alert"><strong>Registro bloqueado</strong>{data.ValidacionesPendientes.map((m, i) => <p key={i}>{m}</p>)}</div>}
    {correction && <p className="text-sm text-gray-600">Pendientes originales antes de corregir: {data.TotalPendientesOriginal}. Los registros ya procesados se omiten.</p>}
    <Rows rows={[...(data.Registros || []), ...(data.FaltantesMaestro || [])]} />
  </div>;
}

export default function NominaGestionSalarialView() {
  const [tab, setTab] = useState('maestro');
  const [file, setFile] = useState(null);
  const [date, setDate] = useState('');
  const [preview, setPreview] = useState(null);
  const [history, setHistory] = useState([]);
  const [offset, setOffset] = useState(0);
  const [detail, setDetail] = useState(null);
  const [pending, setPending] = useState(null);
  const [correctionFile, setCorrectionFile] = useState(null);
  const [correctionPreview, setCorrectionPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [operation, setOperation] = useState('Consultando información');
  const [detailTab, setDetailTab] = useState('general');
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState(null);
  const lock = useRef(false);
  const originalInput = useRef(null);
  const correctionInput = useRef(null);
  const selected = detail?.carga;
  const original = selected?.TipoCarga === 'ORIGINAL';
  const id = selected?.IdCargaMaestroSalarial;
  const path = `/historial-cargas/${id}`;

  async function run(action, title = 'Consultando información') {
    if(lock.current) return;
    lock.current = true;
    setOperation(title); setBusy(true); setError(''); setMessage('');
    try { await action(); } catch(e) { setError(e.message || 'No fue posible completar la operación.'); }
    finally { lock.current = false; setBusy(false); }
  }

  async function loadHistory(start = 0) {
    const data = await request(`/historial-cargas?limite=${PAGE}&desplazamiento=${start}`);
    if(!Array.isArray(data)) throw new Error('Respuesta de historial inválida.');
    setHistory(data); setOffset(start);
  }

  async function loadDetail(cargaId) {
    setDetailTab('general'); setDetail(null); setPending(null); setCorrectionFile(null); setCorrectionPreview(null);
    const data = await request(`/historial-cargas/${cargaId}`);
    const inconsistencies = data.carga.TipoCarga === 'ORIGINAL' ? await request(`/historial-cargas/${cargaId}/inconsistencias`) : null;
    setDetail(data); setPending(inconsistencies);
  }

  useEffect(() => { run(() => loadHistory()); }, []);

  function validate(correction = false) {
    return run(async () => {
      const chosen = correction ? correctionFile : file;
      if(correction) setCorrectionPreview(null); else setPreview(null);
      checkFile(chosen);
      if(!correction && !date) throw new Error('Seleccione la fecha de vigencia.');
      const data = await request(correction ? `${path}/validar-correccion` : '/validar-maestro', formData(chosen, correction ? null : date));
      if(!data.success || !data.resultado) throw new Error('No se recibió una validación válida.');
      if(correction) setCorrectionPreview(data.resultado); else setPreview(data.resultado);
      setMessage(data.mensaje || 'Validación finalizada. No se han guardado cambios.');
    }, correction ? 'Validando corrección' : 'Validando maestro salarial');
  }

  function apply(correction = false, confirmed = false) {
    const simulation = correction ? correctionPreview : preview;
    if(busy || (correction ? simulation?.PuedeAplicar !== true : simulation?.PuedeRegistrarCarga !== true)) return;
    if(!confirmed) { setConfirmation({ correction, text: 'El servidor volverá a validar el archivo. Se registrará la carga y se aplicarán los salarios que resulten válidos. Esta operación guarda cambios. ¿Desea continuar?' }); return; }
    setConfirmation(null);
    return run(async () => {
      const chosen = correction ? correctionFile : file;
      checkFile(chosen);
      // Invalidar la simulación incluso si la conexión falla: consultar historial antes de reintentar.
      if(correction) setCorrectionPreview(null); else setPreview(null);
      const data = await request(correction ? `${path}/aplicar-correccion` : '/actualizar-maestro', formData(chosen, correction ? null : date));
      if(!data.carga_registrada) throw new Error('La carga no fue registrada.');
      setResult(data);
      if(correction) { setCorrectionFile(null); if(correctionInput.current) correctionInput.current.value = ''; }
      else { setFile(null); if(originalInput.current) originalInput.current.value = ''; }
      setMessage(data.success ? 'Carga registrada. Consulte los resultados.' : 'Carga registrada con inconsistencias; no se aplicaron salarios.');
      try {
        await loadHistory();
        await loadDetail(correction ? id : data.resultado.IdCargaMaestroSalarial);
        setTab('historial');
      } catch(e) { setError(`La carga fue registrada, pero no se pudo refrescar el historial: ${e.message}`); }
    }, correction ? 'Aplicando corrección' : 'Registrando maestro salarial');
  }

  function download() {
    return run(async () => {
      const blob = await request(`${path}/inconsistencias/excel`, null, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `inconsistencias_${id}.xlsx`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'Descargando inconsistencias');
  }

  return <div className="p-4 md:p-6 space-y-5 text-gray-800">
    <header><h1 className="text-2xl font-bold">Gestión Salarial</h1><p className="text-gray-500">Nómina · Maestro salarial Sinergy, vigencias e inconsistencias</p></header>
    <nav className="flex gap-2 border-b pb-3"><button disabled={busy} className={tab === 'maestro' ? button : secondary} onClick={() => setTab('maestro')}>Cargar maestro</button><button disabled={busy} className={tab === 'historial' ? button : secondary} onClick={() => setTab('historial')}>Historial e inconsistencias</button></nav>
    {busy && <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4" role="status" aria-live="polite">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center space-y-4">
        <div className="mx-auto h-14 w-14 rounded-full border-4 border-emerald-100 border-t-emerald-700 animate-spin" aria-hidden="true" />
        <h2 className="text-xl font-bold text-emerald-800">{operation}</h2>
        <p>⏳ Procesando información. Por favor espere.</p>
        <p className="text-sm text-gray-600">No cierre ni recargue la página mientras termina la operación.</p>
      </div>
    </div>}
    {confirmation && <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Confirmar carga salarial">
      <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full space-y-4">
        <h2 className="text-xl font-bold text-emerald-800">Confirmar operación salarial</h2>
        <p>{confirmation.text}</p>
        <div className="flex justify-end gap-2"><button autoFocus className={secondary} onClick={() => setConfirmation(null)}>Cancelar</button><button className={button} onClick={() => apply(confirmation.correction, true)}>Confirmar</button></div>
      </div>
    </div>}
    {error && <div role="alert" className="bg-red-50 text-red-800 border border-red-200 p-3 rounded-lg">{error}</div>}
    {message && <div role="status" className="bg-green-50 text-green-800 border border-green-200 p-3 rounded-lg">{message}</div>}
    {result && <section className={panel}><div className="flex justify-between"><h2 className="font-semibold">Última carga registrada #{result.resultado.IdCargaMaestroSalarial} · {label(result.resultado.Estado)}</h2><button onClick={() => setResult(null)} className="text-sm underline">Cerrar</button></div><Stats data={result.resultado} />{result.TotalYaProcesados != null && <p>Ya procesados omitidos: {result.TotalYaProcesados}</p>}{result.carga_original && <p>Pendientes consolidados de la carga original: {result.carga_original.TotalPendientes}</p>}</section>}
    {tab === 'maestro' && <section className={panel}><h2 className="text-lg font-semibold">Carga original</h2><p className="text-sm text-gray-600">Seleccione el maestro completo de ambas empresas. Valide antes de registrar o aplicar.</p><div className="grid md:grid-cols-2 gap-4"><label>Archivo Excel<input ref={originalInput} type="file" accept=".xlsx" disabled={busy} className={`${field} file:bg-emerald-50 file:text-emerald-800 file:border-0 file:rounded-md file:px-3 file:py-2`} onChange={e => { setFile(e.target.files[0] || null); setPreview(null); }} />{file && <span className="block text-sm text-emerald-800">Archivo seleccionado: {file.name}</span>}</label><label>Fecha de vigencia<input type="date" className={field} disabled={busy} value={date} onChange={e => { setDate(e.target.value); setPreview(null); }} /></label></div><div className="flex flex-wrap gap-2"><button className={button} disabled={busy || !file || !date} onClick={() => validate()}>Validar maestro</button><button className={button} disabled={busy || preview?.PuedeRegistrarCarga !== true} onClick={() => apply()}>{preview?.PuedeAplicar ? 'Aplicar registros válidos' : 'Registrar carga'}</button></div><Preview data={preview} /></section>}
    {tab === 'historial' && <><section className={panel}><div className="flex justify-between items-center"><h2 className="text-lg font-semibold">Historial de cargas</h2><button className={secondary} disabled={busy} onClick={() => run(() => loadHistory(offset))}>Actualizar</button></div><div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-emerald-50"><tr>{['ID', 'Archivo', 'Tipo', 'Vigencia', 'Estado', 'Pendientes', 'Acción'].map(h => <th className="p-3" key={h}>{h}</th>)}</tr></thead><tbody>{history.map(c => <tr className="border-b" key={c.IdCargaMaestroSalarial}><td className="p-3">{c.IdCargaMaestroSalarial}</td><td className="p-3">{c.NombreArchivo}</td><td className="p-3">{c.IdCargaOriginal ? `Corrección de carga #${c.IdCargaOriginal}` : label(c.TipoCarga)}</td><td className="p-3">{dateLabel(c.FechaVigencia)}</td><td className="p-3">{label(c.Estado)}</td><td className="p-3">{c.TotalPendientes}</td><td className="p-3"><button className="text-emerald-700 underline" disabled={busy} onClick={() => run(() => loadDetail(c.IdCargaMaestroSalarial))}>Ver detalle</button></td></tr>)}</tbody></table></div>{!history.length && <p>No hay cargas en esta página.</p>}<div className="flex gap-2"><button className={secondary} disabled={busy || offset === 0} onClick={() => run(() => loadHistory(Math.max(0, offset - PAGE)))}>Anterior</button><button className={secondary} disabled={busy || history.length < PAGE} onClick={() => run(() => loadHistory(offset + PAGE))}>Siguiente</button></div></section>
      {selected && <section className={panel}><div className="flex justify-between"><h2 className="text-lg font-semibold">Carga #{id} · {label(selected.Estado)}</h2><button disabled={busy} onClick={() => { setDetail(null); setPending(null); setCorrectionPreview(null); }} className="underline">Cerrar</button></div><p className="text-sm">{selected.NombreArchivo} · Vigencia: {dateLabel(selected.FechaVigencia)} · Creado por: {selected.CreadoPor}</p><Stats data={selected} />
        <nav className="flex flex-wrap gap-2 border-b pb-3">
          <button className={detailTab === 'general' ? button : secondary} onClick={() => setDetailTab('general')}>Detalle general</button>
          {original && pending && <button className={detailTab === 'pending' ? button : secondary} onClick={() => setDetailTab('pending')}>Inconsistencias ({pending.total_pendientes})</button>}
          {original && pending?.total_pendientes > 0 && <button className={detailTab === 'correction' ? button : secondary} onClick={() => setDetailTab('correction')}>Cargar corrección</button>}
        </nav>
        <div hidden={detailTab !== 'general'}><Rows key={`detail-${id}`} rows={detail.detalle || []} consolidated={original} pendingIds={pending ? new Set(pending.detalle.map(r => String(r.IdCargaMaestroSalarialDetalle))) : null} /></div>
        {original && pending && <div className="border-t pt-4 space-y-4" hidden={detailTab !== 'pending'}><h3 className="font-semibold">Inconsistencias pendientes consolidadas ({pending.total_pendientes})</h3><button className={secondary} disabled={busy || !pending.total_pendientes} onClick={download}>Descargar inconsistencias Excel</button><div className="flex flex-wrap gap-2">{Object.entries((pending.detalle || []).reduce((counts, row) => { const key = row.EstadoValidacion || 'PENDIENTE'; counts[key] = (counts[key] || 0) + 1; return counts; }, {})).map(([key, count]) => <span key={key} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm">{label(key)}: <strong>{count}</strong></span>)}</div><Rows key={`pending-${id}`} rows={pending.detalle || []} /></div>}
        {original && pending?.total_pendientes > 0 && <div className="border-t pt-4 space-y-3" hidden={detailTab !== 'correction'}><h3 className="font-semibold">Cargar corrección</h3><p className="text-sm text-gray-600">Conserve IdDetalleOriginal. Se utilizará la vigencia original: {dateLabel(selected.FechaVigencia)}.</p><input ref={correctionInput} type="file" accept=".xlsx" disabled={busy} className={`${field} file:bg-emerald-50 file:text-emerald-800 file:border-0 file:rounded-md file:px-3 file:py-2`} onChange={e => { setCorrectionFile(e.target.files[0] || null); setCorrectionPreview(null); }} />{correctionFile && <p className="text-sm text-emerald-800">Archivo seleccionado: {correctionFile.name}</p>}<div className="flex gap-2 flex-wrap"><button className={button} disabled={busy || !correctionFile} onClick={() => validate(true)}>Validar corrección</button><button className={button} disabled={busy || correctionPreview?.PuedeAplicar !== true} onClick={() => apply(true)}>Aplicar corrección</button></div><Preview data={correctionPreview} correction /></div>}
        {!original && <button className={secondary} disabled={busy || !selected.IdCargaOriginal} onClick={() => run(() => loadDetail(selected.IdCargaOriginal))}>Consultar carga original</button>}</section>}</>}
  </div>;
}
