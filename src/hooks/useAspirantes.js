// src/hooks/useAspirantes.js
import { useState, useEffect, useCallback, useRef } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

// ✅ Endpoint real según Swagger: GET http://localhost:8000/api/aspirantes
const ASPIRANTES_ENDPOINT = `${API_BASE_URL}/aspirantes`;
const NUCLEO_FAMILIAR_ENDPOINT = `${API_BASE_URL}/nucleo-familiar`;

const USE_SAMPLE_FALLBACK =
  String(import.meta.env.VITE_USE_SAMPLE_FALLBACK || 'false').toLowerCase() === 'true';

const mapApiAspiranteToFront = (item) => {
  const idRegistroPersonalRaw =
    item?.IdRegistroPersonal ??
    item?.id_registro_personal ??
    item?.idRegistroPersonal ??
    item?.id ??
    item?.ID ??
    null;

  const idRegistroPersonal =
    typeof idRegistroPersonalRaw === 'number'
      ? idRegistroPersonalRaw
      : (idRegistroPersonalRaw != null &&
          String(idRegistroPersonalRaw).trim() !== '' &&
          !isNaN(Number(idRegistroPersonalRaw)))
      ? Number(idRegistroPersonalRaw)
      : null;

  const vinculacionActual =
    item?.vinculacionActual ??
    item?.VinculacionActual ??
    null;

  const idVinculacionLaboralRaw =
    item?.IdVinculacionLaboral ??
    item?.idVinculacionLaboral ??
    item?.id_vinculacion_laboral ??
    vinculacionActual?.IdVinculacionLaboral ??
    vinculacionActual?.idVinculacionLaboral ??
    null;

  const idVinculacionLaboral =
    typeof idVinculacionLaboralRaw === 'number'
      ? idVinculacionLaboralRaw
      : (idVinculacionLaboralRaw != null &&
          String(idVinculacionLaboralRaw).trim() !== '' &&
          !isNaN(Number(idVinculacionLaboralRaw)))
      ? Number(idVinculacionLaboralRaw)
      : null;

      const tuvoContratacionRaw =
      item?.TuvoContratacion ??
      item?.tuvoContratacion ??
      false;

    const tuvoContratacion =
      tuvoContratacionRaw === true ||
      tuvoContratacionRaw === 1 ||
      ['true', 't', '1', 'si', 'sí'].includes(
        String(tuvoContratacionRaw).trim().toLowerCase(),
      );

 return {
  id: idRegistroPersonal,
  idRegistroPersonal: idRegistroPersonal,
   IdRegistroPersonal: idRegistroPersonal,
   IdVinculacionLaboral: idVinculacionLaboral,
   idVinculacionLaboral: idVinculacionLaboral,
   vinculacionActual,
  tuvoContratacion,
  // Empresa contratante del ciclo laboral actual.
  // Se conservan nombres PascalCase y camelCase para compatibilidad.
  IdEmpresaContratante:
    item.IdEmpresaContratante ??
    item.idEmpresaContratante ??
    vinculacionActual?.IdEmpresaContratante ??
    null,
  idEmpresaContratante:
    item.IdEmpresaContratante ??
    item.idEmpresaContratante ??
    vinculacionActual?.IdEmpresaContratante ??
    null,
  CodigoEmpresa:
    item.CodigoEmpresa ??
    item.codigoEmpresa ??
    vinculacionActual?.CodigoEmpresa ??
    '',
  codigoEmpresa:
    item.CodigoEmpresa ??
    item.codigoEmpresa ??
    vinculacionActual?.CodigoEmpresa ??
    '',
  NombreEmpresa:
    item.NombreEmpresa ??
    item.nombreEmpresa ??
    vinculacionActual?.NombreEmpresa ??
    '',
  nombreEmpresa:
    item.NombreEmpresa ??
    item.nombreEmpresa ??
    vinculacionActual?.NombreEmpresa ??
    '',
  LogoEmpresa:
    item.LogoEmpresa ??
    item.logoEmpresa ??
    vinculacionActual?.LogoEmpresa ??
    '',
  logoEmpresa:
    item.LogoEmpresa ??
    item.logoEmpresa ??
    vinculacionActual?.LogoEmpresa ??
    '',

  IdPerfilRQ: item.IdPerfilRQ ?? null,
  CodigoPerfil: item.CodigoPerfil ?? "",
  DescripcionPerfil: item.DescripcionPerfil ?? "",
  NombreZona: item.NombreZona ?? "",
  nombres: item.Nombres ?? item.nombres ?? '',
  apellidos: item.Apellidos ?? item.apellidos ?? '',
  cedula: item.NumeroIdentificacion ?? item.cedula ?? '',
  telefono: item.Telefono ?? item.telefono ?? '',
  celular: item.Celular ?? item.celular ?? '',
  correo: item.Correo ?? item.correo ?? item.Email ?? '',
  direccion: item.Direccion ?? item.direccion ?? '',
  lugarExpedicion: item.LugarExpedicion ?? item.lugarExpedicion ?? '',
  barrio: item.Barrio ?? item.barrio ?? '',
  direccion: item.Direccion ?? item.direccion ?? '',
  fechaNacimiento: item.FechaNacimiento ?? item.fechaNacimiento ?? null,
  fechaIngreso: item.FechaIngreso ?? item.fechaIngreso ?? null,
  cargo: item.Cargo ?? item.CargoPostulado ?? item.IdCargo ?? item.cargo ?? '',
  cliente: item.NombreCliente ?? item.NombreCliente ?? '',
  fechaExpedicion: item.FechaExpedicion ?? item.fechaExpedicion ?? null,
  fechaNacimiento: item.FechaNacimiento ?? item.fechaNacimiento ?? null,
  
    estado:
      item.EstadoProcesoNombre ??
      item.EstadoProceso ??
      item.estado ??
      (item.IdEstadoProceso !== undefined && item.IdEstadoProceso !== null
        ? String(item.IdEstadoProceso)
        : 'Nuevo'),

    fechaRegistro: item.FechaCreacion ?? item.fechaRegistro ?? null,

    rh: item.RH ?? item.rh ?? item.GrupoSanguineo ?? '',
    tallaCamisa: item.TallaCamisa ?? item.tallaCamisa ?? '',
    tallaPantalon: item.TallaPantalon ?? item.tallaPantalon ?? '',
    tallaZapato: item.TallaZapato ?? item.tallaZapato ?? '',

    documentos: item.documentos ?? {},
    nucleoFamiliar: item.nucleoFamiliar ?? item.NucleoFamiliar ?? [],
    referencias: item.referencias ?? item.Referencias ?? [],
    referenciasLaborales: item.referenciasLaborales ?? item.ReferenciasLaborales ?? [],
    experienciaLaboral: item.experienciaLaboral ?? item.ExperienciaLaboral ?? [],
    entrevistas: item.entrevistas ?? item.Entrevistas ?? [],
    historialEstados: item.historialEstados ?? item.HistorialEstados ?? [],
    datos_adicionales: item.datos_adicionales ?? item.datos_adicionales ?? [],
    nombreCargo: item.NombreCargo ?? ''
  };
};

// ✅ MAPA: nombre de estado (texto) -> IdEstadoProceso (entero en BD)
// (según tu tabla EstadoProceso)
const ESTADO_PROCESO_ID = {
  NUEVO: 18,
  ENTREVISTA: 19,
  'ENTREVISTA JEFE INMEDIATO': 20,
  EXAMENES: 21,
  SEGURIDAD: 22,
  'AVANZA A CONTRATACION': 24,
  CONTRATADO: 25,
  REFERENCIACION: 26,
  'DESISTE DEL PROCESO': 27,
  RECHAZADO: 28,
};

// Normaliza: quita tildes, mayúsculas, espacios dobles
const normalizeEstadoKey = (value) => {
  if (value == null) return '';
  return String(value)
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
};

// Convierte estado (texto o número) -> ID entero requerido por backend
const estadoProcesoToId = (estado) => {
  if (estado == null) return null;

  if (typeof estado === 'number' && Number.isFinite(estado)) return estado;

  const raw = String(estado).trim();

  if (/^\d+$/.test(raw)) return Number(raw);

  const key = normalizeEstadoKey(raw);
  return ESTADO_PROCESO_ID[key] ?? null;
};

// 🔑 Devuelve el access token "puro" o `null` si no existe.
const getAccessToken = () => {
  const keys = ['token'];

  for (const key of keys) {
    let raw = localStorage.getItem(key);
    if (!raw) continue;

    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        raw = parsed.access_token || parsed.token || parsed.accessToken || raw;
      }
    } catch (_) {
      // No es JSON, sigue con el valor crudo
    }

    let token = String(raw).trim();
    if (token.toLowerCase().startsWith('bearer ')) token = token.slice(7).trim();
    token = token.replace(/^['"]+|['"]+$/g, '');

    if (token) return token;
  }
  return null;
};

/**
 * Hook principal
 */
export const useAspirantes = ({ paginadoSeleccion = false, listadoContratacion = false, paginadoContratacion = false } = {}) => {
  const paginado = paginadoSeleccion || paginadoContratacion;
  const [aspirantes, setAspirantes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Paginación exclusiva de Selección; los demás consumidores conservan su flujo.
  const [total, setTotal] = useState(0);
  const ultimaConsulta = useRef({});
  const controlador = useRef(null);
  const solicitud = useRef(0);

  // 🧠 Cargar listado desde la API /api/aspirantes (con filtros opcionales)
  const loadAspirantes = useCallback(async (filters = paginado ? ultimaConsulta.current : {}) => {
    let numero;
    let abort;
    if (paginado) {
      ultimaConsulta.current = { ...filters };
      numero = ++solicitud.current;
      controlador.current?.abort();
      abort = new AbortController();
      controlador.current = abort;
    }
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();

      if (paginado) {
        params.set(paginadoContratacion ? 'paginado_contratacion' : 'paginado_seleccion', 'true');
        if (paginadoContratacion) {
          if (filters.empresa) params.set('empresa_contratacion', filters.empresa);
          if (filters.estado) params.set('estado_contratacion', filters.estado);
        }
        params.set('limit', String(filters.limit ?? 10));
        params.set('offset', String(filters.offset ?? 0));
      }

      if (paginadoSeleccion && filters.idPerfilRQ) params.set('id_perfil_rq', String(filters.idPerfilRQ));

      if (listadoContratacion) params.set('listado_contratacion', 'true');

      if (filters.fechaDesde) params.append('fecha_desde', filters.fechaDesde);
      if (filters.fechaHasta) params.append('fecha_hasta', filters.fechaHasta);

      if (filters.idEstado !== undefined && filters.idEstado !== null && String(filters.idEstado).trim() !== '') {
        params.append('id_estado', String(filters.idEstado));
      }

      if (filters.search && String(filters.search).trim()) {
        params.append('search', String(filters.search).trim());
      }

      const token = getAccessToken() || localStorage.getItem('token');

      const url = `${ASPIRANTES_ENDPOINT}${params.toString() ? `?${params.toString()}` : ''}`;

      const headers = {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const resp = await fetch(url, {
        method: 'GET',
        headers,
        ...(abort ? { signal: abort.signal } : {}),
      });

      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        console.error('[useAspirantes] Respuesta no OK:', resp.status, text);
        throw new Error(`Error al cargar aspirantes (${resp.status})`);
      }

      const data = await resp.json();
      if (paginado) {
        if (abort.signal.aborted || numero !== solicitud.current) return;
        if (!Array.isArray(data?.items) || !Number.isInteger(data?.total) || data.total < 0) {
          throw new Error('El backend no devuelve el listado paginado');
        }
        setAspirantes(data.items.map(mapApiAspiranteToFront));
        setTotal(data.total);
        return;
      }
      const mapped = Array.isArray(data) ? data.map(mapApiAspiranteToFront) : [];
      setAspirantes(mapped);
      setTotal(mapped.length);
    } catch (err) {
      if (paginado && (abort.signal.aborted || numero !== solicitud.current)) return;
      console.error('[useAspirantes] Error cargando aspirantes desde API:', err);
      setError(err.message || 'Error cargando aspirantes');

      if (paginado) {
        setAspirantes([]);
        setTotal(0);
        return;
      }

      if (USE_SAMPLE_FALLBACK) {
        console.warn('[useAspirantes] Fallback activado: usando sampleData (solo UI)');
        setAspirantes(sampleData.map(mapApiAspiranteToFront));
      } else {
        setAspirantes([]);
      }
    } finally {
      if (!paginado || numero === solicitud.current) {
        setLoading(false);
      }
    }
  }, [paginado, paginadoSeleccion, listadoContratacion, paginadoContratacion]);

  useEffect(() => {
    if (!paginado) loadAspirantes();
    // En Selección, la vista solicita la página y sus filtros.
    return () => {
      if (paginado) {
        solicitud.current++;
        controlador.current?.abort();
      }
    };
  }, [loadAspirantes, paginado]);

  const cargarListadoContratacionCompleto = async () => {
    const token = getAccessToken();
    const resp = await fetch(`${ASPIRANTES_ENDPOINT}?listado_contratacion=true`, {
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    if (!resp.ok) throw new Error(`Error al consultar listado (${resp.status})`);
    const data = await resp.json();
    if (!Array.isArray(data)) throw new Error('Listado de Contratación inválido');
    return data.map(mapApiAspiranteToFront);
  };

  const saveAspirantesInState = (newAspirantes) => {
    setAspirantes(newAspirantes);
  };

  // ✅ NUEVO: actualizar observaciones de un familiar (PATCH)
  const updateObservacionesNucleoFamiliar = async (idNucleoFamiliar, observaciones) => {
    if (!idNucleoFamiliar) throw new Error('Falta idNucleoFamiliar para actualizar observaciones');

    const token = getAccessToken() || localStorage.getItem('token');
    const url = `${NUCLEO_FAMILIAR_ENDPOINT}/${idNucleoFamiliar}/observaciones`;

    const resp = await fetch(url, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ observaciones: observaciones ?? '' }),
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      console.error('[useAspirantes] Error PATCH observaciones núcleo familiar:', resp.status, text);
      throw new Error(`Error actualizando observaciones (${resp.status})`);
    }

    const updated = await resp.json().catch(() => null);

    setAspirantes((prev) =>
      prev.map((a) => ({
        ...a,
        nucleoFamiliar: Array.isArray(a.nucleoFamiliar)
          ? a.nucleoFamiliar.map((nf) => {
              const id = nf?.IdNucleoFamiliar ?? nf?.idNucleoFamiliar ?? nf?.id;
              if (String(id) === String(idNucleoFamiliar)) {
                return { ...nf, Observaciones: observaciones ?? '', observaciones: observaciones ?? '' };
              }
              return nf;
            })
          : a.nucleoFamiliar,
      })),
    );

    return updated;
  };

  // ✏️ Actualizar un aspirante (optimista + intento de sync con API)
  const updateAspirante = async (updatedAspirante) => {
    const newAspirantes = aspirantes.map((a) =>
      a.id === updatedAspirante.id ? { ...a, ...updatedAspirante } : a
    );
    saveAspirantesInState(newAspirantes);

    try {
      if (!updatedAspirante.id || updatedAspirante.estado === undefined || updatedAspirante.estado === null) {
        console.warn('[useAspirantes] updateAspirante sin id o estado, no se llama a la API', updatedAspirante);
        return;
      }

      const estadoId = estadoProcesoToId(updatedAspirante.estado);
      if (!estadoId) {
        console.warn(
          '[useAspirantes] No se pudo convertir estado a ID. Estado recibido:',
          updatedAspirante.estado,
        );
        return;
      }

      const token = getAccessToken();

      const params = new URLSearchParams({
        nuevo_estado: String(estadoId),
        motivo: updatedAspirante.motivoCambio || updatedAspirante.motivo || 'Cambio de estado desde frontend',
        observaciones: updatedAspirante.observacionesCambio || updatedAspirante.observaciones || '',
        usuario: updatedAspirante.usuarioCambio || 'frontend',
      });

      const url = `${ASPIRANTES_ENDPOINT}/${updatedAspirante.id}/estado/cambiar?${params.toString()}`;

      const headers = {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const resp = await fetch(url, {
        method: 'POST',
        headers,
      });

      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        console.error('[useAspirantes] Error en cambio de estado:', resp.status, text);
      }
    } catch (err) {
      console.error('[useAspirantes] Error sincronizando cambio de estado con API:', err);
    }
  };

  // ➕ Crear aspirante (por ahora solo en front)
  const addAspirante = async (newAspirante) => {
    const localId = -Date.now();

    const aspiranteConId =
      newAspirante.id != null
        ? newAspirante
        : { ...newAspirante, id: localId, idRegistroPersonal: null, isLocal: true };

    const newAspirantes = [...aspirantes, aspiranteConId];
    saveAspirantesInState(newAspirantes);
  };

  return {
    aspirantes,
    total,
    loading,
    error,
    loadAspirantes,
    cargarListadoContratacionCompleto,
    updateAspirante,
    addAspirante,
    updateObservacionesNucleoFamiliar,
    token: getAccessToken(),
  };
};
