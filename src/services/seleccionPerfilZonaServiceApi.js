import { getApiUrl } from "../configFiles/api";

const BASE_ENDPOINT = "/seleccion/perfil-zona";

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

async function procesarRespuesta(response) {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    let mensaje = `Error HTTP ${response.status}`;

    if (typeof data?.detail === "string") {
      mensaje = data.detail;
    } else if (Array.isArray(data?.detail)) {
      mensaje = data.detail
        .map((item) => item.msg)
        .filter(Boolean)
        .join(". ") || mensaje;
    }

    throw new Error(mensaje);
  }

  return data;
}

// 1. Consultar catálogo de perfiles
export async function listarPerfilesSeleccion(token = "") {
  const response = await fetch(
    getApiUrl(`${BASE_ENDPOINT}/perfiles`),
    {
      method: "GET",
      headers: buildHeaders(token),
    }
  );

  const resultado = await procesarRespuesta(response);

  return resultado.data;
}

// 2. Consultar catálogo de zonas
export async function listarZonasSeleccion(token = "") {
  const response = await fetch(
    getApiUrl(`${BASE_ENDPOINT}/zonas`),
    {
      method: "GET",
      headers: buildHeaders(token),
    }
  );

  const resultado = await procesarRespuesta(response);

  return resultado.data;
}

// 3. Consultar asignación actual del aspirante
export async function getAsignacionPerfilZona(
  idRegistroPersonal,
  token = ""
) {
  const response = await fetch(
    getApiUrl(`${BASE_ENDPOINT}/${idRegistroPersonal}`),
    {
      method: "GET",
      headers: buildHeaders(token),
    }
  );

  const resultado = await procesarRespuesta(response);

  return resultado.data;
}

// 4. Guardar perfil, zona o ambos
export async function guardarAsignacionPerfilZona(
  idRegistroPersonal,
  payload,
  token = ""
) {
  const response = await fetch(
    getApiUrl(`${BASE_ENDPOINT}/${idRegistroPersonal}`),
    {
      method: "PATCH",
      headers: buildHeaders(token),
      body: JSON.stringify(payload),
    }
  );

  return procesarRespuesta(response);
}