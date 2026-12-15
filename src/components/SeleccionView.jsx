import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { motion } from 'framer-motion';
import { Search, Filter, UserCheck, Eye, ChevronLeft, ChevronRight, ArrowUpDown, FileText, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { getEstadoInfo, ALL_STATUS_OPTIONS_SELECCION } from '@/utils/statusUtils';
import { useAspirantes } from '@/hooks/useAspirantes';
import { useAuth } from '@/context/AuthContext';
import StatusUpdateModal from '@/components/modals/StatusUpdateModal';
import AspiranteDetailModal from '@/components/modals/AspiranteDetailModal';

const SeleccionView = () => {
  const { user } = useAuth();
  const esSuperAdministrador = user?.role === 'Super Administrador';
  const { aspirantes, total, loading, error, updateAspirante, loadAspirantes, token } = useAspirantes({ paginadoSeleccion: true });
  const [consultaPendiente, setConsultaPendiente] = useState(true);
  // Empresas de RQ activas: dato de consulta, sin alterar el aspirante ni su vinculacion laboral.
  const [empresasPorRQ, setEmpresasPorRQ] = useState({});
  
  // Filter UI State
  const [estadoFilter, setEstadoFilter] = useState('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [perfilFilter, setPerfilFilter] = useState('todos');
  const [perfiles, setPerfiles] = useState([]);
  const [errorPerfiles, setErrorPerfiles] = useState('');
  useEffect(() => {
    if (!token) return;
    const abort = new AbortController();
    const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
    setErrorPerfiles('');
    fetch(`${apiBase}/aspirantes/perfiles-seleccion`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      signal: abort.signal,
    }).then(async response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      if (!Array.isArray(json.data)) throw new Error('Catálogo inválido');
      if (!abort.signal.aborted) setPerfiles(json.data);
    }).catch(error => {
      if (!abort.signal.aborted) setErrorPerfiles('No se pudo cargar el catálogo de perfiles.');
    });
    return () => abort.abort();
  }, [token]);
  
  // Modals State
  const [statusModalState, setStatusModalState] = useState({ isOpen: false, aspirante: null, newStatus: null });
  const [detailModalState, setDetailModalState] = useState({ isOpen: false, aspirante: null });
  
    const [reintegroLoadingId, setReintegroLoadingId] = useState(null);
  // Pagination & Sorting State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'ascending' });

  // Los filtros y la paginación se aplican en el backend, antes de descargar filas.
  const estadosSeleccion = {
    NUEVO: 18,
    ENTREVISTA: 19,
    'ENTREVISTA JEFE INMEDIATO': 20,
    EXAMENES: 21,
    SEGURIDAD: 22,
    'AVANZA A CONTRATACION': 24,
    REFERENCIACION: 26,
    'DESISTE DEL PROCESO': 27,
    RECHAZADO: 28,
  };
  const estadoNormalizado = estadoFilter.trim().toUpperCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const idEstado = estadosSeleccion[estadoNormalizado];

  useEffect(() => {
    let vigente = true;
    setConsultaPendiente(true);
    const timer = setTimeout(async () => {
      await loadAspirantes({
        limit: itemsPerPage,
        offset: (currentPage - 1) * itemsPerPage,
        idEstado,
        idPerfilRQ: perfilFilter === "todos" ? undefined : perfilFilter,
        search: searchTerm,
        fechaDesde: dateFilter,
        fechaHasta: dateFilter,
      });
      if (vigente) setConsultaPendiente(false);
    }, 300);
    return () => { vigente = false; clearTimeout(timer); };
  }, [currentPage, itemsPerPage, idEstado, searchTerm, dateFilter, perfilFilter, loadAspirantes]);

  const cargandoListado = loading || consultaPendiente;
  useEffect(() => {
    if (!cargandoListado && !error) {
      const ultimaPagina = Math.max(1, Math.ceil(total / itemsPerPage));
      if (currentPage > ultimaPagina) setCurrentPage(ultimaPagina);
    }
  }, [cargandoListado, error, total, itemsPerPage, currentPage]);

  // Handlers
  const handleStatusChangeRequest = (aspirante, newStatus) => {
    if (aspirante.estado === newStatus) return;
    setStatusModalState({ isOpen: true, aspirante, newStatus });
  };

  const confirmStatusUpdate = async (details) => {
    const { aspirante, newStatus } = statusModalState;
    const newHistoryEntry = {
        estado: newStatus,
        fecha: new Date().toISOString(),
        ...details
    };
    const updatedAspirante = {
        ...aspirante,
        estado: newStatus,
        historialEstados: aspirante.historialEstados ? [...aspirante.historialEstados, newHistoryEntry] : [newHistoryEntry]
    };
    await updateAspirante(updatedAspirante);
    await loadAspirantes();
    toast({ title: "✅ Estado Actualizado", description: `El aspirante ha sido movido a "${getEstadoInfo(newStatus).label}".` });
    setStatusModalState({ isOpen: false, aspirante: null, newStatus: null });
  };

  const openDetailModal = (aspirante) => {
    // Los datos de empresa de la RQ son solo de consulta: no se guardan
    // sobre RegistroPersonal ni reemplazan una vinculacion laboral real.
    const idRegistro = aspirante?.IdRegistroPersonal ?? aspirante?.idRegistroPersonal ?? aspirante?.id;
    const empresaRQ = empresasPorRQ[String(idRegistro)] || null;
    const idEmpresaRQ = Number(empresaRQ?.IdEmpresaContratante);
    const idEmpresaExistente = Number(
      aspirante?.IdEmpresaContratante ?? aspirante?.idEmpresaContratante ??
      aspirante?.vinculacionActual?.IdEmpresaContratante ?? 0
    );
    const tieneVinculacionLaboral = Boolean(
      aspirante?.IdVinculacionLaboral ?? aspirante?.idVinculacionLaboral ??
      aspirante?.vinculacionActual?.IdVinculacionLaboral
    );

    // En aspirantes sin empresa identificada se pasa la empresa comprobada
    // de su RQ activa. El objeto original permanece intacto.
    const aspiranteParaDetalle = (
      !tieneVinculacionLaboral &&
      ![1, 2].includes(idEmpresaExistente) &&
      [1, 2].includes(idEmpresaRQ)
    ) ? {
      ...aspirante,
      IdEmpresaContratante: idEmpresaRQ,
      CodigoEmpresaContratante: empresaRQ.CodigoEmpresaContratante || '',
      NombreEmpresaContratante: empresaRQ.NombreEmpresaContratante || '',
      IdRQOperaciones: empresaRQ.IdRQOperaciones,
    } : aspirante;

    setDetailModalState({ isOpen: true, aspirante: aspiranteParaDetalle });
  };

  const handleDetailSave = async (updatedAspiranteData) => {
      await updateAspirante(updatedAspiranteData);
      await loadAspirantes();
      toast({ title: "💾 Información Actualizada", description: "Los detalles del aspirante han sido guardados." });
      setDetailModalState({ isOpen: false, aspirante: null });
  };

  const esEstadoRetirado = (estado) => {
    const normalizado = String(estado ?? '')
      .trim()
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return normalizado === 'RETIRADO' || normalizado === '35';
  };

  const obtenerUsuarioReintegro = () => {
    const candidatos = [
      localStorage.getItem('usuario'),
      localStorage.getItem('username'),
      localStorage.getItem('user'),
      localStorage.getItem('currentUser'),
    ];

    for (const valor of candidatos) {
      if (!valor) continue;

      try {
        const parsed = JSON.parse(valor);

        if (parsed && typeof parsed === 'object') {
          const usuario =
            parsed.username ||
            parsed.usuario ||
            parsed.email ||
            parsed.nombreUsuario ||
            parsed.name ||
            parsed.sub;

          if (usuario && String(usuario).trim()) {
            return String(usuario).trim().slice(0, 120);
          }
        }
      } catch (_) {
        const limpio = String(valor).trim();

        if (limpio && limpio.length <= 120) {
          return limpio;
        }
      }
    }

    return 'seleccion_frontend';
  };

  const leerErrorApi = async (response) => {
    const data = await response.json().catch(() => null);

    if (!data) {
      return `Error del servidor (${response.status}).`;
    }

    const detail = data?.detail;

    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }

    if (detail && typeof detail === 'object') {
      const mensaje = detail?.mensaje || '';
      const motivos = Array.isArray(detail?.motivos) ? detail.motivos : [];

      return [mensaje, ...motivos].filter(Boolean).join(' ');
    }

    return data?.mensaje || `Error del servidor (${response.status}).`;
  };

  const handleIniciarReintegro = async (aspirante) => {
    const idRegistroPersonal =
      aspirante?.IdRegistroPersonal ??
      aspirante?.idRegistroPersonal ??
      aspirante?.id ??
      null;

    if (!idRegistroPersonal) {
      toast({
        title: 'No se pudo iniciar el reintegro',
        description: 'No se encontró el IdRegistroPersonal del trabajador.',
        variant: 'destructive',
      });
      return;
    }

    if (!esEstadoRetirado(aspirante?.estado)) {
      toast({
        title: 'Reintegro no disponible',
        description: 'La acción solo está disponible para trabajadores retirados.',
        variant: 'destructive',
      });
      return;
    }

    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    const headers = {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    setReintegroLoadingId(idRegistroPersonal);

    try {
      const validarResponse = await fetch(
        `${apiBase}/reintegros/validar/${idRegistroPersonal}`,
        {
          method: 'GET',
          headers,
        }
      );

      if (!validarResponse.ok) {
        throw new Error(await leerErrorApi(validarResponse));
      }

      const validacion = await validarResponse.json();

      if (!validacion?.puedeReintegrarse) {
        const motivos = Array.isArray(validacion?.motivosBloqueo)
          ? validacion.motivosBloqueo.filter(Boolean)
          : [];

        toast({
          title: 'No es posible iniciar el reintegro',
          description:
            motivos.length > 0
              ? motivos.join(' ')
              : validacion?.mensaje || 'El trabajador no cumple las condiciones para iniciar un reintegro.',
          variant: 'destructive',
        });
        return;
      }

      const nombreCompleto = `${aspirante?.nombres || ''} ${aspirante?.apellidos || ''}`.trim();
      const confirmado = window.confirm(
        `¿Deseas iniciar el reintegro de ${nombreCompleto || 'este trabajador'}?\n\n` +
        'Se abrirá un nuevo ciclo laboral de reintegro. El retiro anterior permanecerá intacto.'
      );

      if (!confirmado) {
        return;
      }

      const iniciarResponse = await fetch(
        `${apiBase}/reintegros/iniciar/${idRegistroPersonal}`,
        {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            UsuarioActualizacion: obtenerUsuarioReintegro(),
          }),
        }
      );

      if (!iniciarResponse.ok) {
        throw new Error(await leerErrorApi(iniciarResponse));
      }

      const resultado = await iniciarResponse.json();

      toast({
        title: 'Reintegro iniciado',
        description:
          resultado?.mensaje ||
          'El reintegro fue iniciado correctamente. El trabajador debe actualizar nuevamente su información en Aspirante.',
      });

      await loadAspirantes();
    } catch (error) {
      console.error('[SeleccionView] Error iniciando reintegro:', error);

      toast({
        title: 'Error iniciando reintegro',
        description:
          error?.message ||
          'No fue posible iniciar el reintegro. No se realizaron cambios adicionales desde la interfaz.',
        variant: 'destructive',
      });
    } finally {
      setReintegroLoadingId(null);
    }
  };

  // Sorting Logic
  const handleSort = (key) => {
    let direction = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
        direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const sortedData = useMemo(() => {
    let sortableItems = [...aspirantes];
    if (sortConfig.key !== null) {
        sortableItems.sort((a, b) => {
            if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'ascending' ? -1 : 1;
            if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'ascending' ? 1 : -1;
            return 0;
        });
    }
    return sortableItems;
  }, [aspirantes, sortConfig]);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = cargandoListado || error ? [] : sortedData;
  // Consulta solo los candidatos visibles sin ID de empresa, o sin nombre.
  // El nombre en el listado por si solo no basta para generar los PDF.
  // No consulta RQ para reemplazar la empresa de una vinculacion laboral real.
  const idsSinEmpresa = currentItems
    .filter((item) => {
      const tieneVinculacionLaboral = Boolean(
        item.IdVinculacionLaboral ?? item.idVinculacionLaboral ??
        item.vinculacionActual?.IdVinculacionLaboral
      );
      const idEmpresa = Number(item.IdEmpresaContratante ?? item.idEmpresaContratante ?? 0);
      const tieneNombre = Boolean(
        item.NombreEmpresa || item.nombreEmpresa || item.EmpresaContratante ||
        item.empresaContratante || item.NombreEmpresaContratante || item.nombreEmpresaContratante
      );
      return !tieneVinculacionLaboral && (![1, 2].includes(idEmpresa) || !tieneNombre);
    })
    .map((item) => item.IdRegistroPersonal ?? item.idRegistroPersonal ?? item.id)
    .filter((id) => id !== null && id !== undefined && id !== '')
    .map(String);
  const claveIdsSinEmpresa = [...new Set(idsSinEmpresa)].sort().join(',');

  useEffect(() => {
    if (!token || !claveIdsSinEmpresa) return;
    let cancelado = false;
    const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
    const ids = claveIdsSinEmpresa.split(',');

    const consultarEmpresas = async () => {
      const resultados = await Promise.all(ids.map(async (id) => {
        try {
          const respuesta = await fetch(
            `${apiBase}/seleccion/rq/candidatos/${encodeURIComponent(id)}/empresa-contratante`,
            { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } }
          );
          if (!respuesta.ok) {
            console.warn('[SeleccionView] No se pudo consultar empresa de RQ para aspirante', id, respuesta.status);
            return null;
          }
          const json = await respuesta.json();
          const empresaRQ = json?.data || null;
          // Guardar todos los datos verificados por el backend, no solo el nombre.
          return [id, [1, 2].includes(Number(empresaRQ?.IdEmpresaContratante))
            ? empresaRQ : null];
        } catch (error) {
          console.warn('[SeleccionView] Error consultando empresa de RQ', id, error);
          return null;
        }
      }));
      if (!cancelado) {
        setEmpresasPorRQ((anterior) => ({
          ...anterior,
          ...Object.fromEntries(resultados.filter(Boolean)),
        }));
      }
    };
    consultarEmpresas();
    return () => { cancelado = true; };
  }, [claveIdsSinEmpresa, token]);

  const obtenerEmpresaVisible = (item) => {
    const empresaExistente =
      item.NombreEmpresa || item.nombreEmpresa || item.EmpresaContratante ||
      item.empresaContratante || item.NombreEmpresaContratante || item.nombreEmpresaContratante;
    if (empresaExistente) return empresaExistente;
    const id = item.IdRegistroPersonal ?? item.idRegistroPersonal ?? item.id;
    return empresasPorRQ[String(id)]?.NombreEmpresaContratante || '';
  };

  const totalPages = Math.ceil(total / itemsPerPage);
  const paginasVisibles = [...new Set([1, currentPage - 2, currentPage - 1,
    currentPage, currentPage + 1, currentPage + 2, totalPages])]
    .filter(page => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  const paginate = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages && pageNumber !== currentPage) {
      setConsultaPendiente(true);
      setCurrentPage(pageNumber);
    }
  };

  const SortIcon = ({ columnKey }) => {
    if (sortConfig.key !== columnKey) return <ArrowUpDown className="w-4 h-4 ml-2 text-gray-500 opacity-50" />;
    return <ArrowUpDown className={cn("w-4 h-4 ml-2", sortConfig.direction === 'ascending' ? "text-emerald-400" : "text-emerald-400 rotate-180")} />;
  };

  // Descargar el reporte de Selección desde el backend con autenticación JWT.
  const exportToExcel = async () => {
    try {
      if (!token) {
        throw new Error('No hay una sesión activa. Inicia sesión nuevamente para descargar el Excel.');
      }

      const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
      const response = await fetch(`${apiBase}/datos-seleccion/reporte-excel`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Sesión no autorizada o vencida. Inicia sesión nuevamente.');
        }
        if (response.status === 403) {
          throw new Error('Tu usuario no tiene permiso para descargar este reporte.');
        }
        throw new Error(await leerErrorApi(response));
      }

      const blob = await response.blob();
      if (!blob.size) {
        throw new Error('El servidor devolvió un archivo vacío.');
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'reporte_seleccion.xlsx';
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        a.remove();
      }, 1000);

      toast({
        title: '✅ Excel generado',
        description: 'El reporte se descargó correctamente.',
      });
    } catch (error) {
      console.error('[SeleccionView] Error descargando Excel:', error);
      toast({
        title: 'Error descargando el Excel',
        description: error?.message || 'No se pudo generar el archivo.',
        variant: 'destructive',
      });
    }
  };

return (
  <>
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="min-w-0 space-y-6">
        <div className={cn("min-w-0 bg-white rounded-2xl shadow-xl p-8 md:p-4 xl:p-6 border-t-4 border-emerald-600", esSuperAdministrador && "max-md:p-3")}>
          <div className={cn("flex items-center gap-3 mb-6", esSuperAdministrador && "max-md:items-start max-md:gap-2")}>
            <div className="w-12 h-12 shrink-0 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200">
              <UserCheck className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className={cn("text-2xl font-bold text-gray-800", esSuperAdministrador && "max-md:text-lg max-md:leading-tight")}>Selección y Seguimiento</h2>
                <p className="text-sm text-gray-500">Gestiona el flujo completo y detalles de los candidatos.</p>
                <p className="text-xs text-gray-400 mt-1">Token: {token ? `${String(token).slice(0, 8)}…` : 'no disponible'}</p>
            </div>
          </div>

          {/* Search Filters Section */}
          <div className={cn("bg-gray-50 p-5 rounded-xl border border-gray-100 mb-6", esSuperAdministrador && "max-md:p-3")}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-4">
                    <Label className="mb-2 block text-sm font-semibold text-gray-700">Buscar Candidato</Label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input 
                            placeholder="Nombre, apellido o cédula..." 
                            value={searchTerm} 
                            onChange={(e) => { if (e.target.value !== searchTerm) { setConsultaPendiente(true); setCurrentPage(1); setSearchTerm(e.target.value); } }} 
                            className="pl-9 bg-white" 
                        />
                    </div>
                </div>
                <div className="md:col-span-3">
                    <Label className="mb-2 block text-sm font-semibold text-gray-700">Estado del Proceso</Label>
                    <Select value={estadoFilter} onValueChange={(value) => { if (value !== estadoFilter) { setConsultaPendiente(true); setCurrentPage(1); setEstadoFilter(value); } }}>
                        <SelectTrigger className="bg-white">
                            <Filter className="w-4 h-4 mr-2 text-emerald-600" />
                            <SelectValue placeholder="Todos los estados" />
                        </SelectTrigger>
                        <SelectContent>
                        <SelectItem value="todos">Todos los estados</SelectItem>
                        {ALL_STATUS_OPTIONS_SELECCION.map(status => (
                            <SelectItem key={status} value={status}>{getEstadoInfo(status).label}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="md:col-span-3">
                    <Label className="mb-2 block text-sm font-semibold text-gray-700">Fecha de Registro</Label>
                    <Input 
                        type="date" 
                        value={dateFilter} 
                        onChange={(e) => { if (e.target.value !== dateFilter) { setConsultaPendiente(true); setCurrentPage(1); setDateFilter(e.target.value); } }} 
                        className="bg-white"
                    />
                </div>
            </div>
            <div className="mt-4">
              <Label className="mb-2 block text-sm font-semibold text-gray-700">Perfil</Label>
              <Select value={perfilFilter} onValueChange={value => { setConsultaPendiente(true); setCurrentPage(1); setPerfilFilter(value); }}>
                <SelectTrigger className="bg-white"><SelectValue placeholder="Todos los perfiles" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los perfiles</SelectItem>
                  {perfiles.map(p => <SelectItem key={p.IdPerfilRQ} value={String(p.IdPerfilRQ)}>
                    {[[p.CodigoPerfil, p.DescripcionPerfil].filter(Boolean).join(' - '), p.Genero && `Género: ${p.Genero}`, p.NivelEscolaridad && `Escolaridad: ${p.NivelEscolaridad}`, p.Observaciones && `Observaciones: ${p.Observaciones}`].filter(Boolean).join(' | ')}
                  </SelectItem>)}
                </SelectContent>
              </Select>
              {errorPerfiles && <p role="alert" className="text-sm text-red-600">{errorPerfiles}</p>}
            </div>
            {/* Botón de descarga debajo de los filtros */}
            <div className="flex gap-2 mt-6">
              <Button onClick={exportToExcel} variant="outline" className="border-green-400 text-green-700 hover:bg-green-50">Descargar Excel</Button>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 overflow-hidden shadow-sm min-w-0">
            {cargandoListado && (
              <div className="p-6 text-center text-gray-500" role="status">Cargando aspirantes...</div>
            )}
            {!cargandoListado && error && (
              <div className="p-6 text-center text-red-600" role="alert">
                {error}
                <Button variant="outline" className="ml-3" onClick={() => loadAspirantes()}>Reintentar</Button>
              </div>
            )}
            {/* Tarjetas móviles exclusivas de SUPERADMIN. Se reutilizan datos y acciones de la tabla. */}
            {esSuperAdministrador && (
              <div className="space-y-3 p-3 md:hidden">
                {currentItems.map((item) => {
                  const estadoInfo = getEstadoInfo(item.estado);
                  const empresa = obtenerEmpresaVisible(item);
                  const idRegistro = item.IdRegistroPersonal ?? item.idRegistroPersonal ?? item.id;
                  return (
                    <article key={item.id} className="min-w-0 rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
                      <h3 className="break-words text-base font-bold text-gray-900">
                        {item.nombres} {item.apellidos}
                      </h3>
                      <p className="mt-1 break-words text-sm text-gray-600">{empresa || 'Sin asignar'}</p>
                      <dl className="mt-3 space-y-2 text-sm">
                        <div className="rounded-lg bg-gray-50 p-2">
                          <dt className="text-xs font-semibold text-gray-500">Cédula</dt>
                          <dd className="break-all text-gray-900">{item.cedula || '-'}</dd>
                        </div>
                        <div className="rounded-lg bg-gray-50 p-2">
                          <dt className="text-xs font-semibold text-gray-500">Cargo</dt>
                          <dd className="break-words text-gray-900">{item.nombreCargo || 'No especificado'}</dd>
                        </div>
                        <div className="rounded-lg bg-gray-50 p-2">
                          <dt className="text-xs font-semibold text-gray-500">Perfil / Zona</dt>
                          <dd>{item.CodigoPerfil || "Sin asignar"} / {item.NombreZona || "Sin asignar"}</dd>
                        </div>
                        <div className="rounded-lg bg-gray-50 p-2">
                          <dt className="text-xs font-semibold text-gray-500">Fecha de registro</dt>
                          <dd className="text-gray-900">{item.fechaRegistro ? new Date(item.fechaRegistro).toLocaleDateString() : '-'}</dd>
                        </div>
                        <div className="rounded-lg bg-gray-50 p-2">
                          <dt className="mb-1 text-xs font-semibold text-gray-500">Estado</dt>
                          <dd>
                            {estadoInfo.label ? (
                              <span className={cn("inline-flex max-w-full items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold", estadoInfo.color)}>
                                {estadoInfo.icon && <estadoInfo.icon className="h-3 w-3 shrink-0" />}
                                <span className="break-words">{estadoInfo.label}</span>
                              </span>
                            ) : <span className="text-gray-500">Desconocido</span>}
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-3 flex flex-col gap-2">
                        <Button variant="outline" size="sm" className="w-full border-blue-200 text-blue-600 hover:bg-blue-50" onClick={() => openDetailModal(item)}>
                          <Eye className="mr-2 h-4 w-4" /> Ver detalle completo
                        </Button>
                        {esEstadoRetirado(item.estado) && (
                          <Button type="button" variant="outline" size="sm"
                            className="w-full border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                            title="Validar e iniciar reintegro"
                            onClick={() => handleIniciarReintegro(item)}
                            disabled={reintegroLoadingId === idRegistro}>
                            <RefreshCw className={cn("mr-2 h-4 w-4", reintegroLoadingId === idRegistro && "animate-spin")} />
                            {reintegroLoadingId === idRegistro ? 'Procesando...' : 'Iniciar reintegro'}
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })}
                {currentItems.length === 0 && !cargandoListado && !error && (
                  <div className="rounded-xl bg-gray-50 px-3 py-8 text-center text-gray-500">
                    <Search className="mx-auto mb-2 h-8 w-8 text-gray-400" />
                    <p className="font-medium text-gray-900">No se encontraron aspirantes</p>
                    <p className="text-sm">Intenta ajustar los filtros.</p>
                  </div>
                )}
              </div>
            )}
            <div className={cn("overflow-x-auto", esSuperAdministrador && "max-md:hidden")}>
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 md:px-2 xl:px-3 py-3">Empresa</th>
                    <th className="px-6 md:px-2 xl:px-3 py-3">Nombre</th>
                    <th className="px-6 md:px-2 xl:px-3 py-3">Cédula</th>
                    <th className="px-6 md:px-2 xl:px-3 py-3">Cargo</th>
                    <th className="px-6 md:px-2 xl:px-3 py-3">Perfil</th>
                    <th className="px-6 md:px-2 xl:px-3 py-3">Zona</th>
                    <th className="px-6 md:px-2 xl:px-3 py-3">Fecha Registro</th>
                    <th className="px-6 md:px-2 xl:px-3 py-3">Estado</th>
                    <th className="px-6 md:px-2 xl:px-3 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="uppercase">
                  {currentItems.map((item) => {
                    const estadoInfo = getEstadoInfo(item.estado);
                    return (
                      <tr key={item.id} className="bg-white border-b hover:bg-gray-50 transition-colors">
                        <td className="px-6 md:px-2 xl:px-3 py-4">
                          {(() => {
                            const empresa = obtenerEmpresaVisible(item);

                            return empresa ? (
                              <span className="font-medium text-gray-700 normal-case">
                                {empresa}
                              </span>
                            ) : (
                              <span className="text-xs font-medium text-amber-700 normal-case">
                                Sin asignar
                              </span>
                            );
                          })()}
                        </td>
                        <td className="px-6 md:px-2 xl:px-3 py-4 font-medium text-gray-900">{item.nombres} {item.apellidos}</td>
                        <td className="px-6 md:px-2 xl:px-3 py-4 text-gray-600">{item.cedula}</td>
                        <td className="px-6 md:px-2 xl:px-3 py-4 text-gray-600">{item.nombreCargo || 'No especificado'}</td>
                        <td className="px-6 md:px-2 xl:px-3 py-4 text-gray-600" title={item.DescripcionPerfil}>{item.CodigoPerfil || 'Sin asignar'}</td>
                        <td className="px-6 md:px-2 xl:px-3 py-4 text-gray-600">{item.NombreZona || 'Sin asignar'}</td>
                        <td className="px-6 md:px-2 xl:px-3 py-4 text-gray-600 text-sm">
                            {item.fechaRegistro ? new Date(item.fechaRegistro).toLocaleDateString() : '-'}
                        </td>
                        <td className="px-6 md:px-2 xl:px-3 py-4">
                          {estadoInfo.label ? (
                            <span className={cn("inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold cursor-pointer", estadoInfo.color)} onClick={() => handleStatusChangeRequest(item, item.estado)}>
                              {estadoInfo.icon && <estadoInfo.icon className="w-3 h-3" />}
                              {estadoInfo.label}
                            </span>
                          ) : (
                            <span className="text-gray-500">Desconocido</span>
                          )}
                        </td>
                        <td className="px-6 md:px-2 xl:px-3 py-4">
                          <div className="flex items-center justify-end gap-2 md:flex-wrap">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 shrink-0 rounded-lg border-blue-200 text-blue-600 hover:bg-blue-50"
                              title="Ver Detalle Completo"
                              onClick={() => openDetailModal(item)}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>

                            {esEstadoRetirado(item.estado) && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                title="Validar e iniciar reintegro"
                                onClick={() => handleIniciarReintegro(item)}
                                disabled={reintegroLoadingId === item.id}
                              >
                                <RefreshCw
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    reintegroLoadingId === item.id && "animate-spin"
                                  )}
                                />
                                {reintegroLoadingId === item.id
                                  ? 'Procesando...'
                                  : 'Iniciar reintegro'}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                  )})}
                  {currentItems.length === 0 && !cargandoListado && !error && (
                    <tr>
                        <td colSpan="9" className="px-6 py-8 text-center text-gray-500">
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                                    <Search className="w-8 h-8 text-gray-400" />
                                </div>
                                <p className="text-lg font-medium text-gray-900">No se encontraron aspirantes</p>
                                <p className="text-sm text-gray-400">Intenta ajustar los filtros.</p>
                            </div>
                        </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {/* Pagination */}
            {!cargandoListado && !error && total > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-4 border-t border-gray-200 bg-gray-50/50">
                    <div className="text-sm text-gray-500">
                        {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, total)} de {total}
                    </div>
                    <div className="flex gap-1 items-center">
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1}><ChevronLeft className="w-4 h-4" /></Button>
                        {paginasVisibles.map((pagina) => (
                          <Button 
                            key={pagina} 
                            variant={currentPage === pagina ? "default" : "outline"} 
                            size="sm" 
                            className={cn("h-8 w-8 p-0", esSuperAdministrador && "max-md:hidden")}
                            onClick={() => paginate(pagina)}
                          >
                            {pagina}
                          </Button>
                        ))}
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages}><ChevronRight className="w-4 h-4" /></Button>
                    </div>
                </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Status Modal */}
      <StatusUpdateModal 
        isOpen={statusModalState.isOpen}
        onClose={() => setStatusModalState({ isOpen: false, aspirante: null, newStatus: null })}
        onSubmit={confirmStatusUpdate}
        currentStatus={statusModalState.aspirante?.estado}
        newStatus={statusModalState.newStatus}
        aspiranteName={statusModalState.aspirante ? `${statusModalState.aspirante.nombres} ${statusModalState.aspirante.apellidos}` : ''}
      />

      {/* New Comprehensive Detail Modal */}
      <AspiranteDetailModal 
        isOpen={detailModalState.isOpen}
        onClose={() => { setDetailModalState({ isOpen: false, aspirante: null }); loadAspirantes(); }}
        aspirante={detailModalState.aspirante}
        onSave={handleDetailSave}
      />
    </>
  );
};

export default SeleccionView;