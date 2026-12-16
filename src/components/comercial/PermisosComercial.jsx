
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import { useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { obtenerPermisosComercial } from "@/services/comercialService";

const inicial = {
  cargando: true,
  error: false,
  puedeAcceder: false,
  puedeCrearLead: false,
  puedeConsultar: false,
  puedeGestionar: false,
  puedeAsignarPermisos: false,
};

const Contexto = createContext(inicial);

export const usePermisosComercial = () =>
  useContext(Contexto);

export const PermisosComercialProvider = ({ children }) => {
  const { user } = useAuth();
  const { pathname } = useLocation();

  const [permisos, setPermisos] = useState({ ...inicial, tokenValidado: null });

  const solicitud = useRef(0);
  const controlador = useRef(null);

  const tokenSesion = user
    ? localStorage.getItem("token")
    : null;

  const actualizar = useCallback(async () => {
    const id = ++solicitud.current;

    controlador.current?.abort();

    if (!tokenSesion) {
      setPermisos({
        ...inicial,
        cargando: false,
      });
      return;
    }

    const controller = new AbortController();
    controlador.current = controller;

    // Conservar la interfaz durante la revalidación de la misma sesión.
    setPermisos((prev) =>
      prev.tokenValidado === tokenSesion && !prev.error
        ? prev
        : { ...inicial, tokenValidado: null }
    );

    try {
      const datos = await obtenerPermisosComercial(
        controller.signal
      );

      if (
        id !== solicitud.current ||
        tokenSesion !== localStorage.getItem("token")
      ) {
        return;
      }

      const puedeAcceder =
        datos?.puede_acceder === true;

      const puedeConsultar =
        puedeAcceder &&
        datos?.puede_consultar === true;

      setPermisos({
        tokenValidado: tokenSesion,
        cargando: false,
        error: false,

        puedeAcceder,

        puedeCrearLead:
          puedeAcceder &&
          datos?.puede_crear_lead === true,

        puedeConsultar,

        puedeGestionar:
          puedeConsultar &&
          datos?.puede_gestionar === true,

        puedeAsignarPermisos:
          puedeAcceder &&
          datos?.puede_asignar_permisos === true,
      });
    } catch (error) {
      if (
        error?.name === "AbortError" ||
        id !== solicitud.current ||
        tokenSesion !== localStorage.getItem("token")
      ) {
        return;
      }

      setPermisos({
        ...inicial,
        cargando: false,
        error: true,
        tokenValidado: tokenSesion,
      });
    }
  }, [tokenSesion]);

  useEffect(() => {
    actualizar();

    const visible = () => {
      if (document.visibilityState === "visible") {
        actualizar();
      }
    };

    window.addEventListener("focus", actualizar);

    document.addEventListener(
      "visibilitychange",
      visible
    );

    return () => {
      solicitud.current++;
      controlador.current?.abort();

      window.removeEventListener(
        "focus",
        actualizar
      );

      document.removeEventListener(
        "visibilitychange",
        visible
      );
    };
  }, [actualizar, pathname]);

  const permisosVigentes =
    !tokenSesion
      ? { ...inicial, cargando: false }
      : permisos.tokenValidado === tokenSesion
        ? permisos
        : inicial;

  return (
    <Contexto.Provider
      key={tokenSesion || "sin-sesion"}
      value={{
        cargando: permisosVigentes.cargando,
        error: permisosVigentes.error,
        puedeAcceder: permisosVigentes.puedeAcceder,
        puedeCrearLead: permisosVigentes.puedeCrearLead,
        puedeConsultar: permisosVigentes.puedeConsultar,
        puedeGestionar: permisosVigentes.puedeGestionar,
        puedeAsignarPermisos: permisosVigentes.puedeAsignarPermisos,
        actualizar,
      }}
    >
      {children}
    </Contexto.Provider>
  );
};
