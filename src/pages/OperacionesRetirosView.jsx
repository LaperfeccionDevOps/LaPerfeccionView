import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  CalendarDays,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  ClipboardCheck,
  FileText,
  Mic,
  Paperclip,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const API_URL = String(
  import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    "http://localhost:8000/api"
).replace(/\/+$/, "");

const mostrarRadicadoRQ = (rq) => {
  if (!rq?.IdRQOperaciones) return "Sin registro";
  if (rq.RequiereReemplazo === false || String(rq.RequiereReemplazo).toLowerCase() === "false") {
    return "No requiere reemplazo";
  }
  if (rq.CodigoRQ) return rq.CodigoRQ;
  if (rq.ConsecutivoRQ != null) return `RQ-GTH-${rq.ConsecutivoRQ}`;
  return rq.EnviadoSeleccion ? `RQ #${rq.IdRQOperaciones}` : "Pendiente de radicación";
};

const MOTIVOS_RETIRO = [
  { id: 1, nombre: "RETIRO VOLUNTARIO" },
  {
    id: 2,
    nombre:
      "TERMINACIÓN DE CONTRATO CON JUSTA CAUSA/ABANDONO DE CARGO",
  },
  {
    id: 3,
    nombre: "TERMINACIÓN DE CONTRATO SIN JUSTA CAUSA",
  },
  {
    id: 4,
    nombre: "TERMINACIÓN DE CONTRATO CON JUSTA CAUSA",
  },
  {
    id: 5,
    nombre: "TERMINACIÓN DE CONTRATO PERIODO DE PRUEBA",
  },
  {
    id: 6,
    nombre: "TERMINACIÓN DE CONTRATO OBRA LABOR",
  },
  {
    id: 7,
    nombre: "TERMINACIÓN DE CONTRATO DE APRENDIZAJE",
  },
  { id: 8, nombre: "MUERTE DEL COLABORADOR" },
  { id: 9, nombre: "MUTUO ACUERDO" },
  { id: 10, nombre: "NUNCA INGRESÓ" },
  { id: 11, nombre: "ACUERDO TRANSACCIONAL" },
];

const OPCIONES_ACEPTADO = [
  "NO APLICA",
  "ACEPTADO",
  "RECHAZADO",
];

const OPCIONES_CUMPLIMIENTO = [
  "NO APLICA",
  "CUMPLE",
  "NO CUMPLE",
];

const OPCIONES_SI_NO = ["SI", "NO"];

const FORMULARIO_INICIAL = {
  elaboradoPor: "",
  idCliente: "",
  clienteNombre: "",
  idMotivoRetiro: "",
  descripcionMotivoRetiro: "",

  locker: "",
  llaves: "",
  entregaHerramientas: "",
  tarjetaControlAcceso: "",
  entregaGuantes: "",
  entregaMonogafas: "",
  entregaPeto: "",

  observacionesEntrega: "",
  aplicaDescuento: "",
  valorDescuento: "",
  novedadesNomina: "",

  ultimoDiaLaborado: "",

  pendienteEntregaUniforme: "",
  uniformePatogeno: "",
  botas: "",
  zapatos: "",
  chaqueta: "",
  carnetAlpArl: "",
  pendientePagoVacunas: "",

  usuariosClavesDispositivos: "",
  estadoPazSalvo: "",
};

const ELEMENTOS_PAZ_SALVO = {
  LOCKER: {
    campo: "locker",
    label: "Locker",
    opciones: OPCIONES_ACEPTADO,
  },
  LLAVES: {
    campo: "llaves",
    label: "Llaves",
    opciones: OPCIONES_ACEPTADO,
  },
  HERRAMIENTAS: {
    campo: "entregaHerramientas",
    label: "Entrega de herramientas",
    opciones: OPCIONES_ACEPTADO,
  },
  TARJETA_CONTROL_ACCESO: {
    campo: "tarjetaControlAcceso",
    label: "Tarjeta de control de acceso",
    opciones: OPCIONES_ACEPTADO,
  },
  GUANTES: {
    campo: "entregaGuantes",
    label: "Entrega de guantes",
    opciones: OPCIONES_CUMPLIMIENTO,
  },
  MONOGAFAS: {
    campo: "entregaMonogafas",
    label: "Entrega de monogafas",
    opciones: OPCIONES_CUMPLIMIENTO,
  },
  PETO: {
    campo: "entregaPeto",
    label: "Entrega de peto",
    opciones: OPCIONES_ACEPTADO,
  },
};

const CAMPOS_ELEMENTOS_PAZ_SALVO = Object.values(
  ELEMENTOS_PAZ_SALVO
).map((configuracion) => configuracion.campo);

const normalizarCodigoElemento = (valor) =>
  String(valor || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");

// Guía funcional por perfil según los requisitos de Operaciones.
// Los elementos reales y sus identificadores siguen viniendo del backend de QA.
const GUIA_PAZ_SALVO_PERFIL = {
  OPERATIVO_BASICO: {
    titulo: "Personal operativo básico",
    descripcion: "Operarios de aseo, stewards y personal de movimientos.",
    controles: ["Dotación y EPP reutilizables", "Carné ALP y carné ARL cuando aplique", "Accesos del cliente", "Llaves, controles y casillero", "Novedades, faltantes y descuentos validados"],
    detalle: "Registra los guantes, monogafas y demás artículos configurados; especifica las novedades reales y utiliza NO APLICA solamente cuando corresponda."
  },
  OPERATIVO_TECNICO: {
    titulo: "Personal operativo técnico",
    descripcion: "Toderos y personal de mantenimiento.",
    controles: ["Herramientas individualizadas", "Equipos y maquinaria asignada", "Cantidad, código, estado y propietario (ALP/cliente)", "Llaves y accesos", "Persona que recibe y novedades"],
    detalle: "Detalla por cada herramienta, equipo o máquina: descripción, código, cantidad, estado, propietario y quién recibe."
  },
  ADMINISTRATIVO_CAMPO: {
    titulo: "Personal administrativo de campo",
    descripcion: "Personal con funciones administrativas en instalaciones del cliente.",
    controles: ["Equipos tecnológicos y comunicaciones", "Usuarios, correos y accesos", "Documentos físicos y digitales", "Llaves y carné del cliente", "Acta de entrega de funciones, pendientes y responsable"],
    detalle: "Relaciona equipos, accesos por cerrar, ubicación de archivos y actividades terminadas, en curso y pendientes; adjunta el acta cuando corresponda."
  },
  SUPERVISION_LIDERAZGO: {
    titulo: "Supervisión y liderazgo",
    descripcion: "Supervisores y líderes de operación.",
    controles: ["Herramientas, equipos y dispositivos", "Credenciales, llaves y accesos", "Registros operativos", "Acta de entrega de gestión", "Actividades, compromisos pendientes y receptor"],
    detalle: "Especifica la entrega de gestión, registros, pendientes y quién recibe cada responsabilidad."
  },
  SERVICIOS_ESPECIALES: {
    titulo: "Servicios especiales",
    descripcion: "Personal con elementos y equipos especializados.",
    controles: ["Equipos especializados", "Instrumentos de medición y control", "EPP especializado", "Materiales bajo custodia", "Tareas pendientes y bienes del cliente"],
    detalle: "Relaciona equipos e instrumentos con cantidad, estado, código y propietario; registra materiales bajo custodia y novedades."
  },
  TRABAJO_ALTURAS: {
    titulo: "Trabajo en alturas",
    descripcion: "Personal con equipos de protección contra caídas.",
    controles: ["Equipos de protección contra caídas y sus accesorios", "Descripción, código y cantidad por elemento", "Estado de devolución", "Faltantes o novedades", "Concepto del coordinador de alturas", "Nombre y confirmación de quien recibe"],
    detalle: "Diligencia los seis requisitos oficiales de la matriz ALP, identificando cada equipo, su estado, novedades, concepto del coordinador y receptor."
  },
  ADMINISTRATIVO_INTERNO: {
    titulo: "Personal administrativo interno",
    descripcion: "Personal administrativo de oficinas ALP.",
    controles: ["Equipos tecnológicos", "Dispositivos de comunicación", "Cuentas y accesos", "Documentos y archivos", "Entrega de funciones y pendientes, cuando aplique"],
    detalle: "Relaciona los bienes y accesos realmente asignados, responsable de recepción y pendientes de entrega."
  }
};

// Códigos ya cubiertos por el registro físico de elementos del perfil.
// No se eliminan del backend: se conservan las respuestas históricas.
const CODIGOS_VALIDACION_ENTREGA_DUPLICADA = new Set([
  "DOTACION_EPP", "EPP_PERSONAL", "ELEMENTOS_ALP_CLIENTE",
]);

const CODIGOS_RESPONSABILIDAD_ENTREGA_DUPLICADA = new Set([
  "DOTACION_EPP", "HERRAMIENTAS", "EQUIPOS_ALTURAS", "EQUIPOS_TECNOLOGICOS",
  "INVENTARIOS",
]);

const ADJUNTOS_INICIALES = {
  novedadesNomina: [],
  formatoDescuentoVacunas: [],
  fotoCarnetAcceso: [],
  fotoListadoHerramientas: [],
  fotoPlanillaNomina: [],
};

const mayusculasRQ = (valor) => String(valor ?? "").toUpperCase();
const RQ_INICIAL = {
  observacion: "",
  requiereReemplazo: "",
  idPerfilRQ: "",
  idCiudad: "",
  ciudad: "",
  motivoVacante: "",
  idMotivoVacanteRQ: "",
  observacionCliente: "",
};

const obtenerTokenAutenticacion = () => {
  const clavesDirectas = [
    "token",
    "access_token",
    "accessToken",
    "authToken",
    "jwt",
    "jwtToken",
  ];

  const almacenamientos = [
    window.localStorage,
    window.sessionStorage,
  ];

  for (const almacenamiento of almacenamientos) {
    for (const clave of clavesDirectas) {
      const valor = almacenamiento.getItem(clave);

      if (
        valor &&
        valor !== "null" &&
        valor !== "undefined"
      ) {
        return valor.replace(/^"|"$/g, "");
      }
    }
  }

  const clavesObjetos = [
    "auth",
    "authData",
    "user",
    "session",
    "userData",
  ];

  for (const almacenamiento of almacenamientos) {
    for (const clave of clavesObjetos) {
      const valor = almacenamiento.getItem(clave);

      if (!valor) {
        continue;
      }

      try {
        const objeto = JSON.parse(valor);

        const token =
          objeto?.token ||
          objeto?.access_token ||
          objeto?.accessToken ||
          objeto?.authToken ||
          objeto?.jwt ||
          objeto?.jwtToken;

        if (token) {
          return String(token);
        }
      } catch (error) {
        // La clave no contiene un objeto JSON válido.
      }
    }
  }

  return null;
};

const obtenerNombreUsuarioActual = () => {
  const almacenamientos = [
    window.localStorage,
    window.sessionStorage,
  ];

  // El login corporativo guarda directamente el nombre completo
  // en la clave "usuario".
  const clavesDirectasNombre = [
    "nombre_completo",
    "nombreCompleto",
    "NombreCompleto",
    "usuario",
  ];

  for (const almacenamiento of almacenamientos) {
    for (const clave of clavesDirectasNombre) {
      const valor = almacenamiento.getItem(clave);

      if (
        valor &&
        valor !== "null" &&
        valor !== "undefined"
      ) {
        const nombre = String(valor)
          .replace(/^"|"$/g, "")
          .trim();

        if (nombre) {
          return nombre;
        }
      }
    }
  }

  // Compatibilidad por si otra versión del login guarda un objeto.
  const clavesObjetos = [
    "auth",
    "authData",
    "user",
    "session",
    "userData",
  ];

  for (const almacenamiento of almacenamientos) {
    for (const clave of clavesObjetos) {
      const valor = almacenamiento.getItem(clave);

      if (!valor) {
        continue;
      }

      try {
        const objeto = JSON.parse(valor);

        const nombre =
          objeto?.NombreCompleto ||
          objeto?.nombreCompleto ||
          objeto?.nombre_completo ||
          objeto?.nombre ||
          objeto?.Nombre ||
          objeto?.usuario ||
          objeto?.Usuario ||
          objeto?.user?.NombreCompleto ||
          objeto?.user?.nombreCompleto ||
          objeto?.user?.nombre_completo ||
          objeto?.user?.nombre ||
          objeto?.user?.usuario;

        if (nombre) {
          return String(nombre).trim();
        }
      } catch (error) {
        // La clave no contiene un objeto JSON válido.
      }
    }
  }

  return "";
};

const normalizarTexto = (valor) =>
  String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

// Fecha civil: no convertir a Date/toISOString para evitar cambios de día por zona horaria.
// Acepta YYYY-MM-DD (input date y PostgreSQL) o una fecha ISO recibida del API.
const normalizarFechaLaboral = (valor) => {
  const texto = String(valor ?? "").trim();
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/.exec(texto);
  if (!coincidencia) return "";
  const [, anio, mes, dia] = coincidencia;
  const fecha = new Date(Date.UTC(Number(anio), Number(mes) - 1, Number(dia)));
  if (
    fecha.getUTCFullYear() !== Number(anio) ||
    fecha.getUTCMonth() + 1 !== Number(mes) ||
    fecha.getUTCDate() !== Number(dia)
  ) return "";
  return `${anio}-${mes}-${dia}`;
};

const formatearFechaHoraColombia = (fechaIso) => {
  if (!fechaIso) {
    return "";
  }

  try {
    return new Intl.DateTimeFormat("es-CO", {
      timeZone: "America/Bogota",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(new Date(fechaIso));
  } catch (error) {
    return "";
  }
};

const obtenerElaboradoPorInicial = () => {
  const nombreActual = obtenerNombreUsuarioActual();
  const valorNormalizado = normalizarTexto(nombreActual);

  const valoresGenericos = [
    "operaciones",
    "rrll",
    "relaciones laborales",
    "administrador",
    "admin",
  ];

  return valoresGenericos.includes(valorNormalizado)
    ? ""
    : nombreActual;
};

const SeccionFormulario = ({
  titulo,
  descripcion,
  children,
}) => (
  <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
    <div className="border-b border-gray-200 bg-gray-50 px-4 py-4 sm:px-5">
      <h3 className="text-base font-bold text-gray-900 sm:text-lg">
        {titulo}
      </h3>

      {descripcion && (
        <p className="mt-1 text-sm leading-relaxed text-gray-500">
          {descripcion}
        </p>
      )}
    </div>

    <div className="p-4 sm:p-5">{children}</div>
  </section>
);

const CampoSelect = ({
  id,
  label,
  value,
  onChange,
  options,
  required = false,
  disabled = false,
  helper = "",
  displayLabels = null,
}) => (
  <div className="min-w-0">
    <label
      htmlFor={id}
      className="mb-2 block text-sm font-semibold text-gray-800"
    >
      {label}
      {required && <span className="text-red-500"> *</span>}
    </label>

    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className="min-h-12 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
    >
      <option value="">Selecciona una opción</option>

      {options.map((opcion) => (
        <option key={opcion} value={opcion}>
          {displayLabels?.[opcion] || opcion}
        </option>
      ))}
    </select>

    {helper && (
      <p className="mt-2 text-xs leading-relaxed text-gray-500">
        {helper}
      </p>
    )}
  </div>
);

const CampoTextoDictado = ({
  id,
  label,
  value,
  onChange,
  rows = 4,
  placeholder = "",
  required = false,
}) => {
  const [escuchando, setEscuchando] = useState(false);
  const [mensajeVoz, setMensajeVoz] = useState("");
  const reconocimientoRef = useRef(null);
  const valorBaseRef = useRef("");

  useEffect(() => {
    return () => {
      if (reconocimientoRef.current) {
        try {
          reconocimientoRef.current.stop();
        } catch (error) {
          // El reconocimiento ya estaba detenido.
        }
      }
    };
  }, []);

  const alternarDictado = () => {
    if (escuchando && reconocimientoRef.current) {
      reconocimientoRef.current.stop();
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMensajeVoz(
        "El dictado por voz no está disponible en este navegador. Puedes escribir normalmente."
      );
      return;
    }

    setMensajeVoz("");
    valorBaseRef.current = String(value || "").trim();

    const reconocimiento = new SpeechRecognition();

    reconocimiento.lang = "es-CO";
    reconocimiento.continuous = false;
    reconocimiento.interimResults = true;
    reconocimiento.maxAlternatives = 1;

    reconocimiento.onstart = () => {
      setEscuchando(true);
      setMensajeVoz("Escuchando... habla con claridad.");
    };

    reconocimiento.onresult = (event) => {
      let transcripcion = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcripcion += event.results[i][0]?.transcript || "";
      }

      const textoDictado = transcripcion.trim();
      const textoBase = valorBaseRef.current;

      if (!textoDictado) {
        return;
      }

      onChange(
        textoBase
          ? `${textoBase} ${textoDictado}`
          : textoDictado
      );
    };

    reconocimiento.onerror = (event) => {
      setEscuchando(false);

      const mensajes = {
        "not-allowed":
          "El navegador no tiene permiso para usar el micrófono.",
        "service-not-allowed":
          "El servicio de reconocimiento de voz no está permitido.",
        "no-speech":
          "No se detectó voz. Intenta nuevamente.",
        "audio-capture":
          "No fue posible acceder al micrófono del dispositivo.",
        network:
          "No fue posible usar el reconocimiento de voz en este momento.",
      };

      setMensajeVoz(
        mensajes[event?.error] ||
          "No fue posible completar el dictado. Puedes escribir normalmente."
      );
    };

    reconocimiento.onend = () => {
      setEscuchando(false);

      setMensajeVoz((actual) =>
        actual === "Escuchando... habla con claridad."
          ? ""
          : actual
      );
    };

    reconocimientoRef.current = reconocimiento;

    try {
      reconocimiento.start();
    } catch (error) {
      setEscuchando(false);
      setMensajeVoz(
        "No fue posible iniciar el micrófono. Intenta nuevamente."
      );
    }
  };

  return (
    <div className="min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-sm font-semibold text-gray-800"
        >
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>

        <button
          type="button"
          onClick={alternarDictado}
          className={cn(
            "inline-flex min-h-9 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors",
            escuchando
              ? "border-red-300 bg-red-50 text-red-700 hover:bg-red-100"
              : "border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100"
          )}
          title={
            escuchando
              ? "Detener dictado"
              : "Dictar texto con el micrófono"
          }
        >
          <Mic className="mr-1.5 h-4 w-4" />
          {escuchando ? "Detener" : "Dictar"}
        </button>
      </div>

      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="w-full resize-y rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm text-gray-900 shadow-sm outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
      />

      {mensajeVoz && (
        <p
          className={cn(
            "mt-2 text-xs leading-relaxed",
            escuchando ? "text-blue-700" : "text-gray-500"
          )}
        >
          {mensajeVoz}
        </p>
      )}
    </div>
  );
};


const VistaPreviaAdjunto = ({ archivo }) => {
  const [urlVistaPrevia, setUrlVistaPrevia] = useState("");

  const esImagen = String(archivo?.type || "")
    .toLowerCase()
    .startsWith("image/");

  useEffect(() => {
    if (!archivo || !esImagen) {
      setUrlVistaPrevia("");
      return undefined;
    }

    const url = URL.createObjectURL(archivo);
    setUrlVistaPrevia(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [archivo, esImagen]);

  if (!esImagen || !urlVistaPrevia) {
    return (
      <div className="flex min-h-28 items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-center">
        <div>
          <FileText className="mx-auto h-8 w-8 text-gray-400" />
          <p className="mt-2 text-xs font-medium text-gray-500">
            Vista previa no disponible para este tipo de archivo.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <img
        src={urlVistaPrevia}
        alt={`Vista previa de ${archivo?.name || "evidencia"}`}
        className="h-48 w-full object-contain bg-gray-50 sm:h-56"
      />
      <div className="border-t border-gray-100 px-3 py-2">
        <p className="text-xs font-semibold text-emerald-700">
          Foto lista para enviar
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Verifica que la imagen se vea clara y completa. Si no quedó bien,
          puedes repetirla antes de enviar el retiro.
        </p>
      </div>
    </div>
  );
};


const CampoArchivo = ({
  id,
  label,
  files,
  onAdd,
  onRemove,
  multiple = false,
  required = false,
  helper = "",
  existingFiles = [],
  onViewExisting = null,
  onDownloadExisting = null,
}) => {
  const abrirArchivo = (archivo) => {
    if (!archivo) {
      return;
    }

    const url = URL.createObjectURL(archivo);
    const nuevaVentana = window.open(
      url,
      "_blank",
      "noopener,noreferrer"
    );

    if (!nuevaVentana) {
      URL.revokeObjectURL(url);
      return;
    }

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 60_000);
  };

  const descargarArchivo = (archivo) => {
    if (!archivo) {
      return;
    }

    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");

    enlace.href = url;
    enlace.download = archivo.name || "archivo";
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1_000);
  };

  return (
    <div className="min-w-0">
      <p className="mb-2 text-sm font-semibold text-gray-800">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </p>

      {existingFiles.length > 0 && (
        <div className="mb-3 space-y-2">
          {existingFiles.map((archivoExistente, index) => {
            const nombreExistente =
              archivoExistente?.NombreArchivoOriginal ||
              archivoExistente?.NombreArchivo ||
              `Evidencia ${index + 1}`;
            const pesoExistente = Number(archivoExistente?.PesoArchivo || 0);

            return (
              <div
                key={archivoExistente?.IdPazYSalvoEvidencia || `${nombreExistente}-${index}`}
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-3"
              >
                <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                      Archivo ya guardado
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-gray-800">
                      {nombreExistente}
                    </p>
                    {pesoExistente > 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        {(pesoExistente / 1024 / 1024).toFixed(2)} MB
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:flex">
                    {onViewExisting && (
                      <button
                        type="button"
                        onClick={() => onViewExisting(archivoExistente)}
                        className="inline-flex min-h-9 items-center justify-center rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-100"
                      >
                        <Eye className="mr-1.5 h-4 w-4" />
                        Ver
                      </button>
                    )}
                    {onDownloadExisting && (
                      <button
                        type="button"
                        onClick={() => onDownloadExisting(archivoExistente)}
                        className="inline-flex min-h-9 items-center justify-center rounded-lg border border-emerald-200 bg-white px-3 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                      >
                        <Download className="mr-1.5 h-4 w-4" />
                        Descargar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label
          htmlFor={id}
          className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-dashed border-emerald-400 bg-emerald-50 px-4 text-center font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
        >
          <Paperclip className="mr-2 h-5 w-5 shrink-0" />

          {files.length > 0
            ? multiple
              ? "Adjuntar más archivos"
              : "Reemplazar archivo"
            : "Adjuntar archivo"}

          <input
            id={id}
            type="file"
            multiple={multiple}
            onChange={(event) => {
              onAdd(Array.from(event.target.files || []));
              event.target.value = "";
            }}
            className="hidden"
          />
        </label>

        <label
          htmlFor={`${id}-camara`}
          className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-dashed border-blue-400 bg-blue-50 px-4 text-center font-semibold text-blue-700 transition-colors hover:bg-blue-100"
          title="Abrir la cámara del dispositivo"
        >
          <Camera className="mr-2 h-5 w-5 shrink-0" />

          {files.length > 0
            ? multiple
              ? "Tomar otra foto"
              : "Reemplazar con foto"
            : "Tomar foto"}

          <input
            id={`${id}-camara`}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(event) => {
              const foto = event.target.files?.[0];

              if (foto) {
                onAdd([foto]);
              }

              event.target.value = "";
            }}
            className="hidden"
          />
        </label>
      </div>

      {helper && (
        <p className="mt-2 text-xs leading-relaxed text-gray-500">
          {helper}
        </p>
      )}

      {files.length > 0 && (
        <div className="mt-3 space-y-2">
          {files.map((archivo, index) => (
            <div
              key={`${archivo.name}-${archivo.size}-${index}`}
              className="rounded-xl border border-gray-200 bg-gray-50 p-3"
            >
              <div className="space-y-3">
                <VistaPreviaAdjunto archivo={archivo} />

                <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-800">
                      {archivo.name}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {(archivo.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
                  <button
                    type="button"
                    onClick={() => abrirArchivo(archivo)}
                    className="inline-flex min-h-9 items-center justify-center rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-100"
                    title="Ver archivo"
                  >
                    <Eye className="mr-1.5 h-4 w-4" />
                    Ver
                  </button>

                  <button
                    type="button"
                    onClick={() => descargarArchivo(archivo)}
                    className="inline-flex min-h-9 items-center justify-center rounded-lg border border-emerald-200 bg-white px-3 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
                    title="Descargar archivo"
                  >
                    <Download className="mr-1.5 h-4 w-4" />
                    Descargar
                  </button>

                  <label
                    htmlFor={`${id}-reemplazar-${index}`}
                    className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50"
                    title="Reemplazar archivo"
                  >
                    <Paperclip className="mr-1.5 h-4 w-4" />
                    Reemplazar
                    <input
                      id={`${id}-reemplazar-${index}`}
                      type="file"
                      onChange={(event) => {
                        const nuevosArchivos = Array.from(
                          event.target.files || []
                        );

                        if (nuevosArchivos.length > 0) {
                          onRemove(index);
                          onAdd(nuevosArchivos);
                        }

                        event.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>

                  {String(archivo?.type || "")
                    .toLowerCase()
                    .startsWith("image/") && (
                    <label
                      htmlFor={`${id}-repetir-foto-${index}`}
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-blue-300 bg-blue-50 px-3 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                      title="Tomar nuevamente la foto"
                    >
                      <Camera className="mr-1.5 h-4 w-4" />
                      Repetir foto
                      <input
                        id={`${id}-repetir-foto-${index}`}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(event) => {
                          const nuevaFoto = event.target.files?.[0];

                          if (nuevaFoto) {
                            onRemove(index);
                            onAdd([nuevaFoto]);
                          }

                          event.target.value = "";
                        }}
                        className="hidden"
                      />
                    </label>
                  )}

                  <button
                    type="button"
                    onClick={() => onRemove(index)}
                    className="inline-flex min-h-9 items-center justify-center rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                    title="Eliminar archivo"
                  >
                    <Trash2 className="mr-1.5 h-4 w-4" />
                    Eliminar
                  </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const OperacionesRetirosView = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [procesoPendiente, setProcesoPendiente] = useState(null);
  const [motivoCancelacion, setMotivoCancelacion] = useState("");
  const [confirmarCancelacion, setConfirmarCancelacion] = useState(false);
  const [errorCancelacion, setErrorCancelacion] = useState("");
  const [cancelandoProceso, setCancelandoProceso] = useState(false);
  const [consultandoPendiente, setConsultandoPendiente] = useState(false);
  const accionPendienteRef = useRef(false);
  const procesoContinuacionCargadoRef = useRef(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [searchApplied, setSearchApplied] = useState("");
  const [trabajadores, setTrabajadores] = useState([]);
  const [empresasPorTrabajador, setEmpresasPorTrabajador] = useState({});
  const [trabajadorSeleccionado, setTrabajadorSeleccionado] =
    useState(null);

  const [loadingSearch, setLoadingSearch] = useState(false);
  const [enviandoPazSalvo, setEnviandoPazSalvo] = useState(false);
  const [clientes, setClientes] = useState([]);
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [elementosPazSalvo, setElementosPazSalvo] = useState([]);
  const [elementosNoReconocidos, setElementosNoReconocidos] = useState([]);
  const [elementosPerfil, setElementosPerfil] = useState([]);
  const [respuestasElementosPerfil, setRespuestasElementosPerfil] = useState({});
  const [guardandoElementosPerfil, setGuardandoElementosPerfil] = useState(false);
  const [cargandoElementosPerfil, setCargandoElementosPerfil] = useState(false);
  const [mensajeElementosPerfil, setMensajeElementosPerfil] = useState("");
  const [errorElementosPerfil, setErrorElementosPerfil] = useState(false);
  const [elementosPerfilModificados, setElementosPerfilModificados] = useState(false);
  const [validacionesPerfil, setValidacionesPerfil] = useState([]);
  const [respuestasValidaciones, setRespuestasValidaciones] = useState({});
  const [guardandoValidaciones, setGuardandoValidaciones] = useState(false);
  const [cargandoValidaciones, setCargandoValidaciones] = useState(false);
  const [mensajeValidaciones, setMensajeValidaciones] = useState("");
  const [errorValidaciones, setErrorValidaciones] = useState(false);
  const [validacionesModificadas, setValidacionesModificadas] = useState(false);
  const [responsabilidadesPerfil, setResponsabilidadesPerfil] = useState([]);
  const [nombrePerfilPazSalvo, setNombrePerfilPazSalvo] = useState("");
  const [codigoPerfilPazSalvo, setCodigoPerfilPazSalvo] = useState("");
  const [respuestasResponsabilidades, setRespuestasResponsabilidades] = useState({});
  const [guardandoResponsabilidades, setGuardandoResponsabilidades] = useState(false);
  const [mensajeResponsabilidades, setMensajeResponsabilidades] = useState("");
  const [loadingElementosPazSalvo, setLoadingElementosPazSalvo] =
    useState(false);
  const [origenConfiguracionElementos, setOrigenConfiguracionElementos] =
    useState("");
  const [tipoClasificacionElementos, setTipoClasificacionElementos] =
    useState("");

  const [clienteListaAbierta, setClienteListaAbierta] =
    useState(false);
  const [busquedaRealizada, setBusquedaRealizada] =
    useState(false);
  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState("info");

  const [formularioAbierto, setFormularioAbierto] =
    useState(false);
  const [fechaHoraApertura, setFechaHoraApertura] =
    useState("");
  const [formulario, setFormulario] = useState({
    ...FORMULARIO_INICIAL,
  });
  const [adjuntos, setAdjuntos] = useState({
    ...ADJUNTOS_INICIALES,
  });
  const [evidenciasExistentes, setEvidenciasExistentes] = useState([]);

  const [mensajeGestion, setMensajeGestion] = useState("");
  const [tipoMensajeGestion, setTipoMensajeGestion] =
    useState("info");

  const [retiroGuardado, setRetiroGuardado] = useState(null);
  const [perfilesRQ, setPerfilesRQ] = useState([]);
  const [contextoPerfilesRQ, setContextoPerfilesRQ] = useState(null);
  const [errorPerfilesRQ, setErrorPerfilesRQ] = useState("");
  const consultaPerfilesRQRef = useRef(0);
  const [motivosVacanteRQ, setMotivosVacanteRQ] = useState([]);
  const [ciudadesRQ, setCiudadesRQ] = useState([]);
  const [loadingPerfilesRQ, setLoadingPerfilesRQ] = useState(false);
  const [guardandoRQ, setGuardandoRQ] = useState(false);
  const [enviandoRRLL, setEnviandoRRLL] = useState(false);
  const [rqGuardado, setRqGuardado] = useState(null);
  const [enviandoSeleccionRQ, setEnviandoSeleccionRQ] = useState(false);
  const rqEnviadaSeleccion = rqGuardado?.EnviadoSeleccion === true ||
    String(rqGuardado?.EnviadoSeleccion).toLowerCase() === "true";
  const rqRequiereReemplazo = rqGuardado?.RequiereReemplazo === true ||
    String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true";
  // El estado técnico de Selección no controla las acciones del Paz y Salvo.
  const estadoOperativoRQ = !rqGuardado?.IdRQOperaciones ? "" :
    rqGuardado.EnviadoRRLL === true || String(rqGuardado.EnviadoRRLL).toLowerCase() === "true"
      ? "ENVIADO_RRLL"
      : String(retiroGuardado?.EstadoPazYSalvo || "").toUpperCase() === "CERRADO"
        ? "LISTO_PARA_ENVIO" : "PENDIENTE_OPERACIONES";
  const [formularioRQ, setFormularioRQ] = useState({
    ...RQ_INICIAL,
  });
  const [cartaRetiroRQ, setCartaRetiroRQ] = useState([]);
  const resultadoRQRef = useRef(null);

  const obtenerIdRegistroPersonal = (trabajador) =>
    trabajador?.IdRegistroPersonal ||
    trabajador?.idRegistroPersonal ||
    trabajador?.id_registro_personal ||
    trabajador?.id ||
    null;

  const obtenerNombreCompleto = (trabajador) => {
    const nombreCompleto =
      trabajador?.NombreCompleto ||
      trabajador?.nombreCompleto;

    if (nombreCompleto) {
      return String(nombreCompleto).trim();
    }

    const nombres =
      trabajador?.Nombres ||
      trabajador?.nombres ||
      "";

    const apellidos =
      trabajador?.Apellidos ||
      trabajador?.apellidos ||
      "";

    return `${nombres} ${apellidos}`.trim();
  };

  const obtenerIdentificacion = (trabajador) =>
    trabajador?.NumeroDocumento ||
    trabajador?.NumeroIdentificacion ||
    trabajador?.numeroIdentificacion ||
    trabajador?.cedula ||
    trabajador?.identificacion ||
    trabajador?.documento ||
    "";

  const obtenerCargo = (trabajador) =>
    trabajador?.Cargo ||
    trabajador?.cargo ||
    trabajador?.NombreCargo ||
    trabajador?.nombreCargo ||
    trabajador?.DescripcionCargo ||
    trabajador?.descripcionCargo ||
    trabajador?.cargoNombre ||
    trabajador?.CargoNombre ||
    trabajador?.NombreTipoCargo ||
    trabajador?.DescripcionTipoCargo ||
    "Cargo no asignado";

  const obtenerCliente = (trabajador) =>
    trabajador?.Cliente ||
    trabajador?.cliente ||
    trabajador?.NombreCliente ||
    trabajador?.nombreCliente ||
    trabajador?.ClienteNombre ||
    trabajador?.clienteNombre ||
    trabajador?.DescripcionCliente ||
    trabajador?.descripcionCliente ||
    trabajador?.Proyecto ||
    trabajador?.proyecto ||
    "";

  const obtenerIdEstadoProceso = (trabajador) =>
    Number(
      trabajador?.IdEstadoProceso ||
        trabajador?.idEstadoProceso ||
        trabajador?.id_estado_proceso ||
        0
    );

  const obtenerEstadoTexto = (trabajador) =>
    String(
      trabajador?.Estado ||
        trabajador?.estado ||
        trabajador?.EstadoProceso ||
        trabajador?.NombreEstado ||
        trabajador?.nombreEstado ||
        ""
    )
      .trim()
      .toUpperCase();

  const esTrabajadorContratado = (trabajador) => {
    const idEstadoProceso =
      obtenerIdEstadoProceso(trabajador);

    const estadoTexto =
      obtenerEstadoTexto(trabajador);

    return (
      idEstadoProceso === 25 ||
      estadoTexto === "CONTRATADO"
    );
  };

  const resultados = useMemo(() => {
    const criterio = normalizarTexto(searchApplied);

    if (!criterio) {
      return [];
    }

    return trabajadores.filter((trabajador) => {
      const nombreCompleto = normalizarTexto(
        obtenerNombreCompleto(trabajador)
      );

      const identificacion = normalizarTexto(
        obtenerIdentificacion(trabajador)
      );

      return (
        nombreCompleto.includes(criterio) ||
        identificacion.includes(criterio)
      );
    });
  }, [trabajadores, searchApplied]);

  const resultadosVisibles = useMemo(() => {
    if (trabajadorSeleccionado) {
      return [trabajadorSeleccionado];
    }

    return resultados;
  }, [resultados, trabajadorSeleccionado]);

  const clientesFiltrados = useMemo(() => {
    const criterio = normalizarTexto(formulario.clienteNombre);

    // No mostramos el catálogo completo.
    // Las coincidencias solo aparecen cuando el usuario empieza
    // a escribir para buscar un cliente diferente.
    if (!criterio || formulario.idCliente) {
      return [];
    }

    return clientes.filter((cliente) =>
      normalizarTexto(cliente?.NombreCliente).includes(criterio)
    );
  }, [
    clientes,
    formulario.clienteNombre,
    formulario.idCliente,
  ]);

  const construirHeaders = () => {
    const token = obtenerTokenAutenticacion();

    if (!token) {
      throw new Error(
        "No se encontró el token de autenticación. Cierra sesión e ingresa nuevamente."
      );
    }

    return {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  const obtenerIdEvidenciaExistente = (evidencia) =>
    evidencia?.IdPazYSalvoEvidencia ||
    evidencia?.idPazYSalvoEvidencia ||
    evidencia?.id_evidencia ||
    evidencia?.IdEvidencia ||
    null;

  const construirUrlEvidenciaExistente = (evidencia) => {
    const idRetiroLaboral = retiroGuardado?.IdRetiroLaboral;
    const idEvidencia = obtenerIdEvidenciaExistente(evidencia);

    if (!idRetiroLaboral || !idEvidencia) return null;

    return `${API_URL}/retiros-laborales/${idRetiroLaboral}/evidencias-operaciones/${idEvidencia}/descargar`;
  };

  const obtenerBlobEvidenciaExistente = async (evidencia) => {
    const url = construirUrlEvidenciaExistente(evidencia);
    if (!url) throw new Error("No fue posible identificar la evidencia almacenada.");

    const response = await fetch(url, {
      method: "GET",
      headers: construirHeaders(),
    });

    if (!response.ok) {
      throw new Error(`No fue posible recuperar la evidencia. Código HTTP: ${response.status}.`);
    }

    return response.blob();
  };

  const verEvidenciaExistente = async (evidencia) => {
    // Abrimos la pestaña inmediatamente desde el clic del usuario para evitar
    // que el navegador la interprete como una ventana emergente bloqueada
    // después de esperar la respuesta autenticada del backend.
    const nuevaVentana = window.open("", "_blank");

    try {
      setMensajeGestion("");
      setTipoMensajeGestion("info");

      if (nuevaVentana) {
        nuevaVentana.document.title = "Cargando evidencia...";
        nuevaVentana.document.body.innerHTML =
          '<div style="font-family:Arial,sans-serif;padding:24px;color:#374151;">Cargando evidencia...</div>';
      }

      const blob = await obtenerBlobEvidenciaExistente(evidencia);
      const url = URL.createObjectURL(blob);

      if (nuevaVentana) {
        nuevaVentana.location.href = url;

        window.setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 60_000);

        return;
      }

      // Si el navegador no permite una pestaña nueva, usamos la misma pestaña
      // en lugar de mostrar una alerta roja que confunda al usuario.
      window.location.assign(url);

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 60_000);
    } catch (error) {
      if (nuevaVentana && !nuevaVentana.closed) {
        nuevaVentana.close();
      }

      setMensajeGestion(
        error?.message || "No fue posible abrir la evidencia."
      );
      setTipoMensajeGestion("error");
    }
  };

  const descargarEvidenciaExistente = async (evidencia) => {
    try {
      const blob = await obtenerBlobEvidenciaExistente(evidencia);
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = evidencia?.NombreArchivoOriginal || evidencia?.NombreArchivo || "evidencia";
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    } catch (error) {
      setMensajeGestion(error?.message || "No fue posible descargar la evidencia.");
      setTipoMensajeGestion("error");
    }
  };

  const evidenciasPorTipo = (tipoEvidencia) =>
    evidenciasExistentes.filter(
      (evidencia) =>
        String(evidencia?.TipoEvidencia || "").trim().toUpperCase() === tipoEvidencia
    );

  const refrescarEvidenciasExistentes = async (idRetiroLaboral) => {
    if (!idRetiroLaboral) return;

    try {
      const response = await fetch(
        `${API_URL}/operaciones/retiros/proceso/${idRetiroLaboral}/continuar`,
        { method: "GET", headers: construirHeaders() }
      );
      if (!response.ok) return;
      const data = await response.json().catch(() => null);
      setEvidenciasExistentes(
        Array.isArray(data?.data?.Evidencias) ? data.data.Evidencias : []
      );
    } catch (error) {
      console.error("No fue posible refrescar las evidencias existentes:", error);
    }
  };

  const consultarTrabajadores = async (criterio) => {
    const parametros = new URLSearchParams({
      search: criterio,
    });

    const response = await fetch(
      `${API_URL}/aspirantes?${parametros.toString()}`,
      {
        method: "GET",
        headers: construirHeaders(),
      }
    );

    if (response.status === 401) {
      throw new Error(
        "La sesión no está autorizada o venció. Cierra sesión e ingresa nuevamente."
      );
    }

    if (!response.ok) {
      throw new Error(
        `No se pudo consultar el personal. Código HTTP: ${response.status}.`
      );
    }

    const data = await response.json();

    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data?.aspirantes)) {
      return data.aspirantes;
    }

    if (Array.isArray(data?.data)) {
      return data.data;
    }

    if (Array.isArray(data?.items)) {
      return data.items;
    }

    return [];
  };

  // Empresa del ciclo laboral ACTIVO: independiente del cliente asignado.
  const consultarEmpresaContratanteTrabajador = async (idRegistroPersonal) => {
    const response = await fetch(
      `${API_URL}/operaciones/retiros/empresa-contratante/trabajador/${idRegistroPersonal}`,
      { method: "GET", headers: construirHeaders() }
    );
    if (!response.ok) {
      throw new Error(`No se pudo consultar la empresa contratante (HTTP ${response.status}).`);
    }
    const resultado = await response.json();
    return resultado?.data || null;
  };

  const consultarUsuarioActual = async () => {
    try {
      const response = await fetch(
        `${API_URL}/operaciones/retiros/usuario-actual`,
        {
          method: "GET",
          headers: construirHeaders(),
        }
      );

      if (!response.ok) {
        return obtenerNombreUsuarioActual() || "";
      }

      const data = await response.json();

      return (
        data?.data?.NombreCompleto ||
        obtenerNombreUsuarioActual() ||
        ""
      );
    } catch (error) {
      return obtenerNombreUsuarioActual() || "";
    }
  };

  const consultarClientes = async () => {
    const response = await fetch(
      `${API_URL}/operaciones/retiros/clientes`,
      {
        method: "GET",
        headers: construirHeaders(),
      }
    );

    if (response.status === 401) {
      throw new Error(
        "La sesión no está autorizada o venció. Cierra sesión e ingresa nuevamente."
      );
    }

    if (!response.ok) {
      throw new Error(
        `No se pudo consultar el catálogo de clientes. Código HTTP: ${response.status}.`
      );
    }

    const data = await response.json();

    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data?.data)) {
      return data.data;
    }

    return [];
  };

  const consultarClienteActualTrabajador = async (
    idRegistroPersonal
  ) => {
    const response = await fetch(
      `${API_URL}/operaciones/retiros/clientes/trabajador/${idRegistroPersonal}`,
      {
        method: "GET",
        headers: construirHeaders(),
      }
    );

    if (response.status === 401) {
      throw new Error(
        "La sesión no está autorizada o venció. Cierra sesión e ingresa nuevamente."
      );
    }

    if (!response.ok) {
      throw new Error(
        `No se pudo consultar el cliente actual del trabajador. Código HTTP: ${response.status}.`
      );
    }

    const data = await response.json();

    return data?.data || null;
  };

  const consultarElementosPazSalvoTrabajador = async (
    idRegistroPersonal
  ) => {
    const response = await fetch(
      `${API_URL}/operaciones/retiros/elementos/trabajador/${idRegistroPersonal}`,
      {
        method: "GET",
        headers: construirHeaders(),
      }
    );

    if (response.status === 401) {
      throw new Error(
        "La sesión no está autorizada o venció. Cierra sesión e ingresa nuevamente."
      );
    }

    if (!response.ok) {
      throw new Error(
        `No se pudo consultar la configuración de elementos del trabajador. Código HTTP: ${response.status}.`
      );
    }

    const data = await response.json();

    return data?.data || null;
  };

  // Catálogo separado de las columnas históricas de entrega.
  const consultarElementosPerfilGuardados = async (idPazYSalvo) => {
    if (!idPazYSalvo) return;
    setCargandoElementosPerfil(true);
    setMensajeElementosPerfil("");
    setErrorElementosPerfil(false);
    try {
      const response = await fetch(
        `${API_URL}/operaciones/retiros/paz-salvo/${idPazYSalvo}/elementos-perfil`,
        { method: "GET", headers: construirHeaders() }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.success === false) {
        throw new Error(typeof data?.detail === "string" ? data.detail : `Error HTTP ${response.status} consultando elementos del perfil.`);
      }
      const lista = data?.data?.ElementosPerfil;
      if (!Array.isArray(lista)) throw new Error("El servicio no devolvió ElementosPerfil.");
      setElementosPerfil(lista);
      setRespuestasElementosPerfil(Object.fromEntries(lista.map((item) => [
        Number(item.IdPerfilElementoPazSalvoOperaciones),
        { Estado: item.Estado || "", Observacion: item.Observacion || "" }
      ])));
      setElementosPerfilModificados(false);
    } catch (error) {
      setMensajeElementosPerfil(error?.message || "No fue posible consultar los elementos del perfil.");
      setErrorElementosPerfil(true);
      throw error;
    } finally {
      setCargandoElementosPerfil(false);
    }
  };

  const guardarElementosPerfilEnBackend = async (idPazYSalvo) => {
    if (!idPazYSalvo) throw new Error("Primero guarda el Paz y Salvo ABIERTO.");
    const seleccionados = elementosPerfil.map((item) => {
      const id = Number(item.IdPerfilElementoPazSalvoOperaciones);
      const respuesta = respuestasElementosPerfil[id] || {};
      return id > 0 && respuesta.Estado ? {
        IdPerfilElementoPazSalvoOperaciones: id,
        Estado: respuesta.Estado,
        Observacion: String(respuesta.Observacion || "").trim() || null,
      } : null;
    }).filter(Boolean);
    if (!seleccionados.length) throw new Error("Selecciona al menos un estado antes de guardar.");
    const response = await fetch(
      `${API_URL}/operaciones/retiros/paz-salvo/${idPazYSalvo}/elementos-perfil`,
      { method: "PUT", headers: { ...construirHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ ElementosPerfil: seleccionados }) }
    );
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.success === false) {
      throw new Error(typeof data?.detail === "string" ? data.detail :
        typeof data?.message === "string" ? data.message : `Error HTTP ${response.status} guardando elementos del perfil.`);
    }
    await consultarElementosPerfilGuardados(idPazYSalvo);
    return data;
  };

  const guardarRespuestasElementosPerfil = async () => {
    const id = retiroGuardado?.IdPazYSalvo;
    if (!id || String(retiroGuardado?.EstadoPazYSalvo || "").toUpperCase() !== "ABIERTO") {
      setMensajeElementosPerfil("Primero guarda el Paz y Salvo ABIERTO; solo los casos abiertos permiten editar elementos.");
      setErrorElementosPerfil(true);
      return;
    }
    try {
      setGuardandoElementosPerfil(true);
      setMensajeElementosPerfil("");
      setErrorElementosPerfil(false);
      await guardarElementosPerfilEnBackend(id);
      setMensajeElementosPerfil("Elementos guardados y recuperados correctamente.");
    } catch (error) {
      setMensajeElementosPerfil(error?.message || "No fue posible guardar los elementos.");
      setErrorElementosPerfil(true);
    } finally {
      setGuardandoElementosPerfil(false);
    }
  };

  // Contrato validado en Swagger QA: GET y PUT /paz-salvo/{id}/validaciones.
  const consultarValidacionesGuardadas = async (idPazYSalvo) => {
    if (!idPazYSalvo) return;
    setCargandoValidaciones(true);
    setMensajeValidaciones("");
    setErrorValidaciones(false);
    try {
      const response = await fetch(
        `${API_URL}/operaciones/retiros/paz-salvo/${idPazYSalvo}/validaciones`,
        { method: "GET", headers: construirHeaders() }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.success === false) {
        throw new Error(typeof data?.detail === "string" ? data.detail : `Error HTTP ${response.status} consultando validaciones.`);
      }
      const lista = data?.data?.Validaciones;
      if (!Array.isArray(lista)) throw new Error("El servicio no devolvió la lista de validaciones.");
      setValidacionesPerfil(lista);
      setRespuestasValidaciones(Object.fromEntries(lista.map((item) => [
        String(item.CodigoElemento),
        { Estado: item.Estado || "", Observacion: item.Observacion || "" }
      ])));
      setValidacionesModificadas(false);
    } catch (error) {
      setMensajeValidaciones(error?.message || "No fue posible consultar las validaciones guardadas.");
      setErrorValidaciones(true);
      throw error;
    } finally {
      setCargandoValidaciones(false);
    }
  };

  const validarDetallesTecnicos = () => {
    if (!["OPERATIVO_TECNICO", "ADMINISTRATIVO_CAMPO", "SUPERVISION_LIDERAZGO"].includes(codigoPerfilPazSalvo)) return;
    for (const item of validacionesPerfil) {
      const codigo = String(item.CodigoElemento || "").trim();
      const respuesta = respuestasValidaciones[codigo] || {};
      if (respuesta.Estado && !String(respuesta.Observacion || "").trim()) {
        throw new Error(`Debes registrar el detalle obligatorio de: ${item.NombreElemento || codigo}.`);
      }
    }
  };

  const guardarValidacionesEnBackend = async (idPazYSalvo) => {
    if (!idPazYSalvo) throw new Error("Primero debes guardar el Paz y Salvo en estado ABIERTO.");
    validarDetallesTecnicos();
    const seleccionadas = validacionesPerfil.map((item) => {
      const codigo = String(item.CodigoElemento || "").trim();
      const respuesta = respuestasValidaciones[codigo] || {};
      return codigo && respuesta.Estado ? {
        CodigoElemento: codigo,
        Estado: respuesta.Estado,
        Observacion: String(respuesta.Observacion || "").trim() || null,
      } : null;
    }).filter(Boolean);
    if (!seleccionadas.length) throw new Error("Selecciona al menos un estado. Todas las validaciones son opcionales.");
    const response = await fetch(
      `${API_URL}/operaciones/retiros/paz-salvo/${idPazYSalvo}/validaciones`,
      { method: "PUT", headers: { ...construirHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ Validaciones: seleccionadas }) }
    );
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.success === false) {
      throw new Error(typeof data?.detail === "string" ? data.detail :
        typeof data?.message === "string" ? data.message : `Error HTTP ${response.status} guardando validaciones.`);
    }
    await consultarValidacionesGuardadas(idPazYSalvo);
    return data;
  };

  const guardarRespuestasValidaciones = async () => {
    const id = retiroGuardado?.IdPazYSalvo;
    if (!id || String(retiroGuardado?.EstadoPazYSalvo || "").toUpperCase() !== "ABIERTO") {
      setMensajeValidaciones("Primero guarda el Paz y Salvo ABIERTO. Solo los casos abiertos permiten modificar validaciones.");
      setErrorValidaciones(true);
      return;
    }
    try {
      setGuardandoValidaciones(true);
      setMensajeValidaciones("");
      setErrorValidaciones(false);
      await guardarValidacionesEnBackend(id);
      setMensajeValidaciones("Validaciones guardadas y recuperadas correctamente desde QA.");
    } catch (error) {
      setMensajeValidaciones(error?.message || "No fue posible guardar las validaciones.");
      setErrorValidaciones(true);
    } finally {
      setGuardandoValidaciones(false);
    }
  };

  // Las respuestas se guardan exclusivamente sobre un Paz y Salvo ABIERTO.
  const consultarRespuestasResponsabilidades = async (idPazYSalvo) => {
    if (!idPazYSalvo) return;
    const response = await fetch(
      `${API_URL}/operaciones/retiros/paz-salvo/${idPazYSalvo}/responsabilidades`,
      { headers: construirHeaders() }
    );
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.detail || `Error HTTP ${response.status} al consultar responsabilidades.`);
    const valores = {};
    (Array.isArray(data?.data) ? data.data : []).forEach((item) => {
      const id = Number(item.IdResponsabilidadPazSalvoOperaciones);
      if (id > 0) valores[id] = {
        EstadoEntrega: item.EstadoEntrega || "",
        Observacion: item.Observacion || "",
      };
    });
    setRespuestasResponsabilidades(valores);
  };

  const guardarRespuestasResponsabilidades = async () => {
    const idPazYSalvo = retiroGuardado?.IdPazYSalvo;
    if (!idPazYSalvo) {
      setMensajeResponsabilidades("Primero guarda el Paz y Salvo en estado ABIERTO para registrar las responsabilidades.");
      return;
    }
    if (String(retiroGuardado?.EstadoPazYSalvo || formulario.estadoPazSalvo).toUpperCase() !== "ABIERTO") {
      setMensajeResponsabilidades("Solo se pueden modificar responsabilidades de un Paz y Salvo ABIERTO.");
      return;
    }
    const seleccionadas = responsabilidadesPerfil
      .map((item) => {
        const id = Number(item.IdResponsabilidadPazSalvoOperaciones);
        const respuesta = respuestasResponsabilidades[id];
        return id > 0 && respuesta?.EstadoEntrega ? {
          IdResponsabilidadPazSalvoOperaciones: id,
          EstadoEntrega: respuesta.EstadoEntrega,
          Observacion: respuesta.Observacion || "",
        } : null;
      }).filter(Boolean);
    if (!seleccionadas.length) {
      setMensajeResponsabilidades("Selecciona al menos un estado antes de guardar. Las responsabilidades son opcionales.");
      return;
    }
    try {
      setGuardandoResponsabilidades(true);
      setMensajeResponsabilidades("");
      const response = await fetch(
        `${API_URL}/operaciones/retiros/paz-salvo/${idPazYSalvo}/responsabilidades`,
        { method: "PUT", headers: { ...construirHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ Responsabilidades: seleccionadas }) }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof data?.detail === "string" ? data.detail : `Error HTTP ${response.status} al guardar responsabilidades.`);
      await consultarRespuestasResponsabilidades(idPazYSalvo);
      setMensajeResponsabilidades("Responsabilidades guardadas correctamente.");
    } catch (error) {
      setMensajeResponsabilidades(error?.message || "No fue posible guardar las responsabilidades.");
    } finally {
      setGuardandoResponsabilidades(false);
    }
  };

  const buscarClientePorNombre = (lista, nombre) => {
    const nombreNormalizado = normalizarTexto(nombre);

    if (!nombreNormalizado) {
      return null;
    }

    return (
      lista.find(
        (cliente) =>
          normalizarTexto(cliente?.NombreCliente) ===
          nombreNormalizado
      ) || null
    );
  };

  // El catalogo es la fuente de nombres e IDs validos para el formulario.
  // Se respeta la seleccion manual y no se deduce un cliente desde la empresa contratante.
  const buscarClientePorId = (lista, idCliente) => {
    const idBuscado = String(idCliente ?? "").trim();
    if (!idBuscado) return null;

    return lista.find(
      (cliente) => String(cliente?.IdCliente ?? "").trim() === idBuscado
    ) || null;
  };

  const resolverClientePrecargado = (lista, clienteActual, trabajador) => {
    const idClienteApi =
      clienteActual?.IdCliente ??
      clienteActual?.idCliente ??
      clienteActual?.id_cliente;
    const nombreClienteApi =
      clienteActual?.NombreCliente ??
      clienteActual?.nombreCliente ??
      clienteActual?.Cliente ??
      "";
    const idClienteTrabajador =
      trabajador?.IdCliente ??
      trabajador?.idCliente ??
      trabajador?.id_cliente;

    // 1. Cliente actual consultado al backend.
    // 2. ID del trabajador, si el listado lo proporciona.
    // 3. Nombre recibido del backend o de la busqueda.
    // Siempre se valida contra el catalogo antes de asignar IdCliente.
    return (
      buscarClientePorId(lista, idClienteApi) ||
      buscarClientePorId(lista, idClienteTrabajador) ||
      buscarClientePorNombre(lista, nombreClienteApi) ||
      buscarClientePorNombre(lista, obtenerCliente(trabajador)) ||
      null
    );
  };

  const actualizarClienteFormulario = (nombreCliente) => {
    const clienteEncontrado = buscarClientePorNombre(
      clientes,
      nombreCliente
    );

    setFormulario((actual) => ({
      ...actual,
      clienteNombre: nombreCliente,
      idCliente: clienteEncontrado
        ? String(clienteEncontrado.IdCliente)
        : "",
    }));

    setClienteListaAbierta(true);
    setMensajeGestion("");
    setTipoMensajeGestion("info");
  };

  const seleccionarClienteFormulario = (cliente) => {
    if (!cliente?.IdCliente) {
      return;
    }

    setFormulario((actual) => ({
      ...actual,
      idCliente: String(cliente.IdCliente),
      clienteNombre: String(
        cliente.NombreCliente || ""
      ).trim(),
    }));

    setClienteListaAbierta(false);
    setMensajeGestion("");
    setTipoMensajeGestion("info");
  };

  const limpiarFormulario = () => {
    setFormularioAbierto(false);
    setFechaHoraApertura("");
    setClienteListaAbierta(false);
    setElementosPazSalvo([]);
    setElementosNoReconocidos([]);
    setElementosPerfil([]);
    setRespuestasElementosPerfil({});
    setMensajeElementosPerfil("");
    setErrorElementosPerfil(false);
    setElementosPerfilModificados(false);
    setValidacionesPerfil([]);
    setRespuestasValidaciones({});
    setMensajeValidaciones("");
    setErrorValidaciones(false);
    setValidacionesModificadas(false);
    setResponsabilidadesPerfil([]);
    setNombrePerfilPazSalvo("");
    setCodigoPerfilPazSalvo("");
    setRespuestasResponsabilidades({});
    setMensajeResponsabilidades("");
    setOrigenConfiguracionElementos("");
    setTipoClasificacionElementos("");
    setFormulario({
      ...FORMULARIO_INICIAL,
    });
    setAdjuntos({
      ...ADJUNTOS_INICIALES,
    });
    setEvidenciasExistentes([]);
    setMensajeGestion("");
    setTipoMensajeGestion("info");
    setRetiroGuardado(null);
    setRqGuardado(null);
    consultaPerfilesRQRef.current += 1;
    setPerfilesRQ([]);
    setContextoPerfilesRQ(null);
    setErrorPerfilesRQ("");
    setMotivosVacanteRQ([]);
    setCiudadesRQ([]);
    setLoadingPerfilesRQ(false);
    setFormularioRQ({
      ...RQ_INICIAL,
    });
    setCartaRetiroRQ([]);
  };

  const limpiarGestionRetiro = () => {
    setTrabajadorSeleccionado(null);
    limpiarFormulario();
    procesoContinuacionCargadoRef.current = false;
  };

  // Consulta puntual, incluyendo retiros enviados a RRLL.
  const consultarProcesoPorDocumento = async (documento, id = null) => {
    if (!documento) throw new Error("No fue posible identificar el documento del trabajador.");
    const response = await fetch(`${API_URL}/operaciones/retiros/proceso-activo/por-documento/${encodeURIComponent(documento)}`, {
      headers: construirHeaders(), cache: "no-store",
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.success !== true) {
      throw new Error(typeof data?.detail === "string" ? data.detail : "No fue posible verificar los retiros pendientes.");
    }
    if (!data.data) return false;
    if (id && String(data.data.IdRegistroPersonal) !== String(id)) throw new Error("El retiro encontrado no corresponde al trabajador seleccionado.");
    setProcesoPendiente(data.data);
    setMotivoCancelacion("");
    setConfirmarCancelacion(false);
    setErrorCancelacion("");
    return true;
  };

  const consultarProcesoPendiente = (trabajador) => consultarProcesoPorDocumento(
    obtenerIdentificacion(trabajador), obtenerIdRegistroPersonal(trabajador)
  );

  const revisarRetiroExistente = async (trabajador) => {
    if (consultandoPendiente || procesoPendiente || accionPendienteRef.current) return;
    setConsultandoPendiente(true);
    try {
      if (!(await consultarProcesoPendiente(trabajador))) {
        setMensaje("No existe un retiro activo gestionable desde Operaciones.");
        setTipoMensaje("warning");
      }
    } catch (error) {
      setMensaje(error.message);
      setTipoMensaje("error");
    } finally { setConsultandoPendiente(false); }
  };

  const cerrarAvisoPendiente = () => {
    if (accionPendienteRef.current) return;
    setProcesoPendiente(null);
    setConfirmarCancelacion(false);
    setMotivoCancelacion("");
    setErrorCancelacion("");
  };

  const seguirProcesoPendiente = () => {
    if (!procesoPendiente?.IdRetiroLaboral || procesoPendiente.SoloConsulta || accionPendienteRef.current) return;
    const proceso = procesoPendiente;
    cerrarAvisoPendiente();
    procesoContinuacionCargadoRef.current = false;
    navigate("/operaciones/retiros", { state: {
      modo: "CONTINUAR_PROCESO",
      IdRetiroLaboral: proceso.IdRetiroLaboral,
      IdRegistroPersonal: proceso.IdRegistroPersonal,
    }});
  };

  const cancelarProcesoPendiente = async () => {
    const id = procesoPendiente?.IdRetiroLaboral;
    const motivo = motivoCancelacion.trim();
    if (!id || procesoPendiente?.PuedeCancelar !== true || accionPendienteRef.current) return;
    if (!motivo || motivo.length > 5000) {
      setErrorCancelacion("Escribe un motivo de cancelación de 1 a 5000 caracteres.");
      return;
    }
    accionPendienteRef.current = true;
    setCancelandoProceso(true);
    setErrorCancelacion("");
    try {
      const response = await fetch(`${API_URL}/operaciones/retiros/proceso/${id}/cancelar`, {
        method: "POST",
        headers: { ...construirHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ MotivoCancelacion: motivo }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.EstadoCasoRRLL !== "CANCELADO" || String(data?.IdRetiroLaboral) !== String(id)) {
        throw new Error(typeof data?.detail === "string" ? data.detail : "No se pudo confirmar la cancelación. Verifica el estado antes de reintentar.");
      }
      limpiarGestionRetiro();
      setTrabajadores([]);
      setSearchApplied("");
      setBusquedaRealizada(false);
      setProcesoPendiente(null);
      setConfirmarCancelacion(false);
      setMotivoCancelacion("");
      setMensaje(`Retiro ${id} cancelado correctamente. El trabajador continúa contratado.`);
      setTipoMensaje("success");
    } catch (error) {
      setErrorCancelacion(error?.message || "No fue posible confirmar la cancelación.");
    } finally {
      accionPendienteRef.current = false;
      setCancelandoProceso(false);
    }
  };

  const handleBuscar = async () => {
    if (location.state?.modo === "CONTINUAR_PROCESO" || loadingSearch || consultandoPendiente || procesoPendiente || accionPendienteRef.current) return;
    const criterio = searchTerm.trim();

    setMensaje("");
    setTipoMensaje("info");
    setMensajeGestion("");
    setTipoMensajeGestion("info");
    setBusquedaRealizada(false);
    setSearchApplied("");
    setTrabajadores([]);
    setEmpresasPorTrabajador({});
    limpiarGestionRetiro();

    if (!criterio) {
      setMensaje(
        "Debes ingresar el nombre o número de identificación del trabajador."
      );
      setTipoMensaje("warning");
      return;
    }

    try {
      setLoadingSearch(true);

      if (/^\d+$/.test(criterio) && await consultarProcesoPorDocumento(criterio)) return;
      const lista = await consultarTrabajadores(criterio);

      setTrabajadores(lista);
      // Cargar la empresa en la tarjeta desde la propia búsqueda.
      // Los errores de esta consulta informativa no bloquean el retiro.
      const empresasConsultadas = await Promise.all(
        lista.filter((item) => esTrabajadorContratado(item)).map(async (item) => {
          const id = obtenerIdRegistroPersonal(item);
          if (!id) return null;
          try {
            return [String(id), await consultarEmpresaContratanteTrabajador(id)];
          } catch (error) {
            console.error(`Empresa contratante del trabajador ${id}:`, error);
            return [String(id), null];
          }
        })
      );
      setEmpresasPorTrabajador(Object.fromEntries(empresasConsultadas.filter(Boolean)));
      setSearchApplied(criterio);
      setBusquedaRealizada(true);

      const criterioNormalizado =
        normalizarTexto(criterio);

      const encontrados = lista.filter((trabajador) => {
        const nombre = normalizarTexto(
          obtenerNombreCompleto(trabajador)
        );

        const documento = normalizarTexto(
          obtenerIdentificacion(trabajador)
        );

        return (
          nombre.includes(criterioNormalizado) ||
          documento.includes(criterioNormalizado)
        );
      });

      if (encontrados.length === 0) {
        setMensaje(
          "No se encontró un trabajador con ese criterio."
        );
        setTipoMensaje("warning");
        return;
      }

      const coincidenciaExactaDocumento = encontrados.find(
        (trabajador) =>
          normalizarTexto(obtenerIdentificacion(trabajador)) ===
          criterioNormalizado
      );

      const coincidencia = coincidenciaExactaDocumento || (encontrados.length === 1 ? encontrados[0] : null);
      if (coincidencia) {
        if (!(await consultarProcesoPendiente(coincidencia))) seleccionarTrabajador(coincidencia);
      }
    } catch (error) {
      console.error(
        "Error consultando trabajadores:",
        error
      );

      setTrabajadores([]);
      setSearchApplied(criterio);
      setBusquedaRealizada(true);
      setMensaje(
        error?.message ||
          "No se pudo realizar la búsqueda del trabajador."
      );
      setTipoMensaje("error");
    } finally {
      setLoadingSearch(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleBuscar();
    }
  };

  const seleccionarTrabajador = (trabajador) => {
    if (!esTrabajadorContratado(trabajador)) {
      setMensaje(
        "El trabajador seleccionado no se encuentra contratado y no puede iniciar un retiro desde Operaciones."
      );
      setTipoMensaje("warning");
      return null;
    }

    const idRegistroPersonal =
      obtenerIdRegistroPersonal(trabajador);

    if (!idRegistroPersonal) {
      setMensaje(
        "No fue posible identificar el registro personal del trabajador."
      );
      setTipoMensaje("error");
      return null;
    }

    const trabajadorNormalizado = {
      ...trabajador,
      IdRegistroPersonal: idRegistroPersonal,
      NombreCompleto:
        obtenerNombreCompleto(trabajador),
      NumeroDocumento:
        obtenerIdentificacion(trabajador),
      Cargo: obtenerCargo(trabajador),
      Cliente: obtenerCliente(trabajador),
    };

    setTrabajadorSeleccionado(trabajadorNormalizado);
    setMensaje("");
    limpiarFormulario();

    return trabajadorNormalizado;
  };

  const abrirFormularioPazSalvo = async (trabajador = null) => {
    const trabajadorParaFormulario = trabajador
      ? seleccionarTrabajador(trabajador)
      : trabajadorSeleccionado;

    if (!trabajadorParaFormulario) {
      return;
    }

    if (consultandoPendiente || procesoPendiente || accionPendienteRef.current) return;
    setConsultandoPendiente(true);
    try {
      if (await consultarProcesoPendiente(trabajadorParaFormulario)) return;
    } catch (error) {
      setMensaje(error?.message || "No fue posible verificar el retiro pendiente.");
      setTipoMensaje("error");
      return;
    } finally {
      setConsultandoPendiente(false);
    }

    setFechaHoraApertura(new Date().toISOString());
    setFormulario({
      ...FORMULARIO_INICIAL,
      elaboradoPor: obtenerElaboradoPorInicial(),
      clienteNombre: trabajadorParaFormulario.Cliente || "",
    });
    setAdjuntos({
      ...ADJUNTOS_INICIALES,
    });
    setFormularioAbierto(true);
    setMensajeGestion("");
    setTipoMensajeGestion("info");

    try {
      setLoadingClientes(true);
      setLoadingElementosPazSalvo(true);

      const [
        listaClientes,
        clienteActual,
        nombreUsuarioActual,
        configuracionElementos,
      ] = await Promise.all([
        consultarClientes(),
        // Si la consulta informativa del cliente falla, no se pierde
        // la carga de los elementos ni la posibilidad de elegirlo manualmente.
        consultarClienteActualTrabajador(
          trabajadorParaFormulario.IdRegistroPersonal
        ).catch((error) => {
          if (String(error?.message || "").includes("sesión no está autorizada")) {
            throw error;
          }
          console.error("No fue posible precargar el cliente:", error);
          return null;
        }),
        consultarUsuarioActual(),
        consultarElementosPazSalvoTrabajador(
          trabajadorParaFormulario.IdRegistroPersonal
        ),
      ]);

      setClientes(listaClientes);

      const elementosConfigurados = Array.isArray(
        configuracionElementos?.Elementos
      )
        ? configuracionElementos.Elementos
        : [];

      const elementosReconocidos = elementosConfigurados
        .map((elemento) => {
          const codigo = normalizarCodigoElemento(
            elemento?.CodigoElemento
          );
          const configuracion = ELEMENTOS_PAZ_SALVO[codigo];

          if (!configuracion) {
            return null;
          }

          return {
            ...elemento,
            CodigoElemento: codigo,
            campo: configuracion.campo,
            label:
              String(elemento?.NombreElemento || "").trim() ||
              configuracion.label,
            opciones: configuracion.opciones,
          };
        })
        .filter(Boolean);

      // No ocultar silenciosamente elementos nuevos de la parametrización.
      // Para habilitar su captura y persistencia se debe ampliar el contrato
      // del backend; los campos existentes se mantienen intactos.
      setElementosNoReconocidos(
        elementosConfigurados.filter((elemento) =>
          !ELEMENTOS_PAZ_SALVO[normalizarCodigoElemento(elemento?.CodigoElemento)]
        )
      );

      // Solo lectura: compatible con una futura ampliación del endpoint actual.
      // No se simula una respuesta ni se envían datos que el backend aún no admite.
      const responsabilidadesRecibidas = configuracionElementos?.Responsabilidades;
      setResponsabilidadesPerfil(
        Array.isArray(responsabilidadesRecibidas) ? responsabilidadesRecibidas : []
      );
      setNombrePerfilPazSalvo(String(
        configuracionElementos?.NombrePerfilPazSalvo ||
        configuracionElementos?.PerfilPazSalvo?.NombrePerfil ||
        ""
      ).trim());

      // El endpoint de QA ya entrega validaciones transversales y por perfil.
      // Se muestran todas; la persistencia individual requiere contrato backend.
      setCodigoPerfilPazSalvo(String(configuracionElementos?.CodigoPerfilPazSalvo || "").trim().toUpperCase());
      setValidacionesPerfil(Array.isArray(configuracionElementos?.ValidacionesPerfil)
        ? configuracionElementos.ValidacionesPerfil : []);
      setRespuestasValidaciones({});
      setElementosPerfil(Array.isArray(configuracionElementos?.ElementosPerfil)
        ? configuracionElementos.ElementosPerfil : []);
      setRespuestasElementosPerfil({});
      setElementosPerfilModificados(false);
      setElementosPazSalvo(elementosReconocidos);
      setOrigenConfiguracionElementos(
        String(configuracionElementos?.OrigenConfiguracion || "")
      );
      setTipoClasificacionElementos(
        String(configuracionElementos?.TipoClasificacion || "")
      );

      setFormulario((actual) => {
        const siguiente = {
          ...actual,
        };

        CAMPOS_ELEMENTOS_PAZ_SALVO.forEach((campo) => {
          siguiente[campo] = "NO APLICA";
        });

        elementosReconocidos.forEach((elemento) => {
          siguiente[elemento.campo] = "";
        });

        return siguiente;
      });

      setFormulario((actual) => ({
        ...actual,
        elaboradoPor:
          nombreUsuarioActual ||
          obtenerNombreUsuarioActual() ||
          "",
      }));

      // Precarga el cliente real si el backend o el listado lo identifica.
      // El usuario conserva la posibilidad de escribir y elegir otro cliente.
      const clientePrecargado = resolverClientePrecargado(
        listaClientes,
        clienteActual,
        trabajadorParaFormulario
      );

      setFormulario((actual) => ({
        ...actual,
        idCliente: clientePrecargado?.IdCliente
          ? String(clientePrecargado.IdCliente)
          : "",
        clienteNombre:
          clientePrecargado?.NombreCliente ||
          clienteActual?.NombreCliente ||
          trabajadorParaFormulario.Cliente ||
          "",
      }));
      setClienteListaAbierta(false);

      if (!clientePrecargado) {
        setMensajeGestion(
          "No fue posible identificar automáticamente un cliente válido. Búscalo y selecciónalo en la lista antes de continuar."
        );
        setTipoMensajeGestion("warning");
      }
    } catch (error) {
      console.error(
        "Error cargando información de clientes:",
        error
      );

      setClientes([]);
      setMensajeGestion(
        error?.message ||
          "No fue posible cargar el catálogo de clientes."
      );
      setTipoMensajeGestion("error");
    } finally {
      setLoadingClientes(false);
      setLoadingElementosPazSalvo(false);
    }

    window.setTimeout(() => {
      document
        .getElementById("formulario-paz-salvo")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 50);
  };

  const actualizarCampo = (campo, valor) => {
    setFormulario((actual) => ({
      ...actual,
      [campo]: valor, // Permitir edición parcial del input date; validar al guardar.
    }));

    if (campo === "idMotivoRetiro" && String(valor) !== "1") {
      setCartaRetiroRQ([]);
    }

    setMensajeGestion("");
    setTipoMensajeGestion("info");
  };

  const agregarAdjuntos = (
    campo,
    archivos,
    multiple = false
  ) => {
    if (!archivos.length) {
      return;
    }

    const limiteBytes = 10 * 1024 * 1024;

    const archivosValidos = archivos.filter(
      (archivo) => archivo.size <= limiteBytes
    );

    if (archivosValidos.length !== archivos.length) {
      setMensajeGestion(
        "Uno o más archivos superan el tamaño máximo permitido de 10 MB por archivo."
      );
      setTipoMensajeGestion("warning");
    }

    setAdjuntos((actual) => ({
      ...actual,
      [campo]: multiple
        ? [...actual[campo], ...archivosValidos]
        : archivosValidos.slice(0, 1),
    }));
  };

  const eliminarAdjunto = (campo, index) => {
    setAdjuntos((actual) => ({
      ...actual,
      [campo]: actual[campo].filter(
        (_, posicion) => posicion !== index
      ),
    }));
  };

  const validarFormulario = () => {
    const requeridos = [
      ["elaboradoPor", "Elaborado por"],
      ["idCliente", "Cliente"],
      ["idMotivoRetiro", "Motivo de retiro"],
      [
        "descripcionMotivoRetiro",
        "Descripción del motivo de retiro",
      ],
      ["ultimoDiaLaborado", "Último día laborado"],
    ];

    const faltantes = requeridos
      .filter(([campo]) => !String(formulario[campo] || "").trim())
      .map(([, etiqueta]) => etiqueta);

    // Validar la fecha civil real antes de enviar al backend.
    if (formulario.ultimoDiaLaborado && !normalizarFechaLaboral(formulario.ultimoDiaLaborado)) {
      faltantes.push("Último día laborado: fecha inválida");
    }

    const novedad = respuestasValidaciones.DESCUENTOS || {};
    if (novedad.Estado === "CON NOVEDAD" && !String(novedad.Observacion || "").trim()) {
      faltantes.push("Descripción de novedades, faltantes o descuentos");
    }
    // El descuento de nómina es común a todos los perfiles y no depende
    // de la validación DESCUENTOS del perfil operativo básico.
    if (!String(formulario.aplicaDescuento || "").trim()) {
      faltantes.push("¿Aplica descuento de nómina?");
    }

    elementosPerfil.forEach((item) => {
      const id = Number(item.IdPerfilElementoPazSalvoOperaciones);
      const r = respuestasElementosPerfil[id] || {};
      if (r.Estado === "PENDIENTE" && !String(r.Observacion || "").trim()) {
        faltantes.push(`Observación obligatoria: ${item.NombreElemento || item.CodigoElemento}`);
      }
    });
    validacionesPerfil.forEach((item) => {
      const r = respuestasValidaciones[String(item.CodigoElemento)] || {};
      if (["OPERATIVO_TECNICO", "ADMINISTRATIVO_CAMPO", "SUPERVISION_LIDERAZGO", "SERVICIOS_ESPECIALES", "TRABAJO_ALTURAS"].includes(codigoPerfilPazSalvo) && r.Estado && !String(r.Observacion || "").trim()) {
        faltantes.push(`Detalle obligatorio: ${item.NombreElemento || item.CodigoElemento}`);
      }
      if (r.Estado === "PENDIENTE" && !String(r.Observacion || "").trim()) {
        faltantes.push(`Observación obligatoria: ${item.NombreElemento || item.CodigoElemento}`);
      }
    });

    if (
      formulario.clienteNombre &&
      !formulario.idCliente
    ) {
      faltantes.push(
        "Seleccionar un cliente válido de la lista"
      );
    }

    if (
      !["ABIERTO", "CERRADO"].includes(
        String(formulario.estadoPazSalvo || "").trim().toUpperCase()
      )
    ) {
      faltantes.push("Estado del paz y salvo");
    }

    return faltantes;
  };

  const enviarPazSalvo = async (estadoForzado = null) => {
    const estadoPazSalvoDestino = String(
      typeof estadoForzado === "string"
        ? estadoForzado
        : formulario.estadoPazSalvo || ""
    )
      .trim()
      .toUpperCase();

    const faltantes = validarFormulario();

    if (faltantes.length > 0) {
      setMensajeGestion(
        `Falta completar: ${faltantes.join(", ")}.`
      );
      setTipoMensajeGestion("warning");
      return;
    }

    if (!trabajadorSeleccionado?.IdRegistroPersonal) {
      setMensajeGestion(
        "No fue posible identificar el trabajador seleccionado."
      );
      setTipoMensajeGestion("error");
      return;
    }

    if (!fechaHoraApertura) {
      setMensajeGestion(
        "No fue posible determinar la fecha y hora de apertura del paz y salvo."
      );
      setTipoMensajeGestion("error");
      return;
    }

    try {
      validarDetallesTecnicos();
    } catch (error) {
      setMensajeGestion(error.message);
      setTipoMensajeGestion("error");
      return;
    }

    // Todos los bloques se guardan junto al Paz y Salvo, en un solo envío.
    const bloquesPerfil = {
      ElementosPerfil: elementosPerfil.map((item) => {
        const id = Number(item.IdPerfilElementoPazSalvoOperaciones || item.IdConfiguracionElemento);
        const r = respuestasElementosPerfil[id] || {};
        return id > 0 && r.Estado ? {
          IdPerfilElementoPazSalvoOperaciones: id,
          Estado: r.Estado,
          Observacion: String(r.Observacion || "").trim() || null,
        } : null;
      }).filter(Boolean),
      Validaciones: validacionesPerfil.map((item) => {
        const codigo = String(item.CodigoElemento || "").trim();
        const r = respuestasValidaciones[codigo] || {};
        return codigo && r.Estado ? {
          CodigoElemento: codigo,
          Estado: r.Estado,
          Observacion: String(r.Observacion || "").trim() || null,
        } : null;
      }).filter(Boolean),
      Responsabilidades: responsabilidadesPerfil.map((item) => {
        const id = Number(item.IdResponsabilidadPazSalvoOperaciones);
        const r = respuestasResponsabilidades[id] || {};
        return id > 0 ? {
          IdResponsabilidadPazSalvoOperaciones: id,
          EstadoEntrega: r.EstadoEntrega || null,
          Observacion: String(r.Observacion || "").trim() || null,
        } : null;
      }).filter(Boolean),
    };
    // Responsabilidades son opcionales: no guardar el bloque si ninguna fue diligenciada.
    if (!bloquesPerfil.Responsabilidades.some((r) => r.EstadoEntrega)) {
      bloquesPerfil.Responsabilidades = [];
    }

    if ((retiroGuardado?.ModoContinuacion || location.state?.modo === "CONTINUAR_PROCESO") &&
        (!retiroGuardado?.ModoContinuacion || !retiroGuardado?.IdRetiroLaboral ||
         !retiroGuardado?.IdPazYSalvo || !retiroGuardado?.IdPazYSalvoDetalle)) {
      setMensajeGestion("No se recuperaron los identificadores del retiro existente. No se creará otro retiro.");
      setTipoMensajeGestion("error");
      return;
    }

    const esContinuacion = Boolean(
      retiroGuardado?.ModoContinuacion &&
        retiroGuardado?.IdRetiroLaboral &&
        retiroGuardado?.IdPazYSalvo &&
        retiroGuardado?.IdPazYSalvoDetalle
    );

    try {
      setEnviandoPazSalvo(true);
      setMensajeGestion("");
      setTipoMensajeGestion("info");

      const formData = new FormData();
      formData.append("BloquesPerfilJSON", JSON.stringify(bloquesPerfil));

      if (esContinuacion) {
        // ============================================================
        // PROCESO EXISTENTE
        // Se envían los identificadores exactos recuperados del backend.
        // El PUT actualiza esos mismos registros; no crea otro retiro.
        // ============================================================
        formData.append(
          "IdPazYSalvo",
          String(retiroGuardado.IdPazYSalvo)
        );
        formData.append(
          "IdPazYSalvoDetalle",
          String(retiroGuardado.IdPazYSalvoDetalle)
        );
      } else {
        // ============================================================
        // PROCESO NUEVO
        // El POST /guardar conserva el comportamiento original.
        // ============================================================
        formData.append(
          "IdRegistroPersonal",
          String(trabajadorSeleccionado.IdRegistroPersonal)
        );
      }

      formData.append(
        "IdCliente",
        String(formulario.idCliente)
      );
      formData.append(
        "IdMotivoRetiro",
        String(formulario.idMotivoRetiro)
      );
      formData.append(
        "FechaUltimoDiaLaborado",
        normalizarFechaLaboral(formulario.ultimoDiaLaborado)
      );
      formData.append(
        "UsuarioActualizacion",
        obtenerNombreUsuarioActual() || "operaciones"
      );
      formData.append(
        "Observacion",
        esContinuacion
          ? "Paz y Salvo actualizado desde el módulo de Operaciones."
          : "Retiro guardado desde el módulo de Operaciones."
      );

      formData.append(
        "FechaHoraInicioDiligenciamiento",
        fechaHoraApertura
      );
      formData.append(
        "ElaboradoPor",
        formulario.elaboradoPor.trim()
      );
      formData.append(
        "DescripcionMotivoRetiro",
        formulario.descripcionMotivoRetiro.trim()
      );

      formData.append(
        "AplicaDescuento",
        formulario.aplicaDescuento
      );

      if (formulario.aplicaDescuento === "SI" && String(formulario.valorDescuento || "").trim()) {
        formData.append(
          "ValorDescuento",
          String(formulario.valorDescuento).trim()
        );
      }

      const observacionNovedad = String(formulario.novedadesNomina || "").trim();
      if (observacionNovedad) {
        formData.append("NovedadesNomina", observacionNovedad);
      }

      if (
        String(
          formulario.usuariosClavesDispositivos || ""
        ).trim()
      ) {
        formData.append(
          "UsuariosClavesDispositivos",
          formulario.usuariosClavesDispositivos.trim()
        );
      }

      // Compatibilidad temporal con el backend actual.
      // El correo ya no se solicita ni se muestra en Operaciones.
      formData.append("CorreoSupervisora", "NO_APLICA");
      formData.append(
        "EstadoPazYSalvo",
        estadoPazSalvoDestino
      );

      // ============================================================
      // EVIDENCIAS NUEVAS DE OPERACIONES
      // En continuación solo se envían archivos seleccionados en esta
      // sesión. Las evidencias existentes permanecen almacenadas.
      // ============================================================
      adjuntos.novedadesNomina.forEach((archivoAdjunto) => {
        formData.append(
          "novedadesNominaArchivo",
          archivoAdjunto
        );
      });

      if (adjuntos.formatoDescuentoVacunas.length > 0) {
        formData.append(
          "formatoDescuentoVacunasArchivo",
          adjuntos.formatoDescuentoVacunas[0]
        );
      }

      if (adjuntos.fotoCarnetAcceso.length > 0) {
        formData.append(
          "fotoCarnetAccesoArchivo",
          adjuntos.fotoCarnetAcceso[0]
        );
      }

      if (adjuntos.fotoListadoHerramientas.length > 0) {
        formData.append(
          "fotoListadoHerramientasArchivo",
          adjuntos.fotoListadoHerramientas[0]
        );
      }

      if (adjuntos.fotoPlanillaNomina.length > 0) {
        formData.append(
          "fotoPlanillaNominaArchivo",
          adjuntos.fotoPlanillaNomina[0]
        );
      }

      // Control preventivo QA: nunca enviar una fecha distinta a la visible.
      // FechaUltimoDiaLaborado es DATE (fecha civil), no timestamp.
      const fechaVisible = document.getElementById("ultimoDiaLaborado")?.value || "";
      const fechaEstado = normalizarFechaLaboral(formulario.ultimoDiaLaborado);
      const fechaEnviada = String(formData.get("FechaUltimoDiaLaborado") || "");
      if (!fechaVisible || !fechaEstado ||
          fechaVisible !== fechaEstado || fechaEnviada !== fechaEstado) {
        throw new Error(
          "La fecha del último día laborado no coincide con la fecha preparada para guardar. " +
          "Vuelve a seleccionar la fecha en el calendario antes de continuar."
        );
      }

      const url = esContinuacion
        ? `${API_URL}/operaciones/retiros/proceso/${retiroGuardado.IdRetiroLaboral}/paz-salvo`
        : `${API_URL}/operaciones/retiros/guardar`;

      const response = await fetch(url, {
        method: esContinuacion ? "PUT" : "POST",
        headers: construirHeaders(),
        body: formData,
      });

      let data = null;

      try {
        data = await response.json();
      } catch (error) {
        data = null;
      }

      if (response.status === 401) {
        throw new Error(
          "La sesión no está autorizada o venció. Cierra sesión e ingresa nuevamente."
        );
      }

      if (!response.ok) {
        const detalle =
          data?.detail ||
          data?.message ||
          `No fue posible guardar el Paz y Salvo. Código HTTP: ${response.status}.`;

        throw new Error(
          typeof detalle === "string"
            ? detalle
            : JSON.stringify(detalle)
        );
      }

      const datosGuardados = data?.data || {};

      if (
        !datosGuardados?.IdRetiroLaboral ||
        !datosGuardados?.IdPazYSalvo
      ) {
        throw new Error(
          "El backend guardó el caso, pero no devolvió los identificadores necesarios."
        );
      }

      setElementosPerfilModificados(false);
      setValidacionesModificadas(false);

      if (esContinuacion) {
        // Conservamos explícitamente los identificadores originales.
        setRetiroGuardado((actual) => ({
          ...actual,
          ...datosGuardados,
          IdRetiroLaboral: actual.IdRetiroLaboral,
          IdPazYSalvo: actual.IdPazYSalvo,
          IdPazYSalvoDetalle: actual.IdPazYSalvoDetalle,
          ModoContinuacion: true,
          PendienteEnvioRRLL: true,
        }));

        setRqGuardado((actual) => {
          if (!actual) {
            return actual;
          }

          return {
            ...actual,
            IdRQOperaciones:
              datosGuardados?.IdRQOperaciones ??
              actual.IdRQOperaciones,
            EstadoRQ:
              datosGuardados?.EstadoRQ ||
              actual.EstadoRQ,
            EnviadoRRLL: false,
          };
        });

        setFormulario((actual) => ({
          ...actual,
          estadoPazSalvo:
            datosGuardados?.EstadoPazYSalvo ||
            actual.estadoPazSalvo,
        }));

        // Los nuevos archivos ya quedaron almacenados en servidor.
        // Limpiamos únicamente la selección local del navegador.
        setAdjuntos({
          ...ADJUNTOS_INICIALES,
        });

        // Refrescamos solo la lista visual de evidencias ya guardadas.
        await refrescarEvidenciasExistentes(retiroGuardado.IdRetiroLaboral);

        const requiereReemplazoGuardado =
          rqGuardado?.RequiereReemplazo === true ||
          String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true";

        // Si ya se confirmó que NO requiere reemplazo, al cerrar el Paz y Salvo
        // el retiro pasa directamente a RRLL. Este caso nunca va a Selección.
        if (
          estadoPazSalvoDestino === "CERRADO" &&
          rqGuardado &&
          !requiereReemplazoGuardado
        ) {
          const responseEnvioRRLL = await fetch(
            `${API_URL}/operaciones/retiros/rq/retiro/${retiroGuardado.IdRetiroLaboral}/enviar-rrll`,
            {
              method: "POST",
              headers: construirHeaders(),
            }
          );

          const dataEnvioRRLL = await responseEnvioRRLL
            .json()
            .catch(() => null);

          if (!responseEnvioRRLL.ok) {
            const detalleEnvio =
              dataEnvioRRLL?.detail ||
              dataEnvioRRLL?.message ||
              `El Paz y Salvo quedó CERRADO, pero no fue posible enviar el retiro a RRLL. Código HTTP: ${responseEnvioRRLL.status}.`;

            throw new Error(
              typeof detalleEnvio === "string"
                ? detalleEnvio
                : JSON.stringify(detalleEnvio)
            );
          }

          setRqGuardado((actual) => ({
            ...(actual || {}),
            ...(dataEnvioRRLL?.data || {}),
            RequiereReemplazo: false,
            EstadoRQ: "ENVIADO_RRLL",
            EnviadoRRLL: true,
            EnviadoSeleccion: false,
          }));

          setRetiroGuardado((actual) => ({
            ...actual,
            EstadoPazYSalvo: "CERRADO",
            EstadoCasoRRLL: "ABIERTO",
            PendienteEnvioRRLL: false,
            EnviadoRRLL: true,
          }));

          setMensajeGestion(
            "El Paz y Salvo quedó CERRADO y, como se confirmó que NO requiere reemplazo, el retiro fue enviado automáticamente a Relaciones Laborales. No fue enviado a Selección."
          );
        } else {
          setMensajeGestion(
            estadoPazSalvoDestino === "CERRADO"
              ? "El mismo Paz y Salvo fue actualizado y quedó CERRADO. La RQ existente quedó lista para continuar con el envío correspondiente."
              : "El mismo Paz y Salvo fue actualizado y continúa ABIERTO. El retiro permanece pendiente en Operaciones."
          );
        }
      } else {
        setRetiroGuardado(datosGuardados);
        setRqGuardado(null);

        setMensajeGestion(
          estadoPazSalvoDestino === "CERRADO"
            ? "El Paz y Salvo quedó guardado y cerrado en Operaciones. Ahora diligencia y guarda el RQ para habilitar el envío a Relaciones Laborales."
            : "El Paz y Salvo quedó guardado en estado ABIERTO y permanece pendiente en Operaciones. Diligencia y guarda el RQ; todavía no será enviado a Relaciones Laborales."
        );
      }

      setTipoMensajeGestion("success");

      window.setTimeout(() => {
        const destino = esContinuacion
          ? document.getElementById("resumen-rq-continuacion")
          : document.getElementById("formulario-rq-operaciones");

        destino?.scrollIntoView({
          behavior: "smooth",
          block: esContinuacion ? "center" : "start",
        });
      }, 160);
    } catch (error) {
      console.error(
        "Error guardando paz y salvo en Operaciones:",
        error
      );

      setMensajeGestion(
        error?.message ||
          "No fue posible guardar el retiro en Operaciones."
      );
      setTipoMensajeGestion("error");
    } finally {
      setEnviandoPazSalvo(false);
    }
  };

  const actualizarCampoRQ = (campo, valor) => {
    setFormularioRQ((actual) => {
      const siguiente = {
        ...actual,
        [campo]: ["observacion", "observacionCliente", "ciudad"].includes(campo)
          ? mayusculasRQ(valor)
          : valor,
      };

      if (campo === "idCiudad") {
        siguiente.ciudad = "";
      }

      if (campo === "requiereReemplazo" && valor !== "SI") {
        siguiente.idPerfilRQ = "";
        siguiente.idCiudad = "";
        siguiente.ciudad = "";
        siguiente.observacionCliente = "";
      }

      return siguiente;
    });

    setMensajeGestion("");
    setTipoMensajeGestion("info");
    setRqGuardado(null);
  };

  const consultarPerfilesRQ = async (idRetiroLaboral) => {
    if (!idRetiroLaboral) return [];
    const numeroConsulta = ++consultaPerfilesRQRef.current;
    setLoadingPerfilesRQ(true);
    setPerfilesRQ([]);
    setContextoPerfilesRQ(null);
    setMotivosVacanteRQ([]);
    setCiudadesRQ([]);
    setErrorPerfilesRQ("");

    try {
      const response = await fetch(
        `${API_URL}/operaciones/retiros/rq/perfiles?id_retiro_laboral=${encodeURIComponent(idRetiroLaboral)}`,
        { method: "GET", headers: construirHeaders(), cache: "no-store" }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.detail ||
            `No fue posible consultar los perfiles RQ. Código HTTP: ${response.status}.`
        );
      }
      if (!Array.isArray(data?.data) || !Object.prototype.hasOwnProperty.call(data, "IdCargo") || !data?.Precarga) {
        throw new Error("No se recibió la precarga del trabajador. Verifica que el backend esté actualizado.");
      }

      const catalogosResponse = await fetch(
        `${API_URL}/operaciones/retiros/rq/personal-nuevo/catalogos`,
        { method: "GET", headers: construirHeaders() }
      );
      const catalogosData = await catalogosResponse.json().catch(() => null);
      if (!catalogosResponse.ok || !Array.isArray(catalogosData?.data?.Ciudades) || !Array.isArray(catalogosData?.data?.MotivosVacante)) {
        throw new Error(catalogosData?.detail || "No fue posible consultar ciudades y motivos de vacante.");
      }
      // Evita reutilizar el catálogo de otro trabajador/retiro.
      if (numeroConsulta !== consultaPerfilesRQRef.current) return [];
      const lista = data.data;
      setPerfilesRQ(lista);
      setContextoPerfilesRQ({
        IdRetiroLaboral: String(idRetiroLaboral),
        IdCargo: data.IdCargo,
        NombreCargo: data.NombreCargo,
        Precarga: data.Precarga,
      });
      setCiudadesRQ(catalogosData.data.Ciudades);
      setMotivosVacanteRQ(catalogosData.data.MotivosVacante);
      return lista;
    } catch (error) {
      if (numeroConsulta === consultaPerfilesRQRef.current) {
        setPerfilesRQ([]);
        setContextoPerfilesRQ(null);
        setErrorPerfilesRQ(error?.message || "No fue posible cargar el catálogo de perfiles RQ.");
        setMensajeGestion(error?.message || "No fue posible cargar el catálogo de perfiles RQ.");
        setTipoMensajeGestion("error");
      }
      return [];
    } finally {
      if (numeroConsulta === consultaPerfilesRQRef.current) setLoadingPerfilesRQ(false);
    }
  };

  const cargarProcesoPendienteExistente = async () => {
    const estadoNavegacion = location?.state || {};

    if (
      estadoNavegacion?.modo !== "CONTINUAR_PROCESO" ||
      procesoContinuacionCargadoRef.current
    ) {
      return;
    }

    const procesoRecibido = estadoNavegacion?.procesoContinuar || null;
    const idRetiroLaboral =
      procesoRecibido?.Retiro?.IdRetiroLaboral ||
      estadoNavegacion?.IdRetiroLaboral ||
      null;

    if (!idRetiroLaboral) {
      setMensaje(
        "No fue posible identificar el proceso pendiente que se desea continuar."
      );
      setTipoMensaje("error");
      return;
    }

    procesoContinuacionCargadoRef.current = true;

    try {
      setLoadingSearch(true);
      setLoadingClientes(true);
      setLoadingElementosPazSalvo(true);
      setMensaje("");
      setMensajeGestion("");
      setTipoMensajeGestion("info");

      setFormularioAbierto(false);
      // Siempre recuperamos el proceso directamente del backend.
      // El objeto recibido desde "Procesos abiertos" puede ser un resumen
      // y no necesariamente contiene el estado más reciente del proceso.
      const responseProceso = await fetch(
        `${API_URL}/operaciones/retiros/proceso/${idRetiroLaboral}/continuar`,
        {
          method: "GET",
          headers: construirHeaders(),
        }
      );

      const dataProceso = await responseProceso.json().catch(() => null);

      if (!responseProceso.ok) {
        throw new Error(
          dataProceso?.detail ||
            dataProceso?.message ||
            `No fue posible recuperar el proceso pendiente. Código HTTP: ${responseProceso.status}.`
        );
      }

      const proceso = dataProceso?.data || null;

      if (
        !proceso?.Retiro?.IdRetiroLaboral ||
        !proceso?.Trabajador?.IdRegistroPersonal ||
        !proceso?.PazYSalvo?.IdPazYSalvo ||
        !proceso?.PazYSalvo?.IdPazYSalvoDetalle ||
        String(proceso.Retiro.IdRetiroLaboral) !== String(idRetiroLaboral)
      ) {
        throw new Error(
          "El proceso pendiente no contiene la información necesaria para continuar."
        );
      }

      const trabajadorBackend = proceso.Trabajador;
      const pazYSalvo = proceso.PazYSalvo;
      const retiro = proceso.Retiro;

      const trabajadorNormalizado = {
        ...trabajadorBackend,
        IdRegistroPersonal: trabajadorBackend.IdRegistroPersonal,
        NombreCompleto: trabajadorBackend.NombreCompleto || "",
        NumeroDocumento: trabajadorBackend.NumeroIdentificacion || "",
        NumeroIdentificacion: trabajadorBackend.NumeroIdentificacion || "",
        Cargo: trabajadorBackend.NombreCargo || "Cargo no asignado",
        Cliente: trabajadorBackend.NombreCliente || "",
        IdEstadoProceso: trabajadorBackend.IdEstadoProceso,
      };

      // Al continuar un retiro se usa la empresa de su propia vinculación.
      // Reemplazar el mapa evita conservar datos de una búsqueda anterior.
      setEmpresasPorTrabajador({
        [String(trabajadorBackend.IdRegistroPersonal)]: {
          IdVinculacionLaboral: trabajadorBackend.IdVinculacionLaboral ?? null,
          IdEmpresaContratante: trabajadorBackend.IdEmpresaContratante ?? null,
          CodigoEmpresaContratante: trabajadorBackend.CodigoEmpresaContratante ?? null,
          NombreEmpresaContratante: trabajadorBackend.NombreEmpresaContratante ?? null,
        },
      });
      setTrabajadorSeleccionado(trabajadorNormalizado);
      setTrabajadores([trabajadorNormalizado]);
      setSearchTerm(trabajadorBackend.NumeroIdentificacion || "");
      setSearchApplied(trabajadorBackend.NumeroIdentificacion || "");
      setBusquedaRealizada(true);

      setFechaHoraApertura(
        pazYSalvo.FechaHoraInicioDiligenciamiento ||
          pazYSalvo.FechaCreacionDetalle ||
          pazYSalvo.FechaCreacion ||
          new Date().toISOString()
      );

      const [
        listaClientes,
        configuracionElementos,
      ] = await Promise.all([
        consultarClientes(),
        consultarElementosPazSalvoTrabajador(
          trabajadorBackend.IdRegistroPersonal
        ),
        consultarPerfilesRQ(retiro.IdRetiroLaboral),
      ]);

      setClientes(listaClientes);

      const elementosConfigurados = Array.isArray(
        configuracionElementos?.Elementos
      )
        ? configuracionElementos.Elementos
        : [];

      const elementosReconocidos = elementosConfigurados
        .map((elemento) => {
          const codigo = normalizarCodigoElemento(
            elemento?.CodigoElemento
          );
          const configuracion = ELEMENTOS_PAZ_SALVO[codigo];

          if (!configuracion) {
            return null;
          }

          return {
            ...elemento,
            CodigoElemento: codigo,
            campo: configuracion.campo,
            label:
              String(elemento?.NombreElemento || "").trim() ||
              configuracion.label,
            opciones: configuracion.opciones,
          };
        })
        .filter(Boolean);

      // El endpoint de QA ya entrega validaciones transversales y por perfil.
      // Se muestran todas; la persistencia individual requiere contrato backend.
      setCodigoPerfilPazSalvo(String(configuracionElementos?.CodigoPerfilPazSalvo || "").trim().toUpperCase());
      setValidacionesPerfil(Array.isArray(configuracionElementos?.ValidacionesPerfil)
        ? configuracionElementos.ValidacionesPerfil : []);
      setRespuestasValidaciones({});
      setElementosPerfil(Array.isArray(configuracionElementos?.ElementosPerfil)
        ? configuracionElementos.ElementosPerfil : []);
      setRespuestasElementosPerfil({});
      setElementosPerfilModificados(false);
      setElementosPazSalvo(elementosReconocidos);
      setOrigenConfiguracionElementos(
        String(configuracionElementos?.OrigenConfiguracion || "")
      );
      setTipoClasificacionElementos(
        String(configuracionElementos?.TipoClasificacion || "")
      );

      // En una continuacion, mostrar el nombre correspondiente al IdCliente
      // que ya esta guardado en RetiroLaboral, aunque el resumen no lo traiga.
      const clienteRetiroGuardado = buscarClientePorId(
        listaClientes,
        retiro.IdCliente
      );

      const formularioExistente = {
        ...FORMULARIO_INICIAL,
        elaboradoPor:
          pazYSalvo.ElaboradoPor ||
          obtenerNombreUsuarioActual() ||
          "",
        idCliente:
          retiro.IdCliente !== null &&
          retiro.IdCliente !== undefined
            ? String(retiro.IdCliente)
            : "",
        clienteNombre:
          clienteRetiroGuardado?.NombreCliente ||
          trabajadorBackend.NombreCliente ||
          "",
        idMotivoRetiro:
          retiro.IdMotivoRetiro !== null &&
          retiro.IdMotivoRetiro !== undefined
            ? String(retiro.IdMotivoRetiro)
            : "",
        descripcionMotivoRetiro:
          pazYSalvo.DescripcionMotivoRetiro || "",
        locker: pazYSalvo.Locker || "",
        llaves: pazYSalvo.Llaves || "",
        entregaHerramientas:
          pazYSalvo.EntregaHerramientas || "",
        tarjetaControlAcceso:
          pazYSalvo.TarjetaControlAcceso || "",
        entregaGuantes:
          pazYSalvo.EntregaGuantes || "",
        entregaMonogafas:
          pazYSalvo.EntregaMonogafas || "",
        entregaPeto:
          pazYSalvo.EntregaPeto || "",
        observacionesEntrega:
          pazYSalvo.ObservacionesEntrega || "",
        aplicaDescuento:
          pazYSalvo.AplicaDescuento || "",
        valorDescuento:
          pazYSalvo.ValorDescuento !== null &&
          pazYSalvo.ValorDescuento !== undefined
            ? String(pazYSalvo.ValorDescuento)
            : "",
        novedadesNomina:
          pazYSalvo.NovedadesNomina || "",
        ultimoDiaLaborado:
          normalizarFechaLaboral(pazYSalvo.FechaUltimoDiaLaborado),
        pendienteEntregaUniforme:
          pazYSalvo.PendienteEntregaUniforme || "",
        uniformePatogeno:
          pazYSalvo.UniformePatogeno || "",
        botas: pazYSalvo.Botas || "",
        zapatos: pazYSalvo.Zapatos || "",
        chaqueta: pazYSalvo.Chaqueta || "",
        carnetAlpArl:
          pazYSalvo.CarnetAlpArl || "",
        pendientePagoVacunas:
          pazYSalvo.PendientePagoVacunas || "",
        usuariosClavesDispositivos:
          pazYSalvo.UsuariosClavesDispositivos || "",
        estadoPazSalvo: String(pazYSalvo.EstadoPazYSalvo || "").trim().toUpperCase(),
      };

      setFormulario(formularioExistente);

      // Los archivos existentes ya están almacenados en servidor.
      // Se muestran como evidencias existentes, pero nunca se convierten
      // en File del navegador ni se reenvían al guardar avance.
      setEvidenciasExistentes(
        Array.isArray(proceso?.Evidencias) ? proceso.Evidencias : []
      );
      setAdjuntos({
        ...ADJUNTOS_INICIALES,
      });

      try {
        await consultarValidacionesGuardadas(pazYSalvo.IdPazYSalvo);
      } catch (error) {
        // La advertencia queda visible junto a las validaciones; no ocultar el resto del proceso.
        console.error("No se pudieron recuperar las validaciones:", error);
        throw error;
      }

      try {
        await consultarElementosPerfilGuardados(pazYSalvo.IdPazYSalvo);
      } catch (error) {
        console.error("No se pudieron recuperar los elementos del perfil:", error);
        throw error;
      }

      try {
        await consultarRespuestasResponsabilidades(pazYSalvo.IdPazYSalvo);
      } catch (error) {
        throw error;
      }

      setRetiroGuardado({
        IdRetiroLaboral: retiro.IdRetiroLaboral,
        IdPazYSalvo: pazYSalvo.IdPazYSalvo,
        IdPazYSalvoDetalle: pazYSalvo.IdPazYSalvoDetalle || null,
        EstadoCasoRRLL: retiro.EstadoCasoRRLL,
        EstadoPazYSalvo: pazYSalvo.EstadoPazYSalvo,
        PendienteEnvioRRLL: true,
        ModoContinuacion: true,
      });

      // Recuperamos el RQ ya existente. Nunca se crea uno nuevo al abrir la vista.
      const responseRQ = await fetch(
        `${API_URL}/operaciones/retiros/rq/retiro/${retiro.IdRetiroLaboral}`,
        {
          method: "GET",
          headers: construirHeaders(),
        }
      );

      const dataRQ = await responseRQ.json().catch(() => null);

      if (!responseRQ.ok && responseRQ.status !== 404) {
        throw new Error(
          dataRQ?.detail ||
            dataRQ?.message ||
            `No fue posible recuperar el RQ existente. Código HTTP: ${responseRQ.status}.`
        );
      }

      const rq = responseRQ.ok ? dataRQ?.data || null : null;

      if (rq) {
        setRqGuardado(rq);

        setFormularioRQ({
          ...RQ_INICIAL,
          observacion: mayusculasRQ(rq.Observacion),
          requiereReemplazo:
            rq.RequiereReemplazo === true ||
            String(rq.RequiereReemplazo).toLowerCase() === "true"
              ? "SI"
              : "NO",
          idPerfilRQ:
            rq.IdPerfilRQ !== null &&
            rq.IdPerfilRQ !== undefined
              ? String(rq.IdPerfilRQ)
              : "",
          idCiudad: rq.IdCiudad != null ? String(rq.IdCiudad) : (rq.Ciudad ? "OTRA" : ""),
          ciudad: mayusculasRQ(rq.Ciudad),
          motivoVacante: mayusculasRQ(rq.MotivoVacante),
          idMotivoVacanteRQ: rq.IdMotivoVacanteRQ != null ? String(rq.IdMotivoVacanteRQ) : "",
          observacionCliente: mayusculasRQ(rq.ObservacionCliente),
        });
      } else {
        setRqGuardado(null);
        setFormularioRQ({
          ...RQ_INICIAL,
        });
      }

      setMensaje(
        `Proceso #${retiro.IdRetiroLaboral} cargado para continuar.`
      );
      setTipoMensaje("success");

      setMensajeGestion(
        rq
          ? rq.RequiereReemplazo === true ||
            String(rq.RequiereReemplazo).toLowerCase() === "true"
            ? `Estás continuando el retiro #${retiro.IdRetiroLaboral}. Se cargaron el Paz y Salvo y la RQ existentes. En este paso no se ha creado ni modificado ningún registro.`
            : `Estás continuando el retiro #${retiro.IdRetiroLaboral}. Ya está registrado que NO requiere reemplazo. Solo debes finalizar el Paz y Salvo; no se volverá a solicitar una RQ.`
          : `Estás continuando el retiro #${retiro.IdRetiroLaboral}. Se cargó el Paz y Salvo existente. Aún debes definir si requiere reemplazo.`
      );
      setTipoMensajeGestion("info");
      setFormularioAbierto(true);

      window.setTimeout(() => {
        document
          .getElementById("formulario-paz-salvo")
          ?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
      }, 100);
    } catch (error) {
      console.error(
        "Error cargando proceso pendiente existente:",
        error
      );

      procesoContinuacionCargadoRef.current = false;
      limpiarGestionRetiro();
      setTrabajadores([]);
      setBusquedaRealizada(false);
      setMensaje(
        error?.message ||
          "No fue posible cargar el proceso pendiente."
      );
      setTipoMensaje("error");
    } finally {
      setLoadingSearch(false);
      setLoadingClientes(false);
      setLoadingElementosPazSalvo(false);
    }
  };

  useEffect(() => {
    cargarProcesoPendienteExistente();
  }, [location.key]);

  useEffect(() => {
    if (retiroGuardado?.IdPazYSalvo && !retiroGuardado?.ModoContinuacion && !validacionesModificadas) {
      consultarValidacionesGuardadas(retiroGuardado.IdPazYSalvo).catch((error) => {
        console.error("Error consultando validaciones del Paz y Salvo:", error);
      });
    }
  }, [retiroGuardado?.IdPazYSalvo]);

  useEffect(() => {
    if (retiroGuardado?.IdPazYSalvo && !retiroGuardado?.ModoContinuacion && !elementosPerfilModificados) {
      consultarElementosPerfilGuardados(retiroGuardado.IdPazYSalvo).catch((error) => {
        console.error("Error consultando elementos del perfil:", error);
      });
    }
  }, [retiroGuardado?.IdPazYSalvo]);

  useEffect(() => {
    if (retiroGuardado?.IdRetiroLaboral && !retiroGuardado?.ModoContinuacion) {
      consultarPerfilesRQ(retiroGuardado.IdRetiroLaboral);
    }
  }, [retiroGuardado?.IdRetiroLaboral, retiroGuardado?.ModoContinuacion]);

  // Solo completa campos vacíos al cargar la precarga o elegir SI.
  // No reescribe datos guardados ni las correcciones manuales del responsable.
  useEffect(() => {
    if (formularioRQ.requiereReemplazo !== "SI" || rqGuardado ||
        !contextoPerfilesRQ || contextoPerfilesRQ.IdRetiroLaboral !== String(retiroGuardado?.IdRetiroLaboral || "")) {
      return;
    }
    const precarga = contextoPerfilesRQ.Precarga;
    if (!precarga) return;
    setFormularioRQ((actual) => {
      if (actual.requiereReemplazo !== "SI") return actual;
      const siguiente = { ...actual };
      if (!actual.idPerfilRQ && precarga.IdPerfilRQ != null &&
          perfilesRQ.some((p) => String(p.IdPerfilRQ) === String(precarga.IdPerfilRQ))) {
        siguiente.idPerfilRQ = String(precarga.IdPerfilRQ);
      }
      const origen = precarga.CiudadTrabajo;
      if (!actual.idCiudad && !actual.ciudad && origen?.NombreCiudad) {
        const enCatalogo = origen.IdCiudad != null &&
          ciudadesRQ.some((c) => String(c.IdCiudad) === String(origen.IdCiudad));
        siguiente.idCiudad = enCatalogo ? String(origen.IdCiudad) : "OTRA";
        siguiente.ciudad = enCatalogo ? "" : mayusculasRQ(origen.NombreCiudad);
      }
      return siguiente;
    });
  }, [contextoPerfilesRQ, perfilesRQ, ciudadesRQ, formularioRQ.requiereReemplazo,
      retiroGuardado?.IdRetiroLaboral, rqGuardado]);

  const validarRQ = () => {
    const faltantes = [];

    if (!formularioRQ.requiereReemplazo) {
      faltantes.push("¿Requiere reemplazo?");
    }

    if (formularioRQ.requiereReemplazo === "SI") {
      const perfilPermitido =
        !loadingPerfilesRQ &&
        contextoPerfilesRQ?.IdRetiroLaboral === String(retiroGuardado?.IdRetiroLaboral || "") &&
        contextoPerfilesRQ?.IdCargo != null &&
        perfilesRQ.some((perfil) =>
          String(perfil.IdPerfilRQ) === String(formularioRQ.idPerfilRQ)
        );
      if (!formularioRQ.idPerfilRQ || !perfilPermitido) {
        faltantes.push("Perfil habilitado para el cargo");
      }
      if (!formularioRQ.idMotivoVacanteRQ) faltantes.push("Motivo de vacante");
      const ciudadValida = formularioRQ.idCiudad === "OTRA"
        ? Boolean(formularioRQ.ciudad.trim())
        : ciudadesRQ.some((c) => String(c.IdCiudad) === formularioRQ.idCiudad);
      if (!ciudadValida) faltantes.push("Ciudad de trabajo");
      if (!formularioRQ.observacionCliente.trim()) {
        faltantes.push("Observaciones del cliente");
      }
    }

    return faltantes;
  };

  const guardarRQ = async () => {
    if (
      !retiroGuardado?.IdRetiroLaboral ||
      !retiroGuardado?.IdPazYSalvo
    ) {
      setMensajeGestion(
        "Primero debes guardar el Paz y Salvo antes de diligenciar el RQ."
      );
      setTipoMensajeGestion("warning");
      return;
    }

    const faltantes = validarRQ();

    if (faltantes.length > 0) {
      setMensajeGestion(
        `Falta completar en el RQ: ${faltantes.join(", ")}.`
      );
      setTipoMensajeGestion("warning");
      return;
    }

    try {
      setGuardandoRQ(true);
      setMensajeGestion("");
      setTipoMensajeGestion("info");

      const formData = new FormData();
      formData.append(
        "IdRetiroLaboral",
        String(retiroGuardado.IdRetiroLaboral)
      );
      formData.append(
        "IdPazYSalvo",
        String(retiroGuardado.IdPazYSalvo)
      );
      // Compatibilidad con la estructura actual de RQOperaciones:
      // los datos del retiro ya no se vuelven a pedir dentro del RQ.
      const idMotivoRetiro = Number(formulario.idMotivoRetiro || 0);
      const tipoNotificacionDerivada =
        idMotivoRetiro === 1
          ? "RENUNCIA FORMAL"
          : idMotivoRetiro === 2
            ? "ABANDONO"
            : idMotivoRetiro === 10
              ? "NUNCA INGRESO"
              : "TERMINACION DE CONTRATO";

      formData.append("TipoNotificacion", tipoNotificacionDerivada);

      if (formulario.ultimoDiaLaborado) {
        formData.append("FechaRetiro", normalizarFechaLaboral(formulario.ultimoDiaLaborado));
        formData.append(
          "FechaUltimoDiaLaborado",
          normalizarFechaLaboral(formulario.ultimoDiaLaborado)
        );
      }

      if (formularioRQ.observacion.trim()) {
        formData.append(
          "Observacion",
          formularioRQ.observacion.trim()
        );
      }

      const requiereReemplazo =
        formularioRQ.requiereReemplazo === "SI";

      formData.append(
        "RequiereReemplazo",
        String(requiereReemplazo).toLowerCase()
      );

      if (requiereReemplazo) {
        formData.append("IdPerfilRQ", formularioRQ.idPerfilRQ);
        formData.append("IdMotivoVacanteRQ", formularioRQ.idMotivoVacanteRQ);
        if (formularioRQ.idCiudad === "OTRA") {
          formData.append("Ciudad", formularioRQ.ciudad.trim());
        } else {
          formData.append("IdCiudad", formularioRQ.idCiudad);
        }
        formData.append(
          "ObservacionCliente",
          formularioRQ.observacionCliente.trim()
        );
      }

      if (cartaRetiroRQ.length > 0) {
        formData.append(
          "cartaRetiroArchivo",
          cartaRetiroRQ[0]
        );
      }

      const response = await fetch(
        `${API_URL}/operaciones/retiros/rq/guardar`,
        {
          method: "POST",
          headers: construirHeaders(),
          body: formData,
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const detalle =
          data?.detail ||
          data?.message ||
          `No fue posible guardar el RQ. Código HTTP: ${response.status}.`;

        throw new Error(
          typeof detalle === "string"
            ? detalle
            : JSON.stringify(detalle)
        );
      }

      const rq = data?.data || {};
      setRqGuardado(rq);
      // Mantener el mismo retiro y el mismo paz y salvo, sin volver a editar la RQ publicada.
      setRetiroGuardado((actual) => ({
        ...actual,
        ModoContinuacion: true,
        ...(rq.EnviadoRRLL ? {
          EstadoCasoRRLL: "ABIERTO", PendienteEnvioRRLL: false, EnviadoRRLL: true,
        } : {}),
      }));
      setClienteListaAbierta(false);
      setMensajeGestion(data?.message || "RQ guardada correctamente.");
      setTipoMensajeGestion("success");

      // Esperamos a que React pinte la alerta y luego la ubicamos
      // en una zona cómoda de la pantalla. Evitamos scrollIntoView
      // porque con un formulario largo puede dejar el resultado demasiado arriba.
      window.setTimeout(() => {
        const elemento = document.getElementById("resumen-rq-continuacion") || resultadoRQRef.current;

        if (!elemento) {
          return;
        }

        const rect = elemento.getBoundingClientRect();
        const altoVentana = window.innerHeight || document.documentElement.clientHeight;
        const margenSuperior = Math.max(80, altoVentana * 0.22);
        const destino = window.scrollY + rect.top - margenSuperior;

        window.scrollTo({
          top: Math.max(0, destino),
          behavior: "smooth",
        });
      }, 180);
    } catch (error) {
      console.error("Error guardando RQ de Operaciones:", error);
      setMensajeGestion(
        error?.message ||
          "No fue posible guardar el RQ de Operaciones."
      );
      setTipoMensajeGestion("error");
    } finally {
      setGuardandoRQ(false);
    }
  };

  const enviarRQSeleccion = async () => {
    if (!retiroGuardado?.IdRetiroLaboral || !rqGuardado?.IdRQOperaciones ||
        !rqRequiereReemplazo || rqEnviadaSeleccion || estadoOperativoRQ === "ENVIADO_RRLL" ||
        enviandoSeleccionRQ || enviandoRRLL || enviandoPazSalvo) return;
    if (String(formulario.idCliente || "") !== String(rqGuardado.IdCliente || "")) {
      setMensajeGestion("Conserva el cliente de la RQ guardada antes de enviarla a Selección.");
      setTipoMensajeGestion("warning");
      return;
    }
    try {
      setEnviandoSeleccionRQ(true);
      setMensajeGestion("");
      const response = await fetch(
        `${API_URL}/operaciones/retiros/rq/retiro/${retiroGuardado.IdRetiroLaboral}/enviar-seleccion`,
        { method: "POST", headers: construirHeaders() }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.data?.EnviadoSeleccion) {
        const detalle = data?.detail || data?.message || `No fue posible enviar la RQ. HTTP ${response.status}.`;
        throw new Error(typeof detalle === "string" ? detalle : JSON.stringify(detalle));
      }
      setRqGuardado((actual) => ({ ...actual, ...data.data }));
      setClienteListaAbierta(false);
      setMensajeGestion(data.message || "RQ enviada a Selección. El paz y salvo continúa en Operaciones.");
      setTipoMensajeGestion("success");
    } catch (error) {
      setMensajeGestion(error?.message || "No fue posible enviar la RQ a Selección.");
      setTipoMensajeGestion("error");
    } finally {
      setEnviandoSeleccionRQ(false);
    }
  };

  const enviarCasoARRLL = async () => {
    if (!retiroGuardado?.IdRetiroLaboral) {
      return;
    }

    if (
      estadoOperativoRQ !==
      "LISTO_PARA_ENVIO"
    ) {
      setMensajeGestion(
        "Primero guarda un RQ listo para envío con el Paz y Salvo en estado CERRADO."
      );
      setTipoMensajeGestion("warning");
      return;
    }

    try {
      setEnviandoRRLL(true);
      setMensajeGestion("");
      setTipoMensajeGestion("info");

      const response = await fetch(
        `${API_URL}/operaciones/retiros/rq/retiro/${retiroGuardado.IdRetiroLaboral}/enviar-rrll`,
        {
          method: "POST",
          headers: construirHeaders(),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const detalle =
          data?.detail ||
          data?.message ||
          `No fue posible enviar el caso a RRLL. Código HTTP: ${response.status}.`;

        throw new Error(
          typeof detalle === "string"
            ? detalle
            : JSON.stringify(detalle)
        );
      }

      setRqGuardado((actual) => ({
        ...(actual || {}),
        ...(data?.data || {}),
        EnviadoRRLL: true,
      }));
      setRetiroGuardado((actual) => ({
        ...actual,
        EstadoCasoRRLL: "ABIERTO",
        PendienteEnvioRRLL: false,
        EnviadoRRLL: true,
      }));

      const requiereReemplazoEnviado =
        data?.data?.RequiereReemplazo === true ||
        String(data?.data?.RequiereReemplazo).toLowerCase() === "true" ||
        rqGuardado?.RequiereReemplazo === true ||
        String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true";

      setMensajeGestion(
        requiereReemplazoEnviado
          ? "El retiro fue enviado a Relaciones Laborales. La RQ conserva su avance en Selección. El proceso quedó bloqueado para nuevas modificaciones desde Operaciones."
          : "El retiro fue enviado correctamente a Relaciones Laborales. Como no requiere reemplazo, no se generó requisición para Selección. El proceso quedó bloqueado para nuevas modificaciones desde Operaciones."
      );
      setTipoMensajeGestion("success");
    } catch (error) {
      console.error("Error enviando caso a RRLL:", error);
      setMensajeGestion(
        error?.message ||
          "No fue posible enviar el caso a Relaciones Laborales."
      );
      setTipoMensajeGestion("error");
    } finally {
      setEnviandoRRLL(false);
    }
  };

  const perfilRQSeleccionado = perfilesRQ.find(
    (perfil) =>
      String(perfil.IdPerfilRQ) === String(formularioRQ.idPerfilRQ)
  );

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 20,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden"
    >
      <section className="w-full min-w-0 overflow-hidden rounded-2xl border-t-4 border-emerald-600 bg-white p-4 shadow-xl sm:p-6 lg:p-8">
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-200">
            <FileText className="h-6 w-6 text-white" />
          </div>

          <div className="min-w-0">
            <h1 className="break-words text-xl font-bold text-gray-800 sm:text-2xl">
              Retiros
            </h1>

            <p className="mt-1 break-words text-sm leading-relaxed text-gray-500">
              Busca al trabajador y diligencia su paz y salvo
              para iniciar el proceso de retiro hacia Relaciones
              Laborales.
            </p>
          </div>
        </div>

        <div className="mt-6 grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative min-w-0">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

            <Input
              type="text"
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
              onKeyDown={handleKeyDown}
              disabled={location.state?.modo === "CONTINUAR_PROCESO"}
              placeholder="Buscar por nombre o número de identificación..."
              className="min-h-11 w-full min-w-0 bg-gray-50 pl-9"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleBuscar}
            disabled={loadingSearch || consultandoPendiente || !!procesoPendiente || location.state?.modo === "CONTINUAR_PROCESO"}
            className="min-h-11 w-full rounded-xl border-emerald-300 font-semibold text-emerald-700 hover:bg-emerald-50 lg:w-auto"
          >
            <Search className="mr-2 h-4 w-4" />

            {loadingSearch ? "Buscando..." : "Buscar"}
          </Button>
        </div>

        {location.state?.modo === "CONTINUAR_PROCESO" && !formularioAbierto && (
          <div className="mt-4">
            <Button type="button" variant="outline" disabled={loadingSearch} onClick={cargarProcesoPendienteExistente}>
              {loadingSearch ? "Recuperando retiro existente..." : "Reintentar recuperar retiro"}
            </Button>
          </div>
        )}

        {mensaje && (
          <div
            className={cn(
              "mt-4 rounded-xl border px-4 py-3 text-sm",
              tipoMensaje === "success" &&
                "border-emerald-200 bg-emerald-50 text-emerald-800",
              tipoMensaje === "error" &&
                "border-red-200 bg-red-50 text-red-700",
              tipoMensaje === "warning" &&
                "border-amber-200 bg-amber-50 text-amber-800",
              tipoMensaje === "info" &&
                "border-blue-200 bg-blue-50 text-blue-700"
            )}
          >
            {mensaje}
          </div>
        )}

        <div className="mt-6">
          {!busquedaRealizada ? (
            <div className="rounded-2xl border border-gray-200 bg-gray-50/70 px-4 py-12 text-center sm:px-6">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm">
                <User className="h-8 w-8 text-gray-400" />
              </div>

              <h2 className="mt-4 text-lg font-semibold text-gray-700">
                Busca un trabajador
              </h2>

              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-gray-500">
                Ingresa el nombre o número de identificación
                del trabajador.
              </p>
            </div>
          ) : resultadosVisibles.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-gray-50/70 px-4 py-12 text-center sm:px-6">
              <Search className="mx-auto h-10 w-10 text-gray-400" />

              <h2 className="mt-4 text-lg font-semibold text-gray-700">
                No se encontró un trabajador
              </h2>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm font-medium text-gray-600">
                {trabajadorSeleccionado
                  ? "Trabajador seleccionado"
                  : resultadosVisibles.length === 1
                    ? "Trabajador encontrado"
                    : `${resultadosVisibles.length} trabajadores encontrados`}
              </p>

              {resultadosVisibles.map((trabajador) => {
                const idRegistroPersonal =
                  obtenerIdRegistroPersonal(trabajador);

                const trabajadorContratado =
                  esTrabajadorContratado(trabajador);

                const seleccionado =
                  trabajadorSeleccionado
                    ?.IdRegistroPersonal ===
                  idRegistroPersonal;

                return (
                  <article
                    key={
                      idRegistroPersonal ||
                      obtenerIdentificacion(trabajador)
                    }
                    className={cn(
                      "min-w-0 overflow-hidden rounded-2xl border bg-white shadow-sm transition-all",
                      seleccionado
                        ? "border-emerald-500 ring-2 ring-emerald-100"
                        : "border-emerald-200 hover:shadow-md"
                    )}
                  >
                    <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                          <User className="h-6 w-6" />
                        </div>

                        <div className="min-w-0">
                          <h3 className="break-words text-base font-bold text-gray-900 sm:text-lg">
                            {obtenerNombreCompleto(
                              trabajador
                            ).toUpperCase()}
                          </h3>

                          <p className="mt-1 break-words text-sm text-gray-600">
                            Documento:{" "}
                            {obtenerIdentificacion(trabajador)}
                          </p>

                          <p className="mt-1 break-words text-sm text-gray-600">
                            Cargo: {String(obtenerCargo(trabajador)).toUpperCase()}
                          </p>

                          {trabajadorContratado && (
                            <p className="mt-1 break-words text-sm font-semibold text-emerald-800">
                              Empresa contratante: {empresasPorTrabajador[String(idRegistroPersonal)]?.NombreEmpresaContratante || "No disponible"}
                            </p>
                          )}

                          <span
                            className={cn(
                              "mt-3 inline-flex rounded-full border px-2.5 py-1 text-xs font-bold uppercase tracking-wide",
                              trabajadorContratado
                                ? "border-emerald-200 bg-emerald-100 text-emerald-700"
                                : "border-gray-300 bg-gray-100 text-gray-700"
                            )}
                          >
                            {obtenerEstadoTexto(trabajador) ||
                              `ESTADO ${
                                obtenerIdEstadoProceso(
                                  trabajador
                                ) || "NO DEFINIDO"
                              }`}
                          </span>
                        </div>
                      </div>

                      {location.state?.modo === "CONTINUAR_PROCESO" ? (
                        <span className="text-sm font-semibold text-emerald-700">Continuación de retiro existente</span>
                      ) : trabajadorContratado ? (
                        <Button
                          type="button"
                          onClick={() =>
                            abrirFormularioPazSalvo(trabajador)
                          }
                          disabled={loadingSearch || consultandoPendiente || !!procesoPendiente}
                          className="min-h-11 w-full rounded-xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700 lg:w-auto"
                        >
                          <ClipboardCheck className="mr-2 h-5 w-5" />
                          Diligenciar paz y salvo
                        </Button>
                      ) : (
                        <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
                          <Button type="button" variant="outline" disabled={loadingSearch || consultandoPendiente || !!procesoPendiente} onClick={() => revisarRetiroExistente(trabajador)}>Consultar retiro existente</Button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {procesoPendiente && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="titulo-retiro-pendiente">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="titulo-retiro-pendiente" className="text-xl font-bold text-gray-900">{confirmarCancelacion ? "Cancelar proceso de retiro" : "El trabajador tiene un retiro en proceso"}</h2>
            <p className="mt-3 font-semibold">{procesoPendiente.NombreCompleto}</p>
            <p className="mt-1 text-sm text-gray-600">Retiro: {procesoPendiente.IdRetiroLaboral} · RQ: {mostrarRadicadoRQ(procesoPendiente)} · Paz y salvo: {procesoPendiente.EstadoPazYSalvo || "Sin registro"} · Estado RQ: {procesoPendiente.EstadoRQ || "Sin registro"}</p>
            <p className="mt-2 text-sm text-gray-600">Estado: {procesoPendiente.SoloConsulta ? "Enviado a RRLL · Solo consulta" : "Pendiente en Operaciones"}</p>
            <p className="mt-1 text-sm text-gray-600">Creación: {formatearFechaHoraColombia(procesoPendiente.FechaCreacion) || "Sin fecha"}</p>
            {procesoPendiente.PuedeCancelar !== true && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">La cancelación no está habilitada para este usuario o estado del proceso.</p>}
            {confirmarCancelacion ? (
              <>
                <p className="mt-4 text-sm text-red-700">Se cancelarán el retiro, el paz y salvo y la RQ asociada, si existe. Se conservará el historial y el trabajador continuará contratado.</p>
                <label htmlFor="motivo-cancelacion-retiro" className="mt-4 block text-sm font-semibold">Motivo de cancelación *</label>
                <textarea id="motivo-cancelacion-retiro" autoFocus rows={4} maxLength={5000} disabled={cancelandoProceso} value={motivoCancelacion} onChange={e => setMotivoCancelacion(e.target.value)} className="mt-2 w-full rounded-xl border border-gray-300 p-3" />
              </>
            ) : <p className="mt-4 text-sm text-gray-600">{procesoPendiente.SoloConsulta ? "El retiro ya fue enviado a RRLL. No se puede editar desde Operaciones." : "Puedes continuar el proceso existente o solicitar su cancelación si está habilitada."}</p>}
            {errorCancelacion && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorCancelacion}</p>}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" disabled={cancelandoProceso} onClick={confirmarCancelacion ? () => { setConfirmarCancelacion(false); setErrorCancelacion(""); } : cerrarAvisoPendiente}>{confirmarCancelacion ? "Volver" : "Cerrar"}</Button>
              {!confirmarCancelacion && !procesoPendiente.SoloConsulta && <Button type="button" onClick={seguirProcesoPendiente} className="bg-emerald-600 text-white hover:bg-emerald-700">Seguir proceso</Button>}
              <Button type="button" disabled={procesoPendiente.PuedeCancelar !== true || cancelandoProceso || (confirmarCancelacion && !motivoCancelacion.trim())} onClick={confirmarCancelacion ? cancelarProcesoPendiente : () => setConfirmarCancelacion(true)} className="bg-red-600 text-white hover:bg-red-700">{cancelandoProceso ? "Cancelando..." : confirmarCancelacion ? "Confirmar cancelación" : "Cancelar proceso"}</Button>
            </div>
          </div>
        </div>
      )}

      {trabajadorSeleccionado && formularioAbierto && (
        <section className="w-full min-w-0 rounded-2xl border border-emerald-200 bg-white p-4 shadow-lg sm:p-6 lg:p-8">
          <div
            id="formulario-paz-salvo"
            className="space-y-5"
          >
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 sm:px-5">
                <div className="flex items-start gap-3">
                  <ClipboardCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />

                  <div>
                    <h3 className="font-bold text-emerald-900">
                      Diligenciar paz y salvo
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-emerald-800">
                      La fecha y hora se registraron
                      automáticamente al abrir el formulario. El
                      motivo de retiro y el último día laborado
                      alimentarán los mismos campos que utiliza
                      Relaciones Laborales.
                    </p>
                  </div>
                </div>
              </div>

              <SeccionFormulario
                titulo="Información general"
                descripcion="Datos de elaboración y validación del cliente."
              >
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-800">
                      Fecha y hora
                    </label>
                    <div className="relative">
                      <CalendarDays className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                      <Input
                        value={formatearFechaHoraColombia(
                          fechaHoraApertura
                        )}
                        disabled
                        className="min-h-12 bg-gray-100 pl-10 text-gray-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="elaboradoPor"
                      className="mb-2 block text-sm font-semibold text-gray-800"
                    >
                      Elaborado por
                      <span className="text-red-500"> *</span>
                    </label>
                    <Input
                      id="elaboradoPor"
                      value={formulario.elaboradoPor}
                      disabled
                      placeholder="Nombre del usuario que inició sesión"
                      className="min-h-12 bg-gray-100 text-gray-700"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label
                      htmlFor="clientePazSalvo"
                      className="mb-2 block text-sm font-semibold text-gray-800"
                    >
                      Cliente
                      <span className="text-red-500"> *</span>
                    </label>

                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-gray-400" />

                      <Input
                        id="clientePazSalvo"
                        autoComplete="off"
                        value={formulario.clienteNombre}
                        onFocus={() =>
                          setClienteListaAbierta(true)
                        }
                        onChange={(event) =>
                          actualizarClienteFormulario(
                            event.target.value
                          )
                        }
                        placeholder={
                          loadingClientes
                            ? "Cargando clientes..."
                            : "Escribe para buscar y seleccionar un cliente..."
                        }
                        disabled={loadingClientes || rqEnviadaSeleccion || enviandoSeleccionRQ}
                        className="min-h-12 bg-white pl-9 pr-10 text-gray-900 uppercase"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setClienteListaAbierta(
                            (actual) => !actual
                          )
                        }
                        disabled={loadingClientes || rqEnviadaSeleccion || enviandoSeleccionRQ}
                        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:cursor-not-allowed"
                        title="Ver lista de clientes"
                      >
                        <span className="text-sm">
                          {clienteListaAbierta ? "▲" : "▼"}
                        </span>
                      </button>

                      {clienteListaAbierta &&
                        !loadingClientes && !rqEnviadaSeleccion && !enviandoSeleccionRQ &&
                        !formulario.idCliente &&
                        String(formulario.clienteNombre || "").trim() && (
                        <div className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-xl">
                          {clientesFiltrados.length > 0 ? (
                            clientesFiltrados.map((cliente) => {
                              const seleccionado =
                                String(formulario.idCliente) ===
                                String(cliente.IdCliente);

                              return (
                                <button
                                  key={cliente.IdCliente}
                                  type="button"
                                  onMouseDown={(event) => {
                                    event.preventDefault();
                                    seleccionarClienteFormulario(
                                      cliente
                                    );
                                  }}
                                  className={cn(
                                    "block w-full px-4 py-3 text-left text-sm transition-colors",
                                    seleccionado
                                      ? "bg-emerald-50 font-semibold text-emerald-800"
                                      : "text-gray-700 hover:bg-gray-50"
                                  )}
                                >
                                  {String(cliente.NombreCliente || "").toUpperCase()}
                                </button>
                              );
                            })
                          ) : (
                            <div className="px-4 py-3 text-sm text-gray-500">
                              No se encontraron clientes con ese nombre.
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
                      {rqEnviadaSeleccion
                        ? "Cliente de la RQ enviada a Selección. Se conserva para no modificar una vacante en gestión."
                        : <> <span className="font-semibold">Valida el cliente:</span>{" "}
                          el sistema carga automáticamente el cliente registrado actualmente en la base de datos.
                          Si no corresponde, selecciona el cliente correcto de la lista antes de continuar.</>}
                    </div>
                  </div>
                </div>
              </SeccionFormulario>

              <SeccionFormulario
                titulo="Retiro"
                descripcion="Información del retiro."
              >
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="motivoRetiro"
                      className="mb-2 block text-sm font-semibold text-gray-800"
                    >
                      Motivo de retiro
                      <span className="text-red-500"> *</span>
                    </label>

                    <select
                      id="motivoRetiro"
                      value={formulario.idMotivoRetiro}
                      onChange={(event) =>
                        actualizarCampo(
                          "idMotivoRetiro",
                          event.target.value
                        )
                      }
                      className="min-h-12 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    >
                      <option value="">
                        Selecciona el motivo de retiro
                      </option>

                      {MOTIVOS_RETIRO.map((motivo) => (
                        <option
                          key={motivo.id}
                          value={motivo.id}
                        >
                          {motivo.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ultimoDiaLaborado"
                      className="mb-2 block text-sm font-semibold text-gray-800"
                    >
                      Último día laborado
                      <span className="text-red-500"> *</span>
                    </label>

                    <div className="relative">
                      <CalendarDays className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                      <Input
                        id="ultimoDiaLaborado"
                        type="date"
                        value={formulario.ultimoDiaLaborado}
                        onChange={(event) =>
                          actualizarCampo(
                            "ultimoDiaLaborado",
                            event.target.value
                          )
                        }
                        onBlur={(event) => {
                          const fechaCompleta = normalizarFechaLaboral(event.target.value);
                          if (fechaCompleta) actualizarCampo("ultimoDiaLaborado", fechaCompleta);
                        }}
                        className="min-h-12 pl-10"
                      />
                    </div>
                    {normalizarFechaLaboral(formulario.ultimoDiaLaborado) && (
                      <p className="mt-2 text-xs text-gray-600">
                        Fecha que se enviará al guardar: <strong>{normalizarFechaLaboral(formulario.ultimoDiaLaborado).split("-").reverse().join("/")}</strong>
                      </p>
                    )}
                  </div>

                  {!rqGuardado && String(formulario.idMotivoRetiro) === "1" && (
                    <div className="md:col-span-2">
                      <CampoArchivo
                        id="cartaRetiroRQ"
                        label="Carta de retiro"
                        files={cartaRetiroRQ}
                        onAdd={(archivos) => {
                          const limite = 10 * 1024 * 1024;
                          const validos = archivos.filter(
                            (archivo) => archivo.size <= limite
                          );

                          if (validos.length !== archivos.length) {
                            setMensajeGestion(
                              "La carta de retiro no puede superar 10 MB."
                            );
                            setTipoMensajeGestion("warning");
                          }

                          setCartaRetiroRQ(validos.slice(0, 1));
                          setRqGuardado(null);
                        }}
                        onRemove={() => {
                          setCartaRetiroRQ([]);
                          setRqGuardado(null);
                        }}
                        helper="Opcional para RETIRO VOLUNTARIO. Puedes adjuntar el archivo o tomar una foto."
                      />
                    </div>
                  )}

                  <div className="md:col-span-2">
                    <CampoTextoDictado
                      id="descripcionMotivoRetiro"
                      label="Descripción del motivo del retiro"
                      value={formulario.descripcionMotivoRetiro}
                      onChange={(valor) =>
                        actualizarCampo(
                          "descripcionMotivoRetiro",
                          valor
                        )
                      }
                      rows={4}
                      placeholder="Describe de manera clara el motivo del retiro..."
                      required
                    />
                  </div>
                </div>
              </SeccionFormulario>

              <SeccionFormulario
                titulo="Requisitos de entrega y paz y salvo"
                descripcion="Diligencia únicamente los requisitos correspondientes al cargo."
              >
                {(cargandoElementosPerfil || cargandoValidaciones) && (
                  <p className="mb-3 text-sm text-gray-600">Cargando requisitos del perfil...</p>
                )}
                <div className="space-y-3">
                  {(["OPERATIVO_TECNICO", "ADMINISTRATIVO_CAMPO", "SUPERVISION_LIDERAZGO", "SERVICIOS_ESPECIALES", "TRABAJO_ALTURAS"].includes(codigoPerfilPazSalvo) ? [] : elementosPerfil).map((item) => {
                    const id = Number(item.IdPerfilElementoPazSalvoOperaciones || item.IdConfiguracionElemento);
                    const respuesta = respuestasElementosPerfil[id] || {};
                    const bloqueado = cargandoElementosPerfil || guardandoElementosPerfil ||
                      (Boolean(retiroGuardado?.IdPazYSalvo) && String(retiroGuardado?.EstadoPazYSalvo || "").toUpperCase() !== "ABIERTO");
                    const codigo = String(item.CodigoElemento || "").toUpperCase();
                    const nombre = codigo === "DOTACION_REUTILIZABLE" ? "Dotación" :
                      codigo === "EPP_REUTILIZABLE" ? "Elementos de protección personal (EPP)" :
                      (item.NombreElemento || item.CodigoElemento);
                    return (
                      <div key={`elemento-${id}`} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                        <p className="mb-3 text-sm font-semibold text-gray-900">{nombre}</p>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <CampoSelect id={`elemento-perfil-${id}`} label="Estado de entrega"
                            value={respuesta.Estado || ""} options={["ENTREGADO", "PENDIENTE"]}
                            displayLabels={{ ENTREGADO: "ENTREGÓ", PENDIENTE: "NO ENTREGÓ" }}
                            disabled={bloqueado}
                            onChange={(valor) => {
                              setElementosPerfilModificados(true);
                              setMensajeElementosPerfil("");
                              setRespuestasElementosPerfil((actual) => ({...actual, [id]: {...actual[id], Estado: valor}}));
                            }} />
                          <div>
                            <label htmlFor={`observacion-elemento-perfil-${id}`} className="mb-2 block text-sm font-semibold text-gray-800">
                              Observación {respuesta.Estado === "PENDIENTE" ? "(obligatoria si no entregó)" : "(opcional)"}
                            </label>
                            <textarea id={`observacion-elemento-perfil-${id}`} rows={2}
                              value={respuesta.Observacion || ""} disabled={bloqueado}
                              onChange={(event) => {
                                setElementosPerfilModificados(true);
                                setMensajeElementosPerfil("");
                                setRespuestasElementosPerfil((actual) => ({...actual, [id]: {...actual[id], Observacion: event.target.value}}));
                              }}
                              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
                              placeholder="Detalle de la entrega, faltantes o persona que recibe, si corresponde." />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {validacionesPerfil.filter((item) => !CODIGOS_VALIDACION_ENTREGA_DUPLICADA.has(String(item.CodigoElemento || "").trim().toUpperCase())).map((item) => {
                    const codigo = String(item.CodigoElemento || "").trim();
                    const respuesta = respuestasValidaciones[codigo] || {};
                    const esTecnico = ["OPERATIVO_TECNICO", "ADMINISTRATIVO_CAMPO", "SUPERVISION_LIDERAZGO", "SERVICIOS_ESPECIALES", "TRABAJO_ALTURAS"].includes(codigoPerfilPazSalvo);
                    const ayudasTecnicas = {
                      RELACION_HERRAMIENTAS: ["Indica cada herramienta, código o identificación, cantidad y estado.", "Ej.: Taladro Bosch, H-015, 1 unidad, buen estado."],
                      EQUIPOS_MAQUINARIA: ["Especifica nombre del equipo o máquina, referencia, código, cantidad y condición.", "Ej.: Hidrolavadora Karcher, EQ-008, 1 unidad, funcionando."],
                      CANTIDAD_ESTADO: ["Detalla cantidades entregadas y pendientes, así como el estado físico de cada elemento.", "Ej.: 3 herramientas: 2 en buen estado y 1 con desgaste."],
                      PROPIEDAD_ELEMENTOS: ["Identifica expresamente qué pertenece a ALP y qué pertenece al cliente.", "Ej.: Taladro: ALP; hidrolavadora: cliente."],
                      INVENTARIOS_CUSTODIA: ["Registra llaves, controles, inventarios y demás bienes con cantidades y novedades.", "Ej.: 2 llaves, 1 control, inventario completo."],
                      RESPONSABLE_TECNICO: ["Indica nombre completo, cargo y área de la persona que recibe y valida.", "Ej.: María Pérez, supervisora de mantenimiento."],
                    };
                    const ayudasAdministrativoCampo = {
                      EQUIPOS_COMUNICACION: ["Relaciona computador, celular, radio y demás equipos, con código, cantidad, estado y responsable.", "Ej.: Portátil Dell, inventario PC-014, 1 unidad, entregado en buen estado."],
                      USUARIOS_ACCESOS: ["Indica las cuentas, correos, aplicaciones y accesos que deben desactivarse o transferirse. Nunca escribas contraseñas.", "Ej.: Correo corporativo y acceso al aplicativo reportados a TI para desactivación."],
                      ACCESO_CLIENTE: ["Detalla carnés, tarjetas y permisos del cliente, indicando cantidad y a quién se entregaron.", "Ej.: Carné Davivienda N.º 204, entregado a seguridad del cliente."],
                      DOCUMENTOS_ARCHIVOS: ["Relaciona llaves, documentos físicos y digitales e información bajo custodia, indicando su destino.", "Ej.: 2 llaves de archivo y carpeta de contratos entregadas a coordinación."],
                      ACTA_PUESTO: ["Indica fecha, responsable y estado del acta de entrega del puesto; registra si está pendiente.", "Ej.: Acta de entrega firmada el 28/10/2026 por coordinación administrativa."],
                      ACTIVIDADES: ["Distingue actividades finalizadas, en curso y pendientes, con responsable de seguimiento.", "Ej.: Informes cerrados; inventario en curso; conciliación pendiente con supervisión."],
                      UBICACION_ARCHIVOS: ["Especifica dónde quedan los archivos físicos y digitales, sin incluir credenciales ni información sensible.", "Ej.: Carpeta física en archivo central; documentos digitales en repositorio institucional."],
                      RECEPTOR_PUESTO: ["Identifica nombre completo, cargo y área de quien recibe el puesto y sus pendientes.", "Ej.: Ana Pérez, coordinadora administrativa, sede del cliente."],
                    };
                    const ayudasSupervision = {
                      HERRAMIENTAS_EQUIPOS: ["Relaciona herramientas, equipos y dispositivos con identificación, cantidad, estado y responsable de recepción.", "Ej.: Radio de comunicaciones R-021, 1 unidad, entregado a coordinación."],
                      USUARIOS_CLAVES: ["Identifica usuarios y accesos que deben transferirse o desactivarse. Nunca registres contraseñas.", "Ej.: Cuenta del aplicativo reportada a TI para desactivación; acceso transferido a supervisión."],
                      LLAVES_CONTROLES: ["Detalla llaves, carnés y permisos de ingreso entregados, incluyendo cantidades y receptor.", "Ej.: 3 llaves y carné de ingreso entregados al líder entrante."],
                      REGISTROS_OPERACION: ["Relaciona inventarios, documentos y registros de la operación y dónde quedan disponibles.", "Ej.: Inventario de insumos y bitácora de novedades entregados a coordinación."],
                      ACTA_GESTION: ["Indica fecha, estado y responsable del acta de entrega de gestión.", "Ej.: Acta de gestión firmada por supervisión el 28/10/2026."],
                      ACTIVIDADES_PROGRAMADAS: ["Distingue actividades realizadas, en curso y pendientes con sus responsables.", "Ej.: Programación semanal entregada; dos visitas pendientes asignadas al líder entrante."],
                      PENDIENTES_CLIENTE: ["Registra compromisos operativos y administrativos con el cliente, fecha y responsable de seguimiento.", "Ej.: Pendiente revisión de inventario con el cliente, responsable coordinación."],
                      RECEPTOR_OPERACION: ["Identifica nombre completo, cargo y área de quien recibe la operación.", "Ej.: María Pérez, líder de operaciones, sede del cliente."],
                    };
                    // Perfil 5: ayudas de diligenciamiento según la matriz ALP.
                    // Los códigos y la persistencia siguen definidos por el backend.
                    const ayudasServiciosEspeciales = {
                      HERRAMIENTAS_TECNICAS: ["Relaciona herramientas y equipos técnicos asignados, con código, cantidad, estado y responsable de recepción.", "Ej.: Equipo dosificador DS-014, 1 unidad, entregado en buen estado a coordinación."],
                      INSTRUMENTOS_MEDICION: ["Detalla instrumentos de medición y control, identificaciones, cantidades y condiciones de devolución.", "Ej.: Medidor de pH PH-008, 1 unidad, entregado funcionando."],
                      EPP_ESPECIALIZADO: ["Especifica los elementos de protección personal especializados entregados y sus novedades.", "Ej.: Protección respiratoria especializada, 1 unidad, entregada sin novedades."],
                      INSUMOS_CUSTODIA: ["Registra los insumos o elementos bajo custodia, sus cantidades y la persona que los recibe.", "Ej.: 3 recipientes de insumo identificados, entregados a almacén."],
                      ESTADO_SERVICIO: ["Describe actividades finalizadas, en curso y pendientes del servicio, con responsable de seguimiento.", "Ej.: Mantenimiento terminado; revisión de equipos pendiente a cargo de supervisión."],
                      SUMINISTROS_CLIENTE: ["Relaciona los elementos suministrados por el cliente, estado y responsable de devolución.", "Ej.: Radio del cliente RC-005, 1 unidad, devuelto a administración de la sede."],
                    };
                    // Perfil 6: seis campos del Excel, sin elementos históricos duplicados.
                    const ayudasAlturas = {
                      EQUIPO_DESCRIPCION: ["Identifica individualmente cada equipo de protección contra caídas y sus accesorios.", "Ej.: Arnés de cuerpo completo y eslinga de posicionamiento, entregados a almacén."],
                      EQUIPO_CODIGO: ["Indica descripción, código o identificación y cantidad de cada elemento.", "Ej.: Arnés ALT-018, 1 unidad; eslinga ESL-009, 2 unidades."],
                      EQUIPO_ESTADO: ["Registra el estado físico y funcional de los elementos al devolverlos.", "Ej.: Arnés sin daños visibles; eslinga con desgaste en etiqueta."],
                      EQUIPO_NOVEDADES: ["Describe faltantes, daños u otras novedades; indica expresamente si no existen.", "Ej.: Falta un conector; se reporta a coordinación de alturas."],
                      CONCEPTO_COORDINADOR: ["Registra el concepto del coordinador de trabajo en alturas sobre la devolución.", "Ej.: Coordinador revisa el equipo y solicita inspección de la eslinga."],
                      RECEPTOR_ALTURAS: ["Especifica nombre, cargo y confirmación de la persona que recibe.", "Ej.: Carlos Pérez, encargado de almacén, confirma recepción de 3 elementos."],
                    };
                    const ayudaTecnica = codigoPerfilPazSalvo === "TRABAJO_ALTURAS"
                      ? ayudasAlturas[codigo]
                      : codigoPerfilPazSalvo === "ADMINISTRATIVO_CAMPO"
                      ? ayudasAdministrativoCampo[codigo]
                      : codigoPerfilPazSalvo === "SUPERVISION_LIDERAZGO"
                        ? ayudasSupervision[codigo]
                        : codigoPerfilPazSalvo === "SERVICIOS_ESPECIALES"
                          ? ayudasServiciosEspeciales[codigo]
                          : esTecnico ? ayudasTecnicas[codigo] : null;
                    const esNovedad = codigo === "DESCUENTOS";
                    const bloqueado = cargandoValidaciones || guardandoValidaciones ||
                      (Boolean(retiroGuardado?.IdPazYSalvo) && String(retiroGuardado?.EstadoPazYSalvo || "").toUpperCase() !== "ABIERTO");
                    return (
                      <div key={`validacion-${codigo}`} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                        <p className="mb-3 text-sm font-semibold text-gray-900">{item.NombreElemento || codigo}</p>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <CampoSelect id={`validacion-${codigo}`} label={esNovedad ? "Estado de la novedad" : "Estado de entrega"}
                            value={respuesta.Estado || ""}
                            displayLabels={{ ENTREGADO: "ENTREGÓ", PENDIENTE: "NO ENTREGÓ" }}
                            options={Array.isArray(item.EstadosPermitidos) && item.EstadosPermitidos.length ? item.EstadosPermitidos : ["ENTREGADO", "PENDIENTE"]}
                            disabled={bloqueado}
                            onChange={(valor) => {
                              setValidacionesModificadas(true);
                              setMensajeValidaciones("");
                              setRespuestasValidaciones((actual) => ({...actual, [codigo]: {...actual[codigo], Estado: valor}}));
                            }} />
                          <div>
                            <label htmlFor={`observacion-${codigo}`} className="mb-2 block text-sm font-semibold text-gray-800">
                              Detalle de entrega / observación {esTecnico ? "* (obligatorio al seleccionar un estado)" : respuesta.Estado === "PENDIENTE" || respuesta.Estado === "CON NOVEDAD" ? "(describe la novedad)" : "(opcional)"}
                            </label>
                            <textarea id={`observacion-${codigo}`} rows={2}
                              value={respuesta.Observacion || ""} disabled={bloqueado}
                              onChange={(event) => {
                                setValidacionesModificadas(true);
                                setMensajeValidaciones("");
                                setRespuestasValidaciones((actual) => ({...actual, [codigo]: {...actual[codigo], Observacion: event.target.value}}));
                              }}
                              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm" placeholder={ayudaTecnica?.[1] || "Novedad o detalle, si corresponde."} />
                            {ayudaTecnica && <p className="mt-2 text-xs leading-relaxed text-blue-700" role="note">ℹ️ {ayudaTecnica[0]}</p>}
                            {esTecnico && respuesta.Estado && !String(respuesta.Observacion || "").trim() &&
                              <p className="mt-1 text-xs font-semibold text-red-700">Debes registrar el detalle para guardar esta respuesta.</p>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {mensajeElementosPerfil && <p role="status" className={`mt-3 text-sm ${errorElementosPerfil ? "text-red-700" : "text-emerald-800"}`}>{mensajeElementosPerfil}</p>}
                {mensajeValidaciones && <p role="status" className={`mt-3 text-sm ${errorValidaciones ? "text-red-700" : "text-emerald-800"}`}>{mensajeValidaciones}</p>}
              </SeccionFormulario>

              {/* Sección común a todos los perfiles, independiente de sus requisitos. */}
              <SeccionFormulario titulo="Novedades y descuentos de nómina"
                descripcion="Información de nómina para cualquier perfil. El valor y los soportes son opcionales.">
                <div className="space-y-4">
                  <CampoSelect id="aplicaDescuento" label="¿Aplica descuento de nómina?"
                    value={formulario.aplicaDescuento} options={OPCIONES_SI_NO} required
                    disabled={Boolean(retiroGuardado?.IdPazYSalvo) && String(retiroGuardado?.EstadoPazYSalvo || "").toUpperCase() !== "ABIERTO"}
                    onChange={(valor) => {
                      actualizarCampo("aplicaDescuento", valor);
                      if (valor === "NO") actualizarCampo("valorDescuento", "");
                    }} />
                  {formulario.aplicaDescuento === "SI" && (
                    <div>
                      <label htmlFor="valorDescuento" className="mb-2 block text-sm font-semibold text-gray-800">
                        Valor del descuento en pesos (opcional)
                      </label>
                      <Input id="valorDescuento" inputMode="numeric"
                        value={formulario.valorDescuento}
                        disabled={Boolean(retiroGuardado?.IdPazYSalvo) && String(retiroGuardado?.EstadoPazYSalvo || "").toUpperCase() !== "ABIERTO"}
                        onChange={(event) => actualizarCampo("valorDescuento", event.target.value.replace(/\D/g, ""))}
                        placeholder="Ej.: 50000" className="min-h-12" />
                    </div>
                  )}
                  <CampoTextoDictado id="novedadesNomina" label="Observación o motivo de la novedad (opcional)"
                    value={formulario.novedadesNomina}
                    onChange={(valor) => actualizarCampo("novedadesNomina", valor)} rows={2}
                    placeholder="Describe las novedades de nómina, si las hay." />
                  <CampoArchivo id="adjuntosNovedadesNomina" label="Soportes de novedades de nómina (opcional)"
                    files={adjuntos.novedadesNomina}
                    onAdd={(archivos) => agregarAdjuntos("novedadesNomina", archivos, true)}
                    onRemove={(index) => eliminarAdjunto("novedadesNomina", index)} multiple
                    existingFiles={evidenciasPorTipo("NOVEDADES_NOMINA")}
                    onViewExisting={verEvidenciaExistente} onDownloadExisting={descargarEvidenciaExistente} />
                </div>
              </SeccionFormulario>

              <SeccionFormulario titulo="Observaciones generales" descripcion="Campo opcional para aclaraciones del Paz y Salvo.">
                <CampoTextoDictado id="observacionesEntrega" label="Observaciones generales (opcional)"
                  value={formulario.observacionesEntrega}
                  onChange={(valor) => actualizarCampo("observacionesEntrega", valor)}
                  placeholder="Aclaraciones generales, si las hay..." rows={3} />
              </SeccionFormulario>

              <SeccionFormulario
                titulo="Evidencias del paz y salvo"
                descripcion="Estas evidencias quedarán anexadas al mismo PDF oficial y en el mismo retiro."
              >
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <CampoArchivo
                    id="formatoDescuentoVacunas"
                    label="Formato descuento de vacunas"
                    files={adjuntos.formatoDescuentoVacunas}
                    onAdd={(archivos) =>
                      agregarAdjuntos(
                        "formatoDescuentoVacunas",
                        archivos
                      )
                    }
                    onRemove={(index) =>
                      eliminarAdjunto(
                        "formatoDescuentoVacunas",
                        index
                      )
                    }
                    existingFiles={evidenciasPorTipo("FORMATO_DESCUENTO_VACUNAS")}
                    onViewExisting={verEvidenciaExistente}
                    onDownloadExisting={descargarEvidenciaExistente}
                    helper="Adjunta el soporte correspondiente en cualquier formato cuando aplique."
                  />

                  <CampoArchivo
                    id="fotoCarnetAcceso"
                    label="Foto / documento del carnet de acceso"
                    files={adjuntos.fotoCarnetAcceso}
                    onAdd={(archivos) =>
                      agregarAdjuntos(
                        "fotoCarnetAcceso",
                        archivos
                      )
                    }
                    onRemove={(index) =>
                      eliminarAdjunto(
                        "fotoCarnetAcceso",
                        index
                      )
                    }
                    existingFiles={evidenciasPorTipo("CARNET_ACCESO")}
                    onViewExisting={verEvidenciaExistente}
                    onDownloadExisting={descargarEvidenciaExistente}
                    helper="Puedes adjuntar el soporte en cualquier formato."
                  />

                  <CampoArchivo
                    id="fotoListadoHerramientas"
                    label="Foto listado de herramientas"
                    files={
                      adjuntos.fotoListadoHerramientas
                    }
                    onAdd={(archivos) =>
                      agregarAdjuntos(
                        "fotoListadoHerramientas",
                        archivos
                      )
                    }
                    onRemove={(index) =>
                      eliminarAdjunto(
                        "fotoListadoHerramientas",
                        index
                      )
                    }
                    existingFiles={evidenciasPorTipo("LISTADO_HERRAMIENTAS")}
                    onViewExisting={verEvidenciaExistente}
                    onDownloadExisting={descargarEvidenciaExistente}
                    helper="Puedes adjuntar el soporte en cualquier formato. Esta evidencia quedará asociada al paz y salvo."
                  />

                  <CampoArchivo
                    id="fotoPlanillaNomina"
                    label="Foto planilla de nómina"
                    files={adjuntos.fotoPlanillaNomina}
                    onAdd={(archivos) =>
                      agregarAdjuntos(
                        "fotoPlanillaNomina",
                        archivos
                      )
                    }
                    onRemove={(index) =>
                      eliminarAdjunto(
                        "fotoPlanillaNomina",
                        index
                      )
                    }
                    existingFiles={evidenciasPorTipo("PLANILLA_NOMINA")}
                    onViewExisting={verEvidenciaExistente}
                    onDownloadExisting={descargarEvidenciaExistente}
                    helper="Puedes adjuntar el soporte en cualquier formato. Esta evidencia quedará asociada al paz y salvo."
                  />
                </div>
              </SeccionFormulario>

              <SeccionFormulario
                titulo="Cierre del paz y salvo"
                descripcion="Define si el Paz y Salvo queda ABIERTO o CERRADO antes de guardarlo."
              >
                <div className="grid grid-cols-1 gap-5">
                  {retiroGuardado?.ModoContinuacion ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5">
                      <p className="text-sm font-bold uppercase tracking-wide text-emerald-900">
                        Finalización del Paz y Salvo
                      </p>

                      <p className="mt-2 text-sm leading-relaxed text-emerald-800">
                        Estás continuando un proceso pendiente en Operaciones. Puedes
                        completar una parte, guardar el avance y salir sin cerrar el
                        proceso. Cuando ya esté completo, usa la acción final para cerrar
                        el Paz y Salvo.
                      </p>

                      <div className={cn(
                        "mt-4 flex min-h-12 items-center justify-center rounded-xl border px-4 font-bold",
                        estadoOperativoRQ ===
                          "ENVIADO_RRLL"
                          ? "border-blue-600 bg-blue-600 text-white"
                          : estadoOperativoRQ ===
                              "LISTO_PARA_ENVIO"
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-amber-300 bg-amber-50 text-amber-900"
                      )}>
                        {estadoOperativoRQ ===
                        "ENVIADO_RRLL"
                          ? "ENVIADO A RELACIONES LABORALES"
                          : estadoOperativoRQ ===
                              "LISTO_PARA_ENVIO"
                            ? "CERRADO"
                            : "PENDIENTE EN OPERACIONES"}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
                      <p className="text-sm font-bold uppercase tracking-wide text-amber-900">
                        Estado del paz y salvo
                      </p>

                      <p className="mt-2 text-sm leading-relaxed text-amber-800">
                        Selecciona el estado real del Paz y Salvo. Al guardar,
                        el caso permanecerá primero en Operaciones. El envío a
                        Relaciones Laborales se realizará después de diligenciar
                        el RQ y únicamente cuando el Paz y Salvo esté CERRADO.
                      </p>

                      <div className="mt-4 grid grid-cols-2 gap-3">
                        {["ABIERTO", "CERRADO"].map((estado) => (
                          <button
                            key={estado}
                            type="button"
                            onClick={() =>
                              actualizarCampo("estadoPazSalvo", estado)
                            }
                            disabled={Boolean(retiroGuardado?.IdRetiroLaboral)}
                            className={cn(
                              "min-h-12 rounded-xl border px-4 font-bold transition-colors",
                              formulario.estadoPazSalvo === estado
                                ? estado === "CERRADO"
                                  ? "border-emerald-600 bg-emerald-600 text-white"
                                  : "border-amber-500 bg-amber-500 text-white"
                                : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                            )}
                          >
                            {estado}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </SeccionFormulario>

              {retiroGuardado?.IdRetiroLaboral &&
                (!retiroGuardado?.ModoContinuacion || !rqGuardado) && (
                <div id="formulario-rq-operaciones">
                  <SeccionFormulario
                    titulo="RQ - Requisición de vacante"
                    descripcion="Completa la información de la novedad. El líder se toma automáticamente del usuario que inició sesión."
                  >
                    <div className="space-y-6">
                      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                          <div>
                            <span className="font-semibold text-blue-900">
                              Trabajador:
                            </span>
                            <p className="mt-1 text-blue-800">
                              {mayusculasRQ(trabajadorSeleccionado?.NombreCompleto || "—")}
                            </p>
                          </div>
                          <div>
                            <span className="font-semibold text-blue-900">
                              Cliente:
                            </span>
                            <p className="mt-1 text-blue-800">
                              {String(formulario.clienteNombre || "—").toUpperCase()}
                            </p>
                          </div>
                          <div>
                            <span className="font-semibold text-blue-900">
                              Líder:
                            </span>
                            <p className="mt-1 text-blue-800">
                              {mayusculasRQ(formulario.elaboradoPor ||
                                obtenerNombreUsuarioActual() ||
                                "Usuario autenticado")}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                        <CampoSelect
                          id="requiereReemplazoRQ"
                          label="¿Requiere reemplazo?"
                          value={formularioRQ.requiereReemplazo}
                          onChange={(valor) =>
                            actualizarCampoRQ(
                              "requiereReemplazo",
                              valor
                            )
                          }
                          options={["SI", "NO"]}
                          required
                        />
                      </div>


                      {formularioRQ.requiereReemplazo === "SI" && (
                        <CampoTextoDictado
                          id="observacionRQ"
                          label="Observación"
                          value={formularioRQ.observacion}
                          onChange={(valor) =>
                            actualizarCampoRQ("observacion", valor)
                          }
                          rows={4}
                          placeholder="ESCRIBE O DICTA LA OBSERVACIÓN GENERAL DE LA NOVEDAD."
                        />
                      )}

                      {formularioRQ.requiereReemplazo === "SI" && (
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5">
                          <h4 className="text-base font-bold text-emerald-900">
                            Información de la vacante
                          </h4>

                          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
                            <div>
                              <label
                                htmlFor="perfilRQ"
                                className="mb-2 block text-sm font-semibold text-gray-800"
                              >
                                Perfil
                                <span className="text-red-500"> *</span>
                              </label>
                              <select
                                id="perfilRQ"
                                value={formularioRQ.idPerfilRQ}
                                onChange={(event) =>
                                  actualizarCampoRQ(
                                    "idPerfilRQ",
                                    event.target.value
                                  )
                                }
                                disabled={loadingPerfilesRQ || perfilesRQ.length === 0}
                                className="min-h-12 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                              >
                                <option value="">
                                  {loadingPerfilesRQ
                                    ? "Cargando perfiles..."
                                    : perfilesRQ.length === 0
                                      ? "Sin perfiles habilitados"
                                      : "Selecciona un perfil"}
                                </option>
                                {perfilesRQ.map((perfil) => (
                                  <option
                                    key={perfil.IdPerfilRQ}
                                    value={perfil.IdPerfilRQ}
                                  >
                                    {mayusculasRQ(perfil.CodigoPerfil)} -{" "}
                                    {mayusculasRQ(perfil.DescripcionPerfil)}
                                    {perfil.PerfilHistorico ? " (perfil histórico registrado)" : ""}
                                  </option>
                                ))}
                              </select>

                              {contextoPerfilesRQ?.NombreCargo && (
                                <p className="mt-2 text-xs text-slate-600">
                                  Cargo del reemplazo: {String(contextoPerfilesRQ.NombreCargo).toUpperCase()}
                                </p>
                              )}
                              {!loadingPerfilesRQ && errorPerfilesRQ && (
                                <p role="alert" className="mt-2 text-xs text-red-700">
                                  {errorPerfilesRQ}{" "}
                                  <button type="button" className="underline"
                                    onClick={() => consultarPerfilesRQ(retiroGuardado?.IdRetiroLaboral)}>
                                    Reintentar
                                  </button>
                                </p>
                              )}
                              {!loadingPerfilesRQ && !errorPerfilesRQ && contextoPerfilesRQ && perfilesRQ.length === 0 && (
                                <p role="alert" className="mt-2 text-xs text-amber-800">
                                  El cargo del trabajador no tiene perfiles activos habilitados. Solicita la configuración del catálogo.
                                </p>
                              )}
                              {!loadingPerfilesRQ && contextoPerfilesRQ && (
                                <p className="mt-2 text-xs text-slate-600">
                                  {contextoPerfilesRQ.Precarga?.IdPerfilRQ != null &&
                                    String(contextoPerfilesRQ.Precarga.IdPerfilRQ) === formularioRQ.idPerfilRQ
                                    ? "Perfil asignado al trabajador en Selección."
                                    : "Selecciona o confirma el perfil del reemplazo entre los habilitados para el cargo."}
                                </p>
                              )}
                              {perfilRQSeleccionado?.PerfilHistorico && (
                                <p className="mt-2 text-xs text-amber-800">
                                  Se conserva el perfil histórico de la RQ. Si lo cambias, selecciona un perfil habilitado para el cargo.
                                </p>
                              )}
                              {perfilRQSeleccionado && (
                                <div className="mt-3 rounded-xl border border-emerald-200 bg-white p-3 text-sm text-gray-700">
                                  <div><strong>Código:</strong> {mayusculasRQ(perfilRQSeleccionado.CodigoPerfil || "—")}</div>
                                  <div><strong>Descripción:</strong> {mayusculasRQ(perfilRQSeleccionado.DescripcionPerfil || "—")}</div>
                                  <div><strong>Género:</strong> {mayusculasRQ(perfilRQSeleccionado.Genero || "—")}</div>
                                  <div><strong>Nivel escolaridad:</strong> {mayusculasRQ(perfilRQSeleccionado.NivelEscolaridad || "—")}</div>
                                  <div><strong>Observaciones:</strong> {mayusculasRQ(perfilRQSeleccionado.Observaciones || "—")}</div>
                                </div>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor="ciudadRQ"
                                className="mb-2 block text-sm font-semibold text-gray-800"
                              >
                                Ciudad de trabajo *
                              </label>
                              <select
                                id="ciudadRQ"
                                value={formularioRQ.idCiudad}
                                onChange={(event) => actualizarCampoRQ("idCiudad", event.target.value)}
                                disabled={loadingPerfilesRQ}
                                className="min-h-12 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                              >
                                <option value="">{loadingPerfilesRQ ? "CARGANDO CIUDADES..." : "SELECCIONA LA CIUDAD"}</option>
                                {ciudadesRQ.map((ciudad) => (
                                  <option key={ciudad.IdCiudad} value={ciudad.IdCiudad}>
                                    {mayusculasRQ(ciudad.NombreCiudad)}
                                  </option>
                                ))}
                                <option value="OTRA">OTRA CIUDAD</option>
                              </select>
                              {formularioRQ.idCiudad === "OTRA" && (
                                <Input
                                  id="otraCiudadRQ"
                                  aria-label="Otra ciudad de trabajo"
                                  value={formularioRQ.ciudad}
                                  onChange={(event) => actualizarCampoRQ("ciudad", event.target.value)}
                                  placeholder="ESCRIBE LA CIUDAD DE TRABAJO"
                                  className="mt-2 min-h-12"
                                />
                              )}
                              {!loadingPerfilesRQ && contextoPerfilesRQ?.Precarga?.CiudadTrabajo ? (
                                <p className="mt-2 text-xs text-slate-600">
                                  Ciudad registrada en la RQ de ingreso
                                  {contextoPerfilesRQ.Precarga.CiudadTrabajo.ConsecutivoRQ != null
                                    ? ` RQ-GTH-${contextoPerfilesRQ.Precarga.CiudadTrabajo.ConsecutivoRQ}` : ""}:
                                  {" "}{mayusculasRQ(contextoPerfilesRQ.Precarga.CiudadTrabajo.NombreCiudad)}.
                                  Confirma o corrige la ciudad de trabajo actual.
                                </p>
                              ) : !loadingPerfilesRQ && (
                                <p className="mt-2 text-xs text-slate-600">
                                  Selecciona la ciudad donde se requiere el reemplazo.
                                </p>
                              )}
                            </div>

                            <div>
                              <label htmlFor="motivoVacanteRQ" className="mb-2 block text-sm font-semibold text-gray-800">Motivo de vacante *</label>
                              <select id="motivoVacanteRQ" value={formularioRQ.idMotivoVacanteRQ}
                                onChange={(event) => actualizarCampoRQ("idMotivoVacanteRQ", event.target.value)}
                                className="min-h-12 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm">
                                <option value="">Selecciona el motivo</option>
                                {motivosVacanteRQ.map((motivo) => (
                                  <option key={motivo.IdMotivoVacanteRQ} value={motivo.IdMotivoVacanteRQ}>{mayusculasRQ(motivo.NombreMotivoVacante)}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="mb-2 block text-sm font-semibold text-gray-800">
                                Empresa contratante
                              </label>
                              <div className="flex min-h-12 items-center rounded-xl border border-gray-200 bg-gray-100 px-3 text-sm font-semibold text-gray-700" aria-readonly="true">
                                {mayusculasRQ(empresasPorTrabajador[String(obtenerIdRegistroPersonal(trabajadorSeleccionado))]?.NombreEmpresaContratante || "No disponible")}
                              </div>
                              <p className="mt-1 text-xs text-gray-500">
                                {retiroGuardado?.ModoContinuacion
                                  ? "Se muestra la empresa de la vinculación asociada al retiro. No se puede modificar."
                                  : "Se toma de la vinculación laboral activa. No se puede modificar."}
                              </p>
                            </div>

                            <div>
                              <label className="mb-2 block text-sm font-semibold text-gray-800">Tipo de contrato</label>
                              <div className="flex min-h-12 items-center rounded-xl border border-gray-200 bg-gray-100 px-3 text-sm font-semibold text-gray-700" aria-readonly="true">
                                {loadingPerfilesRQ ? "CARGANDO..." : mayusculasRQ(contextoPerfilesRQ?.Precarga?.ContratoTitular?.TipoContrato || "No registrado")}
                              </div>
                              <p className="mt-1 text-xs text-gray-500">Se hereda del ciclo laboral del titular. No se puede modificar.</p>
                            </div>
                            {Number(contextoPerfilesRQ?.Precarga?.ContratoTitular?.IdTipoContrato) === 2 && (
                              <div>
                                <label className="mb-2 block text-sm font-semibold text-gray-800">Duración del contrato</label>
                                <div className="flex min-h-12 items-center rounded-xl border border-gray-200 bg-gray-100 px-3 text-sm font-semibold text-gray-700" aria-readonly="true">
                                  {contextoPerfilesRQ.Precarga.ContratoTitular.DuracionContratoMeses != null
                                    ? `${contextoPerfilesRQ.Precarga.ContratoTitular.DuracionContratoMeses} MESES`
                                    : "NO REGISTRADA"}
                                </div>
                                <p className="mt-1 text-xs text-gray-500">Duración registrada en la vinculación del trabajador que se reemplaza.</p>
                              </div>
                            )}
                            {contextoPerfilesRQ?.Precarga?.ErrorContratoTitular && (
                              <p className="col-span-full text-xs text-amber-800">{contextoPerfilesRQ.Precarga.ErrorContratoTitular}</p>
                            )}

                          </div>

                          <div className="mt-5">
                            <CampoTextoDictado
                              id="observacionClienteRQ"
                              label="Observaciones del cliente"
                              value={formularioRQ.observacionCliente}
                              onChange={(valor) =>
                                actualizarCampoRQ(
                                  "observacionCliente",
                                  valor
                                )
                              }
                              rows={4}
                              placeholder="ESCRIBE O DICTA LAS CONDICIONES U OBSERVACIONES INFORMADAS POR EL CLIENTE."
                              required
                            />
                          </div>
                        </div>
                      )}

                      {estadoOperativoRQ !==
                        "LISTO_PARA_ENVIO" && (
                        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                          <Button
                            type="button"
                            onClick={guardarRQ}
                            disabled={guardandoRQ || enviandoRRLL || enviandoPazSalvo || enviandoSeleccionRQ}
                            className="min-h-12 rounded-xl bg-blue-600 px-6 font-semibold text-white hover:bg-blue-700 disabled:bg-gray-300"
                          >
                            {guardandoRQ
                              ? "Guardando..."
                              : formularioRQ.requiereReemplazo === "NO"
                                ? "Confirmar sin reemplazo"
                                : "Guardar RQ y enviar a Selección"}
                          </Button>
                        </div>
                      )}

                      {[
                        "PENDIENTE_OPERACIONES",
                        "LISTO_PARA_ENVIO",
                      ].includes(
                        estadoOperativoRQ
                      ) && (
                        <div
                          ref={resultadoRQRef}
                          id="resultado-rq-operaciones"
                          className={cn(
                            "scroll-mt-24 rounded-2xl border-2 px-5 py-5 shadow-sm sm:px-6 sm:py-6",
                            estadoOperativoRQ === "LISTO_PARA_ENVIO"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : "border-amber-300 bg-amber-50 text-amber-900"
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0" />

                            <div className="min-w-0">
                              <h4 className="text-base font-extrabold uppercase tracking-wide sm:text-lg">
                                {formularioRQ.requiereReemplazo === "NO"
                                  ? "Decisión registrada - no requiere reemplazo"
                                  : estadoOperativoRQ === "LISTO_PARA_ENVIO"
                                    ? "RQ guardado - listo para envío"
                                    : "RQ guardado - pendiente en Operaciones"}
                              </h4>
                              {formularioRQ.requiereReemplazo === "SI" && (
                                <p className="mt-1 text-sm font-medium">
                                  Radicado: {mostrarRadicadoRQ(rqGuardado)}
                                </p>
                              )}

                              <p className="mt-2 text-sm font-semibold leading-relaxed sm:text-base">
                                {formularioRQ.requiereReemplazo === "NO"
                                  ? "Se registró correctamente que este retiro no requiere reemplazo."
                                  : "El RQ fue guardado correctamente."}
                              </p>

                              <p
                                className={cn(
                                  "mt-2 leading-relaxed",
                                  estadoOperativoRQ === "LISTO_PARA_ENVIO"
                                    ? "text-base font-bold sm:text-lg"
                                    : "text-sm sm:text-base"
                                )}
                              >
                                {estadoOperativoRQ === "LISTO_PARA_ENVIO"
                                  ? "El Paz y Salvo está CERRADO y el caso ya está listo para enviarse a Relaciones Laborales."
                                  : "El caso permanece en Operaciones porque el Paz y Salvo está ABIERTO. Todavía no ha sido enviado a Relaciones Laborales."}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {estadoOperativoRQ ===
                        "LISTO_PARA_ENVIO" && (
                        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                          <Button
                            type="button"
                            onClick={enviarCasoARRLL}
                            disabled={enviandoRRLL || enviandoSeleccionRQ || enviandoPazSalvo}
                            className="min-h-12 rounded-xl bg-emerald-600 px-6 font-semibold text-white hover:bg-emerald-700 disabled:bg-gray-300"
                          >
                            {enviandoRRLL
                              ? "Enviando a RRLL..."
                              : "Enviar a Relaciones Laborales"}
                          </Button>
                        </div>
                      )}
                    </div>
                  </SeccionFormulario>
                </div>
              )}

              {retiroGuardado?.ModoContinuacion && rqGuardado && (
                <div id="resumen-rq-continuacion">
                  <SeccionFormulario
                    titulo={
                      rqGuardado?.RequiereReemplazo === true ||
                      String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true"
                        ? "RQ registrada"
                        : "Decisión de reemplazo registrada"
                    }
                    descripcion={
                      rqGuardado?.RequiereReemplazo === true ||
                      String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true"
                        ? "La gestión de Selección es independiente del cierre del Paz y Salvo en Operaciones."
                        : "Ya se confirmó que este retiro NO requiere reemplazo. No debes volver a diligenciar una RQ; únicamente finaliza el Paz y Salvo."
                    }
                  >
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Requiere reemplazo
                          </p>
                          <p className="mt-1 text-sm font-bold text-gray-900">
                            {rqGuardado?.RequiereReemplazo === true ||
                            String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true"
                              ? "SI"
                              : "NO"}
                          </p>
                        </div>

                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Estado en Operaciones
                          </p>
                          <p className={cn(
                            "mt-1 text-sm font-bold",
                            estadoOperativoRQ ===
                              "ENVIADO_RRLL"
                              ? "text-blue-700"
                              : estadoOperativoRQ ===
                                  "LISTO_PARA_ENVIO"
                                ? "text-emerald-700"
                                : "text-amber-700"
                          )}>
                            {estadoOperativoRQ.replaceAll("_", " ")}
                          </p>
                        </div>
                        {rqRequiereReemplazo && (
                          <>
                            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Radicado RQ</p>
                              <p className="mt-1 text-sm font-bold text-gray-900">{mostrarRadicadoRQ(rqGuardado)}</p>
                            </div>
                            <div className={cn("rounded-xl border p-4", rqEnviadaSeleccion ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50")}>
                              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Estado en Selección</p>
                              <p className={cn("mt-1 text-sm font-bold", rqEnviadaSeleccion ? "text-emerald-800" : "text-amber-800")}>
                                {rqEnviadaSeleccion
                                  ? String(rqGuardado.EstadoRQ === "ENVIADO_RRLL" ? "ENVIADO A SELECCIÓN" : rqGuardado.EstadoRQ || "ENVIADO A SELECCIÓN").replaceAll("_", " ")
                                  : "PENDIENTE DE ENVÍO"}
                              </p>
                            </div>
                          </>
                        )}
                      </div>

                      {rqRequiereReemplazo && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Tipo de contrato</p>
                            <p className="mt-1 text-sm font-bold text-gray-900">{mayusculasRQ(rqGuardado.TipoContrato || "No registrado")}</p>
                          </div>
                          {Number(rqGuardado.IdTipoContrato) === 2 && (
                            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Duración del contrato</p>
                              <p className="mt-1 text-sm font-bold text-gray-900">{rqGuardado.DuracionContratoMeses != null ? `${rqGuardado.DuracionContratoMeses} MESES` : "NO REGISTRADA"}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {rqRequiereReemplazo && rqEnviadaSeleccion && (
                        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-900">
                          <p className="font-bold">RQ enviada a Selección</p>
                          <p className="mt-1 text-sm">Selección ya puede gestionar esta vacante. El envío a Relaciones Laborales es independiente.</p>
                        </div>
                      )}
                      {rqRequiereReemplazo && !rqEnviadaSeleccion && estadoOperativoRQ !== "ENVIADO_RRLL" && (
                        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm text-blue-900">Esta RQ ya está guardada. Envíala a Selección sin cerrar el Paz y Salvo.</p>
                          <Button type="button" onClick={enviarRQSeleccion}
                            disabled={enviandoSeleccionRQ || enviandoPazSalvo || enviandoRRLL}
                            className="min-h-12 shrink-0 rounded-xl bg-blue-600 px-6 font-semibold text-white hover:bg-blue-700">
                            {enviandoSeleccionRQ ? "Enviando..." : "Enviar RQ a Selección"}
                          </Button>
                        </div>
                      )}

                      {formularioRQ.observacion && (
                        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                            Observación registrada
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-blue-900">
                            {formularioRQ.observacion}
                          </p>
                        </div>
                      )}

                      {estadoOperativoRQ ===
                      "ENVIADO_RRLL" ? (
                        <div className="rounded-xl border border-blue-300 bg-blue-50 p-4 text-blue-900">
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                            <div>
                              <p className="font-bold">
                                Proceso enviado a Relaciones Laborales
                              </p>
                              <p className="mt-1 text-sm leading-relaxed">
                                {rqGuardado?.RequiereReemplazo === true ||
                                String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true"
                                  ? "El retiro y la RQ ya fueron enviados a Relaciones Laborales. El proceso quedó finalizado en Operaciones y no admite más modificaciones desde este módulo."
                                  : "El retiro fue enviado correctamente a Relaciones Laborales. Como no requiere reemplazo, no se generó requisición para Selección. El proceso quedó finalizado en Operaciones y no admite más modificaciones desde este módulo."}
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : estadoOperativoRQ ===
                        "LISTO_PARA_ENVIO" ? (
                        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-900">
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                            <div>
                              <p className="font-bold">Proceso listo para envío</p>
                              <p className="mt-1 text-sm leading-relaxed">
                                El Paz y Salvo está CERRADO y el RQ ya está listo.
                                Usa el botón principal de abajo para enviarlo a Relaciones Laborales.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
                          <p className="font-bold">Proceso pendiente de cierre</p>
                          <p className="mt-1 text-sm leading-relaxed">
                            {rqGuardado?.RequiereReemplazo === true ||
                            String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true"
                              ? "El Paz y Salvo continúa abierto. Guarda el avance o ciérralo cuando esté completo; Selección puede gestionar la RQ sin esperar ese cierre."
                              : "Ya se confirmó que NO requiere reemplazo. Cierra el Paz y Salvo y el retiro será enviado automáticamente a Relaciones Laborales, sin pasar por Selección."}
                          </p>
                        </div>
                      )}
                    </div>
                  </SeccionFormulario>
                </div>
              )}

              {mensajeGestion &&
                (estadoOperativoRQ ===
                "ENVIADO_RRLL" ? (
                  <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-6 py-8 text-center text-emerald-950 shadow-sm">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                      <CheckCircle2 className="h-8 w-8 text-emerald-700" />
                    </div>

                    <h3 className="mt-4 text-xl font-bold">
                      PROCESO ENVIADO A RELACIONES LABORALES
                    </h3>
                    {(rqGuardado?.RequiereReemplazo === true ||
                      String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true") && (
                      <p className="mt-2 font-semibold">
                        Radicado: {mostrarRadicadoRQ(rqGuardado)}
                      </p>
                    )}

                    <p className="mx-auto mt-3 max-w-3xl text-sm leading-relaxed text-emerald-900">
                      {rqGuardado?.RequiereReemplazo === true ||
                      String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true"
                        ? "El retiro y la RQ fueron enviados correctamente a Relaciones Laborales. El proceso quedó finalizado en Operaciones y ya no admite nuevas modificaciones desde este módulo."
                        : "El retiro fue enviado correctamente a Relaciones Laborales. Como no requiere reemplazo, no se generó requisición para Selección. El proceso quedó finalizado en Operaciones y ya no admite nuevas modificaciones desde este módulo."}
                    </p>
                  </div>
                ) : (
                  <div
                    className={cn(
                      "rounded-2xl border px-4 py-4 text-sm leading-relaxed sm:px-5",
                      tipoMensajeGestion === "success" &&
                        "border-emerald-300 bg-emerald-50 text-emerald-800",
                      tipoMensajeGestion === "warning" &&
                        "border-amber-300 bg-amber-50 text-amber-800",
                      tipoMensajeGestion === "error" &&
                        "border-red-300 bg-red-50 text-red-700",
                      tipoMensajeGestion === "info" &&
                        "border-blue-300 bg-blue-50 text-blue-700"
                    )}
                  >
                    {tipoMensajeGestion === "success" && (
                      <div className="mb-2 flex items-center gap-2 font-bold">
                        <CheckCircle2 className="h-5 w-5" />
                        Formulario validado
                      </div>
                    )}
                    {mensajeGestion}
                  </div>
                ))}

              <div className="sticky bottom-0 z-10 -mx-4 border-t border-gray-200 bg-white/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={limpiarGestionRetiro}
                    disabled={enviandoSeleccionRQ || enviandoRRLL || enviandoPazSalvo || guardandoRQ}
                    className="min-h-12 rounded-xl px-6"
                  >
                    {estadoOperativoRQ ===
                    "ENVIADO_RRLL"
                      ? "Volver a Retiros"
                      : "Cancelar"}
                  </Button>

                  {retiroGuardado?.ModoContinuacion ? (
                    estadoOperativoRQ ===
                    "ENVIADO_RRLL" ? null : estadoOperativoRQ === "LISTO_PARA_ENVIO" ? (
                      <Button
                        type="button"
                        onClick={enviarCasoARRLL}
                        disabled={enviandoRRLL || enviandoSeleccionRQ || enviandoPazSalvo}
                        className="min-h-12 rounded-xl bg-emerald-600 px-6 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                      >
                        {enviandoRRLL
                          ? "Enviando a RRLL..."
                          : "Enviar a Relaciones Laborales"}
                      </Button>
                    ) : (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => enviarPazSalvo("ABIERTO")}
                          disabled={enviandoPazSalvo || enviandoSeleccionRQ || guardandoRQ || enviandoRRLL || String(retiroGuardado?.EstadoPazYSalvo || "").toUpperCase() !== "ABIERTO"}
                          className="min-h-12 rounded-xl border-blue-300 px-6 font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                        >
                          {enviandoPazSalvo
                            ? "Guardando..."
                            : "Guardar avance"}
                        </Button>

                        <Button
                          type="button"
                          onClick={() => enviarPazSalvo("CERRADO")}
                          disabled={enviandoPazSalvo || enviandoSeleccionRQ || guardandoRQ || enviandoRRLL || !rqGuardado}
                          className="min-h-12 rounded-xl bg-emerald-600 px-6 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                        >
                          {enviandoPazSalvo
                              ? "Procesando..."
                              : rqGuardado
                                ? rqGuardado?.RequiereReemplazo === true ||
                                  String(rqGuardado?.RequiereReemplazo).toLowerCase() === "true"
                                  ? "Cerrar Paz y Salvo"
                                  : "Cerrar Paz y Salvo y enviar a RRLL"
                                : "Primero define si requiere reemplazo"}
                        </Button>
                      </>
                    )
                  ) : (
                    !retiroGuardado?.IdRetiroLaboral && (
                      <Button
                        type="button"
                        onClick={enviarPazSalvo}
                        disabled={
                          !formulario.estadoPazSalvo ||
                          enviandoPazSalvo
                        }
                        className="min-h-12 rounded-xl bg-emerald-600 px-6 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
                      >
                        {enviandoPazSalvo
                          ? "Guardando..."
                          : formulario.estadoPazSalvo === "ABIERTO"
                            ? "Guardar Paz y Salvo abierto"
                            : formulario.estadoPazSalvo === "CERRADO"
                              ? "Guardar Paz y Salvo cerrado"
                              : "Selecciona el estado para guardar"}
                      </Button>
                    )
                  )}
                </div>
              </div>
            </div>
        </section>
      )}
    </motion.div>
  );
};

export default OperacionesRetirosView;