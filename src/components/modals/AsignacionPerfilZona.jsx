import React, { useEffect, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import {
  listarPerfilesSeleccion,
  listarZonasSeleccion,
  getAsignacionPerfilZona,
  guardarAsignacionPerfilZona,
} from "../../services/seleccionPerfilZonaServiceApi";

const AsignacionPerfilZona = ({
  idRegistroPersonal,
  puedeModificar = false,
}) => {
  const [perfiles, setPerfiles] = useState([]);
  const [zonas, setZonas] = useState([]);

  const [idPerfil, setIdPerfil] = useState("");
  const [idZona, setIdZona] = useState("");

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState(false);

  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState("");

  useEffect(() => {
    let vigente = true;

    const cargarDatos = async () => {
      setCargando(true);
      setErrorCarga(false);
      setMensaje("");
      setIdPerfil("");
      setIdZona("");
      setPerfiles([]);
      setZonas([]);

      try {
        if (!Number(idRegistroPersonal)) {
          throw new Error("No se identificó el aspirante.");
        }

        const [
          perfilesData,
          zonasData,
          asignacionData,
        ] = await Promise.all([
          listarPerfilesSeleccion(),
          listarZonasSeleccion(),
          getAsignacionPerfilZona(idRegistroPersonal),
        ]);

        if (!vigente) return;

        setPerfiles(perfilesData || []);
        setZonas(zonasData || []);

        setIdPerfil(
          asignacionData?.IdPerfilRQ
            ? String(asignacionData.IdPerfilRQ)
            : ""
        );

        setIdZona(
          asignacionData?.IdZonaSeleccion
            ? String(asignacionData.IdZonaSeleccion)
            : ""
        );
      } catch (error) {
        if (!vigente) return;

        setErrorCarga(true);
        setTipoMensaje("error");
        setMensaje(
          error.message ||
            "No fue posible cargar perfil y zona."
        );
      } finally {
        if (vigente) setCargando(false);
      }
    };

    cargarDatos();

    return () => {
      vigente = false;
    };
  }, [idRegistroPersonal]);

  const obtenerTextoPerfil = (perfil) => {
    const codigo = String(perfil.CodigoPerfil ?? "").trim();
    const descripcion = String(perfil.DescripcionPerfil ?? "").trim();
    const genero = String(perfil.Genero ?? "").trim();
    const escolaridad = String(perfil.NivelEscolaridad ?? "").trim();
    const observaciones = String(perfil.Observaciones ?? "").trim();

    return [
      [codigo, descripcion].filter(Boolean).join(" - "),
      genero ? `Género: ${genero}` : "",
      escolaridad ? `Escolaridad: ${escolaridad}` : "",
      observaciones ? `Observaciones: ${observaciones}` : "",
    ].filter(Boolean).join(" | ");
  };

  const handleGuardar = async () => {
    if (
      !puedeModificar ||
      cargando ||
      guardando ||
      errorCarga
    ) {
      return;
    }

    setMensaje("");

    const payload = {};

    if (idPerfil) {
      payload.IdPerfilRQ = Number(idPerfil);
    }

    if (idZona) {
      payload.IdZonaSeleccion = Number(idZona);
    }

    if (Object.keys(payload).length === 0) {
      setTipoMensaje("error");
      setMensaje(
        "Debe seleccionar al menos un perfil o una zona."
      );
      return;
    }

    try {
      setGuardando(true);

      const resultado = await guardarAsignacionPerfilZona(
        idRegistroPersonal,
        payload
      );

      setIdPerfil(
        resultado.IdPerfilRQ
          ? String(resultado.IdPerfilRQ)
          : ""
      );

      setIdZona(
        resultado.IdZonaSeleccion
          ? String(resultado.IdZonaSeleccion)
          : ""
      );

      setTipoMensaje("success");
      setMensaje(
        "Perfil y zona guardados correctamente."
      );
    } catch (error) {
      setTipoMensaje("error");
      setMensaje(
        error.message ||
          "No fue posible guardar la asignación."
      );
    } finally {
      setGuardando(false);
    }
  };

  const perfilSeleccionado = perfiles.find(
    (perfil) => String(perfil.IdPerfilRQ) === idPerfil
  );

  const deshabilitado =
    !puedeModificar ||
    cargando ||
    guardando ||
    errorCarga;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">

      <h3 className="text-lg font-bold text-gray-800 mb-6 border-b pb-2">
        Asignación perfil y zona
      </h3>

      {cargando ? (
        <p className="text-sm text-gray-500">
          Cargando perfiles y zonas...
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-[7fr_3fr] gap-4">

            {/* PERFIL */}
            <div className="min-w-0">

              <label className="block text-sm font-medium text-gray-700 mb-2">
                Perfil
                <span className="text-gray-400 ml-1">
                  (Opcional)
                </span>
              </label>

              <Select
                value={idPerfil}
                disabled={deshabilitado}
                onValueChange={(valor) => {
                  setIdPerfil(valor);
                  setMensaje("");
                }}
              >
                <SelectTrigger className="w-full min-h-10 h-auto py-2 text-left [&>span]:whitespace-normal [&>span]:break-words [&>span]:line-clamp-none">
                  <SelectValue placeholder="Seleccionar perfil" />
                </SelectTrigger>
                <SelectContent position="popper" className="max-h-[min(320px,50vh)] max-w-[calc(100vw-32px)] w-[var(--radix-select-trigger-width)]">
                {idPerfil && !perfilSeleccionado && (
                  <SelectItem value={idPerfil} disabled>
                    Perfil asignado no disponible
                  </SelectItem>
                )}

                {perfiles.map((perfil) => (
                  <SelectItem
                    className="whitespace-normal break-words py-2"
                    key={perfil.IdPerfilRQ}
                    value={String(perfil.IdPerfilRQ)}
                  >
                    {obtenerTextoPerfil(perfil)}
                  </SelectItem>
                ))}
                </SelectContent>
              </Select>

              {perfilSeleccionado && (
                <div className="mt-2 text-sm text-gray-600 break-words">
                  {obtenerTextoPerfil(perfilSeleccionado)}
                </div>
              )}

            </div>

            {/* ZONA */}
            <div className="min-w-0">

              <label className="block text-sm font-medium text-gray-700 mb-2">
                Zona
                <span className="text-gray-400 ml-1">
                  (Opcional)
                </span>
              </label>

              <Select
                value={idZona}
                disabled={deshabilitado}
                onValueChange={(valor) => {
                  setIdZona(valor);
                  setMensaje("");
                }}
              >
                <SelectTrigger className="w-full min-h-10 h-auto py-2 text-left [&>span]:whitespace-normal [&>span]:break-words [&>span]:line-clamp-none">
                  <SelectValue placeholder="Seleccionar zona" />
                </SelectTrigger>
                <SelectContent position="popper" className="max-h-[min(320px,50vh)] max-w-[calc(100vw-32px)] w-[var(--radix-select-trigger-width)]">
                {idZona &&
                  !zonas.some(
                    (zona) =>
                      String(zona.IdZonaSeleccion) === idZona
                  ) && (
                    <SelectItem value={idZona} disabled>
                      Zona asignada no disponible
                    </SelectItem>
                  )}

                {zonas.map((zona) => (
                  <SelectItem
                    className="whitespace-normal break-words py-2"
                    key={zona.IdZonaSeleccion}
                    value={String(zona.IdZonaSeleccion)}
                  >
                    {zona.NombreZona}
                  </SelectItem>
                ))}
                </SelectContent>
              </Select>

            </div>

          </div>

          {puedeModificar && (
            <div className="mt-4">
              <button
                type="button"
                onClick={handleGuardar}
                disabled={
                  deshabilitado ||
                  (!idPerfil && !idZona)
                }
                className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {guardando ? "Guardando..." : "Guardar"}
              </button>
            </div>
          )}
        </>
      )}

      {mensaje && (
        <div
          role="status"
          className={`mt-4 text-sm ${
            tipoMensaje === "success"
              ? "text-emerald-700"
              : "text-red-600"
          }`}
        >
          {mensaje}
        </div>
      )}

    </div>
  );
};

export default AsignacionPerfilZona;