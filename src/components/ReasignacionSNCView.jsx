import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeftRight, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";

// Vista independiente: no altera las pantallas ni el flujo operativo de SNC.
const BASE = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || "http://localhost:8000")
  .replace(/\/+$/, "").replace(/\/api$/i, "");
const SNC_API = `${BASE}/api/salidas-no-conformes`;
const API = `${SNC_API}/general/reasignacion`;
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
const mismoDestino = (r, d) => Boolean(r && d
  && String(r.id_responsable_snc) === String(d.id_responsable_snc)
  && String(r.id_area_responsable_snc) === String(d.id_area_responsable_snc)
  && (r.id_usuario_responsable ?? null) === (d.id_usuario_responsable ?? null));

// Igual al registro normal: un único responsable del catálogo se selecciona automáticamente.
const claveResponsable = (area, responsable) => `${area}:${responsable}`;

// El catálogo de registro determina qué nombres se muestran. El catálogo
// exclusivo de SuperAdmin determina si pueden recibir una SNC en su bandeja.
function combinarResponsables(catalogo, habilitados, areas) {
  const validos = new Map(habilitados.filter(r =>
    areas.has(String(r.id_area_responsable_snc)) && idValido(r.id_responsable_snc)
    && r.id_usuario_responsable && idValido(r.id_correo_destinatario)
    && typeof r.correo_destinatario === "string" && r.correo_destinatario.trim())
    .map(r => [claveResponsable(r.id_area_responsable_snc, r.id_responsable_snc), r]));
  const opciones = new Map();
  for (const item of catalogo) {
    if (!item || !idValido(item.id) || !areas.has(String(item.id_area_responsable_snc)) || !item.nombre) continue;
    const clave = claveResponsable(item.id_area_responsable_snc, item.id);
    if (opciones.has(clave)) continue;
    const habilitado = validos.get(clave);
    const correo = typeof item.correo === "string" ? item.correo.trim() : "";
    const coincide = habilitado && item.id_usuario === habilitado.id_usuario_responsable
      && String(item.id_correo_snc) === String(habilitado.id_correo_destinatario)
      && correo === habilitado.correo_destinatario;
    if (coincide) {
      opciones.set(clave, { ...habilitado, responsable: item.nombre, puede_reasignar: true });
    } else {
      opciones.set(clave, {
        id_area_responsable_snc: item.id_area_responsable_snc,
        id_responsable_snc: item.id,
        id_usuario_responsable: item.id_usuario ?? null,
        id_correo_destinatario: item.id_correo_snc ?? null,
        responsable: item.nombre,
        correo_destinatario: correo,
        puede_reasignar: false,
        motivo_bloqueo: !item.id_usuario
          ? "Este responsable no tiene una cuenta del aplicativo vinculada en este ambiente. No se puede confirmar hasta completar su asociación."
          : !correo || !idValido(item.id_correo_snc)
            ? "Este responsable no tiene un correo activo asociado. Solicite su configuración antes de reasignar."
            : "El destinatario no está habilitado para reasignación o su configuración cambió. Actualice el detalle y verifique la cuenta y el correo.",
      });
    }
  }
  return [...opciones.values()];
}

const destinosDelArea = (lista, area, registro) => lista.filter(r =>
  String(r.id_area_responsable_snc) === String(area) && !mismoDestino(registro, r));
const responsableUnico = (lista, area, registro) => {
  const disponibles = destinosDelArea(lista, area, registro);
  return disponibles.length === 1 ? String(disponibles[0].id_responsable_snc) : "";
};

function construirPayload(registro, destino, motivo) {
  return {
    id_area_responsable_snc: Number(destino.id_area_responsable_snc),
    id_responsable_snc: Number(destino.id_responsable_snc),
    id_usuario_destino_esperado: destino.id_usuario_responsable,
    id_correo_destino_esperado: Number(destino.id_correo_destinatario),
    correo_destino_esperado: destino.correo_destinatario,
    id_area_responsable_actual: Number(registro.id_area_responsable_snc),
    id_responsable_actual: Number(registro.id_responsable_snc),
    id_usuario_responsable_actual: registro.id_usuario_responsable ?? null,
    // Enviar exactamente la fecha recibida, sin truncar microsegundos al convertirla a Date.
    fecha_actualizacion_actual: registro.fecha_actualizacion ?? null,
    motivo: motivo.trim(),
  };
}

export default function ReasignacionSNCView() {
  const { user } = useAuth();
  const [abierto, setAbierto] = useState(true);
  const [id, setId] = useState("");
  const [registro, setRegistro] = useState(null);
  const [responsables, setResponsables] = useState([]);
  const [areas, setAreas] = useState([]);
  const [area, setArea] = useState("");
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

  function limpiarDetalle({ conservarMensaje = false } = {}) {
    setRegistro(null); setResponsables([]); setAreas([]); setArea(""); setResponsable("");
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
      if (!caso || String(caso.id) !== limpio || typeof caso.puede_reasignar !== "boolean") {
        throw new Error("La API no devolvió un detalle válido para ese radicado.");
      }
      setRegistro(caso);
      if (!caso.puede_reasignar) return;
      try {
        const [lista, catalogoAreas, catalogoResponsables] = await Promise.all([
          apiRequest("/responsables", token, { signal: controller.signal }),
          apiRequest("/catalogos/areas", token, { signal: controller.signal }, SNC_API),
          apiRequest("/catalogos/responsables", token, { signal: controller.signal }, SNC_API),
        ]);
        if (consultaActual.current !== controller) return;
        if (![lista, catalogoAreas, catalogoResponsables].every(Array.isArray)) throw new Error("Los catálogos SNC no están disponibles.");
        const areasActivas = [...new Map(catalogoAreas.filter(a => idValido(a.id) && a.nombre)
          .map(a => [String(a.id), a.nombre])).entries()];
        const idsAreas = new Set(areasActivas.map(([idArea]) => idArea));
        setAreas(areasActivas);
        setResponsables(combinarResponsables(catalogoResponsables, lista, idsAreas));
        // El usuario debe escoger explícitamente el área de destino.
        // La asignación actual se conserva únicamente en el resumen superior.
        setArea("");
        setResponsable("");
      } catch (e) {
        if (!controller.signal.aborted && consultaActual.current === controller) {
          setError(e.message || "No se pudieron cargar los responsables. Actualiza el detalle.");
          setRequiereConsulta(true);
        }
      }
    } catch (e) {
      if (!controller.signal.aborted && consultaActual.current === controller) {
        setError(e.message || "No se pudo consultar la SNC.");
      }
    } finally {
      if (consultaActual.current === controller) { consultaActual.current = null; setCargando(false); }
    }
  }

  const destinosArea = destinosDelArea(responsables, area, registro);
  const destino = destinosArea.find(r => String(r.id_responsable_snc) === responsable);
  function seleccionarArea(valor) {
    setArea(valor);
    setResponsable(responsableUnico(responsables, valor, registro));
  }
  const puedeGuardar = Boolean(registro?.puede_reasignar && destino?.puede_reasignar && motivo.trim() && !requiereConsulta
    && !cargando && !guardando && String(registro.id) === id.trim());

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
      setMensaje(result?.mensaje || "SNC reasignada correctamente.");
      window.dispatchEvent(new Event("snc-pqrf-actualizadas"));
      await consultar(casoId, { conservarMensaje: true });
    } catch (e) {
      // Si otra persona modificó el caso, o falló la conexión, jamás repetir el PATCH automáticamente.
      setError(e.status ? (e.message || "No se pudo reasignar la SNC.")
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
          <div><h1 className="text-2xl font-bold text-slate-900">Reasignar Salidas No Conformes</h1>
            <p className="text-sm text-slate-500">Reasignación administrativa · SuperAdmin</p></div>
        </div>
        <button type="button" onClick={() => setAbierto(true)} className={`${boton} mt-4`}><ArrowLeftRight size={17} /> Reasignar SNC</button>
      </header>

      <Dialog open={abierto} onOpenChange={cerrarModal}>
        <DialogContent className="!w-[calc(100vw-24px)] max-w-3xl max-h-[90dvh] overflow-y-auto rounded-xl bg-white p-4 sm:p-6"
          onEscapeKeyDown={e => { if (guardadoActual.current) e.preventDefault(); }}
          onPointerDownOutside={e => { if (guardadoActual.current) e.preventDefault(); }}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 pr-6 text-lg font-bold text-emerald-900 sm:text-xl"><ArrowLeftRight size={21} className="shrink-0" /> Reasignar salida no conforme</DialogTitle>
            <DialogDescription>Busca el radicado y selecciona el nuevo responsable de gestión.</DialogDescription>
          </DialogHeader>

          <form onSubmit={e => { e.preventDefault(); if (!guardando && !cargando) consultar(); }} className="space-y-2">
            <label htmlFor="snc-reasignacion-id" className="block text-sm font-semibold text-slate-800">Número de radicado SNC</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input id="snc-reasignacion-id" inputMode="numeric" value={id} maxLength={16}
                disabled={cargando || guardando} onChange={e => { setId(e.target.value); limpiarDetalle(); }}
                placeholder="Ej. 10" className={`${campo} min-w-0 flex-1`} />
              <button type="submit" disabled={!idValido(id) || cargando || guardando} className={boton}>
                {cargando ? <RefreshCw size={16} className="animate-spin" /> : <Search size={16} />} {cargando ? "Consultando…" : "Buscar"}
              </button>
            </div>
          </form>
          {mensaje && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">{mensaje}</p>}
          {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle size={17} className="mt-0.5 shrink-0" /><span>{error}</span></div>}

          {registro && (
            <section className="space-y-4 rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">SNC N.º {registro.id}</h2>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${registro.puede_reasignar ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}>{registro.activo ? registro.estado : "INHABILITADA"}</span>
              </div>
              <div className="grid gap-3 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2">
                <div><p className="text-xs font-semibold text-slate-500">Registrada por</p><p className="break-words font-semibold text-slate-900">{registro.usuario_creador || "Usuario original no disponible"}</p></div>
                <div><p className="text-xs font-semibold text-slate-500">Área de origen</p><p className="break-words text-slate-900">{registro.area_origen || "Sin área de origen registrada"}</p></div>
                <div><p className="text-xs font-semibold text-slate-500">Responsable actual</p><p className="break-words font-semibold text-slate-900">{registro.responsable || "Sin responsable"}</p><p className="break-words text-xs text-slate-500">Usuario: {registro.usuario_responsable || "Sin cuenta asignada"}</p></div>
                <div><p className="text-xs font-semibold text-slate-500">Área responsable actual</p><p className="break-words text-slate-900">{registro.area_responsable || "—"}</p></div>
                <div className="sm:col-span-2"><p className="text-xs font-semibold text-slate-500">Correo destinatario actual</p><p className="break-all text-slate-900">{registro.correo_destinatario || "Sin correo registrado"}</p></div>
                <div className="sm:col-span-2"><p className="text-xs font-semibold text-slate-500">Proceso que diligenció la SNC</p><p className="break-words text-slate-900">{registro.proceso || "—"}</p></div>
                <div><p className="text-xs font-semibold text-slate-500">Fecha de la SNC</p><p className="text-slate-900">{fechaSuceso(registro.fecha_snc)}</p></div>
                <div><p className="text-xs font-semibold text-slate-500">Fecha de creación</p><p className="text-slate-900">{fechaLocal(registro.fecha_creacion)}</p></div>
              </div>
              <div className="rounded-lg border border-slate-100 p-3"><h3 className="mb-1 text-xs font-semibold text-slate-500">Descripción original</h3><p className="max-h-32 overflow-y-auto whitespace-pre-wrap break-words text-sm text-slate-800">{registro.descripcion || "Sin descripción."}</p></div>
              {!registro.puede_reasignar && <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">Este caso no admite reasignación. Solo se permiten SNC activas pendientes de respuesta.</p>}
              {registro.puede_reasignar && (
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <h3 className="font-semibold text-slate-900">Nueva asignación</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div><label htmlFor="snc-reasignacion-area" className="mb-1 block text-sm font-medium">Área responsable de gestionar la SNC *</label>
                      <select id="snc-reasignacion-area" value={area} disabled={guardando || cargando || confirmando || requiereConsulta}
                        onChange={e => seleccionarArea(e.target.value)} className={campo}>
                        <option value="">Seleccione una opción</option>
                        {areas.map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
                      </select></div>
                    <div><label htmlFor="snc-reasignacion-responsable" className="mb-1 block text-sm font-medium">Responsable de gestionar la SNC *</label>
                      <select id="snc-reasignacion-responsable" value={responsable} disabled={!area || guardando || cargando || confirmando || requiereConsulta}
                        onChange={e => setResponsable(e.target.value)} className={campo}>
                        <option value="">Seleccione una opción</option>
                        {destinosArea.map(r => <option key={r.id_responsable_snc} value={String(r.id_responsable_snc)}>{r.responsable}</option>)}
                      </select>
                      {!cargando && !requiereConsulta && area && !destinosArea.length && <p className="mt-1 text-xs text-slate-500">No hay otro responsable configurado en el catálogo de esta área.</p>}
                    </div>
                    <div><label htmlFor="snc-reasignacion-correo" className="mb-1 block text-sm font-medium">Correo del responsable que recibirá la notificación *</label>
                      <input id="snc-reasignacion-correo" value={destino?.correo_destinatario || ""} readOnly
                        placeholder="Seleccione primero un responsable" className={`${campo} !bg-slate-100`} />
                    </div>
                    <div><label htmlFor="snc-reasignacion-estado" className="mb-1 block text-sm font-medium">Estado actual</label>
                      <input id="snc-reasignacion-estado" value={registro.estado} readOnly className={`${campo} !bg-slate-100 font-semibold`} />
                    </div>
                  </div>
                  {destino && !destino.puede_reasignar && <p role="status" className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><AlertCircle size={17} className="mt-0.5 shrink-0" />{destino.motivo_bloqueo}</p>}
                  <div><label htmlFor="snc-reasignacion-motivo" className="mb-1 block text-sm font-medium">Motivo de reasignación *</label>
                    <textarea id="snc-reasignacion-motivo" value={motivo} rows={3} maxLength={2000}
                      disabled={guardando || cargando || confirmando || requiereConsulta} onChange={e => setMotivo(e.target.value)} className={campo}
                      placeholder="Indica por qué debe cambiarse el responsable." /></div>
                  {confirmando && destino ? <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950">
                    <p className="font-semibold">Confirmar reasignación de SNC N.º {registro.id}</p>
                    <p><strong>Anterior:</strong> {registro.responsable || "Sin responsable"} · {registro.area_responsable || "Sin área"}</p>
                    <p><strong>Nuevo:</strong> {destino.responsable} · {destino.area_responsable}</p>
                    <p className="break-all"><strong>Correo destinatario:</strong> {destino.correo_destinatario}</p>
                    <p>Se conservarán el estado, las fechas, documentos y gestiones existentes.</p>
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
                {Array.isArray(registro.auditoria) && registro.auditoria.length ? <div className="space-y-2">
                  {registro.auditoria.map(h => <div key={h.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
                    <p className="font-medium text-slate-900">{h.usuario || "Administrador"} · {fechaLocal(h.fecha)}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{h.motivo || "Sin observaciones"}</p>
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
