
import React from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { usePermisosComercial } from "./PermisosComercial";

const ComercialRoute = ({
  children,
  permiso = "puedeAcceder",
}) => {
  const permisos = usePermisosComercial();

  if (permisos.cargando) {
    return (
      <div className="flex min-h-[300px] items-center justify-center gap-3 text-gray-500">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span>Validando permisos comerciales...</span>
      </div>
    );
  }

  if (permisos.error) {
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-xl border border-amber-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto mb-4 h-10 w-10 text-amber-500" />

        <h2 className="text-xl font-semibold text-gray-800">
          No fue posible validar los permisos
        </h2>

        <p className="mt-3 text-sm text-gray-600">
          Intenta nuevamente para verificar tu acceso al
          módulo Comercial.
        </p>

        <button
          type="button"
          onClick={permisos.actualizar}
          className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const permisosValidos = [
    "puedeAcceder",
    "puedeCrearLead",
    "puedeConsultar",
    "puedeGestionar",
    "puedeAsignarPermisos",
  ];

  if (
    !permisosValidos.includes(permiso) ||
    permisos.puedeAcceder !== true ||
    permisos[permiso] !== true
  ) {
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto mb-4 h-10 w-10 text-red-500" />

        <h2 className="text-xl font-semibold text-gray-800">
          Acceso no autorizado
        </h2>

        <p className="mt-3 text-sm text-gray-600">
          No tienes permisos para acceder a esta
          funcionalidad del módulo Comercial.
        </p>
      </div>
    );
  }

  return children;
};

export default ComercialRoute;
