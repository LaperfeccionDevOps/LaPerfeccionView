import React, { useState, useEffect, useRef } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  getDocumentacionIngreso,
  getDocumentacionIngresoPorVinculacion,
  getAspirantePorCiclos,
} from '@/services/detalle_aspirante';
import {
  obtenerDocumentoSeguridadBase64,
  obtenerDocumentoSeguridadBase64PorVinculacion,
  RegistrarDocumentosSeguridad,
  EliminarDocumentoSeguridadPorTipo,
  EliminarDocumentoContratacionExacto
} from '@/services/documentosSeguridad';
import {
  RegistrarDocumentosContratacion,
  obtenerDocumentosContratacion,
  obtenerDocumentosContratacionPorVinculacion,
  obtenerDocumentosContratacionPorCiclos,
  eliminarDocumentoContratacion,
} from '@/services/contratacionService';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Folder, Upload, Trash2, Download, CheckCircle2, AlertCircle, Eye, Play } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { listaDocumentosContratacion } from '@/utils/listaDocumentos';
import { DescargarDocumentoPdf } from '../../services/descargarDocumento';

import {
  listarDocumentosActivos,
  obtenerDocumentoActivo,
  subirDocumentosActivos,
  eliminarDocumentoActivo
} from '@/services/documentosActivos';

const TIPOS_DOCUMENTALES_MULTIPLES = ['36', '64'];

const esTipoDocumentalMultiple = (tipoId) =>
  TIPOS_DOCUMENTALES_MULTIPLES.includes(String(tipoId));

const TIPOS_ACTIVOS_FORMATOS_AMPLIADOS = ['82', '87', '90', '91'];

const ACCEPT_ACTIVOS_FORMATOS_AMPLIADOS =
  '.pdf,image/*,.doc,.docx,.xls,.xlsx,.mp3,.wav,.m4a,.ogg';

const permiteFormatosAmpliadosActivo = (tipoId) =>
  TIPOS_ACTIVOS_FORMATOS_AMPLIADOS.includes(String(tipoId));


const DocumentUploadModal = ({
  isOpen,
  onClose,
  aspirante,
  onSave,
  docTypeConfigIngreso,
  docTypeConfigSeguridad,
  docTypeConfigContratacion,
  tipoCarpeta = 'ingreso',
  documentosSaludOcupacional = [],
  idVinculacionLaboral = null,
  esHistorico = false,
  numeroCiclo = null,
  estadoVinculacion = null,
  codigoEmpresa = null,
  nombreEmpresa = null,
  soloLectura = false,
}) => {
  const [documentos, setDocumentos] = useState([]);
  const [procesandoPruebas, setProcesandoPruebas] = useState(false);
  const contextoPruebas = useRef(null);
  const clavePruebas = `${aspirante?.IdRegistroPersonal ?? aspirante?.idRegistroPersonal ?? aspirante?.id_registro_personal ?? aspirante?.id}:${idVinculacionLaboral}:${isOpen}:${tipoCarpeta}`;
  useEffect(() => {
    contextoPruebas.current = clavePruebas;
    setProcesandoPruebas(false);
    return () => { contextoPruebas.current = null; };
  }, [clavePruebas]);
  const [loading, setLoading] = useState(false);
  const [generandoTratamientoDatos, setGenerandoTratamientoDatos] = useState(false);
  // Evita dos generaciones simultáneas al abrir la misma carpeta (React StrictMode).
  const sincronizacionesTratamiento73 = useRef(new Set());
  const [tab, setTab] = useState('ingreso');

  const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

  const esCarpetaIngreso = tipoCarpeta === 'ingreso';
  const esCarpetaActivos = tipoCarpeta === 'activo';
  const esCarpetaRetiro = tipoCarpeta === 'retiro';
  const esCarpetaOperaciones = tipoCarpeta === 'operaciones';
  const esCarpetaBienestar = tipoCarpeta === 'bienestar';
  const esCarpetaHSE = tipoCarpeta === 'hse';
  const esCarpetaSaludOcupacional = tipoCarpeta === 'salud_ocupacional';

  const empresaCodigo = String(
    codigoEmpresa ||
    aspirante?.CodigoEmpresa ||
    aspirante?.codigoEmpresa ||
    ''
  ).trim().toUpperCase();

  const empresaNombre = String(
    nombreEmpresa ||
    aspirante?.NombreEmpresa ||
    aspirante?.nombreEmpresa ||
    ''
  ).trim();

  const empresaVisible =
    empresaCodigo === 'ALP'
      ? {
          codigo: 'ALP',
          nombre: empresaNombre || 'Aseos La Perfección S.A.S.',
          className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        }
      : empresaCodigo === 'MI'
        ? {
            codigo: 'MI',
            nombre: empresaNombre || 'Mantener Ingeniería',
            className: 'bg-sky-100 text-sky-800 border-sky-200',
          }
        : {
            codigo: 'SIN ASIGNAR',
            nombre: empresaNombre || 'Sin empresa contratante asignada',
            className: 'bg-gray-100 text-gray-600 border-gray-200',
          };

  const mostrarEmpresaCarpeta =
    esCarpetaIngreso || esCarpetaActivos || esCarpetaRetiro;

  const obtenerIngresoParaCarpeta = (id) => {
    if (esCarpetaIngreso && idVinculacionLaboral) {
      return getDocumentacionIngresoPorVinculacion(
        id,
        idVinculacionLaboral
      );
    }

    return getDocumentacionIngreso(id);
  };

  const obtenerSeguridadParaCarpeta = (id) => {
    if (esCarpetaIngreso && idVinculacionLaboral) {
      return obtenerDocumentoSeguridadBase64PorVinculacion(
        id,
        idVinculacionLaboral
      );
    }

    return obtenerDocumentoSeguridadBase64(id);
  };

  const obtenerContratacionParaCarpeta = async (id) => {
    if (!esCarpetaIngreso) {
      return obtenerDocumentosContratacion(id);
    }

    if (esHistorico) {
      const respuestaCiclos =
        await obtenerDocumentosContratacionPorCiclos(id);

      const dataCiclos =
        respuestaCiclos?.data || respuestaCiclos || {};

      const historico = Array.isArray(dataCiclos?.historico)
        ? dataCiclos.historico
        : [];

      const bloqueVinculacion = historico.find(
        (bloque) =>
          bloque?.IdVinculacionLaboral !== null &&
          bloque?.IdVinculacionLaboral !== undefined &&
          String(bloque.IdVinculacionLaboral) ===
            String(idVinculacionLaboral)
      );

      if (
        bloqueVinculacion &&
        Array.isArray(bloqueVinculacion.documentos) &&
        bloqueVinculacion.documentos.length > 0
      ) {
        return {
          data: bloqueVinculacion.documentos,
        };
      }

      const bloqueLegacy = historico.find(
        (bloque) => bloque?.EsHistoricoLegacy === true
      );

      const esPrimerCiclo =
        String(numeroCiclo ?? '') === '1';

      if (
        esPrimerCiclo &&
        bloqueLegacy &&
        Array.isArray(bloqueLegacy.documentos)
      ) {
        return {
          data: bloqueLegacy.documentos,
        };
      }

      return {
        data: Array.isArray(bloqueVinculacion?.documentos)
          ? bloqueVinculacion.documentos
          : [],
      };
    }

    if (idVinculacionLaboral) {
      return obtenerDocumentosContratacionPorVinculacion(
        id,
        idVinculacionLaboral
      );
    }

    return obtenerDocumentosContratacion(id);
  };

const tituloModal = esCarpetaActivos
  ? 'Documentos Activos'
  : esCarpetaRetiro
    ? 'Documentos de Retiro'
    : esCarpetaOperaciones
      ? 'Documentos Operaciones'
     : esCarpetaBienestar
      ? 'Documentos Bienestar'
      : esCarpetaHSE
        ? 'Documentos HSE'
        : esCarpetaSaludOcupacional
          ? 'Documentos Salud Ocupacional'
          : 'Documentos del Aspirante';

  const descripcionVacia = esCarpetaActivos
    ? 'Actualmente no hay documentos activos configurados para este trabajador.'
    : 'Actualmente no hay documentos de retiro configurados para este trabajador.';

  const colorIcono = esCarpetaActivos
    ? 'text-emerald-600'
    : esCarpetaRetiro
      ? 'text-red-600'
      : 'text-yellow-500';

 useEffect(() => {
  if (!aspirante) {
    sincronizacionesTratamiento73.current.clear();
    setDocumentos([]);
    return;
  }

  const id =
    aspirante?.IdRegistroPersonal ||
    aspirante?.idRegistroPersonal ||
    aspirante?.id_registro_personal ||
    aspirante?.id;

    if (esCarpetaRetiro) {
      setLoading(true);
      setTab('ingreso');

      fetch(`${API_BASE}/retiros-laborales/carpeta-digital/${id}/documentos`)
        .then((res) => res.json())
        .then((res) => {
          setDocumentos(Array.isArray(res?.data) ? res.data : []);
        })
        .catch((error) => {
          console.error('Error cargando documentos de retiro:', error);
          setDocumentos([]);
        })
        .finally(() => setLoading(false));

      return;
    }

  if (esCarpetaSaludOcupacional) {
    setLoading(true);
    setTab('ingreso');

    Promise.all([
      getDocumentacionIngreso(id).catch(() => null),
      obtenerDocumentoSeguridadBase64(id).catch(() => null),
      obtenerDocumentosContratacion(id).catch(() => null),
      listarDocumentosActivos(id).catch(() => []),
    ])
      .then(([ingreso, seguridad, contratacion, activos]) => {
        let docs = [];

        if (ingreso && Array.isArray(ingreso.data)) docs = docs.concat(ingreso.data);
        else if (ingreso?.data) docs.push(ingreso.data);

        if (seguridad && Array.isArray(seguridad.data)) docs = docs.concat(seguridad.data);
        else if (Array.isArray(seguridad)) docs = docs.concat(seguridad);
        else if (seguridad?.data) docs.push(seguridad.data);

        if (contratacion && Array.isArray(contratacion.data)) docs = docs.concat(contratacion.data);
        else if (Array.isArray(contratacion)) docs = docs.concat(contratacion);
        else if (contratacion?.data) docs.push(contratacion.data);

        if (Array.isArray(activos)) {
          activos.forEach((grupo) => {
            const docsGrupo = Array.isArray(grupo?.documentos) ? grupo.documentos : [];
            docs = docs.concat(
              docsGrupo.map((doc) => ({
                ...doc,
                IdTipoDocumentacion:
                  doc?.IdTipoDocumentacion ?? grupo?.IdTipoDocumentacion,
              }))
            );
          });
        }

        setDocumentos(docs);
      })
      .catch((error) => {
        console.error('Error cargando consulta de Salud Ocupacional:', error);
        setDocumentos([]);
      })
      .finally(() => setLoading(false));

    return;
  }

  if (esCarpetaActivos || esCarpetaBienestar || esCarpetaHSE) {
  setLoading(true);
  setTab('ingreso');

 listarDocumentosActivos(id)
  .then((res) => {
    console.log('ID ACTIVOS ENVIADO =>', id);
    console.log('DOCUMENTOS ACTIVOS RESPUESTA =>', res);
    setDocumentos(Array.isArray(res) ? res : []);
  })
    .catch((error) => {
      console.error('Error cargando documentos activos:', error);
      setDocumentos([]);
    })
    .finally(() => setLoading(false));

  return;
}

   if (!esCarpetaIngreso && !esCarpetaOperaciones && !esCarpetaBienestar && !esCarpetaHSE) {
      setDocumentos([]);
      setTab('ingreso');
      return;
    }

    setLoading(true);

    Promise.all([
      obtenerIngresoParaCarpeta(id).catch(() => null),
      obtenerSeguridadParaCarpeta(id).catch(() => null),
      obtenerContratacionParaCarpeta(id)
        .catch(() => null),
    ])
      .then(([ingreso, seguridad, contratacion]) => {
        let docs = [];

        const marcarOrigen = (lista, origen) =>
          (Array.isArray(lista) ? lista : [])
            .filter(Boolean)
            .map((doc) => ({
              ...doc,
              OrigenCarpetaDigital:
                doc?.OrigenCarpetaDigital || origen,
              IdVinculacionLaboralConsulta:
                doc?.IdVinculacionLaboral ??
                (idVinculacionLaboral || null),
            }));

        if (ingreso && Array.isArray(ingreso.data)) {
          docs = docs.concat(
            marcarOrigen(ingreso.data, 'INGRESO')
          );
        } else if (ingreso && ingreso.data) {
          docs = docs.concat(
            marcarOrigen([ingreso.data], 'INGRESO')
          );
        }

        if (seguridad) {
          if (Array.isArray(seguridad.data)) {
            docs = docs.concat(
              marcarOrigen(seguridad.data, 'SEGURIDAD')
            );
          } else if (Array.isArray(seguridad)) {
            docs = docs.concat(
              marcarOrigen(seguridad, 'SEGURIDAD')
            );
          } else if (seguridad.data) {
            docs = docs.concat(
              marcarOrigen([seguridad.data], 'SEGURIDAD')
            );
          } else if (seguridad) {
            docs = docs.concat(
              marcarOrigen([seguridad], 'SEGURIDAD')
            );
          }
        }

        if (contratacion) {
          if (Array.isArray(contratacion.data)) {
            docs = docs.concat(
              marcarOrigen(contratacion.data, 'CONTRATACION')
            );
          } else if (Array.isArray(contratacion)) {
            docs = docs.concat(
              marcarOrigen(contratacion, 'CONTRATACION')
            );
          } else if (contratacion.data) {
            docs = docs.concat(
              marcarOrigen([contratacion.data], 'CONTRATACION')
            );
          } else if (contratacion) {
            docs = docs.concat(
              marcarOrigen([contratacion], 'CONTRATACION')
            );
          }
        }

        setDocumentos(docs);

        // QA: la carpeta solo consulta los documentos existentes. Como el PDF
        // 73 antes podía generarse sin persistir, sincronizamos ÚNICAMENTE ese
        // tipo al abrir la carpeta actual, sin tocar entrevistas, referencias,
        // contratos ni expedientes históricos.
        if (isOpen && esCarpetaIngreso && !esHistorico && !soloLectura) {
          void sincronizarTratamiento73EnCarpeta(id, docs);
        }
      })
      .finally(() => setLoading(false));
}, [
  aspirante,
  esCarpetaIngreso,
  esCarpetaActivos,
  esCarpetaRetiro,
  esCarpetaOperaciones,
  esCarpetaBienestar,
  esCarpetaHSE,
  esCarpetaSaludOcupacional,
  API_BASE,
  idVinculacionLaboral,
  esHistorico,
  soloLectura,
  numeroCiclo,
  isOpen,
]);

  if (!aspirante) return null;

  const obtenerBase64Documento = (doc) => {
    return doc?.DocumentoBase64 || doc?.DocumentoCargado || '';
  };

  const obtenerMimeDocumento = (doc) => {
    const nombre = (doc?.Nombre || doc?.NombreArchivo || '').toLowerCase();
    const formato = String(doc?.Formato || '').toLowerCase().trim();

    if (formato === 'application/pdf' || formato === 'pdf') {
      return 'application/pdf';
    }

    if (formato === 'image/jpeg' || formato === 'jpg' || formato === 'jpeg') {
      return 'image/jpeg';
    }

    if (formato === 'image/png' || formato === 'png') {
      return 'image/png';
    }

    if (formato === 'image/webp' || formato === 'webp') {
      return 'image/webp';
    }

    if (formato === 'image/bmp' || formato === 'bmp') {
      return 'image/bmp';
    }

    if (formato === 'image/gif' || formato === 'gif') {
      return 'image/gif';
    }

    if (formato === 'application/msword' || formato === 'doc') {
      return 'application/msword';
    }

    if (
      formato ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      formato === 'docx'
    ) {
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }

    if (formato === 'application/vnd.ms-excel' || formato === 'xls') {
      return 'application/vnd.ms-excel';
    }

    if (
      formato ===
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      formato === 'xlsx'
    ) {
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    }

    if (formato === 'audio/mpeg' || formato === 'mp3') {
      return 'audio/mpeg';
    }

    if (
      formato === 'audio/wav' ||
      formato === 'audio/x-wav' ||
      formato === 'wav'
    ) {
      return 'audio/wav';
    }

    if (
      formato === 'audio/mp4' ||
      formato === 'audio/x-m4a' ||
      formato === 'm4a'
    ) {
      return 'audio/mp4';
    }

    if (formato === 'audio/ogg' || formato === 'ogg') {
      return 'audio/ogg';
    }

    if (formato === 'video/mp4' || formato === 'mp4') {
      return 'video/mp4';
    }

    if (nombre.match(/\.pdf$/)) return 'application/pdf';
    if (nombre.match(/\.(jpg|jpeg)$/)) return 'image/jpeg';
    if (nombre.match(/\.png$/)) return 'image/png';
    if (nombre.match(/\.webp$/)) return 'image/webp';
    if (nombre.match(/\.bmp$/)) return 'image/bmp';
    if (nombre.match(/\.gif$/)) return 'image/gif';
    if (nombre.match(/\.doc$/)) return 'application/msword';

    if (nombre.match(/\.docx$/)) {
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }

    if (nombre.match(/\.xls$/)) return 'application/vnd.ms-excel';

    if (nombre.match(/\.xlsx$/)) {
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    }

    if (nombre.match(/\.mp3$/)) return 'audio/mpeg';
    if (nombre.match(/\.wav$/)) return 'audio/wav';
    if (nombre.match(/\.m4a$/)) return 'audio/mp4';
    if (nombre.match(/\.ogg$/)) return 'audio/ogg';
    if (nombre.match(/\.mp4$/)) return 'video/mp4';

    return 'application/octet-stream';
  };

  const esDocumentoVisualizableActivo = (doc) => {
    const nombre = (doc?.Nombre || doc?.NombreArchivo || '').toLowerCase();
    const mime = obtenerMimeDocumento(doc);

    return (
      mime === 'application/pdf' ||
      mime.startsWith('image/') ||
      nombre.match(/\.(pdf|jpg|jpeg|png|webp|bmp|gif)$/)
    );
  };

  const crearBlobDocumento = (doc) => {
    const base64Original = obtenerBase64Documento(doc);

    if (!base64Original) {
      return null;
    }

    const mime = obtenerMimeDocumento(doc);
    const base64Limpio = String(base64Original).replace(/^data:.*;base64,/, '');
    const byteChars = atob(base64Limpio);
    const bytes = new Uint8Array(byteChars.length);

    for (let i = 0; i < byteChars.length; i++) {
      bytes[i] = byteChars.charCodeAt(i);
    }

    return new Blob([bytes], { type: mime });
  };

  const verDocumento = (doc) => {
    const blob = crearBlobDocumento(doc);

    if (!blob) {
      return toast({ title: 'No hay archivo para visualizar' });
    }

    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');

    setTimeout(() => URL.revokeObjectURL(url), 15000);
  };

  const descargarDocumento = (doc) => {
    const blob = crearBlobDocumento(doc);

    if (!blob) {
      return toast({ title: 'No hay archivo para descargar' });
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = doc.Nombre || doc.NombreArchivo || 'documento.pdf';
    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

const obtenerExtensionRetiro = (doc) => {
  const nombre = String(
    doc?.NombreArchivoOriginal ||
    doc?.NombreArchivo ||
    ''
  ).toLowerCase();

  const extensionDesdeCampo = String(doc?.ExtensionArchivo || '')
    .toLowerCase()
    .trim();

  if (extensionDesdeCampo) {
    return extensionDesdeCampo.startsWith('.')
      ? extensionDesdeCampo
      : `.${extensionDesdeCampo}`;
  }

  const match = nombre.match(/\.[a-z0-9]+$/i);
  return match ? match[0] : '';
};

const esAudioRetiro = (doc) =>
  ['.mp3', '.wav', '.m4a', '.ogg'].includes(obtenerExtensionRetiro(doc));

const esExcelRetiro = (doc) =>
  ['.xls', '.xlsx'].includes(obtenerExtensionRetiro(doc));

const reproducirAudioRetiro = async (doc) => {
  try {
    if (!doc?.IdRetiroLaboralAdjunto) {
      return toast({ title: 'No hay audio para reproducir' });
    }

    const response = await fetch(
      `${API_BASE}/rrll/adjuntos/${doc.IdRetiroLaboralAdjunto}/ver`
    );

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(
        data?.detail || 'No fue posible reproducir el audio.'
      );
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const ventana = window.open('', '_blank');

    if (!ventana) {
      URL.revokeObjectURL(url);
      throw new Error(
        'El navegador bloqueó la ventana de reproducción.'
      );
    }

    ventana.document.write(`
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="utf-8" />
          <title>Reproducir audio</title>
          <style>
            body {
              margin: 0;
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              background: #f8fafc;
              font-family: Arial, sans-serif;
            }
            .contenedor {
              width: min(720px, 90vw);
              background: white;
              border: 1px solid #e5e7eb;
              border-radius: 18px;
              padding: 28px;
              box-shadow: 0 12px 30px rgba(0, 0, 0, 0.08);
            }
            h2 {
              margin: 0 0 18px;
              color: #065f46;
            }
            p {
              margin: 0 0 18px;
              color: #475569;
              word-break: break-word;
            }
            audio {
              width: 100%;
            }
          </style>
        </head>
        <body>
          <div class="contenedor">
            <h2>Reproducción de audio</h2>
            <p>${String(
              doc?.NombreArchivoOriginal ||
              doc?.NombreArchivo ||
              'Audio de retiro'
            ).replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
            <audio controls autoplay src="${url}"></audio>
          </div>
        </body>
      </html>
    `);

    ventana.document.close();

    setTimeout(() => URL.revokeObjectURL(url), 60 * 60 * 1000);
  } catch (error) {
    console.error('Error reproduciendo audio de retiro:', error);
    toast({
      title: 'Error al reproducir audio',
      description: error.message || 'No fue posible reproducir el audio.',
      variant: 'destructive',
    });
  }
};

const verDocumentoRetiro = async (doc) => {
  try {
    if (esExcelRetiro(doc)) {
      return toast({
        title: 'Archivo Excel',
        description: 'Este tipo de archivo se encuentra disponible para descarga.',
      });
    }

    if (esAudioRetiro(doc)) {
      return reproducirAudioRetiro(doc);
    }

    if (doc?.OrigenArchivo === 'ENTREVISTA' && !doc?.IdEntrevistaRetiro) {
      return toast({ title: 'No hay entrevista para visualizar' });
    }

    if (doc?.OrigenArchivo !== 'ENTREVISTA' && !doc?.IdRetiroLaboralAdjunto) {
      return toast({ title: 'No hay archivo para visualizar' });
    }

    const urlVista =
      doc?.OrigenArchivo === 'ENTREVISTA'
        ? `${API_BASE}/retiros-laborales/carpeta-digital/entrevista-retiro/${doc.IdEntrevistaRetiro}/descargar`
        : `${API_BASE}/rrll/adjuntos/${doc.IdRetiroLaboralAdjunto}/ver`;

    const response = await fetch(urlVista);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(
        data?.detail || 'No fue posible visualizar el documento.'
      );
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    window.open(url, '_blank');

    setTimeout(() => URL.revokeObjectURL(url), 15000);
  } catch (error) {
    console.error('Error visualizando documento de retiro:', error);
    toast({
      title: 'Error al visualizar documento',
      description: error.message || 'No fue posible abrir el documento.',
      variant: 'destructive',
    });
  }
};

const descargarDocumentoRetiro = async (doc) => {
  try {
    if (doc?.OrigenArchivo === 'ENTREVISTA' && !doc?.IdEntrevistaRetiro) {
      return toast({ title: 'No hay entrevista para descargar' });
    }

    if (doc?.OrigenArchivo !== 'ENTREVISTA' && !doc?.IdRetiroLaboralAdjunto) {
      return toast({ title: 'No hay archivo para descargar' });
    }

    const urlDescarga =
      doc?.OrigenArchivo === 'ENTREVISTA'
        ? `${API_BASE}/retiros-laborales/carpeta-digital/entrevista-retiro/${doc.IdEntrevistaRetiro}/descargar`
        : `${API_BASE}/rrll/adjuntos/${doc.IdRetiroLaboralAdjunto}/descargar`;

    const response = await fetch(urlDescarga);

    if (!response.ok) {
      throw new Error('No fue posible descargar el documento.');
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download =
      doc.NombreArchivoOriginal ||
      doc.NombreArchivo ||
      `${doc.NombreDocumento || 'documento_retiro'}.pdf`;

    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (error) {
    console.error('Error descargando documento de retiro:', error);
    toast({
      title: 'Error al descargar documento',
      description: error.message || 'No fue posible descargar el documento.',
      variant: 'destructive',
    });
  }
};
  // QA / documento 73: recuperar el PDF en Carpeta Digital cuando la firma
  // (42) ya existe, pero la autorización no fue almacenada en Documentos.
  // Solo para el ciclo actual; NO se reutiliza una firma de un reintegro anterior.
  const sincronizarTratamiento73EnCarpeta = async (idRegistro, docsCargados) => {
    if (!isOpen || !esCarpetaIngreso || esHistorico || soloLectura || !idRegistro) return;

    const clave = `${idRegistro}:${idVinculacionLaboral || "inicial"}`;
    if (sincronizacionesTratamiento73.current.has(clave)) return;
    sincronizacionesTratamiento73.current.add(clave);
    let sincronizado = false;
    try {

    const docs = Array.isArray(docsCargados) ? docsCargados : [];
    const tieneArchivo = (doc) => Boolean(
      doc?.DocumentoBase64 || doc?.DocumentoCargado
    );
    const docs73 = docs.filter((doc) =>
      String(doc?.IdTipoDocumentacion) === '73' && tieneArchivo(doc)
    );

    // Consultamos el ciclo en BD; no inferimos la empresa por el cliente comercial.
    let ciclos;
    try {
      const respuesta = await getAspirantePorCiclos(idRegistro);
      ciclos = respuesta?.data || respuesta || {};
    } catch (error) {
      console.warn('[CARPETA DIGITAL][73] No se pudo consultar el ciclo:', error);
      return;
    }

    const vinculacion = ciclos?.vinculacionActual || null;
    const idVinculacion = Number(vinculacion?.IdVinculacionLaboral || 0) || null;
    const ciclo = Number(vinculacion?.NumeroCiclo || 0) || null;
    const estado = String(vinculacion?.EstadoVinculacion || '').trim().toUpperCase();

    if (idVinculacionLaboral && String(idVinculacionLaboral) !== String(idVinculacion)) return;
    // No crear documentos para un retiro, un histórico ni un reintegro.
    // Para reintegros, la fecha y firma deben auditarse en su propio ciclo.
    if (vinculacion && (!['ACTIVO', 'EN_PROCESO'].includes(estado) || ciclo !== 1)) {
      return;
    }
    if (!vinculacion && Array.isArray(ciclos?.vinculacionesHistoricas) &&
        ciclos.vinculacionesHistoricas.length > 0) {
      return;
    }

    // Si ya existe el 73 del primer ciclo (incluido legado sin vinculación),
    // la carpeta debe mostrarlo, nunca generar ni sobrescribir otro PDF.
    const existe73 = docs73.some((doc) => {
      const cicloDoc = doc?.IdVinculacionLaboral;
      return idVinculacion
        ? String(cicloDoc) === String(idVinculacion) || cicloDoc == null
        : cicloDoc == null;
    });
    if (existe73) return;

    const firmas = docs.filter((doc) =>
      String(doc?.IdTipoDocumentacion) === '42' && tieneArchivo(doc)
    );
    let firma = idVinculacion
      ? firmas.find((doc) => String(doc?.IdVinculacionLaboral) === String(idVinculacion))
      : null;
    // La firma 42 de un registro inicial puede ser legacy (ciclo NULL).
    if (!firma) firma = firmas.find((doc) => doc?.IdVinculacionLaboral == null);

    if (!firma) {
      // La carpeta por ciclo puede no incluir la firma de registro legacy.
      try {
        const respuestaIngreso = await getDocumentacionIngreso(idRegistro);
        const docsIngreso = Array.isArray(respuestaIngreso?.data)
          ? respuestaIngreso.data
          : [];
        firma = docsIngreso.find((doc) =>
          String(doc?.IdTipoDocumentacion) === '42' &&
          doc?.IdVinculacionLaboral == null && tieneArchivo(doc)
        );
      } catch (error) {
        console.warn('[CARPETA DIGITAL][73] Firma legacy no disponible:', error);
      }
    }
    if (!firma) return;
    const aceptacion = ciclos?.persona?.AceptoTratamientoDatos ?? aspirante?.AceptoTratamientoDatos ?? aspirante?.aceptoTratamientoDatos;
    if (aceptacion !== true) return;

    // El registro inicial exige aceptación y firma antes de guardar.
    // Se usa su fecha auditada de creación, NUNCA la expedición de cédula
    // ni la fecha del momento en que alguien consulta la carpeta.
    const fechaRegistro = String(
      ciclos?.persona?.FechaCreacion || aspirante?.FechaCreacion ||
      aspirante?.fechaCreacion || ''
    );
    const fechaISO = fechaRegistro.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!fechaISO) {
      console.warn('[CARPETA DIGITAL][73] Sin fecha de registro verificable; no se genera.');
      return;
    }
    const fechaFirma = `${fechaISO[3]}/${fechaISO[2]}/${fechaISO[1]}`;

    const persona = ciclos?.persona || {};
    const nombreCompleto = `${persona?.Nombres || aspirante?.nombres || aspirante?.Nombres || ''} ${persona?.Apellidos || aspirante?.apellidos || aspirante?.Apellidos || ''}`.trim();
    const identificacion = String(
      persona?.NumeroIdentificacion || aspirante?.cedula ||
      aspirante?.NumeroIdentificacion || ''
    ).trim();
    if (!nombreCompleto || !identificacion) return;

    const tipoRaw =
      aspirante?.DescripcionTipoIdentificacion ||
      aspirante?.tipoIdentificacion ||
      aspirante?.TipoIdentificacion || '';
    const tipoIdentificacion = typeof tipoRaw === 'object'
      ? (tipoRaw?.Descripcion || tipoRaw?.Nombre || 'documento de identidad')
      : (String(tipoRaw).trim() || 'documento de identidad');

    const firmaRaw = String(firma.DocumentoBase64 || firma.DocumentoCargado || '');
    const mimeFirma = String(firma.Formato || 'image/png');
    const firmaDataUri = firmaRaw.startsWith('data:')
      ? firmaRaw
      : `data:${mimeFirma};base64,${firmaRaw}`;
    const idNumero = Number(idRegistro);
    if (!Number.isSafeInteger(idNumero) || idNumero <= 0) return;

    try {
      const campos = {
        NOMBRES: nombreCompleto,
        TIPO_IDENTIFICACION: tipoIdentificacion,
        NUMERO_IDENTIFICACION: identificacion,
        FECHA_FIRMA: fechaFirma,
        FIRMA: firmaDataUri,
        EMAIL: aspirante?.correo || aspirante?.email || aspirante?.Email || '',
      };
      // El backend valida y toma la empresa real de VinculacionLaboral o RQ.
      const respuestaPDF = await DescargarDocumentoPdf(
        campos, 'tratamiento_datos', idVinculacion,
        { IdRegistroPersonal: idNumero }
      );
      if (respuestaPDF?.ok === false) {
        const detalle = await respuestaPDF.json().catch(() => ({}));
        throw new Error(detalle?.detail || `Error PDF HTTP ${respuestaPDF.status}`);
      }
      let pdfBase64 = respuestaPDF?.data?.pdf_base64 || respuestaPDF?.pdf_base64 || '';
      if (!pdfBase64 && typeof respuestaPDF?.json === 'function') {
        const json = await respuestaPDF.json();
        pdfBase64 = json?.pdf_base64 || '';
      }
      pdfBase64 = String(pdfBase64).replace(/^data:[^,]*;base64,/i, '').replace(/\s/g, '');
      if (!pdfBase64.startsWith('JVBERi0')) {
        throw new Error('El generador no devolvió un PDF válido.');
      }

      const nombre = `Tratamiento_Datos_${idNumero}.pdf`;
      const respuestaGuardado = await RegistrarDocumentosSeguridad({
        idRegistroPersonal: idNumero,
        ...(idVinculacion ? { idVinculacionLaboral: idVinculacion } : {}),
        documentos_seguridad: [{
          IdTipoDocumentacion: 73,
          Nombre: nombre,
          Formato: 'application/pdf',
          DocumentoCargado: `data:application/pdf;base64,${pdfBase64}`,
        }],
      });
      if (!respuestaGuardado?.ok) {
        const detalle = await respuestaGuardado?.json().catch(() => ({}));
        throw new Error(detalle?.detail || `No se pudo guardar el 73 (HTTP ${respuestaGuardado?.status || 'desconocido'}).`);
      }

      // El archivo se muestra solo DESPUÉS de que el backend confirma guardado.
      const doc73 = {
        IdTipoDocumentacion: 73,
        Nombre: nombre,
        Formato: 'application/pdf',
        DocumentoBase64: `data:application/pdf;base64,${pdfBase64}`,
        IdVinculacionLaboral: idVinculacion,
        OrigenCarpetaDigital: 'SEGURIDAD',
      };
      setDocumentos((anteriores) => [
        ...(Array.isArray(anteriores) ? anteriores : []).filter((doc) =>
          String(doc?.IdTipoDocumentacion) !== '73' ||
          (idVinculacion && doc?.IdVinculacionLaboral != null &&
            String(doc.IdVinculacionLaboral) !== String(idVinculacion))
        ),
        doc73,
      ]);
      sincronizado = true;
      toast({
        title: 'Tratamiento de datos sincronizado',
        description: 'El documento 73 quedó guardado y disponible en Carpeta Digital → Selección.',
      });
    } catch (error) {
      console.error('[CARPETA DIGITAL][73] Error sincronizando PDF:', error);
      toast({
        title: 'No se pudo sincronizar el tratamiento de datos',
        description: error?.message || 'Revise el generador PDF y el servicio de documentos en QA.',
        variant: 'destructive',
      });
    }
    } finally {
      if (!sincronizado) sincronizacionesTratamiento73.current.delete(clave);
    }
  };

  const handleDescargarTratamientoDatos = async () => {
    if (soloLectura || esHistorico || generandoTratamientoDatos) return;
    const existente = documentos.find((doc) =>
      String(doc?.IdTipoDocumentacion) === '73' && obtenerBase64Documento(doc) &&
      (idVinculacionLaboral ? String(doc?.IdVinculacionLaboral) === String(idVinculacionLaboral) : doc?.IdVinculacionLaboral == null)
    );
    if (existente) return descargarDocumento(existente);
    setGenerandoTratamientoDatos(true);
    try {
      await sincronizarTratamiento73EnCarpeta(obtenerIdRegistroPersonal(), documentos);
    } finally {
      setGenerandoTratamientoDatos(false);
    }
  };

  const obtenerIdRegistroPersonal = () =>
    aspirante?.idRegistroPersonal ||
    aspirante?.IdRegistroPersonal ||
    aspirante?.id_registro_personal ||
    aspirante?.id;

  const normalizarRespuestaDocumentos = (respuesta) => {
    if (Array.isArray(respuesta?.data)) return respuesta.data;
    if (Array.isArray(respuesta)) return respuesta;
    if (respuesta?.data) return [respuesta.data];
    return [];
  };

  const recargarDocumentosContratacion = async () => {
    const idRegistroPersonal = obtenerIdRegistroPersonal();

    if (!idRegistroPersonal) {
      throw new Error('No se encontró el IdRegistroPersonal del trabajador.');
    }

    const respuesta = await obtenerContratacionParaCarpeta(
      idRegistroPersonal
    );
    const documentosContratacion =
      normalizarRespuestaDocumentos(respuesta);
    const idsContratacion = listaDocumentosContratacion.map((item) => String(item.id));

    setDocumentos((prev) => {
      const documentosOtrasCategorias = (Array.isArray(prev) ? prev : []).filter(
        (doc) => !idsContratacion.includes(String(doc.IdTipoDocumentacion))
      );

      return [
        ...documentosOtrasCategorias,
        ...documentosContratacion,
      ];
    });
  };

  const handleEnviarDocumentosContratacion = async (docsContratacion) => {
    try {
      const idsContratacion = listaDocumentosContratacion.map((item) => String(item.id));
      const idRegistroPersonal = obtenerIdRegistroPersonal();

      if (!idRegistroPersonal) {
        throw new Error('No se encontró el IdRegistroPersonal del trabajador.');
      }

      let docsPayload = (Array.isArray(docsContratacion) ? docsContratacion : [])
        .filter((doc) => {
          const tipoId = String(doc.IdTipoDocumentacion);

          if (!idsContratacion.includes(tipoId)) {
            return false;
          }

          // Para 36 y 64 se envían únicamente los archivos nuevos seleccionados
          // en esta sesión. Así se evita duplicar los ya guardados.
          if (esTipoDocumentalMultiple(tipoId)) {
            return doc.EsNuevoDocumentoContratacion === true;
          }

          return true;
        })
        .map((doc) => ({
          IdTipoDocumentacion: doc.IdTipoDocumentacion,
          Nombre: doc.Nombre,
          DocumentoCargado: doc.DocumentoBase64 || doc.DocumentoCargado,
          Formato: doc.Formato || 'application/pdf',
        }));

      const tieneContratoTrabajo = docsPayload.some(
        (doc) => String(doc.IdTipoDocumentacion) === '74'
      );

      if (!tieneContratoTrabajo) {
        docsPayload.push({
          IdTipoDocumentacion: 74,
          Nombre: 'Contrato de trabajo',
          DocumentoCargado: '',
          Formato: 'application/pdf',
        });
      }

      const payload = {
        idRegistroPersonal,
        ...(idVinculacionLaboral
          ? {
              idVinculacionLaboral:
                Number(idVinculacionLaboral),
            }
          : {}),
        documentos_contratacion: docsPayload,
      };

      const response = await RegistrarDocumentosContratacion(payload);

      if (!response?.ok) {
        let detalle = 'No fue posible registrar los documentos de contratación.';

        try {
          const data = await response.json();
          detalle = data?.detail || detalle;
        } catch {
          // Se conserva el mensaje general.
        }

        throw new Error(detalle);
      }

      await recargarDocumentosContratacion();

      toast({
        title: 'Documentos de contratación registrados correctamente',
      });
    } catch (error) {
      console.error('Error registrando documentos de contratación:', error);

      toast({
        title: 'Error al registrar documentos de contratación',
        description: error.message || 'No fue posible guardar los documentos.',
        variant: 'destructive',
      });
    }
  };

  const eliminarDocumentoContratacionFront = async (doc) => {
    if (soloLectura) return;

    // Un documento nuevo todavía no tiene IdDocumento en base de datos.
    // En ese caso se retira únicamente de la lista local.
    if (!doc?.IdDocumento) {
      setDocumentos((prev) =>
        (Array.isArray(prev) ? prev : []).filter(
          (item) => item.IdTemporalFrontend !== doc.IdTemporalFrontend
        )
      );

      toast({
        title: 'Documento retirado de la carga',
      });

      return;
    }

    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar el documento "${doc.Nombre || 'seleccionado'}"?`
    );

    if (!confirmar) return;

    try {
      const response = await eliminarDocumentoContratacion(doc.IdDocumento);

      if (!response?.ok) {
        let detalle = 'No fue posible eliminar el documento.';

        try {
          const data = await response.json();
          detalle = data?.detail || detalle;
        } catch {
          // Se conserva el mensaje general.
        }

        throw new Error(detalle);
      }

      await recargarDocumentosContratacion();

      toast({
        title: 'Documento eliminado correctamente',
      });
    } catch (error) {
      console.error('Error eliminando documento de contratación:', error);

      toast({
        title: 'Error al eliminar documento',
        description: error.message || 'No fue posible eliminar el documento.',
        variant: 'destructive',
      });
    }
  };

  // Tipo 21: flujo independiente, sin alterar los demás documentos.
  const extensionesPruebas = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.webp,.bmp,.tif,.tiff,.txt,.csv,.odt,.ods,.odp';
  const recargarPruebas = async (id, contexto) => {
    const respuesta = await obtenerSeguridadParaCarpeta(id);
    const pruebas = normalizarRespuestaDocumentos(respuesta)
      .filter(d => Number(d.IdTipoDocumentacion) === 21)
      .map(d => ({ ...d, OrigenCarpetaDigital: 'SEGURIDAD' }));
    if (contextoPruebas.current === contexto) {
      setDocumentos(prev => [...prev.filter(d => Number(d.IdTipoDocumentacion) !== 21 || d.OrigenCarpetaDigital !== 'SEGURIDAD'), ...pruebas]);
    }
  };
  const cargarPruebasCarpeta = async (event) => {
    const archivos = Array.from(event.target.files || []);
    event.target.value = '';
    if (soloLectura || esHistorico || procesandoPruebas || !archivos.length) return;
    const contexto = contextoPruebas.current;
    const id = obtenerIdRegistroPersonal();
    setProcesandoPruebas(true);
    let guardado = false;
    try {
      if (!id || archivos.some(f => !f.size || !extensionesPruebas.split(',').includes('.' + f.name.split('.').pop().toLowerCase()))) {
        throw new Error('Seleccione archivos no vacíos de los formatos permitidos.');
      }
      const nuevos = await Promise.all(archivos.map(file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('No se pudo leer ' + file.name));
        reader.onload = () => resolve({ IdTipoDocumentacion: 21, Nombre: file.name,
          DocumentoCargado: String(reader.result).split(',')[1], Formato: file.type || 'application/octet-stream' });
        reader.readAsDataURL(file);
      })));
      if (contextoPruebas.current !== contexto) return;
      const response = await RegistrarDocumentosSeguridad({ idRegistroPersonal: id,
        ...(idVinculacionLaboral ? { idVinculacionLaboral: Number(idVinculacionLaboral) } : {}),
        documentos_seguridad: nuevos });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(typeof error.detail === 'string' ? error.detail : 'No fue posible guardar las pruebas.');
      }
      guardado = true;
      await recargarPruebas(id, contexto);
      toast({ title: 'Pruebas guardadas correctamente' });
    } catch (error) {
      toast({ title: guardado ? 'Pruebas guardadas; vuelva a abrir la carpeta' : 'Error al guardar pruebas', description: error.message, variant: 'destructive' });
    } finally {
      if (contextoPruebas.current === contexto) setProcesandoPruebas(false);
    }
  };
  // Solo para adjuntos individuales de Contratación: enviar el ID real.
  // El backend identifica el ciclo si la respuesta del listado no lo incluye.
  const eliminarDocumentoIndividualContratacion = async (doc, tipoId) => {
    if (soloLectura || esHistorico || !doc) return;

    try {
      // Los archivos aún no guardados solo se retiran de la sesión.
      if (doc.EsNuevoDocumentoContratacion === true && doc.IdTemporalFrontend && !doc.IdDocumento) {
        setDocumentos(prev => prev.filter(d => d.IdTemporalFrontend !== doc.IdTemporalFrontend));
        toast({ title: 'Documento retirado de la carga' });
        return;
      }
      const id = Number(obtenerIdRegistroPersonal());
      const tipo = Number(tipoId);
      const idDocumento = Number(doc.IdDocumento);
      if (![id, tipo, idDocumento].every(n => Number.isSafeInteger(n) && n > 0) ||
          Number(doc.IdTipoDocumentacion) !== tipo) {
        throw new Error('No se pudo identificar el documento. Cierre y vuelva a abrir la carpeta.');
      }
      const cicloDoc = doc.IdVinculacionLaboral ?? null;
      const ciclo = idVinculacionLaboral ?? cicloDoc;
      if (ciclo != null && (!Number.isSafeInteger(Number(ciclo)) || Number(ciclo) <= 0)) {
        throw new Error('La vinculación del documento no es válida.');
      }
      if (idVinculacionLaboral != null && cicloDoc != null &&
          Number(idVinculacionLaboral) !== Number(cicloDoc)) {
        throw new Error('El documento corresponde a otra vinculación laboral.');
      }

      if (!window.confirm(`¿Seguro que deseas eliminar el documento "${doc.Nombre || 'seleccionado'}"?`)) return;
      const contexto = contextoPruebas.current;
      const response = await EliminarDocumentoContratacionExacto(id, tipo, idDocumento, ciclo);
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok !== true || Number(data.IdDocumento) !== idDocumento) {
        throw new Error(typeof data.detail === 'string' ? data.detail : 'No fue posible confirmar la eliminación del documento.');
      }
      if (contextoPruebas.current !== contexto) return;
      setDocumentos(prev => prev.filter(d => Number(d.IdDocumento) !== idDocumento));
      toast({ title: 'Documento eliminado correctamente' });
    } catch (error) {
      console.error('Error eliminando documento individual de contratación:', error);
      toast({ title: 'Error al eliminar documento', description: error.message, variant: 'destructive' });
    }
  };

  const removeDocument = async (tipoId) => {
    if (soloLectura) return;

    try {
      const idRegistroPersonal =
        aspirante?.idRegistroPersonal ||
        aspirante?.IdRegistroPersonal ||
        aspirante?.id;

      const response = await EliminarDocumentoSeguridadPorTipo(
        idRegistroPersonal,
        tipoId,
        idVinculacionLaboral || null
      );

      if (!response.ok) {
        throw new Error('Error al eliminar documento');
      }

      setDocumentos(prev =>
        prev.filter(d => String(d.IdTipoDocumentacion) !== String(tipoId))
      );

      toast({
        title: 'Documento eliminado correctamente',
      });
    } catch (error) {
      console.error('Error eliminando documento:', error);
      toast({
        title: 'Error al eliminar documento',
        variant: 'destructive',
      });
    }
  };

  const handleFileUpload = async (e, tipoId) => {
    if (soloLectura) return;

    const file = e.target.files[0];
    if (!file) return;

    const input = e.target;
    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        const base64Completo = event.target.result || '';
        const base64 = String(base64Completo).split(',')[1] || '';

        const idRegistroPersonal =
          aspirante?.idRegistroPersonal ||
          aspirante?.IdRegistroPersonal ||
          aspirante?.id;

        const payload = {
          idRegistroPersonal,
          ...(idVinculacionLaboral
            ? {
                idVinculacionLaboral:
                  Number(idVinculacionLaboral),
              }
            : {}),
          documentos_seguridad: [
            {
              IdTipoDocumentacion: tipoId,
              Nombre: file.name,
              DocumentoCargado: base64,
              Formato: file.type || 'application/pdf',
            },
          ],
        };

        const response = await RegistrarDocumentosSeguridad(payload);

        if (!response.ok) {
          throw new Error('Error al registrar documento de seguridad');
        }

        setDocumentos((prev) => {
          const documentosActuales = Array.isArray(prev) ? prev : [];

          const nuevoDocumento = {
            IdTipoDocumentacion: tipoId,
            Nombre: file.name,
            DocumentoBase64: base64,
            Formato: file.type || 'application/pdf',
            NombreArchivo: file.name,
            OrigenCarpetaDigital: 'SEGURIDAD',
            IdVinculacionLaboral:
              idVinculacionLaboral || null,
            IdVinculacionLaboralConsulta:
              idVinculacionLaboral || null,
            EsNuevoDocumentoContratacion: esTipoDocumentalMultiple(tipoId),
            IdTemporalFrontend: `${tipoId}-${Date.now()}-${Math.random()}`,
          };

          if (esTipoDocumentalMultiple(tipoId)) {
            return [
              ...documentosActuales,
              nuevoDocumento,
            ];
          }

          return [
            ...documentosActuales.filter(
              (d) => String(d.IdTipoDocumentacion) !== String(tipoId)
            ),
            nuevoDocumento,
          ];
        });

        toast({
          title: 'Documento cargado correctamente',
        });

        if (input) input.value = '';
      } catch (error) {
        console.error('Error cargando documento:', error);
        toast({
          title: 'Error al cargar documento',
          variant: 'destructive',
        });

        if (input) input.value = '';
      }
    };

    reader.readAsDataURL(file);
  };


  const handleFileUploadContratacion = (e, tipoId) => {
    if (soloLectura) return;

    const file = e.target.files[0];
    if (!file) return;

    const input = e.target;
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const base64Completo = event.target.result || '';
        const base64 = String(base64Completo).split(',')[1] || '';

        const nuevoDocumento = {
          IdTipoDocumentacion: tipoId,
          Nombre: file.name,
          DocumentoBase64: base64,
          Formato: file.type || 'application/pdf',
          NombreArchivo: file.name,
          EsNuevoDocumentoContratacion: true,
          IdTemporalFrontend: `${tipoId}-${Date.now()}-${Math.random()}`,
        };

        setDocumentos((prev) => {
          const documentosActuales = Array.isArray(prev) ? prev : [];

          if (esTipoDocumentalMultiple(tipoId)) {
            return [
              ...documentosActuales,
              nuevoDocumento,
            ];
          }

          return [
            ...documentosActuales.filter(
              (doc) =>
                String(doc.IdTipoDocumentacion) !== String(tipoId)
            ),
            nuevoDocumento,
          ];
        });

        toast({
          title: 'Documento listo para guardar',
          description: 'Pulsa Guardar documentos para registrar el archivo.',
        });
      } catch (error) {
        console.error(
          'Error preparando documento de contratación:',
          error
        );

        toast({
          title: 'Error al preparar documento',
          description: 'No fue posible leer el archivo seleccionado.',
          variant: 'destructive',
        });
      } finally {
        if (input) input.value = '';
      }
    };

    reader.onerror = () => {
      toast({
        title: 'Error al leer el archivo',
        description: 'No fue posible procesar el documento seleccionado.',
        variant: 'destructive',
      });

      if (input) input.value = '';
    };

    reader.readAsDataURL(file);
  };

  const esDocumentoRetiroManual = (doc) => {
  const nombre = (doc?.NombreDocumento || '').toUpperCase();

  return (
  nombre.includes('RETIRO ARL') ||
  nombre.includes('LIQUIDACIÓN DE CONTRATO') ||
  nombre.includes('LIQUIDACION DE CONTRATO')
);
};

const recargarDocumentosRetiro = async () => {
  const id =
    aspirante?.idRegistroPersonal ||
    aspirante?.IdRegistroPersonal ||
    aspirante?.id;

  const res = await fetch(`${API_BASE}/retiros-laborales/carpeta-digital/${id}/documentos`);
  const data = await res.json();

  setDocumentos(Array.isArray(data?.data) ? data.data : []);
};

const handleFileUploadRetiro = async (e, doc) => {
  if (soloLectura) return;

  const file = e.target.files[0];
  if (!file) return;

  const input = e.target;

  const idRetiroLaboral =
    doc?.IdRetiroLaboral ||
    doc?.idRetiroLaboral ||
    aspirante?.IdRetiroLaboral ||
    aspirante?.idRetiroLaboral;

  if (!idRetiroLaboral) {
    console.error('No hay IdRetiroLaboral para adjuntar documento de retiro', {
      doc,
      aspirante,
    });

    toast({
      title: 'No se puede adjuntar',
      description: 'Este trabajador no tiene IdRetiroLaboral asociado en la carpeta digital.',
      variant: 'destructive',
    });

    if (input) input.value = '';
    return;
  }

  try {
    const formData = new FormData();

    formData.append('file', file);
    formData.append('IdTipoDocumentoRetiro', doc.IdTipoDocumentoRetiro);

    const response = await fetch(
      `${API_BASE}/rrll/retiro/${idRetiroLaboral}/adjuntos`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error('No fue posible adjuntar el documento.');
    }

    toast({
      title: 'Documento adjuntado correctamente',
    });

    await recargarDocumentosRetiro();

    if (input) input.value = '';
  } catch (error) {
    console.error('Error adjuntando documento de retiro:', error);

    toast({
      title: 'Error al adjuntar documento',
      description: error.message || 'No fue posible adjuntar el documento.',
      variant: 'destructive',
    });

    if (input) input.value = '';
  }
};

const recargarDocumentosActivos = async () => {
  const id =
    aspirante?.IdRegistroPersonal ||
    aspirante?.idRegistroPersonal ||
    aspirante?.id_registro_personal ||
    aspirante?.id;

  const res = await listarDocumentosActivos(id);
  setDocumentos(Array.isArray(res) ? res : []);
};

const obtenerExtensionDocumentoActivo = (doc) => {
  const nombre = String(doc?.Nombre || doc?.NombreArchivo || '').toLowerCase();
  const match = nombre.match(/\.[a-z0-9]+$/i);

  if (match) return match[0];

  const formato = String(doc?.Formato || '').toLowerCase().trim();

  const extensionPorMime = {
    'application/pdf': '.pdf',
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'application/vnd.ms-excel': '.xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
    'audio/mpeg': '.mp3',
    'audio/wav': '.wav',
    'audio/x-wav': '.wav',
    'audio/mp4': '.m4a',
    'audio/x-m4a': '.m4a',
    'audio/ogg': '.ogg',
  };

  return extensionPorMime[formato] || '';
};

const esAudioActivo = (doc) =>
  ['.mp3', '.wav', '.m4a', '.ogg'].includes(
    obtenerExtensionDocumentoActivo(doc)
  );

const esExcelActivo = (doc) =>
  ['.xls', '.xlsx'].includes(obtenerExtensionDocumentoActivo(doc));

const esWordActivo = (doc) =>
  ['.doc', '.docx'].includes(obtenerExtensionDocumentoActivo(doc));

const reproducirAudioActivo = async (doc) => {
  try {
    if (!doc?.IdDocumento) {
      return toast({ title: 'No hay audio para reproducir' });
    }

    const data = await obtenerDocumentoActivo(doc.IdDocumento);
    const documento = {
      ...data,
      DocumentoBase64: data.DocumentoBase64,
    };

    const blob = crearBlobDocumento(documento);

    if (!blob) {
      return toast({ title: 'No hay audio para reproducir' });
    }

    const url = URL.createObjectURL(blob);
    const ventana = window.open('', '_blank');

    if (!ventana) {
      URL.revokeObjectURL(url);
      throw new Error('El navegador bloqueó la ventana de reproducción.');
    }

    const nombreSeguro = String(
      data?.Nombre || doc?.Nombre || 'Audio'
    )
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

    ventana.document.write(`
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="utf-8" />
          <title>Reproducir audio</title>
          <style>
            body {
              margin: 0;
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              background: #f8fafc;
              font-family: Arial, sans-serif;
            }
            .contenedor {
              width: min(720px, 90vw);
              background: white;
              border: 1px solid #e5e7eb;
              border-radius: 18px;
              padding: 28px;
              box-shadow: 0 12px 30px rgba(0, 0, 0, 0.08);
            }
            h2 {
              margin: 0 0 18px;
              color: #065f46;
            }
            p {
              margin: 0 0 18px;
              color: #475569;
              word-break: break-word;
            }
            audio {
              width: 100%;
            }
          </style>
        </head>
        <body>
          <div class="contenedor">
            <h2>Reproducción de audio</h2>
            <p>${nombreSeguro}</p>
            <audio controls autoplay src="${url}"></audio>
          </div>
        </body>
      </html>
    `);

    ventana.document.close();

    setTimeout(() => URL.revokeObjectURL(url), 60 * 60 * 1000);
  } catch (error) {
    console.error('Error reproduciendo audio activo:', error);
    toast({
      title: 'Error al reproducir audio',
      description: error.message || 'No fue posible reproducir el audio.',
      variant: 'destructive',
    });
  }
};

const verDocumentoActivo = async (doc) => {
  try {
    if (esExcelActivo(doc)) {
      return toast({
        title: 'Archivo Excel',
        description: 'Este tipo de archivo se encuentra disponible para descarga.',
      });
    }

    if (esWordActivo(doc)) {
      return toast({
        title: 'Archivo Word',
        description: 'Este tipo de archivo se encuentra disponible para descarga.',
      });
    }

    if (esAudioActivo(doc)) {
      return reproducirAudioActivo(doc);
    }

    const data = await obtenerDocumentoActivo(doc.IdDocumento);

    verDocumento({
      ...data,
      DocumentoBase64: data.DocumentoBase64,
    });
  } catch (error) {
    console.error('Error visualizando documento activo:', error);
    toast({
      title: 'Error al visualizar documento',
      description: error.message || 'No fue posible abrir el documento.',
      variant: 'destructive',
    });
  }
};

const descargarDocumentoActivo = async (doc) => {
  try {
    const data = await obtenerDocumentoActivo(doc.IdDocumento);

    descargarDocumento({
      ...data,
      DocumentoBase64: data.DocumentoBase64,
    });
  } catch (error) {
    console.error('Error descargando documento activo:', error);
    toast({
      title: 'Error al descargar documento',
      description: error.message || 'No fue posible descargar el documento.',
      variant: 'destructive',
    });
  }
};

const handleFileUploadActivo = async (e, idTipoDocumentacion) => {

  const file = e.target.files[0];
  if (!file) return;

  const input = e.target;
  const reader = new FileReader();

  reader.onload = async (event) => {
    try {
      const base64 = String(event.target.result || '').split(',')[1] || '';

      const idRegistroPersonal =
        aspirante?.IdRegistroPersonal ||
        aspirante?.idRegistroPersonal ||
        aspirante?.id_registro_personal ||
        aspirante?.id;

      const response = await subirDocumentosActivos({
        idRegistroPersonal,
        documentos: [
          {
            IdTipoDocumentacion: idTipoDocumentacion,
            Nombre: file.name,
            Formato: file.type || 'application/pdf',
            DocumentoCargado: base64,
          },
        ],
      });

      if (!response.ok) throw new Error('No fue posible cargar el documento activo');

      toast({ title: 'Documento activo cargado correctamente' });
      await recargarDocumentosActivos();

      if (input) input.value = '';
    } catch (error) {
      console.error('Error cargando documento activo:', error);
      toast({
        title: 'Error al cargar documento activo',
        variant: 'destructive',
      });

      if (input) input.value = '';
    }
  };

  reader.readAsDataURL(file);
};

const eliminarDocumentoActivoFront = async (idDocumento) => {
  
  const confirmar = window.confirm('¿Seguro que deseas eliminar este documento activo?');
  if (!confirmar) return;

  try {
    const response = await eliminarDocumentoActivo(idDocumento);

    if (!response.ok) throw new Error('No fue posible eliminar el documento activo');

    toast({ title: 'Documento activo eliminado correctamente' });
    await recargarDocumentosActivos();
  } catch (error) {
    console.error('Error eliminando documento activo:', error);
    toast({
      title: 'Error al eliminar documento activo',
      variant: 'destructive',
    });
  }
};

 const renderCarpetaActivos = () => (
  <div className="py-4">
    {loading ? (
      <div className="py-14 text-center text-gray-500">
        Cargando documentos activos...
      </div>
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-h-[55vh] overflow-y-auto pr-2">
        {documentos.map((grupo) => {
          const docsGrupo = Array.isArray(grupo.documentos) ? grupo.documentos : [];
          const hasFile = docsGrupo.length > 0;

          return (
            <div
              key={grupo.IdTipoDocumentacion}
              className="border-2 border-emerald-200 rounded-2xl p-6 bg-white/90 shadow-lg flex flex-col justify-between h-full w-full hover:shadow-2xl transition-shadow duration-200"
            >
              <div>
                <h4 className="font-bold text-emerald-900 mb-3 text-base leading-tight tracking-wide">
                  {grupo.tipo_documento}
                </h4>

                <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4 border shadow-sm ${hasFile ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-red-100 text-red-700 border-red-300'}`}>
                  {hasFile ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  {hasFile ? `${docsGrupo.length} documento(s)` : 'Sin archivos'}
                </div>
              </div>

              <div className="space-y-3">
              {!['91', '90', '36'].includes(String(grupo.IdTipoDocumentacion)) && (
                  <div className="relative">
                    <input
                      type="file"
                      id={`file-activo-${grupo.IdTipoDocumentacion}-${aspirante.id}`}
                      className="hidden"
                      onChange={(e) => handleFileUploadActivo(e, grupo.IdTipoDocumentacion)}
                      accept={
                        permiteFormatosAmpliadosActivo(grupo.IdTipoDocumentacion)
                          ? ACCEPT_ACTIVOS_FORMATOS_AMPLIADOS
                          : '.pdf,image/*'
                      }
                    />

                    <label
                      htmlFor={`file-activo-${grupo.IdTipoDocumentacion}-${aspirante.id}`}
                      className="cursor-pointer flex items-center justify-center w-full px-3 py-2 border-2 border-emerald-300 shadow-sm text-sm font-semibold rounded-xl text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                    >
                      <Upload className="w-4 h-4 mr-2" /> Adjuntar documento
                    </label>
                  </div>
                )}
                {hasFile ? (
                  <div className="space-y-2">
                    {docsGrupo.map((doc) => (
                      <div
                        key={doc.IdDocumento}
                        className="flex items-center gap-2 border border-gray-200 bg-gray-50 rounded-lg px-3 py-2"
                      >
                        <span className="flex-1 text-sm font-semibold text-gray-700 truncate">
                          {doc.Nombre || 'Documento activo'}
                        </span>

                        {(esAudioActivo(doc) ||
                          esDocumentoVisualizableActivo(doc)) &&
                          !esExcelActivo(doc) &&
                          !esWordActivo(doc) && (
                            <button
                              type="button"
                              title={esAudioActivo(doc) ? 'Reproducir' : 'Ver'}
                              className="text-blue-700 hover:text-blue-900"
                              onClick={() => verDocumentoActivo(doc)}
                            >
                              {esAudioActivo(doc) ? (
                                <Play className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          )}

                        <button
                          type="button"
                          title="Descargar"
                          className="text-emerald-700 hover:text-emerald-900"
                          onClick={() => descargarDocumentoActivo(doc)}
                        >
                          <Download className="w-4 h-4" />
                        </button>

                      {!['91', '90', '36'].includes(String(grupo.IdTipoDocumentacion)) && (
                          <button
                            type="button"
                            title="Eliminar"
                            className="text-red-700 hover:text-red-900"
                            onClick={() => eliminarDocumentoActivoFront(doc.IdDocumento)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 italic">
                    Sin documentos adjuntos
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    )}
  </div>
);

const renderCarpetaBienestar = () => {
  const grupoBienestar = Array.isArray(documentos)
    ? documentos.find((grupo) => String(grupo.IdTipoDocumentacion) === '91')
    : null;

  const docsGrupo = Array.isArray(grupoBienestar?.documentos)
    ? grupoBienestar.documentos
    : [];

  const hasFile = docsGrupo.length > 0;

  return (
    <div className="py-4">
      {loading ? (
        <div className="py-14 text-center text-gray-500">
          Cargando documentos de bienestar...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 max-h-[55vh] overflow-y-auto pr-2">
          <div className="border-2 border-emerald-200 rounded-2xl p-6 bg-white/90 shadow-lg flex flex-col justify-between h-full w-full hover:shadow-2xl transition-shadow duration-200">
            <div>
              <h4 className="font-bold text-emerald-900 mb-3 text-base leading-tight tracking-wide">
                Bienestar
              </h4>

              <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4 border shadow-sm ${hasFile ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-red-100 text-red-700 border-red-300'}`}>
                {hasFile ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {hasFile ? `${docsGrupo.length} documento(s)` : 'Sin archivos'}
              </div>
            </div>

            <div className="space-y-3">
              <div className="relative">
                <input
                  type="file"
                  id={`file-bienestar-91-${aspirante.id}`}
                  className="hidden"
                  onChange={(e) => handleFileUploadActivo(e, 91)}
                  accept={ACCEPT_ACTIVOS_FORMATOS_AMPLIADOS}
                />

                <label
                  htmlFor={`file-bienestar-91-${aspirante.id}`}
                  className="cursor-pointer flex items-center justify-center w-full px-3 py-2 border-2 border-emerald-300 shadow-sm text-sm font-semibold rounded-xl text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                >
                  <Upload className="w-4 h-4 mr-2" /> Adjuntar documento
                </label>
              </div>

              {hasFile ? (
                <div className="space-y-2">
                  {docsGrupo.map((doc) => (
                    <div
                      key={doc.IdDocumento}
                      className="flex items-center gap-2 border border-gray-200 bg-gray-50 rounded-lg px-3 py-2"
                    >
                      <span className="flex-1 text-sm font-semibold text-gray-700 truncate">
                        {doc.Nombre || 'Documento bienestar'}
                      </span>

                      {!esExcelActivo(doc) && !esWordActivo(doc) && (
                        <button
                          type="button"
                          title={esAudioActivo(doc) ? 'Reproducir' : 'Ver'}
                          className="text-blue-700 hover:text-blue-900"
                          onClick={() => verDocumentoActivo(doc)}
                        >
                          {esAudioActivo(doc) ? (
                            <Play className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      )}

                      <button type="button" title="Descargar" className="text-emerald-700 hover:text-emerald-900" onClick={() => descargarDocumentoActivo(doc)}>
                        <Download className="w-4 h-4" />
                      </button>

                      <button type="button" title="Eliminar" className="text-red-700 hover:text-red-900" onClick={() => eliminarDocumentoActivoFront(doc.IdDocumento)}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">
                  Sin documentos adjuntos
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const renderCarpetaHSE = () => {
  const grupoHSE = Array.isArray(documentos)
    ? documentos.find((grupo) => String(grupo.IdTipoDocumentacion) === '90')
    : null;

  const docsGrupo = Array.isArray(grupoHSE?.documentos)
    ? grupoHSE.documentos
    : [];

  const hasFile = docsGrupo.length > 0;

  return (
    <div className="py-4">
      {loading ? (
        <div className="py-14 text-center text-gray-500">
          Cargando documentos HSE...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 max-h-[55vh] overflow-y-auto pr-2">
          <div className="border-2 border-emerald-200 rounded-2xl p-6 bg-white/90 shadow-lg flex flex-col justify-between h-full w-full hover:shadow-2xl transition-shadow duration-200">
            <div>
              <h4 className="font-bold text-emerald-900 mb-3 text-base leading-tight tracking-wide">
                HSE
              </h4>

              <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4 border shadow-sm ${hasFile ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-red-100 text-red-700 border-red-300'}`}>
                {hasFile ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {hasFile ? `${docsGrupo.length} documento(s)` : 'Sin archivos'}
              </div>
            </div>

            <div className="space-y-3">
              <div className="relative">
                <input
                  type="file"
                  id={`file-hse-90-${aspirante.id}`}
                  className="hidden"
                  onChange={(e) => handleFileUploadActivo(e, 90)}
                  accept={ACCEPT_ACTIVOS_FORMATOS_AMPLIADOS}
                />

                <label
                  htmlFor={`file-hse-90-${aspirante.id}`}
                  className="cursor-pointer flex items-center justify-center w-full px-3 py-2 border-2 border-emerald-300 shadow-sm text-sm font-semibold rounded-xl text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                >
                  <Upload className="w-4 h-4 mr-2" /> Adjuntar documento
                </label>
              </div>

              {hasFile ? (
                <div className="space-y-2">
                  {docsGrupo.map((doc) => (
                    <div
                      key={doc.IdDocumento}
                      className="flex items-center gap-2 border border-gray-200 bg-gray-50 rounded-lg px-3 py-2"
                    >
                      <span className="flex-1 text-sm font-semibold text-gray-700 truncate">
                        {doc.Nombre || 'Documento HSE'}
                      </span>

                      {!esExcelActivo(doc) && !esWordActivo(doc) && (
                        <button
                          type="button"
                          title={esAudioActivo(doc) ? 'Reproducir' : 'Ver'}
                          className="text-blue-700 hover:text-blue-900"
                          onClick={() => verDocumentoActivo(doc)}
                        >
                          {esAudioActivo(doc) ? (
                            <Play className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      )}

                      <button type="button" title="Descargar" className="text-emerald-700 hover:text-emerald-900" onClick={() => descargarDocumentoActivo(doc)}>
                        <Download className="w-4 h-4" />
                      </button>

                      <button type="button" title="Eliminar" className="text-red-700 hover:text-red-900" onClick={() => eliminarDocumentoActivoFront(doc.IdDocumento)}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">
                  Sin documentos adjuntos
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const renderCarpetaSaludOcupacional = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-4 max-h-[50vh] overflow-y-auto pr-2">
    {documentosSaludOcupacional.map((req) => {
      const documentosTipo = Array.isArray(documentos)
        ? documentos.filter(
            (doc) => String(doc?.IdTipoDocumentacion) === String(req.id)
          )
        : [];

      const documentosDisponibles = documentosTipo.filter(
        (doc) =>
          doc?.DocumentoBase64 ||
          doc?.DocumentoCargado ||
          doc?.IdDocumento
      );

      const hasFile = documentosDisponibles.length > 0;

      return (
        <div
          key={req.id}
          className="border-2 border-emerald-200 rounded-2xl p-6 bg-white/90 shadow-lg flex flex-col justify-between h-full group w-full hover:shadow-2xl transition-shadow duration-200"
        >
          <div>
            <h4 className="font-bold text-emerald-900 mb-3 text-base leading-tight min-h-[40px] tracking-wide flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
              {req.label}
            </h4>

            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4 border shadow-sm ${hasFile ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-red-100 text-red-700 border-red-300'}`}>
              {hasFile ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {hasFile
                ? documentosDisponibles.length > 1
                  ? `${documentosDisponibles.length} documento(s)`
                  : 'Disponible'
                : 'No disponible'}
            </div>
          </div>

          <div className="space-y-3">
            {hasFile ? (
              <div className="space-y-3">
                {documentosDisponibles.map((doc, index) => {
                  const esDocumentoActivo = !!doc?.IdDocumento && !doc?.DocumentoBase64 && !doc?.DocumentoCargado;

                  return (
                    <div
                      key={doc?.IdDocumento || `${req.id}-${index}`}
                      className="border border-gray-200 bg-gray-50 rounded-xl p-3"
                    >
                      <p
                        className="text-xs text-gray-600 font-semibold truncate mb-2"
                        title={doc?.Nombre || doc?.NombreArchivo}
                      >
                        {doc?.Nombre || doc?.NombreArchivo || `Documento ${index + 1}`}
                      </p>

                      <div className="flex flex-col gap-2 w-full">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-blue-700 border-blue-300 hover:bg-blue-100 px-3 h-auto w-full font-semibold"
                          onClick={() =>
                            esDocumentoActivo
                              ? verDocumentoActivo(doc)
                              : verDocumento(doc)
                          }
                        >
                          <Eye className="w-4 h-4 mr-2" /> Ver
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-emerald-700 border-emerald-300 hover:bg-emerald-100 px-3 h-auto w-full font-semibold"
                          onClick={() =>
                            esDocumentoActivo
                              ? descargarDocumentoActivo(doc)
                              : descargarDocumento(doc)
                          }
                        >
                          <Download className="w-4 h-4 mr-2" /> Descargar
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-500 italic">Sin archivo</p>
            )}
          </div>
        </div>
      );
    })}
  </div>
);

  const renderCarpetaRetiro = () => (
    <div className="py-4">
      {loading ? (
        <div className="py-14 text-center text-gray-500">
          Cargando documentos de retiro...
        </div>
      ) : documentos.length === 0 ? (
        <div className="py-14 flex flex-col items-center justify-center text-center">
          <div className="w-20 h-20 rounded-2xl bg-white border border-gray-200 flex items-center justify-center mb-4 shadow-sm">
            <Folder className={`w-10 h-10 ${colorIcono}`} />
          </div>

          <h3 className="text-xl font-bold text-gray-800">
            Documentos de Retiro
          </h3>

          <p className="text-sm text-gray-500 mt-2 max-w-md">
            Este trabajador aún no tiene retiro laboral registrado.
          </p>
        </div>
      ) : (
        <div>
          <div className={`mb-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${pendientesRetiro > 0 ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
            {pendientesRetiro > 0 ? <AlertCircle className="h-5 w-5 shrink-0" /> : <CheckCircle2 className="h-5 w-5 shrink-0" />}
            {pendientesRetiro > 0
              ? `${pendientesRetiro} documento(s) de retiro sin archivo adjunto`
              : 'Todos los documentos de retiro listados tienen archivo adjunto'}
          </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-h-[50vh] overflow-y-auto pr-2">
          {documentos.map((doc) => {
            const hasFile = !!doc?.Adjuntado;

            return (
              <div
                key={doc.IdTipoDocumentoRetiro}
                className="border-2 border-red-200 rounded-2xl p-6 bg-white/90 shadow-lg flex flex-col justify-between h-full group w-full hover:shadow-2xl transition-shadow duration-200"
              >
                <div>
                  <h4 className="font-bold text-red-800 mb-3 text-base leading-tight min-h-[40px] tracking-wide flex items-center gap-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-red-400"></span>
                    {doc.NombreDocumento}
                  </h4>

                  <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4 border shadow-sm ${hasFile ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-red-100 text-red-700 border-red-300'}`}>
                    {hasFile ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    {hasFile ? 'Adjuntado' : 'Sin archivo'}
                  </div>
                </div>
                <div className="space-y-3">
                  {!hasFile && !soloLectura && esDocumentoRetiroManual(doc) && (
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="file"
                          id={`file-retiro-${doc.IdTipoDocumentoRetiro}-${aspirante.id}`}
                          className="hidden"
                          onChange={(e) => handleFileUploadRetiro(e, doc)}
                          accept=".pdf,image/*,.doc,.docx,.xls,.xlsx,.mp3,.wav,.m4a,.ogg"
                        />

                        <label
                          htmlFor={`file-retiro-${doc.IdTipoDocumentoRetiro}-${aspirante.id}`}
                          className="cursor-pointer flex items-center justify-center w-full px-3 py-2 border-2 border-red-300 shadow-sm text-sm font-semibold rounded-xl text-red-700 bg-red-50 hover:bg-red-100 transition-colors"
                        >
                          <Upload className="w-4 h-4 mr-2" /> Adjuntar
                        </label>
                      </div>
                    </div>
                  )}

                  {hasFile && (
                    <div className="flex flex-col gap-2 w-full">
                      {!esExcelRetiro(doc) && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-blue-700 border-blue-300 hover:bg-blue-100 px-3 h-auto w-full font-semibold"
                          onClick={() => verDocumentoRetiro(doc)}
                        >
                          {esAudioRetiro(doc) ? (
                            <>
                              <Play className="w-4 h-4 mr-2" /> Reproducir
                            </>
                          ) : (
                            <>
                              <Eye className="w-4 h-4 mr-2" /> Ver
                            </>
                          )}
                        </Button>
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-emerald-700 border-emerald-300 hover:bg-emerald-100 px-3 h-auto w-full font-semibold"
                        onClick={() => descargarDocumentoRetiro(doc)}
                      >
                        <Download className="w-4 h-4 mr-2" /> Descargar
                      </Button>
                    </div>
                  )}

                  <p className="text-xs text-gray-500 truncate h-4 italic">
                    {hasFile
                      ? doc.NombreArchivoOriginal || doc.NombreArchivo || 'Documento disponible'
                      : 'Sin archivo adjunto'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        </div>
      )}
    </div>
  );

  // Indicadores visuales: se calculan con los mismos catálogos de cada pestaña.
  // No modifican los documentos ni los servicios existentes.
  const documentosParaIndicadores = Array.isArray(documentos) ? documentos : [];
  const existeTipo = (id) => documentosParaIndicadores.some(
    (doc) => String(doc?.IdTipoDocumentacion) === String(id)
  );
  // El catálogo visible y el contador de Aspirante deben usar el mismo filtro.
  // Tratamiento de datos (73) corresponde exclusivamente a Selección.
  const documentosIngresoVisibles = (docTypeConfigIngreso?.list || []).filter(
    (req) => String(req.id) !== '73' &&
      !/^tratamiento de datos$/i.test(String(req.nombre || req.label || '').trim())
  );
  const pendientesIngreso = documentosIngresoVisibles.filter(
    (req) => !existeTipo(req.id)
  ).length;
  const pendientesSeleccion = (docTypeConfigSeguridad?.list || []).filter(
    (req) => !existeTipo(req.id) && !(String(req.id) === '73' && existeTipo('42'))
  ).length;
  const pendientesContratacion = listaDocumentosContratacion.filter(
    (req) => !documentosParaIndicadores.some(
      (doc) => String(doc?.IdTipoDocumentacion) === String(req.id) &&
        Boolean(doc?.DocumentoBase64 || doc?.DocumentoCargado)
    )
  ).length;

  // Retiro: contar únicamente las tarjetas devueltas por el servicio de
  // carpeta digital que actualmente aparecen como 'Sin archivo'.
  // No se presume obligatoriedad para documentos condicionales.
  const pendientesRetiro = esCarpetaRetiro
    ? documentosParaIndicadores.filter((doc) => doc && !doc.Adjuntado).length
    : 0;

  const indicadorPendientes = (cantidad) => (
    <span
      className={`ml-2 inline-flex min-w-[26px] h-7 items-center justify-center rounded-full px-2 text-sm font-extrabold shadow-sm border ${
        cantidad > 0
          ? 'bg-red-600 text-white border-red-700'
          : 'bg-emerald-700 text-white border-emerald-800'
      }`}
      title={cantidad > 0 ? `${cantidad} tipo(s) documental(es) pendiente(s)` : 'Sin pendientes'}
      aria-label={cantidad > 0 ? `${cantidad} pendientes` : 'Sin pendientes'}
    >
      {loading ? '…' : cantidad > 0 ? cantidad : <CheckCircle2 className="w-4 h-4" />}
    </span>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
          className={
            esCarpetaOperaciones
              ? 'w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] max-h-[calc(100vh-1rem)] overflow-hidden rounded-2xl border-0 p-0 shadow-2xl sm:max-w-[850px] sm:rounded-3xl'
              : `left-2 right-2 top-1/2 w-auto min-w-0 max-w-none -translate-y-1/2 translate-x-0 max-h-[calc(100dvh-1rem)] overflow-y-auto overflow-x-hidden rounded-2xl border-0 p-0 shadow-2xl sm:left-1/2 sm:right-auto sm:w-[calc(100vw-2rem)] ${esCarpetaIngreso ? 'sm:max-w-[1000px]' : 'sm:max-w-[850px]'} sm:-translate-x-1/2 sm:max-h-[90vh] sm:rounded-3xl`
          }
        >
        <div className="min-w-0 w-full overflow-x-hidden rounded-t-3xl bg-gradient-to-br from-yellow-50 via-white to-emerald-50 px-0 pt-0 pb-0">
          <div
              className={
                esCarpetaOperaciones
                  ? 'border-b border-emerald-100 px-4 pb-3 pt-5 sm:px-8 sm:pb-4 sm:pt-8'
                  : 'min-w-0 border-b border-emerald-100 px-3 pb-3 pt-5 sm:px-8 sm:pb-4 sm:pt-8'
              }
            >
            <DialogHeader>
              <DialogTitle
                className={
                  esCarpetaOperaciones
                    ? 'flex min-w-0 items-center gap-3 break-words pr-6 text-xl font-extrabold leading-tight text-emerald-700 drop-shadow-sm sm:gap-4 sm:text-3xl'
                    : 'flex w-full min-w-0 items-start gap-2 break-words pr-6 text-lg font-extrabold leading-tight text-emerald-700 drop-shadow-sm sm:items-center sm:gap-4 sm:pr-0 sm:text-3xl'
                }
              >
                <Folder
                  className={
                    esCarpetaOperaciones
                      ? `h-7 w-7 shrink-0 sm:h-10 sm:w-10 ${colorIcono}`
                      : `h-7 w-7 shrink-0 sm:h-10 sm:w-10 ${colorIcono}`
                  }
                />
                <span className="min-w-0 flex-1 whitespace-normal break-words">{tituloModal}</span>
                {esCarpetaRetiro && documentosParaIndicadores.length > 0 && indicadorPendientes(pendientesRetiro)}
              </DialogTitle>

              <DialogDescription
                  className={
                    esCarpetaOperaciones
                      ? 'mt-2 break-words pr-4 text-sm leading-relaxed text-gray-600 sm:text-lg'
                      : 'mt-2 min-w-0 whitespace-normal break-words text-sm leading-relaxed text-gray-600 sm:text-lg'
                  }
                >
                Gestiona la documentación para{' '}
                <span className="font-semibold text-emerald-800">
                  {`${aspirante?.nombres || ''} ${aspirante?.apellidos || ''}`.trim().toUpperCase()}
                </span>.
              </DialogDescription>

              {mostrarEmpresaCarpeta && (
                <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 sm:px-4">
                  <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Empresa contratante
                  </span>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${empresaVisible.className}`}
                  >
                    {empresaVisible.codigo}
                  </span>
                  <span className="min-w-0 break-words text-sm font-semibold text-gray-800">
                    {empresaVisible.nombre}
                  </span>
                </div>
              )}

              {(idVinculacionLaboral || esHistorico) && esCarpetaIngreso && (
                <div
                  className={`mt-3 rounded-xl border px-4 py-3 ${
                    esHistorico
                      ? 'bg-slate-50 border-slate-200'
                      : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  <div className="font-semibold text-sm text-gray-800">
                    {esHistorico
                      ? `Carpeta histórica${numeroCiclo ? ` · Ciclo ${numeroCiclo}` : ''}`
                      : `Carpeta activa${numeroCiclo ? ` · Ciclo ${numeroCiclo}` : ''}`}
                  </div>

                  <div className="text-xs text-gray-500 mt-1">
                    {esHistorico
                      ? `Solo consulta. Esta documentación pertenece a un ciclo anterior${
                          estadoVinculacion
                            ? ` con estado ${estadoVinculacion}`
                            : ''
                        }.`
                      : 'Documentación correspondiente al proceso laboral actual.'}
                  </div>
                </div>
              )}

              {soloLectura && (
                <p className="text-sm text-gray-500 mt-2">
                  Modo consulta: en la carpeta digital solo se permite visualizar y descargar documentos.
                </p>
              )}
            </DialogHeader>

            {esCarpetaIngreso && (
              <Tabs value={tab} onValueChange={setTab} className="mt-4 w-full min-w-0 sm:mt-6">
                <TabsList className="mb-2 grid h-auto w-full min-w-0 grid-cols-1 gap-1 rounded-xl border border-emerald-100 bg-emerald-50 p-1 shadow-sm sm:grid-cols-3 sm:gap-2">
                  <TabsTrigger value="ingreso" className="min-w-0 whitespace-normal rounded-lg px-2 py-2 text-xs font-semibold w-full sm:px-2 sm:text-sm lg:text-base data-[state=active]:bg-yellow-400 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:border-yellow-500 data-[state=active]:border">
                    Documentos de Aspirante {indicadorPendientes(pendientesIngreso)}
                  </TabsTrigger>

                  <TabsTrigger value="seguridad" className="min-w-0 whitespace-normal rounded-lg px-2 py-2 text-xs font-semibold w-full sm:px-2 sm:text-sm lg:text-base data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:border-orange-600 data-[state=active]:border">
                    Documentos de Selección {indicadorPendientes(pendientesSeleccion)}
                  </TabsTrigger>

                  <TabsTrigger value="contratacion" className="min-w-0 whitespace-normal rounded-lg px-2 py-2 text-xs font-semibold w-full sm:px-2 sm:text-sm lg:text-base data-[state=active]:bg-emerald-500 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:border-emerald-600 data-[state=active]:border">
                    Documentos de Contratación {indicadorPendientes(pendientesContratacion)}
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            )}
          </div>

          <div
              className={
                esCarpetaOperaciones
                  ? 'min-w-0 overflow-hidden px-3 pb-2 pt-2 sm:px-8'
                  : 'w-full min-w-0 overflow-x-hidden px-3 pb-2 pt-2 sm:px-8'
              }
            >
            {esCarpetaActivos && renderCarpetaActivos()}
            {esCarpetaBienestar && renderCarpetaBienestar()}
            {esCarpetaHSE && renderCarpetaHSE()}
            {esCarpetaSaludOcupacional && renderCarpetaSaludOcupacional()}

            {esCarpetaRetiro && renderCarpetaRetiro()}

            {esCarpetaOperaciones && (

  <div className="grid min-w-0 grid-cols-1 gap-3 overflow-y-auto overflow-x-hidden py-3 pr-0 sm:grid-cols-2 sm:gap-6 sm:py-4 sm:pr-2 max-h-[calc(100vh-17rem)] sm:max-h-[50vh]">
    {[
      { id: 3, label: 'Hoja de vida' },
      { id: 4, label: 'Documento de identidad' },
      { id: 65, label: 'Carnet de la empresa' },
      { id: 27, label: 'Certificado EPS' },
      { id: 26, label: 'Certificado ARL' },
      { id: 36, label: 'Entrega de dotación' },
      { id: 41, label: 'Vacunación COVID' },
      { id: 35, label: 'Vacunación tétano Hepatitis' },
      { id: 6, label: 'Consulta Antecedentes Policía' },
      { id: 7, label: 'Consulta Procuraduría' },
      { id: 8, label: 'Consulta Contraloría' },
      { id: 9, label: 'Consulta Rama Judicial' },
    ].map((req) => {
      const doc = Array.isArray(documentos)
        ? documentos.find(d => String(d.IdTipoDocumentacion) === String(req.id))
        : null;

      const hasFile = !!doc && (doc.DocumentoBase64 || doc.DocumentoCargado);

      return (
        <div
          key={req.id}
          className="group flex h-full w-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border-2 border-emerald-200 bg-white/90 p-4 shadow-lg transition-shadow duration-200 hover:shadow-2xl sm:p-6"
        >
          <div>
            <h4 className="mb-3 flex min-w-0 items-start gap-2 break-words text-sm font-bold leading-tight tracking-wide text-emerald-900 sm:min-h-[40px] sm:text-base">
              <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-400"></span>
              {req.label}
            </h4>

            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4 border shadow-sm ${hasFile ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-red-100 text-red-700 border-red-300'}`}>
              {hasFile ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {hasFile ? 'Adjuntado' : 'No disponible'}
            </div>
          </div>

          <div className="space-y-3">
            {hasFile && (
              <div className="flex flex-col gap-2 w-full">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 w-full border-blue-300 px-3 font-semibold text-blue-700 hover:bg-blue-100"
                  onClick={() => verDocumento(doc)}
                >
                  <Eye className="w-4 h-4 mr-2" /> Ver
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 w-full border-emerald-300 px-3 font-semibold text-emerald-700 hover:bg-emerald-100"
                  onClick={() => descargarDocumento(doc)}
                >
                  <Download className="w-4 h-4 mr-2" /> Descargar
                </Button>
              </div>
            )}

            <p className="min-w-0 break-all text-xs italic leading-relaxed text-gray-500">
              {hasFile ? doc.Nombre : 'Sin archivo'}
            </p>
          </div>
        </div>
      );
    })}
  </div>
)}

            {esCarpetaIngreso && (
              <Tabs value={tab} onValueChange={setTab} className="w-full">
                <TabsContent value="ingreso">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-4 max-h-[50vh] overflow-y-auto pr-2">
                    {documentosIngresoVisibles.map((req) => {
                      const doc = Array.isArray(documentos)
                        ? documentos.find(d => String(d.IdTipoDocumentacion) === String(req.id))
                        : null;

                      const hasFile = !!doc;

                      let accept = '.pdf,image/*';

                      if (req.id === 'fotoAspirante') accept = 'image/*';
                      if (req.id === 'reciboPublico') accept = '.pdf,image/*';

                      return (
                        <div key={req.id} className="border-2 border-yellow-200 rounded-2xl p-6 bg-white/90 shadow-lg flex flex-col justify-between h-full group w-full hover:shadow-2xl transition-shadow duration-200">
                          <div>
                            <h4 className="font-bold text-emerald-800 mb-3 text-base leading-tight min-h-[40px] tracking-wide flex items-center gap-2">
                              <span className="inline-block w-2 h-2 rounded-full bg-yellow-400"></span>
                              {req.nombre || req.label}
                            </h4>

                            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4 border shadow-sm ${hasFile ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-red-100 text-red-700 border-red-300'}`}>
                              {hasFile ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                              {hasFile ? 'Adjuntado' : 'Falta adjuntar'}
                            </div>
                          </div>

                          <div className="space-y-3">
                            {!hasFile && !soloLectura && (
                              <div className="flex gap-2">
                                <div className="relative flex-1">
                                  <input
                                    type="file"
                                    id={`file-ingreso-${req.id}-${aspirante.id}`}
                                    className="hidden"
                                    onChange={(e) => handleFileUpload(e, req.id)}
                                    accept={accept}
                                  />

                                  <label
                                    htmlFor={`file-ingreso-${req.id}-${aspirante.id}`}
                                    className="cursor-pointer flex items-center justify-center w-full px-3 py-2 border-2 border-yellow-300 shadow-sm text-sm font-semibold rounded-xl text-yellow-700 bg-yellow-50 hover:bg-yellow-100 transition-colors"
                                  >
                                    <Upload className="w-4 h-4 mr-2" /> Cargar
                                  </label>
                                </div>
                              </div>
                            )}

                            {hasFile && (
                              <div className="flex flex-col gap-2 w-full">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="text-blue-700 border-blue-300 hover:bg-blue-100 px-3 h-auto w-full font-semibold"
                                  onClick={() => verDocumento(doc)}
                                >
                                  <Eye className="w-4 h-4 mr-2" /> Ver
                                </Button>

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="text-emerald-700 border-emerald-300 hover:bg-emerald-100 px-3 h-auto w-full font-semibold"
                                  onClick={() => descargarDocumento(doc)}
                                >
                                  <Download className="w-4 h-4 mr-2" /> Descargar
                                </Button>

                                {!soloLectura && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="text-red-700 border-red-300 hover:bg-red-100 px-3 h-auto w-full font-semibold"
                                    onClick={() => removeDocument(req.id)}
                                  >
                                    <Trash2 className="w-4 h-4 mr-2" /> Eliminar
                                  </Button>
                                )}
                              </div>
                            )}

                            <p className="text-xs text-gray-500 truncate h-4 italic">
                              {hasFile ? doc.Nombre : 'Sin archivo'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </TabsContent>

                <TabsContent value="seguridad">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-4 max-h-[50vh] overflow-y-auto pr-2">
                    {docTypeConfigSeguridad?.list?.map((req) => {
                      const documentosArray = Array.isArray(documentos) ? documentos : [];

                      const documentosDelTipo = documentosArray.filter(
                        (d) =>
                          String(d?.IdTipoDocumentacion) ===
                          String(req.id)
                      );

                      if (Number(req.id) === 21) {
                        const pruebas = documentosDelTipo.filter(d => d.OrigenCarpetaDigital === 'SEGURIDAD');
                        const editable = !soloLectura && !esHistorico;
                        return (
                          <div key={req.id} className="border-2 border-orange-200 rounded-2xl p-6 bg-white shadow-lg w-full">
                            <h4 className="font-bold text-orange-800 mb-3">{req.nombre || req.label}</h4>
                            <p className="text-sm mb-3">{pruebas.length} documento(s)</p>
                            {editable && <>
                              <input type="file" multiple accept={extensionesPruebas} id={`pruebas-carpeta-${obtenerIdRegistroPersonal()}`} className="hidden" disabled={procesandoPruebas || loading} onChange={cargarPruebasCarpeta} />
                              <label htmlFor={`pruebas-carpeta-${obtenerIdRegistroPersonal()}`} className="cursor-pointer flex justify-center items-center border rounded-xl p-2 text-orange-700"><Upload className="w-4 h-4 mr-2" />{procesandoPruebas ? 'Procesando...' : 'Adjuntar documentos'}</label>
                            </>}
                            <div className="space-y-2 mt-3 max-h-64 overflow-y-auto">
                              {pruebas.map((doc, i) => (
                                <div key={`${doc.IdDocumento}-${i}`} className="border rounded-lg p-2">
                                  <p className="text-xs break-all">{doc.Nombre || doc.NombreArchivo}</p>
                                  <div className="flex gap-1 mt-1">
                                    {/\.(pdf|jpg|jpeg|png|gif|webp|bmp)$/i.test(doc.Nombre || doc.NombreArchivo || '') && /^(application\/pdf|image\/(jpeg|png|gif|webp|bmp))$/i.test(obtenerMimeDocumento(doc)) && <Button type="button" variant="ghost" size="sm" title="Ver" onClick={() => verDocumento(doc)}><Eye className="w-4 h-4 text-blue-700" /></Button>}
                                    <Button type="button" variant="ghost" size="sm" title="Descargar" onClick={() => descargarDocumento(doc)}><Download className="w-4 h-4 text-emerald-700" /></Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }

                      const docMismoCicloYSeleccion =
                        idVinculacionLaboral
                          ? documentosDelTipo.find(
                              (d) =>
                                d?.OrigenCarpetaDigital === 'SEGURIDAD' &&
                                String(
                                  d?.IdVinculacionLaboral ??
                                  d?.IdVinculacionLaboralConsulta ??
                                  ''
                                ) ===
                                  String(idVinculacionLaboral)
                            )
                          : null;

                      const docSeleccion = documentosDelTipo.find(
                        (d) =>
                          d?.OrigenCarpetaDigital === 'SEGURIDAD'
                      );

                      const docDirecto =
                        docMismoCicloYSeleccion ||
                        docSeleccion ||
                        documentosDelTipo[0] ||
                        null;

                      const documentosFirma42 = String(req.id) === '73'
                        ? documentosArray.filter(
                            (d) =>
                              String(d?.IdTipoDocumentacion) === '42'
                          )
                        : [];

                      const docFirma42MismoCicloYSeleccion =
                        idVinculacionLaboral
                          ? documentosFirma42.find(
                              (d) =>
                                d?.OrigenCarpetaDigital === 'SEGURIDAD' &&
                                String(
                                  d?.IdVinculacionLaboral ??
                                  d?.IdVinculacionLaboralConsulta ??
                                  ''
                                ) ===
                                  String(idVinculacionLaboral)
                            )
                          : null;

                      const docFirma42Seleccion =
                        documentosFirma42.find(
                          (d) =>
                            d?.OrigenCarpetaDigital === 'SEGURIDAD'
                        );

                      const docFirma42 =
                        docFirma42MismoCicloYSeleccion ||
                        docFirma42Seleccion ||
                        documentosFirma42[0] ||
                        null;

                                      // La firma digital (42) no es el documento de tratamiento (73).
                      const esTratamientoDatos = String(req.id) === '73';
                      const doc = docDirecto;
                      const hasFile = esTratamientoDatos
                        ? !!(docDirecto?.DocumentoBase64 || docDirecto?.DocumentoCargado)
                        : !!docDirecto;
                      const puedeGenerarTratamiento = esTratamientoDatos && !hasFile && !!docFirma42 && !soloLectura && !esHistorico;

                      return (
                        <div key={req.id} className="border-2 border-orange-200 rounded-2xl p-6 bg-white/90 shadow-lg flex flex-col justify-between h-full group w-full hover:shadow-2xl transition-shadow duration-200">
                          <div>
                            <h4 className="font-bold text-orange-800 mb-3 text-base leading-tight min-h-[40px] tracking-wide flex items-center gap-2">
                              <span className="inline-block w-2 h-2 rounded-full bg-orange-400"></span>
                              {req.nombre || req.label}
                            </h4>

                            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4 border shadow-sm ${hasFile ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-red-100 text-red-700 border-red-300'}`}>
                              {hasFile ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                              {hasFile ? 'Adjuntado' : puedeGenerarTratamiento ? 'Pendiente de generar' : 'Falta adjuntar'}
                            </div>
                          </div>

                          <div className="space-y-3">
                            {!hasFile && !soloLectura && (
                              <div className="flex gap-2">
                                <div className="relative flex-1">
                                  <input
                                    type="file"
                                    id={`file-seguridad-${req.id}-${aspirante.id}`}
                                    className="hidden"
                                    onChange={(e) => handleFileUpload(e, req.id)}
                                    accept=".pdf,image/*"
                                  />

                                  <label
                                    htmlFor={`file-seguridad-${req.id}-${aspirante.id}`}
                                    className="cursor-pointer flex items-center justify-center w-full px-3 py-2 border-2 border-orange-300 shadow-sm text-sm font-semibold rounded-xl text-orange-700 bg-orange-50 hover:bg-orange-100 transition-colors"
                                  >
                                    <Upload className="w-4 h-4 mr-2" /> Cargar
                                  </label>
                                </div>
                              </div>
                            )}

                            {(hasFile || (!soloLectura && puedeGenerarTratamiento)) && (
                              <div className="flex flex-col gap-2 w-full">
                                {hasFile && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="text-blue-700 border-blue-300 hover:bg-blue-100 px-3 h-auto w-full font-semibold"
                                    onClick={() => verDocumento(doc)}
                                  >
                                    <Eye className="w-4 h-4 mr-2" /> Ver
                                  </Button>
                                )}

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="text-emerald-700 border-emerald-300 hover:bg-emerald-100 px-3 h-auto w-full font-semibold"
                                  disabled={puedeGenerarTratamiento && generandoTratamientoDatos}
                                  onClick={() =>
                                    puedeGenerarTratamiento
                                      ? handleDescargarTratamientoDatos()
                                      : descargarDocumento(doc)
                                  }
                                >
                                  <Download className="w-4 h-4 mr-2" />
                                  {puedeGenerarTratamiento
                                    ? (generandoTratamientoDatos ? 'Generando y adjuntando...' : 'Generar y adjuntar')
                                    : 'Descargar'}
                                </Button>

                                {!soloLectura && !esTratamientoDatos && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="text-red-700 border-red-300 hover:bg-red-100 px-3 h-auto w-full font-semibold"
                                    onClick={() => removeDocument(req.id)}
                                  >
                                    <Trash2 className="w-4 h-4 mr-2" /> Eliminar
                                  </Button>
                                )}
                              </div>
                            )}

                            <p className="text-xs text-gray-500 truncate h-4 italic">
                              {hasFile ? (doc?.Nombre || 'Documento disponible') : 'Sin archivo'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </TabsContent>

                <TabsContent value="contratacion">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-4 max-h-[50vh] overflow-y-auto pr-2">
                    {listaDocumentosContratacion.map((req) => {
                      const esMultiple = esTipoDocumentalMultiple(req.id);

                      const documentosTipo = Array.isArray(documentos)
                        ? documentos.filter(
                            (doc) =>
                              String(doc.IdTipoDocumentacion) === String(req.id)
                          )
                        : [];

                      const documentosVisibles = esMultiple
                        ? documentosTipo
                        : documentosTipo.slice(0, 1);

                      const hasFile = documentosVisibles.some(
                        (doc) => doc.DocumentoBase64 || doc.DocumentoCargado
                      );

                      return (
                        <div
                          key={req.id}
                          className="border-2 border-emerald-200 rounded-2xl p-6 bg-white/90 shadow-lg flex flex-col justify-between h-full group w-full hover:shadow-2xl transition-shadow duration-200"
                        >
                          <div>
                            <h4 className="font-bold text-emerald-900 mb-3 text-base leading-tight min-h-[40px] tracking-wide flex items-center gap-2">
                              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
                              {req.nombre || req.label}
                            </h4>

                            <div
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4 border shadow-sm ${
                                hasFile
                                  ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
                                  : 'bg-red-100 text-red-700 border-red-300'
                              }`}
                            >
                              {hasFile ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <AlertCircle className="w-4 h-4" />
                              )}

                              {hasFile
                                ? esMultiple
                                  ? `${documentosVisibles.length} documento(s)`
                                  : 'Adjuntado'
                                : 'Falta adjuntar'}
                            </div>
                          </div>

                          <div className="space-y-3">
                            {!soloLectura && (esMultiple || !hasFile) && (
                              <div className="flex gap-2">
                                <div className="relative flex-1">
                                  <input
                                    type="file"
                                    id={`file-contratacion-${req.id}-${aspirante.id}`}
                                    className="hidden"
                                    onChange={(e) => handleFileUploadContratacion(e, req.id)}
                                    accept=".pdf,image/*"
                                  />

                                  <label
                                    htmlFor={`file-contratacion-${req.id}-${aspirante.id}`}
                                    className="cursor-pointer flex items-center justify-center w-full px-3 py-2 border-2 border-emerald-300 shadow-sm text-sm font-semibold rounded-xl text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                                  >
                                    <Upload className="w-4 h-4 mr-2" />
                                    {esMultiple && hasFile
                                      ? 'Adjuntar otro documento'
                                      : 'Cargar'}
                                  </label>
                                </div>
                              </div>
                            )}

                            {hasFile && (
                              <div className="space-y-3">
                                {documentosVisibles.map((doc, index) => (
                                  <div
                                    key={
                                      doc.IdDocumento ||
                                      doc.IdTemporalFrontend ||
                                      `${req.id}-${index}`
                                    }
                                    className="border border-gray-200 bg-gray-50 rounded-xl p-3"
                                  >
                                    <p
                                      className="text-xs text-gray-600 font-semibold truncate mb-2"
                                      title={doc.Nombre || doc.NombreArchivo}
                                    >
                                      {doc.Nombre ||
                                        doc.NombreArchivo ||
                                        `Documento ${index + 1}`}
                                    </p>

                                    <div className="flex flex-col gap-2 w-full">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="text-blue-700 border-blue-300 hover:bg-blue-100 px-3 h-auto w-full font-semibold"
                                        onClick={() => verDocumento(doc)}
                                      >
                                        <Eye className="w-4 h-4 mr-2" /> Ver
                                      </Button>

                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="text-emerald-700 border-emerald-300 hover:bg-emerald-100 px-3 h-auto w-full font-semibold"
                                        onClick={() => descargarDocumento(doc)}
                                      >
                                        <Download className="w-4 h-4 mr-2" />
                                        Descargar
                                      </Button>

                                      {!soloLectura && (
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          className="text-red-700 border-red-300 hover:bg-red-100 px-3 h-auto w-full font-semibold"
                                          onClick={() =>
                                            esMultiple
                                              ? eliminarDocumentoContratacionFront(doc)
                                              : eliminarDocumentoIndividualContratacion(doc, req.id)
                                          }
                                        >
                                          <Trash2 className="w-4 h-4 mr-2" />
                                          Eliminar
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {!hasFile && (
                              <p className="text-xs text-gray-500 truncate h-4 italic">
                                Sin archivo
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {!soloLectura && (
                    <div className="flex justify-end mt-4">
                      <Button
                        variant="default"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-2 rounded-xl shadow-md"
                        onClick={() =>
                          handleEnviarDocumentosContratacion(documentos)
                        }
                      >
                        Guardar documentos
                      </Button>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            )}
          </div>
        </div>

        <DialogFooter
            className={
              esCarpetaOperaciones
                ? 'flex shrink-0 justify-end rounded-b-2xl border-t border-emerald-100 bg-gradient-to-r from-emerald-50 to-yellow-50 px-3 py-3 sm:rounded-b-3xl sm:px-8 sm:py-4'
                : 'flex justify-end rounded-b-2xl border-t border-emerald-100 bg-gradient-to-r from-emerald-50 to-yellow-50 px-3 py-3 sm:rounded-b-3xl sm:px-8 sm:py-4'
            }
          >
          <Button
            variant="outline"
            onClick={onClose}
            className={
            esCarpetaOperaciones
              ? 'min-h-11 w-full rounded-xl border-emerald-300 bg-white px-6 py-2 text-base font-semibold text-emerald-700 shadow-sm hover:bg-emerald-50 sm:w-auto sm:px-8 sm:text-lg'
              : 'min-h-11 w-full rounded-xl border-emerald-300 bg-white px-6 py-2 text-base font-semibold text-emerald-700 shadow-sm hover:bg-emerald-50 sm:w-auto sm:px-8 sm:text-lg'
          }
          >
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DocumentUploadModal;