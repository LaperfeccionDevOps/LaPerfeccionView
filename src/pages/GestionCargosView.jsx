import React, { useEffect, useState } from 'react';
import { crearCargo, consultarCatalogosCargos, buscarCargos } from '../services/cargosServiceApi';

export default function GestionCargosView() {
  const [catalogos, setCatalogos] = useState(null);
  const [nombre, setNombre] = useState('');
  const [tipificacion, setTipificacion] = useState('');
  const [perfiles, setPerfiles] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    let vigente = true;
    setCargando(true); setError('');
    consultarCatalogosCargos().then(data => { if (vigente) setCatalogos(data); })
      .catch(e => { if (vigente) setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [intento]);
  const [busqueda, setBusqueda] = useState(null);
  const [reintentoBusqueda, setReintentoBusqueda] = useState(0);
  const consulta = nombre.trim();
  const verificada = busqueda?.consulta === consulta && busqueda.estado === 'ok';
  const duplicado = verificada && busqueda.data.Duplicado;
  const puedeGuardar = consulta.length >= 2 && verificada && !duplicado;
  useEffect(() => {
    if (consulta.length < 2) { setBusqueda(null); return; }
    const controller = new AbortController();
    let vigente = true;
    setBusqueda({ consulta, estado: 'cargando' });
    const timer = setTimeout(async () => {
      try {
        const data = await buscarCargos(consulta, '', controller.signal);
        if (vigente) setBusqueda({ consulta, estado: 'ok', data });
      } catch (e) {
        if (vigente && e.name !== 'AbortError') setBusqueda({ consulta, estado: 'error', mensaje: e.message });
      }
    }, 300);
    return () => { vigente = false; clearTimeout(timer); controller.abort(); };
  }, [consulta, reintentoBusqueda]);
  const tip = catalogos?.Tipificaciones.find(t => String(t.IdTipificacionRQSeleccion) === tipificacion);
  function limpiar() { setNombre(''); setTipificacion(''); setPerfiles([]); }
  async function guardar(e) {
    e.preventDefault();
    if (guardando || cargando || !catalogos || !puedeGuardar) return;
    setError(''); setExito('');
    const normalizado = nombre.trim().replace(/\s+/g, ' ').toUpperCase();
    if (!normalizado || !tip || !perfiles.length) { setError('Ingrese el nombre, la tipificación y al menos un perfil.'); return; }
    setGuardando(true);
    try {
      const cargo = await crearCargo({ NombreCargo: normalizado, IdTipificacionRQSeleccion: Number(tipificacion), IdsPerfilRQ: perfiles });
      setExito(`Cargo ${cargo.NombreCargo} creado correctamente (ID ${cargo.IdCargo}).`);
      limpiar();
    } catch (e) { setError(e.message); }
    finally { setGuardando(false); }
  }
  return (
    <main className="p-4 md:p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-green-800">Gestión de cargos</h1>
      <p className="text-sm text-gray-600 mt-1 mb-5">Creación de cargos, perfiles y tipificación de Selección.</p>
      {error && <div role="alert" className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-red-800">{error}</div>}
      {exito && <div role="status" className="mb-4 rounded border border-green-300 bg-green-50 p-3 text-green-800">{exito}</div>}
      {cargando ? <p>Cargando catálogos...</p> : !catalogos ? <button type="button" className="border rounded px-4 py-2" onClick={() => setIntento(i => i + 1)}>Reintentar</button> : (
        <form onSubmit={guardar} className="bg-white border rounded-lg p-5 shadow-sm">
          <fieldset disabled={guardando} className="space-y-5">
            <legend className="font-semibold text-lg mb-3">Crear cargo</legend>
            <label className="block text-sm font-medium">Nombre del cargo
              <input required value={nombre} maxLength={200} onChange={e => { if (e.target.value.toUpperCase().trim() !== consulta) setBusqueda(null); setNombre(e.target.value.toUpperCase()); setExito(''); setError(''); }} className="block w-full border rounded p-2 mt-1 uppercase" placeholder="NOMBRE DEL CARGO" />
            </label>
            {consulta.length >= 2 && <div aria-live="polite" className="text-sm">
              {busqueda?.consulta === consulta && busqueda.estado === 'error' ? (
                <div className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
                  No fue posible verificar el cargo: {busqueda.mensaje}
                  <button type="button" className="ml-2 underline" onClick={() => setReintentoBusqueda(i => i + 1)}>Reintentar</button>
                </div>
              ) : !verificada ? <p className="text-gray-600">Verificando cargos existentes...</p> : (
                <div className="rounded border p-3">
                  <p className="font-semibold">Cargos existentes: {busqueda.data.Coincidencias.length}{busqueda.data.Coincidencias.length === 30 ? ' (máximo mostrado)' : ''}</p>
                  {busqueda.data.Coincidencias.length > 0 ? <>
                    <div className="max-h-48 overflow-y-auto divide-y mt-2">
                      {busqueda.data.Coincidencias.map(c => <div key={c.IdCargo} className="flex justify-between gap-3 py-2">
                        <span>{c.NombreCargo}{c.DuplicadoExacto && <strong className="block text-red-700">Duplicado exacto</strong>}</span>
                        <span className={c.Activo ? 'text-green-700' : 'text-gray-600'}>{c.Activo ? 'Activo' : 'Inactivo'}</span>
                      </div>)}
                    </div>
                    <p className={duplicado ? 'mt-2 font-semibold text-red-700' : 'mt-2 text-amber-800'}>{duplicado ? 'Este cargo ya existe. No puede crearlo nuevamente.' : 'Revise las coincidencias antes de crear un cargo nuevo.'}</p>
                  </> : <p className="mt-1 text-green-700">No se encontraron coincidencias.</p>}
                </div>
              )}
            </div>}
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium">Tipificación de Selección
                <select required value={tipificacion} onChange={e => setTipificacion(e.target.value)} className="block w-full border rounded p-2 mt-1">
                  <option value="">Seleccione una tipificación</option>
                  {catalogos.Tipificaciones.map(t => <option key={t.IdTipificacionRQSeleccion} value={t.IdTipificacionRQSeleccion}>{t.Nombre}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium">Días máximos de gestión (hábiles)
                <input readOnly value={tip?.DiasMaximosGestion ?? ''} className="block w-full border rounded p-2 mt-1 bg-gray-100" />
              </label>
            </div>
            <div>
              <h2 className="font-medium text-sm">Perfiles asociados ({perfiles.length})</h2>
              <p className="text-xs text-gray-600 mb-2">Seleccione uno o varios perfiles activos.</p>
              <div className="max-h-72 overflow-y-auto border rounded divide-y">
                {catalogos.Perfiles.map(p => <label key={p.IdPerfilRQ} className="flex gap-3 items-start p-3 hover:bg-gray-50 cursor-pointer">
                  <input type="checkbox" className="mt-1 accent-green-700" checked={perfiles.includes(p.IdPerfilRQ)} onChange={e => setPerfiles(prev => e.target.checked ? [...prev, p.IdPerfilRQ] : prev.filter(id => id !== p.IdPerfilRQ))} />
                  <span className="text-sm"><strong>{p.CodigoPerfil}</strong> — {p.DescripcionPerfil}<span className="block text-xs text-gray-600">{p.Genero} · {p.NivelEscolaridad}</span></span>
                </label>)}
                {!catalogos.Perfiles.length && <p className="p-3 text-sm">No hay perfiles activos.</p>}
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t pt-4">
              <button type="button" onClick={() => { limpiar(); setError(''); setExito(''); }} className="border rounded px-4 py-2">Cancelar</button>
              <button type="submit" disabled={guardando || !puedeGuardar || !tip || !perfiles.length} className="bg-green-700 text-white rounded px-4 py-2 disabled:opacity-50">{guardando ? 'Guardando...' : 'Guardar cargo'}</button>
            </div>
          </fieldset>
        </form>
      )}
    </main>
  );
}
