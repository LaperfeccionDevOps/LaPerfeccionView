import { getApiUrl } from "../configFiles/api";

function getToken() {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    ""
  );
}

function buildHeaders(tokenOverride = "") {
  const token = tokenOverride || getToken();

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// POST /api/cargos
export async function crearCargo(payload, token = "") {
  const url = getApiUrl("/cargos");

  const res = await fetch(url, {
    method: "POST",
    headers: buildHeaders(token),
    body: JSON.stringify(payload),
  });

  let data = null;

  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const error = new Error(formatearError(data, res.status));
    error.status = res.status;
    error.detail = data?.detail || "";
    throw error;
  }

  return data;
}

function formatearError(data, status) {
  const detalle = data?.detail;
  if (typeof detalle === "string") return detalle;
  if (Array.isArray(detalle)) {
    return detalle.map((item) => item.msg || "Dato inválido").join("; ");
  }
  return `HTTP ${status}`;
}

// GET /api/cargos/catalogos
export async function consultarCatalogosCargos(token = "") {
  const res = await fetch(getApiUrl("/cargos/catalogos"), {
    method: "GET",
    headers: buildHeaders(token),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(formatearError(data, res.status));
    error.status = res.status;
    error.detail = data?.detail || "";
    throw error;
  }
  if (!Array.isArray(data?.Perfiles) || !Array.isArray(data?.Tipificaciones)) {
    throw new Error("Respuesta inválida de los catálogos de cargos.");
  }
  return data;
}

// GET /api/cargos/buscar
export async function buscarCargos(nombre, token = "", signal) {
  const q = String(nombre ?? "").trim();
  if (q.length < 2) return { Coincidencias: [], Duplicado: false };
  const params = new URLSearchParams({ q });
  const res = await fetch(`${getApiUrl("/cargos/buscar")}?${params}`, {
    method: "GET",
    headers: buildHeaders(token),
    signal,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(formatearError(data, res.status));
    error.status = res.status;
    error.detail = data?.detail || "";
    throw error;
  }
  if (!Array.isArray(data?.Coincidencias) || typeof data?.Duplicado !== "boolean") {
    throw new Error("Respuesta inválida de la búsqueda de cargos.");
  }
  return data;
}
