import { getApiUrl } from "../configFiles/api";

const CAMPOS = [
  "periodo", "fecha", "desde", "hasta", "id_responsable", "id_origen",
  "id_linea_negocio", "grupo", "estado", "segmento_fecha", "offset", "limite",
];

async function consultar(ruta, filtros, signal) {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("La sesión ha expirado. Inicia sesión nuevamente.");
  const parametros = new URLSearchParams();
  CAMPOS.forEach((campo) => {
    const valor = filtros[campo];
    if (valor !== undefined && valor !== null && valor !== "") {
      parametros.set(campo, String(valor));
    }
  });
  const response = await fetch(
    getApiUrl(`/comercial/indicadores${ruta}?${parametros}`),
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal }
  );
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detalle = typeof data?.detail === "string" ? data.detail
      : Array.isArray(data?.detail) ? data.detail.map((x) => x.msg).filter(Boolean).join("; ")
      : null;
    throw new Error(detalle || (response.status === 401
      ? "La sesión ha expirado." : `No fue posible consultar los indicadores (HTTP ${response.status}).`));
  }
  if (!data) throw new Error("El servidor no devolvió información válida.");
  return data;
}

export const obtenerIndicadoresComerciales = (filtros, signal) =>
  consultar("", filtros, signal);

export const obtenerDetalleIndicadoresComerciales = (filtros, signal) =>
  consultar("/detalle", filtros, signal);
