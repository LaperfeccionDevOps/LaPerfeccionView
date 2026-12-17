import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeftRight, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";

// Vista independiente: no altera las pantallas ni el flujo operativo de PQRF.
const BASE = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || "http://localhost:8000")
  .replace(/\/+$/, "").replace(/\/api$/i, "");
const API = `${BASE}/api/pqrf/general/reasignacion`;
const campo = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:opacity-70";
const boton = "inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50";
const secundario = "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

function getToken(fallback) {
  for (const key of ["token", "access_token", "accessToken", "authToken", "jwt", "jwtToken"]) {
    const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (!raw) continue;
    try {
      const value = JSON.parse(raw);
      if (typeof value === "string" && value) return value;
      const token = value?.access_token || value?.token || value?.accessToken;
      if (typeof token === "string" && token) return token;
    } catch { return raw; }
  }
  return typeof fallback === "string" ? fallback : null;
}

async function apiRequest(path, token, options = {}, base = API) {
  const response = await fetch(`${base}${path}`, {
    credentials: "include", ...options,
    headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  });
  if (!response.ok) {
    let mensaje = `No se pudo completar la solicitud (HTTP ${response.status}).`;
    try {
      const body = await response.json();
      if (typeof body.detail === "string") mensaje = body.detail;
      else if (Array.isArray(body.detail)) mensaje = "Los datos de la reasignación no son válidos. Vuelve a consultar el caso.";
    } catch { /* Mantener el mensaje HTTP. */ }
    const error = new Error(mensaje);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

const idValido = (valor) => /^[1-9]\d*$/.test(String(valor).trim()) && Number.isSafeInteger(Number(valor));
const fechaLocal = (valor) => {
  if (!valor) return "—";
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? "—" : fecha.toLocaleString("es-CO", { timeZone: "America/Bogota" });
};
// La fecha del suceso es una fecha civil, no un instante UTC.
const fechaSuceso = valor => {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(valor || ""));
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : "—";
};
const normalizar = valor => String(valor || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function construirPayload(registro, destino, motivo) {
  return {
    id_usuario_destino: destino.id,
    id_usuario_responsable_esperado: registro.id_usuario_responsable ?? null,
    // Conservar microsegundos: no convertir a Date antes de enviar.
    fecha_actualizacion_esperada: registro.fecha_actualizacion ?? null,
    correo_destino_esperado: destino.correo,
    motivo: motivo.trim(),
  };
}

function Dato({ etiqueta, valor, ancho = false, destacado = false }) {
  return <div className={ancho ? "sm:col-span-2" : ""}>
    <p className="text-xs font-semibold text-slate-500">{etiqueta}</p>
    <p className={`break-words text-slate-900 ${destacado ? "font-semibold" : ""}`}>{valor || "—"}</p>
  </div>;
}

export default function ReasignacionPQRFView() {
  const { user } = useAuth();
  const [abierto, setAbierto] = useState(true);
  const [id, setId] = useState("");
  const [detalle, setDetalle] = useState(null);
  const [responsables, setResponsables] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [responsable, setResponsable] = useState("");
  const [motivo, setMotivo] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [requiereConsulta, setRequiereConsulta] = useState(false);
  const consultaActual = useRef(null);
  const guardadoActual = useRef(false);

  useEffect(() => () => consultaActual.current?.abort(), []);

  const registro = detalle?.registro;

  function limpiarDetalle({ conservarMensaje = false } = {}) {
    setDetalle(null); setResponsables([]); setBusqueda(""); setResponsable("");
    setMotivo(""); setConfirmando(false); setError(""); setRequiereConsulta(false);
    if (!conservarMensaje) setMensaje("");
  }

  function cerrarModal(valor) {
    if (guardadoActual.current) return;
    if (!valor) {
      consultaActual.current?.abort();
      consultaActual.current = null;
      setCargando(false);
      limpiarDetalle();
    }
    setAbierto(valor);
  }

  async function consultar(numero = id, { conservarMensaje = false } = {}) {
    const limpio = String(numero).trim();
    if (!idValido(limpio)) { setError("Escribe un número de radicado válido."); return; }
    consultaActual.current?.abort();
    const controller = new AbortController();
    consultaActual.current = controller;
    setCargando(true);
    limpiarDetalle({ conservarMensaje });
    try {
      const token = getToken(user?.token);
      const caso = await apiRequest(`/${encodeURIComponent(limpio)}`, token, { signal: controller.signal });
      if (consultaActual.current !== controller) return;
      if (!caso?.registro || String(caso.registro.id) !== limpio || typeof caso.puede_reasignar !== "boolean") {
        throw new Error("La API no devolvió un detalle válido para ese radicado.");
      }
      setDetalle(caso);
      if (!caso.puede_reasignar) return;
      try {
        const lista = await apiRequest("/responsables", token, { signal: controller.signal });
        if (consultaActual.current !== controller) return;
        if (!Array.isArray(lista)) throw new Error("El catálogo de responsables de PQRF no está disponible.");
        setResponsables([...new Map(lista.filter(r => r?.id && r.nombre && typeof r.disponible === "boolean")
          .map(r => [String(r.id), r])).values()]);
      } catch (e) {
        if (!controller.signal.aborted && consultaActual.current === controller) {
          setError(e.message || "No se pudieron cargar los responsables. Actualiza el detalle.");
          setRequiereConsulta(true);
        }
      }
    } catch (e) {
      if (!controller.signal.aborted && consultaActual.current === controller) {
        setError(e.message || "No se pudo consultar la PQRF.");
      }
    } finally {
      if (consultaActual.current === controller) { consultaActual.current = null; setCargando(false); }
    }
  }

  // PQRF tiene un catálogo de usuarios activos, no el catálogo área/persona de SNC.
  // El proceso original identifica al gerente de revisión y no se modifica.
  const otros = responsables.filter(r => String(r.id) !== String(registro?.id_usuario_responsable));
  const termino = normalizar(busqueda.trim());
  const opciones = otros.filter(r => !termino || normalizar(`${r.nombre} ${r.correo || ""}`).includes(termino));
  const destino = opciones.find(r => String(r.id) === responsable);
  const formularioBloqueado = guardando || cargando || confirmando || requiereConsulta;
  const puedeGuardar = Boolean(detalle?.puede_reasignar && destino?.disponible && destino?.correo
    && motivo.trim().length >= 5 && motivo.trim().length <= 1000 && !requiereConsulta
    && !cargando && !guardando && String(registro?.id) === id.trim());

  async function ejecutar() {
    if (!puedeGuardar || !confirmando || guardadoActual.current) return;
    guardadoActual.current = true;
    setGuardando(true); setError(""); setMensaje("");
    const casoId = String(registro.id);
    try {
      const result = await apiRequest(`/${encodeURIComponent(casoId)}`, getToken(user?.token), {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(construirPayload(registro, destino, motivo)),
      });
      setMensaje(result?.mensaje || "PQRF reasignada correctamente.");
      window.dispatchEvent(new Event("snc-pqrf-actualizadas"));
      await consultar(casoId, { conservarMensaje: true });
    } catch (e) {
      // Nunca repetir el PATCH si cambiaron los datos o no sabemos si fue confirmado.
      setError(e.status ? (e.message || "No se pudo reasignar la PQRF.")
        : "No se pudo confirmar el resultado. Actualiza el detalle antes de volver a intentarlo.");
      setConfirmando(false); setRequiereConsulta(true);
    } finally {
      guardadoActual.current = false;
      setGuardando(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6">
      <header className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 shrink-0 text-emerald-700" />
          <div><h1 className="text-2xl font-bold text-slate-900">Reasignar PQRF</h1>
            <p className="text-sm text-slate-500">Reasignación administrativa · SuperAdmin</p></div>
        </div>
        <button type="button" onClick={() => setAbierto(true)} className={`${boton} mt-4`}><ArrowLeftRight size={17} /> Reasignar PQRF</button>
      </header>

      <Dialog open={abierto} onOpenChange={cerrarModal}>
        <DialogContent className="!w-[calc(100vw-24px)] max-w-3xl max-h-[90dvh] overflow-y-auto rounded-xl bg-white p-4 sm:p-6"
          onEscapeKeyDown={e => { if (guardadoActual.current) e.preventDefault(); }}
          onPointerDownOutside={e => { if (guardadoActual.current) e.preventDefault(); }}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 pr-6 text-lg font-bold text-emerald-900 sm:text-xl"><ArrowLeftRight size={21} className="shrink-0" /> Reasignar PQRF</DialogTitle>
            <DialogDescription>Busca el radicado y selecciona el nuevo responsable de gestión.</DialogDescription>
          </DialogHeader>

          <form onSubmit={e => { e.preventDefault(); if (!guardando && !cargando) consultar(); }} className="space-y-2">
            <label htmlFor="pqrf-reasignacion-id" className="block text-sm font-semibold text-slate-800">Número de radicado PQRF</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input id="pqrf-reasignacion-id" inputMode="numeric" value={id} maxLength={16}
                disabled={cargando || guardando} onChange={e => { setId(e.target.value); limpiarDetalle(); }}
                placeholder="Ej. 7" className={`${campo} min-w-0 flex-1`} />
              <button type="submit" disabled={!idValido(id) || cargando || guardando} className={boton}>
                {cargando ? <RefreshCw size={16} className="animate-spin" /> : <Search size={16} />} {cargando ? "Consultando…" : "Buscar"}
              </button>
            </div>
          </form>
          {mensaje && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">{mensaje}</p>}
          {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle size={17} className="mt-0.5 shrink-0" /><span>{error}</span></div>}

          {registro && (
            <section className="min-w-0 space-y-4 rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">PQRF N.º {registro.id}</h2>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${detalle.puede_reasignar ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}>{registro.activo ? registro.estado : "INHABILITADA"}</span>
              </div>
              <div className="grid gap-3 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2">
                <Dato etiqueta="Registrada por" valor={registro.usuario_registro} destacado />
                <Dato etiqueta="Origen y tipo" valor={`${registro.origen_pqrf} · ${registro.tipo_pqrf}`} />
                <Dato etiqueta="Remitente" valor={registro.nombre_remitente} />
                <Dato etiqueta="Cliente" valor={registro.cliente} />
                <Dato etiqueta="Responsable actual" valor={registro.usuario_responsable || "Sin responsable"} destacado />
                <Dato etiqueta="Correo del responsable actual" valor={registro.correo_responsable || "Sin correo registrado"} />
                <Dato etiqueta="Proceso original de gestión" valor={registro.proceso} destacado />
                <Dato etiqueta="Correo original del proceso" valor={registro.correo_del_proceso} />
                <Dato etiqueta="Fecha de la PQRF" valor={fechaSuceso(registro.fecha_pqrf)} />
                <Dato etiqueta="Fecha de creación" valor={fechaLocal(registro.fecha_creacion)} />
              </div>
              <div className="rounded-lg border border-slate-100 p-3"><h3 className="mb-1 text-xs font-semibold text-slate-500">Descripción original</h3><p className="max-h-32 overflow-y-auto whitespace-pre-wrap break-words text-sm text-slate-800">{registro.descripcion_pqrf || "Sin descripción."}</p></div>
              {!detalle.puede_reasignar && (
                <div className="space-y-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
                  <p>{detalle.motivo_bloqueo || "Este caso no admite reasignación."}</p>
                  <button type="button" onClick={() => consultar(registro.id)} disabled={cargando || guardando} className={secundario}><RefreshCw size={15} /> Actualizar detalle</button>
                </div>
              )}
              {detalle.puede_reasignar && (
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <h3 className="font-semibold text-slate-900">Nueva asignación</h3>
                  <p className="text-xs text-slate-600">El proceso y su correo originales se conservan. La notificación de reasignación se envía al correo corporativo del nuevo responsable.</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div><label htmlFor="pqrf-reasignacion-proceso" className="mb-1 block text-sm font-medium">Proceso original (no modificable)</label>
                      <input id="pqrf-reasignacion-proceso" readOnly value={registro.proceso || ""} className={`${campo} !bg-slate-100`} /></div>
                    <div><label htmlFor="pqrf-reasignacion-busqueda" className="mb-1 block text-sm font-medium">Buscar responsable</label>
                      <input id="pqrf-reasignacion-busqueda" value={busqueda} placeholder="Nombre o correo"
                        disabled={formularioBloqueado} onChange={e => { setBusqueda(e.target.value); setResponsable(""); }} className={campo} /></div>
                    <div className="sm:col-span-2"><label htmlFor="pqrf-reasignacion-responsable" className="mb-1 block text-sm font-medium">Nuevo responsable de gestionar la PQRF *</label>
                      <select id="pqrf-reasignacion-responsable" value={responsable} disabled={formularioBloqueado || !opciones.length}
                        onChange={e => setResponsable(e.target.value)} className={campo}>
                        <option value="">Seleccione una opción</option>
                        {opciones.map(r => <option key={r.id} value={String(r.id)}>{r.nombre}{r.disponible ? "" : " (sin correo válido)"}</option>)}
                      </select>
                      {!cargando && !requiereConsulta && !opciones.length && <p className="mt-1 text-xs text-slate-500">No se encontraron otros responsables con estos criterios.</p>}
                    </div>
                    <div><label htmlFor="pqrf-reasignacion-correo" className="mb-1 block text-sm font-medium">Correo para la notificación *</label>
                      <input id="pqrf-reasignacion-correo" value={destino?.correo || ""} readOnly placeholder="Seleccione primero un responsable" className={`${campo} !bg-slate-100`} /></div>
                    <div><label htmlFor="pqrf-reasignacion-estado" className="mb-1 block text-sm font-medium">Estado actual</label>
                      <input id="pqrf-reasignacion-estado" value={registro.estado} readOnly className={`${campo} !bg-slate-100 font-semibold`} /></div>
                  </div>
                  {destino && !destino.disponible && <p role="status" className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><AlertCircle size={17} className="mt-0.5 shrink-0" />El usuario no tiene un correo corporativo válido. No se puede reasignar hasta que se configure.</p>}
                  <div><label htmlFor="pqrf-reasignacion-motivo" className="mb-1 block text-sm font-medium">Motivo de reasignación *</label>
                    <textarea id="pqrf-reasignacion-motivo" value={motivo} rows={3} maxLength={1000}
                      disabled={formularioBloqueado} onChange={e => setMotivo(e.target.value)} className={campo}
                      placeholder="Indica por qué debe cambiarse el responsable." />
                    <p className="text-xs text-slate-500">Mínimo 5 caracteres.</p></div>
                  {confirmando && destino ? <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950">
                    <p className="font-semibold">Confirmar reasignación de PQRF N.º {registro.id}</p>
                    <p><strong>Anterior:</strong> {registro.usuario_responsable || "Sin responsable"}</p>
                    <p><strong>Nuevo:</strong> {destino.nombre}</p>
                    <p className="break-all"><strong>Correo destinatario:</strong> {destino.correo}</p>
                    <p><strong>Proceso original:</strong> {registro.proceso}</p>
                    <p>Se conservarán el estado, las fechas originales, evidencias y gestiones. La reasignación no notifica al cliente.</p>
                    <div className="flex flex-wrap justify-end gap-2">
                      <button type="button" onClick={() => setConfirmando(false)} disabled={guardando} className={secundario}>Volver</button>
                      <button type="button" onClick={ejecutar} disabled={!puedeGuardar} className={boton}>{guardando ? "Reasignando…" : "Confirmar reasignación"}</button>
                    </div>
                  </div> : <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" onClick={() => consultar(registro.id)} disabled={cargando || guardando} className={secundario}><RefreshCw size={15} /> Actualizar detalle</button>
                    <button type="button" onClick={() => setConfirmando(true)} disabled={!puedeGuardar} className={boton}>Revisar reasignación</button>
                  </div>}
                </div>
              )}
              <div className="border-t border-slate-200 pt-4">
                <h3 className="mb-2 font-semibold text-slate-900">Historial de reasignaciones</h3>
                {Array.isArray(detalle.historial) && detalle.historial.length ? <div className="space-y-2">
                  {detalle.historial.map(h => <div key={h.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
                    <p className="font-medium text-slate-900">{h.usuario_accion || "Administrador"} · {fechaLocal(h.fecha_movimiento)}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{h.observacion || "Sin observaciones"}</p>
                  </div>)}
                </div> : <p className="text-sm text-slate-500">No hay reasignaciones administrativas registradas.</p>}
              </div>
            </section>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
