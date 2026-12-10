import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatearExpedienteDisciplinario } from "@/utils/formatearExpedienteDisciplinario";

const DIAS_MINIMOS_REPROGRAMACION = 1;

function formatearFechaInput(fecha) {
  const year = fecha.getFullYear();
  const month = String(fecha.getMonth() + 1).padStart(2, "0");
  const day = String(fecha.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatearFechaVisual(fecha) {
  if (!fecha) {
    return "—";
  }

  const [year, month, day] = String(fecha).slice(0, 10).split("-");

  if (!year || !month || !day) {
    return fecha;
  }

  return `${day}/${month}/${year}`;
}

function sumarDiasCalendario(fechaInicial, cantidadDias) {
  const resultado = new Date(fechaInicial);
  resultado.setDate(resultado.getDate() + cantidadDias);
  return resultado;
}

function obtenerMensajeBackend(data, mensajePorDefecto) {
  const detalle = data?.detail;

  if (typeof detalle === "string") {
    return detalle;
  }

  if (detalle && typeof detalle === "object") {
    return detalle.mensaje || mensajePorDefecto;
  }

  return mensajePorDefecto;
}

function obtenerTokenAutenticacion() {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    ""
  );
}

function obtenerUsuarioMovimiento() {
  try {
    const usuarioGuardado =
      localStorage.getItem("usuario") ||
      localStorage.getItem("user");

    if (usuarioGuardado) {
      const usuario = JSON.parse(usuarioGuardado);

      return (
        usuario?.NombreUsuario ||
        usuario?.nombreUsuario ||
        usuario?.Username ||
        usuario?.username ||
        usuario?.Usuario ||
        usuario?.usuario ||
        "rrll"
      );
    }
  } catch (error) {
    console.warn(
      "No fue posible obtener el usuario autenticado desde localStorage:",
      error
    );
  }

  return "rrll";
}

export default function AgendaDisciplinariaView({
  onVolver,
  onAbrirProceso,
  onAbrirAgendaGeneral,
}) {
  const API_BASE = (
    import.meta.env.VITE_API_BASE_URL || ""
  ).replace(/\/$/, "");

  const [fechaFiltro, setFechaFiltro] = useState("");
  const [agenda, setAgenda] = useState([]);
  const [total, setTotal] = useState(0);
  const [fechaConsulta, setFechaConsulta] = useState("");

  // Contexto de la consulta actual.
  // Vacío = pantalla inicial; HOY/FECHA/GENERAL = consulta realizada.
  const [tipoConsultaAgenda, setTipoConsultaAgenda] = useState("");

  // Indica desde dónde se aplicó el filtro de estado.
  // INICIAL = la pantalla estaba vacía.
  // CONSULTA = ya existía una consulta antes del filtro.
  const [origenFiltroEstado, setOrigenFiltroEstado] = useState("");

  // Snapshot de la consulta que existía antes de aplicar un filtro de estado.
  // Permite que "Limpiar filtro" regrese exactamente a esa consulta.
  const [agendaAntesFiltroEstado, setAgendaAntesFiltroEstado] = useState(null);
  const [totalAntesFiltroEstado, setTotalAntesFiltroEstado] = useState(0);
  const [fechaConsultaAntesFiltroEstado, setFechaConsultaAntesFiltroEstado] =
    useState("");
  const [tipoConsultaAntesFiltroEstado, setTipoConsultaAntesFiltroEstado] =
    useState("");

  // Filtro visual de estados de la agenda. No modifica estados ni datos en BD.
  const [filtroEstadoAgenda, setFiltroEstadoAgenda] = useState("TODOS");
  const [paginaAgenda, setPaginaAgenda] = useState(1);
  const EVENTOS_POR_PAGINA = 15;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");
  const [notificacionReprogramacion, setNotificacionReprogramacion] =
    useState(null);

  const [mostrarHistorial, setMostrarHistorial] = useState(false);
  const [busquedaHistorial, setBusquedaHistorial] = useState("");
  const [consultaHistorial, setConsultaHistorial] = useState("");
  const [historial, setHistorial] = useState([]);
  const [paginaHistorial, setPaginaHistorial] = useState(1);
  const [hayMasHistorial, setHayMasHistorial] = useState(false);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [errorHistorial, setErrorHistorial] = useState("");

  const limpiarHistorial = () => {
    setBusquedaHistorial("");
    setConsultaHistorial("");
    setHistorial([]);
    setPaginaHistorial(1);
    setHayMasHistorial(false);
    setErrorHistorial("");
  };

  const consultarHistorial = async (termino, pagina = 1) => {
    if (cargandoHistorial || termino.trim().length < 2) return;
    setCargandoHistorial(true);
    setErrorHistorial("");
    setHistorial([]);
    setHayMasHistorial(false);
    setConsultaHistorial(termino.trim());
    try {
      const params = new URLSearchParams({ busqueda: termino.trim(), pagina: String(pagina) });
      const res = await fetch(`${API_BASE}/agenda-disciplinaria/reprogramaciones/consulta?${params}`, {
        headers: { Authorization: `Bearer ${obtenerTokenAutenticacion()}` },
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(obtenerMensajeBackend(data, "No se pudo consultar el historial."));
      setHistorial(Array.isArray(data.registros) ? data.registros : []);
      setPaginaHistorial(pagina);
      setHayMasHistorial(Boolean(data.hayMas));
    } catch (err) {
      setErrorHistorial(err.message || "Error consultando el historial.");
    } finally {
      setCargandoHistorial(false);
    }
  };

  const [solicitudesPendientes, setSolicitudesPendientes] = useState([]);
  const [loadingSolicitudes, setLoadingSolicitudes] = useState(false);
  const [errorSolicitudes, setErrorSolicitudes] = useState("");
  const [mostrarSolicitudesPendientes, setMostrarSolicitudesPendientes] =
    useState(true);

  const [eventoSeleccionado, setEventoSeleccionado] = useState(null);

  const [modalReprogramarAbierto, setModalReprogramarAbierto] =
    useState(false);
  const [fechaNueva, setFechaNueva] = useState("");
  const [horaInicioNueva, setHoraInicioNueva] = useState("");
  const [motivoReprogramacion, setMotivoReprogramacion] =
    useState("");
  const [horariosDisponibles, setHorariosDisponibles] = useState([]);
  const [loadingHorarios, setLoadingHorarios] = useState(false);
  const [guardandoReprogramacion, setGuardandoReprogramacion] =
    useState(false);
  const [errorReprogramacion, setErrorReprogramacion] = useState("");

  const [modalCancelarAbierto, setModalCancelarAbierto] =
    useState(false);
  const [motivoCancelacion, setMotivoCancelacion] = useState("");
  const [guardandoCancelacion, setGuardandoCancelacion] =
    useState(false);
  const [errorCancelacion, setErrorCancelacion] = useState("");

  const [modalEnlaceVirtualAbierto, setModalEnlaceVirtualAbierto] =
    useState(false);
  const [eventoEnlaceVirtual, setEventoEnlaceVirtual] = useState(null);
  const [enlaceVirtual, setEnlaceVirtual] = useState("");
  const [guardandoEnlaceVirtual, setGuardandoEnlaceVirtual] =
    useState(false);
  const [errorEnlaceVirtual, setErrorEnlaceVirtual] = useState("");

  const [modalAutorizacionAbierto, setModalAutorizacionAbierto] =
    useState(false);
  const [eventoAutorizacion, setEventoAutorizacion] = useState(null);
  const [fechaAutorizada, setFechaAutorizada] = useState("");
  const [observacionAutorizacion, setObservacionAutorizacion] =
    useState("");
  const [guardandoAutorizacion, setGuardandoAutorizacion] =
    useState(false);
  const [errorAutorizacion, setErrorAutorizacion] = useState("");
  const [notificacionRechazo, setNotificacionRechazo] = useState(null);

  const [modalBloqueoAbierto, setModalBloqueoAbierto] = useState(false);
  const [fechaBloqueo, setFechaBloqueo] = useState("");
  const [tipoBloqueo, setTipoBloqueo] = useState("DIA_COMPLETO");
  const [horaInicioBloqueo, setHoraInicioBloqueo] = useState("");
  const [horaFinBloqueo, setHoraFinBloqueo] = useState("");
  const [motivoBloqueo, setMotivoBloqueo] = useState("");
  const [guardandoBloqueo, setGuardandoBloqueo] = useState(false);
  const [errorBloqueo, setErrorBloqueo] = useState("");
  const [conflictosBloqueo, setConflictosBloqueo] = useState([]);
  const [notificacionBloqueo, setNotificacionBloqueo] = useState(null);

  const [bloqueosAgenda, setBloqueosAgenda] = useState([]);
  const [loadingBloqueos, setLoadingBloqueos] = useState(false);
  const [errorBloqueos, setErrorBloqueos] = useState("");
  const [modalDiasBloqueadosAbierto, setModalDiasBloqueadosAbierto] = useState(false);
  const [desbloqueandoId, setDesbloqueandoId] = useState(null);
  const [filtroFechaBloqueos, setFiltroFechaBloqueos] = useState("");
  const [filtroTipoBloqueos, setFiltroTipoBloqueos] = useState("TODOS");
  const [paginaBloqueos, setPaginaBloqueos] = useState(1);
  const BLOQUEOS_POR_PAGINA = 10;

  const bloqueosFiltrados = useMemo(() => {
    return bloqueosAgenda.filter((bloqueo) => {
      const coincideFecha =
        !filtroFechaBloqueos ||
        String(bloqueo?.FechaBloqueo || "").slice(0, 10) === filtroFechaBloqueos;

      const coincideTipo =
        filtroTipoBloqueos === "TODOS" ||
        String(bloqueo?.TipoBloqueo || "").toUpperCase() === filtroTipoBloqueos;

      return coincideFecha && coincideTipo;
    });
  }, [bloqueosAgenda, filtroFechaBloqueos, filtroTipoBloqueos]);

  const totalPaginasBloqueos = Math.max(
    1,
    Math.ceil(bloqueosFiltrados.length / BLOQUEOS_POR_PAGINA)
  );

  const bloqueosPaginados = useMemo(() => {
    const inicio = (paginaBloqueos - 1) * BLOQUEOS_POR_PAGINA;
    return bloqueosFiltrados.slice(inicio, inicio + BLOQUEOS_POR_PAGINA);
  }, [bloqueosFiltrados, paginaBloqueos]);

  const usuarioMovimiento = useMemo(
    () => obtenerUsuarioMovimiento(),
    []
  );

  const fechaMinimaReprogramacion = useMemo(() => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    return formatearFechaInput(
      sumarDiasCalendario(
        hoy,
        DIAS_MINIMOS_REPROGRAMACION
      )
    );
  }, []);

  const obtenerEstiloEstado = (evento) => {
    const estado = String(evento?.EstadoAgenda || "")
      .trim()
      .toUpperCase();

    const color = String(evento?.ColorAgenda || "")
      .trim()
      .toUpperCase();

    if (estado === "ATENDIDO" || color === "VERDE") {
      return {
        fila: "bg-emerald-50 hover:bg-emerald-100 border-emerald-200",
        badge:
          "bg-emerald-100 text-emerald-800 border-emerald-300",
        punto: "bg-emerald-500",
      };
    }

    if (estado === "EN_CURSO" || color === "AMARILLO") {
      return {
        fila: "bg-amber-50 hover:bg-amber-100 border-amber-200",
        badge: "bg-amber-100 text-amber-800 border-amber-300",
        punto: "bg-amber-500",
      };
    }

    if (estado === "PROGRAMADO" || color === "AZUL") {
      return {
        fila: "bg-blue-50 hover:bg-blue-100 border-blue-200",
        badge: "bg-blue-100 text-blue-800 border-blue-300",
        punto: "bg-blue-500",
      };
    }

    if (estado === "CANCELADO" || color === "ROJO") {
      return {
        fila: "bg-red-50 hover:bg-red-100 border-red-200",
        badge: "bg-red-100 text-red-800 border-red-300",
        punto: "bg-red-500",
      };
    }

    if (estado === "REPROGRAMADO" || color === "GRIS") {
      return {
        fila: "bg-gray-50 hover:bg-gray-100 border-gray-200",
        badge: "bg-gray-100 text-gray-700 border-gray-300",
        punto: "bg-gray-500",
      };
    }

    return {
      fila: "bg-white hover:bg-slate-50 border-slate-200",
      badge: "bg-slate-100 text-slate-700 border-slate-300",
      punto: "bg-slate-400",
    };
  };

  const eventoEsVirtual = (evento) =>
    String(evento?.Modalidad || "")
      .trim()
      .toUpperCase() === "VIRTUAL";

  const eventoTieneEnlaceVirtual = (evento) =>
    Boolean(
      String(
        evento?.LugarCitacion ||
          evento?.EnlaceVirtual ||
          ""
      ).trim()
    );

  const estadoPermiteAcciones = (evento) => {
    const estado = String(evento?.EstadoAgenda || "")
      .trim()
      .toUpperCase();

    return [
      "PROGRAMADO",
      "EN_CURSO",
      "REPROGRAMADO",
    ].includes(estado);
  };

  const procesarRespuestaAgenda = (data, fechaAlterna = "") => {
    const eventos = Array.isArray(data?.eventos)
      ? data.eventos
      : [];

    setAgenda(eventos);

    setTotal(Number(data?.total || 0));

    setFechaConsulta(
      data?.fecha || fechaAlterna || ""
    );

    setPaginaAgenda(1);

    // La agenda puede traer la empresa directamente. Si un evento no la trae,
    // consultamos el proceso disciplinario ya existente para completar el dato
    // sin modificar la lógica de agenda.
    const eventosSinEmpresa = eventos.filter(
      (evento) =>
        evento?.IdProcesoDisciplinario &&
        !obtenerEmpresaEvento(evento)
    );

    if (eventosSinEmpresa.length > 0) {
      const token = obtenerTokenAutenticacion();

      Promise.all(
        eventosSinEmpresa.map(async (evento) => {
          try {
            const res = await fetch(
              `${API_BASE}/procesos-disciplinarios/${evento.IdProcesoDisciplinario}`,
              {
                headers: token
                  ? {
                      Authorization: `Bearer ${token}`,
                    }
                  : undefined,
              }
            );

            if (!res.ok) {
              return null;
            }

            const proceso = await res.json().catch(() => null);

            if (!proceso) {
              return null;
            }

            return {
              IdAgendaProcesoDisciplinario:
                evento.IdAgendaProcesoDisciplinario,
              IdProcesoDisciplinario:
                evento.IdProcesoDisciplinario,
              NombreEmpresa:
                proceso?.NombreEmpresa ||
                proceso?.nombreEmpresa ||
                proceso?.Empresa ||
                proceso?.empresa ||
                "",
              CodigoEmpresa:
                proceso?.CodigoEmpresa ||
                proceso?.codigoEmpresa ||
                "",
              IdEmpresaContratante:
                proceso?.IdEmpresaContratante ||
                proceso?.idEmpresaContratante ||
                null,
              LogoEmpresa:
                proceso?.LogoEmpresa ||
                proceso?.logoEmpresa ||
                "",
            };
          } catch (errorEmpresa) {
            console.warn(
              "No fue posible completar la empresa del evento de agenda:",
              errorEmpresa
            );
            return null;
          }
        })
      ).then((empresas) => {
        const empresasValidas = empresas.filter(Boolean);

        if (empresasValidas.length === 0) {
          return;
        }

        setAgenda((agendaActual) =>
          agendaActual.map((eventoActual) => {
            const empresa = empresasValidas.find(
              (item) =>
                item.IdAgendaProcesoDisciplinario ===
                eventoActual.IdAgendaProcesoDisciplinario
            );

            if (!empresa) {
              return eventoActual;
            }

            return {
              ...eventoActual,
              NombreEmpresa:
                empresa.NombreEmpresa ||
                eventoActual.NombreEmpresa,
              CodigoEmpresa:
                empresa.CodigoEmpresa ||
                eventoActual.CodigoEmpresa,
              IdEmpresaContratante:
                empresa.IdEmpresaContratante ||
                eventoActual.IdEmpresaContratante,
              LogoEmpresa:
                empresa.LogoEmpresa ||
                eventoActual.LogoEmpresa,
            };
          })
        );
      });
    }
  };

  const eventosFiltradosAgenda = useMemo(() => {
    if (filtroEstadoAgenda === "TODOS") {
      return agenda;
    }

    return agenda.filter(
      (evento) =>
        String(evento?.EstadoAgenda || "")
          .trim()
          .toUpperCase() === filtroEstadoAgenda
    );
  }, [agenda, filtroEstadoAgenda]);

  const totalPaginasAgenda = Math.max(
    1,
    filtroEstadoAgenda === "TODOS"
      ? 1
      : Math.ceil(
          eventosFiltradosAgenda.length / EVENTOS_POR_PAGINA
        )
  );

  const eventosPaginadosAgenda = useMemo(() => {
    if (filtroEstadoAgenda === "TODOS") {
      return eventosFiltradosAgenda;
    }

    const inicio =
      (paginaAgenda - 1) * EVENTOS_POR_PAGINA;

    return eventosFiltradosAgenda.slice(
      inicio,
      inicio + EVENTOS_POR_PAGINA
    );
  }, [eventosFiltradosAgenda, paginaAgenda, filtroEstadoAgenda]);

  const contarEventosPorEstado = (estado) =>
    agenda.filter(
      (evento) =>
        String(evento?.EstadoAgenda || "")
          .trim()
          .toUpperCase() === estado
    ).length;

  const limpiarFiltroEstadoAgenda = () => {
    setFiltroEstadoAgenda("TODOS");
    setPaginaAgenda(1);

    // Si existía una consulta antes del filtro, restaurarla exactamente.
    if (agendaAntesFiltroEstado !== null) {
      setAgenda(agendaAntesFiltroEstado);
      setTotal(totalAntesFiltroEstado);
      setFechaConsulta(fechaConsultaAntesFiltroEstado);
      setTipoConsultaAgenda(tipoConsultaAntesFiltroEstado);
    } else {
      // Si el filtro nació desde la pantalla inicial, volver a dejarla vacía.
      setAgenda([]);
      setTotal(0);
      setFechaConsulta("");
      setTipoConsultaAgenda("");
    }

    setOrigenFiltroEstado("");
    setAgendaAntesFiltroEstado(null);
    setTotalAntesFiltroEstado(0);
    setFechaConsultaAntesFiltroEstado("");
    setTipoConsultaAntesFiltroEstado("");
  };

  const consultarEstadoGlobal = async (estado) => {
    try {
      // Solo guardamos la consulta original una vez.
      // Si Yeny cambia de un estado a otro, el "Limpiar filtro"
      // debe regresar al mismo punto inicial, no al estado anterior.
      if (origenFiltroEstado === "") {
        setAgendaAntesFiltroEstado([...agenda]);
        setTotalAntesFiltroEstado(total);
        setFechaConsultaAntesFiltroEstado(fechaConsulta);
        setTipoConsultaAntesFiltroEstado(tipoConsultaAgenda);
        setOrigenFiltroEstado(
          tipoConsultaAgenda ? "CONSULTA" : "INICIAL"
        );
      }

      setLoading(true);
      setError("");
      setMensajeExito("");

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/calendario/listado`
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo consultar la agenda para el estado seleccionado."
          )
        );
      }

      // La consulta por estado SIEMPRE es global:
      // no importa si Yeny estaba viendo hoy o una fecha específica.
      procesarRespuestaAgenda(data);
      setFechaConsulta("");
      setTipoConsultaAgenda("GENERAL");
      setFiltroEstadoAgenda(estado);
      setPaginaAgenda(1);
    } catch (err) {
      setAgenda([]);
      setTotal(0);
      setError(
        err?.message ||
          "Error consultando los eventos del estado seleccionado."
      );
    } finally {
      setLoading(false);
    }
  };

  const cargarAgendaCompleta = async () => {
    try {
      setLoading(true);
      setError("");
      setMensajeExito("");

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/calendario/listado`
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo cargar la agenda completa."
          )
        );
      }

      procesarRespuestaAgenda(data);
      setFechaConsulta("");
      setTipoConsultaAgenda("GENERAL");
      setOrigenFiltroEstado("");
      setPaginaAgenda(1);
    } catch (err) {
      setError(
        err?.message ||
          "Error cargando la agenda completa."
      );
    } finally {
      setLoading(false);
    }
  };

  const cargarSolicitudesPendientes = async () => {
    try {
      setLoadingSolicitudes(true);
      setErrorSolicitudes("");

      const res = await fetch(
        `${API_BASE}/solicitudes-autorizacion-agenda-disciplinaria/pendientes`
      );

      const data = await res.json().catch(() => []);

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudieron cargar las solicitudes excepcionales pendientes."
          )
        );
      }

      setSolicitudesPendientes(
        Array.isArray(data)
          ? data
          : []
      );
    } catch (err) {
      setSolicitudesPendientes([]);
      setErrorSolicitudes(
        err?.message ||
          "Error cargando las solicitudes excepcionales pendientes."
      );
    } finally {
      setLoadingSolicitudes(false);
    }
  };

  const cargarAgendaHoy = async () => {
    try {
      setLoading(true);
      setError("");
      setMensajeExito("");

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/hoy/listado`
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo cargar la agenda de hoy."
          )
        );
      }

      procesarRespuestaAgenda(data);
      setTipoConsultaAgenda("HOY");
      setOrigenFiltroEstado("");
    } catch (err) {
      setError(
        err?.message ||
          "Error cargando agenda."
      );
    } finally {
      setLoading(false);
    }
  };

  const buscarPorFecha = async () => {
    try {
      if (!fechaFiltro) {
        setError("Seleccione una fecha.");
        return;
      }

      setLoading(true);
      setError("");
      setMensajeExito("");

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/fecha/${fechaFiltro}`
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo consultar la agenda por fecha."
          )
        );
      }

      procesarRespuestaAgenda(
        data,
        fechaFiltro
      );
      setTipoConsultaAgenda("FECHA");
      setOrigenFiltroEstado("");
    } catch (err) {
      setError(
        err?.message ||
          "Error consultando agenda."
      );
    } finally {
      setLoading(false);
    }
  };

  const recargarAgendaActual = async () => {
    if (fechaFiltro) {
      await buscarPorFecha();
      return;
    }

    await cargarAgendaHoy();
  };

  const abrirProceso = (evento) => {
    if (!evento?.IdProcesoDisciplinario) {
      setError(
        "Este evento no tiene proceso disciplinario asociado."
      );
      return;
    }

    if (typeof onAbrirProceso === "function") {
      onAbrirProceso(
        evento.IdProcesoDisciplinario
      );
    }
  };

  const cerrarModalEnlaceVirtual = () => {
    if (guardandoEnlaceVirtual) {
      return;
    }

    setModalEnlaceVirtualAbierto(false);
    setEventoEnlaceVirtual(null);
    setEnlaceVirtual("");
    setErrorEnlaceVirtual("");
  };

  const abrirModalEnlaceVirtual = (evento) => {
    setEventoEnlaceVirtual(evento);
    setEnlaceVirtual(
      String(
        evento?.LugarCitacion ||
          evento?.EnlaceVirtual ||
          ""
      ).trim()
    );
    setErrorEnlaceVirtual("");
    setModalEnlaceVirtualAbierto(true);
  };

  const guardarEnlaceVirtual = async () => {
    if (
      !eventoEnlaceVirtual
        ?.IdAgendaProcesoDisciplinario
    ) {
      setErrorEnlaceVirtual(
        "No se encontró la citación virtual que desea actualizar."
      );
      return;
    }

    const enlaceNormalizado =
      enlaceVirtual.trim();

    if (!enlaceNormalizado) {
      setErrorEnlaceVirtual(
        "Ingrese el enlace de la reunión virtual."
      );
      return;
    }

    if (
      !/^https?:\/\//i.test(
        enlaceNormalizado
      )
    ) {
      setErrorEnlaceVirtual(
        "El enlace debe comenzar por http:// o https://."
      );
      return;
    }

    try {
      setGuardandoEnlaceVirtual(true);
      setErrorEnlaceVirtual("");

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/${eventoEnlaceVirtual.IdAgendaProcesoDisciplinario}/enlace-virtual`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${obtenerTokenAutenticacion()}`,
          },
          body: JSON.stringify({
            EnlaceVirtual: enlaceNormalizado,
            UsuarioMovimiento:
              usuarioMovimiento,
          }),
        }
      );

      const data =
        await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo guardar el enlace de la reunión."
          )
        );
      }

      setMensajeExito(
        data?.mensaje ||
          "El enlace virtual fue registrado y se gestionó la notificación al trabajador."
      );

      cerrarModalEnlaceVirtual();
      await recargarAgendaActual();
    } catch (err) {
      setErrorEnlaceVirtual(
        err?.message ||
          "Error guardando el enlace de la reunión."
      );
    } finally {
      setGuardandoEnlaceVirtual(false);
    }
  };

  const cerrarModalReprogramar = () => {
  setModalReprogramarAbierto(false);
  setEventoSeleccionado(null);
  setFechaNueva("");
  setHoraInicioNueva("");
  setMotivoReprogramacion("");
  setHorariosDisponibles([]);
  setErrorReprogramacion("");
};

  const abrirModalReprogramar = (evento) => {
    setEventoSeleccionado(evento);
    setFechaNueva("");
    setHoraInicioNueva("");
    setMotivoReprogramacion("");
    setHorariosDisponibles([]);
    setErrorReprogramacion("");
    setModalReprogramarAbierto(true);
  };

 const cerrarModalCancelar = () => {
  setModalCancelarAbierto(false);
  setEventoSeleccionado(null);
  setMotivoCancelacion("");
  setErrorCancelacion("");
};

  const abrirModalCancelar = (evento) => {
    setEventoSeleccionado(evento);
    setMotivoCancelacion("");
    setErrorCancelacion("");
    setModalCancelarAbierto(true);
  };

  const obtenerEmpresaEvento = (evento) => {
    const nombreEmpresa =
      evento?.NombreEmpresa ||
      evento?.nombreEmpresa ||
      evento?.Empresa ||
      evento?.empresa ||
      evento?.NombreEmpresaContratante ||
      evento?.nombreEmpresaContratante ||
      "";

    return String(nombreEmpresa).trim();
  };

  const obtenerCodigoEmpresaEvento = (evento) => {
    const codigo =
      evento?.CodigoEmpresa ||
      evento?.codigoEmpresa ||
      evento?.CodigoEmpresaContratante ||
      evento?.codigoEmpresaContratante ||
      "";

    return String(codigo).trim();
  };

  const cargarHorariosDisponibles = async (fecha) => {
    if (!fecha) {
      setHorariosDisponibles([]);
      setHoraInicioNueva("");
      return;
    }

    try {
      setLoadingHorarios(true);
      setErrorReprogramacion("");
      setHoraInicioNueva("");

      const parametrosViernes = new URLSearchParams();
      parametrosViernes.set("es_reprogramacion", "true");

      if (eventoSeleccionado?.IdRegistroPersonal) {
        parametrosViernes.set(
          "id_registro_personal",
          eventoSeleccionado.IdRegistroPersonal
        );
      }

      if (eventoSeleccionado?.IdProcesoDisciplinario) {
        parametrosViernes.set(
          "id_proceso_disciplinario",
          eventoSeleccionado.IdProcesoDisciplinario
        );
      }

      const query = parametrosViernes.toString();

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/horarios-disponibles/${fecha}${
          query ? `?${query}` : ""
        }`,
        {
          headers: {
            Authorization: `Bearer ${obtenerTokenAutenticacion()}`,
          },
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudieron consultar los horarios disponibles."
          )
        );
      }

      let horarios = Array.isArray(data?.horarios)
        ? data.horarios
        : [];

      const mismoDiaActual =
        eventoSeleccionado?.FechaEvento === fecha;

      if (
        mismoDiaActual &&
        eventoSeleccionado?.HoraInicio &&
        eventoSeleccionado?.HoraFin
      ) {
        const horaInicioActual = String(
          eventoSeleccionado.HoraInicio
        ).slice(0, 5);

        const yaExiste = horarios.some(
          (horario) =>
            String(horario?.HoraInicio || "").slice(0, 5) ===
            horaInicioActual
        );

        if (!yaExiste) {
          horarios = [
            ...horarios,
            {
              HoraInicio: horaInicioActual,
              HoraFin: String(
                eventoSeleccionado.HoraFin
              ).slice(0, 5),
              Etiqueta: `${horaInicioActual} - ${String(
                eventoSeleccionado.HoraFin
              ).slice(0, 5)} (horario actual)`,
            },
          ].sort((a, b) =>
            String(a.HoraInicio).localeCompare(
              String(b.HoraInicio)
            )
          );
        }
      }

      setHorariosDisponibles(horarios);

      if (horarios.length === 0) {
        setErrorReprogramacion(
          data?.mensaje ||
            "No existen horarios disponibles para la fecha seleccionada."
        );
      }
    } catch (err) {
      setHorariosDisponibles([]);
      setErrorReprogramacion(
        err?.message ||
          "Error consultando horarios disponibles."
      );
    } finally {
      setLoadingHorarios(false);
    }
  };

  const handleCambioFechaNueva = async (event) => {
    const nuevaFecha = event.target.value;

    setFechaNueva(nuevaFecha);
    await cargarHorariosDisponibles(nuevaFecha);
  };

  const reprogramarEvento = async () => {
    if (!eventoSeleccionado?.IdAgendaProcesoDisciplinario) {
      setErrorReprogramacion(
        "No se encontró el evento que desea reprogramar."
      );
      return;
    }

      if (!fechaNueva) {
        setErrorReprogramacion(
          "Seleccione la nueva fecha de la citación."
        );
        return;
      }

      if (fechaNueva < fechaMinimaReprogramacion) {
    setErrorReprogramacion(
      `La nueva fecha debe ser igual o posterior al ${fechaMinimaReprogramacion}.`
    );
    return;
  }

    if (!horaInicioNueva) {
      setErrorReprogramacion(
        "Seleccione un horario disponible."
      );
      return;
    }

    if (motivoReprogramacion.trim().length < 3) {
      setErrorReprogramacion(
        "Ingrese un motivo de reprogramación válido."
      );
      return;
    }

    try {
      setGuardandoReprogramacion(true);
      setErrorReprogramacion("");

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/${eventoSeleccionado.IdAgendaProcesoDisciplinario}/reprogramar`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${obtenerTokenAutenticacion()}`,
          },
          body: JSON.stringify({
            FechaEventoNueva: fechaNueva,
            HoraInicioNueva: `${horaInicioNueva}:00`,
            Motivo: motivoReprogramacion.trim(),
            UsuarioMovimiento: usuarioMovimiento,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo reprogramar la citación."
          )
        );
      }

    const fechaReprogramada = fechaNueva;

    const horarioSeleccionado = horariosDisponibles.find(
      (horario) =>
        String(horario?.HoraInicio || "").slice(0, 5) ===
        String(horaInicioNueva || "").slice(0, 5)
    );

    const horaInicioReprogramada = String(
      horarioSeleccionado?.HoraInicio ||
        horaInicioNueva ||
        ""
    ).slice(0, 5);

    const horaFinReprogramada = String(
      horarioSeleccionado?.HoraFin ||
        ""
    ).slice(0, 5);

    cerrarModalReprogramar();

    setFechaFiltro(fechaReprogramada);

    setNotificacionReprogramacion({
      fecha: formatearFechaVisual(fechaReprogramada),
      horaInicio: horaInicioReprogramada,
      horaFin: horaFinReprogramada,
    });

    try {
      setLoading(true);

      const resAgenda = await fetch(
        `${API_BASE}/agenda-disciplinaria/fecha/${fechaReprogramada}`
      );

      const dataAgenda = await resAgenda.json().catch(() => ({}));

      if (!resAgenda.ok) {
        throw new Error(
          obtenerMensajeBackend(
            dataAgenda,
            "La citación fue reprogramada, pero no se pudo cargar la nueva fecha."
          )
        );
      }

      procesarRespuestaAgenda(
        dataAgenda,
        fechaReprogramada
      );
    } catch (errorAgenda) {
      setError(
        errorAgenda?.message ||
          "La citación fue reprogramada, pero no se pudo actualizar la agenda."
      );
    } finally {
      setLoading(false);
    }
    } catch (err) {
      setErrorReprogramacion(
        err?.message ||
          "Error reprogramando la citación."
      );
    } finally {
      setGuardandoReprogramacion(false);
    }
  };

  const cancelarEvento = async () => {
    if (!eventoSeleccionado?.IdAgendaProcesoDisciplinario) {
      setErrorCancelacion(
        "No se encontró el evento que desea cancelar."
      );
      return;
    }

    if (motivoCancelacion.trim().length < 3) {
      setErrorCancelacion(
        "Ingrese un motivo de cancelación válido."
      );
      return;
    }

    try {
      setGuardandoCancelacion(true);
      setErrorCancelacion("");

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/${eventoSeleccionado.IdAgendaProcesoDisciplinario}/cancelar`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${obtenerTokenAutenticacion()}`,
          },
          body: JSON.stringify({
            Motivo: motivoCancelacion.trim(),
            UsuarioMovimiento: usuarioMovimiento,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo cancelar la citación."
          )
        );
      }

      cerrarModalCancelar();
      setMensajeExito(
        "La citación fue cancelada correctamente."
      );

      await recargarAgendaActual();
    } catch (err) {
      setErrorCancelacion(
        err?.message ||
          "Error cancelando la citación."
      );
    } finally {
      setGuardandoCancelacion(false);
    }
  };

  const cerrarModalAutorizacion = () => {
    setModalAutorizacionAbierto(false);
    setEventoAutorizacion(null);
    setFechaAutorizada("");
    setObservacionAutorizacion("");
    setErrorAutorizacion("");
  };

  const abrirModalAutorizacion = (solicitud) => {
    setEventoAutorizacion({
      ...solicitud,
      NumeroIdentificacion:
        solicitud?.NumeroDocumento ||
        solicitud?.NumeroIdentificacion ||
        "",
      FechaEvento:
        solicitud?.FechaSolicitada ||
        solicitud?.FechaEvento ||
        "",
    });
    setFechaAutorizada(
      solicitud?.FechaSolicitada ||
      ""
    );
    setObservacionAutorizacion("");
    setErrorAutorizacion("");
    setModalAutorizacionAbierto(true);
  };

  const crearAutorizacionViernes = async () => {
    if (
      !eventoAutorizacion?.IdSolicitudAutorizacion ||
      !eventoAutorizacion?.IdProcesoDisciplinario ||
      !eventoAutorizacion?.IdRegistroPersonal
    ) {
      setErrorAutorizacion(
        "No se encontró la solicitud, el trabajador o el expediente que se desea autorizar."
      );
      return;
    }

    if (!fechaAutorizada) {
      setErrorAutorizacion(
        "La solicitud no tiene un viernes registrado."
      );
      return;
    }

    const fechaSeleccionada = new Date(
      `${fechaAutorizada}T12:00:00`
    );

    if (fechaSeleccionada.getDay() !== 5) {
      setErrorAutorizacion(
        "La fecha solicitada debe corresponder a un viernes."
      );
      return;
    }

    try {
      setGuardandoAutorizacion(true);
      setErrorAutorizacion("");

      const res = await fetch(
        `${API_BASE}/solicitudes-autorizacion-agenda-disciplinaria/${eventoAutorizacion.IdSolicitudAutorizacion}/aprobar`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            UsuarioResuelve: usuarioMovimiento,
            ObservacionResolucion:
              observacionAutorizacion.trim() || null,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo aprobar la solicitud excepcional de viernes."
          )
        );
      }

      const expediente =
        formatearExpedienteDisciplinario(
          eventoAutorizacion.IdProcesoDisciplinario,
          eventoAutorizacion.FechaCreacion ||
            eventoAutorizacion.FechaSolicitud ||
            eventoAutorizacion.FechaSolicitada
        );

      const fechaAprobada = fechaAutorizada;

      cerrarModalAutorizacion();

      setMensajeExito(
        `Solicitud aprobada. Viernes ${formatearFechaVisual(
          fechaAprobada
        )} autorizado para el expediente ${expediente}. Operaciones podrá seleccionar un horario disponible.`
      );

      await cargarSolicitudesPendientes();
    } catch (err) {
      setErrorAutorizacion(
        err?.message ||
          "Error aprobando la solicitud excepcional."
      );
    } finally {
      setGuardandoAutorizacion(false);
    }
  };

  const rechazarSolicitudViernes = async () => {
    if (!eventoAutorizacion?.IdSolicitudAutorizacion) {
      setErrorAutorizacion(
        "No se encontró la solicitud excepcional que desea rechazar."
      );
      return;
    }

    const observacion = observacionAutorizacion.trim();

    if (observacion.length < 3) {
      setErrorAutorizacion(
        "Para rechazar la solicitud, registre en Observación de RRLL el motivo del rechazo."
      );
      return;
    }

    try {
      setGuardandoAutorizacion(true);
      setErrorAutorizacion("");

      const res = await fetch(
        `${API_BASE}/solicitudes-autorizacion-agenda-disciplinaria/${eventoAutorizacion.IdSolicitudAutorizacion}/rechazar`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            UsuarioResuelve: usuarioMovimiento,
            ObservacionResolucion: observacion,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo rechazar la solicitud excepcional de viernes."
          )
        );
      }

      const expediente =
        eventoAutorizacion?.IdProcesoDisciplinario
          ? formatearExpedienteDisciplinario(
              eventoAutorizacion.IdProcesoDisciplinario,
              eventoAutorizacion.FechaCreacion ||
                eventoAutorizacion.FechaSolicitud ||
                eventoAutorizacion.FechaSolicitada
            )
          : "";

      cerrarModalAutorizacion();

      setMensajeExito(
        expediente
          ? `Solicitud de viernes rechazada para el expediente ${expediente}.`
          : "Solicitud de viernes rechazada correctamente."
      );

      setNotificacionRechazo({
        titulo: "Solicitud rechazada",
        mensaje: expediente
          ? `La solicitud excepcional de viernes del expediente ${expediente} fue rechazada correctamente.`
          : "La solicitud excepcional de viernes fue rechazada correctamente.",
      });

      await cargarSolicitudesPendientes();
    } catch (err) {
      setErrorAutorizacion(
        err?.message ||
          "Error rechazando la solicitud excepcional."
      );
    } finally {
      setGuardandoAutorizacion(false);
    }
  };

  const obtenerRangoConsultaBloqueos = () => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const hasta = new Date(hoy);
    hasta.setMonth(hasta.getMonth() + 3);

    return {
      fechaDesde: formatearFechaInput(hoy),
      fechaHasta: formatearFechaInput(hasta),
    };
  };

  const cargarBloqueosAgenda = async () => {
    const token = obtenerTokenAutenticacion();

    if (!token) {
      setBloqueosAgenda([]);
      setErrorBloqueos(
        "No se encontró una sesión autenticada para consultar los bloqueos."
      );
      return;
    }

    const { fechaDesde, fechaHasta } = obtenerRangoConsultaBloqueos();

    try {
      setLoadingBloqueos(true);
      setErrorBloqueos("");

      const parametros = new URLSearchParams({
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta,
        incluir_inactivos: "false",
      });

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/bloqueos?${parametros.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudieron cargar los bloqueos de agenda."
          )
        );
      }

      setBloqueosAgenda(
        Array.isArray(data?.bloqueos) ? data.bloqueos : []
      );
    } catch (err) {
      setBloqueosAgenda([]);
      setErrorBloqueos(
        err?.message || "Error cargando los bloqueos de agenda."
      );
    } finally {
      setLoadingBloqueos(false);
    }
  };

  const abrirModalBloqueo = () => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    setFechaBloqueo(formatearFechaInput(hoy));
    setTipoBloqueo("DIA_COMPLETO");
    setHoraInicioBloqueo("");
    setHoraFinBloqueo("");
    setMotivoBloqueo("");
    setErrorBloqueo("");
    setConflictosBloqueo([]);
    setModalBloqueoAbierto(true);
  };

  const cerrarModalBloqueo = () => {
    if (guardandoBloqueo) {
      return;
    }

    setModalBloqueoAbierto(false);
    setFechaBloqueo("");
    setTipoBloqueo("DIA_COMPLETO");
    setHoraInicioBloqueo("");
    setHoraFinBloqueo("");
    setMotivoBloqueo("");
    setErrorBloqueo("");
    setConflictosBloqueo([]);
  };

  const guardarBloqueoAgenda = async () => {
    if (!fechaBloqueo) {
      setErrorBloqueo("Seleccione la fecha que desea bloquear.");
      return;
    }

    if (tipoBloqueo === "RANGO_HORARIO") {
      if (!horaInicioBloqueo || !horaFinBloqueo) {
        setErrorBloqueo(
          "Seleccione la hora inicial y la hora final del bloqueo."
        );
        return;
      }

      if (horaInicioBloqueo >= horaFinBloqueo) {
        setErrorBloqueo(
          "La hora final debe ser posterior a la hora inicial."
        );
        return;
      }
    }

    if (motivoBloqueo.trim().length < 3) {
      setErrorBloqueo("Ingrese un motivo de bloqueo válido.");
      return;
    }

    const token = obtenerTokenAutenticacion();

    if (!token) {
      setErrorBloqueo(
        "No se encontró una sesión autenticada para guardar el bloqueo."
      );
      return;
    }

    try {
      setGuardandoBloqueo(true);
      setErrorBloqueo("");
      setConflictosBloqueo([]);

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/bloqueos`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            FechaBloqueo: fechaBloqueo,
            TipoBloqueo: tipoBloqueo,
            HoraInicio:
              tipoBloqueo === "RANGO_HORARIO"
                ? `${horaInicioBloqueo}:00`
                : null,
            HoraFin:
              tipoBloqueo === "RANGO_HORARIO"
                ? `${horaFinBloqueo}:00`
                : null,
            Motivo: motivoBloqueo.trim(),
            UsuarioMovimiento: usuarioMovimiento,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const detalle = data?.detail;

        if (
          res.status === 409 &&
          detalle?.codigo === "AGENDA_CON_PROCESOS_ACTIVOS"
        ) {
          setConflictosBloqueo(
            Array.isArray(detalle?.procesosActivos)
              ? detalle.procesosActivos
              : []
          );
        }

        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo bloquear la agenda disciplinaria."
          )
        );
      }

      const confirmacionBloqueo = {
        fecha: formatearFechaVisual(fechaBloqueo),
        tipo: tipoBloqueo,
        horaInicio:
          tipoBloqueo === "RANGO_HORARIO"
            ? horaInicioBloqueo
            : "",
        horaFin:
          tipoBloqueo === "RANGO_HORARIO"
            ? horaFinBloqueo
            : "",
      };

      cerrarModalBloqueo();
      setMensajeExito("");
      setNotificacionBloqueo(confirmacionBloqueo);

      await cargarBloqueosAgenda();
      await recargarAgendaActual();
    } catch (err) {
      setErrorBloqueo(
        err?.message || "Error guardando el bloqueo de agenda."
      );
    } finally {
      setGuardandoBloqueo(false);
    }
  };

  const desbloquearAgenda = async (bloqueo) => {
    const idBloqueo =
      bloqueo?.IdBloqueoAgendaDisciplinaria;

    if (!idBloqueo) {
      setErrorBloqueos(
        "No se encontró el bloqueo que desea desbloquear."
      );
      return;
    }

    const confirmar = window.confirm(
      `¿Desea desbloquear la agenda del ${formatearFechaVisual(
        bloqueo.FechaBloqueo
      )}?`
    );

    if (!confirmar) {
      return;
    }

    const token = obtenerTokenAutenticacion();

    if (!token) {
      setErrorBloqueos(
        "No se encontró una sesión autenticada para desbloquear la agenda."
      );
      return;
    }

    try {
      setDesbloqueandoId(idBloqueo);
      setErrorBloqueos("");

      const res = await fetch(
        `${API_BASE}/agenda-disciplinaria/bloqueos/${idBloqueo}/desbloquear`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            UsuarioMovimiento: usuarioMovimiento,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          obtenerMensajeBackend(
            data,
            "No se pudo desbloquear la agenda disciplinaria."
          )
        );
      }

      setMensajeExito(
        data?.mensaje || "Agenda desbloqueada correctamente."
      );

      await cargarBloqueosAgenda();
    } catch (err) {
      setErrorBloqueos(
        err?.message || "Error desbloqueando la agenda."
      );
    } finally {
      setDesbloqueandoId(null);
    }
  };

  useEffect(() => {
    // La pantalla inicia vacía. Yeny decide qué quiere consultar.
    cargarSolicitudesPendientes();
    cargarBloqueosAgenda();
  }, []);

  useEffect(() => {
    setPaginaAgenda(1);
  }, [filtroEstadoAgenda]);

  useEffect(() => {
    if (paginaAgenda > totalPaginasAgenda) {
      setPaginaAgenda(totalPaginasAgenda);
    }
  }, [paginaAgenda, totalPaginasAgenda]);

  useEffect(() => {
    setPaginaBloqueos(1);
  }, [filtroFechaBloqueos, filtroTipoBloqueos]);

  useEffect(() => {
    if (paginaBloqueos > totalPaginasBloqueos) {
      setPaginaBloqueos(totalPaginasBloqueos);
    }
  }, [paginaBloqueos, totalPaginasBloqueos]);

  useEffect(() => {
    if (!notificacionRechazo) {
      return undefined;
    }

    const temporizador = window.setTimeout(() => {
      setNotificacionRechazo(null);
    }, 5000);

    return () => window.clearTimeout(temporizador);
  }, [notificacionRechazo]);

  useEffect(() => {
    if (!notificacionReprogramacion) {
      return undefined;
    }

    const temporizador = window.setTimeout(() => {
      setNotificacionReprogramacion(null);
    }, 20000);

    return () => window.clearTimeout(temporizador);
  }, [notificacionReprogramacion]);

  useEffect(() => {
    if (!notificacionBloqueo) {
      return undefined;
    }

    const temporizador = window.setTimeout(() => {
      setNotificacionBloqueo(null);
    }, 20000);

    return () => window.clearTimeout(temporizador);
  }, [notificacionBloqueo]);

  return (
    <div className="w-full min-w-0 bg-slate-50 min-h-screen p-3 sm:p-4 xl:p-5">
      {notificacionBloqueo && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]">
          <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setNotificacionBloqueo(null)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-xl font-bold text-slate-500 shadow-sm transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Cerrar confirmación de bloqueo"
            >
              ×
            </button>

            <div className="px-6 pb-7 pt-8 text-center sm:px-8">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl font-black text-emerald-700">
                ✓
              </div>

              <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                Bloqueo exitoso
              </p>

              <h3 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
                Agenda bloqueada correctamente
              </h3>

              {notificacionBloqueo.tipo === "DIA_COMPLETO" ? (
                <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-slate-600">
                  El día{" "}
                  <span className="font-bold text-slate-900">
                    {notificacionBloqueo.fecha}
                  </span>{" "}
                  fue bloqueado por Relaciones Laborales. No se podrán programar
                  nuevas citaciones disciplinarias durante esta fecha.
                </p>
              ) : (
                <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-slate-600">
                  El día{" "}
                  <span className="font-bold text-slate-900">
                    {notificacionBloqueo.fecha}
                  </span>{" "}
                  quedó bloqueado desde las{" "}
                  <span className="font-bold text-slate-900">
                    {notificacionBloqueo.horaInicio}
                  </span>{" "}
                  hasta las{" "}
                  <span className="font-bold text-slate-900">
                    {notificacionBloqueo.horaFin}
                  </span>
                  . No se podrán programar nuevas citaciones disciplinarias
                  durante este período.
                </p>
              )}

              <p className="mt-4 text-xs text-slate-400">
                Esta confirmación se cerrará automáticamente en 20 segundos.
              </p>

              <Button
                type="button"
                onClick={() => setNotificacionBloqueo(null)}
                className="mt-6 min-w-[190px] rounded-xl bg-emerald-700 font-bold text-white hover:bg-emerald-800"
              >
                Entendido
              </Button>
            </div>
          </div>
        </div>
      )}

      {notificacionReprogramacion && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]">
          <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setNotificacionReprogramacion(null)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-xl font-bold text-slate-500 shadow-sm transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Cerrar notificación"
            >
              ×
            </button>

            <div className="px-6 pb-7 pt-8 text-center sm:px-8">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl font-black text-emerald-700">
                ✓
              </div>

              <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                Reprogramación exitosa
              </p>

              <h3 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
                La citación fue reprogramada correctamente
              </h3>

              <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-slate-600">
                Nueva fecha:{" "}
                <span className="font-bold text-slate-900">
                  {notificacionReprogramacion.fecha}
                </span>
                <br />
                Horario:{" "}
                <span className="font-bold text-slate-900">
                  {notificacionReprogramacion.horaInicio || "—"}
                  {notificacionReprogramacion.horaFin
                    ? ` a ${notificacionReprogramacion.horaFin}`
                    : ""}
                </span>
              </p>

              <p className="mt-4 text-xs text-slate-400">
                Esta confirmación se cerrará automáticamente en 20 segundos.
              </p>

              <Button
                type="button"
                onClick={() => setNotificacionReprogramacion(null)}
                className="mt-6 min-w-[190px] rounded-xl bg-emerald-700 font-bold text-white hover:bg-emerald-800"
              >
                Volver a la agenda
              </Button>
            </div>
          </div>
        </div>
      )}
      <div className="w-full min-w-0 bg-white rounded-2xl shadow-xl p-4 sm:p-6 xl:p-7 border-t-4 border-blue-600">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
              Relaciones Laborales
            </p>

            <h2 className="mt-1 text-3xl font-bold text-gray-800">
              Agenda Disciplinaria
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Gestión diaria de citaciones y acceso a la agenda general.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              onClick={abrirModalBloqueo}
              className="rounded-xl bg-slate-800 font-semibold text-white hover:bg-slate-900"
            >
              Bloquear agenda
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setModalDiasBloqueadosAbierto(true)}
              className="rounded-xl border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100"
            >
              Días bloqueados
              {bloqueosAgenda.length > 0 && (
                <span className="ml-2 inline-flex min-w-6 items-center justify-center rounded-full bg-slate-800 px-2 py-0.5 text-xs font-bold text-white">
                  {bloqueosAgenda.length}
                </span>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={onVolver}
              className="rounded-xl border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100"
            >
              Volver
            </Button>
          </div>
        </div>

        <div className="mb-5 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4 xl:p-5 shadow-sm">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.1fr_0.8fr_0.9fr_1fr_0.75fr] xl:items-end">
            <div>
              <label className="text-sm font-semibold text-gray-700">
                Fecha
              </label>

              <input
                type="date"
                value={fechaFiltro}
                onChange={(event) =>
                  setFechaFiltro(
                    event.target.value
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <Button
              type="button"
              onClick={buscarPorFecha}
              disabled={loading}
              className="h-[42px] rounded-xl bg-emerald-700 font-semibold hover:bg-emerald-800"
            >
              Buscar por fecha
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={cargarAgendaHoy}
              disabled={loading}
              className="h-[42px] rounded-xl border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100"
            >
              Agenda de hoy
            </Button>

            <Button
              type="button"
              onClick={() => {
                if (
                  typeof onAbrirAgendaGeneral ===
                  "function"
                ) {
                  onAbrirAgendaGeneral();
                }
              }}
              className="h-[42px] rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 font-semibold text-white shadow-md transition hover:from-emerald-800 hover:to-teal-800 hover:shadow-lg"
            >
              Ver agenda general
            </Button>

           <div className="flex min-h-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm text-gray-600 shadow-sm">
            <p>
              Eventos consultados:{" "}
              <b className="text-lg text-slate-900">
                {total}
              </b>
            </p>
          </div>
          </div>

          {error && (
            <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {mensajeExito && (
            <div className="mt-4 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-lg text-sm font-semibold">
              {mensajeExito}
            </div>
          )}
        </div>

        <section className="mb-5 rounded-2xl border border-blue-200 bg-blue-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-bold text-blue-900">Historial de reprogramaciones</h3>
              <p className="text-sm text-blue-800">Consulte las modificaciones de citaciones por trabajador.</p></div>
            <Button type="button" onClick={() => { if (mostrarHistorial) limpiarHistorial(); setMostrarHistorial(!mostrarHistorial); }} disabled={cargandoHistorial} className="bg-blue-700 text-white hover:bg-blue-800">
              {mostrarHistorial ? "Ocultar consulta" : "Consultar reprogramaciones"}
            </Button>
          </div>
          {mostrarHistorial && <div className="mt-4 space-y-3">
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); consultarHistorial(busquedaHistorial); }}>
              <input aria-label="Nombre o número de identificación" placeholder="Nombre o número de identificación" value={busquedaHistorial} maxLength={150} disabled={cargandoHistorial} onChange={(e) => setBusquedaHistorial(e.target.value)} className="min-w-[220px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
              <Button type="submit" disabled={cargandoHistorial || busquedaHistorial.trim().length < 2}>Buscar</Button>
              <Button type="button" variant="outline" disabled={cargandoHistorial} onClick={limpiarHistorial} className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100">Limpiar</Button>
            </form>
            {cargandoHistorial && <p role="status" className="text-sm">Consultando historial...</p>}
            {errorHistorial && <p role="alert" className="text-sm text-red-700">{errorHistorial}</p>}
            {!cargandoHistorial && !errorHistorial && consultaHistorial && <p className="text-sm text-slate-600">Resultados para: {consultaHistorial}{historial.length === 0 ? " — Sin reprogramaciones encontradas." : ""}</p>}
            {historial.map((h) => <article key={h.IdHistorialAgendaProcesoDisciplinario} className="rounded-xl border border-blue-200 bg-white p-4 text-sm space-y-3">
              <div><h4 className="font-bold">{h.NombreCompleto} · {h.NumeroIdentificacion}</h4><p className="text-slate-600">{formatearExpedienteDisciplinario(h.IdProcesoDisciplinario, h.FechaCreacionAgenda || h.FechaEventoAnterior)}</p></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><p className="text-slate-500">Citación anterior</p><b>{formatearFechaVisual(h.FechaEventoAnterior)} · {String(h.HoraInicioAnterior || "").slice(0,5)} – {String(h.HoraFinAnterior || "").slice(0,5)}</b></div>
                <div><p className="text-slate-500">Nueva citación</p><b>{formatearFechaVisual(h.FechaEventoNueva)} · {String(h.HoraInicioNueva || "").slice(0,5)} – {String(h.HoraFinNueva || "").slice(0,5)}</b></div>
                <div><p className="text-slate-500">Fecha y hora del cambio</p><b>{formatearFechaVisual(h.FechaMovimiento)} · {String(h.FechaMovimiento || "").slice(11,19)}</b></div>
                <div><p className="text-slate-500">Usuario registrado</p><b>{h.UsuarioMovimiento || "—"}</b></div>
              </div>
              <div><p className="text-slate-500">Motivo de reprogramación</p><p className="whitespace-pre-wrap break-words">{h.Motivo || "—"}</p></div>
              <p className="text-slate-600">Estado: {h.EstadoAnterior} → {h.EstadoNuevo}</p>
            </article>)}
            {!cargandoHistorial && !errorHistorial && (paginaHistorial > 1 || hayMasHistorial) && <div className="flex items-center justify-end gap-3">
              <Button type="button" variant="outline" disabled={paginaHistorial <= 1} onClick={() => consultarHistorial(consultaHistorial, paginaHistorial - 1)}>Anterior</Button>
              <span className="text-sm">Página {paginaHistorial}</span>
              <Button type="button" variant="outline" disabled={!hayMasHistorial} onClick={() => consultarHistorial(consultaHistorial, paginaHistorial + 1)}>Siguiente</Button>
            </div>}
          </div>}
        </section>

        <div className="mb-5 overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-700">
                Relaciones Laborales
              </p>
              <h3 className="mt-1 text-lg font-bold text-gray-800">
                Solicitudes excepcionales de viernes
              </h3>
              <p className="mt-1 text-sm text-amber-800">
                Operaciones envía estas solicitudes para que RRLL apruebe o rechace el viernes solicitado. El horario será seleccionado posteriormente por Operaciones.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="inline-flex min-h-10 items-center justify-center rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-800">
                Pendientes:{" "}
                <span className="ml-2 text-lg font-bold">
                  {solicitudesPendientes.length}
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setMostrarSolicitudesPendientes(
                    (valorActual) => !valorActual
                  )
                }
                className="min-h-10 rounded-xl border-amber-300 bg-white font-semibold text-amber-800 hover:bg-amber-100"
              >
                {mostrarSolicitudesPendientes
                  ? "Ocultar solicitudes"
                  : "Mostrar solicitudes"}
              </Button>
            </div>
          </div>

          {mostrarSolicitudesPendientes && (
            <>
              {errorSolicitudes && (
                <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorSolicitudes}
                </div>
              )}

              {loadingSolicitudes ? (
                <div className="px-5 py-6 text-center text-sm text-gray-500">
                  Cargando solicitudes pendientes...
                </div>
              ) : solicitudesPendientes.length === 0 ? (
                <div className="px-5 py-6 text-center">
                  <p className="font-semibold text-gray-700">
                    No hay solicitudes excepcionales pendientes.
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Cuando Operaciones solicite atención para un viernes, aparecerá aquí para revisión de RRLL.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {solicitudesPendientes.map((solicitud) => (
                    <div
                      key={solicitud.IdSolicitudAutorizacion}
                      className="grid grid-cols-1 gap-3 px-5 py-3 transition hover:bg-amber-50/40 xl:grid-cols-[1.4fr_0.8fr_1fr_0.8fr_auto] xl:items-center"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase text-gray-500">
                          Trabajador
                        </p>
                        <p className="mt-0.5 break-words font-bold text-gray-900">
                          {solicitud.NombreCompleto || "—"}
                        </p>
                        <p className="mt-0.5 text-sm text-gray-600">
                          {solicitud.TipoDocumento || "CC"}{" "}
                          {solicitud.NumeroDocumento || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase text-gray-500">
                          Expediente
                        </p>
                        <p className="mt-0.5 font-bold text-gray-800">
                          {solicitud?.IdProcesoDisciplinario
                            ? formatearExpedienteDisciplinario(
                                solicitud.IdProcesoDisciplinario,
                                solicitud.FechaCreacion ||
                                  solicitud.FechaSolicitud ||
                                  solicitud.FechaSolicitada
                              )
                            : "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase text-gray-500">
                          Viernes solicitado
                        </p>
                        <p className="mt-0.5 font-bold text-gray-800">
                          {formatearFechaVisual(
                            solicitud.FechaSolicitada
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase text-gray-500">
                          Estado
                        </p>
                        <span className="mt-0.5 inline-flex rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                          {solicitud.EstadoSolicitud || "PENDIENTE"}
                        </span>
                      </div>

                      <Button
                        type="button"
                        onClick={() =>
                          abrirModalAutorizacion(
                            solicitud
                          )
                        }
                        className="w-full rounded-xl bg-emerald-700 font-semibold text-white hover:bg-emerald-800 xl:w-auto"
                      >
                        Revisar solicitud
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-6 xl:gap-3">
          <button
            type="button"
            onClick={() => {
              consultarEstadoGlobal("PROGRAMADO");
            }}
            className={`rounded-xl border px-4 py-3 text-left transition ${
              filtroEstadoAgenda === "PROGRAMADO"
                ? "border-blue-500 bg-blue-100 ring-2 ring-blue-200"
                : "border-blue-200 bg-blue-50 hover:bg-blue-100"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-blue-500" />
              <span className="text-sm font-semibold text-blue-800">
                Programado
              </span>
            </div>
            <p className="mt-1 text-xs text-blue-700">
              {contarEventosPorEstado("PROGRAMADO")} registro(s) · Pendiente por iniciar
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              consultarEstadoGlobal("EN_CURSO");
            }}
            className={`rounded-xl border px-4 py-3 text-left transition ${
              filtroEstadoAgenda === "EN_CURSO"
                ? "border-amber-500 bg-amber-100 ring-2 ring-amber-200"
                : "border-amber-200 bg-amber-50 hover:bg-amber-100"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-amber-500" />
              <span className="text-sm font-semibold text-amber-800">
                En curso
              </span>
            </div>
            <p className="mt-1 text-xs text-amber-700">
              {contarEventosPorEstado("EN_CURSO")} registro(s) · RRLL inició la gestión
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              consultarEstadoGlobal("REPROGRAMADO");
            }}
            className={`rounded-xl border px-4 py-3 text-left transition ${
              filtroEstadoAgenda === "REPROGRAMADO"
                ? "border-gray-500 bg-gray-100 ring-2 ring-gray-200"
                : "border-gray-200 bg-gray-50 hover:bg-gray-100"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-gray-500" />
              <span className="text-sm font-semibold text-gray-700">
                Reprogramado
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-600">
              {contarEventosPorEstado("REPROGRAMADO")} registro(s) · Fecha u hora modificada
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              consultarEstadoGlobal("CANCELADO");
            }}
            className={`rounded-xl border px-4 py-3 text-left transition ${
              filtroEstadoAgenda === "CANCELADO"
                ? "border-red-500 bg-red-100 ring-2 ring-red-200"
                : "border-red-200 bg-red-50 hover:bg-red-100"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-red-500" />
              <span className="text-sm font-semibold text-red-800">
                Cancelado
              </span>
            </div>
            <p className="mt-1 text-xs text-red-700">
              {contarEventosPorEstado("CANCELADO")} registro(s) · Citación sin atención
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              consultarEstadoGlobal("ATENDIDO");
            }}
            className={`rounded-xl border px-4 py-3 text-left transition ${
              filtroEstadoAgenda === "ATENDIDO"
                ? "border-emerald-500 bg-emerald-100 ring-2 ring-emerald-200"
                : "border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-emerald-500" />
              <span className="text-sm font-semibold text-emerald-800">
                Atendido
              </span>
            </div>
            <p className="mt-1 text-xs text-emerald-700">
              {contarEventosPorEstado("ATENDIDO")} registro(s) · Expediente finalizado
            </p>
          </button>

          <button
            type="button"
            onClick={limpiarFiltroEstadoAgenda}
            disabled={filtroEstadoAgenda === "TODOS"}
            className={`rounded-xl border px-4 py-3 text-center font-semibold transition ${
              filtroEstadoAgenda === "TODOS"
                ? "cursor-default border-slate-200 bg-slate-100 text-slate-400"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span className="text-sm">Limpiar filtro</span>
            <p className="mt-1 text-xs font-normal">
              Volver a la agenda actual
            </p>
          </button>
        </div>

        <div className="mb-3 text-xs text-gray-500">
          Haz clic sobre una fila para abrir el expediente. Las acciones permiten reprogramar o cancelar una citación pendiente.
        </div>

        <div className="w-full min-w-0 overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full table-auto text-xs xl:text-sm">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-2 xl:px-3 py-3 text-left">
                  Fecha
                </th>
                <th className="px-2 xl:px-3 py-3 text-left">
                  Hora
                </th>
                <th className="px-2 xl:px-3 py-3 text-left">
                  Empresa
                </th>
                <th className="px-2 xl:px-3 py-3 text-left">
                  Trabajador
                </th>
                <th className="px-2 xl:px-3 py-3 text-left">
                  Expediente disciplinario
                </th>
                <th className="px-2 xl:px-3 py-3 text-left">
                  Documento
                </th>
                <th className="px-2 xl:px-3 py-3 text-left">
                  Evento
                </th>
                <th className="px-2 xl:px-3 py-3 text-left">
                  Modalidad
                </th>
                <th className="px-2 xl:px-3 py-3 text-left">
                  Estado
                </th>
                <th className="px-2 xl:px-3 py-3 text-center">
                  Acciones
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-10 text-center text-gray-500 bg-white"
                  >
                    Cargando agenda...
                  </td>
                </tr>
              ) : eventosFiltradosAgenda.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-10 text-center text-gray-500 bg-white"
                  >
                    {!tipoConsultaAgenda && filtroEstadoAgenda === "TODOS"
                      ? "Realice una consulta o seleccione un estado para ver los eventos."
                      : "No hay eventos para el filtro seleccionado."}
                  </td>
                </tr>
              ) : (
                eventosPaginadosAgenda.map((evento) => {
                  const estilo =
                    obtenerEstiloEstado(evento);

                  const permiteAcciones =
                    estadoPermiteAcciones(evento);

                  return (
                    <tr
                      key={
                        evento.IdAgendaProcesoDisciplinario
                      }
                      onClick={() =>
                        abrirProceso(evento)
                      }
                      className={`border-t cursor-pointer transition-colors ${estilo.fila}`}
                    >
                      <td className="px-2 xl:px-3 py-3">
                        {evento.FechaEvento || "—"}
                      </td>

                      <td className="px-2 xl:px-3 py-3 whitespace-nowrap">
                        {evento.HoraInicio || "—"} -{" "}
                        {evento.HoraFin || "—"}
                      </td>

                      <td className="px-2 xl:px-3 py-3 min-w-[180px]">
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900">
                            {obtenerEmpresaEvento(evento) || "—"}
                          </span>

                        </div>
                      </td>

                      <td className="px-2 xl:px-3 py-3 font-semibold text-gray-800">
                        {evento.NombreCompleto || "—"}
                      </td>

                      <td className="px-2 xl:px-3 py-3 whitespace-nowrap font-semibold text-gray-800">
                        {evento?.IdProcesoDisciplinario
                          ? formatearExpedienteDisciplinario(
                              evento.IdProcesoDisciplinario,
                              evento.FechaCreacion ||
                                evento.FechaEvento
                            )
                          : "—"}
                      </td>

                      <td className="px-2 xl:px-3 py-3">
                        {evento.NumeroIdentificacion || "—"}
                      </td>

                      <td className="px-2 xl:px-3 py-3">
                        {evento.TipoEvento || "—"}
                      </td>

                      <td className="px-2 xl:px-3 py-3">
                        {eventoEsVirtual(evento) ? (
                          <div className="flex flex-col gap-1">
                            <span className="font-semibold text-blue-800">
                              Virtual
                            </span>

                            <span
                              className={`inline-flex w-fit max-w-[112px] items-center justify-center rounded-full border px-2 py-0.5 text-center text-[10px] leading-tight xl:text-[11px] font-bold ${
                                eventoTieneEnlaceVirtual(
                                  evento
                                )
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-amber-200 bg-amber-50 text-amber-700"
                              }`}
                            >
                              {eventoTieneEnlaceVirtual(
                                evento
                              )
                                ? "Enlace asignado"
                                : "Pendiente enlace RRLL"}
                            </span>
                          </div>
                        ) : (
                          evento.Modalidad || "—"
                        )}
                      </td>

                      <td className="px-2 xl:px-3 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-[10px] xl:text-xs font-bold whitespace-nowrap ${estilo.badge}`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${estilo.punto}`}
                          />
                          {evento.EstadoAgenda || "SIN ESTADO"}
                        </span>
                      </td>

                      <td
                        className="px-2 xl:px-3 py-3"
                        onClick={(event) =>
                          event.stopPropagation()
                        }
                      >
                        {permiteAcciones ? (
                          <div className="flex flex-wrap items-center justify-center gap-1.5">
                            {eventoEsVirtual(
                              evento
                            ) &&
                              !eventoTieneEnlaceVirtual(
                                evento
                              ) && (
                                <Button
                                  type="button"
                                  className="h-9 px-3 text-xs bg-blue-700 text-white hover:bg-blue-800"
                                  onClick={() =>
                                    abrirModalEnlaceVirtual(
                                      evento
                                    )
                                  }
                                >
                                  Agregar enlace
                                </Button>
                              )}

                            <Button
                              type="button"
                              variant="outline"
                              className="h-9 px-3 text-xs border-gray-300 text-gray-700 hover:bg-gray-100"
                              onClick={() =>
                                abrirModalReprogramar(
                                  evento
                                )
                              }
                            >
                              Reprogramar
                            </Button>

                            <Button
                              type="button"
                              variant="outline"
                              className="h-9 px-3 text-xs border-red-300 text-red-700 hover:bg-red-50"
                              onClick={() =>
                                abrirModalCancelar(
                                  evento
                                )
                              }
                            >
                              Cancelar
                            </Button>
                          </div>
                        ) : (
                          <p className="text-center text-xs text-gray-500">
                            Sin acciones
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {eventosFiltradosAgenda.length > 0 && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              Mostrando {((paginaAgenda - 1) * EVENTOS_POR_PAGINA) + 1}–{Math.min(paginaAgenda * EVENTOS_POR_PAGINA, eventosFiltradosAgenda.length)} de {eventosFiltradosAgenda.length} registro(s)
            </p>

            <div className="flex items-center justify-center gap-1">
              <Button
                type="button"
                variant="outline"
                disabled={paginaAgenda === 1}
                onClick={() => setPaginaAgenda((pagina) => Math.max(1, pagina - 1))}
                className="h-9 px-3 text-xs"
              >
                Anterior
              </Button>

              {Array.from({ length: totalPaginasAgenda }, (_, indice) => indice + 1).map((pagina) => (
                <Button
                  key={pagina}
                  type="button"
                  variant={paginaAgenda === pagina ? "default" : "outline"}
                  onClick={() => setPaginaAgenda(pagina)}
                  className="h-9 min-w-9 px-2 text-xs"
                >
                  {pagina}
                </Button>
              ))}

              <Button
                type="button"
                variant="outline"
                disabled={paginaAgenda === totalPaginasAgenda}
                onClick={() => setPaginaAgenda((pagina) => Math.min(totalPaginasAgenda, pagina + 1))}
                className="h-9 px-3 text-xs"
              >
                Siguiente
              </Button>
            </div>
          </div>
        )}
      </div>

      {modalEnlaceVirtualAbierto &&
        eventoEnlaceVirtual && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="border-b border-gray-200 px-6 py-5">
                <p className="text-sm font-semibold text-blue-700">
                  Relaciones Laborales
                </p>

                <h3 className="text-xl font-bold text-gray-800">
                  Agregar enlace de reunión virtual
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Registra el enlace definitivo para completar la citación y notificar al trabajador.
                </p>
              </div>

              <div className="space-y-5 px-6 py-5">
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase text-blue-700">
                      Trabajador
                    </p>

                    <p className="mt-1 font-bold text-gray-800">
                      {eventoEnlaceVirtual
                        .NombreCompleto ||
                        "—"}
                    </p>

                    <p className="text-sm text-gray-600">
                      Documento:{" "}
                      {eventoEnlaceVirtual
                        .NumeroIdentificacion ||
                        "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase text-blue-700">
                      Citación
                    </p>

                    <p className="mt-1 font-bold text-gray-800">
                      {eventoEnlaceVirtual
                        .FechaEvento ||
                        "—"}{" "}
                      ·{" "}
                      {eventoEnlaceVirtual
                        .HoraInicio ||
                        "—"}
                    </p>

                    <p className="text-sm text-gray-600">
                      Modalidad: Virtual
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="font-semibold text-amber-800">
                    Notificación pendiente
                  </p>

                  <p className="mt-1 text-sm leading-relaxed text-amber-700">
                    El trabajador todavía no debe recibir la citación virtual. Al guardar este enlace, el sistema gestionará el envío del correo con la fecha, hora y enlace de conexión.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="enlaceVirtualRRLL"
                    className="text-sm font-semibold text-gray-700"
                  >
                    Enlace de la reunión *
                  </label>

                  <input
                    id="enlaceVirtualRRLL"
                    type="url"
                    value={enlaceVirtual}
                    onChange={(event) => {
                      setEnlaceVirtual(
                        event.target.value
                      );
                      setErrorEnlaceVirtual("");
                    }}
                    placeholder="https://meet.google.com/... o https://teams.microsoft.com/..."
                    className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />

                  <p className="mt-2 text-xs text-gray-500">
                    Usa el enlace completo generado en la plataforma de reunión.
                  </p>
                </div>

                {errorEnlaceVirtual && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {errorEnlaceVirtual}
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={
                    cerrarModalEnlaceVirtual
                  }
                  disabled={
                    guardandoEnlaceVirtual
                  }
                >
                  Cancelar
                </Button>

                <Button
                  type="button"
                  className="bg-blue-700 text-white hover:bg-blue-800"
                  onClick={
                    guardarEnlaceVirtual
                  }
                  disabled={
                    guardandoEnlaceVirtual
                  }
                >
                  {guardandoEnlaceVirtual
                    ? "Guardando y notificando..."
                    : "Guardar enlace y notificar"}
                </Button>
              </div>
            </div>
          </div>
        )}

      {modalAutorizacionAbierto && eventoAutorizacion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-gray-200 px-6 py-5">
              <p className="text-sm font-semibold text-emerald-700">
                Relaciones Laborales
              </p>

              <h3 className="text-xl font-bold text-gray-800">
                Revisar solicitud excepcional de viernes
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Operaciones solicitó atención para este viernes. RRLL debe aprobar o rechazar la fecha; el horario será seleccionado posteriormente por Operaciones.
              </p>
            </div>

            <div className="space-y-5 px-6 py-5">
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-emerald-700">
                    Trabajador
                  </p>

                  <p className="mt-1 font-bold text-gray-800">
                    {eventoAutorizacion.NombreCompleto || "—"}
                  </p>

                  <p className="text-sm text-gray-600">
                    Documento:{" "}
                    {eventoAutorizacion.NumeroDocumento ||
                      eventoAutorizacion.NumeroIdentificacion ||
                      "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-emerald-700">
                    Expediente disciplinario
                  </p>

                  <p className="mt-1 font-bold text-gray-800">
                    {formatearExpedienteDisciplinario(
                      eventoAutorizacion.IdProcesoDisciplinario,
                      eventoAutorizacion.FechaCreacion ||
                        eventoAutorizacion.FechaSolicitud ||
                        eventoAutorizacion.FechaSolicitada
                    )}
                  </p>

                  <p className="text-sm text-gray-600">
                    Solicitud #{eventoAutorizacion.IdSolicitudAutorizacion}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="font-semibold text-amber-800">
                  Viernes solicitado por Operaciones
                </p>

                <p className="mt-1 text-lg font-bold text-gray-900">
                  {formatearFechaVisual(fechaAutorizada)}
                </p>

                <div className="mt-3 rounded-lg border border-amber-200 bg-white/70 p-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
                    Motivo informado por Operaciones
                  </p>

                  <p className="mt-1 text-sm leading-relaxed text-gray-800">
                    {eventoAutorizacion.MotivoSolicitud ||
                      "Solicitud excepcional enviada por Operaciones."}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                <p className="font-semibold text-blue-800">
                  Aprobación de fecha
                </p>

                <p className="mt-1 text-sm leading-relaxed text-blue-700">
                  Al aprobar, RRLL autoriza únicamente el viernes solicitado. Operaciones seleccionará después uno de los horarios que se encuentre disponible para esa fecha.
                </p>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Observación de RRLL
                </label>

                <p className="mt-1 text-xs text-gray-500">
                  Opcional para aprobar. Obligatoria si la solicitud será rechazada.
                </p>

                <textarea
                  value={observacionAutorizacion}
                  onChange={(event) =>
                    setObservacionAutorizacion(
                      event.target.value
                    )
                  }
                  placeholder="Registra una observación. Si vas a rechazar la solicitud, explica aquí el motivo del rechazo."
                  className="mt-1 min-h-[100px] w-full resize-none rounded-lg border border-gray-300 p-3"
                  maxLength={2000}
                />

                <p className="mt-1 text-right text-xs text-gray-500">
                  {observacionAutorizacion.length}/2000
                </p>
              </div>

              {errorAutorizacion && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorAutorizacion}
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={cerrarModalAutorizacion}
                disabled={guardandoAutorizacion}
              >
                Cancelar
              </Button>

              <Button
                type="button"
                variant="outline"
                className="border-red-300 text-red-700 hover:bg-red-50"
                onClick={rechazarSolicitudViernes}
                disabled={guardandoAutorizacion}
              >
                {guardandoAutorizacion
                  ? "Procesando..."
                  : "Rechazar solicitud"}
              </Button>

              <Button
                type="button"
                className="bg-emerald-700 hover:bg-emerald-800"
                onClick={crearAutorizacionViernes}
                disabled={guardandoAutorizacion}
              >
                {guardandoAutorizacion
                  ? "Procesando..."
                  : "Aprobar viernes"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {notificacionRechazo && (
        <div className="fixed bottom-5 right-5 z-[70] w-[calc(100%-2.5rem)] max-w-sm rounded-2xl border border-red-200 bg-white p-5 shadow-2xl">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-xl font-bold text-red-700">
              !
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-bold text-gray-900">
                {notificacionRechazo.titulo}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                {notificacionRechazo.mensaje}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setNotificacionRechazo(null)}
              className="shrink-0 rounded-md px-2 py-1 text-lg leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              aria-label="Cerrar notificación"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {modalReprogramarAbierto && eventoSeleccionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-gray-200 px-6 py-5">
              <h3 className="text-xl font-bold text-gray-800">
                Reprogramar citación
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {eventoSeleccionado.NombreCompleto || "Trabajador"} ·{" "}
                {eventoSeleccionado?.IdProcesoDisciplinario
                  ? formatearExpedienteDisciplinario(
                      eventoSeleccionado.IdProcesoDisciplinario,
                      eventoSeleccionado.FechaCreacion ||
                        eventoSeleccionado.FechaEvento
                    )
                  : "Sin expediente"} ·{" "}
                {eventoSeleccionado.FechaEvento || "—"} ·{" "}
                {eventoSeleccionado.HoraInicio || "—"} -{" "}
                {eventoSeleccionado.HoraFin || "—"}
              </p>
            </div>

            <div className="space-y-5 px-6 py-5">
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                <p className="font-semibold text-blue-800">
                  Regla de reprogramación
                </p>
                <p className="mt-1 text-sm text-blue-700">
                  La nueva cita puede reprogramarse desde el día siguiente. Cada atención dura 40 minutos.
                </p>
                <p className="mt-2 text-sm text-blue-800">
                  Fecha mínima permitida:{" "}
                  <b>{fechaMinimaReprogramacion}</b>
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700">
                    Nueva fecha
                  </label>
                  <input
                    type="date"
                    min={fechaMinimaReprogramacion}
                    value={fechaNueva}
                    onChange={handleCambioFechaNueva}
                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-700">
                    Horario disponible
                  </label>
                  <select
                    value={horaInicioNueva}
                    onChange={(event) =>
                      setHoraInicioNueva(
                        event.target.value
                      )
                    }
                    disabled={
                      !fechaNueva ||
                      loadingHorarios
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 disabled:bg-gray-100"
                  >
                    <option value="">
                      {loadingHorarios
                        ? "Consultando horarios..."
                        : "Seleccione un horario"}
                    </option>

                    {horariosDisponibles.map(
                      (horario) => (
                        <option
                          key={`${horario.HoraInicio}-${horario.HoraFin}`}
                          value={String(
                            horario.HoraInicio
                          ).slice(0, 5)}
                        >
                          {horario.Etiqueta}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Motivo de reprogramación
                </label>
                <textarea
                  value={motivoReprogramacion}
                  onChange={(event) =>
                    setMotivoReprogramacion(
                      event.target.value
                    )
                  }
                  placeholder="Explique por qué debe cambiarse la fecha u hora de la citación."
                  className="mt-1 min-h-[110px] w-full resize-none rounded-lg border border-gray-300 p-3"
                  maxLength={1000}
                />
                <p className="mt-1 text-right text-xs text-gray-500">
                  {motivoReprogramacion.length}/1000
                </p>
              </div>

              {errorReprogramacion && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorReprogramacion}
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-gray-200 px-6 py-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={cerrarModalReprogramar}
                disabled={guardandoReprogramacion}
              >
                Cerrar
              </Button>

              <Button
                type="button"
                className="bg-gray-700 hover:bg-gray-800"
                onClick={reprogramarEvento}
                disabled={
                  guardandoReprogramacion ||
                  loadingHorarios
                }
              >
                {guardandoReprogramacion
                  ? "Reprogramando..."
                  : "Confirmar reprogramación"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {modalCancelarAbierto && eventoSeleccionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-gray-200 px-6 py-5">
              <h3 className="text-xl font-bold text-red-800">
                Cancelar citación
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {eventoSeleccionado.NombreCompleto || "Trabajador"} ·{" "}
                {eventoSeleccionado?.IdProcesoDisciplinario
                  ? formatearExpedienteDisciplinario(
                      eventoSeleccionado.IdProcesoDisciplinario,
                      eventoSeleccionado.FechaCreacion ||
                        eventoSeleccionado.FechaEvento
                    )
                  : "Sin expediente"} ·{" "}
                {eventoSeleccionado.FechaEvento || "—"} ·{" "}
                {eventoSeleccionado.HoraInicio || "—"} -{" "}
                {eventoSeleccionado.HoraFin || "—"}
              </p>
            </div>

            <div className="space-y-5 px-6 py-5">
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="font-semibold text-red-800">
                  Confirme la cancelación
                </p>
                <p className="mt-1 text-sm text-red-700">
                  La cita quedará visible en estado CANCELADO y el horario volverá a quedar disponible para otra persona.
                </p>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Motivo de cancelación
                </label>
                <textarea
                  value={motivoCancelacion}
                  onChange={(event) =>
                    setMotivoCancelacion(
                      event.target.value
                    )
                  }
                  placeholder="Explique por qué debe cancelarse la citación."
                  className="mt-1 min-h-[120px] w-full resize-none rounded-lg border border-gray-300 p-3"
                  maxLength={1000}
                />
                <p className="mt-1 text-right text-xs text-gray-500">
                  {motivoCancelacion.length}/1000
                </p>
              </div>

              {errorCancelacion && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorCancelacion}
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-gray-200 px-6 py-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={cerrarModalCancelar}
                disabled={guardandoCancelacion}
              >
                Volver
              </Button>

              <Button
                type="button"
                className="bg-red-700 hover:bg-red-800"
                onClick={cancelarEvento}
                disabled={guardandoCancelacion}
              >
                {guardandoCancelacion
                  ? "Cancelando..."
                  : "Confirmar cancelación"}
              </Button>
            </div>
          </div>
        </div>
      )}
      {modalDiasBloqueadosAbierto && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/45 p-3 sm:p-4 backdrop-blur-[1px]">
          <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
                  Relaciones Laborales
                </p>
                <h3 className="mt-1 text-xl font-black text-slate-900 sm:text-2xl">
                  Días bloqueados
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Consulta y administra los bloqueos activos de la agenda disciplinaria.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex min-h-10 items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
                  Activos:
                  <span className="ml-2 text-lg font-black text-slate-900">
                    {bloqueosAgenda.length}
                  </span>
                </div>

                <Button
                  type="button"
                  onClick={() => {
                    setModalDiasBloqueadosAbierto(false);
                    abrirModalBloqueo();
                  }}
                  className="rounded-xl bg-slate-800 font-semibold text-white hover:bg-slate-900"
                >
                  Nuevo bloqueo
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalDiasBloqueadosAbierto(false)}
                  className="rounded-xl border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cerrar
                </Button>
              </div>
            </div>

            <div className="border-b border-slate-200 bg-white px-5 py-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Filtrar por fecha
                  </label>
                  <input
                    type="date"
                    value={filtroFechaBloqueos}
                    onChange={(event) => setFiltroFechaBloqueos(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Tipo de bloqueo
                  </label>
                  <select
                    value={filtroTipoBloqueos}
                    onChange={(event) => setFiltroTipoBloqueos(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  >
                    <option value="TODOS">Todos</option>
                    <option value="DIA_COMPLETO">Día completo</option>
                    <option value="RANGO_HORARIO">Rango horario</option>
                  </select>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setFiltroFechaBloqueos("");
                    setFiltroTipoBloqueos("TODOS");
                    setPaginaBloqueos(1);
                  }}
                  disabled={!filtroFechaBloqueos && filtroTipoBloqueos === "TODOS"}
                  className="h-[42px] rounded-xl border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Limpiar filtros
                </Button>
              </div>

              <div className="mt-3 flex flex-col gap-1 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  Mostrando {bloqueosFiltrados.length} de {bloqueosAgenda.length} bloqueos activos.
                </span>
                <span>
                  Máximo {BLOQUEOS_POR_PAGINA} registros por página.
                </span>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
              {errorBloqueos && (
                <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorBloqueos}
                </div>
              )}

              {loadingBloqueos ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  Cargando bloqueos de agenda...
                </div>
              ) : bloqueosFiltrados.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <p className="font-bold text-slate-700">
                    {bloqueosAgenda.length === 0
                      ? "No hay bloqueos activos."
                      : "No se encontraron bloqueos con los filtros seleccionados."}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {bloqueosAgenda.length === 0
                      ? "Cuando RRLL bloquee un día o un rango horario, aparecerá aquí."
                      : "Cambie o limpie los filtros para consultar otros registros."}
                  </p>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[850px] text-sm">
                      <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                        <tr>
                          <th className="px-4 py-3 text-left">Fecha</th>
                          <th className="px-4 py-3 text-left">Tipo</th>
                          <th className="px-4 py-3 text-left">Período</th>
                          <th className="px-4 py-3 text-left">Motivo</th>
                          <th className="px-4 py-3 text-left">Creado por</th>
                          <th className="px-4 py-3 text-center">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {bloqueosPaginados.map((bloqueo) => {
                          const esDiaCompleto =
                            String(bloqueo?.TipoBloqueo || "").toUpperCase() ===
                            "DIA_COMPLETO";

                          return (
                            <tr
                              key={bloqueo.IdBloqueoAgendaDisciplinaria}
                              className="bg-white transition hover:bg-slate-50"
                            >
                              <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-900">
                                {formatearFechaVisual(bloqueo.FechaBloqueo)}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${
                                    esDiaCompleto
                                      ? "border-slate-300 bg-slate-100 text-slate-700"
                                      : "border-blue-200 bg-blue-50 text-blue-700"
                                  }`}
                                >
                                  {esDiaCompleto ? "Día completo" : "Rango horario"}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700">
                                {esDiaCompleto
                                  ? "Todo el día"
                                  : `${String(bloqueo?.HoraInicio || "").slice(0, 5)} a ${String(
                                      bloqueo?.HoraFin || ""
                                    ).slice(0, 5)}`}
                              </td>
                              <td className="max-w-[320px] px-4 py-3 text-slate-600">
                                <span className="line-clamp-2" title={bloqueo?.Motivo || ""}>
                                  {bloqueo?.Motivo || "—"}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                {bloqueo?.UsuarioCreacion || "—"}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => desbloquearAgenda(bloqueo)}
                                  disabled={
                                    desbloqueandoId ===
                                    bloqueo.IdBloqueoAgendaDisciplinaria
                                  }
                                  className="rounded-xl border-red-200 bg-white font-semibold text-red-700 hover:bg-red-50"
                                >
                                  {desbloqueandoId ===
                                  bloqueo.IdBloqueoAgendaDisciplinaria
                                    ? "Desbloqueando..."
                                    : "Desbloquear"}
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y divide-slate-200 md:hidden">
                    {bloqueosPaginados.map((bloqueo) => {
                      const esDiaCompleto =
                        String(bloqueo?.TipoBloqueo || "").toUpperCase() ===
                        "DIA_COMPLETO";

                      return (
                        <div
                          key={bloqueo.IdBloqueoAgendaDisciplinaria}
                          className="space-y-3 px-4 py-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold uppercase text-slate-500">
                                Fecha
                              </p>
                              <p className="mt-0.5 font-black text-slate-900">
                                {formatearFechaVisual(bloqueo.FechaBloqueo)}
                              </p>
                            </div>
                            <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                              {esDiaCompleto ? "Día completo" : "Rango horario"}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <p className="text-xs font-bold uppercase text-slate-500">
                                Período
                              </p>
                              <p className="mt-0.5 font-semibold text-slate-700">
                                {esDiaCompleto
                                  ? "Todo el día"
                                  : `${String(bloqueo?.HoraInicio || "").slice(0, 5)} a ${String(
                                      bloqueo?.HoraFin || ""
                                    ).slice(0, 5)}`}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs font-bold uppercase text-slate-500">
                                Creado por
                              </p>
                              <p className="mt-0.5 font-semibold text-slate-700">
                                {bloqueo?.UsuarioCreacion || "—"}
                              </p>
                            </div>
                          </div>

                          <div>
                            <p className="text-xs font-bold uppercase text-slate-500">
                              Motivo
                            </p>
                            <p className="mt-0.5 break-words text-sm text-slate-600">
                              {bloqueo?.Motivo || "—"}
                            </p>
                          </div>

                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => desbloquearAgenda(bloqueo)}
                            disabled={
                              desbloqueandoId ===
                              bloqueo.IdBloqueoAgendaDisciplinaria
                            }
                            className="w-full rounded-xl border-red-200 bg-white font-semibold text-red-700 hover:bg-red-50"
                          >
                            {desbloqueandoId ===
                            bloqueo.IdBloqueoAgendaDisciplinaria
                              ? "Desbloqueando..."
                              : "Desbloquear"}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600">
                Página{" "}
                <span className="font-bold text-slate-900">{paginaBloqueos}</span>{" "}
                de{" "}
                <span className="font-bold text-slate-900">
                  {totalPaginasBloqueos}
                </span>
              </p>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setPaginaBloqueos((paginaActual) =>
                      Math.max(1, paginaActual - 1)
                    )
                  }
                  disabled={paginaBloqueos <= 1 || bloqueosFiltrados.length === 0}
                  className="rounded-xl border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Anterior
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setPaginaBloqueos((paginaActual) =>
                      Math.min(totalPaginasBloqueos, paginaActual + 1)
                    )
                  }
                  disabled={
                    paginaBloqueos >= totalPaginasBloqueos ||
                    bloqueosFiltrados.length === 0
                  }
                  className="rounded-xl border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Siguiente
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modalBloqueoAbierto && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-slate-200 px-6 py-5">
              <p className="text-sm font-semibold text-slate-600">
                Relaciones Laborales
              </p>
              <h3 className="mt-1 text-2xl font-bold text-gray-900">
                Bloquear agenda
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Reserve un día completo o un período específico para impedir nuevas citaciones en ese espacio.
              </p>
            </div>

            <div className="space-y-5 px-6 py-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-gray-700">
                    Fecha *
                  </label>
                  <input
                    type="date"
                    value={fechaBloqueo}
                    min={formatearFechaInput(new Date())}
                    onChange={(event) => {
                      setFechaBloqueo(event.target.value);
                      setErrorBloqueo("");
                      setConflictosBloqueo([]);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-700">
                    Tipo de bloqueo *
                  </label>
                  <select
                    value={tipoBloqueo}
                    onChange={(event) => {
                      const nuevoTipo = event.target.value;
                      setTipoBloqueo(nuevoTipo);
                      setHoraInicioBloqueo("");
                      setHoraFinBloqueo("");
                      setErrorBloqueo("");
                      setConflictosBloqueo([]);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
                  >
                    <option value="DIA_COMPLETO">Día completo</option>
                    <option value="RANGO_HORARIO">Rango horario</option>
                  </select>
                </div>
              </div>

              {tipoBloqueo === "RANGO_HORARIO" && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="text-sm font-semibold text-gray-700">
                      Desde *
                    </label>
                    <input
                      type="time"
                      value={horaInicioBloqueo}
                      onChange={(event) => {
                        setHoraInicioBloqueo(event.target.value);
                        setErrorBloqueo("");
                        setConflictosBloqueo([]);
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-gray-700">
                      Hasta *
                    </label>
                    <input
                      type="time"
                      value={horaFinBloqueo}
                      onChange={(event) => {
                        setHoraFinBloqueo(event.target.value);
                        setErrorBloqueo("");
                        setConflictosBloqueo([]);
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Motivo *
                </label>
                <textarea
                  value={motivoBloqueo}
                  onChange={(event) => {
                    setMotivoBloqueo(event.target.value);
                    setErrorBloqueo("");
                  }}
                  rows={4}
                  maxLength={1000}
                  placeholder="Ejemplo: Visita a sede Girardot / organización de documentación."
                  className="mt-1 w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
                />
              </div>

              <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                <p className="font-semibold text-blue-800">
                  Validación antes de bloquear
                </p>
                <p className="mt-1 text-sm leading-relaxed text-blue-700">
                  Si existen citaciones activas dentro del período, el sistema no realizará el bloqueo. Primero deberá reprogramarlas o cancelarlas desde la Agenda Disciplinaria.
                </p>
              </div>

              {errorBloqueo && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <p className="font-bold">{errorBloqueo}</p>
                </div>
              )}

              {conflictosBloqueo.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-red-200 bg-white">
                  <div className="border-b border-red-200 bg-red-50 px-4 py-3">
                    <p className="font-bold text-red-800">
                      Citaciones que debe gestionar antes del bloqueo
                    </p>
                    <p className="mt-1 text-sm text-red-700">
                      Se encontraron {conflictosBloqueo.length} proceso(s) activo(s) dentro del período seleccionado.
                    </p>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {conflictosBloqueo.map((conflicto) => (
                      <div
                        key={conflicto.IdAgendaProcesoDisciplinario}
                        className="grid grid-cols-1 gap-2 px-4 py-3 sm:grid-cols-[1.4fr_0.9fr_0.8fr]"
                      >
                        <div>
                          <p className="text-[11px] font-semibold uppercase text-gray-500">
                            Trabajador
                          </p>
                          <p className="font-bold text-gray-900">
                            {conflicto.NombreCompleto || "—"}
                          </p>
                          <p className="text-xs text-gray-500">
                            Documento: {conflicto.NumeroIdentificacion || "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-[11px] font-semibold uppercase text-gray-500">
                            Horario
                          </p>
                          <p className="font-semibold text-gray-800">
                            {String(conflicto.HoraInicio || "").slice(0, 5)} -{" "}
                            {String(conflicto.HoraFin || "").slice(0, 5)}
                          </p>
                        </div>

                        <div>
                          <p className="text-[11px] font-semibold uppercase text-gray-500">
                            Estado
                          </p>
                          <p className="font-semibold text-gray-800">
                            {conflicto.EstadoAgenda || "—"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end">
              {conflictosBloqueo.length > 0 ? (
                <Button
                  type="button"
                  onClick={cerrarModalBloqueo}
                  disabled={guardandoBloqueo}
                  className="rounded-xl bg-slate-800 font-semibold text-white hover:bg-slate-900"
                >
                  Entendido
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cerrarModalBloqueo}
                    disabled={guardandoBloqueo}
                    className="rounded-xl border-slate-300"
                  >
                    Cancelar
                  </Button>

                  <Button
                    type="button"
                    onClick={guardarBloqueoAgenda}
                    disabled={guardandoBloqueo}
                    className="rounded-xl bg-slate-800 font-semibold text-white hover:bg-slate-900"
                  >
                    {guardandoBloqueo ? "Bloqueando..." : "Bloquear agenda"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}