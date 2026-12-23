import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle, Loader2 } from "lucide-react";
import { getAspirante, getAspirantePorCiclos } from "@/services/detalle_aspirante";
import { getAsignacionCargoCliente } from "@/services/asignacionCargoClienteServiceApi";
import entrevistaCandidatoService from "@/services/entrevistaCandidatoService";
import { GetObservacionesExperienciaLaboral } from "@/services/experiencia_laboral";
import { DescargarDocumentoPdf } from "@/services/descargarDocumento";
import { RegistrarDocumentosSeguridad, obtenerDocumentoSeguridadBase64PorVinculacion } from "@/services/documentosSeguridad";

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000/api";


// Documento 67: regenerar a partir de la entrevista guardada y de los mismos
// datos que usa Descargar entrevista. Nunca se guarda una nueva entrevista.
// Los catálogos son los mismos de AspiranteDetailModal para conservar el texto.
const EPS_ENTREVISTA_RQ = [
  { key: 1, value: 'ASOCIACION INDIGENA DEL CAUCA' },
  { key: 2, value: 'ASOCIACION MUTUAL LA ESPERANZA ASMET SALUD' },
  { key: 3, value: 'ASOCIACION MUTUAL SER EMPRESA SOLIDARIA DE SALUS ESS' },
  { key: 4, value: 'ASOCIACIÓN MUTUAL BARRIOS UNIDOS DE QUIBDÓ E.S.S' },
  { key: 5, value: 'CAPITAL SALUD' },
  { key: 6, value: 'CAPITAL SALUD S.A.S.' },
  { key: 7, value: 'CAPRESOCA E.P.S' },
  { key: 8, value: 'COMPARTA' },
  { key: 9, value: 'COOSALUD MOVILIDAD' },
  { key: 10, value: 'ECOOPSOS' },
  { key: 11, value: 'E. P. S. ALIANSALUD' },
  { key: 12, value: 'E. P. S. CAFESALUD' },
  { key: 13, value: 'E. P. S. CAJANAL' },
  { key: 14, value: 'E. P. S. CAPRECOM' },
  { key: 15, value: 'E. P. S. COMFENALCO ANTIOQUIA' },
  { key: 16, value: 'E. P. S. COMFENALCO VALLE' },
  { key: 17, value: 'E. P. S. COMPENSAR' },
  { key: 18, value: 'E. P. S. COOMEVA S. A.' },
  { key: 19, value: 'E. P. S. CRUZ BLANCA S. A.' },
  { key: 20, value: 'E. P. S. FAMISANAR L. T. D. A.' },
  { key: 21, value: 'E. P. S. FOSYGA' },
  { key: 22, value: 'E. P. S. GOLDEN GROUP S. A.' },
  { key: 23, value: 'E. P. S. HUMANA VIVIR' },
  { key: 24, value: 'E. P. S. INSTITUTO DE SEGUROS SOCIALES' },
  { key: 25, value: 'E. P. S. NUEVA E. P. S. S. A.' },
  { key: 26, value: 'E. P. S. RED SALUD' },
  { key: 27, value: 'E. P. S. SALUD COLPATRIA' },
  { key: 28, value: 'E. P. S. SALUD TOTAL' },
  { key: 29, value: 'E. P. S. SALUD VIDA' },
  { key: 30, value: 'E. P. S. SALUDCOOP' },
  { key: 31, value: 'E. P. S. SANITAS S. A.' },
  { key: 32, value: 'E. P. S. SERVICIO OCCIDENTAL DE SALUD S. O. S.' },
  { key: 33, value: 'E. P. S. SOL SALUD' },
  { key: 34, value: 'E. P. S. SURA' },
  { key: 35, value: 'EMSSANAR EPS' },
  { key: 36, value: 'EPS COMPARTA' },
  { key: 37, value: 'EPS MEDIMAS' },
  { key: 38, value: 'EPS MUTUAL SER' },
  { key: 39, value: 'EPS-S CONVIDA' },
  { key: 40, value: 'FUNDACIÓN SALUD MIA EPS' },
  { key: 41, value: 'NUEVA EPS S.A. MOVILIDAD' },
  { key: 42, value: 'SAVIA SALUD EPS' },
];

const NIVELES_ENTREVISTA_RQ = [
  { key: 1, value: 'SIN DEFINIR' },
  { key: 2, value: 'PRIMARIA' },
  { key: 3, value: 'SECUNDARIA' },
  { key: 4, value: 'BACHILLERATO' },
  { key: 5, value: 'TÉCNICO' },
  { key: 6, value: 'TECNOLÓGICO' },
  { key: 7, value: 'UNIVERSITARIO' },
  { key: 8, value: 'ESPECIALIZACIÓN' },
  { key: 9, value: 'DOCTORADO' },
];

const textoEntrevistaRQ = (valor) => String(valor ?? '').trim();
const mayusEntrevistaRQ = (valor) => textoEntrevistaRQ(valor).toUpperCase();

const confirmarCicloEntrevistaRQ = async (persona, rq) => {
  const respuesta = await getAspirantePorCiclos(persona);
  const datos = respuesta?.data;
  const actual = datos?.vinculacionActual;
  const rqActiva = datos?.empresaRequisicionActiva;
  if (!datos || Number(datos.persona?.IdRegistroPersonal) !== persona ||
      ![18, 19, 20, 21, 22, 26].includes(Number(datos.persona?.IdEstadoProceso)) ||
      Number(rqActiva?.IdRQOperaciones) !== Number(rq.IdRQOperaciones) ||
      Number(rqActiva?.IdEmpresaContratante) !== Number(rq.IdEmpresaContratante)) {
    throw new Error("No se pudo confirmar la RQ activa del candidato.");
  }
  const ciclo = Number(actual?.IdVinculacionLaboral);
  if (!Number.isSafeInteger(ciclo) || ciclo <= 0 ||
      Number(actual?.IdRegistroPersonal) !== persona ||
      actual?.EstadoVinculacion !== 'EN_PROCESO' ||
      Number(actual?.IdEmpresaContratante) !== Number(rq.IdEmpresaContratante)) {
    throw new Error("No se pudo confirmar un ciclo vigente de Selección para la entrevista.");
  }
  return { datos, ciclo };
};

const obtenerCargoEntrevistaRQ = async (persona, rq) => {
  const asignacion = await getAsignacionCargoCliente(persona);
  const cargo = mayusEntrevistaRQ(asignacion?.CargoNombre);
  if (Number(asignacion?.IdRegistroPersonal) !== persona ||
      Number(asignacion?.IdCargo) !== Number(rq.IdCargo) || !cargo) {
    throw new Error("El cargo de la requisición no coincide con la asignación guardada.");
  }
  return cargo;
};

const actualizarEntrevistaAdjuntaRQ = async (idPersona, rq, authToken) => {
  const persona = Number(idPersona);
  if (!Number.isSafeInteger(persona) || persona <= 0 ||
      !Number.isSafeInteger(Number(rq?.IdRQOperaciones)) ||
      Number(rq.IdRQOperaciones) <= 0 || ![1, 2].includes(Number(rq.IdEmpresaContratante)) ||
      !Number.isSafeInteger(Number(rq.IdCargo)) || Number(rq.IdCargo) <= 0) {
    throw new Error("No se pudo identificar la persona, la empresa o el cargo de la RQ.");
  }

  const { datos: ciclos, ciclo } = await confirmarCicloEntrevistaRQ(persona, rq);
  const consultaEntrevista = await entrevistaCandidatoService.listarPorRegistro(persona, ciclo);
  if (!Array.isArray(consultaEntrevista?.data)) {
    throw new Error("No se pudo consultar la entrevista guardada.");
  }
  const entrevistas = consultaEntrevista.data;
  // La vinculación a la RQ no obliga a que ya exista una entrevista.
  if (entrevistas.length === 0) return false;
  if (entrevistas.length !== 1 ||
      Number(entrevistas[0].IdRegistroPersonal ?? entrevistas[0].IdRegistroPerso) !== persona ||
      Number(entrevistas[0].IdVinculacionLaboral) !== ciclo) {
    throw new Error("No se encontró una única entrevista del ciclo actual.");
  }
  const entrevista = entrevistas[0];
  const idEntrevista = entrevista.IdEntrevista ?? entrevista.IdEntrevistaCandidato;
  if (!idEntrevista) throw new Error("La entrevista no tiene identificador.");

  const respuestaDocs = await obtenerDocumentoSeguridadBase64PorVinculacion(persona, ciclo);
  if (!Array.isArray(respuestaDocs?.data)) throw new Error("No se pudieron consultar los documentos del ciclo.");
  const docs = respuestaDocs.data.filter(d => Number(d.IdTipoDocumentacion) === 67);
  if (docs.length !== 1 || !docs[0].IdDocumento) {
    throw new Error("No se encontró un único PDF de entrevista ya adjunto en el ciclo actual.");
  }
  const original = docs[0];

  const [detalle, respuestaDS, cargo] = await Promise.all([
    getAspirante(persona),
    fetch(`${API_BASE_URL}/datos-seleccion/${persona}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    }),
    obtenerCargoEntrevistaRQ(persona, rq),
  ]);
  const fila = detalle?.data?.[0];
  if (!fila || Number(fila.IdRegistroPersonal) !== persona || !respuestaDS.ok) {
    throw new Error("No se pudieron consultar los datos guardados del candidato.");
  }
  const ds = await respuestaDS.json();
  if (Number(ds?.IdVinculacionLaboral) !== ciclo || !['5', '6'].includes(String(ds?.TipoCargo))) {
    throw new Error("Los datos de Selección no corresponden al ciclo actual.");
  }
  const da = fila.datos_adicionales?.[0] || {};
  const separar = ciclos.esReintegroActual || Number(ciclos.vinculacionActual?.NumeroCiclo) > 1 ||
    (ciclos.vinculacionesHistoricas || []).length > 0;
  const nucleo = separar ? ciclos.actual?.nucleoFamiliar : fila.nucleo_familiar;
  const experiencias = separar ? ciclos.actual?.experienciaLaboral : fila.experiencia_laboral;
  if (!Array.isArray(nucleo) || !Array.isArray(experiencias)) {
    throw new Error("No se encontraron los contextos familiares y laborales del proceso.");
  }
  const observacionNucleo = textoEntrevistaRQ(nucleo[0]?.Observaciones ||
    nucleo[0]?.observaciones?.Observaciones || nucleo[0]?.observaciones);
  const contextoAcademico = textoEntrevistaRQ(entrevista.ContextoAcademicoSeleccion);
  const contextoLaboral = textoEntrevistaRQ(entrevista.ContextoLaboralSeleccion);
  if (!observacionNucleo || !contextoAcademico || !contextoLaboral) {
    throw new Error("Faltan contextos guardados de la entrevista. Se conservó el PDF anterior.");
  }

  const partes = [];
  for (let i = 0; i < experiencias.length; i += 1) {
    const exp = experiencias[i];
    const empresa = textoEntrevistaRQ(exp.Compania || exp.compania || exp.Compañia || exp.compañia);
    const funciones = textoEntrevistaRQ(exp.Funciones || exp.funciones);
    let observacion = "";
    const idExp = exp.IdExperienciaLaboral || exp.id;
    if (idExp && !contextoLaboral) {
      const res = await GetObservacionesExperienciaLaboral(idExp);
      if (!res.ok) throw new Error("No se pudieron consultar las observaciones de experiencia laboral.");
      const val = await res.json();
      observacion = textoEntrevistaRQ(val?.Observaciones || val?.observaciones);
    }
    if (empresa || funciones || observacion) partes.push([
      empresa ? `${i + 1}. ${empresa}` : `${i + 1}. EXPERIENCIA LABORAL`,
      `FUNCIONES: ${funciones || 'NO REGISTRA'}`,
      ...(observacion ? [`OBSERVACIONES EXPERIENCIA LABORAL: ${observacion}`] : []),
    ].join('<br>'));
  }
  if (contextoLaboral) partes.push(`CONCEPTO FINAL DE LAS REFERENCIAS:<br>${contextoLaboral}`);

  const nacimiento = new Date(fila.FechaNacimiento);
  const hoy = new Date();
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const mes = hoy.getMonth() - nacimiento.getMonth();
  if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) edad -= 1;
  const nivel = fila.IdNivelEducativo || fila.IdNivelEducativoFormacion || fila.IdNivelEducativoSeleccion || '';
  const nivelTexto = NIVELES_ENTREVISTA_RQ.find(n => String(n.key) === String(nivel))?.value ||
    fila.nivel_educativo?.Descripcion || '';
  const fecha = entrevista.FechaActualizacion || entrevista.fechaActualizacion ||
    entrevista.FechaCreacion || entrevista.fechaCreacion;
  if (!fecha) throw new Error("No se encontró la fecha original de la entrevista.");

  const campos = {
    NOMBRES: mayusEntrevistaRQ(`${fila.Nombres || ''} ${fila.Apellidos || ''}`),
    DOCUMENTO: fila.NumeroIdentificacion || '',
    BARRIO: mayusEntrevistaRQ(da.Barrio),
    LOCALIDAD: da.localidad?.Nombre || '',
    CARGO: cargo,
    NUCLEO_FAMILIAR: mayusEntrevistaRQ(observacionNucleo),
    HIJOS: String(fila.TieneHijos === false ? 0 : (fila.CuantosHijos ?? '')),
    EDAD: Number.isFinite(edad) ? edad : '',
    ESTADO_CIVIL: fila.tipo_estado_civil?.Descripcion || '',
    ESTUDIA: fila.EstudiaActualmente || '',
    CELULAR: fila.Celular || '',
    EVALUADOR: mayusEntrevistaRQ(entrevista.EntrevistadorPor),
    ASPECTOS_ACADEMICOS: [mayusEntrevistaRQ(nivelTexto), contextoAcademico].filter(Boolean).join('<br>'),
    EXPERIENCIA: mayusEntrevistaRQ(partes.join('<br><br>')),
    HA_TRABAJADO_EN_ALP: ds.HaTrabajadoAntesEnLaEmpresa === true ? 'SI' :
      ds.HaTrabajadoAntesEnLaEmpresa === false ? 'NO' : (ds.HaTrabajadoAntesEnLaEmpresa || ''),
    VALIDACION_AM: mayusEntrevistaRQ(ds.AntecedentesMedicos),
    EPS: EPS_ENTREVISTA_RQ.find(e => String(e.key) === String(fila.IdTipoEps))?.value || '',
    FORTALEZAS: mayusEntrevistaRQ(entrevista.Fortalezas),
    AREAS_DE_MEJORA: mayusEntrevistaRQ(entrevista.AreasDeMejora),
    PRUEBA_FISICA: mayusEntrevistaRQ(entrevista.ConceptoFinalPruebaFisica),
    CONCEPTO_FINAL: mayusEntrevistaRQ(entrevista.ConceptoFinalSeleccion || entrevista.ConceptoFinalS),
    OBSERVACIONES: mayusEntrevistaRQ(entrevista.ObservacionesFinales),
    FECHA_ULTIMO_GUARDADO: String(fecha),
  };

  const respuestaPdf = await DescargarDocumentoPdf(campos, 'entrevista', ciclo, {
    IdRegistroPersonal: persona,
    IdEmpresaContratante: Number(rq.IdEmpresaContratante),
  });
  if (typeof respuestaPdf?.ok === 'boolean' && !respuestaPdf.ok) {
    throw new Error("No se pudo generar el PDF actualizado de la entrevista.");
  }
  const pdfData = typeof respuestaPdf?.json === 'function' ? await respuestaPdf.json() : (respuestaPdf?.data || respuestaPdf);
  const pdf = String(pdfData?.pdf_base64 || '').replace(/^data:[^,]*;base64,/i, '').replace(/\s/g, '');
  if (!pdf.startsWith('JVBERi0')) throw new Error("El generador no devolvió un PDF válido.");

  // Volver a comprobar RQ/ciclo/cargo/entrevista/documento antes de reemplazar.
  const verificacion = await confirmarCicloEntrevistaRQ(persona, rq);
  if (verificacion.ciclo !== ciclo || await obtenerCargoEntrevistaRQ(persona, rq) !== cargo) {
    throw new Error("La asignación cambió mientras se generaba el PDF.");
  }
  const entrevistasFinal = (await entrevistaCandidatoService.listarPorRegistro(persona, ciclo))?.data;
  const ultima = entrevistasFinal?.[0];
  const fechaFinal = ultima?.FechaActualizacion || ultima?.fechaActualizacion || ultima?.FechaCreacion || ultima?.fechaCreacion;
  const docsFinal = (await obtenerDocumentoSeguridadBase64PorVinculacion(persona, ciclo))?.data;
  const docFinal = Array.isArray(docsFinal) ? docsFinal.filter(d => Number(d.IdTipoDocumentacion) === 67) : [];
  const contenidoOriginal = original.DocumentoBase64 ?? original.DocumentoCargado;
  const contenidoFinal = docFinal[0]?.DocumentoBase64 ?? docFinal[0]?.DocumentoCargado;
  if (contenidoOriginal != null && contenidoFinal != null && contenidoOriginal !== contenidoFinal) {
    throw new Error("El PDF almacenado cambió durante la actualización.");
  }
  if (!Array.isArray(entrevistasFinal) || entrevistasFinal.length !== 1 ||
      String(ultima?.IdEntrevista ?? ultima?.IdEntrevistaCandidato) !== String(idEntrevista) ||
      String(fechaFinal) !== String(fecha) ||
      docFinal.length !== 1 || String(docFinal[0].IdDocumento) !== String(original.IdDocumento)) {
    throw new Error("El documento o la entrevista cambió durante la actualización.");
  }

  const upload = await RegistrarDocumentosSeguridad({
    idRegistroPersonal: persona,
    idVinculacionLaboral: ciclo,
    documentos_seguridad: [{
      IdTipoDocumentacion: 67,
      Nombre: original.Nombre || `Entrevista_Seleccion_${persona}.pdf`,
      Formato: 'application/pdf',
      DocumentoCargado: `data:application/pdf;base64,${pdf}`,
    }],
  });
  if (!upload?.ok) {
    const cuerpo = await upload?.json().catch(() => ({}));
    throw new Error(typeof cuerpo?.detail === 'string' ? cuerpo.detail : "No se pudo actualizar el documento 67.");
  }
  const resultado = await upload.json();
  if (!resultado?.ok || Number(resultado.IdRegistroPersonal) !== persona ||
      Number(resultado.IdVinculacionLaboral) !== ciclo) {
    throw new Error("No se pudo confirmar el guardado del documento 67.");
  }
  return true;
};

const ESTADOS = [
  { id: "ABIERTO", label: "Abiertos" },
  { id: "EN_PROCESO", label: "En proceso" },
  { id: "CERRADO", label: "Cerrados" },
  { id: "CANCELADO", label: "Canceladas por Operaciones" },
];

const textoSeguro = (valor, fallback = "No registrado") => {
  if (valor === null || valor === undefined) return fallback;
  const texto = String(valor).trim();
  return texto || fallback;
};

const formatearFecha = (valor) => {
  if (!valor) return "No registrada";
  const texto = String(valor);
  const fechaBase = texto.includes("T") ? texto.split("T")[0] : texto.slice(0, 10);
  const partes = fechaBase.split("-");
  if (partes.length !== 3) return textoSeguro(valor);
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
};

const formatearFechaHora = (valor) => {
  if (!valor) return "No registrada";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return textoSeguro(valor);
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(fecha);
};

const esCancelada = (rq) => [rq?.EstadoBandeja, rq?.EstadoRQ].some(
  (estado) => String(estado || "").toUpperCase() === "CANCELADO"
);
const estadoBandeja = (rq) => esCancelada(rq) ? "CANCELADO" : String(rq.EstadoBandeja || "").toUpperCase();
const formatearFechaAuditoria = (valor) => {
  if (!valor) return "No registrada";
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? textoSeguro(valor) : new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short", timeStyle: "medium", timeZone: "America/Bogota"
  }).format(fecha);
};

const normalizarBusqueda = (valor) =>
  String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

// Empresa contratante de la requisición (independiente del cliente o sede).
const empresaContratanteRQ = (rq) => {
  const nombre = String(rq?.NombreEmpresaContratante || "").trim();
  const codigo = String(rq?.CodigoEmpresaContratante || "").trim();
  const id = Number(rq?.IdEmpresaContratante);
  if (nombre) return codigo && !nombre.toUpperCase().includes(codigo.toUpperCase())
    ? `${codigo} — ${nombre}` : nombre;
  if (codigo) return codigo;
  if (id === 1) return "ALP — Aseos La Perfección";
  if (id === 2) return "MI — Mantener Ingeniería";
  return "No registrada";
};

const etiquetaTipoRQ = (tipoRQ) =>
  String(tipoRQ || "").toUpperCase() === "PERSONAL_NUEVO"
    ? "Personal nuevo"
    : "Reemplazo";

const claseTipoRQ = (tipoRQ) =>
  String(tipoRQ || "").toUpperCase() === "REEMPLAZO"
    ? "border-amber-200 bg-amber-50 text-amber-800"
    : "border-emerald-200 bg-emerald-50 text-emerald-800";

const claseKpi = (kpi) => {
  const valor = String(kpi || "").toUpperCase();
  if (valor === "CUMPLE" || valor === "EN TIEMPO") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
  if (valor === "CANCELADA") {
    return "border-slate-200 bg-slate-100 text-slate-700";
  }
  if (valor === "NO CUMPLE") {
    return "border-red-200 bg-red-50 text-red-800";
  }
  return "border-slate-200 bg-white text-slate-600";
};

const mensajeErrorApi = async (response, fallback) => {
  let data = null;
  try {
    data = await response.json();
  } catch (_) {
    data = null;
  }
  if (response.status === 401) {
    return "La sesión no está autenticada o el token expiró. Inicia sesión nuevamente.";
  }
  if (response.status === 403) {
    return "Tu usuario no tiene permisos para gestionar las RQ de Selección.";
  }
  return data?.detail || data?.message || fallback;
};

const ESTADOS_GESTIONABLES_SELECCION = new Set([18, 19, 20, 21, 22, 26]);
const LIMITE_CANDIDATOS_RQ = 30;

const mensajeDisponibilidadRQ = (motivo, esSugerencia) => {
  switch (motivo) {
    case "SIN_PERFIL":
      return "Esta RQ no tiene perfil asignado. Puedes buscar por nombre o documento.";
    case "SIN_EMPRESA":
      return "La RQ debe tener una empresa contratante activa.";
    case "SIN_CUPOS":
      return "La RQ no tiene cupos activos disponibles.";
    case "RQ_NO_GESTIONABLE":
      return "Esta RQ ya no permite vincular candidatos.";
    case "BUSQUEDA_CORTA":
      return "Escribe al menos dos caracteres para buscar.";
    default:
      return esSugerencia
        ? "No hay candidatos disponibles asignados al perfil solicitado. Puedes buscar manualmente por nombre o documento."
        : "No se encontraron candidatos disponibles con esa búsqueda.";
  }
};

const SeleccionRQView = () => {
  const [rqs, setRqs] = useState([]);
  const [tipificaciones, setTipificaciones] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [pestanaActiva, setPestanaActiva] = useState("ABIERTO");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [rqExpandida, setRqExpandida] = useState(null);
  const [guardando, setGuardando] = useState(null);
  const [busquedaCandidatoPorRq, setBusquedaCandidatoPorRq] = useState({});
  const [candidatoSeleccionadoPorRq, setCandidatoSeleccionadoPorRq] = useState({});
  const [salarioPorRq, setSalarioPorRq] = useState({});
  const [consultaCandidatos, setConsultaCandidatos] = useState(null);
  const [paginaCandidatosPorRq, setPaginaCandidatosPorRq] = useState({});
  const [revisionCandidatos, setRevisionCandidatos] = useState(0);
  const [modalCandidatoVinculado, setModalCandidatoVinculado] = useState(null);
  const [confirmacionAvance, setConfirmacionAvance] = useState(null);
  const [alertaAvance, setAlertaAvance] = useState(null);
  const [descargandoExcel, setDescargandoExcel] = useState(false);
  const [fechaInicioContratados, setFechaInicioContratados] = useState("");
  const [fechaFinContratados, setFechaFinContratados] = useState("");
  const [descargandoContratados, setDescargandoContratados] = useState(false);

  const token = () => localStorage.getItem("token");

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setError("");
    setMensaje("");

    try {
      const authToken = token();
      if (!authToken) {
        throw new Error("No se encontró una sesión válida. Inicia sesión nuevamente.");
      }

      const headers = {
        Accept: "application/json",
        Authorization: `Bearer ${authToken}`,
      };

      const [responseRq, responseTipificaciones] = await Promise.all([
        fetch(`${API_BASE_URL}/seleccion/rq`, { method: "GET", headers }),
        fetch(`${API_BASE_URL}/seleccion/rq/catalogos/tipificaciones`, {
          method: "GET",
          headers,
        }),
      ]);

      if (!responseRq.ok) {
        throw new Error(
          await mensajeErrorApi(
            responseRq,
            "No fue posible consultar las RQ de Selección."
          )
        );
      }

      if (!responseTipificaciones.ok) {
        throw new Error(
          await mensajeErrorApi(
            responseTipificaciones,
            "No fue posible consultar las tipificaciones de Selección."
          )
        );
      }

      const dataRq = await responseRq.json();
      const dataTipificaciones = await responseTipificaciones.json();

      if (!dataRq?.success) {
        throw new Error(dataRq?.message || "La consulta de RQ no respondió correctamente.");
      }

      setRqs(Array.isArray(dataRq.data) ? dataRq.data : []);
      setTipificaciones(
        Array.isArray(dataTipificaciones?.data) ? dataTipificaciones.data : []
      );
    } catch (err) {
      console.error("Error cargando RQ de Selección:", err);
      setRqs([]);
      setTipificaciones([]);
      setError(err?.message || "Ocurrió un error consultando las RQ de Selección.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const resumen = useMemo(
    () => ({
      ABIERTO: rqs.filter((rq) => estadoBandeja(rq) === "ABIERTO").length,
      EN_PROCESO: rqs.filter((rq) => estadoBandeja(rq) === "EN_PROCESO").length,
      CERRADO: rqs.filter((rq) => estadoBandeja(rq) === "CERRADO").length,
      CANCELADO: rqs.filter(esCancelada).length,
    }),
    [rqs]
  );

  const rqsFiltradas = useMemo(() => {
    const termino = normalizarBusqueda(busqueda);

    return rqs.filter((rq) => {
      if (estadoBandeja(rq) !== pestanaActiva) {
        return false;
      }

      if (!termino) return true;

      const candidatos = Array.isArray(rq.Candidatos) ? rq.Candidatos : [];
      const contenido = normalizarBusqueda(
        [
          rq.CodigoRQ,
          rq.IdRQOperaciones,
          rq.IdRetiroLaboral,
          rq.ConsecutivoRQ,
          rq.NombreUsuarioCancelacion,
          rq.UsuarioCancelacion,
          rq.MotivoCancelacion,
          rq.TipoRQ,
          rq.NumeroIdentificacion,
          rq.NombreCompleto,
          rq.NombreCliente,
          rq.NombreEmpresaContratante,
          rq.CodigoEmpresaContratante,
          rq.NombreCargo,
          rq.NombreLider,
          rq.CodigoPerfil,
          rq.DescripcionPerfil,
          rq.Ciudad,
          rq.Turno,
          rq.MotivoVacante,
          rq.TipificacionSeleccion,
          rq.Observacion,
          rq.ObservacionCliente,
          ...candidatos.flatMap((c) => [
            c.NumeroIdentificacion,
            c.NombreCompleto,
            c.EstadoProceso,
            c.KPI,
          ]),
        ].join(" ")
      );

      return contenido.includes(termino);
    });
  }, [rqs, busqueda, pestanaActiva]);

  const actualizarRqLocal = (rqActualizada) => {
    if (!rqActualizada?.IdRQOperaciones) return;
    setRqs((actuales) =>
      actuales.map((rq) =>
        rq.IdRQOperaciones === rqActualizada.IdRQOperaciones ? rqActualizada : rq
      )
    );
  };

  const ejecutarAccion = async (idRq, accion, mensajeExito, alFallar, alConfirmar) => {
    if (rqs.some((rq) => String(rq.IdRQOperaciones) === String(idRq) && esCancelada(rq))) {
      setError("La RQ está cancelada y solo permite consulta.");
      return false;
    }
    setGuardando(idRq);
    setError("");
    setMensaje("");

    try {
      const response = await accion();
      if (!response.ok) {
        throw new Error(
          await mensajeErrorApi(response, "No fue posible completar la operación.")
        );
      }

      const data = await response.json();
      if (!data?.success) {
        throw new Error(data?.message || "La operación no respondió correctamente.");
      }

      actualizarRqLocal(data.data);
      if (typeof alConfirmar === "function") await alConfirmar(data.data);
      setMensaje(mensajeExito || data.message || "Operación realizada correctamente.");
      return true;
    } catch (err) {
      console.error("Error gestionando RQ de Selección:", err);
      const detalle = err?.message || "No fue posible completar la operación.";
      if (typeof alFallar === "function") alFallar(detalle);
      else setError(detalle);
      return false;
    } finally {
      setGuardando(null);
    }
  };

  const actualizarTipificacion = async (idRq, idTipificacion) => {
    if (!idTipificacion) return;

    const formData = new FormData();
    formData.append("id_tipificacion_rq_seleccion", idTipificacion);

    await ejecutarAccion(
      idRq,
      () =>
        fetch(`${API_BASE_URL}/seleccion/rq/${idRq}/tipificacion`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token()}` },
          body: formData,
        }),
      "Tipificación actualizada correctamente."
    );
  };

  const vincularCandidato = async (idRq) => {
    const candidato = candidatoSeleccionadoPorRq[idRq];
    const idRegistroPersonal = obtenerIdRegistroPersonal(candidato);

    if (!idRegistroPersonal) {
      setError("Busca y selecciona un candidato antes de vincularlo a la RQ.");
      return;
    }

    const salarioTexto = String(salarioPorRq[idRq] ?? "").trim();
    const salarioNormalizado = salarioTexto.replace(/[^0-9.,]/g, "").replace(/\./g, "").replace(",", ".");
    const salario = Number(salarioNormalizado);

    if (
      !salarioTexto ||
      !/^\d{1,7}$/.test(salarioTexto) ||
      !Number.isFinite(salario) ||
      salario <= 0
    ) {
      setError("Ingresa un salario válido de máximo 7 dígitos y solo números.");
      return;
    }

    const formData = new FormData();
    formData.append("id_registro_personal", String(idRegistroPersonal));
    formData.append("salario", salario.toFixed(2));

    let estadoEntrevista = null;
    let errorEntrevista = "";
    const ok = await ejecutarAccion(
      idRq,
      () =>
        fetch(`${API_BASE_URL}/seleccion/rq/${idRq}/candidatos`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token()}` },
          body: formData,
        }),
      "Candidato vinculado a la RQ correctamente.",
      undefined,
      async (rqActualizada) => {
        // La asociación ya fue confirmada por el servidor. Un fallo del PDF
        // no revierte la RQ ni obliga a volver a vincular al aspirante.
        try {
          estadoEntrevista = await actualizarEntrevistaAdjuntaRQ(idRegistroPersonal, rqActualizada, token());
        } catch (err) {
          console.error("RQ vinculada; actualización de entrevista pendiente:", err);
          errorEntrevista = err?.message || "No fue posible confirmar el PDF actualizado.";
        }
      }
    );

    if (ok) {
      setModalCandidatoVinculado({
        idRq,
        codigoRq:
          rqs.find((rq) => rq.IdRQOperaciones === idRq)?.CodigoRQ || `RQ #${idRq}`,
        nombre: obtenerNombreCompletoAspirante(candidato),
        documento: obtenerDocumentoAspirante(candidato),
        salario,
        estadoEntrevista,
        errorEntrevista,
      });
      setBusquedaCandidatoPorRq((actual) => ({ ...actual, [idRq]: "" }));
      setCandidatoSeleccionadoPorRq((actual) => {
        const copia = { ...actual };
        delete copia[idRq];
        return copia;
      });
      setSalarioPorRq((actual) => {
        const copia = { ...actual };
        delete copia[idRq];
        return copia;
      });
    }
  };

  const sincronizarRq = async (idRq) => {
    await ejecutarAccion(
      idRq,
      () =>
        fetch(`${API_BASE_URL}/seleccion/rq/${idRq}/sincronizar`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token()}`,
          },
        }),
      "RQ sincronizada con la cobertura real."
    );
  };

  const inactivarCandidato = async (idRq, idRegistroPersonal) => {
    await ejecutarAccion(
      idRq,
      () =>
        fetch(
          `${API_BASE_URL}/seleccion/rq/${idRq}/candidatos/${idRegistroPersonal}/inactivar`,
          {
            method: "PUT",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token()}`,
            },
          }
        ),
      "Candidato inactivado sin perder la trazabilidad."
    );
  };

  const avanzarAContratacion = async () => {
    if (!confirmacionAvance) return;
    const { idRq, idRegistroPersonal } = confirmacionAvance;
    const ok = await ejecutarAccion(
      idRq,
      () =>
        fetch(
          `${API_BASE_URL}/seleccion/rq/${idRq}/candidatos/${idRegistroPersonal}/avanzar-contratacion`,
          {
            method: "POST",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token()}`,
            },
          }
        ),
      "Candidato enviado a Contratación (estado 24) correctamente.",
      (detalle) => {
        setConfirmacionAvance(null);
        setAlertaAvance(detalle);
      }
    );
    if (ok) setConfirmacionAvance(null);
  };

  const toggleDetalle = (idRq) => {
    setRqExpandida((actual) => (actual === idRq ? null : idRq));
  };

  const obtenerIdRegistroPersonal = (aspirante) =>
    aspirante?.IdRegistroPersonal ??
    aspirante?.idRegistroPersonal ??
    aspirante?.id_registro_personal ??
    aspirante?.id ??
    null;

  const obtenerNombresAspirante = (aspirante) =>
    textoSeguro(aspirante?.Nombres ?? aspirante?.nombres ?? aspirante?.Nombre ?? aspirante?.nombre, "");

  const obtenerApellidosAspirante = (aspirante) =>
    textoSeguro(aspirante?.Apellidos ?? aspirante?.apellidos ?? aspirante?.Apellido ?? aspirante?.apellido, "");

  const obtenerNombreCompletoAspirante = (aspirante) =>
    `${obtenerNombresAspirante(aspirante)} ${obtenerApellidosAspirante(aspirante)}`.trim() || "Sin nombre";

  const obtenerDocumentoAspirante = (aspirante) =>
    textoSeguro(aspirante?.NumeroIdentificacion ?? aspirante?.numeroIdentificacion ?? aspirante?.cedula ?? aspirante?.Cedula, "Sin identificación");

  const obtenerCargoAspirante = (aspirante) =>
    textoSeguro(aspirante?.NombreCargo ?? aspirante?.nombreCargo ?? aspirante?.cargo ?? aspirante?.Cargo, "Cargo no registrado");

  const obtenerEstadoAspirante = (aspirante) =>
    textoSeguro(aspirante?.EstadoProceso ?? aspirante?.estadoProceso ?? aspirante?.estado ?? aspirante?.Estado, "Estado no registrado");

  // Una sola consulta visible, ligada a la RQ expandida y a la búsqueda actual.
  // Vacío = recomendaciones automáticas; al escribir = búsqueda manual.
  const rqConsulta = rqsFiltradas.find((rq) => rq.IdRQOperaciones === rqExpandida);
  const terminoConsulta = String(busquedaCandidatoPorRq[rqExpandida] || "").trim();
  const seleccionadoConsulta = Boolean(candidatoSeleccionadoPorRq[rqExpandida]);
  const paginaConsulta = paginaCandidatosPorRq[rqExpandida] || 0;
  const activosConsulta = (Array.isArray(rqConsulta?.Candidatos) ? rqConsulta.Candidatos : [])
    .filter((candidato) => candidato.ActivoVinculacion).length;
  const puedeConsultarCandidatos = Boolean(
    rqConsulta && !esCancelada(rqConsulta) &&
    ["ABIERTO", "EN_PROCESO"].includes(pestanaActiva) &&
    activosConsulta < Number(rqConsulta.CantidadSolicitada || 1) &&
    !seleccionadoConsulta && terminoConsulta.length !== 1
  );
  const claveConsulta = JSON.stringify([
    rqExpandida, rqConsulta?.IdPerfilRQ, rqConsulta?.IdTipificacionRQSeleccion,
    rqConsulta?.FechaActualizacion, activosConsulta, terminoConsulta,
    paginaConsulta, revisionCandidatos,
  ]);

  useEffect(() => {
    if (!puedeConsultarCandidatos) {
      setConsultaCandidatos(null);
      return undefined;
    }

    const idRq = rqExpandida;
    const controlador = new AbortController();
    setConsultaCandidatos({ clave: claveConsulta, cargando: true, data: [] });

    const temporizador = window.setTimeout(async () => {
      try {
        const authToken = token();
        if (!authToken) throw new Error("No se encontró una sesión válida.");

        const parametros = new URLSearchParams({
          search: terminoConsulta,
          solo_perfil: terminoConsulta ? "false" : "true",
          limit: String(LIMITE_CANDIDATOS_RQ),
          offset: String(paginaConsulta * LIMITE_CANDIDATOS_RQ),
        });
        const response = await fetch(
          `${API_BASE_URL}/seleccion/rq/${idRq}/candidatos-disponibles?${parametros.toString()}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${authToken}`,
            },
            signal: controlador.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            await mensajeErrorApi(response, "No fue posible consultar candidatos disponibles para la RQ.")
          );
        }
        const resultado = await response.json();
        if (!Array.isArray(resultado?.data) || String(resultado.IdRQOperaciones) !== String(idRq)) {
          throw new Error("La consulta de candidatos no devolvió una respuesta válida para esta RQ.");
        }
        const vistos = new Set();
        const lista = resultado.data.filter((aspirante) => {
          const id = obtenerIdRegistroPersonal(aspirante);
          const estado = Number(aspirante?.IdEstadoProceso ?? 0);
          if (!id || vistos.has(String(id)) || !ESTADOS_GESTIONABLES_SELECCION.has(estado)) return false;
          if (!terminoConsulta && aspirante?.PerfilCompatible !== true) return false;
          vistos.add(String(id));
          return true;
        });
        if (!controlador.signal.aborted) {
          setConsultaCandidatos({
            clave: claveConsulta,
            cargando: false,
            data: lista,
            motivo: resultado.motivo || null,
            hasMore: resultado.has_more === true,
          });
        }
      } catch (err) {
        if (!controlador.signal.aborted && err?.name !== "AbortError") {
          console.error("Error consultando candidatos para RQ:", err);
          setConsultaCandidatos({
            clave: claveConsulta,
            cargando: false,
            data: [],
            error: err?.message || "No fue posible consultar candidatos.",
          });
        }
      }
    }, terminoConsulta ? 350 : 0);

    return () => {
      window.clearTimeout(temporizador);
      controlador.abort();
    };
  }, [puedeConsultarCandidatos, claveConsulta, rqConsulta, rqExpandida, terminoConsulta, paginaConsulta]);

  const resultadoConsultaActual = consultaCandidatos?.clave === claveConsulta
    ? consultaCandidatos : null;

  const cambiarPaginaCandidatos = (idRq, pagina) => {
    setPaginaCandidatosPorRq((actual) => ({ ...actual, [idRq]: Math.max(0, pagina) }));
  };

  const seleccionarCandidato = (idRq, aspirante) => {
    const idRegistro = obtenerIdRegistroPersonal(aspirante);
    if (!idRegistro) {
      setError(
        "El aspirante seleccionado no tiene IdRegistroPersonal disponible y no puede vincularse."
      );
      return;
    }

    setError("");
    setCandidatoSeleccionadoPorRq((actual) => ({
      ...actual,
      [idRq]: { ...aspirante, IdRegistroPersonal: idRegistro },
    }));
    setBusquedaCandidatoPorRq((actual) => ({
      ...actual,
      [idRq]: obtenerNombreCompletoAspirante(aspirante),
    }));
    cambiarPaginaCandidatos(idRq, 0);
  };

  const descargarExcelContratados = async () => {
    setError("");
    setMensaje("");

    if (!fechaInicioContratados || !fechaFinContratados) {
      setError("Selecciona la fecha de inicio y la fecha final para descargar los contratados.");
      return;
    }

    if (fechaFinContratados < fechaInicioContratados) {
      setError("La fecha final no puede ser anterior a la fecha de inicio.");
      return;
    }

    setDescargandoContratados(true);

    try {
      const authToken = token();
      if (!authToken) {
        throw new Error("No se encontró una sesión válida. Inicia sesión nuevamente.");
      }

      const parametros = new URLSearchParams({
        fecha_inicio: fechaInicioContratados,
        fecha_fin: fechaFinContratados,
      });

      const response = await fetch(
        `${API_BASE_URL}/seleccion/rq/exportar/contratados?${parametros.toString()}`,
        {
          method: "GET",
          headers: {
            Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          await mensajeErrorApi(
            response,
            "No fue posible generar el Excel de personal contratado."
          )
        );
      }

      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const match =
        disposition.match(/filename\*=UTF-8''([^;]+)/i) ||
        disposition.match(/filename="?([^";]+)"?/i);

      const nombreArchivo = match?.[1]
        ? decodeURIComponent(match[1].trim())
        : `Contratados_RQ_${fechaInicioContratados}_${fechaFinContratados}.xlsx`;

      const urlDescarga = window.URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = urlDescarga;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.URL.revokeObjectURL(urlDescarga);

      setMensaje(
        `Excel de personal contratado descargado correctamente (${formatearFecha(
          fechaInicioContratados
        )} al ${formatearFecha(fechaFinContratados)}).`
      );
    } catch (err) {
      console.error("Error descargando Excel de contratados por RQ:", err);
      setError(err?.message || "No fue posible descargar el Excel de personal contratado.");
    } finally {
      setDescargandoContratados(false);
    }
  };

  const descargarExcel = async () => {
    setDescargandoExcel(true);
    setError("");
    setMensaje("");

    try {
      const authToken = token();
      if (!authToken) {
        throw new Error("No se encontró una sesión válida. Inicia sesión nuevamente.");
      }

      const response = await fetch(`${API_BASE_URL}/seleccion/rq/exportar/excel`, {
        method: "GET",
        headers: {
          Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(
          await mensajeErrorApi(
            response,
            "No fue posible generar el Excel de requisiciones."
          )
        );
      }

      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const match =
        disposition.match(/filename\\*=UTF-8''([^;]+)/i) ||
        disposition.match(/filename="?([^";]+)"?/i);

      const nombreArchivo = match?.[1]
        ? decodeURIComponent(match[1].trim())
        : `RQ_Seleccion_${new Date().toISOString().slice(0, 10)}.xlsx`;

      const urlDescarga = window.URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = urlDescarga;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.URL.revokeObjectURL(urlDescarga);

      setMensaje("Excel de requisiciones descargado correctamente.");
    } catch (err) {
      console.error("Error descargando Excel de RQ:", err);
      setError(err?.message || "No fue posible descargar el Excel de requisiciones.");
    } finally {
      setDescargandoExcel(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 p-3 sm:p-4 md:p-6">
      <div className="mx-auto w-full max-w-[1500px] space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 text-sm font-semibold uppercase tracking-wide text-emerald-700">
                Selección
              </div>
              <h1 className="text-2xl font-bold text-slate-900">
                Gestión de requisiciones - RQ
              </h1>
              <p className="mt-1 max-w-3xl text-sm text-slate-600">
                Consulta las requisiciones recibidas desde Operaciones, tipifica la necesidad,
                asigna la persona seleccionada y realiza seguimiento hasta su cierre.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={cargarDatos}
              disabled={cargando}
            >
              {cargando ? (
                <>
                  <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 motion-safe:animate-spin" />
                  Actualizando...
                </>
              ) : "Actualizar"}
            </Button>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-4 md:p-5">
            <div className="mb-5 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-teal-50">
              <div className="grid gap-4 p-4 md:p-5 xl:grid-cols-[1.25fr_180px_180px_auto] xl:items-end">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-xl text-white shadow-sm">
                      ↓
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
                        Reporte de contratación
                      </p>
                      <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                        Personal contratado por RQ
                      </h2>
                    </div>
                  </div>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
                    Selecciona el periodo de contratación para descargar únicamente las personas
                    que fueron contratadas dentro de una requisición.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="fecha-inicio-contratados-rq"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600"
                  >
                    Fecha inicio
                  </label>
                  <input
                    id="fecha-inicio-contratados-rq"
                    type="date"
                    value={fechaInicioContratados}
                    onChange={(event) => {
                      setFechaInicioContratados(event.target.value);
                      setError("");
                    }}
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="fecha-fin-contratados-rq"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600"
                  >
                    Fecha fin
                  </label>
                  <input
                    id="fecha-fin-contratados-rq"
                    type="date"
                    value={fechaFinContratados}
                    min={fechaInicioContratados || undefined}
                    onChange={(event) => {
                      setFechaFinContratados(event.target.value);
                      setError("");
                    }}
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <Button
                  type="button"
                  onClick={descargarExcelContratados}
                  disabled={
                    descargandoContratados ||
                    !fechaInicioContratados ||
                    !fechaFinContratados
                  }
                  className="h-11 w-full bg-emerald-700 px-5 font-semibold text-white shadow-sm hover:bg-emerald-800 xl:w-auto"
                >
                  {descargandoContratados ? "Generando..." : "Descargar contratados"}
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                {ESTADOS.map((estado) => (
                  <button
                    key={estado.id}
                    type="button"
                    onClick={() => setPestanaActiva(estado.id)}
                    className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                      pestanaActiva === estado.id
                        ? (estado.id === "CANCELADO" ? "border-red-700 bg-red-700 text-white" : "border-emerald-600 bg-emerald-600 text-white")
                        : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    {estado.label} ({cargando ? "…" : resumen[estado.id] || 0})
                  </button>
                ))}
              </div>

              <Button
                type="button"
                onClick={descargarExcel}
                disabled={cargando || descargandoExcel}
                className="w-full bg-emerald-700 text-white hover:bg-emerald-800 sm:w-auto"
              >
                {descargandoExcel ? "Generando Excel..." : "Descargar Excel"}
              </Button>
            </div>

            <div className="mt-4">
              <input
                type="text"
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                placeholder="Buscar por RQ, empresa contratante, candidato, identificación, cliente, cargo, perfil, ciudad, tipificación o KPI..."
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>
        </section>

        {mensaje && (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            {mensaje}
          </section>
        )}

        {error && (
          <section className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">
            <p className="font-semibold">No fue posible completar la operación</p>
            <p className="mt-1 text-sm">{error}</p>
          </section>
        )}

        {cargando ? (
          <section
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
              <Loader2 aria-hidden="true" className="h-8 w-8 text-emerald-700 motion-safe:animate-spin" />
            </div>
            <p className="text-base font-semibold text-slate-800">Consultando requisiciones...</p>
            <p className="text-sm text-slate-500">
              Estamos cargando la información. Por favor, espera un momento.
            </p>
          </section>
        ) : rqsFiltradas.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <p className="font-semibold text-slate-700">No hay RQ para mostrar</p>
            <p className="mt-1 text-sm text-slate-500">
              No existen requisiciones que coincidan con los filtros actuales.
            </p>
          </section>
        ) : (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="hidden grid-cols-[125px_120px_1.1fr_1.25fr_110px_135px_105px_120px_95px] gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-600 xl:grid">
              <div>RQ</div>
              <div>Tipo</div>
              <div>Cargo</div>
              <div>Sede</div>
              <div>Cobertura</div>
              <div>Tipificación</div>
              <div>Recibida</div>
              <div className="text-center">
                {pestanaActiva === "CANCELADO" ? "Cancelación" : pestanaActiva === "CERRADO" ? "Días totales de gestión" : "Días en proceso"}
              </div>
              <div className="text-center">Acción</div>
            </div>

            {rqsFiltradas.map((rq) => {
              const cancelada = esCancelada(rq);
              const abierta = rqExpandida === rq.IdRQOperaciones;
              const candidatos = Array.isArray(rq.Candidatos) ? rq.Candidatos : [];
              const cantidadSolicitada = Number(rq.CantidadSolicitada || 0);
              const cantidadVinculosActivos = candidatos.filter(
                (candidato) => candidato.ActivoVinculacion
              ).length;
              const cuposActivosDisponibles = Math.max(
                cantidadSolicitada - cantidadVinculosActivos,
                0
              );
              const todosLosCuposActivosOcupados =
                cantidadSolicitada > 0 && cuposActivosDisponibles === 0;

              return (
                <article
                  key={rq.IdRQOperaciones}
                  className="border-b border-slate-200 last:border-b-0"
                >
                  <div className="grid gap-3 px-4 py-4 xl:grid-cols-[125px_120px_1.1fr_1.25fr_110px_135px_105px_120px_95px] xl:items-center xl:gap-3 xl:px-5">
                    <CeldaMovil titulo="RQ">
                      <p className="font-bold text-slate-900">
                        {rq.CodigoRQ || `RQ #${rq.IdRQOperaciones}`}
                      </p>
                    </CeldaMovil>

                    <CeldaMovil titulo="Tipo">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${claseTipoRQ(
                          rq.TipoRQ
                        )}`}
                      >
                        {etiquetaTipoRQ(rq.TipoRQ)}
                      </span>
                    </CeldaMovil>

                    <CeldaMovil titulo="Cargo">
                      <p className="text-sm font-medium text-slate-800">
                        {textoSeguro(rq.NombreCargo)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Perfil:{" "}
                        {rq.CodigoPerfil
                          ? `${rq.CodigoPerfil} - ${textoSeguro(
                              rq.DescripcionPerfil,
                              ""
                            )}`
                          : textoSeguro(rq.DescripcionPerfil, "No aplica")}
                      </p>
                    </CeldaMovil>

                    <CeldaMovil titulo="Sede">
                      <p className="text-sm text-slate-700">
                        {textoSeguro(rq.NombreCliente)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {textoSeguro(rq.Ciudad, "Ciudad no registrada")}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-emerald-800">
                        Empresa: {empresaContratanteRQ(rq)}
                      </p>
                    </CeldaMovil>

                    <CeldaMovil titulo="Cobertura">
                      <p className="text-sm font-semibold text-slate-800">
                        {rq.CantidadContratados || 0}/{rq.CantidadSolicitada || 0}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {cancelada ? "Fuera de gestión" : `Pendientes: ${rq.CantidadPendientes ?? 0}`}
                      </p>
                    </CeldaMovil>

                    <CeldaMovil titulo="Tipificación">
                      <p className="text-sm text-slate-700">
                        {textoSeguro(rq.TipificacionSeleccion, "Sin tipificar")}
                      </p>
                      {rq.DiasMaximosGestion != null && (
                        <p className="mt-1 text-xs text-slate-500">
                          SLA: {rq.DiasMaximosGestion} días
                        </p>
                      )}
                    </CeldaMovil>

                    <CeldaMovil titulo="Recibida">
                      <p className="text-sm text-slate-700">
                        {formatearFecha(rq.FechaRecibidoSeleccion)}
                      </p>
                    </CeldaMovil>

                    <CeldaMovil
                      titulo={
                        cancelada ? "Cancelación" : pestanaActiva === "CERRADO"
                          ? "Días totales de gestión"
                          : "Días en proceso"
                      }
                    >
                      <div className="xl:flex xl:justify-center">
                        {cancelada ? <span className="rounded-full border border-red-200 bg-red-50 px-2 py-1 text-xs font-semibold text-red-800">CANCELADA</span> : <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                            String(rq.EstadoBandeja || "").toUpperCase() === "CERRADO"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-blue-200 bg-blue-50 text-blue-700"
                          }`}
                          title={
                            String(rq.EstadoBandeja || "").toUpperCase() === "CERRADO"
                              ? "Tiempo total hasta completar la contratación"
                              : "Tiempo transcurrido desde que la RQ llegó a Selección"
                          }
                        >
                          <span aria-hidden="true" className="text-sm leading-none">
                            ◷
                          </span>
                          {rq.DiasGestionRQ ?? 0} {Number(rq.DiasGestionRQ ?? 0) === 1 ? "día" : "días"}
                        </span>}
                      </div>
                    </CeldaMovil>

                    <div className="xl:text-center">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => toggleDetalle(rq.IdRQOperaciones)}
                        className="w-full xl:w-auto"
                      >
                        {abierta ? "Cerrar" : cancelada ? "Ver" : "Gestionar"}
                      </Button>
                    </div>
                  </div>

                  {abierta && (
                    <div className="border-t border-slate-200 bg-slate-50/70 p-4 md:p-5">
                      {cancelada && (
                        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                          <h3 className="font-bold text-red-800">Cancelada por Operaciones · Solo consulta</h3>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <Dato titulo="ID retiro" valor={rq.IdRetiroLaboral} />
                            <Dato titulo="ID Paz y Salvo" valor={rq.IdPazYSalvo} />
                            <Dato titulo="ID RQ" valor={rq.IdRQOperaciones} />
                            <Dato titulo="Consecutivo RQ" valor={rq.ConsecutivoRQ} />
                            <Dato titulo="Creación del retiro" valor={formatearFechaAuditoria(rq.FechaCreacionRetiro)} />
                            <Dato titulo="Creación de la RQ" valor={formatearFechaAuditoria(rq.FechaCreacion)} />
                            <Dato titulo="Fecha y hora de cancelación" valor={formatearFechaAuditoria(rq.FechaCancelacion)} />
                            <Dato titulo="Cancelado por" valor={rq.NombreUsuarioCancelacion || rq.UsuarioCancelacion} />
                            <Dato titulo="Usuario de acceso" valor={rq.UsuarioCancelacion} />
                          </div>
                          <div className="mt-3"><BloqueTexto titulo="Motivo de cancelación" valor={rq.MotivoCancelacion} /></div>
                        </div>
                      )}
                      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        <Dato titulo="Empresa contratante" valor={empresaContratanteRQ(rq)} />
                        <Dato titulo="Solicitante" valor={rq.NombreLider} />
                        <Dato titulo="Tipo de contrato" valor={rq.TipoContrato} />
                        {normalizarBusqueda(rq.TipoContrato).replace(/[_-]+/g, " ").includes("termino fijo") && (
                          <Dato
                            titulo="Duración del contrato"
                            valor={Number(rq.DuracionContratoMeses) > 0
                              ? `${rq.DuracionContratoMeses} ${Number(rq.DuracionContratoMeses) === 1 ? "mes" : "meses"}`
                              : "No registrado"}
                          />
                        )}
                        <Dato titulo="Motivo de vacante" valor={rq.MotivoVacante} />
                        <Dato
                          titulo="Fecha envío Operaciones"
                          valor={formatearFechaHora(rq.FechaEnvioSeleccion)}
                        />
                        <Dato
                          titulo="Fecha efectiva Selección"
                          valor={formatearFecha(rq.FechaRecibidoSeleccion)}
                        />
                        <Dato
                          titulo="Estado"
                          valor={textoSeguro(rq.EstadoBandeja)}
                        />
                      </div>

                      {String(rq.TipoRQ || "").toUpperCase() === "REEMPLAZO" && (
                        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                            Persona a quien se reemplaza
                          </p>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-amber-200 bg-white p-3">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Nombre completo
                              </p>
                              <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                                {textoSeguro(rq.NombreCompleto)}
                              </p>
                            </div>
                            <div className="rounded-xl border border-amber-200 bg-white p-3">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Número de identificación
                              </p>
                              <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                                {textoSeguro(rq.NumeroIdentificacion)}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="mt-4">
                        <BloqueTexto
                          titulo="Observaciones del cliente"
                          valor={rq.ObservacionCliente}
                        />
                      </div>

                      {!esCancelada(rq) && pestanaActiva !== "CERRADO" && (
                        <>
                          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                              Gestión de Selección
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-900">
                              1. Tipifica la RQ · 2. Identifica la persona seleccionada · 3. Vincula el candidato a la RQ · 4. Continúa el proceso de Selección
                            </p>
                            <p className="mt-2 text-sm font-semibold text-emerald-900">
                              Empresa contratante de esta RQ: {empresaContratanteRQ(rq)}
                            </p>
                            <p className="mt-1 text-xs text-slate-600">
                              La RQ conservará la trazabilidad de cada persona gestionada. La cobertura solo se completa cuando Contratación registra al candidato como Contratado.
                            </p>
                          </div>
                          <div className="mt-4 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 lg:grid-cols-2">
                          <div>
                            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Tipificación de Selección
                            </label>
                            <select
                              value={rq.IdTipificacionRQSeleccion || ""}
                              onChange={(event) =>
                                actualizarTipificacion(
                                  rq.IdRQOperaciones,
                                  event.target.value
                                )
                              }
                              disabled={guardando === rq.IdRQOperaciones}
                              className="mt-2 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-500"
                            >
                              <option value="">Seleccionar tipificación</option>
                              {tipificaciones.map((item) => (
                                <option
                                  key={item.IdTipificacionRQSeleccion}
                                  value={item.IdTipificacionRQSeleccion}
                                >
                                  {item.Nombre} - {item.DiasMaximosGestion} días
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            {todosLosCuposActivosOcupados ? (
                              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                                  Cupos activos asignados
                                </p>
                                <p className="mt-1 font-semibold text-slate-900">
                                  Esta RQ tiene {cantidadVinculosActivos} de {cantidadSolicitada} cupo(s) activo(s) asignado(s).
                                </p>
                                <p className="mt-2 text-xs leading-5 text-slate-600">
                                  No es necesario vincular otra persona mientras todos los cupos activos estén ocupados.
                                  Si un candidato es inactivado, rechazado o desiste del proceso, el cupo se libera y aquí volverá a habilitarse la búsqueda.
                                </p>
                              </div>
                            ) : (
                              <>
                            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Candidato para la RQ
                            </label>

                            <div className="mt-2">
                              <input
                                type="text"
                                autoComplete="off"
                                maxLength={100}
                                value={busquedaCandidatoPorRq[rq.IdRQOperaciones] || ""}
                                disabled={guardando === rq.IdRQOperaciones}
                                onChange={(event) => {
                                  const valor = event.target.value;
                                  cambiarPaginaCandidatos(rq.IdRQOperaciones, 0);
                                  setBusquedaCandidatoPorRq((actual) => ({
                                    ...actual,
                                    [rq.IdRQOperaciones]: valor,
                                  }));
                                  setCandidatoSeleccionadoPorRq((actual) => {
                                    const copia = { ...actual };
                                    delete copia[rq.IdRQOperaciones];
                                    return copia;
                                  });
                                  setSalarioPorRq((actual) => {
                                    const copia = { ...actual };
                                    delete copia[rq.IdRQOperaciones];
                                    return copia;
                                  });
                                }}
                                placeholder="Busca por documento, nombre o apellido..."
                                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-500"
                              />

                              {!candidatoSeleccionadoPorRq[rq.IdRQOperaciones] && (
                                <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white">
                                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
                                    <p className="text-xs font-semibold text-slate-700">
                                      {terminoConsulta ? "Resultados de búsqueda" : "Candidatos recomendados por perfil"}
                                    </p>
                                    <button
                                      type="button"
                                      disabled={resultadoConsultaActual?.cargando || guardando === rq.IdRQOperaciones}
                                      onClick={() => {
                                        cambiarPaginaCandidatos(rq.IdRQOperaciones, 0);
                                        setRevisionCandidatos((actual) => actual + 1);
                                      }}
                                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 disabled:opacity-50"
                                    >
                                      Actualizar
                                    </button>
                                  </div>

                                  <div className="max-h-64 overflow-y-auto" aria-live="polite">
                                    {terminoConsulta.length === 1 ? (
                                      <p className="p-3 text-sm text-slate-500">Escribe al menos dos caracteres para buscar.</p>
                                    ) : !resultadoConsultaActual || resultadoConsultaActual.cargando ? (
                                      <div role="status" className="flex items-center gap-2 p-3 text-sm text-slate-500">
                                        <Loader2 aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-700 motion-safe:animate-spin" />
                                        <span>Consultando candidatos disponibles...</span>
                                      </div>
                                    ) : resultadoConsultaActual.error ? (
                                      <p className="p-3 text-sm text-red-700">{resultadoConsultaActual.error}</p>
                                    ) : resultadoConsultaActual.data.length === 0 ? (
                                      <p className="p-3 text-sm text-slate-500">
                                        {mensajeDisponibilidadRQ(resultadoConsultaActual.motivo, !terminoConsulta)}
                                      </p>
                                    ) : (
                                      resultadoConsultaActual.data.map((aspirante) => (
                                        <button
                                          key={obtenerIdRegistroPersonal(aspirante)}
                                          type="button"
                                          disabled={guardando === rq.IdRQOperaciones}
                                          onClick={() => seleccionarCandidato(rq.IdRQOperaciones, aspirante)}
                                          className="block w-full border-b border-slate-100 px-3 py-2 text-left last:border-b-0 hover:bg-emerald-50 focus:bg-emerald-50 disabled:opacity-50"
                                        >
                                          <div className="flex flex-wrap items-start justify-between gap-1">
                                            <p className="text-sm font-semibold text-slate-900">
                                              {obtenerNombreCompletoAspirante(aspirante)}
                                            </p>
                                            {aspirante.PerfilCompatible && (
                                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                                Perfil solicitado
                                              </span>
                                            )}
                                          </div>
                                          <p className="mt-0.5 text-xs text-slate-500">
                                            CC {obtenerDocumentoAspirante(aspirante)} · {obtenerEstadoAspirante(aspirante)}
                                          </p>
                                          <p className="mt-0.5 text-xs text-slate-500">
                                            Perfil: {aspirante.CodigoPerfil
                                              ? `${aspirante.CodigoPerfil} - ${textoSeguro(aspirante.DescripcionPerfil)}`
                                              : "Sin perfil asignado"}
                                          </p>
                                        </button>
                                      ))
                                    )}
                                  </div>

                                  {resultadoConsultaActual && !resultadoConsultaActual.cargando &&
                                    !resultadoConsultaActual.error && (paginaConsulta > 0 || resultadoConsultaActual.hasMore) && (
                                      <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-3 py-2">
                                        <button
                                          type="button"
                                          disabled={paginaConsulta === 0 || guardando === rq.IdRQOperaciones}
                                          onClick={() => cambiarPaginaCandidatos(rq.IdRQOperaciones, paginaConsulta - 1)}
                                          className="text-xs font-semibold text-emerald-700 disabled:text-slate-400"
                                        >
                                          Anterior
                                        </button>
                                        <span className="text-xs text-slate-500">Página {paginaConsulta + 1}</span>
                                        <button
                                          type="button"
                                          disabled={!resultadoConsultaActual.hasMore || guardando === rq.IdRQOperaciones}
                                          onClick={() => cambiarPaginaCandidatos(rq.IdRQOperaciones, paginaConsulta + 1)}
                                          className="text-xs font-semibold text-emerald-700 disabled:text-slate-400"
                                        >
                                          Siguiente
                                        </button>
                                      </div>
                                    )}
                                </div>
                              )}
                            </div>

                            {candidatoSeleccionadoPorRq[rq.IdRQOperaciones] && (
                              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                                  Persona seleccionada para cubrir la RQ
                                </p>
                                <p className="mt-1 font-semibold text-slate-900">
                                  {obtenerNombreCompletoAspirante(
                                    candidatoSeleccionadoPorRq[rq.IdRQOperaciones]
                                  )}
                                </p>
                                <p className="mt-1 text-xs text-slate-600">
                                  CC{" "}
                                  {obtenerDocumentoAspirante(
                                    candidatoSeleccionadoPorRq[rq.IdRQOperaciones]
                                  )}
                                  {" · "}
                                  {obtenerCargoAspirante(
                                    candidatoSeleccionadoPorRq[rq.IdRQOperaciones]
                                  )}
                                  {" · "}
                                  {obtenerEstadoAspirante(
                                    candidatoSeleccionadoPorRq[rq.IdRQOperaciones]
                                  )}
                                </p>
                                <div className="mt-3">
                                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                                    Salario
                                  </label>
                                  <div className="relative mt-1">
                                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-slate-500">
                                      $
                                    </span>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      autoComplete="off"
                                      maxLength={7}
                                      value={salarioPorRq[rq.IdRQOperaciones] || ""}
                                      onChange={(event) => {
                                        const valor = event.target.value
                                          .replace(/\D/g, "")
                                          .slice(0, 7);
                                        setSalarioPorRq((actual) => ({
                                          ...actual,
                                          [rq.IdRQOperaciones]: valor,
                                        }));
                                      }}
                                      placeholder="Ej. 1800000"
                                      className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-7 pr-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                                    />
                                  </div>
                                  <p className="mt-1 text-xs text-slate-500">
                                    Valor manual informado por Selección para esta persona y esta RQ.
                                  </p>
                                </div>

                                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                                  <Button
                                    type="button"
                                    onClick={() =>
                                      vincularCandidato(rq.IdRQOperaciones)
                                    }
                                    disabled={
                                      guardando === rq.IdRQOperaciones ||
                                      !String(salarioPorRq[rq.IdRQOperaciones] || "").trim()
                                    }
                                  >
                                    {guardando === rq.IdRQOperaciones
                                      ? "Guardando..."
                                      : "Vincular candidato a la RQ"}
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                      setBusquedaCandidatoPorRq((actual) => ({
                                        ...actual,
                                        [rq.IdRQOperaciones]: "",
                                      }));
                                      setCandidatoSeleccionadoPorRq((actual) => {
                                        const copia = { ...actual };
                                        delete copia[rq.IdRQOperaciones];
                                        return copia;
                                      });
                                      setSalarioPorRq((actual) => {
                                        const copia = { ...actual };
                                        delete copia[rq.IdRQOperaciones];
                                        return copia;
                                      });
                                    }}
                                    disabled={guardando === rq.IdRQOperaciones}
                                  >
                                    Cambiar candidato
                                  </Button>
                                </div>
                              </div>
                            )}

                            <p className="mt-2 text-xs text-slate-500">
                              La lista muestra candidatos disponibles asignados al perfil de esta RQ.
                              También puedes buscar manualmente por documento o nombre. Selecciona una persona para continuar con la vinculación.
                            </p>

                              </>
                            )}
                          </div>
                          </div>
                        </>
                      )}

                      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                        <div className="flex flex-col gap-2 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <h3 className="font-bold text-slate-900">Trazabilidad de candidatos</h3>
                            <p className="text-xs text-slate-500">
                              Historial de las personas que han sido gestionadas para cubrir esta RQ.
                            </p>
                          </div>

                          {!esCancelada(rq) && pestanaActiva !== "CERRADO" && (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => sincronizarRq(rq.IdRQOperaciones)}
                              disabled={guardando === rq.IdRQOperaciones}
                            >
                              Sincronizar
                            </Button>
                          )}
                        </div>

                        {candidatos.length === 0 ? (
                          <div className="p-5 text-sm text-slate-500">
                            Todavía no hay candidatos vinculados.
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-200">
                            {candidatos.map((candidato) => (
                              <div
                                key={candidato.IdRQCandidato}
                                className="grid gap-3 p-4 lg:grid-cols-[1.5fr_1fr_120px_120px_110px]"
                              >
                                <div>
                                  <p className="font-semibold text-slate-900">
                                    {textoSeguro(candidato.NombreCompleto)}
                                  </p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    CC {textoSeguro(candidato.NumeroIdentificacion)} · RP{" "}
                                    {candidato.IdRegistroPersonal}
                                  </p>
                                  {candidato.Salario != null && (
                                    <p className="mt-1 text-xs font-medium text-slate-600">
                                      Salario:{" "}
                                      {new Intl.NumberFormat("es-CO", {
                                        style: "currency",
                                        currency: "COP",
                                        maximumFractionDigits: 0,
                                      }).format(Number(candidato.Salario))}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  <p className="text-sm font-medium text-slate-700">
                                    {textoSeguro(candidato.EstadoProceso)}
                                  </p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    {candidato.ActivoVinculacion
                                      ? "Vínculo activo"
                                      : "Histórico / inactivo"}
                                  </p>
                                </div>

                                <div>
                                  <p className="text-xs font-semibold uppercase text-slate-400">
                                    Días
                                  </p>
                                  <p className="mt-1 text-sm font-semibold text-slate-800">
                                    {candidato.DiasGestion ?? "—"}
                                  </p>
                                </div>

                                <div>
                                  <p className="text-xs font-semibold uppercase text-slate-400">
                                    KPI
                                  </p>
                                  <span
                                    className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${claseKpi(
                                      candidato.KPI
                                    )}`}
                                  >
                                    {textoSeguro(candidato.KPI, "Sin KPI")}
                                  </span>
                                </div>

                                <div className="flex flex-col items-stretch gap-2 lg:items-end">
                                  {["PERSONAL_NUEVO", "REEMPLAZO"].includes(String(rq.TipoRQ || "").toUpperCase()) &&
                                    candidato.ActivoVinculacion &&
                                    !candidato.CuentaComoCubierto &&
                                    [18, 19, 20, 21, 22, 26].includes(Number(candidato.IdEstadoProceso)) &&
                                    !esCancelada(rq) && pestanaActiva !== "CERRADO" && (
                                      <Button
                                        type="button"
                                        onClick={() => setConfirmacionAvance({
                                          idRq: rq.IdRQOperaciones,
                                          idRegistroPersonal: candidato.IdRegistroPersonal,
                                          codigoRq: rq.CodigoRQ,
                                          nombre: candidato.NombreCompleto,
                                        })}
                                        disabled={guardando === rq.IdRQOperaciones}
                                        className="bg-emerald-700 text-white hover:bg-emerald-800"
                                      >
                                        Avanzar a Contratación
                                      </Button>
                                    )}
                                  {candidato.ActivoVinculacion &&
                                    !candidato.CuentaComoCubierto &&
                                    !esCancelada(rq) && pestanaActiva !== "CERRADO" && (
                                      <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() =>
                                          inactivarCandidato(
                                            rq.IdRQOperaciones,
                                            candidato.IdRegistroPersonal
                                          )
                                        }
                                        disabled={guardando === rq.IdRQOperaciones}
                                      >
                                        Inactivar
                                      </Button>
                                    )}
                                  {candidato.CuentaComoCubierto && (
                                    <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                                      Cubre vacante
                                    </span>
                                  )}
                                </div>

                                {((candidato.FechaEntregaContratacion ||
                                    candidato.FechaAvanzaContratacion ||
                                    candidato.FechaIngreso ||
                                    candidato.FechaContratado) ||
                                  (!candidato.ActivoVinculacion &&
                                    (candidato.FechaCancelacion ||
                                      candidato.ObservacionContratacion))) && (
                                  <div className="lg:col-span-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                    {(candidato.FechaEntregaContratacion ||
                                      candidato.FechaAvanzaContratacion) && (
                                      <span className="mr-4">
                                        Entrega a Contratación:{" "}
                                        <strong>
                                          {formatearFecha(
                                            candidato.FechaEntregaContratacion ||
                                              candidato.FechaAvanzaContratacion
                                          )}
                                        </strong>
                                      </span>
                                    )}

                                    {(candidato.FechaIngreso ||
                                      candidato.FechaContratado) && (
                                      <span className="mr-4">
                                        Fecha de ingreso:{" "}
                                        <strong>
                                          {formatearFecha(
                                            candidato.FechaIngreso ||
                                              candidato.FechaContratado
                                          )}
                                        </strong>
                                      </span>
                                    )}

                                    {!candidato.ActivoVinculacion &&
                                      candidato.FechaCancelacion && (
                                        <span className="mr-4">
                                          Cancelación:{" "}
                                          <strong>
                                            {formatearFecha(candidato.FechaCancelacion)}
                                          </strong>
                                        </span>
                                      )}

                                    {!candidato.ActivoVinculacion &&
                                      candidato.ObservacionContratacion && (
                                        <span>
                                          Observación:{" "}
                                          <strong>
                                            {candidato.ObservacionContratacion}
                                          </strong>
                                        </span>
                                      )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
                        {rq.CodigoRQ || `RQ #${rq.IdRQOperaciones}`} · Estado técnico:{" "}
                        {textoSeguro(rq.EstadoRQ)} · Solicitados:{" "}
                        {rq.CantidadSolicitada || 0} · Cubiertos:{" "}
                        {rq.CantidadContratados || 0} · Pendientes:{" "}
                        {rq.CantidadPendientes ?? 0}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}

        {confirmacionAvance && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
            <div role="dialog" aria-modal="true" aria-label="Confirmar avance a Contratación" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <h2 className="text-lg font-bold text-slate-900">Confirmar envío a Contratación</h2>
              <p className="mt-3 text-sm leading-6 text-slate-700">
                ¿Confirmas que <strong>{confirmacionAvance.nombre}</strong> terminó su proceso de Selección
                y debe avanzar al estado «Avanza a Contratación» desde la requisición <strong>{confirmacionAvance.codigoRq}</strong>?
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Esta acción cambia el estado del aspirante a «Avanza a Contratación». No cierra la RQ ni registra una contratación.
              </p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={() => setConfirmacionAvance(null)} disabled={guardando === confirmacionAvance.idRq}>
                  Cancelar
                </Button>
                <Button type="button" onClick={avanzarAContratacion} disabled={guardando === confirmacionAvance.idRq} className="bg-emerald-700 text-white hover:bg-emerald-800">
                  {guardando === confirmacionAvance.idRq ? "Enviando..." : "Confirmar avance"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {alertaAvance && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4">
            <div role="alertdialog" aria-modal="true" aria-labelledby="titulo-alerta-avance" aria-describedby="detalle-alerta-avance" className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-6 shadow-2xl">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <AlertCircle className="h-8 w-8" />
              </div>
              <h2 id="titulo-alerta-avance" className="text-xl font-bold text-slate-900">
                {/asignación pendiente de guardar|cargo, cliente y salario/i.test(alertaAvance) ? "Asignación pendiente de guardar" : "No es posible avanzar a Contratación"}
              </h2>
              <p id="detalle-alerta-avance" className="mt-3 text-sm leading-6 text-slate-700">{alertaAvance}</p>
              <p className="mt-3 text-sm text-slate-600">Abra el detalle del candidato en Selección y complete la información pendiente. El caso conserva su estado actual.</p>
              <Button type="button" className="mt-5 w-full bg-emerald-700 text-white hover:bg-emerald-800" onClick={() => setAlertaAvance(null)}>Entendido</Button>
            </div>
          </div>
        )}

        {modalCandidatoVinculado && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="titulo-modal-candidato-vinculado"
              className="w-full max-w-lg rounded-3xl border border-emerald-200 bg-white p-6 shadow-2xl sm:p-7"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-700">
                ✓
              </div>

              <div className="mt-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Gestión de Selección
                </p>
                <h2
                  id="titulo-modal-candidato-vinculado"
                  className="mt-1 text-2xl font-bold text-slate-900"
                >
                  ¡Candidato vinculado correctamente!
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  La persona quedó asociada a la requisición y la RQ continuará
                  en seguimiento hasta completar la cobertura.
                </p>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Requisición
                    </p>
                    <p className="mt-1 font-bold text-slate-900">
                      {modalCandidatoVinculado.codigoRq}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Documento
                    </p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {modalCandidatoVinculado.documento}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Candidato
                    </p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {modalCandidatoVinculado.nombre}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Salario registrado
                    </p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {new Intl.NumberFormat("es-CO", {
                        style: "currency",
                        currency: "COP",
                        maximumFractionDigits: 0,
                      }).format(Number(modalCandidatoVinculado.salario))}
                    </p>
                  </div>
                </div>
              </div>

              {modalCandidatoVinculado.estadoEntrevista === true && (
                <p className="mt-3 text-sm text-emerald-700">Entrevista adjunta actualizada con el cargo de la RQ.</p>
              )}
              {modalCandidatoVinculado.errorEntrevista && (
                <div role="alert" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  La vinculación fue exitosa, pero la actualización automática de la entrevista no quedó confirmada.
                  {" "}{modalCandidatoVinculado.errorEntrevista}
                </div>
              )}

              <Button
                type="button"
                onClick={() => setModalCandidatoVinculado(null)}
                className="mt-6 w-full"
              >
                Entendido
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const CeldaMovil = ({ titulo, children }) => (
  <div className="min-w-0">
    <span className="mb-1 block text-xs font-semibold uppercase text-slate-400 xl:hidden">
      {titulo}
    </span>
    {children}
  </div>
);

const Dato = ({ titulo, valor }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-3">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
      {titulo}
    </p>
    <p className="mt-1 break-words text-sm font-medium text-slate-800">
      {textoSeguro(valor)}
    </p>
  </div>
);

const BloqueTexto = ({ titulo, valor }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
      {titulo}
    </p>
    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">
      {textoSeguro(valor)}
    </p>
  </div>
);

export default SeleccionRQView;
