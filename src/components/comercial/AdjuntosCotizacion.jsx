import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Paperclip, UploadCloud, FileText, Eye, Download, Trash2,
  Calendar, Clock, User, Loader2, X, ChevronDown, ChevronUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import AlertaComercial from './AlertaComercial';
import { usePermisosComercial } from './PermisosComercial';
import {
  cargarAdjuntosCotizacion,
  listarAdjuntosCotizacion,
  descargarAdjuntoCotizacion,
  eliminarAdjuntoCotizacion,
  obtenerHistorialLead,
} from '@/services/comercialService';

// Mantener sincronizados estos límites y formatos con comercial_routers.py.
// La validación definitiva de permisos, contenido y capacidad sigue en la API.
const MAX_ADJUNTOS = 40;
const MB = 1024 * 1024;
const MAX_ARCHIVO = 50 * MB;
const MAX_CARGA = 150 * MB;
const MAX_CORREO = 15 * MB;

const EXTENSIONES = [
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.csv', '.txt',
  '.jpg', '.jpeg', '.png', '.webp', '.gif',
  '.mp3', '.wav', '.ogg', '.m4a', '.mp4', '.mov', '.webm',
];

const MIME_VISTA = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
};

const extension = (nombre = '') => {
  const valor = String(nombre).trim();
  const punto = valor.lastIndexOf('.');
  return punto > 0 ? valor.slice(punto).toLowerCase() : '';
};

const formatearTamano = (bytes) => {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n >= MB) return `${(n / MB).toLocaleString('es-CO', { maximumFractionDigits: 2 })} MB`;
  if (n >= 1024) return `${(n / 1024).toLocaleString('es-CO', { maximumFractionDigits: 1 })} KB`;
  return `${n} bytes`;
};

const formatearFecha = (valor) => {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleDateString('es-CO', {
    timeZone: 'America/Bogota', day: '2-digit', month: '2-digit', year: 'numeric',
  });
};

const formatearHora = (valor) => {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleTimeString('es-CO', {
    timeZone: 'America/Bogota', hour: 'numeric', minute: '2-digit', hour12: true,
  });
};

const validarSeleccion = (archivos, activos) => {
  if (!archivos.length) return 'Seleccione al menos un archivo.';
  if (activos + archivos.length > MAX_ADJUNTOS) {
    return `Solo puede cargar ${Math.max(0, MAX_ADJUNTOS - activos)} archivo(s) más en esta cotización.`;
  }
  let total = 0;
  for (const archivo of archivos) {
    const nombre = archivo.name.trim();
    if (!nombre || Array.from(nombre).length > 250 || /[\x00-\x1f\x7f]/.test(nombre)) {
      return `Nombre de archivo no válido: ${archivo.name}.`;
    }
    if (!EXTENSIONES.includes(extension(nombre))) return `Formato no autorizado: ${nombre}.`;
    if (!archivo.size) return `El archivo ${nombre} está vacío.`;
    if (archivo.size > MAX_ARCHIVO) return `El archivo ${nombre} supera los 50 MB.`;
    total += archivo.size;
  }
  if (total > MAX_CARGA) return 'La selección supera los 150 MB permitidos por carga.';
  return '';
};

const filtrarAdjuntosCotizacion = (lista, idCotizacion) => {
  // Los IDs de adjuntos generales y de otras cotizaciones pueden coincidir.
  // Nunca mostrar una respuesta que no pertenezca íntegramente a esta oferta.
  if (!Array.isArray(lista) || lista.some((item) => item.IdCotizacion !== idCotizacion)) {
    throw new Error('La respuesta contiene documentos que no corresponden a esta cotización.');
  }
  return lista.filter((item) => item.Activo === true);
};

const mimeVista = (adjunto) => {
  const esperado = MIME_VISTA[extension(adjunto.NombreOriginal)];
  return esperado && adjunto.TipoMime === esperado ? esperado : null;
};

const guardarBlob = (blob, nombre) => {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  try {
    enlace.click();
  } finally {
    enlace.remove();
    // Dar tiempo al navegador para iniciar la descarga antes de liberar el Blob.
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
};

const AdjuntosCotizacionContenido = ({ idLead, idCotizacion, esFinal = false, soloExistentes = false, onResumen }) => {
  const { puedeConsultar, puedeGestionar } = usePermisosComercial();
  const puedeModificar = puedeConsultar && puedeGestionar && !esFinal;

  const [adjuntos, setAdjuntos] = useState([]);
  const [nombres, setNombres] = useState({});
  const [seleccion, setSeleccion] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [errorNombres, setErrorNombres] = useState('');
  const [operacion, setOperacion] = useState('');
  const [alerta, setAlerta] = useState(null);
  const [objetivoEliminar, setObjetivoEliminar] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState('');
  const [vista, setVista] = useState(null);

  useEffect(() => {
    onResumen?.({ idCotizacion, adjuntos, cargando, error, ocupado: Boolean(operacion) });
  }, [idCotizacion, adjuntos, cargando, error, operacion, onResumen]);

  const entrada = useRef(null);
  const ciclo = useRef(0);
  const solicitud = useRef(0);
  const bloqueo = useRef(false);
  const urlVista = useRef(null);
  const sesionVigente = useRef(null);
  const permisosVigentes = useRef({ puedeConsultar, puedeModificar });

  permisosVigentes.current = { puedeConsultar, puedeModificar };

  const cerrarVista = useCallback(() => {
    if (urlVista.current) {
      URL.revokeObjectURL(urlVista.current);
      urlVista.current = null;
    }
    setVista(null);
  }, []);

  const sigueVigente = useCallback((generacion) =>
    generacion === ciclo.current &&
    permisosVigentes.current.puedeConsultar &&
    Boolean(sesionVigente.current) &&
    sesionVigente.current === localStorage.getItem('token'), []);

  const recargar = useCallback(async () => {
    const generacion = ciclo.current;
    if (!idLead || !idCotizacion || !sigueVigente(generacion)) return;
    const numero = ++solicitud.current;
    const vigente = () => sigueVigente(generacion) && numero === solicitud.current;

    setCargando(true);
    setError('');
    setErrorNombres('');

    // El listado devuelve IdUsuarioCarga, no el nombre. El historial autorizado
    // ya devuelve IdUsuarioEvento y NombreUsuarioEvento de la misma tabla Usuario.
    // Solo conservamos el mapa de nombres; no mostramos la auditoría técnica.
    try {
      const [lista, historial] = await Promise.allSettled([
        listarAdjuntosCotizacion(idLead, idCotizacion),
        obtenerHistorialLead(idLead),
      ]);
      if (!vigente()) return;

      if (lista.status !== 'fulfilled' || !Array.isArray(lista.value)) {
        setAdjuntos([]);
        setNombres({});
        setError(lista.reason?.message || 'No fue posible consultar los documentos.');
        return;
      }

      const activos = filtrarAdjuntosCotizacion(lista.value, idCotizacion);
      setAdjuntos(activos);
      const mapa = Object.create(null);
      if (historial.status === 'fulfilled' && Array.isArray(historial.value)) {
        for (const evento of historial.value) {
          if (evento.IdUsuarioEvento && evento.NombreUsuarioEvento) {
            mapa[String(evento.IdUsuarioEvento)] = evento.NombreUsuarioEvento;
          }
        }
      }
      setNombres(mapa);
      if (activos.some((item) => !mapa[String(item.IdUsuarioCarga)])) {
        setErrorNombres('No fue posible recuperar el nombre de uno o más usuarios. Puede reintentar la consulta.');
      }
    } catch (err) {
      if (vigente()) {
        setAdjuntos([]);
        setNombres({});
        setError(err.message || 'No fue posible consultar los documentos.');
      }
    } finally {
      if (vigente()) setCargando(false);
    }
  }, [idLead, idCotizacion, sigueVigente]);

  useEffect(() => {
    ciclo.current += 1;
    sesionVigente.current = localStorage.getItem('token');
    bloqueo.current = false;
    setAdjuntos([]);
    setNombres({});
    setSeleccion([]);
    setAlerta(null);
    setObjetivoEliminar(null);
    setMotivo('');
    setErrorMotivo('');
    setOperacion('');
    setError('');
    setErrorNombres('');
    cerrarVista();

    if (idLead && idCotizacion && puedeConsultar) {
      recargar();
    } else {
      setCargando(false);
    }

    return () => {
      ciclo.current += 1;
      solicitud.current += 1;
      sesionVigente.current = null;
      if (urlVista.current) {
        URL.revokeObjectURL(urlVista.current);
        urlVista.current = null;
      }
    };
  }, [idLead, idCotizacion, puedeConsultar, recargar, cerrarVista]);

  useEffect(() => {
    if (!puedeModificar) {
      setSeleccion([]);
      setObjetivoEliminar(null);
      setMotivo('');
      setErrorMotivo('');
      if (entrada.current) entrada.current.value = '';
    }
  }, [puedeModificar]);

  const mostrarError = (titulo, err) => setAlerta({
    tipo: 'error', titulo, mensaje: err?.message || 'Intente nuevamente.',
  });

  const advertir = (mensaje) => setAlerta({
    tipo: 'advertencia', titulo: 'Revise la selección', mensaje,
  });

  const seleccionarArchivos = (event) => {
    const archivos = Array.from(event.target.files || []);
    event.target.value = '';
    if (!puedeModificar || bloqueo.current || cargando || error || !archivos.length) return;
    // Se añaden archivos en varias selecciones, sin duplicar la misma selección.
    const nuevos = [...seleccion];
    for (const archivo of archivos) {
      if (!nuevos.some((item) =>
        item.name === archivo.name &&
        item.size === archivo.size &&
        item.lastModified === archivo.lastModified &&
        item.type === archivo.type
      )) nuevos.push(archivo);
    }
    const problema = validarSeleccion(nuevos, adjuntos.length);
    if (problema) {
      advertir(problema);
      return;
    }
    setSeleccion(nuevos);
  };

  const ejecutar = async (tipo, requiereGestion, accion, tituloError) => {
    const generacion = ciclo.current;
    if (bloqueo.current || !sigueVigente(generacion) ||
        (requiereGestion && !permisosVigentes.current.puedeModificar)) return;
    bloqueo.current = true;
    setOperacion(tipo);

    try {
      await accion(() => sigueVigente(generacion));
    } catch (err) {
      if (sigueVigente(generacion)) mostrarError(tituloError, err);
    } finally {
      if (generacion === ciclo.current) {
        bloqueo.current = false;
        if (sigueVigente(generacion)) setOperacion('');
      }
    }
  };

  const cargar = (event) => {
    event.preventDefault();
    if (!puedeModificar || bloqueo.current || cargando || error) return;
    const problema = validarSeleccion(seleccion, adjuntos.length);
    if (problema) {
      advertir(problema);
      return;
    }

    const archivos = [...seleccion];
    ejecutar('carga', true, async (vigente) => {
      await cargarAdjuntosCotizacion(idLead, idCotizacion, archivos);
      if (!vigente()) return;
      setSeleccion([]);
      if (entrada.current) entrada.current.value = '';
      setAlerta({
        tipo: 'exito',
        titulo: '¡Documentos cargados!',
        mensaje: `Se guardaron correctamente ${archivos.length} archivo(s).`,
      });
      await recargar();
    }, 'No fue posible cargar los documentos');
  };

  const descargar = (adjunto) => {
    ejecutar('descarga', false, async (vigente) => {
      const blob = await descargarAdjuntoCotizacion(idLead, idCotizacion, adjunto.IdAdjunto, false);
      if (vigente()) guardarBlob(blob, adjunto.NombreOriginal);
    }, 'No fue posible descargar el archivo');
  };

  const visualizar = (adjunto) => {
    const mime = mimeVista(adjunto);
    if (!mime) return;
    ejecutar('vista', false, async (vigente) => {
      const blob = await descargarAdjuntoCotizacion(idLead, idCotizacion, adjunto.IdAdjunto, true);
      if (!vigente()) return;
      if (blob.type.toLowerCase() !== mime) {
        throw new Error('El formato recibido no admite vista previa. Utilice la opción Descargar.');
      }
      cerrarVista();
      const url = URL.createObjectURL(blob);
      urlVista.current = url;
      setVista({ adjunto, mime, url });
    }, 'No fue posible visualizar el archivo');
  };

  const solicitarEliminar = (adjunto) => {
    if (!puedeModificar || bloqueo.current || cargando || error) return;
    setMotivo('');
    setErrorMotivo('');
    setObjetivoEliminar(adjunto);
  };

  const cancelarEliminar = () => {
    setObjetivoEliminar(null);
    setMotivo('');
    setErrorMotivo('');
  };

  const confirmarEliminar = () => {
    if (!puedeModificar || !objetivoEliminar || bloqueo.current) return;
    const texto = motivo.trim();
    if (!texto) {
      setErrorMotivo('Escriba el motivo de eliminación.');
      return;
    }
    const adjunto = objetivoEliminar;
    cancelarEliminar();
    ejecutar('eliminar', true, async (vigente) => {
      await eliminarAdjuntoCotizacion(idLead, idCotizacion, adjunto.IdAdjunto, texto);
      if (!vigente()) return;
      setAlerta({
        tipo: 'exito',
        titulo: '¡Documento eliminado!',
        mensaje: 'El documento se retiró del listado y se conservó su trazabilidad.',
      });
      await recargar();
    }, 'No fue posible eliminar el documento');
  };

  if (!puedeConsultar) return null;

  const ocupado = Boolean(operacion);
  const restantes = Math.max(0, MAX_ADJUNTOS - adjuntos.length);
  const totalSeleccion = seleccion.reduce((total, archivo) => total + archivo.size, 0);
  const totalActivos = adjuntos.reduce((total, archivo) => total + Number(archivo.TamanoBytes), 0);
  const idMotivo = `motivo-eliminar-adjunto-cotizacion-${idLead}-${idCotizacion}`;
  const idErrorMotivo = `error-motivo-adjunto-cotizacion-${idLead}-${idCotizacion}`;
  const deshabilitarCarga = ocupado || cargando || Boolean(error) || restantes === 0;

  return (
    <section className="mt-3 w-full min-w-0 rounded-lg border border-gray-200 bg-white p-3 sm:p-4">
      <p className="mb-4 text-xs text-gray-600">
        Los documentos de esta cotización son independientes de los adjuntos generales del Lead.
        Para el envío de correo se requiere al menos un archivo y un máximo total de 15 MB.
      </p>

      {puedeModificar && !soloExistentes && (
        <form onSubmit={cargar} className="mb-6 space-y-3">
          <div className="rounded-lg border border-dashed border-gray-300 p-3 text-center sm:p-4">
            <UploadCloud className="mx-auto mb-2 h-8 w-8 text-emerald-700" />
            <p className="font-medium text-gray-800">Seleccionar archivos</p>
            <p className="mt-1 text-xs text-gray-500">PDF, Word, Excel, PowerPoint, texto, imágenes, audios y videos.</p>
            <p className="mt-1 text-xs text-gray-500">Máximo 40 activos por cotización, 50 MB por archivo y 150 MB por carga.</p>
            <input
              ref={entrada}
              type="file"
              multiple
              accept={EXTENSIONES.join(',')}
              className="hidden"
              onChange={seleccionarArchivos}
              disabled={deshabilitarCarga}
              aria-label="Seleccionar documentos de la cotización"
            />
            <Button
              type="button"
              variant="outline"
              disabled={deshabilitarCarga}
              onClick={() => entrada.current?.click()}
              className="mt-4 w-full sm:w-auto"
            >
              <Paperclip className="mr-2 h-4 w-4" />
              {seleccion.length ? 'Agregar archivos' : 'Seleccionar archivos'}
            </Button>
            {restantes === 0 && !cargando && !error && (
              <p className="mt-3 text-sm font-medium text-amber-700">Se alcanzó el máximo de documentos activos.</p>
            )}
          </div>

          {seleccion.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">
                {seleccion.length} archivo(s) por cargar · {formatearTamano(totalSeleccion)}
              </p>
              {seleccion.map((archivo, indice) => (
                <div key={`${archivo.name}-${archivo.lastModified}-${indice}`}
                  className="flex min-w-0 items-center gap-3 rounded-lg border border-gray-200 p-3">
                  <FileText className="h-5 w-5 shrink-0 text-emerald-700" />
                  <div className="min-w-0 flex-1">
                    <p className="break-all text-sm font-medium text-gray-800">{archivo.name}</p>
                    <p className="text-xs text-gray-500">{formatearTamano(archivo.size)}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={ocupado}
                    aria-label={`Retirar ${archivo.name} de la selección`}
                    onClick={() => setSeleccion((actual) => actual.filter((_, i) => i !== indice))}
                    className="shrink-0 p-2"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {seleccion.length > 0 && (
              <Button type="button" variant="outline" disabled={ocupado} onClick={() => setSeleccion([])}>
                Limpiar selección
              </Button>
            )}
            <Button
              type="submit"
              disabled={deshabilitarCarga || seleccion.length === 0}
              className="w-full bg-emerald-700 text-white hover:bg-emerald-800 sm:w-auto"
            >
              {operacion === 'carga' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {operacion === 'carga' ? 'Cargando documentos...' : 'Cargar documentos'}
            </Button>
          </div>
        </form>
      )}

      <div className={puedeModificar && !soloExistentes ? 'border-t border-gray-200 pt-5' : ''}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-gray-900">Documentos de esta cotización</h4>
          {!cargando && !error && (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              {adjuntos.length} archivo(s) · {formatearTamano(totalActivos)}
            </span>
          )}
        </div>

        {!cargando && !error && totalActivos > MAX_CORREO && (
          <div role="status" className="mb-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            Los documentos activos superan los 15 MB permitidos para envío por correo. Deberá reducir su tamaño total antes de enviar la cotización.
          </div>
        )}

        {errorNombres && !cargando && !error && (
          <div role="status" className="mb-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            {errorNombres}{' '}
            <button type="button" disabled={ocupado} onClick={recargar} className="font-semibold underline">Reintentar</button>
          </div>
        )}

        {cargando ? (
          <div role="status" className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" /> Consultando documentos...
          </div>
        ) : error ? (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
            <button type="button" disabled={ocupado} onClick={recargar} className="mt-2 font-semibold underline">Reintentar</button>
          </div>
        ) : adjuntos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">
            Todavía no se han cargado documentos para esta cotización.
          </div>
        ) : (
          <div className="space-y-3">
            {adjuntos.map((adjunto) => (
              <article key={adjunto.IdAdjunto}
                className="min-w-0 rounded-xl border border-gray-200 border-l-4 border-l-emerald-600 bg-gray-50 p-4">
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <FileText className="mt-1 h-6 w-6 shrink-0 text-emerald-700" />
                    <div className="min-w-0">
                      <p className="break-all text-sm font-semibold text-gray-900">{adjunto.NombreOriginal}</p>
                      <p className="mt-1 text-xs text-gray-500">{formatearTamano(adjunto.TamanoBytes)} · {extension(adjunto.NombreOriginal).slice(1).toUpperCase()}</p>
                    </div>
                  </div>
                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    {mimeVista(adjunto) && (
                      <Button type="button" variant="outline" size="sm" disabled={ocupado}
                        aria-label={`Ver ${adjunto.NombreOriginal}`} onClick={() => visualizar(adjunto)}>
                        <Eye className="mr-1 h-4 w-4" /> Ver
                      </Button>
                    )}
                    <Button type="button" variant="outline" size="sm" disabled={ocupado}
                      aria-label={`Descargar ${adjunto.NombreOriginal}`} onClick={() => descargar(adjunto)}>
                      <Download className="mr-1 h-4 w-4" /> Descargar
                    </Button>
                    {puedeModificar && (
                      <Button type="button" variant="outline" size="sm" disabled={ocupado}
                        aria-label={`Eliminar ${adjunto.NombreOriginal}`}
                        onClick={() => solicitarEliminar(adjunto)}
                        className="border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800">
                        <Trash2 className="mr-1 h-4 w-4" /> Eliminar
                      </Button>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-gray-200 pt-3 text-xs text-gray-600">
                  <span className="flex min-w-0 items-center gap-2">
                    <User className="h-4 w-4 shrink-0 text-emerald-700" />
                    <span className="break-words">
                      {nombres[String(adjunto.IdUsuarioCarga)] || 'Nombre de usuario no disponible'}
                    </span>
                  </span>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 shrink-0" /> {formatearFecha(adjunto.FechaCarga)}
                    </span>
                    <span className="flex items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0" /> {formatearHora(adjunto.FechaCarga)}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {ocupado && operacion !== 'carga' && (
          <p role="status" className="mt-3 flex items-center gap-2 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            {operacion === 'vista' ? 'Preparando vista previa...' :
              operacion === 'descarga' ? 'Preparando descarga...' : 'Eliminando documento...'}
          </p>
        )}
        {!cargando && !error && adjuntos.some((adjunto) => !mimeVista(adjunto)) && (
          <p className="mt-3 text-xs text-gray-500">Los archivos sin vista previa disponible se pueden descargar.</p>
        )}
      </div>

      <AlertaComercial
        abierta={Boolean(objetivoEliminar) && puedeModificar}
        tipo="advertencia"
        titulo="Eliminar documento"
        mensaje={objetivoEliminar ? `¿Desea eliminar “${objetivoEliminar.NombreOriginal}”?` : ''}
        detalle={
          <div className="space-y-2 text-left">
            <label htmlFor={idMotivo} className="block font-medium">Motivo de eliminación *</label>
            <textarea
              id={idMotivo}
              rows={3}
              value={motivo}
              onChange={(event) => {
                setMotivo(event.target.value);
                setErrorMotivo('');
              }}
              aria-invalid={Boolean(errorMotivo)}
              aria-describedby={errorMotivo ? idErrorMotivo : undefined}
              placeholder="Escriba el motivo de eliminación..."
              className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
            />
            {errorMotivo && <p id={idErrorMotivo} role="alert" className="text-xs text-red-700">{errorMotivo}</p>}
          </div>
        }
        onCerrar={cancelarEliminar}
        onConfirmar={confirmarEliminar}
        textoConfirmar="Eliminar"
        textoCancelar="Cancelar"
      />

      <AlertaComercial
        abierta={Boolean(alerta)}
        tipo={alerta?.tipo}
        titulo={alerta?.titulo}
        mensaje={alerta?.mensaje}
        onCerrar={() => setAlerta(null)}
      />

      <Dialog open={Boolean(vista)} onOpenChange={(open) => { if (!open) cerrarVista(); }}>
        <DialogContent className="flex max-h-[90vh] w-[calc(100%-2rem)] max-w-4xl flex-col overflow-y-auto rounded-xl bg-white p-4 sm:p-6">
          <DialogTitle className="break-all pr-6 text-lg font-bold">Vista previa</DialogTitle>
          <DialogDescription className="break-all pr-6">{vista?.adjunto.NombreOriginal}</DialogDescription>
          {vista && (
            <div className="min-w-0 space-y-3">
              {vista.mime === 'application/pdf' ? (
                <iframe title={vista.adjunto.NombreOriginal} src={vista.url}
                  referrerPolicy="no-referrer" className="h-[58vh] w-full rounded-lg border" />
              ) : vista.mime.startsWith('image/') ? (
                <img src={vista.url} alt={vista.adjunto.NombreOriginal}
                  className="mx-auto max-h-[58vh] max-w-full rounded-lg object-contain" />
              ) : vista.mime.startsWith('audio/') ? (
                <audio src={vista.url} controls preload="metadata" className="w-full" />
              ) : (
                <video src={vista.url} controls preload="metadata"
                  className="mx-auto max-h-[58vh] w-full rounded-lg bg-black" />
              )}
              <p className="text-xs text-gray-500">Si el navegador no reproduce o muestra el archivo, puede descargarlo.</p>
              <div className="flex flex-wrap justify-end gap-2">
                <a href={vista.url} download={vista.adjunto.NombreOriginal}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50">
                  <Download className="h-4 w-4" /> Descargar
                </a>
                <Button type="button" variant="outline" onClick={cerrarVista}>Cerrar</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

// El panel se carga al abrirse por primera vez. Al cerrarlo conservamos la
// selección y el estado de la carga, evitando perder archivos aún no guardados.
const AdjuntosCotizacion = ({ idLead, idCotizacion, esFinal = false, integrado = false, soloExistentes = false, onResumen }) => {
  const { puedeConsultar } = usePermisosComercial();
  const [abierto, setAbierto] = useState(false);
  const [iniciado, setIniciado] = useState(false);
  const panelId = `panel-adjuntos-cotizacion-${idLead}-${idCotizacion}`;

  const alternar = () => {
    if (!abierto) setIniciado(true);
    setAbierto((anterior) => !anterior);
  };

  if (!puedeConsultar || !idLead || !idCotizacion) return null;

  if (integrado) {
    return (
      <AdjuntosCotizacionContenido
        key={`${idLead}-${idCotizacion}`}
        idLead={idLead}
        idCotizacion={idCotizacion}
        esFinal={esFinal}
        soloExistentes={soloExistentes}
        onResumen={onResumen}
      />
    );
  }

  return (
    <div className="mt-4 min-w-0 border-t border-gray-200 pt-3">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-expanded={abierto}
        aria-controls={panelId}
        onClick={alternar}
        className="flex w-full justify-between gap-2 sm:w-auto"
      >
        <span className="flex items-center gap-2">
          <Paperclip className="h-4 w-4 text-emerald-700" />
          Ver documentos de la cotización
        </span>
        {abierto ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </Button>
      <div id={panelId} hidden={!abierto}>
        {iniciado && (
          <AdjuntosCotizacionContenido
            key={`${idLead}-${idCotizacion}`}
            idLead={idLead}
            idCotizacion={idCotizacion}
            esFinal={esFinal}
            soloExistentes={soloExistentes}
            onResumen={onResumen}
          />
        )}
      </div>
    </div>
  );
};

export default AdjuntosCotizacion;
