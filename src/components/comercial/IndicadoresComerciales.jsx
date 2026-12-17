import React, { useEffect, useMemo, useRef, useState } from "react";
import { Activity, ArrowDownRight, ArrowRight, BarChart3, CalendarDays, ChevronLeft, ChevronRight, Filter, Layers, RefreshCw, Search, Target, TrendingUp, Users, X } from "lucide-react";
import { usePermisosComercial } from "./PermisosComercial";
import GestionLeadView from "./GestionLeadView";
import { obtenerIndicadoresComerciales, obtenerDetalleIndicadoresComerciales } from "@/services/indicadoresComercialService";
import "./IndicadoresComerciales.css";

const ESTADOS = {
  PENDIENTE_COTIZAR: { nombre: "Pendiente por cotizar", color: "#d97706" },
  COTIZADO: { nombre: "Cotizada sin cierre", color: "#2563eb" },
  GANADA: { nombre: "Ganada", color: "#059669" },
  PERDIDA: { nombre: "Perdida", color: "#dc4963" },
  CANCELADA: { nombre: "Cancelada", color: "#64748b" },
  NO_COTIZADO: { nombre: "No cotizada (cerrada)", color: "#a78bfa" },
};
const PERIODOS = [
  ["todo", "Histórico"], ["semana", "Semana"], ["mes", "Mes"],
  ["anio", "Año"], ["personalizado", "Rango"],
];
const GRUPOS = {
  todos: { nombre: "Leads creados", color: "#085145", icono: Layers },
  cotizados: { nombre: "Leads cotizados", color: "#059669", icono: TrendingUp },
  sin_cotizar: { nombre: "Leads sin cotizar", color: "#d97706", icono: ArrowDownRight },
};
const DIMENSIONES = [
  { id: "responsables", nombre: "Responsable", campo: "id_responsable" },
  { id: "origenes", nombre: "Origen", campo: "id_origen" },
  { id: "lineas_negocio", nombre: "Línea de negocio", campo: "id_linea_negocio" },
];
const NUM = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
const num = (n) => NUM.format(Number(n) || 0);
const pct = (n) => `${num(n)}%`;
const valorGrupo = (fila, grupo) => Number(fila[grupo === "todos" ? "total" : grupo]) || 0;
const porcentajeGeneral = (n, t) => t ? (n * 100 / t) : 0;
const fechaCorta = (v) => v ? new Intl.DateTimeFormat("es-CO", { dateStyle: "short", timeZone: "America/Bogota" }).format(new Date(v)) : "—";
const fechaPeriodo = (v) => v ? new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(v + "T00:00:00Z")) : "—";
const fechaCalendario = (v, mensual = false) => v ? new Intl.DateTimeFormat("es-CO", mensual ? { month: "short", year: "2-digit", timeZone: "UTC" } : { day: "2-digit", month: "short", timeZone: "UTC" }).format(new Date(v + "T00:00:00Z")) : "—";
const hoyColombia = () => {
  const partes = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return `${partes.year}-${partes.month}-${partes.day}`;
};
const inicial = () => ({ periodo: "todo", fecha: hoyColombia(), desde: "", hasta: "", id_responsable: "", id_origen: "", id_linea_negocio: "" });
const limpiarFiltros = (f) => {
  const p = { ...f };
  if (f.periodo === "todo") delete p.fecha;
  if (f.periodo !== "personalizado") { delete p.desde; delete p.hasta; }
  if (f.periodo === "personalizado") delete p.fecha;
  return p;
};
const LIMIT = 20;
const MENSAJE_ESTADO = (e) => ESTADOS[e]?.nombre || e;
function navegarFecha(fecha, periodo, paso) {
  const d = new Date(fecha + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return hoyColombia();
  if (periodo === "semana") d.setUTCDate(d.getUTCDate() + paso * 7);
  else if (periodo === "mes") { d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + paso); }
  else if (periodo === "anio") { d.setUTCDate(1); d.setUTCMonth(0); d.setUTCFullYear(d.getUTCFullYear() + paso); }
  return d.toISOString().slice(0, 10);
}

function Tarjeta({ grupo, cantidad, porcentaje, activa, alElegir }) {
  const g = GRUPOS[grupo], Icono = g.icono;
  return <button type="button" className={`ic-kpi ${activa ? "ic-kpi-active" : ""}`} style={{ "--tone": g.color }} aria-pressed={activa} onClick={alElegir}>
    <div className="ic-kpi-head"><span>{g.nombre}</span><span className="ic-kpi-icon"><Icono size={20}/></span></div>
    <div className="ic-kpi-value"><strong>{num(cantidad)}</strong><span>{pct(porcentaje)}</span></div>
    <div className="ic-kpi-track"><i style={{ width: `${Math.min(porcentaje, 100)}%` }}/></div>
    <span className="ic-kpi-link">Consultar oportunidades <ArrowRight size={15}/></span>
  </button>;
}

function DonutEstados({ estados, grupo, totalGeneral, alElegir }) {
  const items = estados.map((e) => ({
    ...e, cantidad: valorGrupo(e, grupo), color: ESTADOS[e.codigo]?.color || "#64748b", etiqueta: ESTADOS[e.codigo]?.nombre || e.nombre,
  }));
  const total = items.reduce((s, e) => s + e.cantidad, 0);
  const [hover, setHover] = useState(null);
  const seleccionado = items.find((x) => x.codigo === hover);
  let acumulado = 0;
  const circ = 2 * Math.PI * 77;
  return <div className="ic-donut-layout">
    <div className="ic-donut-box">
      <svg viewBox="0 0 208 208" className="ic-donut" aria-label="Distribución por estado">
        <circle cx="104" cy="104" r="77" fill="none" stroke="#edf2f1" strokeWidth="24"/>
        {items.filter((e) => e.cantidad > 0).map((e) => {
          const largo = e.cantidad / total * circ, previo = acumulado; acumulado += largo;
          return <circle key={e.codigo} cx="104" cy="104" r="77" fill="none" stroke={e.color}
            strokeWidth={hover === e.codigo ? 30 : 24} strokeDasharray={`${largo} ${circ - largo}`} strokeDashoffset={-previo}
            transform="rotate(-90 104 104)" role="button" tabIndex={0} className="ic-chart-target"
            aria-label={`${e.etiqueta}: ${e.cantidad} Leads, ${pct(porcentajeGeneral(e.cantidad, totalGeneral))} del total`}
            onMouseEnter={() => setHover(e.codigo)} onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(e.codigo)} onBlur={() => setHover(null)}
            onClick={() => alElegir(e)}
            onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); alElegir(e); } }}>
            <title>{`${e.etiqueta}: ${e.cantidad} Leads · ${pct(porcentajeGeneral(e.cantidad, totalGeneral))} del total`}</title>
          </circle>;
        })}
        <text x="104" y="101" textAnchor="middle" className="ic-donut-number">{num(seleccionado?.cantidad ?? total)}</text>
        <text x="104" y="120" textAnchor="middle" className="ic-donut-label">{seleccionado ? pct(porcentajeGeneral(seleccionado.cantidad, totalGeneral)) + " del total" : "Oportunidades"}</text>
      </svg>
      <div className="ic-donut-caption">{seleccionado?.etiqueta || GRUPOS[grupo].nombre}</div>
    </div>
    <div className="ic-legend">
      {items.map((e) => <button key={e.codigo} type="button" className="ic-legend-row" onClick={() => alElegir(e)} onMouseEnter={() => setHover(e.codigo)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(e.codigo)} onBlur={() => setHover(null)}>
        <i className="ic-dot" style={{ background: e.color }}/><span>{e.etiqueta}</span>
        <strong>{num(e.cantidad)}</strong><small>{pct(porcentajeGeneral(e.cantidad, totalGeneral))}</small>
      </button>)}
      <div className="ic-legend-total"><span>Total seleccionado</span><strong>{num(total)}</strong><span>{pct(porcentajeGeneral(total, totalGeneral))}</span></div>
    </div>
  </div>;
}

function Evolucion({ datos, mensual, alElegir }) {
  const [activo, setActivo] = useState(null);
  const series = [
    { key: "total", nombre: "Creados", color: "#07594a", grupo: "todos" },
    { key: "cotizados", nombre: "Cotizados", color: "#10b981", grupo: "cotizados" },
    { key: "ganadas", nombre: "Ganadas", color: "#2563eb", grupo: "todos", estado: "GANADA" },
  ];
  const puntos = datos || [];
  const ancho = Math.max(520, puntos.length * 46 + 86), alto = 218;
  const l = 46, r = 24, top = 14, bottom = 174, max = Math.max(1, ...puntos.map((d) => Number(d.total) || 0));
  const techo = Math.max(4, Math.ceil(max / 4) * 4);
  const xx = (i) => puntos.length === 1 ? (l + ancho - r) / 2 : l + i * (ancho - r - l) / Math.max(1, puntos.length - 1);
  const yy = (v) => bottom - Number(v || 0) * (bottom - top) / techo;
  const actual = puntos.find((d) => d.id === activo);
  const elegir = (p, s) => alElegir(p, s);
  return <>
    <div className="ic-series">{series.map((s) => <span key={s.key}><i className="ic-dot" style={{ background: s.color }}/>{s.nombre}</span>)}</div>
    {!puntos.length ? <p className="ic-empty">No hay datos para representar.</p> :
      <div className="ic-trend-scroll">
        <svg className="ic-trend" style={{ minWidth: ancho }} viewBox={`0 0 ${ancho} ${alto}`} aria-label="Evolución de Leads por fecha de creación">
          {Array.from({ length: 5 }, (_, i) => techo * i / 4).map((v) => <g key={v}>
            <line x1={l} y1={yy(v)} x2={ancho - r} y2={yy(v)} stroke="#e8efed" strokeDasharray="4 4"/>
            <text x={l - 9} y={yy(v) + 4} textAnchor="end" className="ic-axis">{num(v)}</text>
          </g>)}
          {series.map((s) => <polyline key={s.key} points={puntos.map((p, i) => `${xx(i)},${yy(p[s.key])}`).join(" ")} stroke={s.color} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>)}
          {series.map((s) => puntos.map((p, i) => <circle key={s.key + p.id} cx={xx(i)} cy={yy(p[s.key])} r={activo === p.id ? 6 : 4} fill={s.color} stroke="white" strokeWidth="1.4"
            role="button" tabIndex={0} className="ic-chart-target" aria-label={`${fechaCalendario(p.id, mensual)}, ${s.nombre}: ${p[s.key]}`}
            onMouseEnter={() => setActivo(p.id)} onMouseLeave={() => setActivo(null)} onFocus={() => setActivo(p.id)} onBlur={() => setActivo(null)} onClick={() => elegir(p, s)}
            onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); elegir(p, s); } }}>
              <title>{`${fechaCalendario(p.id, mensual)} — ${s.nombre}: ${p[s.key]}`}</title>
          </circle>))}
          {puntos.map((p, i) => <g key={p.id} role="button" tabIndex={0} className="ic-chart-target" onClick={() => elegir(p, series[0])}
            onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); elegir(p, series[0]); } }}>
            <rect x={xx(i)-22} width="44" y={bottom+4} height="34" fill="transparent"/>
            <text x={xx(i)} y={bottom + 22} textAnchor="middle" className="ic-axis">{fechaCalendario(p.id, mensual)}</text>
            <title>{`${p.id}: ${p.total} creados, ${p.cotizados} cotizados, ${p.ganadas} ganados`}</title>
          </g>)}
        </svg>
      </div>}
    <p className="ic-chart-hint" aria-live="polite">{actual ? `${fechaCalendario(actual.id, mensual)}: ${actual.total} creados · ${actual.cotizados} cotizados · ${actual.ganadas} ganados` : "Selecciona un punto o fecha para consultar las oportunidades."}</p>
  </>;
}

function Dimension({ data, grupo, totalGeneral, alElegir }) {
  const [dimension, setDimension] = useState("responsables");
  const actual = DIMENSIONES.find((x) => x.id === dimension);
  const filas = (data[dimension] || []).slice().sort((a, b) => valorGrupo(b, grupo) - valorGrupo(a, grupo));
  const max = Math.max(1, ...filas.map((d) => valorGrupo(d, grupo)));
  return <>
    <div className="ic-tabs" role="group" aria-label="Agrupar oportunidades">
      {DIMENSIONES.map((d) => <button type="button" key={d.id} aria-pressed={dimension === d.id} className={dimension === d.id ? "ic-tab-active" : ""} onClick={() => setDimension(d.id)}>{d.nombre}</button>)}
    </div>
    <div className="ic-rank-list">
      {!filas.length && <p className="ic-empty">No hay oportunidades en este período.</p>}
      {filas.map((f) => {
        const n = valorGrupo(f, grupo), p = porcentajeGeneral(n, totalGeneral);
        return <button key={f.id} type="button" className="ic-rank-row" onClick={() => alElegir(actual, f)} title={`${f.nombre}: ${n} Leads · ${pct(p)} del total`}>
          <span className="ic-rank-name">{f.nombre}</span>
          <span className="ic-rank-value">{num(n)} <small>{pct(p)}</small></span>
          <span className="ic-rank-track"><i style={{ width: `${n * 100 / max}%`, background: GRUPOS[grupo].color }}/></span>
        </button>;
      })}
    </div>
  </>;
}

function Detalle({ referencia, seleccion, resultado, estado, error, offset, setOffset, onAbrir, reintentar, limpiar, puedeGestionar }) {
  const total = resultado?.total || 0, filas = resultado?.registros || [];
  return <section className="ic-panel ic-detail" ref={referencia} aria-label="Detalle de oportunidades">
    <div className="ic-panel-head"><div><h2><Search size={19}/> Detalle de oportunidades</h2><p>{seleccion.titulo || "Leads creados"}</p></div>
      <div className="ic-detail-actions"><span className="ic-count">{estado === "listo" ? num(total) + " Leads" : "Consultando"}</span>{seleccion.titulo !== "Leads creados" && <button className="ic-btn ic-btn-outline" type="button" onClick={limpiar}><X size={15}/> Ver todos</button>}</div>
    </div>
    {estado === "cargando" ? <div className="ic-empty" role="status">Consultando oportunidades...</div> : error ? <div role="alert" className="ic-error">{error} <button type="button" onClick={reintentar}>Reintentar</button></div> :
      <>
        <div className="ic-table-wrap"><table className="ic-table">
          <thead><tr><th>ID</th><th>Fecha</th><th>Razón social</th><th>Responsable</th><th>Línea de negocio</th><th>Origen</th><th>Estado actual</th><th>Ofertas enviadas</th><th>Acción</th></tr></thead>
          <tbody>{filas.map((l) => <tr key={l.id_lead}>
            <td>#{l.id_lead}</td><td className="ic-nowrap">{fechaCorta(l.fecha_creacion)}</td><td><strong>{l.razon_social}</strong></td><td>{l.responsable}</td><td>{l.linea_negocio}</td><td>{l.origen}</td>
            <td><span className="ic-state" style={{ "--state": ESTADOS[l.estado]?.color || "#64748b" }}><i/>{MENSAJE_ESTADO(l.estado)}</span></td><td className="ic-numeric">{num(l.enviadas)}</td>
            <td><button className="ic-detail-link" type="button" onClick={() => onAbrir(l.id_lead)}>{puedeGestionar && ["PENDIENTE_COTIZAR", "COTIZADO"].includes(l.estado) ? "Gestionar" : "Ver"} <ArrowRight size={14}/></button></td>
          </tr>)}
          {!filas.length && <tr><td colSpan={9} className="ic-empty">No se encontraron oportunidades para esta selección.</td></tr>}</tbody>
        </table></div>
        <div className="ic-pagination"><span>{total ? `${offset + 1}–${Math.min(offset + filas.length, total)} de ${num(total)} registros` : "Sin registros"}</span><div>
          <button className="ic-btn ic-btn-outline" type="button" disabled={!offset} onClick={() => setOffset(Math.max(0, offset - LIMIT))}><ChevronLeft size={16}/> Anterior</button>
          <button className="ic-btn ic-btn-outline" type="button" disabled={offset + LIMIT >= total} onClick={() => setOffset(offset + LIMIT)}>Siguiente <ChevronRight size={16}/></button>
        </div></div>
      </>}
  </section>;
}

const SELECCION_INICIAL = { grupo: "todos", titulo: "Leads creados" };
export default function IndicadoresComerciales() {
  const { puedeConsultar, puedeGestionar, cargando: verificando, error: errorPermiso } = usePermisosComercial();
  const [borrador, setBorrador] = useState(inicial);
  const [filtros, setFiltros] = useState(() => limpiarFiltros(inicial()));
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState(null);
  const [catalogos, setCatalogos] = useState({ responsables: [], origenes: [], lineas_negocio: [] });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [errorFiltro, setErrorFiltro] = useState("");
  const [grupo, setGrupo] = useState("todos");
  const [seleccion, setSeleccion] = useState(SELECCION_INICIAL);
  const [offset, setOffset] = useState(0);
  const [detalle, setDetalle] = useState(null);
  const [estadoDetalle, setEstadoDetalle] = useState("cargando");
  const [errorDetalle, setErrorDetalle] = useState("");
  const [revisionDetalle, setRevisionDetalle] = useState(0);
  const [leadAbierto, setLeadAbierto] = useState(null);
  const detalleRef = useRef(null);

  useEffect(() => {
    if (!puedeConsultar) return;
    const controller = new AbortController(); let vigente = true;
    setCargando(true); setError(""); setData(null);
    obtenerIndicadoresComerciales(filtros, controller.signal)
      .then((r) => {
        if (!vigente) return;
        setData(r);
        // Las opciones conocidas permanecen disponibles al cruzar filtros.
        setCatalogos((prev) => Object.fromEntries(DIMENSIONES.map((d) => [
          d.id, [...new Map([...(prev[d.id] || []), ...(r[d.id] || [])].map((x) => [x.id, x])).values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
        ])));
      }).catch((e) => { if (vigente && e.name !== "AbortError") setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; controller.abort(); };
  }, [puedeConsultar, filtros, revision]);

  const parametrosDetalle = useMemo(() => {
    const { titulo, ...parametros } = seleccion;
    return { ...filtros, ...parametros, offset, limite: LIMIT };
  }, [filtros, seleccion, offset]);
  useEffect(() => {
    if (!puedeConsultar) return;
    const controller = new AbortController(); let vigente = true;
    setEstadoDetalle("cargando"); setDetalle(null); setErrorDetalle("");
    obtenerDetalleIndicadoresComerciales(parametrosDetalle, controller.signal)
      .then((r) => { if (vigente) { setDetalle(r); setEstadoDetalle("listo"); } })
      .catch((e) => { if (vigente && e.name !== "AbortError") { setErrorDetalle(e.message); setEstadoDetalle("error"); } });
    return () => { vigente = false; controller.abort(); };
  }, [puedeConsultar, parametrosDetalle, revision, revisionDetalle]);

  const cambiar = (campo, valor) => { setErrorFiltro(""); setBorrador((p) => ({ ...p, [campo]: valor })); };
  const aplicar = (e) => {
    e?.preventDefault();
    if (borrador.periodo === "personalizado" && (!borrador.desde || !borrador.hasta || borrador.hasta < borrador.desde)) {
      setErrorFiltro("Selecciona un rango de fechas válido."); return;
    }
    if (["semana", "mes", "anio"].includes(borrador.periodo) && !borrador.fecha) {
      setErrorFiltro("Selecciona la fecha de referencia."); return;
    }
    setErrorFiltro(""); setFiltros(limpiarFiltros(borrador)); setOffset(0); setSeleccion({ grupo, titulo: GRUPOS[grupo].nombre });
  };
  const limpiarTodo = () => {
    const f = inicial(); setBorrador(f); setFiltros(limpiarFiltros(f)); setErrorFiltro("");
    setGrupo("todos"); setSeleccion(SELECCION_INICIAL); setOffset(0);
  };
  const elegir = (s, desplazar = true) => {
    setSeleccion(s); setOffset(0);
    if (desplazar) requestAnimationFrame(() => detalleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const elegirGrupo = (g) => { setGrupo(g); elegir({ grupo: g, titulo: GRUPOS[g].nombre }, false); };
  const refrescar = () => { setRevision((r) => r + 1); };
  if (verificando) return <div className="ic-root ic-empty" role="status">Validando acceso a los indicadores...</div>;
  if (!puedeConsultar) return <div className="ic-root ic-error" role="alert">{errorPermiso ? "No fue posible verificar los permisos." : "No tienes permiso para consultar Indicadores Comerciales."}</div>;
  if (leadAbierto) return <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-4"><GestionLeadView idLead={leadAbierto} onVolver={() => { setLeadAbierto(null); refrescar(); }}/></div>;

  const resumen = data?.resumen || {};
  const totalGeneral = Number(resumen.total_leads) || 0;
  return <main className="ic-root" aria-label="Indicadores comerciales">
    <header className="ic-header">
      <div className="ic-header-icon"><BarChart3 size={26}/></div>
      <div className="ic-header-copy"><h1>Indicadores comerciales</h1><p>Oportunidades creadas en el período y su estado actual.</p></div>
      <button type="button" className="ic-btn ic-btn-outline" onClick={refrescar} disabled={cargando}><RefreshCw size={16}/> Actualizar</button>
    </header>
    <form className="ic-panel ic-filter-panel" onSubmit={aplicar}>
      <div className="ic-filter-row">
        <div className="ic-filter-title"><CalendarDays size={18}/> Período</div>
        <div className="ic-tabs ic-period-tabs" role="group" aria-label="Período de consulta">
          {PERIODOS.map(([id, nombre]) => <button type="button" key={id} aria-pressed={borrador.periodo === id} className={borrador.periodo === id ? "ic-tab-active" : ""} onClick={() => cambiar("periodo", id)}>{nombre}</button>)}
        </div>
        {["semana", "mes", "anio"].includes(borrador.periodo) && <div className="ic-date-nav">
          <button type="button" className="ic-btn ic-btn-outline" aria-label="Período anterior" onClick={() => cambiar("fecha", navegarFecha(borrador.fecha, borrador.periodo, -1))}><ChevronLeft size={17}/></button>
          <label><span>Fecha de referencia</span><input aria-label="Fecha de referencia" type="date" value={borrador.fecha} onChange={(e) => cambiar("fecha", e.target.value)} required/></label>
          <button type="button" className="ic-btn ic-btn-outline" aria-label="Período siguiente" onClick={() => cambiar("fecha", navegarFecha(borrador.fecha, borrador.periodo, 1))}><ChevronRight size={17}/></button>
        </div>}
        {borrador.periodo === "personalizado" && <div className="ic-date-nav">
          <label><span>Desde</span><input type="date" value={borrador.desde} onChange={(e) => cambiar("desde", e.target.value)} required/></label>
          <label><span>Hasta</span><input type="date" min={borrador.desde || undefined} value={borrador.hasta} onChange={(e) => cambiar("hasta", e.target.value)} required/></label>
        </div>}
      </div>
      <div className="ic-filter-fields">
        {DIMENSIONES.map((d) => <label key={d.id}><span>{d.nombre}</span><select value={borrador[d.campo]} onChange={(e) => cambiar(d.campo, e.target.value)}><option value="">Todos</option>{catalogos[d.id].map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>)}
        <div className="ic-filter-actions"><button type="button" className="ic-btn ic-btn-outline" onClick={limpiarTodo}>Limpiar</button><button type="submit" className="ic-btn ic-btn-primary"><Filter size={16}/> Aplicar filtros</button></div>
      </div>
      {errorFiltro && <p role="alert" className="ic-error">{errorFiltro}</p>}
    </form>
    {cargando ? <div className="ic-panel ic-empty" role="status">Cargando indicadores comerciales...</div> : error ? <div className="ic-error" role="alert">{error} <button type="button" onClick={refrescar}>Reintentar</button></div> : data && <>
      <div className="ic-context"><span><CalendarDays size={15}/>{data.filtros?.desde ? `${fechaPeriodo(data.filtros.desde)} — ${fechaPeriodo(data.filtros.hasta)}` : "Histórico completo"}</span><span>Porcentajes sobre {num(totalGeneral)} Leads</span></div>
      <section className="ic-kpi-grid" aria-label="Total de oportunidades">
        <Tarjeta grupo="todos" cantidad={totalGeneral} porcentaje={totalGeneral ? 100 : 0} activa={grupo === "todos"} alElegir={() => elegirGrupo("todos")}/>
        <Tarjeta grupo="cotizados" cantidad={resumen.leads_cotizados} porcentaje={resumen.porcentaje_cotizados} activa={grupo === "cotizados"} alElegir={() => elegirGrupo("cotizados")}/>
        <Tarjeta grupo="sin_cotizar" cantidad={resumen.leads_sin_cotizar} porcentaje={resumen.porcentaje_sin_cotizar} activa={grupo === "sin_cotizar"} alElegir={() => elegirGrupo("sin_cotizar")}/>
      </section>
      <div className="ic-metrics">
        <div><span className="ic-metric-icon"><Activity size={18}/></span><span>Cotizaciones enviadas <strong>{num(resumen.cotizaciones_enviadas)}</strong></span></div>
        <button type="button" onClick={() => elegir({ grupo: "todos", estado: "GANADA", titulo: "Oportunidades ganadas" })}><span className="ic-metric-icon"><Target size={18}/></span><span>Conversión general <strong>{pct(resumen.porcentaje_conversion_general)}</strong></span><ArrowRight size={15}/></button>
        <div title="Ganadas / (ganadas + perdidas)"><span className="ic-metric-icon"><TrendingUp size={18}/></span><span>Efectividad de cierre <strong>{pct(resumen.porcentaje_efectividad_cierre)}</strong></span></div>
      </div>
      <div className="ic-chart-grid">
        <section className="ic-panel"><div className="ic-panel-head"><div><h2>Distribución por estado</h2><p>{GRUPOS[grupo].nombre} · porcentaje del total general</p></div></div>
          <DonutEstados key={grupo} estados={data.estados || []} grupo={grupo} totalGeneral={totalGeneral} alElegir={(e) => elegir({ grupo, estado: e.codigo, titulo: `${e.etiqueta} · ${GRUPOS[grupo].nombre}` })}/>
        </section>
        <section className="ic-panel"><div className="ic-panel-head"><div><h2>Evolución de oportunidades</h2><p>Por fecha de creación del Lead</p></div></div>
          <Evolucion datos={data.evolucion} mensual={data.filtros?.granularidad === "month"} alElegir={(p, s) => elegir({ grupo: s.grupo, estado: s.estado, segmento_fecha: p.id, titulo: `${s.nombre} · ${fechaCalendario(p.id, data.filtros?.granularidad === "month")}` })}/>
        </section>
      </div>
      <section className="ic-panel"><div className="ic-panel-head"><div><h2><Users size={19}/> Distribución por categoría</h2><p>{GRUPOS[grupo].nombre} · selecciona una barra para consultar el detalle.</p></div></div>
        <Dimension data={data} grupo={grupo} totalGeneral={totalGeneral} alElegir={(d, f) => elegir({ grupo, [d.campo]: f.id, titulo: `${GRUPOS[grupo].nombre} · ${f.nombre}` })}/>
      </section>
      <Detalle puedeGestionar={puedeGestionar} referencia={detalleRef} seleccion={seleccion} resultado={detalle} estado={estadoDetalle} error={errorDetalle} offset={offset} setOffset={setOffset} onAbrir={(id) => {setLeadAbierto(id); window.scrollTo({ top: 0, behavior: "smooth" });}} reintentar={() => setRevisionDetalle((r) => r + 1)} limpiar={() => elegirGrupo("todos")}/>
    </>}
  </main>;
}
