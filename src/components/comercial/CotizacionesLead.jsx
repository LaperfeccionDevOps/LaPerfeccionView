import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FileText, Plus, Pencil, User, Calendar, Clock, Loader2, Paperclip, X, Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import AlertaComercial from './AlertaComercial';
import AdjuntosCotizacion from './AdjuntosCotizacion';
import { usePermisosComercial } from './PermisosComercial';
import {
  listarCotizaciones,
  crearCotizacion,
  actualizarCotizacion,
  obtenerCotizacion, obtenerLead, cargarAdjuntosCotizacion, listarAdjuntosCotizacion,
  listarEnviosCotizacion, enviarCotizacion,
} from '@/services/comercialService';

const formularioVacio = () => ({
  NumeroOferta: '',
  ValorAntesIVA: '',
  Observaciones: '',
});

const claseCampo = 'w-full min-w-0 rounded-lg border border-gray-300 bg-white p-3 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-gray-50 disabled:text-gray-600';

// PostgreSQL NUMERIC(18,2) y Pydantic Decimal: conservar el valor como texto.
// Acepta coma o punto decimal, sin separadores de miles ni notación científica.
const normalizarValor = (entrada) => {
  const texto = String(entrada ?? '').trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(texto)) return null;
  const [parteEntera, decimales = ''] = texto.replace(',', '.').split('.');
  const entero = parteEntera.replace(/^0+(?=\d)/, '');
  if (entero.length > 16) return null;
  return entero + '.' + decimales.padEnd(2, '0');
};

const formatoValor = (valor) => {
  const normalizado = normalizarValor(valor);
  if (normalizado === null) return '—';
  const [entero, decimales] = normalizado.split('.');
  return '$ ' + entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + decimales;
};

const formatoFecha = (valor) => {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleDateString('es-CO', {
    timeZone: 'America/Bogota', day: '2-digit', month: '2-digit', year: 'numeric',
  });
};

const formatoHora = (valor) => {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleTimeString('es-CO', {
    timeZone: 'America/Bogota', hour: 'numeric', minute: '2-digit', hour12: true,
  });
};

const prepararDatos = (formulario) => {
  const numero = String(formulario.NumeroOferta ?? '').trim();
  if (!numero || Array.from(numero).length > 100) {
    throw new Error('Diligencie el número de oferta, con máximo 100 caracteres.');
  }
  const valor = normalizarValor(formulario.ValorAntesIVA);
  if (valor === null) {
    throw new Error('Diligencie un valor antes de IVA mayor o igual a cero, sin separadores de miles y con máximo dos decimales.');
  }
  return {
    NumeroOferta: numero,
    ValorAntesIVA: valor,
    Observaciones: String(formulario.Observaciones ?? '').trim() || null,
  };
};

const obtenerCambios = (original, datos) => {
  const cambios = {};
  if (datos.NumeroOferta !== original.NumeroOferta) cambios.NumeroOferta = datos.NumeroOferta;
  if (datos.ValorAntesIVA !== normalizarValor(original.ValorAntesIVA)) cambios.ValorAntesIVA = datos.ValorAntesIVA;
  if (datos.Observaciones !== (original.Observaciones ?? null)) cambios.Observaciones = datos.Observaciones;
  return cambios;
};

const MB = 1024 * 1024;
const MAX_CORREO = 15 * MB;
const MAX_DOCUMENTOS = 40;
const EXTENSIONES = [
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.csv', '.txt',
  '.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp3', '.wav', '.ogg', '.m4a',
  '.mp4', '.mov', '.webm',
];
const ESTADOS_BLOQUEADOS = new Set(['PENDIENTE', 'ENVIADO', 'INDETERMINADO']);
const ESTADOS_FINALES = new Set(['GANADA', 'PERDIDA', 'CANCELADA', 'NO_COTIZADO']);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const bytesTexto = (bytes) => {
  const n = Number(bytes);
  return n >= MB ? (n / MB).toLocaleString('es-CO', { maximumFractionDigits: 2 }) + ' MB'
    : n >= 1024 ? (n / 1024).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' KB'
    : n + ' bytes';
};

const validarDocumentos = (guardados, nuevos, exigirAlMenosUno = true) => {
  if (exigirAlMenosUno && !guardados.length && !nuevos.length) {
    throw new Error('Adjunte al menos un documento de la cotización.');
  }
  if (guardados.length + nuevos.length > MAX_DOCUMENTOS) {
    throw new Error('Máximo 40 documentos activos por cotización.');
  }
  let peso = guardados.reduce((total, item) => total + Number(item.TamanoBytes), 0);
  if (!Number.isFinite(peso) || peso < 0) throw new Error('No fue posible comprobar el peso de los documentos guardados.');
  for (const archivo of nuevos) {
    const nombre = archivo.name.trim();
    const punto = nombre.lastIndexOf('.');
    const extension = punto > 0 ? nombre.slice(punto).toLowerCase() : '';
    if (!nombre || Array.from(nombre).length > 250 || /[\x00-\x1f\x7f]/.test(nombre)) {
      throw new Error('Nombre de archivo no válido: ' + nombre);
    }
    if (!EXTENSIONES.includes(extension)) throw new Error('Formato no autorizado: ' + nombre);
    if (!archivo.size || archivo.size > 50 * MB) throw new Error('Tamaño de archivo no válido: ' + nombre);
    peso += archivo.size;
  }
  if (peso > MAX_CORREO) throw new Error('El peso total de los documentos para enviar no puede superar los 15 MB.');
  return peso;
};

const obtenerActivos = (respuesta, idCotizacion) => {
  if (!Array.isArray(respuesta) || respuesta.some((item) => item.IdCotizacion !== idCotizacion)) {
    throw new Error('No fue posible verificar los documentos de esta cotización.');
  }
  return respuesta.filter((item) => item.Activo === true);
};

const firmaDocumentos = (documentos) => JSON.stringify(documentos.map((item) => [
  item.IdAdjunto, item.NombreOriginal, Number(item.TamanoBytes),
]).sort((a, b) => a[0] - b[0]));

const estadoEnvio = (envios) => {
  if (!Array.isArray(envios) || envios.some(item => !['PENDIENTE', 'ENVIADO', 'FALLIDO', 'INDETERMINADO'].includes(item.EstadoEnvio))) return 'DESCONOCIDO';
  const bloqueo = envios.find((item) => ESTADOS_BLOQUEADOS.has(item.EstadoEnvio));
  return bloqueo ? bloqueo.EstadoEnvio : envios.some((item) => item.EstadoEnvio === 'FALLIDO') ? 'FALLIDO' : 'SIN_ENVIO';
};

const CotizacionesLead = ({ idLead, esFinal = false, correoLead = null, idCotizacionAceptada = null, onLeadActualizado }) => {
  const { puedeConsultar, puedeGestionar } = usePermisosComercial();
  const puedeModificar = puedeConsultar && puedeGestionar && !esFinal;

  const [cotizaciones, setCotizaciones] = useState([]);
  const [estadosEnvio, setEstadosEnvio] = useState({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [etapa, setEtapa] = useState('');
  const [error, setError] = useState('');
  const [errorCampo, setErrorCampo] = useState('');
  const [alerta, setAlerta] = useState(null);
  const [modo, setModo] = useState(null);
  const [original, setOriginal] = useState(null);
  const [formulario, setFormulario] = useState(formularioVacio);
  const [archivos, setArchivos] = useState([]);
  const [resumenAdjuntos, setResumenAdjuntos] = useState(null);
  const [confirmacion, setConfirmacion] = useState(null);

  const ciclo = useRef(0);
  const solicitud = useRef(0);
  const bloqueo = useRef(false);
  const sesion = useRef(null);
  const formularioRef = useRef(null);
  const entradaArchivos = useRef(null);
  const permisos = useRef({ puedeConsultar, puedeModificar });
  permisos.current = { puedeConsultar, puedeModificar };

  const vigente = useCallback((generacion) =>
    generacion === ciclo.current &&
    permisos.current.puedeConsultar &&
    Boolean(sesion.current) &&
    sesion.current === localStorage.getItem('token'), []);

  const cerrarFormulario = useCallback(() => {
    setModo(null);
    setOriginal(null);
    setFormulario(formularioVacio());
    setArchivos([]);
    setResumenAdjuntos(null);
    setErrorCampo('');
    setConfirmacion(null);
    if (entradaArchivos.current) entradaArchivos.current.value = '';
  }, []);

  const recargar = useCallback(async () => {
    const generacion = ciclo.current;
    if (!idLead || !vigente(generacion)) return;
    const numero = ++solicitud.current;
    const solicitudVigente = () => vigente(generacion) && numero === solicitud.current;
    setCargando(true);
    setError('');
    try {
      const datos = await listarCotizaciones(idLead);
      if (!solicitudVigente()) return;
      if (!Array.isArray(datos)) throw new Error('La respuesta de cotizaciones no es válida.');
      const resultados = await Promise.allSettled(datos.map(async (item) => ({
        id: item.IdCotizacion,
        estado: item.EstadoCotizacion === 'ENVIADA'
          ? 'ENVIADO' : estadoEnvio(await listarEnviosCotizacion(idLead, item.IdCotizacion)),
      })));
      if (!solicitudVigente()) return;
      const mapa = {};
      resultados.forEach((r, i) => {
        mapa[datos[i].IdCotizacion] = r.status === 'fulfilled' ? r.value.estado : 'DESCONOCIDO';
      });
      setCotizaciones(datos);
      setEstadosEnvio(mapa);
    } catch (err) {
      if (solicitudVigente()) setError(err.message || 'No fue posible consultar las cotizaciones.');
    } finally {
      if (solicitudVigente()) setCargando(false);
    }
  }, [idLead, vigente]);

  useEffect(() => {
    ciclo.current += 1;
    sesion.current = localStorage.getItem('token');
    bloqueo.current = false;
    setCotizaciones([]);
    setEstadosEnvio({});
    setGuardando(false);
    setEtapa('');
    setError('');
    setAlerta(null);
    cerrarFormulario();
    if (idLead && puedeConsultar) recargar();
    else setCargando(false);
    return () => {
      ciclo.current += 1;
      solicitud.current += 1;
      sesion.current = null;
    };
  }, [idLead, puedeConsultar, recargar, cerrarFormulario]);

  useEffect(() => {
    if (!puedeModificar && !guardando) cerrarFormulario();
  }, [puedeModificar, guardando, cerrarFormulario]);

  useEffect(() => {
    if (modo) formularioRef.current?.scrollIntoView({ block: 'nearest' });
  }, [modo]);

  const adjuntosGuardados = resumenAdjuntos?.idCotizacion === original?.IdCotizacion
    ? (resumenAdjuntos?.adjuntos || []) : [];
  const verificandoAdjuntos = Boolean(original && (
    !resumenAdjuntos || resumenAdjuntos.idCotizacion !== original.IdCotizacion ||
    resumenAdjuntos.cargando || resumenAdjuntos.error || resumenAdjuntos.ocupado
  ));
  const existeEnvioBloqueado = cotizaciones.some(item => {
    const estado = estadosEnvio[item.IdCotizacion];
    return estado === 'DESCONOCIDO' || estado === 'PENDIENTE' || estado === 'INDETERMINADO' ||
      (estado === 'ENVIADO' && item.EstadoCotizacion !== 'ENVIADA');
  });

  const abrirNueva = () => {
    if (!puedeModificar || cargando || error || bloqueo.current || existeEnvioBloqueado) return;
    cerrarFormulario();
    setModo('crear');
  };

  const abrirEdicion = (cotizacion) => {
    const estado = estadosEnvio[cotizacion.IdCotizacion];
    if (!puedeModificar || cargando || error || bloqueo.current || existeEnvioBloqueado ||
        cotizacion.EstadoCotizacion !== 'BORRADOR' ||
        !['SIN_ENVIO', 'FALLIDO'].includes(estado)) return;
    cerrarFormulario();
    setOriginal(cotizacion);
    setFormulario({
      NumeroOferta: cotizacion.NumeroOferta ?? '',
      ValorAntesIVA: normalizarValor(cotizacion.ValorAntesIVA)?.replace('.', ',') ?? '',
      Observaciones: cotizacion.Observaciones ?? '',
    });
    setModo('editar');
  };

  const cambiar = (event) => {
    const { name, value } = event.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
    setErrorCampo('');
  };

  const seleccionar = (event) => {
    const nuevos = Array.from(event.target.files || []);
    event.target.value = '';
    if (!puedeModificar || guardando || verificandoAdjuntos || !nuevos.length) return;
    const combinados = [...archivos];
    for (const archivo of nuevos) {
      if (!combinados.some((item) => item.name === archivo.name &&
          item.size === archivo.size && item.lastModified === archivo.lastModified)) combinados.push(archivo);
    }
    try {
      validarDocumentos(adjuntosGuardados, combinados, false);
      setArchivos(combinados);
      setErrorCampo('');
    } catch (err) {
      setErrorCampo(err.message);
    }
  };

  const solicitarCotizar = (event) => {
    event.preventDefault();
    if (!vigente(ciclo.current) || !puedeModificar || !modo || cargando || error ||
        bloqueo.current || verificandoAdjuntos || existeEnvioBloqueado) return;
    try {
      const datos = prepararDatos(formulario);
      const correo = String(correoLead ?? '').trim();
      if (!EMAIL.test(correo)) throw new Error('Registre un correo válido en la información general del Lead antes de cotizar.');
      const peso = validarDocumentos(adjuntosGuardados, archivos);
      setErrorCampo('');
      setConfirmacion({
        datos, correo, peso,
        existentes: [...adjuntosGuardados],
        archivos: [...archivos],
        idCotizacion: original?.IdCotizacion ?? null,
      });
    } catch (err) {
      setErrorCampo(err.message);
    }
  };

  const confirmarCotizar = async () => {
    const generacion = ciclo.current;
    const plan = confirmacion;
    if (!plan || bloqueo.current || !vigente(generacion) || !permisos.current.puedeModificar) return;
    bloqueo.current = true;
    setConfirmacion(null);
    setGuardando(true);
    let idCotizacion = plan.idCotizacion;
    let fase = 'verificacion';
    let respuestaEnvio = null;
    const continuar = () => {
      if (!vigente(generacion) || !permisos.current.puedeModificar) {
        throw new Error('Se interrumpió la operación. Consulte el borrador antes de continuar.');
      }
    };

    try {
      setEtapa('Verificando la información...');
      const leadVigente = await obtenerLead(idLead);
      continuar();
      if (ESTADOS_FINALES.has(leadVigente.CodigoEstado)) throw new Error('El Lead está cerrado.');
      if (String(leadVigente.CorreoElectronico ?? '').trim() !== plan.correo) {
        throw new Error('El correo del Lead cambió. Vuelva a abrir el Lead y confirme el nuevo destinatario.');
      }
      let existentes = [];
      if (idCotizacion) {
        const [actual, documentos, envios] = await Promise.all([
          obtenerCotizacion(idLead, idCotizacion),
          listarAdjuntosCotizacion(idLead, idCotizacion),
          listarEnviosCotizacion(idLead, idCotizacion),
        ]);
        continuar();
        if (actual.EstadoCotizacion !== 'BORRADOR' ||
            !['SIN_ENVIO', 'FALLIDO'].includes(estadoEnvio(envios))) {
          throw new Error('La cotización ya fue enviada o requiere conciliación del envío.');
        }
        if (Object.keys(obtenerCambios(original, prepararDatos(actual))).length) {
          throw new Error('La información de la cotización cambió. Vuelva a abrir el borrador antes de cotizar.');
        }
        existentes = obtenerActivos(documentos, idCotizacion);
        if (firmaDocumentos(existentes) !== firmaDocumentos(plan.existentes)) {
          throw new Error('Los documentos guardados cambiaron. Revise la cotización antes de enviar.');
        }
        validarDocumentos(existentes, plan.archivos);
        const cambios = obtenerCambios(actual, plan.datos);
        if (Object.keys(cambios).length) {
          fase = 'guardado';
          setEtapa('Guardando la cotización...');
          await actualizarCotizacion(idLead, idCotizacion, cambios);
          continuar();
        }
      } else {
        validarDocumentos([], plan.archivos);
        fase = 'creacion';
        setEtapa('Registrando la oferta...');
        const creada = await crearCotizacion(idLead, plan.datos);
        if (!creada?.IdCotizacion) throw new Error('No fue posible confirmar el registro de la oferta.');
        idCotizacion = creada.IdCotizacion;
        continuar();
      }
      let cargados = [];
      if (plan.archivos.length) {
        fase = 'carga';
        setEtapa('Cargando los documentos...');
        cargados = obtenerActivos(
          await cargarAdjuntosCotizacion(idLead, idCotizacion, plan.archivos), idCotizacion
        );
        continuar();
        if (cargados.length !== plan.archivos.length) {
          throw new Error('No fue posible confirmar todos los documentos seleccionados.');
        }
      }
      fase = 'validacion_archivos';
      setEtapa('Verificando los documentos de envío...');
      const [activos, envioActual] = await Promise.all([
        listarAdjuntosCotizacion(idLead, idCotizacion),
        listarEnviosCotizacion(idLead, idCotizacion),
      ]);
      continuar();
      const documentosFinales = obtenerActivos(activos, idCotizacion);
      validarDocumentos(documentosFinales, []);
      if (firmaDocumentos(documentosFinales) !== firmaDocumentos([...existentes, ...cargados])) {
        throw new Error('Los documentos de la cotización cambiaron. Revise el borrador antes de enviar.');
      }
      if (!['SIN_ENVIO', 'FALLIDO'].includes(estadoEnvio(envioActual))) {
        throw new Error('Existe un envío pendiente o confirmado. No se realizará otro envío.');
      }
      continuar();
      fase = 'envio';
      setEtapa('Enviando la cotización al cliente...');
      respuestaEnvio = await enviarCotizacion(idLead, idCotizacion, plan.correo);
      if (respuestaEnvio?.EstadoCotizacion !== 'ENVIADA') throw new Error('El servidor no confirmó el envío.');
      if (!vigente(generacion)) return;

      cerrarFormulario();
      let actualizado = false;
      try {
        const nuevoLead = await obtenerLead(idLead);
        if (vigente(generacion)) {
          onLeadActualizado?.(nuevoLead);
          actualizado = nuevoLead.CodigoEstado === 'COTIZADO';
        }
      } catch {
        // El envío ya fue confirmado; no presentar un error de refresco como fallo SMTP.
      }
      if (!vigente(generacion)) return;
      setAlerta({
        tipo: 'exito',
        titulo: '¡Cotización enviada!',
        mensaje: actualizado
          ? 'El envío fue confirmado y el Lead se actualizó correctamente.'
          : 'El envío fue confirmado. Regrese a la bandeja y actualice la consulta del Lead.',
      });
      await recargar();
    } catch (err) {
      if (!vigente(generacion)) return;
      // No repetimos automáticamente creación, carga ni envío si el resultado es incierto.
      const fueEnvio = fase === 'envio';
      const puedeHaberRegistro = fase !== 'verificacion';
      const detalle = idCotizacion
        ? ' Consulte la oferta guardada; si está en borrador podrá continuar cuando el estado de envío lo permita.'
        : puedeHaberRegistro ? ' Consulte las cotizaciones antes de volver a registrar la oferta.' : '';
      if (puedeHaberRegistro || plan.idCotizacion) cerrarFormulario();
      setAlerta({
        tipo: 'error',
        titulo: fueEnvio ? 'Envío no confirmado' : 'No fue posible completar la cotización',
        mensaje: (err.message || 'Revise la operación.') + detalle,
      });
      if (puedeHaberRegistro || plan.idCotizacion) {
        try {
          const nuevoLead = await obtenerLead(idLead);
          if (vigente(generacion)) onLeadActualizado?.(nuevoLead);
        } catch { /* Consultar de nuevo en la bandeja si el refresco falla. */ }
        await recargar();
      }
    } finally {
      if (generacion === ciclo.current) {
        bloqueo.current = false;
        if (vigente(generacion)) {
          setGuardando(false);
          setEtapa('');
        }
      }
    }
  };

  if (!puedeConsultar) return null;

  return (
    <section className="mt-6 w-full min-w-0 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="shrink-0 rounded-xl bg-emerald-50 p-3">
            <FileText className="h-6 w-6 text-emerald-700" />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-gray-900">Cotizaciones comerciales</h3>
            <p className="text-sm text-gray-500">Registro y consulta de las ofertas económicas del Lead.</p>
          </div>
        </div>
        {puedeModificar && !modo && (
          <Button
            type="button"
            disabled={cargando || Boolean(error) || guardando || existeEnvioBloqueado}
            onClick={abrirNueva}
            className="w-full bg-emerald-700 text-white hover:bg-emerald-800 sm:w-auto"
          >
            <Plus className="mr-2 h-4 w-4" /> Nueva cotización
          </Button>
        )}
      </div>

      {puedeModificar && modo && (
        <form ref={formularioRef} onSubmit={solicitarCotizar} className="mb-6 space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
          <h4 className="font-semibold text-gray-900">
            {modo === 'editar' ? 'Preparar y cotizar oferta' : 'Nueva cotización'}
          </h4>
          <fieldset disabled={guardando} className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="min-w-0 text-sm font-medium text-gray-800">
              Número de oferta *
              <input
                required
                name="NumeroOferta"
                maxLength={100}
                value={formulario.NumeroOferta}
                onChange={cambiar}
                placeholder="Ingrese el número de oferta"
                className={`mt-1 ${claseCampo}`}
              />
            </label>
            <label className="min-w-0 text-sm font-medium text-gray-800">
              Valor antes de IVA (COP) *
              <input
                required
                name="ValorAntesIVA"
                type="text"
                inputMode="decimal"
                maxLength={40}
                value={formulario.ValorAntesIVA}
                onChange={cambiar}
                placeholder="Ej. 1500000,00"
                className={`mt-1 ${claseCampo}`}
              />
              <span className="mt-1 block text-xs font-normal text-gray-500">
                Sin separadores de miles. {normalizarValor(formulario.ValorAntesIVA) !== null
                  ? formatoValor(formulario.ValorAntesIVA)
                  : 'Hasta dos decimales.'}
              </span>
            </label>
            <label className="min-w-0 text-sm font-medium text-gray-800 sm:col-span-2">
              Correo destinatario del Lead
              <input
                type="text"
                readOnly
                value={correoLead || 'Sin correo electrónico registrado'}
                className="mt-1 w-full min-w-0 rounded-lg border border-gray-300 bg-gray-100 p-3 text-sm font-normal text-gray-700"
              />
              <span className="mt-1 block text-xs font-normal text-gray-500">Se actualiza desde la información general del Lead.</span>
            </label>
            <label className="min-w-0 text-sm font-medium text-gray-800 sm:col-span-2">
              Observaciones
              <textarea
                rows={3}
                name="Observaciones"
                value={formulario.Observaciones}
                onChange={cambiar}
                placeholder="Ingrese observaciones de la cotización..."
                className={`mt-1 ${claseCampo}`}
              />
            </label>
          </fieldset>

          <div className="space-y-3 border-t border-gray-200 pt-4">
            <h4 className="flex items-center gap-2 font-semibold text-gray-900">
              <Paperclip className="h-4 w-4 text-emerald-700" />
              Adjuntos de la cotización *
            </h4>
            {original && (
              <AdjuntosCotizacion
                idLead={idLead}
                idCotizacion={original.IdCotizacion}
                integrado
                soloExistentes
                esFinal={esFinal || guardando || Boolean(confirmacion)}
                onResumen={setResumenAdjuntos}
              />
            )}
            <div className="rounded-lg border border-dashed border-gray-300 bg-white p-4 text-center">
              <p className="text-sm font-medium text-gray-800">Seleccione los documentos que enviará al cliente.</p>
              <p className="mt-1 text-xs text-gray-500">Al menos un archivo, máximo 40 documentos y 15 MB en total.</p>
              <input ref={entradaArchivos} type="file" multiple accept={EXTENSIONES.join(',')}
                onChange={seleccionar} className="hidden" aria-label="Seleccionar archivos de la oferta"
                disabled={guardando || verificandoAdjuntos || Boolean(confirmacion)} />
              <Button type="button" variant="outline" className="mt-3"
                disabled={guardando || verificandoAdjuntos || Boolean(confirmacion)}
                onClick={() => entradaArchivos.current?.click()}>
                <Paperclip className="mr-2 h-4 w-4" /> {archivos.length ? 'Agregar archivos' : 'Seleccionar archivos'}
              </Button>
            </div>
            {archivos.map((archivo, indice) => (
              <div key={`${archivo.name}-${archivo.lastModified}-${indice}`}
                className="flex min-w-0 items-center gap-3 rounded-lg border border-gray-200 bg-white p-3">
                <FileText className="h-5 w-5 shrink-0 text-emerald-700" />
                <div className="min-w-0 flex-1">
                  <p className="break-all text-sm font-medium text-gray-800">{archivo.name}</p>
                  <p className="text-xs text-gray-500">{bytesTexto(archivo.size)} · Por cargar</p>
                </div>
                <Button type="button" variant="outline" disabled={guardando || Boolean(confirmacion)}
                  onClick={() => setArchivos(actual => actual.filter((_, i) => i !== indice))}
                  aria-label={`Retirar ${archivo.name}`}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <p className="text-xs text-gray-600">
              {adjuntosGuardados.length + archivos.length} archivo(s) · {bytesTexto(
                adjuntosGuardados.reduce((total, item) => total + Number(item.TamanoBytes), 0) +
                archivos.reduce((total, item) => total + item.size, 0))}
            </p>
          </div>
          {errorCampo && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorCampo}</p>
          )}
          <p className="text-xs text-gray-500">
            Al cotizar se guardará la oferta, se cargarán sus documentos y se enviará al correo del Lead.
            El estado cambia a Cotizado únicamente cuando se confirma el envío.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={guardando} onClick={cerrarFormulario}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={guardando || cargando || Boolean(error) || verificandoAdjuntos || existeEnvioBloqueado || Boolean(confirmacion)}
              className="w-full bg-emerald-700 text-white hover:bg-emerald-800 sm:w-auto"
            >
              {guardando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {guardando ? etapa || 'Procesando...' : <><Send className="mr-2 h-4 w-4" /> Cotizar</>}
            </Button>
          </div>
        </form>
      )}

      <div className="border-t border-gray-200 pt-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-semibold text-gray-900">Cotizaciones registradas</h4>
          {!cargando && !error && (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              {cotizaciones.length} registro(s)
            </span>
          )}
        </div>

        {!cargando && !error && existeEnvioBloqueado && (
          <div className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800" role="status">
            Existe un envío pendiente, indeterminado o sin verificar. Consulte su estado antes de cotizar nuevamente.
            <button type="button" disabled={guardando} onClick={recargar} className="ml-2 font-semibold underline">Actualizar</button>
          </div>
        )}

        {cargando ? (
          <div role="status" className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" /> Consultando cotizaciones...
          </div>
        ) : error ? (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
            <button type="button" disabled={guardando} onClick={recargar} className="mt-2 font-semibold underline">Reintentar</button>
          </div>
        ) : cotizaciones.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">
            Todavía no se han registrado cotizaciones para este Lead.
          </div>
        ) : (
          <div className="space-y-3">
            {cotizaciones.map((item) => {
              const borrador = item.EstadoCotizacion === 'BORRADOR';
              const enviada = item.EstadoCotizacion === 'ENVIADA';
              const aceptada = enviada && item.IdCotizacion === idCotizacionAceptada;
              const correo = borrador ? correoLead : item.CorreoDestinatario;
              return (
                <article
                  key={item.IdCotizacion}
                  className={`min-w-0 rounded-xl border border-l-4 p-4 ${aceptada ? 'border-emerald-300 border-l-emerald-700 bg-emerald-50' : 'border-gray-200 border-l-emerald-600 bg-gray-50'}`}
                >
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h5 className="break-all text-sm font-bold text-gray-900">Oferta {item.NumeroOferta}</h5>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${borrador ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
                          {borrador ? 'Borrador' : enviada ? 'Enviada' : item.EstadoCotizacion}
                        </span>
                        {aceptada && (
                          <span className="rounded-full bg-emerald-700 px-3 py-1 text-xs font-semibold text-white">
                            Aceptada por el cliente
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-gray-500">Valor antes de IVA (COP)</p>
                      <p className="break-all text-lg font-bold tabular-nums text-emerald-700">{formatoValor(item.ValorAntesIVA)}</p>
                    </div>
                    {puedeModificar && borrador && !existeEnvioBloqueado &&
                      ['SIN_ENVIO', 'FALLIDO'].includes(estadosEnvio[item.IdCotizacion]) && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={guardando || Boolean(modo)}
                        onClick={() => abrirEdicion(item)}
                        aria-label={`Editar oferta ${item.NumeroOferta}`}
                      >
                        <Pencil className="mr-1 h-4 w-4" /> Continuar cotización
                      </Button>
                    )}
                  </div>
                  <div className="mt-3 min-w-0 space-y-3">
                    <div>
                      <p className="text-xs font-medium text-gray-500">Correo destinatario</p>
                      <p className="break-all text-sm text-gray-800">{correo || 'Sin correo registrado'}</p>
                    </div>
                    {item.Observaciones && (
                      <div>
                        <p className="text-xs font-medium text-gray-500">Observaciones</p>
                        <p className="whitespace-pre-wrap break-words text-sm text-gray-800">{item.Observaciones}</p>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 space-y-2 border-t border-gray-200 pt-3 text-xs text-gray-600">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <User className="h-4 w-4 shrink-0 text-emerald-700" />
                        <span className="break-words">Elaboró: {item.NombreElaboracion || 'Usuario registrado'}</span>
                      </span>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <span className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 shrink-0" /> {formatoFecha(item.FechaCreacion)}
                        </span>
                        <span className="flex items-center gap-2">
                          <Clock className="h-4 w-4 shrink-0" /> {formatoHora(item.FechaCreacion)}
                        </span>
                      </div>
                    </div>
                    {item.FechaActualizacion && (
                      <p className="break-words">Actualizó: {item.NombreActualizacion || 'Usuario registrado'} · {formatoFecha(item.FechaActualizacion)} · {formatoHora(item.FechaActualizacion)}</p>
                    )}
                    {enviada && item.FechaEnvio && (
                      <p className="break-words">Envió: {item.NombreEnvio || 'Usuario registrado'} · {formatoFecha(item.FechaEnvio)} · {formatoHora(item.FechaEnvio)}</p>
                    )}
                  </div>
                  {borrador && ['PENDIENTE', 'INDETERMINADO', 'DESCONOCIDO', 'FALLIDO'].includes(estadosEnvio[item.IdCotizacion]) && (
                    <p className="mt-2 text-xs text-amber-800">
                      {estadosEnvio[item.IdCotizacion] === 'FALLIDO'
                        ? 'Último envío rechazado. Revise antes de volver a cotizar.'
                        : 'Envío pendiente de verificación. No reintente hasta conciliar.'}
                    </p>
                  )}
                  {(!puedeModificar || !borrador || existeEnvioBloqueado) && (
                    <AdjuntosCotizacion
                      idLead={idLead}
                      idCotizacion={item.IdCotizacion}
                      esFinal
                    />
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      <AlertaComercial
        abierta={Boolean(confirmacion)}
        tipo="advertencia"
        titulo="Confirmar cotización"
        mensaje="Verifique el destinatario y los archivos que se enviarán al cliente."
        detalle={confirmacion ? (
          <div className="space-y-3 text-left">
            <p className="break-all"><strong>Oferta:</strong> {confirmacion.datos.NumeroOferta}</p>
            <p className="break-all"><strong>Correo:</strong> {confirmacion.correo}</p>
            <p><strong>Valor antes de IVA:</strong> {formatoValor(confirmacion.datos.ValorAntesIVA)}</p>
            <p className="font-medium">Documentos ({bytesTexto(confirmacion.peso)})</p>
            <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-5 text-xs">
              {[...confirmacion.existentes.map(a => a.NombreOriginal), ...confirmacion.archivos.map(a => a.name)]
                .map((nombre, indice) => <li className="break-all" key={indice}>{nombre}</li>)}
            </ul>
          </div>
        ) : undefined}
        onCerrar={() => setConfirmacion(null)}
        onConfirmar={confirmarCotizar}
        textoConfirmar="Cotizar y enviar"
        textoCancelar="Cancelar"
      />

      <AlertaComercial
        abierta={Boolean(alerta)}
        tipo={alerta?.tipo}
        titulo={alerta?.titulo}
        mensaje={alerta?.mensaje}
        detalle={alerta?.detalle}
        onCerrar={() => setAlerta(null)}
      />
    </section>
  );
};

export default CotizacionesLead;
