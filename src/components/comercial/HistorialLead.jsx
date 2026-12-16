
import React, { useEffect, useState } from 'react';
import { History, Clock, User, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePermisosComercial } from './PermisosComercial';
import { obtenerHistorialLead } from '@/services/comercialService';

const nombresEventos = {
  CREACION: 'Creación del Lead',
  ACTUALIZACION: 'Actualización de información',
  SEGUIMIENTO: 'Seguimiento comercial',
  CAMBIO_ESTADO: 'Cambio de estado',
  COTIZACION_BORRADOR: 'Creación de cotización',
  COTIZACION_ACTUALIZADA: 'Actualización de cotización',
};

const nombresCampos = {
  RazonSocial: 'Razón social',
  Descripcion: 'Descripción',
  NombreContacto: 'Nombre del contacto',
  TelefonoContacto: 'Teléfono',
  CorreoElectronico: 'Correo electrónico',
  Comentarios: 'Comentarios',
  OportunidadSAP: 'Oportunidad SAP',
  IdOrigenLead: 'ID origen del Lead',
  IdLineaNegocio: 'ID línea de negocio',
  IdUsuarioResponsable: 'ID usuario responsable',
  IdSeguimiento: 'ID seguimiento',
  IdCotizacion: 'ID cotización',
  IdAdjunto: 'ID adjunto',
  NumeroOferta: 'Número de oferta',
  ValorAntesIVA: 'Valor antes de IVA',
  Observaciones: 'Observaciones',
};

const formatearFecha = (fecha) =>
  fecha
    ? new Date(fecha).toLocaleString('es-CO', {
        timeZone: 'America/Bogota',
        dateStyle: 'short',
        timeStyle: 'medium',
      })
    : '—';

const mostrarValor = (valor) => {
  if (valor === null || valor === undefined || valor === '') {
    return 'Sin información';
  }

  if (typeof valor === 'boolean') {
    return valor ? 'Sí' : 'No';
  }

  if (typeof valor === 'object') {
    return JSON.stringify(valor, null, 2);
  }

  return String(valor);
};

const nombreEvento = (tipo) =>
  nombresEventos[tipo] ||
  String(tipo || 'Movimiento').replace(/_/g, ' ');

const DatosHistorial = ({ titulo, datos, anterior = false }) => {
  if (!datos || Object.keys(datos).length === 0) {
    return null;
  }

  return (
    <div
      className={`min-w-0 rounded-lg border p-3 ${
        anterior
          ? 'border-amber-200 bg-amber-50'
          : 'border-emerald-200 bg-emerald-50'
      }`}
    >
      <h5 className="mb-3 text-xs font-bold text-gray-700">
        {titulo}
      </h5>

      <dl className="space-y-3">
        {Object.entries(datos).map(([campo, valor]) => (
          <div key={campo} className="min-w-0">
            <dt className="text-xs font-medium text-gray-500">
              {nombresCampos[campo] || campo}
            </dt>

            <dd className="mt-1 whitespace-pre-wrap break-all text-sm text-gray-800">
              {mostrarValor(valor)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

const HistorialLead = ({ idLead, revision = 0 }) => {
  const { puedeConsultar } = usePermisosComercial();

  const [historial, setHistorial] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    if (!idLead || !puedeConsultar) return;

    let vigente = true;

    setCargando(true);
    setError('');
    setHistorial([]);

    obtenerHistorialLead(idLead)
      .then((datos) => {
        if (!vigente) return;

        const registros = Array.isArray(datos) ? datos : [];

        setHistorial(
          [...registros].sort(
            (a, b) =>
              new Date(b.FechaEvento) - new Date(a.FechaEvento) ||
              b.IdHistorial - a.IdHistorial
          )
        );
      })
      .catch((err) => {
        if (vigente) {
          setError(
            err.message || 'No fue posible consultar el historial.'
          );
        }
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
    };
  }, [idLead, puedeConsultar, revision, recarga]);

  if (!puedeConsultar) return null;

  return (
    <section className="mt-6 w-full min-w-0 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-3">
            <History className="h-6 w-6 text-emerald-700" />
          </div>

          <div>
            <h3 className="text-lg font-bold text-gray-900">
              Historial general de auditoría
            </h3>

            <p className="text-sm text-gray-500">
              Trazabilidad de todos los movimientos del Lead.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={cargando}
          onClick={() => setRecarga((n) => n + 1)}
          className="gap-2"
        >
          <RefreshCw
            className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`}
          />
          Actualizar historial
        </Button>

      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-4">

        <span className="text-sm text-gray-500">
          Información de solo consulta
        </span>

        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          {historial.length} movimientos
        </span>

      </div>

      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          Consultando historial...
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setRecarga((n) => n + 1)}
            className="mt-2 font-semibold underline"
          >
            Reintentar
          </button>
        </div>
      ) : historial.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">
          No existen movimientos registrados para este Lead.
        </div>
      ) : (
        <div className="space-y-4">

          {historial.map((item) => (
            <article
              key={item.IdHistorial}
              className="min-w-0 rounded-xl border border-gray-200 border-l-4 border-l-emerald-600 p-4"
            >

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                  {nombreEvento(item.TipoEvento)}
                </span>

                <span className="text-xs text-gray-400">
                  Movimiento #{item.IdHistorial}
                </span>

              </div>

              <p className="mb-3 whitespace-pre-wrap break-words font-medium text-gray-800">
                {item.Descripcion}
              </p>

              <div className="flex flex-col gap-2 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">

                <span className="flex items-center gap-2">
                  <User className="h-4 w-4 shrink-0 text-emerald-700" />

                  <span className="break-words">
                    {item.NombreUsuarioEvento || 'Usuario registrado'}
                  </span>
                </span>

                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0" />
                  {formatearFecha(item.FechaEvento)}
                </span>

              </div>

              {(item.IdEstadoAnterior != null ||
                item.IdEstadoNuevo != null) && (
                <div className="mt-3 rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
                  ID estado anterior: {item.IdEstadoAnterior ?? '—'}
                  {' → '}
                  ID estado nuevo: {item.IdEstadoNuevo ?? '—'}
                </div>
              )}

              {(item.DatosAnteriores || item.DatosNuevos) && (
                <details className="mt-4 rounded-lg border border-gray-200 p-3">

                  <summary className="cursor-pointer text-sm font-semibold text-emerald-700">
                    Ver detalle del movimiento
                  </summary>

                  <div
                    className={`mt-3 grid min-w-0 gap-3 ${
                      item.DatosAnteriores && item.DatosNuevos
                        ? 'grid-cols-1 md:grid-cols-2'
                        : 'grid-cols-1'
                    }`}
                  >
                    <DatosHistorial
                      titulo="Información anterior"
                      datos={item.DatosAnteriores}
                      anterior
                    />

                    <DatosHistorial
                      titulo="Información nueva"
                      datos={item.DatosNuevos}
                    />
                  </div>

                </details>
              )}

            </article>
          ))}

        </div>
      )}

    </section>
  );
};

export default HistorialLead;
