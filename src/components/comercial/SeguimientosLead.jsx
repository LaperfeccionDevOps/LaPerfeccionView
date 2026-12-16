
import React, { useEffect, useState, useRef } from 'react';
import { MessageSquare, Calendar, Clock, User, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { usePermisosComercial } from './PermisosComercial';
import AlertaComercial from './AlertaComercial';

import {
  listarSeguimientos,
  crearSeguimiento,
} from '@/services/comercialService';

const formatearFecha = (fecha) => fecha
  ? new Date(fecha).toLocaleDateString('es-CO', {
      timeZone: 'America/Bogota', day: '2-digit', month: '2-digit', year: 'numeric',
    })
  : '—';

const formatearHora = (fecha) => fecha
  ? new Date(fecha).toLocaleTimeString('es-CO', {
      timeZone: 'America/Bogota', hour: 'numeric', minute: '2-digit', hour12: true,
    })
  : '—';

const SeguimientosLead = ({ idLead, esFinal = false, onActualizado }) => {
  const { user } = useAuth();
  const { puedeGestionar, puedeConsultar } = usePermisosComercial();

  const [seguimientos, setSeguimientos] = useState([]);
  const [descripcion, setDescripcion] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [alerta, setAlerta] = useState(null);

  const solicitud = useRef(0);
  const bloqueoGuardado = useRef(false);

  const puedeRegistrar = puedeGestionar && !esFinal;

  const cargarSeguimientos = async () => {
    const numero = ++solicitud.current;

    setCargando(true);
    setError('');

    try {
      const datos = await listarSeguimientos(idLead);

      if (numero === solicitud.current) {
        setSeguimientos(Array.isArray(datos) ? datos : []);
      }
    } catch (err) {
      if (numero === solicitud.current) {
        setError(err.message || 'No fue posible consultar los seguimientos.');
      }
    } finally {
      if (numero === solicitud.current) {
        setCargando(false);
      }
    }
  };

  useEffect(() => {
    setSeguimientos([]);
    setDescripcion('');
    setAlerta(null);

    if (idLead && puedeConsultar) {
      cargarSeguimientos();
    }

    return () => {
      solicitud.current += 1;
    };
  }, [idLead, puedeConsultar]);

  const guardar = async (event) => {
    event.preventDefault();

    if (!puedeRegistrar || bloqueoGuardado.current) return;

    const texto = descripcion.trim();

    if (!texto) {
      setAlerta({
        tipo: 'advertencia',
        titulo: 'Información requerida',
        mensaje: 'Escriba la descripción del seguimiento.',
      });
      return;
    }

    bloqueoGuardado.current = true;
    setGuardando(true);

    try {
      await crearSeguimiento(idLead, {
        Descripcion: texto,
      });

      setDescripcion('');

      setAlerta({
        tipo: 'exito',
        titulo: '¡Seguimiento registrado!',
        mensaje: 'El seguimiento comercial se guardó correctamente.',
      });

      await cargarSeguimientos();

      if (onActualizado) {
        Promise.resolve()
          .then(() => onActualizado())
          .catch(console.error);
      }
    } catch (err) {
      setAlerta({
        tipo: 'error',
        titulo: 'No fue posible guardar',
        mensaje: err.message || 'Intente nuevamente.',
      });
    } finally {
      bloqueoGuardado.current = false;
      setGuardando(false);
    }
  };

  if (!puedeConsultar) return null;

  return (
    <section className="mt-6 w-full min-w-0 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">

      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-emerald-50 p-3">
          <MessageSquare className="h-6 w-6 text-emerald-700" />
        </div>

        <div>
          <h3 className="text-lg font-bold text-gray-900">
            Seguimientos comerciales
          </h3>
          <p className="text-sm text-gray-500">
            Registro de actividades y gestión del Lead.
          </p>
        </div>
      </div>

      {puedeRegistrar && (
        <form onSubmit={guardar} className="mb-6 space-y-4">

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <div>
              <label className="mb-1 block text-sm font-medium">
                Fecha del seguimiento
              </label>
              <div className="rounded-lg border bg-gray-50 p-3 text-sm">
                Automática al guardar
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Usuario responsable del seguimiento
              </label>
              <div className="break-words rounded-lg border bg-gray-50 p-3 text-sm">
                {user?.name || 'Usuario autenticado'}
              </div>
            </div>

          </div>

          <div>
            <label
              htmlFor="descripcion-seguimiento"
              className="mb-1 block text-sm font-medium"
            >
              Descripción del seguimiento *
            </label>

            <textarea
              id="descripcion-seguimiento"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              disabled={guardando}
              rows={4}
              placeholder="Describa la gestión realizada con el cliente..."
              className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={guardando}
              className="w-full bg-emerald-700 text-white hover:bg-emerald-800 sm:w-auto"
            >
              {guardando && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}

              {guardando ? 'Guardando...' : 'Guardar seguimiento'}
            </Button>
          </div>

        </form>
      )}

      <div className="border-t border-gray-200 pt-5">

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-semibold text-gray-900">
            Historial de seguimientos
          </h4>

          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {seguimientos.length} registros
          </span>
        </div>

        {cargando ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Consultando seguimientos...
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
            <button
              type="button"
              onClick={cargarSeguimientos}
              className="mt-2 font-semibold underline"
            >
              Reintentar
            </button>
          </div>
        ) : seguimientos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">
            Todavía no se han registrado seguimientos para este Lead.
          </div>
        ) : (
          <div className="space-y-3">

            {seguimientos.map((item) => (
              <article
                key={item.IdSeguimiento}
                className="min-w-0 rounded-xl border border-gray-200 border-l-4 border-l-emerald-600 bg-gray-50 p-4"
              >
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800">
                  {item.Descripcion}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-gray-200 pt-3 text-xs text-gray-600">
                  <span className="flex min-w-0 items-center gap-2">
                    <User className="h-4 w-4 shrink-0 text-emerald-700" />
                    <span className="break-words">{item.NombreUsuarioSeguimiento || 'Usuario registrado'}</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 shrink-0" />
                      {formatearFecha(item.FechaSeguimiento)}
                    </span>
                    <span className="flex items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0" />
                      {formatearHora(item.FechaSeguimiento)}
                    </span>
                  </div>
                </div>
              </article>
            ))}

          </div>
        )}

      </div>

      <AlertaComercial
        abierta={Boolean(alerta)}
        tipo={alerta?.tipo}
        titulo={alerta?.titulo}
        mensaje={alerta?.mensaje}
        onCerrar={() => setAlerta(null)}
      />

    </section>
  );
};

export default SeguimientosLead;
