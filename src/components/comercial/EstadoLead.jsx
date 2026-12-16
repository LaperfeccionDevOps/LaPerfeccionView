import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Clock, Flag, Lock, Mail, User } from 'lucide-react';
import AlertaComercial from './AlertaComercial';
import { usePermisosComercial } from './PermisosComercial';
import {
  cambiarEstadoLead,
  obtenerHistorialLead,
  obtenerLead,
  listarCotizaciones,
  obtenerConfirmacionGanada,
  enviarConfirmacionGanada,
} from '@/services/comercialService';

const OPCIONES = {
  PENDIENTE_COTIZAR: [
    { codigo: 'PERDIDA', nombre: 'Perdida' },
    { codigo: 'CANCELADA', nombre: 'Cancelada' },
    { codigo: 'NO_COTIZADO', nombre: 'No cotizado' },
  ],
  COTIZADO: [
    { codigo: 'GANADA', nombre: 'Ganada' },
    { codigo: 'PERDIDA', nombre: 'Perdida' },
    { codigo: 'CANCELADA', nombre: 'Cancelada' },
  ],
};

const FINALES = new Set(['GANADA', 'PERDIDA', 'CANCELADA', 'NO_COTIZADO']);
const opcionesEstado = (codigo) => OPCIONES[codigo] || [];
const fechaBogota = (valor) => {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Bogota',
  }).format(fecha);
};

// Los importes de PostgreSQL llegan como texto decimal; evitar redondearlos.
const formatoValor = (valor) => {
  const texto = String(valor ?? '').trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(texto)) return '—';
  const [entero, decimales = ''] = texto.replace(',', '.').split('.');
  return '$ ' + entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + decimales.padEnd(2, '0');
};

const estilos = {
  borde: 'w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 disabled:bg-gray-100',
  boton: 'inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50',
  secundario: 'rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50',
};

export default function EstadoLead({
  lead,
  bloqueado = false,
  onLeadActualizado,
  onCierreEnCurso,
}) {
  const { puedeConsultar, puedeGestionar } = usePermisosComercial();
  const esFinal = FINALES.has(lead.CodigoEstado);
  const opciones = opcionesEstado(lead.CodigoEstado);
  const puedeCerrar = puedeConsultar && puedeGestionar && !esFinal && opciones.length > 0;
  const [abierto, setAbierto] = useState(false);
  const [destino, setDestino] = useState('');
  const [motivo, setMotivo] = useState('');
  const [idOferta, setIdOferta] = useState('');
  const [ofertasEnviadas, setOfertasEnviadas] = useState([]);
  const [cargandoOfertas, setCargandoOfertas] = useState(false);
  const [errorOfertas, setErrorOfertas] = useState('');
  const [revisionOfertas, setRevisionOfertas] = useState(0);
  const ofertaSeleccionada = ofertasEnviadas.find((item) => String(item.IdCotizacion) === idOferta);
  const requiereOferta = destino === 'GANADA';
  const [confirmacion, setConfirmacion] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [alerta, setAlerta] = useState(null);
  const [cierre, setCierre] = useState(null);
  const [cargandoCierre, setCargandoCierre] = useState(false);
  const [errorCierre, setErrorCierre] = useState('');
  const [revision, setRevision] = useState(0);
  const [notificacion, setNotificacion] = useState(null);
  const [cargandoNotificacion, setCargandoNotificacion] = useState(false);
  const [errorNotificacion, setErrorNotificacion] = useState('');
  const [revisionNotificacion, setRevisionNotificacion] = useState(0);
  const [confirmarNotificacion, setConfirmarNotificacion] = useState(false);
  const [enviandoNotificacion, setEnviandoNotificacion] = useState(false);
  const tieneAceptada = lead.CodigoEstado === 'GANADA' && Boolean(lead.IdCotizacionAceptada);
  const bloqueo = useRef(false);
  const vigente = useRef(false);
  const formularioRef = useRef(null);
  const permisos = useRef({});
  permisos.current = { puedeCerrar, bloqueado, idLead: lead.IdLead };

  useEffect(() => {
    vigente.current = true;
    return () => { vigente.current = false; };
  }, []);

  useEffect(() => {
    if (bloqueo.current) return;
    setAbierto(false);
    setDestino('');
    setMotivo('');
    setIdOferta('');
    setConfirmacion(null);
  }, [lead.IdLead, lead.CodigoEstado, puedeCerrar]);

  // Esperar a que React renderice el formulario y desplazar su contenedor.
  useEffect(() => {
    if (!abierto || !puedeCerrar) return;
    const fotograma = window.requestAnimationFrame(() => {
      const formulario = formularioRef.current;
      if (!formulario) return;
      const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      formulario.scrollIntoView({
        behavior: reducirMovimiento ? 'auto' : 'smooth',
        block: 'start',
        inline: 'nearest',
      });
    });
    return () => window.cancelAnimationFrame(fotograma);
  }, [abierto, puedeCerrar]);

  // Consultar ofertas al abrir un Lead cotizado: solo propuestas enviadas,
  // nunca borradores. La API vuelve a comprobar pertenencia y envío al cerrar.
  useEffect(() => {
    let activo = true;
    setOfertasEnviadas([]);
    setIdOferta('');
    setErrorOfertas('');
    if (!abierto || !puedeCerrar || lead.CodigoEstado !== 'COTIZADO') {
      setCargandoOfertas(false);
      return () => { activo = false; };
    }
    setCargandoOfertas(true);
    listarCotizaciones(lead.IdLead)
      .then((cotizaciones) => {
        if (!activo) return;
        if (!Array.isArray(cotizaciones)) throw new Error('No fue posible consultar las ofertas.');
        setOfertasEnviadas(cotizaciones.filter((item) =>
          item.IdLead === lead.IdLead &&
          item.EstadoCotizacion === 'ENVIADA' &&
          Boolean(item.FechaEnvio) &&
          Number.isInteger(item.IdCotizacion) && item.IdCotizacion > 0
        ));
      })
      .catch((error) => {
        if (activo) setErrorOfertas(error?.message || 'No fue posible consultar las cotizaciones.');
      })
      .finally(() => { if (activo) setCargandoOfertas(false); });
    return () => { activo = false; };
  }, [abierto, puedeCerrar, lead.IdLead, lead.CodigoEstado, revisionOfertas]);

  // Se consulta únicamente el evento de cierre que corresponde al estado final.
  // No se vuelve a mostrar el historial técnico general.
  useEffect(() => {
    let activo = true;
    setCierre(null);
    setErrorCierre('');
    if (!puedeConsultar || !esFinal) {
      setCargandoCierre(false);
      return () => { activo = false; };
    }
    setCargandoCierre(true);
    obtenerHistorialLead(lead.IdLead)
      .then((historial) => {
        if (!activo) return;
        if (!Array.isArray(historial)) throw new Error('Respuesta de historial inválida.');
        const evento = historial.find((item) =>
          item.TipoEvento === 'CAMBIO_ESTADO' &&
          item.IdEstadoNuevo === lead.IdEstadoLead
        );
        if (evento) setCierre(evento);
        else setErrorCierre('No se encontró el registro de cierre.');
      })
      .catch((error) => {
        if (activo) setErrorCierre(error?.message || 'No fue posible consultar el cierre.');
      })
      .finally(() => {
        if (activo) setCargandoCierre(false);
      });
    return () => { activo = false; };
  }, [lead.IdLead, lead.IdEstadoLead, esFinal, puedeConsultar, revision]);

  useEffect(() => {
    let activo = true;
    setNotificacion(null);
    setErrorNotificacion('');
    if (!puedeConsultar || !tieneAceptada) {
      setCargandoNotificacion(false);
      return () => { activo = false; };
    }
    setCargandoNotificacion(true);
    obtenerConfirmacionGanada(lead.IdLead)
      .then((datos) => {
        if (!activo) return;
        if (datos?.IdLead !== lead.IdLead || datos.IdCotizacion !== lead.IdCotizacionAceptada) {
          throw new Error('El estado del correo no corresponde a la oferta aceptada.');
        }
        setNotificacion(datos);
      })
      .catch((error) => {
        if (activo) setErrorNotificacion(error?.message || 'No se pudo consultar la confirmación.');
      })
      .finally(() => { if (activo) setCargandoNotificacion(false); });
    return () => { activo = false; };
  }, [lead.IdLead, lead.IdCotizacionAceptada, puedeConsultar, tieneAceptada, revisionNotificacion]);

  const puedeNotificar = puedeConsultar && puedeGestionar && tieneAceptada &&
    !cargandoNotificacion && !errorNotificacion &&
    ['NO_ENVIADO', 'FALLIDO'].includes(notificacion?.EstadoEnvio);

  const enviarNotificacion = async () => {
    if (!confirmarNotificacion || !puedeNotificar || bloqueo.current || bloqueado) return;
    bloqueo.current = true;
    setEnviandoNotificacion(true);
    onCierreEnCurso?.(true);
    setConfirmarNotificacion(false);
    try {
      const dato = await enviarConfirmacionGanada(lead.IdLead);
      if (!vigente.current) return;
      if (dato?.IdLead !== lead.IdLead || dato.IdCotizacion !== lead.IdCotizacionAceptada) {
        throw new Error('El servidor no confirmó el resultado para la oferta aceptada.');
      }
      setNotificacion(dato);
      setAlerta({
        tipo: dato.EstadoEnvio === 'ENVIADO' ? 'exito' : 'advertencia',
        titulo: dato.EstadoEnvio === 'ENVIADO' ? '¡Confirmación enviada!' : 'Correo no confirmado',
        mensaje: (dato.Mensaje || 'Consulte el estado del correo.') +
          ' La oportunidad permanece en estado Ganada.',
      });
    } catch (error) {
      if (!vigente.current) return;
      setAlerta({
        tipo: 'advertencia', titulo: 'Resultado del correo no confirmado',
        mensaje: (error?.message || 'No se pudo consultar el resultado.') +
          ' La oportunidad permanece Ganada. Consulte el envío antes de reintentar.',
      });
    } finally {
      bloqueo.current = false;
      if (vigente.current) {
        setEnviandoNotificacion(false);
        setRevisionNotificacion((n) => n + 1);
        onCierreEnCurso?.(false);
      }
    }
  };

  const cancelar = () => {
    if (bloqueo.current) return;
    setAbierto(false);
    setDestino('');
    setMotivo('');
    setIdOferta('');
    setConfirmacion(null);
  };

  const prepararCierre = (event) => {
    event.preventDefault();
    if (!puedeCerrar || bloqueado || bloqueo.current || confirmacion) return;
    const opcion = opciones.find((item) => item.codigo === destino);
    const razon = motivo.trim();
    if (!opcion || !razon) {
      setAlerta({
        tipo: 'advertencia',
        titulo: 'Información requerida',
        mensaje: 'Seleccione el estado final y escriba el motivo del cierre.',
      });
      return;
    }
    if (opcion.codigo === 'GANADA' && (cargandoOfertas || errorOfertas || !ofertaSeleccionada)) {
      setAlerta({
        tipo: 'advertencia',
        titulo: 'Cotización requerida',
        mensaje: 'Seleccione una cotización enviada que el cliente haya aceptado.',
      });
      return;
    }
    setConfirmacion({
      idLead: lead.IdLead,
      origen: lead.CodigoEstado,
      origenNombre: lead.NombreEstado,
      codigo: opcion.codigo,
      nombre: opcion.nombre,
      motivo: razon,
      oferta: opcion.codigo === 'GANADA' ? ofertaSeleccionada : null,
    });
  };

  const confirmarCierre = async () => {
    const plan = confirmacion;
    if (!plan || bloqueo.current || !puedeCerrar || bloqueado) return;
    bloqueo.current = true;
    setProcesando(true);
    onCierreEnCurso?.(true);
    let solicitado = false;
    try {
      const actual = await obtenerLead(plan.idLead);
      if (!vigente.current) return;
      if (!permisos.current.puedeCerrar || permisos.current.bloqueado ||
          permisos.current.idLead !== plan.idLead) {
        setConfirmacion(null);
        return;
      }
      if (actual?.IdLead !== plan.idLead || actual.CodigoEstado !== plan.origen ||
          !opcionesEstado(actual.CodigoEstado).some((item) => item.codigo === plan.codigo)) {
        if (actual?.IdLead === plan.idLead) onLeadActualizado?.(actual);
        setConfirmacion(null);
        setAbierto(false);
        setAlerta({
          tipo: 'advertencia',
          titulo: 'El estado del Lead cambió',
          mensaje: 'Se actualizó la información. Revise el estado vigente antes de cerrar.',
        });
        return;
      }

      solicitado = true;
      const actualizado = await cambiarEstadoLead(plan.idLead, {
        CodigoEstado: plan.codigo,
        Motivo: plan.motivo,
        ...(plan.codigo === 'GANADA' ? { IdCotizacionAceptada: plan.oferta.IdCotizacion } : {}),
      });
      if (!vigente.current) return;
      if (actualizado?.IdLead !== plan.idLead || actualizado.CodigoEstado !== plan.codigo ||
          (plan.codigo === 'GANADA' && actualizado.IdCotizacionAceptada !== plan.oferta.IdCotizacion)) {
        throw new Error('El servidor no confirmó el estado solicitado.');
      }
      onLeadActualizado?.(actualizado);
      setAbierto(false);
      setDestino('');
      setMotivo('');
      setIdOferta('');
      setConfirmacion(null);
      const estadoCorreo = actualizado.EstadoNotificacionGanada;
      const esGanada = plan.codigo === 'GANADA';
      setAlerta({
        tipo: esGanada && estadoCorreo !== 'ENVIADO' ? 'advertencia' : 'exito',
        titulo: '¡Lead cerrado!',
        mensaje: 'La oportunidad quedó en estado ' + plan.nombre + '. Se conservó su trazabilidad.' +
          (esGanada ? (estadoCorreo === 'ENVIADO'
            ? ' La confirmación al cliente fue aceptada por el servidor de correo.'
            : ' Consulte el resultado del correo de confirmación en el cierre de la oportunidad.') : ''),
      });
    } catch (error) {
      if (!vigente.current) return;
      setConfirmacion(null);
      // Un fallo de red puede ocurrir después de persistir el cierre.
      // Se consulta el resultado, sin repetir automáticamente la petición.
      let actual = null;
      if (solicitado) {
        try { actual = await obtenerLead(plan.idLead); } catch { /* No se conoce el resultado. */ }
        if (!vigente.current) return;
        if (actual?.IdLead === plan.idLead) onLeadActualizado?.(actual);
      }
      if (actual?.IdLead === plan.idLead && FINALES.has(actual.CodigoEstado)) {
        setAbierto(false);
        setDestino('');
        setMotivo('');
        setAlerta({
          tipo: 'informacion',
          titulo: 'Lead cerrado',
          mensaje: 'El estado vigente es ' + actual.NombreEstado + '. Consulte la información del cierre.',
        });
      } else {
        setAlerta({
          tipo: 'error',
          titulo: 'Cierre no confirmado',
          mensaje: (error?.message || 'No fue posible confirmar el cierre.') +
            (solicitado && !actual ? ' Actualice la consulta del Lead antes de reintentar.' : ''),
        });
        if (solicitado && !actual) setAbierto(false);
      }
    } finally {
      bloqueo.current = false;
      if (vigente.current) {
        setProcesando(false);
        onCierreEnCurso?.(false);
      }
    }
  };

  if (!puedeConsultar || (!puedeCerrar && !esFinal)) return null;

  return (
    <section className="min-w-0 space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            {esFinal ? <Lock className="h-5 w-5" /> : <Flag className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900">Cierre de la oportunidad</h3>
            <p className="text-xs text-gray-600">
              {esFinal ? 'Resultado de la gestión comercial.' : 'Registre el resultado definitivo del Lead.'}
            </p>
          </div>
        </div>
        {puedeCerrar && !abierto && (
          <button type="button" className={estilos.boton}
            disabled={bloqueado || procesando}
            onClick={() => { setDestino(''); setMotivo(''); setIdOferta(''); setAbierto(true); }}>
            <Flag className="h-4 w-4" /> Cerrar Lead
          </button>
        )}
      </div>

      {esFinal && (
        <div className="min-w-0 space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
          <span className={'inline-flex rounded-full px-3 py-1 text-xs font-semibold ' +
            (lead.CodigoEstado === 'GANADA' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-800')}>
            {lead.NombreEstado}
          </span>
          {lead.CodigoEstado === 'GANADA' && (
            lead.IdCotizacionAceptada ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-xs font-medium text-emerald-800">Cotización aceptada por el cliente</p>
                <p className="mt-1 break-words font-semibold text-emerald-900">Oferta {lead.NumeroOfertaAceptada}</p>
                <p className="mt-1 text-sm text-emerald-800">{formatoValor(lead.ValorAntesIVAAceptado)} antes de IVA</p>
              </div>
            ) : (
              <p className="text-xs text-gray-600">Cierre histórico sin cotización aceptada identificada.</p>
            )
          )}
          {cargandoCierre ? (
            <p className="text-sm text-gray-500" role="status">Consultando información del cierre...</p>
          ) : cierre ? (
            <>
              <div>
                <p className="text-xs font-medium text-gray-600">Motivo del cierre</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-900">{cierre.Descripcion}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-3 text-xs text-gray-600">
                <span className="flex min-w-0 items-center gap-2 break-words">
                  <User className="h-4 w-4 shrink-0 text-emerald-700" />
                  {cierre.NombreUsuarioEvento}
                </span>
                <span className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 shrink-0" /> {fechaBogota(cierre.FechaEvento)}
                </span>
              </div>
            </>
          ) : (
            <p className="break-words text-sm text-gray-600" role="status">
              {errorCierre || 'Información del cierre no disponible.'}
              {' '}<button type="button" className="font-semibold text-emerald-700 underline" onClick={() => setRevision((n) => n + 1)}>Consultar nuevamente</button>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
            <Clock className="h-4 w-4 shrink-0" />
            <span>Fecha de detención del conteo: {fechaBogota(lead.FechaDetencionConteo)}</span>
          </div>
          {tieneAceptada && (
            <div className="space-y-3 rounded-lg border border-gray-200 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="flex items-center gap-2 font-semibold text-sm text-gray-900">
                  <Mail className="h-4 w-4 text-emerald-700" /> Confirmación al cliente
                </h4>
                <button type="button" disabled={enviandoNotificacion || cargandoNotificacion || procesando}
                  className="text-xs font-semibold text-emerald-700 underline disabled:opacity-50"
                  onClick={() => setRevisionNotificacion((n) => n + 1)}>Actualizar estado</button>
              </div>
              {cargandoNotificacion || procesando || enviandoNotificacion ? (
                <p className="text-xs text-gray-600" role="status">Consultando el resultado del correo...</p>
              ) : errorNotificacion ? (
                <p className="text-xs text-amber-800" role="alert">{errorNotificacion}</p>
              ) : notificacion ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={'rounded-full px-3 py-1 text-xs font-semibold ' +
                      (notificacion.EstadoEnvio === 'ENVIADO' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900')}>
                      {({
                        ENVIADO: 'Enviada',
                        NO_ENVIADO: 'Sin enviar',
                        FALLIDO: 'Envío fallido',
                        PENDIENTE: 'Pendiente de confirmación',
                        INDETERMINADO: 'Requiere conciliación',
                      })[notificacion.EstadoEnvio] || 'Estado no confirmado'}
                    </span>
                    {notificacion.FechaEvento && <span className="text-xs text-gray-600">{fechaBogota(notificacion.FechaEvento)}</span>}
                  </div>
                  <p className="break-words text-xs text-gray-700"><strong>Destinatario:</strong> {notificacion.CorreoDestinatario}</p>
                  {notificacion.Mensaje && <p className="break-words text-xs text-gray-600">{notificacion.Mensaje}</p>}
                  {['PENDIENTE', 'INDETERMINADO'].includes(notificacion.EstadoEnvio) && (
                    <p className="text-xs text-amber-800">No vuelva a enviar hasta conciliar el resultado con el administrador.</p>
                  )}
                  {puedeNotificar && (
                    <div className="flex flex-wrap justify-end">
                      <button type="button" className={estilos.boton}
                        disabled={bloqueado || procesando || enviandoNotificacion}
                        onClick={() => setConfirmarNotificacion(true)}>
                        <Mail className="h-4 w-4" />
                        {notificacion.EstadoEnvio === 'FALLIDO' ? 'Reintentar confirmación' : 'Enviar confirmación'}
                      </button>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          )}
          <p className="text-xs text-gray-600">Oportunidad cerrada. Sus datos y cotizaciones no admiten modificaciones.</p>
        </div>
      )}

      {puedeCerrar && abierto && (
        <form ref={formularioRef} onSubmit={prepararCierre} className="min-w-0 scroll-mt-4 space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
          <fieldset disabled={procesando || bloqueado} className="min-w-0 space-y-4">
            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block min-w-0 space-y-1 text-sm font-medium text-gray-700">
                <span>Estado actual</span>
                <input value={lead.NombreEstado || ''} readOnly className={estilos.borde + ' bg-gray-100'} />
              </label>
              <label className="block min-w-0 space-y-1 text-sm font-medium text-gray-700">
                <span>Estado final *</span>
                <select required value={destino} onChange={(event) => { setIdOferta(''); setDestino(event.target.value); }} className={estilos.borde}>
                  <option value="">Seleccione</option>
                  {opciones.map((opcion) => <option key={opcion.codigo} value={opcion.codigo}>{opcion.nombre}</option>)}
                </select>
              </label>
            </div>
            {requiereOferta && (
              <div className="min-w-0 space-y-2">
                <label className="block min-w-0 space-y-1 text-sm font-medium text-gray-700">
                  <span>Cotización aceptada por el cliente *</span>
                  <select required value={idOferta} onChange={(event) => setIdOferta(event.target.value)}
                    disabled={cargandoOfertas || Boolean(errorOfertas) || ofertasEnviadas.length === 0}
                    className={estilos.borde}>
                    <option value="">{cargandoOfertas ? 'Consultando ofertas...' : 'Seleccione la oferta aceptada'}</option>
                    {ofertasEnviadas.map((item) => (
                      <option key={item.IdCotizacion} value={String(item.IdCotizacion)}>
                        {item.NumeroOferta} — {formatoValor(item.ValorAntesIVA)}
                      </option>
                    ))}
                  </select>
                </label>
                {errorOfertas ? (
                  <p className="text-xs text-red-700" role="alert">{errorOfertas}{' '}
                    <button type="button" onClick={() => setRevisionOfertas((n) => n + 1)} className="font-semibold underline">Reintentar</button>
                  </p>
                ) : !cargandoOfertas && ofertasEnviadas.length === 0 ? (
                  <p className="text-xs text-amber-800">No hay ofertas enviadas disponibles para aceptar.{' '}
                    <button type="button" onClick={() => setRevisionOfertas((n) => n + 1)} className="font-semibold underline">Actualizar</button>
                  </p>
                ) : ofertaSeleccionada ? (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <p><strong>Valor antes de IVA:</strong> {formatoValor(ofertaSeleccionada.ValorAntesIVA)}</p>
                    <p className="mt-1"><strong>Fecha de envío:</strong> {fechaBogota(ofertaSeleccionada.FechaEnvio)}</p>
                    {ofertaSeleccionada.Observaciones && (
                      <p className="mt-1 whitespace-pre-wrap break-words"><strong>Observaciones:</strong> {ofertaSeleccionada.Observaciones}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-gray-600">Seleccione únicamente la propuesta que el cliente confirmó.</p>
                )}
              </div>
            )}
            <label className="block min-w-0 space-y-1 text-sm font-medium text-gray-700">
              <span>Motivo del cierre *</span>
              <textarea required rows={3} value={motivo} onChange={(event) => setMotivo(event.target.value)}
                placeholder="Describa el motivo del cierre..." className={estilos.borde + ' resize-y'} />
            </label>
            <p className="text-xs text-gray-600">
              Al cerrar la oportunidad conservará toda su información en consulta y no podrá continuar editándola.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={cancelar} className={estilos.secundario}>Cancelar</button>
              <button type="submit" className={estilos.boton} disabled={!destino || !motivo.trim() || (requiereOferta && (cargandoOfertas || Boolean(errorOfertas) || !ofertaSeleccionada))}>
                Confirmar cierre
              </button>
            </div>
          </fieldset>
        </form>
      )}

      {confirmacion && (
        <AlertaComercial
          abierta
          tipo="advertencia"
          titulo="Confirmar cierre del Lead"
          mensaje="El cierre es definitivo. Los seguimientos, documentos y cotizaciones se conservarán en solo consulta."
          detalle={
            <div className="max-h-52 space-y-2 overflow-y-auto break-words text-left">
              <p><strong>Lead:</strong> #{confirmacion.idLead}</p>
              <p><strong>Estado actual:</strong> {confirmacion.origenNombre}</p>
              <p><strong>Estado final:</strong> {confirmacion.nombre}</p>
              {confirmacion.oferta && (
                <>
                  <p><strong>Oferta aceptada:</strong> {confirmacion.oferta.NumeroOferta}</p>
                  <p><strong>Valor antes de IVA:</strong> {formatoValor(confirmacion.oferta.ValorAntesIVA)}</p>
                  <p><strong>Destinatario de confirmación:</strong> {confirmacion.oferta.CorreoDestinatario || 'No disponible'}</p>
                  <p className="text-xs text-gray-600">Al cerrar como Ganada, se enviará el agradecimiento con los documentos de esta oferta. Si el correo falla, el cierre se conservará.</p>
                </>
              )}
              <p className="whitespace-pre-wrap"><strong>Motivo:</strong> {confirmacion.motivo}</p>
            </div>
          }
          onCerrar={() => { if (!bloqueo.current) setConfirmacion(null); }}
          onConfirmar={confirmarCierre}
          textoConfirmar={procesando ? 'Procesando...' : (confirmacion.codigo === 'GANADA' ? 'Cerrar y notificar' : 'Cerrar Lead')}
        />
      )}
      {confirmarNotificacion && notificacion && (
        <AlertaComercial abierta tipo="advertencia" titulo="Confirmar correo al cliente"
          mensaje="Se enviará el agradecimiento con los documentos de la cotización aceptada. No se modificará el cierre."
          detalle={<div className="space-y-2 break-words text-left">
            <p><strong>Oferta:</strong> {lead.NumeroOfertaAceptada}</p>
            <p><strong>Valor antes de IVA:</strong> {formatoValor(lead.ValorAntesIVAAceptado)}</p>
            <p><strong>Destinatario:</strong> {notificacion.CorreoDestinatario}</p>
          </div>}
          onCerrar={() => { if (!bloqueo.current) setConfirmarNotificacion(false); }}
          onConfirmar={enviarNotificacion} textoConfirmar="Enviar confirmación" />
      )}
      {alerta && (
        <AlertaComercial abierta tipo={alerta.tipo} titulo={alerta.titulo}
          mensaje={alerta.mensaje} onCerrar={() => setAlerta(null)} />
      )}
    </section>
  );
}
