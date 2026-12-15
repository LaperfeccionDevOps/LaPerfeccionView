import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  ChevronDown,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  HeartPulse,
  History,
  RefreshCw,
  Search,
  User,
  X,
  XCircle,
} from 'lucide-react';

import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';


const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  '';

const REGISTROS_POR_PAGINA = 10;


const TIPOS_INCAPACIDAD_EDITABLES = [
  {
    value: 'INCAPACIDAD_1_2_DIAS',
    label: 'INCAPACIDAD DE 1 Y 2 DÍAS',
  },
  {
    value: 'ACCIDENTE_TRANSITO',
    label: 'ACCIDENTE DE TRÁNSITO',
  },
  {
    value: 'ACCIDENTE_TRABAJO',
    label: 'ACCIDENTE DE TRABAJO (ARL)',
  },
  {
    value: 'INCAPACIDAD_3_MAS_DIAS',
    label: 'INCAPACIDAD DE 3 O MÁS DÍAS',
  },
  {
    value: 'LICENCIA_MATERNA',
    label: 'LICENCIA MATERNA',
  },
  {
    value: 'LICENCIA_PATERNA',
    label: 'LICENCIA PATERNA',
  },
];


const formatearFecha = (valor) => {
  if (!valor) return 'Sin fecha';

  const texto = String(valor).slice(0, 10);
  const partes = texto.split('-');

  if (partes.length !== 3) return valor;

  const [anio, mes, dia] = partes;

  return `${dia}/${mes}/${anio}`;
};


const calcularFechaFinal = (fechaInicio, dias) => {
  const diasNumero = Number(dias);

  if (
    !fechaInicio ||
    !Number.isInteger(diasNumero) ||
    diasNumero <= 0
  ) {
    return '';
  }

  const partes = String(fechaInicio).slice(0, 10).split('-');

  if (partes.length !== 3) {
    return '';
  }

  const [anio, mes, dia] = partes.map(Number);
  const fecha = new Date(anio, mes - 1, dia);

  if (Number.isNaN(fecha.getTime())) {
    return '';
  }

  fecha.setDate(fecha.getDate() + diasNumero - 1);

  const anioFinal = fecha.getFullYear();
  const mesFinal = String(fecha.getMonth() + 1).padStart(2, '0');
  const diaFinal = String(fecha.getDate()).padStart(2, '0');

  return `${anioFinal}-${mesFinal}-${diaFinal}`;
};


const formatearFechaHoraColombia = (valor) => {
  if (!valor) return 'Sin fecha';

  const fecha = new Date(valor);

  if (Number.isNaN(fecha.getTime())) {
    return String(valor);
  }

  return fecha.toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};


const normalizarEstado = (valor) => {
  const estado = String(valor || 'REGISTRADA')
    .trim()
    .toUpperCase();

  return estado || 'REGISTRADA';
};


const obtenerReglaDias = (tipoIncapacidad) => {
  const tipo = String(tipoIncapacidad || '')
    .trim()
    .toUpperCase();

  if (tipo === 'INCAPACIDAD_1_2_DIAS') {
    return {
      min: 1,
      max: 2,
      mensaje: 'Para este tipo de incapacidad debe registrar 1 o 2 días.',
    };
  }

  if (tipo === 'INCAPACIDAD_3_MAS_DIAS') {
    return {
      min: 3,
      max: null,
      mensaje: 'Para este tipo de incapacidad debe registrar mínimo 3 días.',
    };
  }

  return {
    min: 1,
    max: null,
    mensaje: 'Debe registrar una cantidad válida de días de incapacidad.',
  };
};


const formatearTipoIncapacidad = (valor) => {
  if (!valor) return 'Sin información';

  const codigo = String(valor)
    .trim()
    .toUpperCase();

  const nombres = {
    INCAPACIDAD_1_2_DIAS: 'INCAPACIDAD 1 Y 2 DÍAS',
    INCAPACIDAD_1_Y_2_DIAS: 'INCAPACIDAD 1 Y 2 DÍAS',
    ACCIDENTE_TRANSITO: 'ACCIDENTE DE TRÁNSITO',
    ACCIDENTE_DE_TRANSITO: 'ACCIDENTE DE TRÁNSITO',
    ACCIDENTE_TRABAJO_ARL: 'ACCIDENTE DE TRABAJO (ARL)',
    ACCIDENTE_DE_TRABAJO_ARL: 'ACCIDENTE DE TRABAJO (ARL)',
    INCAPACIDAD_3_MAS_DIAS: 'INCAPACIDAD DE 3 O MÁS DÍAS',
    INCAPACIDAD_DE_3_O_MAS_DIAS: 'INCAPACIDAD DE 3 O MÁS DÍAS',
    LICENCIA_MATERNA: 'LICENCIA MATERNA',
    LICENCIA_PATERNA: 'LICENCIA PATERNA',
  };

  return (
    nombres[codigo] ||
    codigo
      .replaceAll('_', ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
};


const getEstadoBadge = (estadoOriginal) => {
  const estado = normalizarEstado(estadoOriginal);

  if (estado === 'APROBADA') {
    return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  }

  if (estado === 'RECHAZADA' || estado === 'NEGADA' || estado === 'NEGADO') {
    return 'bg-red-100 text-red-700 border-red-200';
  }

  if (estado === 'RADICADO') {
    return 'bg-blue-100 text-blue-700 border-blue-200';
  }

  if (estado === 'PENDIENTE RADICACION') {
    return 'bg-amber-100 text-amber-700 border-amber-200';
  }

  if (estado === 'EN PROCESO DE PAGO') {
    return 'bg-violet-100 text-violet-700 border-violet-200';
  }

  if (estado === 'PAGADO') {
    return 'bg-teal-100 text-teal-700 border-teal-200';
  }

  return 'bg-yellow-100 text-yellow-700 border-yellow-200';
};


const mapIncapacidadApi = (item) => ({
  id:
    item?.id_incapacidad ??
    item?.IdIncapacidadTrabajador ??
    item?.id,

  idIncapacidad:
    item?.id_incapacidad ??
    item?.IdIncapacidadTrabajador ??
    item?.id,

  idRegistroPersonal:
    item?.id_registro_personal ??
    item?.IdRegistroPersonal ??
    null,

  identificacion:
    item?.numero_identificacion ??
    item?.NumeroIdentificacion ??
    '',

  empresa:
    item?.empresa_contratante ??
    item?.EmpresaContratante ??
    item?.empresa ??
    item?.Empresa ??
    item?.empresa_nombre ??
    item?.EmpresaNombre ??
    item?.nombre_empresa ??
    item?.NombreEmpresa ??
    'No registrada',

  nombres:
    item?.nombres ??
    item?.Nombres ??
    '',

  apellidos:
    item?.apellidos ??
    item?.Apellidos ??
    '',

  nombre:
    (
      item?.nombre_completo ??
      item?.NombreCompleto ??
      `${item?.nombres ?? item?.Nombres ?? ''} ${item?.apellidos ?? item?.Apellidos ?? ''}`
    )
      .toUpperCase()
      .trim(),

  eps:
    item?.eps ??
    item?.Eps ??
    'No registrada',

  tipoIncapacidad:
    item?.tipo_incapacidad ??
    item?.TipoIncapacidad ??
    '',

  descripcionTipo:
    item?.descripcion_tipo ??
    item?.DescripcionTipoIncapacidad ??
    '',

  fechaInicio:
    item?.fecha_inicio ??
    item?.FechaInicio ??
    '',

  diasIncapacidad:
    Number(
      item?.dias_incapacidad ??
      item?.DiasIncapacidad ??
      0,
    ),

  fechaFinal:
    item?.fecha_final ??
    item?.FechaFinal ??
    '',

  esProrroga: Boolean(
    item?.es_prorroga ??
    item?.EsProrroga ??
    false,
  ),

  conceptoSinergy:
    item?.concepto_sinergy ??
    item?.ConceptoSinergy ??
    '',

  diagnostico:
    item?.diagnostico ??
    item?.Diagnostico ??
    '',

  estado: normalizarEstado(
    item?.estado ??
    item?.Estado ??
    'REGISTRADA',
  ),

  observacionNomina:
    item?.observacion_nomina ??
    item?.ObservacionNomina ??
    '',

  usuarioGestionNomina:
    item?.usuario_gestion_nomina ??
    item?.UsuarioGestionNomina ??
    '',

  fechaGestionNomina:
    item?.fecha_gestion_nomina ??
    item?.FechaGestionNomina ??
    '',

  numeroRadicado:
    item?.numero_radicado ??
    item?.NumeroRadicado ??
    '',

  fechaRadicacion:
    item?.fecha_radicacion ??
    item?.FechaRadicacion ??
    '',

  causalNegacion:
    item?.causal_negacion ??
    item?.CausalNegacion ??
    '',

  fechaPago: item?.fecha_pago ?? item?.FechaPago ?? null,

  valorPagado:
    item?.valor_pagado ??
    item?.ValorPagado ??
    null,

  fechaCreacion:
    item?.fecha_creacion ??
    item?.FechaCreacion ??
    '',

  fechaActualizacion:
    item?.fecha_actualizacion ??
    item?.FechaActualizacion ??
    '',

  totalDocumentos:
    Number(
      item?.total_documentos ??
      item?.TotalDocumentos ??
      0,
    ),

  fueCorregida: Boolean(
    item?.fue_corregida ??
    item?.FueCorregida ??
    false,
  ),

  totalCorrecciones:
    Number(
      item?.total_correcciones ??
      item?.TotalCorrecciones ??
      0,
    ),

  motivoUltimaCorreccion:
    item?.motivo_ultima_correccion ??
    item?.MotivoUltimaCorreccion ??
    '',

  estadoUltimaCorreccion:
    item?.estado_ultima_correccion ??
    item?.EstadoUltimaCorreccion ??
    '',

  fechaSolicitudUltimaCorreccion:
    item?.fecha_solicitud_ultima_correccion ??
    item?.FechaSolicitudUltimaCorreccion ??
    '',

  fechaReenvioUltimaCorreccion:
    item?.fecha_reenvio_ultima_correccion ??
    item?.FechaReenvioUltimaCorreccion ??
    '',

  documentos: Array.isArray(item?.documentos)
    ? item.documentos
    : Array.isArray(item?.Documentos)
      ? item.Documentos
      : [],
});


const mapDocumentoApi = (item) => ({
  idDocumento:
    item?.id_documento ??
    item?.IdDocumentoIncapacidadTrabajador ??
    item?.id,

  idIncapacidad:
    item?.id_incapacidad ??
    item?.IdIncapacidadTrabajador ??
    null,

  tipoDocumento:
    item?.tipo_documento ??
    item?.TipoDocumento ??
    'Documento',

  nombreArchivo:
    item?.nombre_archivo ??
    item?.NombreArchivo ??
    'Documento',

  formato:
    item?.formato ??
    item?.Formato ??
    '',

  mimeType:
    item?.mime_type ??
    item?.MimeType ??
    '',

  tamanoBytes:
    Number(
      item?.tamano_bytes ??
      item?.TamanoBytes ??
      0,
    ),

  fechaCreacion:
    item?.fecha_creacion ??
    item?.FechaCreacion ??
    '',
});


const formatearTamano = (bytes) => {
  const valor = Number(bytes || 0);

  if (!Number.isFinite(valor) || valor <= 0) {
    return 'Sin información';
  }

  if (valor < 1024) {
    return `${valor} B`;
  }

  if (valor < 1024 * 1024) {
    return `${(valor / 1024).toFixed(1)} KB`;
  }

  return `${(valor / (1024 * 1024)).toFixed(1)} MB`;
};


const formatearMonedaColombia = (valor) => {
  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return 'Sin información';
  }

  return numero.toLocaleString('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};


const perteneceAPestana = (estadoOriginal, pestana) => {
  const estado = normalizarEstado(estadoOriginal);

  if (pestana === 'REGISTRADAS') return estado === 'REGISTRADA';
  if (pestana === 'RECHAZADAS') {
    return estado === 'RECHAZADA' || estado === 'NEGADA' || estado === 'NEGADO';
  }
  if (pestana === 'APROBADAS') {
    return estado === 'APROBADA' || estado === 'PENDIENTE RADICACION';
  }
  if (pestana === 'RADICADAS') {
    return (
            estado === 'RADICADO' ||
      estado === 'EN PROCESO DE PAGO' ||
      estado === 'PAGADO'
    );
  }
  if (pestana === 'SIN_RECOBRO') {
    return estado === 'SIN RECOBRO' || estado === 'SIN_RECOBRO';
  }

  return true;
};


const PanelLiquidacionIncapacidad = ({ idIncapacidad, estado, revision, bloqueado, esProrroga, idEvento, puedeGestionar, onPendiente }) => {
  const [abierto, setAbierto] = useState(false);
  const [accion, setAccion] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [empresa, setEmpresa] = useState('');
  const [entidad, setEntidad] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const editable = puedeGestionar && estado === 'REGISTRADA';
  const manual = editable && accion?.tipo === 'simular' && resultado?.ContextoCalculo;
  const sucio = !!manual && (empresa !== String(resultado.Resultado.ValorEmpresa) || entidad !== String(resultado.Resultado.ValorEntidad));
  useEffect(() => { onPendiente(!!(sucio || guardando || (manual && resultado.ErrorAjuste))); return () => onPendiente(false); }, [sucio, guardando, manual, resultado, onPendiente]);
  const cargarValores = (data) => {
    setResultado(data);
    setEmpresa(String(data.Resultado?.ValorEmpresa ?? ''));
    setEntidad(String(data.Resultado?.ValorEntidad ?? ''));
  };
  const gestionarAjuste = async (method) => {
    if (!manual || guardando || bloqueado) return;
    if (method === 'PUT' && ![empresa, entidad].every(v => /^\d{1,14}(\.\d{1,2})?$/.test(v))) {
      setError('Ingrese valores no negativos con máximo dos decimales.'); return;
    }
    setGuardando(true); setError(''); setMensaje('');
    try {
      const token = localStorage.getItem('token');
      const query = esProrroga && idEvento ? `?id_evento=${encodeURIComponent(idEvento)}` : '';
      const url = `${API_BASE_URL}/nomina-incapacidades/${encodeURIComponent(idIncapacidad)}/liquidacion/ajuste-manual${query}`;
      const headers = { Accept: 'application/json', 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
      const response = await fetch(url, { method, headers, ...(method === 'PUT' ? {body: JSON.stringify({valor_empresa: empresa, valor_entidad: entidad, contexto_calculo: resultado.ContextoCalculo})} : {}) });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'No fue posible gestionar el ajuste.');
      if (method === 'DELETE') {
        setAccion({tipo: 'simular'});
        setResultado(null);
      } else cargarValores(data);
      setMensaje(method === 'DELETE' ? 'Cálculo automático restablecido.' : 'Ajuste manual guardado. Pendiente de aprobación.');
    } catch (err) { setError(err.message); } finally { setGuardando(false); }
  };

  useEffect(() => {
    if (!abierto || !accion || bloqueado || (accion.tipo === 'simular' && esProrroga && !idEvento)) {
      setCargando(false);
      setResultado(null);
      setError('');
      return;
    }
    const controller = new AbortController();
    setCargando(true);
    setResultado(null);
    setError('');
    const rutas = { vigente: 'liquidacion', historial: 'liquidaciones/historial', simular: editable ? 'liquidacion/ajuste-manual' : 'liquidacion/simular' };
    const token = localStorage.getItem('token');
    const query = accion.tipo === 'simular' && esProrroga && idEvento ? `?id_evento=${encodeURIComponent(idEvento)}` : '';
    fetch(`${API_BASE_URL}/nomina-incapacidades/${encodeURIComponent(idIncapacidad)}/${rutas[accion.tipo]}${query}`, {
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      signal: controller.signal,
    }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'No fue posible consultar la liquidación.');
      if (!controller.signal.aborted) cargarValores(data);
    }).catch((err) => {
      if (!controller.signal.aborted) setError(err.message);
    }).finally(() => {
      if (!controller.signal.aborted) setCargando(false);
    });
    return () => controller.abort();
  }, [abierto, accion, idIncapacidad, revision, bloqueado, esProrroga, idEvento, editable]);
  const moneda = (v) => v == null ? 'Sin información' : formatearMonedaColombia(v);
  const total = (r) => {
    if (r.ValorTotal != null) return moneda(r.ValorTotal);
    if (r.ValorEmpresa == null || r.ValorEntidad == null) return 'Sin información';
    return moneda(Number(r.ValorEmpresa) + Number(r.ValorEntidad));
  };
  const resumen = (r, fuente = r) => (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        {[
          ['Salario básico', moneda(fuente.SalarioBasico)],
          ['Salario mínimo', moneda(fuente.SalarioMinimo)],
          ['Fecha de referencia salarial', formatearFecha(fuente.FechaReferenciaSalarial)],
          ['Días totales', r.DiasTotales],
          ['Días empresa', r.DiasEmpresa],
          ['Días entidad', r.DiasEntidad],
          ['Días sin recobro', r.DiasSinRecobro],
          ['Valor empresa', moneda(r.ValorEmpresa)],
          ['Valor entidad', moneda(r.ValorEntidad)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-gray-50 p-3">
            <p className="text-gray-500">{label}</p>
            <p className="font-semibold break-words">{value ?? 'Sin información'}</p>
          </div>
        ))}
      </div>
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
        <p className="text-sm text-emerald-800">Valor total de la liquidación</p>
        <p className="text-xl font-bold text-emerald-900">{total(r)}</p>
      </div>
    </div>
  );
  const tramos = (detalle) => (
    <div className="space-y-2">
      <h4 className="font-semibold text-gray-800">Detalle de tramos calculados</h4>
      {Array.isArray(detalle) && detalle.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                {['Desde', 'Hasta', 'Días', 'Días acumulados', 'Responsable', 'Porcentaje', 'Regla piso mínimo', 'Valor diario aplicado', 'Valor tramo'].map(label => (
                  <th key={label} scope="col" className="whitespace-nowrap p-3">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {detalle.map((t, i) => (
                <tr key={t.IdIncapacidadLiquidacionDetalle ?? t.Orden ?? i} className="border-t">
                  <td className="whitespace-nowrap p-3">{formatearFecha(t.FechaDesde)}</td>
                  <td className="whitespace-nowrap p-3">{formatearFecha(t.FechaHasta)}</td>
                  <td className="p-3">{t.Dias ?? '—'}</td>
                  <td className="whitespace-nowrap p-3">{t.DiaAcumuladoDesde ?? '—'} – {t.DiaAcumuladoHasta ?? '—'}</td>
                  <td className="p-3">{t.ResponsablePago ?? '—'}</td>
                  <td className="p-3">{t.Porcentaje == null ? '—' : `${Number(t.Porcentaje).toLocaleString('es-CO', { maximumFractionDigits: 6 })}%`}</td>
                  <td className="p-3">{t.AplicaPisoMinimo == null ? '—' : t.AplicaPisoMinimo ? 'Sí' : 'No'}</td>
                  <td className="whitespace-nowrap p-3">{moneda(t.ValorDiarioAplicado)}</td>
                  <td className="whitespace-nowrap p-3 font-semibold">{moneda(t.ValorTramo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-sm text-gray-600">No hay detalle de tramos disponible.</p>}
      <p className="text-xs text-gray-500">La regla de piso mínimo indica si corresponde evaluar ese límite, no necesariamente si aumentó el valor diario.</p>
    </div>
  );
  return <section className="rounded-2xl border bg-white p-5">
    <button type="button" className="flex w-full items-center justify-between font-bold text-emerald-700" aria-expanded={abierto} disabled={guardando || sucio} onClick={() => { setAbierto(!abierto); setAccion(null); setResultado(null); setError(''); setCargando(false); }}>
      <span className="flex items-center gap-2"><FileSpreadsheet className="h-5 w-5" /> Liquidación de incapacidad</span><ChevronDown className={`h-5 w-5 ${abierto ? 'rotate-180' : ''}`} />
    </button>
    {abierto && <div className="mt-4 space-y-3">
      {bloqueado ? <p className="text-sm text-gray-600">Guarde los cambios antes de consultar.</p> : <>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={cargando || guardando || sucio} onClick={() => { setResultado(null); setError(''); setAccion({ tipo: 'vigente' }); }}>Liquidación vigente</Button>
          <Button variant="outline" disabled={cargando || guardando || sucio} onClick={() => { setResultado(null); setError(''); setAccion({ tipo: 'historial' }); }}>Historial</Button>
          {estado === 'REGISTRADA' && <Button variant="outline" disabled={cargando || guardando || sucio || (esProrroga && !idEvento)} onClick={() => { setResultado(null); setError(''); setAccion({ tipo: 'simular' }); }}>Calcular liquidación</Button>}
        </div>
        {estado === 'REGISTRADA' && esProrroga && !idEvento && <p className="text-sm text-amber-800">Confirma la incapacidad anterior para calcular la liquidación.</p>}
        {cargando && <p role="status">Consultando información financiera…</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {resultado && accion?.tipo === 'vigente' && (resultado.LiquidacionVigente?.Liquidacion ? <><p className="text-sm font-semibold text-emerald-700">Liquidación aprobada por Nómina.</p>{resumen(resultado.LiquidacionVigente.Liquidacion)}{tramos(resultado.LiquidacionVigente.Detalle)}</> : <p>No existe liquidación vigente.</p>)}
        {resultado && accion?.tipo === 'simular' && resultado.Resultado && <><p className="text-sm text-amber-800">La liquidación preliminar es informativa. No autoriza pagos ni recobros.</p><p className="font-semibold text-amber-800">Liquidación preliminar — pendiente de aprobación</p>{resumen(resultado.Resultado, resultado)}{tramos(resultado.Resultado.Detalle)}
          {manual && <div className="space-y-3 rounded-lg border p-4">
            <h4 className="font-semibold">Ajuste manual de valores</h4>
            <p className="text-sm text-gray-600">Los días y el salario no cambian. Guarda los valores antes de aprobar.</p>
            {resultado.ErrorAjuste && <p role="alert" className="text-red-700">{resultado.ErrorAjuste}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">Valor empresa<input className="mt-1 w-full rounded border p-2" inputMode="decimal" value={empresa} disabled={guardando || !resultado.Resultado.DiasEmpresa} onChange={e => setEmpresa(e.target.value)} /></label>
              <label className="text-sm">Valor entidad (EPS / ARL)<input className="mt-1 w-full rounded border p-2" inputMode="decimal" value={entidad} disabled={guardando || !resultado.Resultado.Detalle?.some(t => t.ResponsablePago === 'EPS')} onChange={e => setEntidad(e.target.value)} /></label>
            </div>
            <p className="text-sm">Total preliminar: {empresa !== '' && entidad !== '' && Number.isFinite(Number(empresa)+Number(entidad)) ? moneda(Number(empresa)+Number(entidad)) : '—'}</p>
            <p className="text-xs text-gray-600">Original: empresa {moneda(resultado.Original?.ValorEmpresa)} · entidad {moneda(resultado.Original?.ValorEntidad)}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={guardando || (!sucio && !resultado.ErrorAjuste)} onClick={() => gestionarAjuste('PUT')}>Guardar ajuste manual</Button>
              <Button type="button" variant="outline" disabled={guardando || (!sucio && !resultado.AjusteManual)} onClick={() => gestionarAjuste('DELETE')}>Restablecer cálculo automático</Button>
            </div>
            {mensaje && <p role="status" className="text-sm text-emerald-700">{mensaje}</p>}
          </div>}
</>}
        {resultado && accion?.tipo === 'historial' && (resultado.Historial?.length ? resultado.Historial.map(r => <div key={r.IdIncapacidadLiquidacion} className="space-y-2 rounded-lg border p-3"><p className="font-semibold">Versión {r.Version} — {r.Vigente ? 'Vigente' : 'Histórica'}</p>{resumen(r)}<p className="text-xs text-gray-600">{r.MotivoLiquidacion} · {r.CreadoPor} · {formatearFechaHoraColombia(r.FechaCreacion)}</p></div>) : <p>No existen liquidaciones registradas en el historial.</p>)}
      </>}
    </div>}
  </section>;
};

const NominaIncapacidadesView = () => {
  const { user } = useAuth();
  const puedeGestionar = ['Nómina', 'Nomina', 'Administrador'].includes(String(user?.role || '').trim()) &&
    !(Array.isArray(user?.roles_ids) && user.roles_ids.some(id => String(id) === '5'));
  const [ajustePendiente, setAjustePendiente] = useState(false);
  const [incapacidades, setIncapacidades] = useState([]);
  const [incapacidadSeleccionada, setIncapacidadSeleccionada] = useState(null);

  const [busqueda, setBusqueda] = useState('');
  const [pestanaActiva, setPestanaActiva] = useState('REGISTRADAS');
  const [filtroEmpresa, setFiltroEmpresa] = useState('');


  const [filtroIdentificacion, setFiltroIdentificacion] = useState('');
  const [filtroTrabajador, setFiltroTrabajador] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroInicio, setFiltroInicio] = useState('');
  const [filtroDias, setFiltroDias] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroEps, setFiltroEps] = useState('');

  const [cargando, setCargando] = useState(false);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [abriendoDocumento, setAbriendoDocumento] = useState(null);
  const [descargandoDocumento, setDescargandoDocumento] = useState(null);
  const [descargandoTodosDocumentos, setDescargandoTodosDocumentos] = useState(false);
  const [procesandoGestion, setProcesandoGestion] = useState(false);

  const [mostrarRechazo, setMostrarRechazo] = useState(false);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const rechazoRef = useRef(null);
  const motivoRechazoRef = useRef(null);
  const radicacionRef = useRef(null);
  const resultadoRadicacionRef = useRef(null);
  const procesoPagoRef = useRef(null);
  const resultadoFinalRef = useRef(null);
  const [mensajeGestion, setMensajeGestion] = useState('');

  const [mostrarRadicacion, setMostrarRadicacion] = useState(false);
  const [numeroRadicado, setNumeroRadicado] = useState('');
  const [fechaRadicacion, setFechaRadicacion] = useState('');

  const [mostrarNegacion, setMostrarNegacion] = useState(false);
  const [causalNegacion, setCausalNegacion] = useState('');

  const [valorPagado, setValorPagado] = useState('');
  const [mostrarPago, setMostrarPago] = useState(false);
  const [fechaPago, setFechaPago] = useState('');
  const [tipoIncapacidadEditada, setTipoIncapacidadEditada] = useState('');

  const [fechaInicioEditada, setFechaInicioEditada] = useState('');
  const [diasIncapacidadEditados, setDiasIncapacidadEditados] = useState('');
  const [esProrrogaEditada, setEsProrrogaEditada] = useState(false);
  const [conceptoSinergyEditado, setConceptoSinergyEditado] = useState('');
  const [diagnosticoEditado, setDiagnosticoEditado] = useState('');

  const [eventosProrroga, setEventosProrroga] = useState([]);
  const [eventoElegido, setEventoElegido] = useState('');
  const [continuidadConfirmada, setContinuidadConfirmada] = useState(false);
  const [cargandoEventos, setCargandoEventos] = useState(false);
  const [errorEventos, setErrorEventos] = useState('');
  const [revisionEventos, setRevisionEventos] = useState(0);
  const [claveEventosCargados, setClaveEventosCargados] = useState('');

  const [errorCarga, setErrorCarga] = useState('');
  const [paginaActual, setPaginaActual] = useState(1);

  const [fechaInicioExcel, setFechaInicioExcel] = useState('');
  const [fechaFinExcel, setFechaFinExcel] = useState('');
  const [descargandoExcel, setDescargandoExcel] = useState(false);
  const [cortesSinergy, setCortesSinergy] = useState([]);
  const [cargandoCortesSinergy, setCargandoCortesSinergy] = useState(false);
  const [confirmandoCorteSinergy, setConfirmandoCorteSinergy] = useState(null);
  const [mensajeSinergy, setMensajeSinergy] = useState('');


  const cargarIncapacidades = async () => {
    setCargando(true);
    setErrorCarga('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
          data?.message ||
          'No fue posible consultar las incapacidades.',
        );
      }

      const lista = Array.isArray(data?.data)
        ? data.data.map(mapIncapacidadApi)
        : [];

      setIncapacidades(lista);

      if (incapacidadSeleccionada?.idIncapacidad) {
        const actualizado = lista.find(
          (item) =>
            item.idIncapacidad ===
            incapacidadSeleccionada.idIncapacidad,
        );

        if (!actualizado) {
          setIncapacidadSeleccionada(null);
        }
      }
    } catch (error) {
      console.error(
        'Error cargando incapacidades de nómina:',
        error,
      );

      setErrorCarga(
        error?.message ||
        'Error consultando incapacidades de nómina.',
      );

      setIncapacidades([]);
    } finally {
      setCargando(false);
    }
  };


  useEffect(() => {
    cargarIncapacidades();
    cargarCortesSinergy();
  }, []);


  useEffect(() => {
    if (!mostrarRechazo) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      rechazoRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });

      motivoRechazoRef.current?.focus({
        preventScroll: true,
      });
    }, 120);

    return () => {
      window.clearTimeout(timer);
    };
  }, [mostrarRechazo]);


  useEffect(() => {
    if (!incapacidadSeleccionada || !mensajeGestion) {
      return undefined;
    }

    const estado = normalizarEstado(
      incapacidadSeleccionada.estado,
    );

    let referencia = null;

    if (estado === 'PENDIENTE RADICACION') {
      referencia = radicacionRef;
    } else if (estado === 'RADICADO') {
      referencia = resultadoRadicacionRef;
    } else if (estado === 'EN PROCESO DE PAGO') {
      referencia = procesoPagoRef;
    } else if (
      estado === 'NEGADO' ||
      estado === 'PAGADO'
    ) {
      referencia = resultadoFinalRef;
    }

    if (!referencia?.current) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      referencia.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 180);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    incapacidadSeleccionada?.estado,
    mensajeGestion,
  ]);


  const abrirDetalle = async (incapacidad) => {
    if (!incapacidad?.idIncapacidad) return;

    setCargandoDetalle(true);
    setErrorCarga('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${incapacidad.idIncapacidad}`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
          data?.message ||
          'No fue posible consultar el detalle de la incapacidad.',
        );
      }

      const detalle = mapIncapacidadApi(
        data?.data || incapacidad,
      );

      detalle.documentos = Array.isArray(data?.data?.documentos)
        ? data.data.documentos.map(mapDocumentoApi)
        : [];

      setEventoElegido('');
      setContinuidadConfirmada(false);
      setClaveEventosCargados('');
      setRevisionEventos(v => v + 1);
      setIncapacidadSeleccionada(detalle);
      setTipoIncapacidadEditada(detalle.tipoIncapacidad || '');
      setFechaInicioEditada(
        String(detalle.fechaInicio || '').slice(0, 10),
      );
      setDiasIncapacidadEditados(
        String(detalle.diasIncapacidad || ''),
      );
      setEsProrrogaEditada(Boolean(detalle.esProrroga));
      setConceptoSinergyEditado(String(detalle.conceptoSinergy || ''));
      setDiagnosticoEditado(String(detalle.diagnostico || ''));
    } catch (error) {
      console.error(
        'Error cargando detalle de incapacidad:',
        error,
      );

      setErrorCarga(
        error?.message ||
        'No fue posible consultar el detalle.',
      );
    } finally {
      setCargandoDetalle(false);
    }
  };


  const cerrarDetalle = () => {
    setEventoElegido('');
    setContinuidadConfirmada(false);
    setClaveEventosCargados('');
    setIncapacidadSeleccionada(null);
    setErrorCarga('');
    setMensajeGestion('');
    setMostrarRechazo(false);
    setMotivoRechazo('');
    setMostrarRadicacion(false);
    setNumeroRadicado('');
    setFechaRadicacion('');
    setMostrarNegacion(false);
    setCausalNegacion('');
    setValorPagado('');
    setMostrarPago(false);
    setFechaPago('');
    setTipoIncapacidadEditada('');
    setFechaInicioEditada('');
    setDiasIncapacidadEditados('');
    setEsProrrogaEditada(false);
    setConceptoSinergyEditado('');
    setDiagnosticoEditado('');
    setAbriendoDocumento(null);
    setDescargandoDocumento(null);
    setDescargandoTodosDocumentos(false);
  };


  const verDocumento = async (documento) => {
    const idIncapacidad =
      incapacidadSeleccionada?.idIncapacidad;

    const idDocumento = documento?.idDocumento;

    if (!idIncapacidad || !idDocumento) {
      setErrorCarga(
        'No se encontró la información del documento.',
      );
      return;
    }

    const nuevaVentana = window.open('', '_blank');

    setAbriendoDocumento(idDocumento);
    setErrorCarga('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/documentos/${idDocumento}`,
        {
          method: 'GET',
          headers: {
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
        },
      );

      if (!response.ok) {
        const data = await response
          .json()
          .catch(() => ({}));

        throw new Error(
          data?.detail ||
          data?.message ||
          'No fue posible visualizar el documento.',
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      if (nuevaVentana) {
        nuevaVentana.location.href = url;
      } else {
        window.open(url, '_blank');
      }

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 60000);
    } catch (error) {
      if (nuevaVentana && !nuevaVentana.closed) {
        nuevaVentana.close();
      }

      console.error(
        'Error visualizando documento de incapacidad:',
        error,
      );

      setErrorCarga(
        error?.message ||
        'No fue posible visualizar el documento.',
      );
    } finally {
      setAbriendoDocumento(null);
    }
  };


  const descargarDocumento = async (documento) => {
    const idIncapacidad =
      incapacidadSeleccionada?.idIncapacidad;

    const idDocumento = documento?.idDocumento;

    if (!idIncapacidad || !idDocumento) {
      setErrorCarga(
        'No se encontró la información del documento.',
      );
      return;
    }

    setDescargandoDocumento(idDocumento);
    setErrorCarga('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/documentos/${idDocumento}`,
        {
          method: 'GET',
          headers: {
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
        },
      );

      if (!response.ok) {
        const data = await response
          .json()
          .catch(() => ({}));

        throw new Error(
          data?.detail ||
          data?.message ||
          'No fue posible descargar el documento.',
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');

      enlace.href = url;
      enlace.download =
        documento?.nombreArchivo ||
        `documento_incapacidad_${idDocumento}`;

      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 5000);
    } catch (error) {
      console.error(
        'Error descargando documento de incapacidad:',
        error,
      );

      setErrorCarga(
        error?.message ||
        'No fue posible descargar el documento.',
      );
    } finally {
      setDescargandoDocumento(null);
    }
  };


  const descargarTodosDocumentos = async () => {
    const idIncapacidad =
      incapacidadSeleccionada?.idIncapacidad;

    if (!idIncapacidad) {
      setErrorCarga(
        'No se encontró la información de la incapacidad.',
      );
      return;
    }

    if (
      !Array.isArray(incapacidadSeleccionada?.documentos) ||
      incapacidadSeleccionada.documentos.length === 0
    ) {
      setErrorCarga(
        'La incapacidad no tiene documentos disponibles para descargar.',
      );
      return;
    }

    setDescargandoTodosDocumentos(true);
    setErrorCarga('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/documentos-consolidados`,
        {
          method: 'GET',
          headers: {
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
        },
      );

      if (!response.ok) {
        const data = await response
          .json()
          .catch(() => ({}));

        throw new Error(
          data?.detail ||
          data?.message ||
          'No fue posible generar el PDF con todos los documentos.',
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');

      let nombreArchivo =
        `incapacidad_${incapacidadSeleccionada.identificacion || idIncapacidad}_soportes.pdf`;

      const contentDisposition =
        response.headers.get('Content-Disposition');

      if (contentDisposition) {
        const coincidencia = contentDisposition.match(
          /filename="?([^"]+)"?/i,
        );

        if (coincidencia?.[1]) {
          nombreArchivo = coincidencia[1].trim();
        }
      }

      enlace.href = url;
      enlace.download = nombreArchivo;

      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 5000);
    } catch (error) {
      console.error(
        'Error descargando documentos consolidados:',
        error,
      );

      setErrorCarga(
        error?.message ||
        'No fue posible descargar todos los documentos en un solo PDF.',
      );
    } finally {
      setDescargandoTodosDocumentos(false);
    }
  };


  const cargarCortesSinergy = async () => {
    setCargandoCortesSinergy(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/cortes-sinergy`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
            data?.message ||
            'No fue posible consultar los cortes de Sinergy.',
        );
      }

      setCortesSinergy(Array.isArray(data?.data) ? data.data : []);
    } catch (error) {
      console.error('Error cargando cortes de Sinergy:', error);
      setErrorCarga(
        error?.message || 'No fue posible consultar los cortes de Sinergy.',
      );
      setCortesSinergy([]);
    } finally {
      setCargandoCortesSinergy(false);
    }
  };


  const confirmarCargueSinergy = async (corte) => {
    if (!puedeGestionar) return;
    const idCorte = corte?.id_corte;
    if (!idCorte) return;

    const confirmar = window.confirm(
      `¿Confirmas que el Excel del corte #${idCorte}, correspondiente al período ${formatearFecha(
        corte.fecha_inicio,
      )} - ${formatearFecha(
        corte.fecha_fin,
      )}, ya fue cargado correctamente en Sinergy?`,
    );

    if (!confirmar) return;

    setConfirmandoCorteSinergy(idCorte);
    setErrorCarga('');
    setMensajeSinergy('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/cortes-sinergy/${idCorte}/confirmar-cargue`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ confirmar: true }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
            data?.message ||
            'No fue posible confirmar el cargue a Sinergy.',
        );
      }

      setMensajeSinergy(
        data?.message || 'Cargue a Sinergy confirmado correctamente.',
      );
      await cargarCortesSinergy();
    } catch (error) {
      console.error('Error confirmando cargue a Sinergy:', error);
      setErrorCarga(
        error?.message || 'No fue posible confirmar el cargue a Sinergy.',
      );
    } finally {
      setConfirmandoCorteSinergy(null);
    }
  };


  const descargarExcelAprobadas = async () => {
    if (!puedeGestionar) return;
    if (
      fechaInicioExcel &&
      fechaFinExcel &&
      fechaFinExcel < fechaInicioExcel
    ) {
      setErrorCarga(
        'La fecha fin no puede ser anterior a la fecha inicio.',
      );
      return;
    }

    setDescargandoExcel(true);
    setErrorCarga('');

    try {
      const token = localStorage.getItem('token');
      const parametros = new URLSearchParams();

      if (fechaInicioExcel) {
        parametros.set('fecha_inicio', fechaInicioExcel);
      }

      if (fechaFinExcel) {
        parametros.set('fecha_fin', fechaFinExcel);
      }

      const query = parametros.toString();
      const url = `${API_BASE_URL}/nomina-incapacidades/reporte-excel-aprobadas${
        query ? `?${query}` : ''
      }`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
      });

      if (!response.ok) {
        const data = await response
          .json()
          .catch(() => ({}));

        throw new Error(
          data?.detail ||
          data?.message ||
          'No fue posible generar el Excel de incapacidades aprobadas.',
        );
      }

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const enlace = document.createElement('a');

      let nombreArchivo = 'Incapacidades_Aprobadas.xlsx';
      const contentDisposition = response.headers.get('Content-Disposition');

      if (contentDisposition) {
        const coincidencia = contentDisposition.match(
          /filename="?([^"]+)"?/i,
        );

        if (coincidencia?.[1]) {
          nombreArchivo = coincidencia[1].trim();
        }
      }

      enlace.href = blobUrl;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();

      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 5000);

      const idCorteCreado = response.headers.get('X-Id-Corte-Sinergy');
      setMensajeSinergy(
        idCorteCreado
          ? `Excel generado. Corte #${idCorteCreado} registrado como pendiente de cargue a Sinergy.`
          : 'Excel generado correctamente. Se actualizará el control de cortes de Sinergy.',
      );
      await cargarCortesSinergy();
    } catch (error) {
      console.error(
        'Error descargando Excel de incapacidades:',
        error,
      );

      setErrorCarga(
        error?.message ||
        'No fue posible descargar el Excel de incapacidades aprobadas.',
      );
    } finally {
      setDescargandoExcel(false);
    }
  };


  const refrescarDetalleGestionado = async (
    idIncapacidad,
    mensaje,
  ) => {
    const token = localStorage.getItem('token');

    const response = await fetch(
      `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
      },
    );

    const data = await response
      .json()
      .catch(() => ({}));

    if (!response.ok || !data?.success) {
      throw new Error(
        data?.detail ||
        data?.message ||
        'La gestión se realizó, pero no fue posible actualizar el detalle.',
      );
    }

    const detalle = mapIncapacidadApi(data?.data || {});

    detalle.documentos = Array.isArray(data?.data?.documentos)
      ? data.data.documentos.map(mapDocumentoApi)
      : [];

    setIncapacidadSeleccionada(detalle);
    setTipoIncapacidadEditada(detalle.tipoIncapacidad || '');
    setFechaInicioEditada(
      String(detalle.fechaInicio || '').slice(0, 10),
    );
    setDiasIncapacidadEditados(
      String(detalle.diasIncapacidad || ''),
    );
    setEsProrrogaEditada(Boolean(detalle.esProrroga));
    setConceptoSinergyEditado(String(detalle.conceptoSinergy || ''));
    setDiagnosticoEditado(String(detalle.diagnostico || ''));
    setMensajeGestion(mensaje);
    await cargarIncapacidades();
  };


  const actualizarDatosIncapacidad = async () => {
    if (!puedeGestionar) return;
    const idIncapacidad =
      incapacidadSeleccionada?.idIncapacidad;

    if (!idIncapacidad) return;

    const fechaInicio = String(
      fechaInicioEditada || '',
    ).trim();

    const dias = Number(diasIncapacidadEditados);
    const conceptoSinergy = String(
      conceptoSinergyEditado || '',
    ).trim();
    const diagnostico = String(
      diagnosticoEditado || '',
    ).trim();

    if (conceptoSinergy.length > 10) {
      setErrorCarga(
        'El concepto permite máximo 10 caracteres.',
      );
      return;
    }

    if (diagnostico.length > 9) {
      setErrorCarga(
        'El diagnóstico permite máximo 9 caracteres.',
      );
      return;
    }

    if (!fechaInicio) {
      setErrorCarga(
        'Debes registrar la fecha de inicio.',
      );
      return;
    }

    const tipoSeleccionado =
      String(tipoIncapacidadEditada || '')
        .trim()
        .toUpperCase();

    if (!tipoSeleccionado) {
      setErrorCarga(
        'Debes seleccionar un tipo de incapacidad.',
      );
      return;
    }

    const reglaDias = obtenerReglaDias(
      tipoSeleccionado,
    );

    if (
      !Number.isInteger(dias) ||
      dias < reglaDias.min ||
      (
        reglaDias.max !== null &&
        dias > reglaDias.max
      )
    ) {
      setErrorCarga(reglaDias.mensaje);
      return;
    }

    const confirmar = window.confirm(
      '¿Confirmas que deseas guardar todos los cambios realizados en esta incapacidad?',
    );

    if (!confirmar) return;

    setProcesandoGestion(true);
    setErrorCarga('');
    setMensajeGestion('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/datos`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
          body: JSON.stringify({
            tipo_incapacidad: tipoSeleccionado,
            fecha_inicio: fechaInicio,
            dias_incapacidad: dias,
            es_prorroga: Boolean(esProrrogaEditada),
            concepto_sinergy: conceptoSinergy,
            diagnostico,
          }),
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
          data?.message ||
          'No fue posible actualizar la información de la incapacidad.',
        );
      }

      setContinuidadConfirmada(false);
      setClaveEventosCargados('');
      setRevisionEventos(v => v + 1);
      await refrescarDetalleGestionado(
        idIncapacidad,
        data?.message ||
        'Información de la incapacidad actualizada correctamente.',
      );
    } catch (error) {
      console.error(
        'Error actualizando información de incapacidad:',
        error,
      );

      setErrorCarga(
        error?.message ||
        'No fue posible actualizar la información de la incapacidad.',
      );
    } finally {
      setProcesandoGestion(false);
    }
  };


  const aprobarIncapacidad = async () => {
    if (ajustePendiente) { setErrorCarga("Guarda o restablece el ajuste manual antes de aprobar."); return; }
    if (!puedeGestionar) return;
    const idIncapacidad = incapacidadSeleccionada?.idIncapacidad;
    if (!idIncapacidad) return;

    const concepto = String(
      conceptoSinergyEditado || incapacidadSeleccionada?.conceptoSinergy || '',
    ).trim();
    const diagnostico = String(
      diagnosticoEditado || incapacidadSeleccionada?.diagnostico || '',
    ).trim();

    if (!concepto) {
      setErrorCarga(
        'Debes registrar y guardar el concepto de Sinergy antes de aprobar la incapacidad.',
      );
      return;
    }

    if (!diagnostico) {
      setErrorCarga(
        'Debes registrar y guardar el diagnóstico antes de aprobar la incapacidad.',
      );
      return;
    }

    if (hayCambiosDatosIncapacidad || procesandoGestion || cargandoDetalle) {
      setErrorCarga('Guarda los cambios y espera a que termine la consulta antes de aprobar.');
      return;
    }
    if (incapacidadSeleccionada.esProrroga && (!eventoValido || !continuidadConfirmada)) {
      setErrorCarga('Confirma la incapacidad anterior antes de aprobar la prórroga.');
      return;
    }
    const confirmar = window.confirm(incapacidadSeleccionada.esProrroga
      ? `¿Confirmas la aprobación de esta prórroga asociada al período ${formatearFecha(eventoValido.FechaInicioEvento)} al ${formatearFecha(eventoValido.FechaFinalAnterior)}?`
      : '¿Confirmas que deseas aprobar esta incapacidad?');
    if (!confirmar) return;

    setProcesandoGestion(true);
    setErrorCarga('');
    setMensajeGestion('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/aprobar${incapacidadSeleccionada.esProrroga ? `?id_evento=${encodeURIComponent(eventoValido.IdIncapacidadEvento)}` : ''}`,
        {
          method: 'PUT',
          headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
          data?.message ||
          'No fue posible aprobar la incapacidad.',
        );
      }

      // Aprobar termina únicamente en APROBADA.
      // La siguiente transición se ejecuta desde Aprobadas
      // mediante las opciones de radicación o sin recobro.
      setMostrarRechazo(false);
      setMotivoRechazo('');
      cerrarDetalle();
      setPestanaActiva('APROBADAS');
      setPaginaActual(1);
      await cargarIncapacidades();
    } catch (error) {
      console.error('Error aprobando incapacidad:', error);
      setErrorCarga(
        error?.message || 'No fue posible aprobar la incapacidad.',
      );
    } finally {
      setProcesandoGestion(false);
    }
  };

  const rechazarIncapacidad = async () => {
    if (!puedeGestionar) return;
    const idIncapacidad =
      incapacidadSeleccionada?.idIncapacidad;

    if (!idIncapacidad) return;

    const observacion = motivoRechazo.trim();

    if (observacion.length < 3) {
      setErrorCarga(
        'Debes registrar el motivo del rechazo.',
      );
      return;
    }

    const confirmar = window.confirm(
      '¿Confirmas que deseas rechazar esta incapacidad?',
    );

    if (!confirmar) return;

    setProcesandoGestion(true);
    setErrorCarga('');
    setMensajeGestion('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/rechazar`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
          body: JSON.stringify({
            observacion,
          }),
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
          data?.message ||
          'No fue posible rechazar la incapacidad.',
        );
      }

      setMostrarRechazo(false);
      setMotivoRechazo('');

      await refrescarDetalleGestionado(
        idIncapacidad,
        data?.message ||
          'Incapacidad rechazada correctamente.',
      );
    } catch (error) {
      console.error(
        'Error rechazando incapacidad:',
        error,
      );

      setErrorCarga(
        error?.message ||
        'No fue posible rechazar la incapacidad.',
      );
    } finally {
      setProcesandoGestion(false);
    }
  };


  const abrirFormularioRadicacion = () => {
    if (!puedeGestionar) return;
    setErrorCarga('');
    setMostrarRadicacion(true);
  };

  useEffect(() => {
    if (mostrarRadicacion) {
      radicacionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [mostrarRadicacion]);


  const marcarSinRecobro = async () => {
    if (!puedeGestionar) return;
    const idIncapacidad =
      incapacidadSeleccionada?.idIncapacidad;

    if (!idIncapacidad) return;

    const confirmar = window.confirm(
      '¿Confirmas que deseas pasar esta incapacidad a sin recobro?',
    );

    if (!confirmar) return;

    setProcesandoGestion(true);
    setErrorCarga('');
    setMensajeGestion('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/sin-recobro`,
        {
          method: 'PUT',
          headers: {
            Accept: 'application/json',
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
          data?.message ||
          'No fue posible pasar la incapacidad a sin recobro.',
        );
      }

      cerrarDetalle();
      setPestanaActiva('SIN_RECOBRO');
      setPaginaActual(1);
      await cargarIncapacidades();
    } catch (error) {
      console.error(
        'Error marcando incapacidad como sin recobro:',
        error,
      );

      setErrorCarga(
        error?.message ||
        'No fue posible pasar la incapacidad a sin recobro.',
      );
    } finally {
      setProcesandoGestion(false);
    }
  };


  const radicarIncapacidad = async () => {
    if (!puedeGestionar) return;
    const idIncapacidad =
      incapacidadSeleccionada?.idIncapacidad;

    if (!idIncapacidad) return;

    const numero = numeroRadicado.trim();
    const fecha = fechaRadicacion.trim();

    if (!numero) {
      setErrorCarga('Debes registrar el número de radicado.');
      return;
    }

    if (!fecha) {
      setErrorCarga('Debes registrar la fecha de radicación.');
      return;
    }

    const confirmar = window.confirm(
      '¿Confirmas que deseas radicar esta incapacidad con la información registrada?',
    );

    if (!confirmar) return;

    setProcesandoGestion(true);
    setErrorCarga('');
    setMensajeGestion('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/radicar`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            numero_radicado: numero,
            fecha_radicacion: fecha,
          }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
            data?.message ||
            'No fue posible radicar la incapacidad.',
        );
      }

      setNumeroRadicado('');
      setFechaRadicacion('');

      cerrarDetalle();
      setPestanaActiva('RADICADAS');
      setPaginaActual(1);
      await cargarIncapacidades();
    } catch (error) {
      console.error('Error radicando incapacidad:', error);
      setErrorCarga(
        error?.message || 'No fue posible radicar la incapacidad.',
      );
    } finally {
      setProcesandoGestion(false);
    }
  };


  const negarIncapacidad = async () => {
    if (!puedeGestionar) return;
    const idIncapacidad =
      incapacidadSeleccionada?.idIncapacidad;

    if (!idIncapacidad) return;

    const causal = causalNegacion.trim();

    if (causal.length < 3) {
      setErrorCarga(
        'Debes registrar la causal de negación.',
      );
      return;
    }

    const confirmar = window.confirm(
      '¿Confirmas que deseas marcar esta incapacidad como negada?',
    );

    if (!confirmar) return;

    setProcesandoGestion(true);
    setErrorCarga('');
    setMensajeGestion('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/negar`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
          body: JSON.stringify({
            causal_negacion: causal,
          }),
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
            data?.message ||
            'No fue posible marcar la incapacidad como negada.',
        );
      }

      setMostrarNegacion(false);
      setCausalNegacion('');

      await refrescarDetalleGestionado(
        idIncapacidad,
        data?.message ||
          'Incapacidad marcada como negada correctamente.',
      );
    } catch (error) {
      console.error(
        'Error marcando incapacidad como negada:',
        error,
      );

      setErrorCarga(
        error?.message ||
          'No fue posible marcar la incapacidad como negada.',
      );
    } finally {
      setProcesandoGestion(false);
    }
  };


  const marcarEnProcesoPago = async () => {
    if (!puedeGestionar) return;
    const idIncapacidad =
      incapacidadSeleccionada?.idIncapacidad;

    if (!idIncapacidad) return;

    const confirmar = window.confirm(
      '¿Confirmas que deseas pasar esta incapacidad a en proceso de pago?',
    );

    if (!confirmar) return;

    setProcesandoGestion(true);
    setErrorCarga('');
    setMensajeGestion('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/en-proceso-pago`,
        {
          method: 'PUT',
          headers: {
            Accept: 'application/json',
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
            data?.message ||
            'No fue posible pasar la incapacidad a en proceso de pago.',
        );
      }

      setMostrarNegacion(false);
      setCausalNegacion('');

      await refrescarDetalleGestionado(
        idIncapacidad,
        data?.message ||
          'Incapacidad marcada como en proceso de pago correctamente.',
      );
    } catch (error) {
      console.error(
        'Error pasando incapacidad a en proceso de pago:',
        error,
      );

      setErrorCarga(
        error?.message ||
          'No fue posible pasar la incapacidad a en proceso de pago.',
      );
    } finally {
      setProcesandoGestion(false);
    }
  };


  const registrarPago = async () => {
    if (!puedeGestionar) return;
    const idIncapacidad =
      incapacidadSeleccionada?.idIncapacidad;

    if (!idIncapacidad) return;

    const valorNormalizado = String(valorPagado || '')
      .replace(/\./g, '')
      .replace(',', '.')
      .trim();

    const valorNumero = Number(valorNormalizado);

    if (!Number.isFinite(valorNumero) || valorNumero <= 0) {
      setErrorCarga(
        'Debes registrar un valor pagado mayor que cero.',
      );
      return;
    }

    if (!fechaPago) { setErrorCarga('Debes registrar la fecha de pago.'); return; }

    const confirmar = window.confirm(
      `¿Confirmas que deseas registrar el pago por ${formatearMonedaColombia(valorNumero)}?`,
    );

    if (!confirmar) return;

    setProcesandoGestion(true);
    setErrorCarga('');
    setMensajeGestion('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/nomina-incapacidades/${idIncapacidad}/pagar`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
          body: JSON.stringify({
            valor_pagado: valorNumero,
            fecha_pago: fechaPago,
          }),
        },
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.detail ||
            data?.message ||
            'No fue posible registrar el pago de la incapacidad.',
        );
      }

      setValorPagado('');
    setMostrarPago(false);
    setFechaPago('');

      await refrescarDetalleGestionado(
        idIncapacidad,
        data?.message ||
          'Pago de incapacidad registrado correctamente.',
      );
    } catch (error) {
      console.error(
        'Error registrando pago de incapacidad:',
        error,
      );

      setErrorCarga(
        error?.message ||
          'No fue posible registrar el pago de la incapacidad.',
      );
    } finally {
      setProcesandoGestion(false);
    }
  };


  const corteSinergyPendiente = useMemo(
    () =>
      cortesSinergy.find(
        (corte) =>
          String(corte?.estado || '').trim().toUpperCase() ===
          'PENDIENTE_CARGUE',
      ) || null,
    [cortesSinergy],
  );

  const ultimoCorteSinergy = useMemo(
    () => cortesSinergy[0] || null,
    [cortesSinergy],
  );


  const totales = useMemo(() => {
    return incapacidades.reduce(
      (acumulado, item) => {
        const estado = normalizarEstado(item.estado);

        acumulado.total += 1;

        if (estado === 'REGISTRADA') {
          acumulado.registradas += 1;
        }

        if (
          estado === 'RECHAZADA' ||
          estado === 'NEGADA' ||
          estado === 'NEGADO'
        ) {
          acumulado.rechazadas += 1;
        }

        if (estado === 'APROBADA' || estado === 'PENDIENTE RADICACION') {
          acumulado.aprobadas += 1;
        }

        if (
                    estado === 'RADICADO' ||
          estado === 'EN PROCESO DE PAGO' ||
          estado === 'PAGADO'
        ) {
          acumulado.radicadas += 1;
        }

        if (
          estado === 'SIN RECOBRO' ||
          estado === 'SIN_RECOBRO'
        ) {
          acumulado.sinRecobro += 1;
        }

        return acumulado;
      },
      {
        total: 0,
        registradas: 0,
        rechazadas: 0,
        aprobadas: 0,
        radicadas: 0,
        sinRecobro: 0,
      },
    );
  }, [incapacidades]);


  // Opciones únicas para los filtros tipo Excel de cada columna.
  // Se calculan a partir de los datos ya cargados; no cambia el backend ni el flujo de gestión.
  const opcionesFiltrosColumnas = useMemo(() => {
    const unicos = (valores) =>
      [...new Set(valores.filter((valor) => String(valor ?? '').trim() !== ''))]
        .sort((a, b) =>
          String(a).localeCompare(String(b), 'es', {
            numeric: true,
            sensitivity: 'base',
          }),
        );

    const datosPestana = incapacidades.filter((item) =>
      perteneceAPestana(item.estado, pestanaActiva),
    );

    return {
      empresas: unicos(
        datosPestana.map((item) => item.empresa || 'No registrada'),
      ),
      identificaciones: unicos(
        datosPestana.map((item) => item.identificacion || ''),
      ),
      trabajadores: unicos(
        datosPestana.map((item) => item.nombre || ''),
      ),
      tipos: unicos(
        datosPestana.map((item) => item.tipoIncapacidad || ''),
      ),
      inicios: unicos(
        datosPestana.map((item) => String(item.fechaInicio || '').slice(0, 10)),
      ),
      dias: unicos(
        datosPestana.map((item) => String(item.diasIncapacidad ?? '')),
      ),
      estados: unicos(
        datosPestana.map((item) => normalizarEstado(item.estado)),
      ),
      eps: unicos(
        datosPestana.map((item) => item.eps || 'No registrada'),
      ),
    };
  }, [incapacidades, pestanaActiva]);


  const incapacidadesFiltradas = useMemo(() => {
    const textoBusqueda =
      busqueda.trim().toLowerCase();

    const empresaFiltro =
      filtroEmpresa.trim().toLowerCase();



    const identificacionFiltro =
      filtroIdentificacion.trim().toLowerCase();

    const trabajadorFiltro =
      filtroTrabajador.trim().toLowerCase();

    const tipoFiltro =
      filtroTipo.trim().toLowerCase();

    const diasFiltro =
      filtroDias.trim();

    const estadoFiltro =
      filtroEstado.trim().toUpperCase();

    const epsFiltro =
      filtroEps.trim().toLowerCase();

    return incapacidades.filter((item) => {
      const estado = normalizarEstado(item.estado);

      const coincideBusqueda =
        !textoBusqueda ||        String(item.empresa || '')
          .toLowerCase()
          .includes(textoBusqueda) ||

        String(item.identificacion || '')
          .toLowerCase()
          .includes(textoBusqueda) ||
        String(item.nombre || '')
          .toLowerCase()
          .includes(textoBusqueda) ||
        String(item.eps || '')
          .toLowerCase()
          .includes(textoBusqueda) ||
        String(item.tipoIncapacidad || '')
          .toLowerCase()
          .includes(textoBusqueda) ||
        String(item.descripcionTipo || '')
          .toLowerCase()
          .includes(textoBusqueda);

      const coincideEmpresa =
        !empresaFiltro ||
        String(item.empresa || 'No registrada')
          .toLowerCase()
          .includes(empresaFiltro);



      const coincideIdentificacion =
        !identificacionFiltro ||
        String(item.identificacion || '')
          .toLowerCase()
          .includes(identificacionFiltro);

      const coincideTrabajador =
        !trabajadorFiltro ||
        String(item.nombre || '')
          .toLowerCase()
          .includes(trabajadorFiltro);

      const tipoTexto = [
        item.tipoIncapacidad,
        item.descripcionTipo,
        formatearTipoIncapacidad(item.tipoIncapacidad),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const coincideTipo =
        !tipoFiltro ||
        tipoTexto.includes(tipoFiltro);

      const coincideInicio =
        !filtroInicio ||
        String(item.fechaInicio || '').slice(0, 10) === filtroInicio;

      const coincideDias =
        !diasFiltro ||
        String(item.diasIncapacidad ?? '') === diasFiltro;

      const coincideEstado =
        !estadoFiltro ||
        estado === estadoFiltro;

      const coincideEps =
        !epsFiltro ||
        String(item.eps || '')
          .toLowerCase()
          .includes(epsFiltro);

      let coincidePestana = false;

      if (pestanaActiva === 'REGISTRADAS') {
        coincidePestana =
          estado === 'REGISTRADA';
      }

      if (pestanaActiva === 'RECHAZADAS') {
        coincidePestana =
          estado === 'RECHAZADA' ||
          estado === 'NEGADA' ||
          estado === 'NEGADO';
      }

      if (pestanaActiva === 'APROBADAS') {
        coincidePestana =
          estado === 'APROBADA' || estado === 'PENDIENTE RADICACION';
      }

      if (pestanaActiva === 'RADICADAS') {
        coincidePestana =
                    estado === 'RADICADO' ||
          estado === 'EN PROCESO DE PAGO' ||
          estado === 'PAGADO';
      }

      if (pestanaActiva === 'SIN_RECOBRO') {
        coincidePestana =
          estado === 'SIN RECOBRO' ||
          estado === 'SIN_RECOBRO';
      }

      return (
        coincideBusqueda &&
        coincideEmpresa &&
        coincideIdentificacion &&
        coincideTrabajador &&
        coincideTipo &&
        coincideInicio &&
        coincideDias &&
        coincideEstado &&
        coincideEps &&
        coincidePestana
      );
    });
  }, [
    incapacidades,
    busqueda,
    pestanaActiva,
    filtroEmpresa,

    filtroIdentificacion,
    filtroTrabajador,
    filtroTipo,
    filtroInicio,
    filtroDias,
    filtroEstado,
    filtroEps,
  ]);


  useEffect(() => {
    setPaginaActual(1);
  }, [
    busqueda,
    pestanaActiva,
    filtroEmpresa,
    filtroIdentificacion,
    filtroTrabajador,
    filtroTipo,
    filtroInicio,
    filtroDias,
    filtroEstado,
    filtroEps,
  ]);


  const totalPaginas = Math.max(
    1,
    Math.ceil(
      incapacidadesFiltradas.length /
      REGISTROS_POR_PAGINA,
    ),
  );


  useEffect(() => {
    if (paginaActual > totalPaginas) {
      setPaginaActual(totalPaginas);
    }
  }, [paginaActual, totalPaginas]);


  const incapacidadesPaginadas = useMemo(() => {
    const inicio =
      (paginaActual - 1) * REGISTROS_POR_PAGINA;

    return incapacidadesFiltradas.slice(
      inicio,
      inicio + REGISTROS_POR_PAGINA,
    );
  }, [
    incapacidadesFiltradas,
    paginaActual,
  ]);


  const primerRegistro =
    incapacidadesFiltradas.length === 0
      ? 0
      : (paginaActual - 1) *
        REGISTROS_POR_PAGINA +
        1;

  const ultimoRegistro = Math.min(
    paginaActual * REGISTROS_POR_PAGINA,
    incapacidadesFiltradas.length,
  );


  const puedeGestionarIncapacidad =
    puedeGestionar && normalizarEstado(
      incapacidadSeleccionada?.estado,
    ) === 'REGISTRADA';

  const hayCambiosDatosIncapacidad =
    Boolean(incapacidadSeleccionada) &&
    (
      String(tipoIncapacidadEditada || '')
        .trim()
        .toUpperCase() !==
        String(incapacidadSeleccionada?.tipoIncapacidad || '')
          .trim()
          .toUpperCase() ||
      String(fechaInicioEditada || '').slice(0, 10) !==
        String(incapacidadSeleccionada?.fechaInicio || '').slice(0, 10) ||
      Number(diasIncapacidadEditados || 0) !==
        Number(incapacidadSeleccionada?.diasIncapacidad || 0) ||
      Boolean(esProrrogaEditada) !==
        Boolean(incapacidadSeleccionada?.esProrroga) ||
      String(conceptoSinergyEditado || '').trim() !==
        String(incapacidadSeleccionada?.conceptoSinergy || '').trim() ||
      String(diagnosticoEditado || '').trim() !==
        String(incapacidadSeleccionada?.diagnostico || '').trim()
    );


  const claveEventos = puedeGestionarIncapacidad && incapacidadSeleccionada?.esProrroga && !hayCambiosDatosIncapacidad
    ? JSON.stringify([incapacidadSeleccionada.idIncapacidad, incapacidadSeleccionada.fechaActualizacion, revisionEventos]) : '';
  const eventoValido = claveEventos && claveEventos === claveEventosCargados && !cargandoEventos && !errorEventos
    ? eventosProrroga.find(e => String(e.IdIncapacidadEvento) === eventoElegido) : null;

  useEffect(() => {
    setEventosProrroga([]);
    setEventoElegido('');
    setContinuidadConfirmada(false);
    setClaveEventosCargados('');
    setErrorEventos('');
    setCargandoEventos(Boolean(claveEventos));
    if (!claveEventos) return;
    const controller = new AbortController();
    const [id] = JSON.parse(claveEventos);
    const token = localStorage.getItem('token');
    fetch(`${API_BASE_URL}/nomina-incapacidades/${encodeURIComponent(id)}/eventos-elegibles`, {
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      signal: controller.signal,
    }).then(async response => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !Array.isArray(data.Eventos)) throw new Error(typeof data.detail === 'string' ? data.detail : 'No fue posible consultar las incapacidades anteriores.');
      if (!controller.signal.aborted) {
        setEventosProrroga(data.Eventos);
        setEventoElegido(data.Eventos.length === 1 ? String(data.Eventos[0].IdIncapacidadEvento) : '');
        setClaveEventosCargados(claveEventos);
      }
    }).catch(error => {
      if (!controller.signal.aborted) setErrorEventos(error.message);
    }).finally(() => {
      if (!controller.signal.aborted) setCargandoEventos(false);
    });
    return () => controller.abort();
  }, [claveEventos]);

  const reglaDiasEdicion = obtenerReglaDias(
    tipoIncapacidadEditada,
  );

  const diasEdicionNumero = Number(
    diasIncapacidadEditados,
  );

  const diasEdicionValidos =
    Number.isInteger(diasEdicionNumero) &&
    diasEdicionNumero >= reglaDiasEdicion.min &&
    (
      reglaDiasEdicion.max === null ||
      diasEdicionNumero <= reglaDiasEdicion.max
    );


  return (
    <div className="w-full space-y-6 p-2 sm:p-4 lg:-mx-2 lg:w-[calc(100%+1rem)]">
      {!puedeGestionar && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"><strong>Modo solo consulta.</strong> Las operaciones de gestión están restringidas.</div>}
      <div className="rounded-2xl border bg-white p-5 shadow-md sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
              <HeartPulse className="h-7 w-7" />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                Nómina Incapacidades
              </h1>

              <p className="text-sm text-gray-500">
                Gestión de incapacidades recibidas desde el Portal del Trabajador.
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={cargarIncapacidades}
            disabled={cargando}
            className="w-full sm:w-auto"
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                cargando ? 'animate-spin' : ''
              }`}
            />
            Actualizar
          </Button>
        </div>
      </div>


      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-gray-500">
            Total recibidas
          </p>

          <p className="mt-1 text-3xl font-bold text-gray-800">
            {cargando ? '...' : totales.total}
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-gray-500">
            Pendientes de revisión
          </p>

          <p className="mt-1 text-3xl font-bold text-yellow-700">
            {cargando ? '...' : totales.registradas}
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-gray-500">
            Aprobadas
          </p>

          <p className="mt-1 text-3xl font-bold text-emerald-700">
            {cargando ? '...' : totales.aprobadas}
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-gray-500">
            Rechazadas
          </p>

          <p className="mt-1 text-3xl font-bold text-red-700">
            {cargando ? '...' : totales.rechazadas}
          </p>
        </div>
      </div>


      <div className="rounded-2xl border bg-white p-5 shadow-md sm:p-6">
        <div>
          <label className="text-sm font-semibold text-gray-700">
            Buscar trabajador o incapacidad
          </label>

          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

            <Input
              value={busqueda}
              onChange={(e) =>
                setBusqueda(e.target.value)
              }
              placeholder="Identificación, nombre, EPS o tipo de incapacidad..."
              className="pl-10"
            />
          </div>
        </div>

        {errorCarga && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
            {errorCarga}
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border bg-white shadow-md">
        <div className="border-b p-4 sm:p-5">
          <div className="mb-6">
            <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 shadow-sm">
              <div className="border-b border-emerald-100 px-5 py-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-emerald-600 p-2.5 text-white shadow-sm">
                      <FileSpreadsheet className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">
                        Control de cargue a Sinergy
                      </h3>
                      <p className="mt-1 text-xs text-gray-600">
                        {puedeGestionar ? 'Genera el Excel por fecha de aprobación y conserva la trazabilidad de cada corte.' : 'Consulta la trazabilidad de los cortes de Sinergy.'}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={cargarCortesSinergy}
                    disabled={cargandoCortesSinergy}
                    className="border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
                  >
                    <RefreshCw
                      className={`mr-2 h-4 w-4 ${
                        cargandoCortesSinergy ? 'animate-spin' : ''
                      }`}
                    />
                    {cargandoCortesSinergy ? 'Actualizando...' : 'Actualizar cortes'}
                  </Button>
                </div>
              </div>

              {corteSinergyPendiente && (
                <div className="border-b border-amber-200 bg-amber-50 px-5 py-4">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 rounded-full bg-amber-100 p-2 text-amber-700">
                        <Clock3 className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-amber-900">
                            Corte #{corteSinergyPendiente.id_corte} pendiente de cargue
                          </p>
                          <span className="rounded-full border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-700">
                            PENDIENTE CARGUE
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-amber-800">
                          {formatearFecha(corteSinergyPendiente.fecha_inicio)} al{' '}
                          {formatearFecha(corteSinergyPendiente.fecha_fin)}
                          {' · '}
                          {corteSinergyPendiente.cantidad_incapacidades} incapacidades
                        </p>
                        <p className="mt-1 text-xs text-amber-700">
                          Descargado el {formatearFechaHoraColombia(corteSinergyPendiente.fecha_descarga)}.
                          {puedeGestionar && 'Confirma únicamente cuando el archivo ya esté cargado en Sinergy.'}
                        </p>
                      </div>
                    </div>

{puedeGestionar && (
                    <Button
                      type="button"
                      onClick={() => confirmarCargueSinergy(corteSinergyPendiente)}
                      disabled={
                        confirmandoCorteSinergy === corteSinergyPendiente.id_corte
                      }
                      className="min-w-[220px] bg-amber-600 font-bold text-white shadow-sm hover:bg-amber-700"
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      {confirmandoCorteSinergy === corteSinergyPendiente.id_corte
                        ? 'Confirmando...'
                        : 'Confirmar cargue a Sinergy'}
                    </Button>
)}
                  </div>
                </div>
              )}

              {!corteSinergyPendiente && !cargandoCortesSinergy && (
                <div className="border-b border-emerald-100 bg-emerald-50/70 px-5 py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    No hay cortes pendientes de confirmar en Sinergy.
                  </div>
                </div>
              )}

              {mensajeSinergy && (
                <div className="border-b border-emerald-100 bg-white px-5 py-3">
                  <p className="text-sm font-semibold text-emerald-700">
                    {mensajeSinergy}
                  </p>
                </div>
              )}

              <div className="p-5">
{puedeGestionar && (<>
                <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
                  <div className="min-w-[180px] flex-1">
                    <label className="text-xs font-semibold text-gray-600">
                      Fecha aprobación desde
                    </label>
                    <Input
                      type="date"
                      value={fechaInicioExcel}
                      onChange={(e) => setFechaInicioExcel(e.target.value)}
                      className="mt-1 bg-white"
                    />
                  </div>

                  <div className="min-w-[180px] flex-1">
                    <label className="text-xs font-semibold text-gray-600">
                      Fecha aprobación hasta
                    </label>
                    <Input
                      type="date"
                      value={fechaFinExcel}
                      onChange={(e) => setFechaFinExcel(e.target.value)}
                      className="mt-1 bg-white"
                    />
                  </div>

                  <Button
                    type="button"
                    onClick={descargarExcelAprobadas}
                    disabled={descargandoExcel}
                    className="h-10 min-w-[205px] bg-emerald-600 font-bold text-white shadow-sm hover:bg-emerald-700"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    {descargandoExcel ? 'Generando Excel...' : 'Generar corte y Excel'}
                  </Button>
                </div>

                <p className="mt-2 text-xs text-gray-500">
                  Las fechas corresponden al momento en que Nómina aprobó la incapacidad.
                  Cada descarga queda registrada como un corte para controlar su cargue a Sinergy.
                </p>
</>)}

                {ultimoCorteSinergy && !corteSinergyPendiente && (
                  <div className="mt-5 border-t border-emerald-100 pt-4">
                    <div className="mb-3 flex items-center gap-2">
                      <History className="h-4 w-4 text-emerald-700" />
                      <p className="text-xs font-bold uppercase tracking-wide text-gray-600">
                        Último corte cargado
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-100 bg-white px-4 py-3 shadow-sm">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-bold text-gray-800">
                            Corte #{ultimoCorteSinergy.id_corte}
                            <span className="ml-2 font-medium text-gray-500">
                              {formatearFecha(ultimoCorteSinergy.fecha_inicio)} -{' '}
                              {formatearFecha(ultimoCorteSinergy.fecha_fin)}
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {ultimoCorteSinergy.cantidad_incapacidades} incapacidades · Descarga:{' '}
                            {formatearFechaHoraColombia(ultimoCorteSinergy.fecha_descarga)}
                          </p>
                          {ultimoCorteSinergy.fecha_confirmacion && (
                            <p className="mt-0.5 text-xs font-medium text-emerald-700">
                              Confirmado en Sinergy:{' '}
                              {formatearFechaHoraColombia(ultimoCorteSinergy.fecha_confirmacion)}
                            </p>
                          )}
                        </div>

                        <span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
                          CARGADO SINERGY
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <h2 className="font-bold text-gray-800">
            Incapacidades recibidas
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            Organiza y consulta las incapacidades según la etapa en la que se encuentran.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setPestanaActiva('REGISTRADAS')
              }
              className={`rounded-md border px-4 py-2 text-sm font-semibold transition-colors ${
                pestanaActiva === 'REGISTRADAS'
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Registradas ({totales.registradas})
            </button>

            <button
              type="button"
              onClick={() =>
                setPestanaActiva('RECHAZADAS')
              }
              className={`rounded-md border px-4 py-2 text-sm font-semibold transition-colors ${
                pestanaActiva === 'RECHAZADAS'
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Rechazadas ({totales.rechazadas})
            </button>

            <button
              type="button"
              onClick={() =>
                setPestanaActiva('APROBADAS')
              }
              className={`rounded-md border px-4 py-2 text-sm font-semibold transition-colors ${
                pestanaActiva === 'APROBADAS'
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Aprobadas ({totales.aprobadas})
            </button>

            <button
              type="button"
              onClick={() =>
                setPestanaActiva('RADICADAS')
              }
              className={`rounded-md border px-4 py-2 text-sm font-semibold transition-colors ${
                pestanaActiva === 'RADICADAS'
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Radicadas ({totales.radicadas})
            </button>

            <button
              type="button"
              onClick={() =>
                setPestanaActiva('SIN_RECOBRO')
              }
              className={`rounded-md border px-4 py-2 text-sm font-semibold transition-colors ${
                pestanaActiva === 'SIN_RECOBRO'
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Sin recobro ({totales.sinRecobro})
            </button>
          </div>

        </div>


        <div className="hidden w-full overflow-x-auto lg:block">
          <table className="w-full min-w-[1150px] text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                {[                  { titulo: 'Empresa', valor: filtroEmpresa, setValor: setFiltroEmpresa, opciones: opcionesFiltrosColumnas.empresas, ancho: 'min-w-[160px]', alinear: 'text-left', etiqueta: 'empresa' },

                  { titulo: 'Identificación', valor: filtroIdentificacion, setValor: setFiltroIdentificacion, opciones: opcionesFiltrosColumnas.identificaciones, ancho: 'min-w-[120px]', alinear: 'text-left', etiqueta: 'identificación' },
                  { titulo: 'Trabajador', valor: filtroTrabajador, setValor: setFiltroTrabajador, opciones: opcionesFiltrosColumnas.trabajadores, ancho: 'min-w-[190px]', alinear: 'text-left', etiqueta: 'trabajador' },
                  { titulo: 'Tipo', valor: filtroTipo, setValor: setFiltroTipo, opciones: opcionesFiltrosColumnas.tipos, ancho: 'min-w-[180px]', alinear: 'text-left', etiqueta: 'tipo', formatear: formatearTipoIncapacidad },
                  { titulo: 'Inicio', valor: filtroInicio, setValor: setFiltroInicio, opciones: opcionesFiltrosColumnas.inicios, ancho: 'min-w-[120px]', alinear: 'text-left', etiqueta: 'fecha de inicio', formatear: formatearFecha },
                  { titulo: 'Días', valor: filtroDias, setValor: setFiltroDias, opciones: opcionesFiltrosColumnas.dias, ancho: 'min-w-[70px]', alinear: 'text-center', etiqueta: 'días' },
                  { titulo: 'Estado', valor: filtroEstado, setValor: setFiltroEstado, opciones: opcionesFiltrosColumnas.estados, ancho: 'min-w-[125px]', alinear: 'text-left', etiqueta: 'estado' },
                  { titulo: 'EPS', valor: filtroEps, setValor: setFiltroEps, opciones: opcionesFiltrosColumnas.eps, ancho: 'min-w-[190px]', alinear: 'text-left', etiqueta: 'EPS' },
                ].map((columna) => {
                  const tieneDatos = columna.opciones.length > 0;
                  const filtroActivo = Boolean(columna.valor);

                  return (
                    <th key={columna.titulo} className={`${columna.ancho} p-3 ${columna.alinear}`}>
                      <div className={`flex items-center gap-2 ${columna.alinear === 'text-center' ? 'justify-center' : 'justify-between'}`}>
                        <span>{columna.titulo}</span>

                        <div
                          className={`relative h-7 w-8 shrink-0 rounded border shadow-sm transition-colors ${
                            !tieneDatos
                              ? 'cursor-not-allowed border-gray-200 bg-gray-100 text-gray-300'
                              : filtroActivo
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                                : 'border-gray-300 bg-white text-gray-600 hover:border-emerald-500'
                          }`}
                          title={
                            tieneDatos
                              ? `Filtrar por ${columna.etiqueta}`
                              : `Sin datos para filtrar por ${columna.etiqueta}`
                          }
                        >
                          <ChevronDown className="pointer-events-none absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2" />

                          <select
                            aria-label={`Filtrar por ${columna.etiqueta}`}
                            value={columna.valor}
                            onChange={(e) => columna.setValor(e.target.value)}
                            disabled={!tieneDatos}
                            className={`absolute inset-0 h-full w-full appearance-none opacity-0 ${
                              tieneDatos ? 'cursor-pointer' : 'cursor-not-allowed'
                            }`}
                          >
                            <option value="">Todos</option>
                            {columna.opciones.map((valor) => (
                              <option key={valor} value={valor}>
                                {columna.formatear ? columna.formatear(valor) : valor}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </th>
                  );
                })}

                <th className="min-w-[90px] p-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span>Acción</span>
                    {(filtroEmpresa || filtroIdentificacion || filtroTrabajador || filtroTipo || filtroInicio || filtroDias || filtroEstado || filtroEps) && (
                      <button
                        type="button"
                        onClick={() => {
                          setFiltroEmpresa('');
                          setFiltroIdentificacion('');
                          setFiltroTrabajador('');
                          setFiltroTipo('');
                          setFiltroInicio('');
                          setFiltroDias('');
                          setFiltroEstado('');
                          setFiltroEps('');
                        }}
                        className="text-[10px] font-semibold text-emerald-700 hover:underline"
                      >
                        Limpiar filtros
                      </button>
                    )}
                  </div>
                </th>
              </tr>
            </thead>

            <tbody>
              {cargando && (
                <tr>
                  <td
                    colSpan="9"
                    className="p-10 text-center text-gray-500"
                  >
                    Consultando incapacidades...
                  </td>
                </tr>
              )}

              {!cargando &&
                incapacidadesPaginadas.map(
                  (item) => (
                    <tr
                      key={item.idIncapacidad}
                      className="border-t hover:bg-gray-50"
                    >                      <td className="p-4 font-semibold text-gray-800">
                        {item.empresa || 'No registrada'}
                      </td>


                      <td className="p-4 whitespace-nowrap">
                        {item.identificacion ||
                          'Sin información'}
                      </td>

                      <td className="p-4 font-medium text-gray-900">
                        {item.nombre ||
                          'SIN INFORMACIÓN'}
                      </td>

                      <td className="p-4">
                        <p className="font-medium text-gray-800">
                          {formatearTipoIncapacidad(
                            item.tipoIncapacidad,
                          )}
                        </p>

                        {item.descripcionTipo &&
                          item.descripcionTipo !==
                            item.tipoIncapacidad && (
                            <p className="mt-1 text-xs text-gray-500">
                              {
                                item.descripcionTipo
                              }
                            </p>
                          )}

                        {item.fueCorregida && (
                          <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                            <RefreshCw className="h-3 w-3" />
                            CORREGIDA
                          </span>
                        )}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {formatearFecha(
                          item.fechaInicio,
                        )}
                      </td>

                      <td className="p-4 text-center font-semibold">
                        {item.diasIncapacidad}
                      </td>

                      <td className="p-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${getEstadoBadge(
                            item.estado,
                          )}`}
                        >
                          {item.estado}
                        </span>
                      </td>

                      <td className="p-4 text-gray-800">
                        {item.eps || 'No registrada'}
                      </td>

                      <td className="p-4 text-center">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            abrirDetalle(item)
                          }
                          disabled={
                            cargandoDetalle
                          }
                        >
                          <Eye className="mr-1 h-4 w-4" />
                          Ver
                        </Button>
                      </td>
                    </tr>
                  ),
                )}

              {!cargando &&
                incapacidadesFiltradas.length ===
                  0 && (
                  <tr>
                    <td
                      colSpan="9"
                      className="p-10 text-center text-gray-500"
                    >
                      <HeartPulse className="mx-auto mb-3 h-10 w-10 text-gray-400" />

                      No hay incapacidades en esta categoría con los filtros seleccionados.
                    </td>
                  </tr>
                )}
            </tbody>
          </table>
        </div>


        <div className="space-y-3 p-4 lg:hidden">
          {cargando && (
            <div className="py-10 text-center text-sm text-gray-500">
              Consultando incapacidades...
            </div>
          )}

          {!cargando &&
            incapacidadesPaginadas.map(
              (item) => (
                <div
                  key={item.idIncapacidad}
                  className="rounded-2xl border bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-bold text-gray-900">
                        {item.nombre ||
                          'SIN INFORMACIÓN'}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-emerald-700">
                        {item.empresa || 'No registrada'}
                      </p>



                      <p className="mt-1 text-sm text-gray-500">
                        {item.identificacion ||
                          'Sin identificación'}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${getEstadoBadge(
                        item.estado,
                      )}`}
                    >
                      {item.estado}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs font-semibold text-gray-500">
                        Tipo
                      </p>

                      <p className="mt-1 font-medium text-gray-800">
                        {formatearTipoIncapacidad(
                          item.tipoIncapacidad,
                        )}
                      </p>

                      {item.fueCorregida && (
                        <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                          <RefreshCw className="h-3 w-3" />
                          CORREGIDA
                        </span>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-gray-500">
                        Días
                      </p>

                      <p className="mt-1 font-medium text-gray-800">
                        {item.diasIncapacidad}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-gray-500">
                        Fecha inicio
                      </p>

                      <p className="mt-1 text-gray-800">
                        {formatearFecha(
                          item.fechaInicio,
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-gray-500">
                        Soportes
                      </p>

                      <p className="mt-1 text-gray-800">
                        {item.totalDocumentos}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4 w-full"
                    onClick={() =>
                      abrirDetalle(item)
                    }
                    disabled={cargandoDetalle}
                  >
                    <Eye className="mr-2 h-4 w-4" />
                    Ver detalle
                  </Button>
                </div>
              ),
            )}

          {!cargando &&
            incapacidadesFiltradas.length === 0 && (
              <div className="py-10 text-center text-sm text-gray-500">
                <HeartPulse className="mx-auto mb-3 h-10 w-10 text-gray-400" />
                No hay incapacidades en esta categoría con los filtros seleccionados.
              </div>
            )}
        </div>


        {!cargando &&
          incapacidadesFiltradas.length > 0 && (
            <div className="flex flex-col gap-3 border-t bg-gray-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-medium text-gray-500">
                Mostrando {primerRegistro} -{' '}
                {ultimoRegistro} de{' '}
                {incapacidadesFiltradas.length}{' '}
                incapacidades
              </p>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={paginaActual <= 1}
                  onClick={() =>
                    setPaginaActual((actual) =>
                      Math.max(1, actual - 1),
                    )
                  }
                >
                  Anterior
                </Button>

                <span className="min-w-[105px] text-center text-sm font-semibold text-gray-700">
                  Página {paginaActual} de{' '}
                  {totalPaginas}
                </span>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    paginaActual >= totalPaginas
                  }
                  onClick={() =>
                    setPaginaActual((actual) =>
                      Math.min(
                        totalPaginas,
                        actual + 1,
                      ),
                    )
                  }
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
      </div>


      {incapacidadSeleccionada && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
          <div className="max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-3xl border bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 rounded-t-3xl border-b bg-white px-5 py-5 sm:px-8">
              <div>
                <h2 className="text-xl font-bold text-gray-800 sm:text-2xl">
                  Detalle de la incapacidad
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Información enviada por el trabajador y soportes adjuntos.
                </p>

                {incapacidadSeleccionada.fueCorregida && (
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                    <RefreshCw className="h-3.5 w-3.5" />
                    CORREGIDA POR EL TRABAJADOR
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={cerrarDetalle}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>


            <div className="space-y-6 p-5 sm:p-8">
              <div className="space-y-5">
                <div className="rounded-2xl border bg-gray-50 p-5">
                  <div className="mb-4 flex items-center gap-2 font-bold text-emerald-700">
                    <User className="h-5 w-5" />
                    Información del trabajador
                  </div>

                  <div className="grid grid-cols-1 gap-5 text-sm md:grid-cols-3">
                    <div>
                      <p className="font-semibold text-gray-500">
                        Trabajador
                      </p>

                      <p className="mt-1 font-medium text-gray-900">
                        {incapacidadSeleccionada.nombre ||
                          'Sin información'}
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-gray-500">
                        Identificación
                      </p>

                      <p className="mt-1 text-gray-900">
                        {incapacidadSeleccionada.identificacion ||
                          'Sin información'}
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-gray-500">
                        EPS
                      </p>

                      <p className="mt-1 break-words leading-6 text-gray-900">
                        {incapacidadSeleccionada.eps ||
                          'No registrada'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border bg-gray-50 p-5">
                  <div className="mb-4 flex items-center gap-2 font-bold text-emerald-700">
                    <CalendarDays className="h-5 w-5" />
                    Información de la incapacidad
                  </div>

                  <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2 lg:grid-cols-4">
                    <div className="md:col-span-2 lg:col-span-4">
                      <p className="font-semibold text-gray-500">
                        Tipo de incapacidad
                      </p>

                      {puedeGestionar && normalizarEstado(
                        incapacidadSeleccionada.estado,
                      ) === 'REGISTRADA' ? (
                        <div className="mt-2 space-y-2">
                          <select
                            value={tipoIncapacidadEditada}
                            onChange={(e) =>
                              setTipoIncapacidadEditada(
                                e.target.value,
                              )
                            }
                            disabled={procesandoGestion}
                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                          >
                            {TIPOS_INCAPACIDAD_EDITABLES.map(
                              (tipo) => (
                                <option
                                  key={tipo.value}
                                  value={tipo.value}
                                >
                                  {tipo.label}
                                </option>
                              ),
                            )}
                          </select>

                          <p className="text-xs text-gray-500">
                            Puedes ajustar el tipo, las fechas, los días, la prórroga, el concepto y el diagnóstico antes de guardar.
                          </p>
                        </div>
                      ) : (
                        <>
                          <p className="mt-1 font-medium text-gray-900">
                            {formatearTipoIncapacidad(
                              incapacidadSeleccionada.tipoIncapacidad,
                            )}
                          </p>

                          {incapacidadSeleccionada.descripcionTipo &&
                            incapacidadSeleccionada.descripcionTipo !==
                              incapacidadSeleccionada.tipoIncapacidad && (
                              <p className="mt-1 text-xs text-gray-500">
                                {incapacidadSeleccionada.descripcionTipo}
                              </p>
                            )}
                        </>
                      )}
                    </div>

                    {puedeGestionar && normalizarEstado(
                      incapacidadSeleccionada.estado,
                    ) === 'REGISTRADA' ? (
                      <>
                        <div>
                          <label className="font-semibold text-gray-500">
                            Fecha inicio
                          </label>

                          <Input
                            type="date"
                            value={fechaInicioEditada}
                            onChange={(e) =>
                              setFechaInicioEditada(e.target.value)
                            }
                            disabled={procesandoGestion}
                            className="mt-2 bg-white"
                          />
                        </div>

                        <div>
                          <p className="font-semibold text-gray-500">
                            Fecha final
                          </p>

                          <div className="mt-2 rounded-md border border-gray-200 bg-gray-100 px-3 py-2 text-sm font-medium text-gray-900">
                            {formatearFecha(
                              calcularFechaFinal(
                                fechaInicioEditada,
                                diasIncapacidadEditados,
                              ) ||
                                incapacidadSeleccionada.fechaFinal,
                            )}
                          </div>

                          <p className="mt-1 text-xs text-gray-500">
                            Se calcula automáticamente según la fecha de inicio y los días.
                          </p>
                        </div>

                        <div>
                          <label className="font-semibold text-gray-500">
                            Días
                          </label>

                          <Input
                            type="number"
                            min={reglaDiasEdicion.min}
                            max={
                              reglaDiasEdicion.max ?? undefined
                            }
                            step="1"
                            value={diasIncapacidadEditados}
                            onChange={(e) => {
                              const valor = e.target.value;

                              if (valor === '') {
                                setDiasIncapacidadEditados('');
                                return;
                              }

                              if (!/^\d+$/.test(valor)) {
                                return;
                              }

                              const numero = Number(valor);

                              if (
                                reglaDiasEdicion.max !== null &&
                                numero > reglaDiasEdicion.max
                              ) {
                                setDiasIncapacidadEditados(
                                  String(reglaDiasEdicion.max),
                                );
                                return;
                              }

                              setDiasIncapacidadEditados(valor);
                            }}
                            disabled={procesandoGestion}
                            className="mt-2 bg-white"
                          />

                          {!diasEdicionValidos && diasIncapacidadEditados && (
                            <p className="mt-1 text-xs font-medium text-red-600">
                              {reglaDiasEdicion.mensaje}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="font-semibold text-gray-500">
                            Prórroga
                          </label>

                          <select
                            value={esProrrogaEditada ? 'SI' : 'NO'}
                            onChange={(e) =>
                              setEsProrrogaEditada(
                                e.target.value === 'SI',
                              )
                            }
                            disabled={procesandoGestion}
                            className="mt-2 w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                          >
                            <option value="NO">No</option>
                            <option value="SI">Sí</option>
                          </select>
                        </div>

                        <div className="md:col-span-2 lg:col-span-4">
                          <label className="font-semibold text-gray-500">
                            Concepto
                          </label>

                          <Input
                            type="text"
                            value={conceptoSinergyEditado}
                            onChange={(e) =>
                              setConceptoSinergyEditado(
                                e.target.value
                                  .replace(/\s/g, '')
                                  .slice(0, 10),
                              )
                            }
                            maxLength={10}
                            placeholder="Ej. 1601"
                            disabled={procesandoGestion}
                            className="mt-2 bg-white"
                          />

                          <p className="mt-1 text-xs text-gray-500">
                            Ingresa el código de concepto de Sinergy. El sistema validará que exista en el catálogo.
                          </p>
                        </div>

                        <div className="md:col-span-2 lg:col-span-4">
                          <label className="font-semibold text-gray-500">
                            Diagnóstico
                          </label>

                          <Input
                            type="text"
                            value={diagnosticoEditado}
                            onChange={(e) =>
                              setDiagnosticoEditado(
                                e.target.value.slice(0, 9),
                              )
                            }
                            maxLength={9}
                            placeholder="Ej. M54.5"
                            disabled={procesandoGestion}
                            className="mt-2 bg-white"
                          />

                          <div className="mt-1 flex items-center justify-between gap-3 text-xs text-gray-500">
                            <span>
                              Admite letras, números y símbolos.
                            </span>
                            <span>
                              {diagnosticoEditado.length}/9
                            </span>
                          </div>
                        </div>

                        <div className="md:col-span-2 lg:col-span-4">
                          <Button
                            type="button"
                            size="sm"
                            onClick={actualizarDatosIncapacidad}
                            disabled={
                              procesandoGestion ||
                              !tipoIncapacidadEditada ||
                              !fechaInicioEditada ||
                              !diasIncapacidadEditados ||
                              !diasEdicionValidos ||
                              !hayCambiosDatosIncapacidad
                            }
                          >
                            {procesandoGestion
                              ? 'Guardando...'
                              : 'Guardar cambios'}
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="font-semibold text-gray-500">
                            Fecha inicio
                          </p>
                          <p className="mt-1 text-gray-900">
                            {formatearFecha(
                              incapacidadSeleccionada.fechaInicio,
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-gray-500">
                            Fecha final
                          </p>
                          <p className="mt-1 text-gray-900">
                            {formatearFecha(
                              incapacidadSeleccionada.fechaFinal,
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-gray-500">
                            Días
                          </p>
                          <p className="mt-1 text-gray-900">
                            {incapacidadSeleccionada.diasIncapacidad}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-gray-500">
                            Prórroga
                          </p>
                          <p className="mt-1 text-gray-900">
                            {incapacidadSeleccionada.esProrroga
                              ? 'Sí'
                              : 'No'}
                          </p>
                        </div>

                        <div className="md:col-span-2">
                          <p className="font-semibold text-gray-500">
                            Concepto
                          </p>
                          <p className="mt-1 text-gray-900">
                            {incapacidadSeleccionada.conceptoSinergy ||
                              'Sin información'}
                          </p>
                        </div>

                        <div className="md:col-span-2">
                          <p className="font-semibold text-gray-500">
                            Diagnóstico
                          </p>
                          <p className="mt-1 text-gray-900">
                            {incapacidadSeleccionada.diagnostico ||
                              'Sin información'}
                          </p>
                        </div>
                      </>
                    )}

                    <div className="lg:col-span-2">
                      <p className="font-semibold text-gray-500">
                        Estado
                      </p>

                      <span
                        className={`mt-1 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getEstadoBadge(
                          incapacidadSeleccionada.estado,
                        )}`}
                      >
                        {incapacidadSeleccionada.estado}
                      </span>
                    </div>

                    <div className="lg:col-span-2">
                      <p className="font-semibold text-gray-500">
                        Recibida
                      </p>

                      <p className="mt-1 text-gray-900">
                        {formatearFechaHoraColombia(
                          incapacidadSeleccionada.fechaCreacion,
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>


              {incapacidadSeleccionada.fueCorregida && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                      <RefreshCw className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="font-bold text-blue-900">
                            Corrección recibida
                          </h3>

                          <p className="mt-1 text-sm text-blue-800/80">
                            Esta incapacidad fue rechazada previamente por Nómina y el trabajador corrigió y reenvió el mismo registro.
                          </p>
                        </div>

                        {incapacidadSeleccionada.totalCorrecciones > 0 && (
                          <span className="shrink-0 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-bold text-blue-700">
                            {incapacidadSeleccionada.totalCorrecciones}{' '}
                            {incapacidadSeleccionada.totalCorrecciones === 1
                              ? 'corrección'
                              : 'correcciones'}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
                        <div className="md:col-span-2">
                          <p className="font-semibold text-gray-500">
                            Motivo solicitado por Nómina
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words font-medium text-gray-900">
                            {incapacidadSeleccionada.motivoUltimaCorreccion ||
                              incapacidadSeleccionada.observacionNomina ||
                              'Sin información'}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-gray-500">
                            Fecha de solicitud de corrección
                          </p>
                          <p className="mt-1 text-gray-900">
                            {formatearFechaHoraColombia(
                              incapacidadSeleccionada.fechaSolicitudUltimaCorreccion,
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-gray-500">
                            Corregida y reenviada por el trabajador
                          </p>
                          <p className="mt-1 font-medium text-blue-900">
                            {formatearFechaHoraColombia(
                              incapacidadSeleccionada.fechaReenvioUltimaCorreccion,
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}


              {puedeGestionarIncapacidad && esProrrogaEditada && (
                <section className="rounded-2xl border bg-white p-5 space-y-3">
                  <h3 className="font-bold text-emerald-700">Información de la prórroga</h3>
                  <p className="text-sm text-gray-600">Revisa los soportes y confirma la continuidad con la incapacidad anterior registrada en el aplicativo.</p>
                  {hayCambiosDatosIncapacidad ? <p className="text-sm text-amber-800">Guarda los cambios antes de consultar las incapacidades anteriores.</p> : <>
                    <Button type="button" variant="outline" disabled={procesandoGestion || cargandoEventos} onClick={() => { setContinuidadConfirmada(false); setEventoElegido(''); setClaveEventosCargados(''); setRevisionEventos(v => v + 1); }}>Actualizar consulta</Button>
                    {cargandoEventos && <p role="status">Buscando incapacidades anteriores…</p>}
                    {errorEventos && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{errorEventos}</p>}
                    {!cargandoEventos && !errorEventos && claveEventos === claveEventosCargados && eventosProrroga.length === 0 && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-amber-800">No se encontró una incapacidad anterior compatible. Revisa las fechas, los soportes y el historial del trabajador. Las incapacidades gestionadas fuera del aplicativo deben continuar por su proceso anterior.</p>}
                    {claveEventos === claveEventosCargados && eventosProrroga.length > 1 && <>
                      <label className="block text-sm font-medium" htmlFor="evento-prorroga">Selecciona el período anterior correspondiente</label>
                      <select id="evento-prorroga" className="w-full rounded-lg border p-2" value={eventoElegido} disabled={procesandoGestion || cargandoEventos} onChange={e => { setContinuidadConfirmada(false); setEventoElegido(e.target.value); }}>
                        <option value="">Seleccione una incapacidad anterior</option>
                        {eventosProrroga.map(e => <option key={e.IdIncapacidadEvento} value={String(e.IdIncapacidadEvento)}>{formatearFecha(e.FechaInicioEvento)} al {formatearFecha(e.FechaFinalAnterior)} — {e.DiasPrevios ?? 'Sin información'} días acumulados</option>)}
                      </select>
                    </>}
                    {eventoValido && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3 text-sm">
                      <h4 className="flex items-center gap-2 font-semibold text-emerald-800"><CheckCircle2 className="h-5 w-5" /> Incapacidad anterior encontrada</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <p>Inicio del período anterior: <strong>{formatearFecha(eventoValido.FechaInicioEvento)}</strong></p>
                        <p>Última fecha anterior: <strong>{formatearFecha(eventoValido.FechaFinalAnterior)}</strong></p>
                        <p>Días anteriores acumulados: <strong>{eventoValido.DiasPrevios ?? 'Sin información'}</strong></p>
                        <p>Días de la prórroga: <strong>{incapacidadSeleccionada.diasIncapacidad}</strong></p>
                        <p className="col-span-2 font-semibold">Total de días acumulados: {eventoValido.DiasPrevios == null ? 'Sin información' : Number(eventoValido.DiasPrevios) + Number(incapacidadSeleccionada.diasIncapacidad)}</p>
                      </div>
                      <label className="flex items-start gap-2 border-t border-emerald-200 pt-3">
                        <input type="checkbox" className="mt-1 h-4 w-4 accent-emerald-600" checked={continuidadConfirmada} disabled={procesandoGestion} onChange={e => setContinuidadConfirmada(e.target.checked)} />
                        <span>Confirmo, después de revisar los soportes, que esta prórroga corresponde a la incapacidad anterior.</span>
                      </label>
                    </div>}
                  </>}
                </section>
              )}
              <PanelLiquidacionIncapacidad
                key={`${incapacidadSeleccionada.idIncapacidad}-${incapacidadSeleccionada.fechaActualizacion}-${incapacidadSeleccionada.estado}-${eventoValido?.IdIncapacidadEvento ?? 'sin-evento'}`}
                puedeGestionar={puedeGestionar}
                onPendiente={setAjustePendiente}
                idIncapacidad={incapacidadSeleccionada.idIncapacidad}
                estado={incapacidadSeleccionada.estado}
                revision={incapacidadSeleccionada.fechaActualizacion}
                esProrroga={incapacidadSeleccionada.esProrroga}
                idEvento={continuidadConfirmada ? eventoValido?.IdIncapacidadEvento ?? null : null}
                bloqueado={procesandoGestion || (puedeGestionar && incapacidadSeleccionada.estado === 'REGISTRADA' && (
                  tipoIncapacidadEditada !== incapacidadSeleccionada.tipoIncapacidad ||
                  fechaInicioEditada !== String(incapacidadSeleccionada.fechaInicio || '').slice(0, 10) ||
                  Number(diasIncapacidadEditados) !== incapacidadSeleccionada.diasIncapacidad ||
                  esProrrogaEditada !== incapacidadSeleccionada.esProrroga ||
                  conceptoSinergyEditado !== incapacidadSeleccionada.conceptoSinergy ||
                  diagnosticoEditado !== incapacidadSeleccionada.diagnostico
                ))}
              />

              <div className="rounded-2xl border bg-white p-5">
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 font-bold text-blue-700">
                    <FileText className="h-5 w-5" />
                    Documentos adjuntos
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <span className="w-fit rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700">
                      {
                        incapacidadSeleccionada.documentos
                          .length
                      }{' '}
                      soporte(s)
                    </span>

                    {incapacidadSeleccionada.documentos.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={descargarTodosDocumentos}
                        disabled={
                          descargandoTodosDocumentos ||
                          abriendoDocumento !== null ||
                          descargandoDocumento !== null
                        }
                        className="w-full border-blue-200 text-blue-700 hover:bg-blue-50 sm:w-auto"
                      >
                        {descargandoTodosDocumentos ? (
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="mr-2 h-4 w-4" />
                        )}

                        {descargandoTodosDocumentos
                          ? 'Generando PDF...'
                          : 'Descargar todos en PDF'}
                      </Button>
                    )}
                  </div>
                </div>

                {incapacidadSeleccionada.documentos
                  .length === 0 ? (
                  <div className="rounded-xl border border-dashed p-6 text-center text-sm text-gray-500">
                    No hay documentos disponibles para esta incapacidad.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {incapacidadSeleccionada.documentos.map(
                      (documento) => (
                        <div
                          key={documento.idDocumento}
                          className="flex flex-col gap-4 rounded-2xl border bg-gray-50 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-900">
                              {
                                documento.tipoDocumento
                              }
                            </p>

                            <p className="mt-1 break-all text-sm text-gray-600">
                              {
                                documento.nombreArchivo
                              }
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              {documento.formato ||
                                'Archivo'}{' '}
                              ·{' '}
                              {formatearTamano(
                                documento.tamanoBytes,
                              )}
                            </p>
                          </div>

                          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                            <Button
                              type="button"
                              variant="outline"
                              className="w-full shrink-0 sm:w-auto"
                              onClick={() =>
                                verDocumento(
                                  documento,
                                )
                              }
                              disabled={
                                descargandoTodosDocumentos ||
                                abriendoDocumento === documento.idDocumento ||
                                descargandoDocumento === documento.idDocumento
                              }
                            >
                              {abriendoDocumento ===
                              documento.idDocumento ? (
                                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                              ) : (
                                <Eye className="mr-2 h-4 w-4" />
                              )}

                              Ver documento
                            </Button>

                            <Button
                              type="button"
                              variant="outline"
                              className="w-full shrink-0 sm:w-auto"
                              onClick={() =>
                                descargarDocumento(
                                  documento,
                                )
                              }
                              disabled={
                                descargandoTodosDocumentos ||
                                descargandoDocumento === documento.idDocumento ||
                                abriendoDocumento === documento.idDocumento
                              }
                            >
                              {descargandoDocumento ===
                              documento.idDocumento ? (
                                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                              ) : (
                                <Download className="mr-2 h-4 w-4" />
                              )}

                              Descargar
                            </Button>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>


              {mensajeGestion &&
                normalizarEstado(incapacidadSeleccionada?.estado) === 'REGISTRADA' && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
                    {mensajeGestion}
                  </div>
                )}

              {errorCarga && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                  {errorCarga}
                </div>
              )}

              {!puedeGestionar && normalizarEstado(incapacidadSeleccionada.estado) === 'REGISTRADA' ? (
                <div className="rounded-2xl border bg-white p-5 text-sm text-gray-700">Incapacidad registrada, pendiente de gestión por Nómina.</div>
              ) : puedeGestionarIncapacidad ? (
                <div className="rounded-2xl border bg-white p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <h3 className="font-bold text-gray-800">
                        Gestión de Nómina
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        Revisa la información y los soportes antes de aprobar o rechazar la incapacidad.
                      </p>
                      {hayCambiosDatosIncapacidad ? <p role="status" className="mt-2 text-sm text-amber-800">Guarda los cambios para habilitar la aprobación.</p> : incapacidadSeleccionada.esProrroga && (!eventoValido || !continuidadConfirmada) ? <p role="status" className="mt-2 text-sm text-amber-800">Confirma la incapacidad anterior en Información de la prórroga para habilitar la aprobación.</p> : null}
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button
                        type="button"
                        onClick={aprobarIncapacidad}
                        disabled={ajustePendiente || procesandoGestion || cargandoDetalle || hayCambiosDatosIncapacidad || (incapacidadSeleccionada.esProrroga && (!eventoValido || !continuidadConfirmada))}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        {procesandoGestion ? (
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                        )}

                        Aprobar
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setMostrarRechazo(true);
                          setErrorCarga('');
                          setMensajeGestion('');
                        }}
                        disabled={procesandoGestion}
                        className="border-red-300 text-red-700 hover:bg-red-50"
                      >
                        <XCircle className="mr-2 h-4 w-4" />
                        Rechazar
                      </Button>
                    </div>
                  </div>

                  {mostrarRechazo && (
                    <div
                      ref={rechazoRef}
                      className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4"
                    >
                      <label className="text-sm font-bold text-red-800">
                        Motivo del rechazo
                      </label>

                      <p className="mt-1 text-xs text-red-700">
                        Este comentario es obligatorio y quedará asociado a la gestión de Nómina.
                      </p>

                      <textarea
                        ref={motivoRechazoRef}
                        value={motivoRechazo}
                        onChange={(e) =>
                          setMotivoRechazo(e.target.value)
                        }
                        maxLength={1000}
                        rows={4}
                        placeholder="Describe claramente el motivo por el cual se rechaza la incapacidad..."
                        className="mt-3 w-full resize-none rounded-xl border border-red-200 bg-white px-3 py-3 text-sm text-gray-800 outline-none focus:border-red-400"
                      />

                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setMostrarRechazo(false);
                            setMotivoRechazo('');
                            setErrorCarga('');
                          }}
                          disabled={procesandoGestion}
                        >
                          Cancelar
                        </Button>

                        <Button
                          type="button"
                          onClick={rechazarIncapacidad}
                          disabled={
                            procesandoGestion ||
                            motivoRechazo.trim().length < 3
                          }
                          className="bg-red-600 text-white hover:bg-red-700"
                        >
                          {procesandoGestion ? (
                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <XCircle className="mr-2 h-4 w-4" />
                          )}

                          Confirmar rechazo
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div
                    className={`rounded-2xl border p-5 ${
                      normalizarEstado(incapacidadSeleccionada.estado) === 'RECHAZADA'
                        ? 'border-red-200 bg-red-50'
                        : 'border-emerald-200 bg-emerald-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {normalizarEstado(incapacidadSeleccionada.estado) === 'RECHAZADA' ? (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      )}

                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-gray-800">
                          {normalizarEstado(incapacidadSeleccionada.estado) === 'RECHAZADA'
                            ? 'Incapacidad rechazada'
                            : 'Gestión de Nómina completada'}
                        </h3>

                        <p className="mt-1 text-sm text-gray-600">
                          {normalizarEstado(incapacidadSeleccionada.estado) === 'RECHAZADA'
                            ? 'La incapacidad requiere corrección por parte del trabajador.'
                            : puedeGestionar ? 'La gestión fue realizada correctamente. Continúe con la siguiente etapa del proceso.' : 'Consulta de la gestión realizada por Nómina.'}
                        </p>

                        <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                          <div>
                            <p className="font-semibold text-gray-500">
                              Estado
                            </p>

                            <span
                              className={`mt-1 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getEstadoBadge(
                                incapacidadSeleccionada.estado,
                              )}`}
                            >
                              {incapacidadSeleccionada.estado}
                            </span>
                          </div>

                          <div>
                            <p className="font-semibold text-gray-500">
                              Fecha de gestión
                            </p>

                            <p className="mt-1 text-gray-900">
                              {formatearFechaHoraColombia(
                                incapacidadSeleccionada.fechaGestionNomina,
                              )}
                            </p>
                          </div>

                          <div className="sm:col-span-2">
                            <p className="font-semibold text-gray-500">
                              Usuario que gestionó
                            </p>

                            <p className="mt-1 text-gray-900">
                              {incapacidadSeleccionada.usuarioGestionNomina ||
                                'Sin información'}
                            </p>
                          </div>

                          {incapacidadSeleccionada.observacionNomina && (
                            <div className="sm:col-span-2">
                              <p className="font-semibold text-gray-500">
                                Motivo / observación de Nómina
                              </p>

                              <p className="mt-1 whitespace-pre-wrap text-gray-900">
                                {incapacidadSeleccionada.observacionNomina}
                              </p>
                            </div>
                          )}
                        </div>
                        {puedeGestionar && ['SIN RECOBRO', 'SIN_RECOBRO'].includes(
                          normalizarEstado(incapacidadSeleccionada.estado),
                        ) && (
                          <div className="mt-4 flex justify-end border-t border-emerald-200 pt-4">
                            <Button
                              type="button"
                              onClick={abrirFormularioRadicacion}
                              disabled={procesandoGestion}
                              className="shrink-0 bg-blue-600 text-white hover:bg-blue-700"
                            >
                              {procesandoGestion ? (
                                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                              ) : (
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                              )}
                              Enviar a radicación
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {puedeGestionar && ['APROBADA', 'PENDIENTE RADICACION'].includes(
                    normalizarEstado(incapacidadSeleccionada.estado),
                  ) && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="font-bold text-gray-800">
                            Incapacidad aprobada
                          </h3>
                          <p className="mt-1 text-sm text-gray-600">
                            La incapacidad ya fue aprobada por Nómina. Selecciona si requiere radicación o si corresponde a sin recobro.
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          onClick={abrirFormularioRadicacion}
                          disabled={procesandoGestion}
                          className="shrink-0 bg-blue-600 text-white hover:bg-blue-700"
                        >
                          {procesandoGestion ? (
                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                          )}
                          Radicación de incapacidad
                        </Button>
                        <Button
                          type="button"
                          onClick={marcarSinRecobro}
                          disabled={procesandoGestion}
                          className="shrink-0 bg-amber-600 text-white hover:bg-amber-700"
                        >
                          {procesandoGestion ? (
                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                          )}
                          Sin recobro
                        </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {(puedeGestionar && mostrarRadicacion && ['APROBADA', 'PENDIENTE RADICACION', 'SIN RECOBRO', 'SIN_RECOBRO'].includes(normalizarEstado(incapacidadSeleccionada.estado))) && (
                    <div
                      ref={radicacionRef}
                      className="rounded-2xl border border-blue-200 bg-blue-50 p-5"
                    >
                      <h3 className="font-bold text-gray-800">
                        Radicación de la incapacidad
                      </h3>

                      <p className="mt-1 text-sm text-gray-600">
                        Registra la información de radicación para continuar con el flujo de Nómina.
                      </p>

                      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <label className="text-sm font-semibold text-gray-700">
                          Número de radicado
                          <Input
                            value={numeroRadicado}
                            onChange={(e) =>
                              setNumeroRadicado(e.target.value)
                            }
                            maxLength={100}
                            placeholder="Ej. RAD-2026-001234"
                            disabled={procesandoGestion}
                            className="mt-2 bg-white"
                          />
                        </label>

                        <label className="text-sm font-semibold text-gray-700">
                          Fecha de radicación
                          <Input
                            type="date"
                            value={fechaRadicacion}
                            onChange={(e) =>
                              setFechaRadicacion(e.target.value)
                            }
                            disabled={procesandoGestion}
                            className="mt-2 bg-white"
                          />
                        </label>
                      </div>

                      <div className="mt-5 flex justify-end">
                        <Button
                          type="button"
                          onClick={radicarIncapacidad}
                          disabled={
                            procesandoGestion ||
                            !numeroRadicado.trim() ||
                            !fechaRadicacion
                          }
                          className="w-full bg-blue-600 text-white hover:bg-blue-700 sm:w-auto"
                        >
                          {procesandoGestion ? (
                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                          )}
                          Guardar radicación
                        </Button>
                      </div>
                    </div>
                  )}

                  {normalizarEstado(
                    incapacidadSeleccionada.estado,
                  ) === 'RADICADO' && (
                    <div
                      ref={resultadoRadicacionRef}
                      className="rounded-2xl border border-blue-200 bg-blue-50 p-5"
                    >
                      <h3 className="font-bold text-gray-800">
                        Información de radicación
                      </h3>

                      <p className="mt-1 text-sm text-gray-600">
                        {puedeGestionar ? 'La incapacidad ya fue radicada. Registra el resultado informado por la entidad.' : 'La incapacidad ya fue radicada.'}
                      </p>

                      <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                        <div>
                          <p className="font-semibold text-gray-500">
                            Número de radicado
                          </p>
                          <p className="mt-1 font-medium text-gray-900">
                            {incapacidadSeleccionada.numeroRadicado ||
                              'Sin información'}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-gray-500">
                            Fecha de radicación
                          </p>
                          <p className="mt-1 font-medium text-gray-900">
                            {formatearFecha(
                              incapacidadSeleccionada.fechaRadicacion,
                            )}
                          </p>
                        </div>
                      </div>

{puedeGestionar && (
                      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setMostrarNegacion((actual) => !actual);
                            setErrorCarga('');
                            setMensajeGestion('');
                          }}
                          disabled={procesandoGestion}
                          className="border-red-300 text-red-700 hover:bg-red-50"
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Negado
                        </Button>

                        <Button
                          type="button"
                          onClick={() => { setMostrarPago(true); setErrorCarga(''); setMensajeGestion(''); }}
                          disabled={procesandoGestion}
                          className="bg-violet-600 text-white hover:bg-violet-700"
                        >
                          {procesandoGestion ? (
                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                          )}
                          Pagada
                        </Button>
                      </div>
)}


                    </div>
                  )}

                  {normalizarEstado(
                    incapacidadSeleccionada.estado,
                  ) === 'NEGADO' && (
                    <div
                      ref={resultadoFinalRef}
                      className="rounded-2xl border border-red-200 bg-red-50 p-5"
                    >
                      <h3 className="font-bold text-red-800">
                        Incapacidad negada
                      </h3>

                      <p className="mt-3 text-sm font-semibold text-red-700">
                        Causal de negación
                      </p>

                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-900">
                        {incapacidadSeleccionada.causalNegacion ||
                          'Sin información'}
                      </p>
                    </div>
                  )}

                  {puedeGestionar && normalizarEstado(incapacidadSeleccionada.estado) === 'EN PROCESO DE PAGO' && (
                    <Button onClick={() => { setMostrarPago(true); setErrorCarga(''); }} disabled={procesandoGestion}>Pagada</Button>
                  )}

                  {normalizarEstado(
                    incapacidadSeleccionada.estado,
                  ) === 'PAGADO' && (
                    <div
                      ref={resultadoFinalRef}
                      className="rounded-2xl border border-teal-200 bg-teal-50 p-5"
                    >
                      <h3 className="font-bold text-teal-800">
                        Incapacidad pagada
                      </h3>

                      <p className="mt-1 text-sm text-gray-600">
                        El pago de la incapacidad fue registrado correctamente.
                      </p>

                      <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
                        <div>
                          <p className="font-semibold text-gray-500">
                            Número de radicado
                          </p>
                          <p className="mt-1 font-medium text-gray-900">
                            {incapacidadSeleccionada.numeroRadicado ||
                              'Sin información'}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-gray-500">
                            Fecha de radicación
                          </p>
                          <p className="mt-1 font-medium text-gray-900">
                            {formatearFecha(
                              incapacidadSeleccionada.fechaRadicacion,
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-gray-500">
                            Valor pagado
                          </p>
                          <p className="mt-1 font-bold text-teal-800">
                            {formatearMonedaColombia(
                              incapacidadSeleccionada.valorPagado,
                            )}
                          </p>
                        </div>
                        <div><p className="font-semibold text-gray-500">Fecha de pago</p><p>{formatearFecha(incapacidadSeleccionada.fechaPago)}</p></div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}


      {puedeGestionar && incapacidadSeleccionada && mostrarNegacion && (
                        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"><div role="dialog" aria-modal="true" aria-label="Negación de incapacidad" className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
                          <h3 className="mb-3 font-bold">Negación de incapacidad</h3>
                          <label className="text-sm font-bold text-red-800">
                            Causal de negación
                          </label>

                          <p className="mt-1 text-xs text-red-700">
                            La causal es obligatoria para marcar la incapacidad como negada.
                          </p>

                          <textarea
                            value={causalNegacion}
                            onChange={(e) =>
                              setCausalNegacion(e.target.value)
                            }
                            maxLength={1000}
                            rows={4}
                            placeholder="Registra la causal de negación informada por la entidad..."
                            className="mt-3 w-full resize-none rounded-xl border border-red-200 bg-white px-3 py-3 text-sm text-gray-800 outline-none focus:border-red-400"
                          />

                          {errorCarga && <p className="mt-2 text-sm text-red-700">{errorCarga}</p>}
                          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                setMostrarNegacion(false);
                                setCausalNegacion('');
                                setErrorCarga('');
                              }}
                              disabled={procesandoGestion}
                            >
                              Cancelar
                            </Button>

                            <Button
                              type="button"
                              onClick={negarIncapacidad}
                              disabled={
                                procesandoGestion ||
                                causalNegacion.trim().length < 3
                              }
                              className="bg-red-600 text-white hover:bg-red-700"
                            >
                              {procesandoGestion ? (
                                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                              ) : (
                                <XCircle className="mr-2 h-4 w-4" />
                              )}
                              Confirmar negación
                            </Button>
                          </div>
                        </div></div>
                      )}
      {puedeGestionar && incapacidadSeleccionada && mostrarPago && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div role="dialog" aria-modal="true" aria-label="Pago de incapacidad" className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="mb-4 font-bold">Pago de incapacidad</h3>
            <p className="mb-3 text-sm">Radicado: {incapacidadSeleccionada.numeroRadicado} · {formatearFecha(incapacidadSeleccionada.fechaRadicacion)}</p>
            <label className="block text-sm font-semibold">Valor pagado
              <input className="mt-1 w-full rounded-xl border p-3" value={valorPagado} onChange={e => setValorPagado(e.target.value)} inputMode="decimal" placeholder="EJ. 350000" />
            </label>
            <label className="mt-4 block text-sm font-semibold">Fecha de pago
              <input type="date" className="mt-1 w-full rounded-xl border p-3" value={fechaPago} onChange={e => setFechaPago(e.target.value)} />
            </label>
            {errorCarga && <p className="mt-2 text-sm text-red-700">{errorCarga}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" disabled={procesandoGestion} onClick={() => { setMostrarPago(false); setValorPagado(''); setFechaPago(''); setErrorCarga(''); }}>Cancelar</Button>
              <Button disabled={procesandoGestion || !fechaPago || !valorPagado.trim()} onClick={registrarPago} className="bg-teal-600 text-white hover:bg-teal-700">Guardar pago</Button>
            </div>
          </div>
        </div>
      )}

      {cargandoDetalle &&
        !incapacidadSeleccionada && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/20">
            <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-xl">
              <RefreshCw className="h-5 w-5 animate-spin text-emerald-700" />

              <span className="text-sm font-semibold text-gray-700">
                Consultando detalle...
              </span>
            </div>
          </div>
        )}
    </div>
  );
};


export default NominaIncapacidadesView;
