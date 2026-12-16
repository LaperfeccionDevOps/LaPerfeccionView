
import { getApiUrl } from "../configFiles/api";

const RUTA = "/comercial";

const solicitar = async (
  endpoint,
  { method = "GET", body, signal, archivo = false } = {}
) => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error(
      "La sesión ha expirado. Inicia sesión nuevamente."
    );
  }

  const esFormulario = body instanceof FormData;

  const headers = {
    Authorization: `Bearer ${token}`,
    ...(!esFormulario && body !== undefined
      ? { "Content-Type": "application/json" }
      : {}),
  };

  const response = await fetch(
    getApiUrl(`${RUTA}${endpoint}`),
    {
      method,
      headers,
      cache: "no-store",
      signal,
      ...(body !== undefined
        ? {
            body: esFormulario
              ? body
              : JSON.stringify(body),
          }
        : {}),
    }
  );

  if (response.ok && archivo) {
    return response.blob();
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    let mensaje = `Error HTTP ${response.status}.`;

    if (typeof data?.detail === "string") {
      mensaje = data.detail;
    } else if (Array.isArray(data?.detail)) {
      mensaje = data.detail
        .map((item) => item.msg)
        .filter(Boolean)
        .join("; ") || mensaje;
    }

    if (response.status === 401) {
      mensaje = "La sesión no es válida o ha expirado.";
    }

    const error = new Error(mensaje);
    error.status = response.status;
    throw error;
  }

  return data;
};

// 01. PERMISOS

export const obtenerPermisosComercial = (signal) =>
  solicitar("/permisos", { signal });

// 02. CATÁLOGOS

export const obtenerOrigenesLead = () =>
  solicitar("/catalogos/origenes");

export const obtenerLineasNegocio = () =>
  solicitar("/catalogos/lineas-negocio");

export const obtenerEstadosLead = () =>
  solicitar("/catalogos/estados");

// 03. LEADS

export const crearLead = (datos) =>
  solicitar("/leads", {
    method: "POST",
    body: datos,
  });

export const listarLeads = ({
  estado,
  buscar,
  offset = 0,
  limite = 100,
  signal,
} = {}) => {
  const parametros = new URLSearchParams({
    offset: String(offset),
    limite: String(limite),
  });

  if (estado) parametros.set("estado", estado);
  if (buscar?.trim()) {
    parametros.set("buscar", buscar.trim());
  }

  return solicitar(`/leads?${parametros}`, { signal });
};

export const obtenerLead = (idLead) =>
  solicitar(`/leads/${idLead}`);

export const actualizarLead = (idLead, datos) =>
  solicitar(`/leads/${idLead}`, {
    method: "PATCH",
    body: datos,
  });

export const cambiarEstadoLead = (idLead, datos) =>
  solicitar(`/leads/${idLead}/estado`, {
    method: "PATCH",
    body: datos,
  });

// 04. SEGUIMIENTOS E HISTORIAL

export const listarSeguimientos = (idLead) =>
  solicitar(`/leads/${idLead}/seguimientos`);

export const crearSeguimiento = (idLead, datos) =>
  solicitar(`/leads/${idLead}/seguimientos`, {
    method: "POST",
    body: datos,
  });

export const obtenerHistorialLead = (idLead) =>
  solicitar(`/leads/${idLead}/historial`);

// 05. COTIZACIONES

const rutaCotizaciones = (idLead) =>
  `/leads/${idLead}/cotizaciones`;

const rutaCotizacion = (idLead, idCotizacion) =>
  `${rutaCotizaciones(idLead)}/${idCotizacion}`;

export const listarCotizaciones = (idLead) =>
  solicitar(rutaCotizaciones(idLead));

export const obtenerCotizacion = (idLead, idCotizacion) =>
  solicitar(rutaCotizacion(idLead, idCotizacion));

export const crearCotizacion = (idLead, datos) =>
  solicitar(rutaCotizaciones(idLead), {
    method: "POST",
    body: datos,
  });

export const actualizarCotizacion = (
  idLead,
  idCotizacion,
  datos
) =>
  solicitar(rutaCotizacion(idLead, idCotizacion), {
    method: "PATCH",
    body: datos,
  });

// 06. ADJUNTOS

const prepararArchivos = (archivos) => {
  const formulario = new FormData();

  for (const archivo of Array.from(archivos || [])) {
    formulario.append("archivos", archivo);
  }

  return formulario;
};

const rutaAdjuntosLead = (idLead) =>
  `/leads/${idLead}/adjuntos`;

const rutaAdjuntosCotizacion = (idLead, idCotizacion) =>
  `${rutaCotizacion(idLead, idCotizacion)}/adjuntos`;

export const cargarAdjuntosLead = (idLead, archivos) =>
  solicitar(rutaAdjuntosLead(idLead), {
    method: "POST",
    body: prepararArchivos(archivos),
  });

export const listarAdjuntosLead = (idLead) =>
  solicitar(rutaAdjuntosLead(idLead));

export const descargarAdjuntoLead = (
  idLead,
  idAdjunto,
  vista = false
) =>
  solicitar(
    `${rutaAdjuntosLead(idLead)}/${idAdjunto}/archivo?vista=${vista}`,
    { archivo: true }
  );

export const eliminarAdjuntoLead = (
  idLead,
  idAdjunto,
  motivo
) =>
  solicitar(`${rutaAdjuntosLead(idLead)}/${idAdjunto}`, {
    method: "DELETE",
    body: { MotivoEliminacion: motivo },
  });

export const cargarAdjuntosCotizacion = (
  idLead,
  idCotizacion,
  archivos
) =>
  solicitar(rutaAdjuntosCotizacion(idLead, idCotizacion), {
    method: "POST",
    body: prepararArchivos(archivos),
  });

export const listarAdjuntosCotizacion = (
  idLead,
  idCotizacion
) =>
  solicitar(rutaAdjuntosCotizacion(idLead, idCotizacion));

export const descargarAdjuntoCotizacion = (
  idLead,
  idCotizacion,
  idAdjunto,
  vista = false
) =>
  solicitar(
    `${rutaAdjuntosCotizacion(idLead, idCotizacion)}/${idAdjunto}/archivo?vista=${vista}`,
    { archivo: true }
  );

export const eliminarAdjuntoCotizacion = (
  idLead,
  idCotizacion,
  idAdjunto,
  motivo
) =>
  solicitar(
    `${rutaAdjuntosCotizacion(idLead, idCotizacion)}/${idAdjunto}`,
    {
      method: "DELETE",
      body: { MotivoEliminacion: motivo },
    }
  );

// 07. ENVÍO DE COTIZACIONES

export const listarEnviosCotizacion = (
  idLead,
  idCotizacion
) =>
  solicitar(
    `${rutaCotizacion(idLead, idCotizacion)}/envios`
  );

export const enviarCotizacion = (
  idLead,
  idCotizacion,
  correoDestinatario
) =>
  solicitar(
    `${rutaCotizacion(idLead, idCotizacion)}/enviar`,
    {
      method: "POST",
      body: {
        CorreoDestinatario: correoDestinatario,
      },
    }
  );

// 08. CONFIRMACIÓN DE OPORTUNIDAD GANADA
export const obtenerConfirmacionGanada = (idLead) =>
  solicitar(`/leads/${idLead}/confirmacion-ganada`);

export const enviarConfirmacionGanada = (idLead) =>
  solicitar(`/leads/${idLead}/confirmacion-ganada`, { method: "POST" });
