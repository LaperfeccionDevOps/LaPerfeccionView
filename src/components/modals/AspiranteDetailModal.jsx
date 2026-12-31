// Utilidades para Estado formación
const ESTADOS_FORMACION = [
   { key: 1, value: 'En curso' },
   { key: 2, value: 'Finalizado' },
   { key: 3, value: 'Incompleto' },
];

const getEstadoFormacionLabel = (raw) => {
   if (raw == null) return '';
   const s = String(raw).trim();
   if (/^\d+$/.test(s)) {
      const found = ESTADOS_FORMACION.find(n => String(n.key) === s);
      return found ? found.value : '';
   }
   const exact = ESTADOS_FORMACION.find(n => n.value === s);
   if (exact) return exact.value;
   const approx = ESTADOS_FORMACION.find(n => n.value.toUpperCase() === s.toUpperCase());
   return approx ? approx.value : s;
};

const getEstadoFormacionIdFromLabel = (label) => {
   const found = ESTADOS_FORMACION.find(n => n.value === label);
   return found ? found.key : '';
};

import { getAspirante, getAspirantePorCiclos, getDocumentacionIngreso, getDocumentacionIngresoPorVinculacion, getDocumentosSeguridad, getListaCargo } from '../../services/detalle_aspirante';
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { upsertObservacionNF } from "@/services/observacionesNucleoFamiliarService";
import { upsertAsignacionCargoCliente } from "../../services/asignacionCargoClienteServiceApi";
import { toast } from '@/components/ui/use-toast';
import { useAuth } from '@/context/AuthContext';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { User, Users, GraduationCap, Briefcase, Phone, FileText, CheckSquare, Plus, Trash2, Save, X, Image as ImageIcon, UploadCloud, Eye, Download } from 'lucide-react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

import { ALL_STATUS_OPTIONS } from '@/utils/statusUtils';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import EntrevistaModal from '@/components/modals/EntrevistaModal';
import AsignacionPerfilZona from './AsignacionPerfilZona';
import entrevistaCandidatoService from "../../services/entrevistaCandidatoService";
import {
  RegistrarDocumentosSeguridad,
  EliminarDocumentoSeguridadPorTipo,
  EliminarPruebaConocimiento,
  obtenerDocumentoSeguridadBase64PorVinculacion,
} from '../../services/documentosSeguridad';
import { ValidarExperienciaLaboral, ObservacionesExperienciaLaboral, EliminarExperienciaLaboral, GenerarPdfConsolidadoReferencias } from '../../services/experiencia_laboral';
import { ValidarReferenciaPersonal } from '../../services/referenciaPersonal'
import { upsertMotivoCierre, getMotivoCierre } from "../../services/motivoCierreService";
import { ActualizarEstadoProcesoService } from '../../services/aspirante';
import { ActualizarFormacionEducacion } from '../../services/formacion';
import { DatosSeleccion, ActualizarDatosSeleccion, getListaLugarNacimiento } from '../../services/aspirante';
import { cn, generarReferenciaLaboralHTML, generarEntrevistaHTML, descargarDocumentoPDF, generarTratamientoDatosHTML } from '@/lib/utils';
import { DescargarDocumentoPdf } from '../../services/descargarDocumento';
import { getAsignacionCargoCliente } from '../../services/asignacionCargoClienteServiceApi';
import { listarClientes as listarClientesApi, crearCliente as crearClienteApi } from '../../services/clientesServiceApi';
import { GetObservacionesExperienciaLaboral, GetContextoLaboralSeleccion, GuardarContextoLaboralSeleccion } from "../../services/experiencia_laboral";


// Ocultar temporalmente la creación de clientes desde Selección.
const MOSTRAR_CREAR_CLIENTE_EN_SELECCION = false;

// Requisitos obligatorios para adjuntar documentos
const requisitosObligatorios = [
  { id: 3, label: 'Hoja de vida' },
  { id: 4, label: 'Cedula' },
  { id: 10, label: 'Certificado laboral' },
  { id: 11, label: 'Certificado de estudio' },
  { id: 12, label: 'Tarjeta profesional' },
  { id: 1, label: 'Recibo público' },
  { id: 2, label: 'Foto' },
  { id: 39, label: 'Certificado de cursos especiales' },
  { id: 40, label: 'Certificado fondo de pensiones' },
  { id: 41, label: 'Fotocopia de carné de vacunas covid' },
  { id: 42, label: 'Firma digital' },
  { id: 30, label: 'Certificado de afiliación EPS' }
];

const documentosSeguridad = [
  { id: 6, label: 'Antecedentes de policía' },
  { id: 7, label: 'Antecedentes disciplinarios procuraduría' },
  { id: 8, label: 'Antecedentes disciplinarios contraloría' },
  { id: 9, label: 'Antecedentes disciplinarios rama judicial' },
  { id: 17, label: 'Examen médico ingreso' },
  { id: 15, label: 'Estudio de seguridad administrativa' },
  { id: 21, label: 'Pruebas de conocimiento' },
  { id: 58, label: 'Antecedentes delitos sexuales' },
  { id: 61, label: 'Historial de pensión (Personal Administrativo)' },
  { id: 67, label: 'Entrevista selección' },
  { id: 68, label: 'Confirmación de referencias laborales' },
  { id: 60, label: 'Certificado de competencias específicas' },
  { id: 73, label: 'Tratamiento de datos' }
];

const IDS_SEGURIDAD_OPCIONALES = new Set([58, 61, 60, 15]);
const documentosSeguridadObligatorios = documentosSeguridad.filter(d => !IDS_SEGURIDAD_OPCIONALES.has(d.id) && ![67, 68].includes(d.id));

export const estadoProceso = [
  { id: 18, label: 'Nuevo' },
  { id: 19, label: 'Entrevista' },
  { id: 20, label: 'Entrevista Jefe Inmediato' },
  { id: 21, label: 'Exámenes' },
  { id: 22, label: 'Seguridad' },
  { id: 24, label: 'Avanza a Contratación' },
  { id: 25, label: 'Contratado' },
  { id: 26, label: 'Referenciación' },
  { id: 27, label: 'Desiste del Proceso' },
  { id: 28, label: 'Rechazado' },
];

// ✅ Lista de clientes (Aseo) - cargada desde el Excel
const clientesALP = [
   { id: 1, name: "alp s cl 4 bis 53c-50 calidad y riesgos" },
   { id: 2, name: "ALP S Cl 4 Bis 53c-50 Compensación y Beneficios" },
   { id: 3, name: "ALP S Cl 4 Bis 53c-50 Compras - Abastecimiento Operaciones" },
   { id: 4, name: "ALP S Cl 4 Bis 53c-50 Compras y Abastecimiento" },
   { id: 5, name: "ALP S Cl 4 Bis 53c-50 Dir. Admon - Finan" },
   { id: 6, name: "ALP S Cl 4 Bis 53c-50 Dirección Comercial" },
   { id: 7, name: "ALP S Cl 4 Bis 53c-50 Dirección Operaciones" },
   { id: 8, name: "ALP S Cl 4 Bis 53c-50 Gerencia" },
   { id: 9, name: "ALP S Cl 4 Bis 53c-50 HSEQ" },
   { id: 10, name: "ALP S Cl 4 Bis 53c-50 Incapacidades Permanentes" },
   { id: 11, name: "ALP S Cl 4 Bis 53c-50 Licencias De Maternidad" },
   { id: 12, name: "ALP S Cl 4 Bis 53c-50 M/miento - Infraestructura" },
   { id: 13, name: "ALP S Cl 4 Bis 53c-50 M/miento de Fachadas" },
   { id: 14, name: "ALP S Cl 4 Bis 53c-50 Operaciones  Campo" },
   { id: 15, name: "ALP S Cl 4 Bis 53c-50 Operaciones HSEQ" },
   { id: 16, name: "ALP S Cl 4 Bis 53c-50 Socios" },
   { id: 17, name: "ALP S Cl 4 Bis 53c-50 Supernumerarios" },
   { id: 18, name: "ALP S Cl 4 Bis 53c-50 Talento Humano" },
   { id: 19, name: "Asistir Salud S Alamos - Asistrir Salud" },
   { id: 20, name: "Asistir Salud S Candelaria Salud" },
   { id: 21, name: "Asistir Salud S Cl 64g 90a-40 Salud" },
   { id: 22, name: "Asistir Salud S Mosquera Cra 5 E 10 25 Salud" },
   { id: 23, name: "Asistir Salud S Quiroga Salud" },
   { id: 24, name: "Asistir Salud S Soacha Salud" },
   { id: 25, name: "Asociación Aconiño S Cl 127 B 45 28 Salud" },
   { id: 222, name: "Bel Medicina SAS S Cl 110 9 25 CS 601 1701 Aseo general y especializado" },
   { id: 212, name: "Bel Medicina SAS S Cl 110 9 25 CS 601 1701 Salud" },
   { id: 26, name: "Caja De Compensación Familiar Cafam S Ak 68 64 45 Piscinas" },
   { id: 241, name: "Cantik Colombia SAS S Cajica Km 7 via Chia - Cajica C.E. San Roque To E OF 508 salud" },
   { id: 221, name: "CENTRO COMERCIAL Y DE NEGOCIOS ANDINO PH CR 11 82-71 MANTENIMIENTO DE CUBIERTAS" },
   { id: 27, name: "Centro aud. y quirúrgico del country S Cl 97 23 37 PISO 10 Mantenimiento General" },
   { id: 28, name: "Centro aud. y quirúrgico del country S Cl 97 23-37 PISO 10 Salud" },
   { id: 29, name: "Centro Enfermedades Digestivas Cl 97 23-37 Cons 315 Supernumerarios" },
   { id: 30, name: "Centro Medico Dalí S Cl 97 23-37 Mantenimiento General" },
   { id: 31, name: "Centro Medico Dalí S Cl 97 23-37 Salud" },
   { id: 32, name: "Challenger S Dg 25g  #94-55* Aseo" },
   { id: 33, name: "Challenger S Dg 25g 94-55 - Ambiental Aseo" },
   { id: 34, name: "Challenger S Dg 25g 94-55 Aseo" },
   { id: 35, name: "Challenger S Dg 25g 94-55 Supernumerarios" },
   { id: 36, name: "Challenger S Local Cr 30 Cl 63b  28a-62 Aseo" },
   { id: 37, name: "Challenger S Venecia Supernumerarios" },
   { id: 38, name: "Comité De Bogotá De La Sociedad Dante Alighieri Cr 21 127 23 Aseo" },
   { id: 39, name: "Compensar Administrativa Aseo" },
   { id: 40, name: "Compensar Administrativa Valores Agregados" },
   { id: 41, name: "Compensar Alturas Trabajos Especiales Limpieza de vidrios" },
   { id: 42, name: "Compensar Auto sur Aseo" },
   { id: 43, name: "Compensar Auto sur Lavanderia" },
   { id: 44, name: "Compensar Auto sur Recreacion" },
   { id: 45, name: "Compensar Auto sur Salud" },
   { id: 46, name: "Compensar AV1 DE MAYO Salud" },
   { id: 47, name: "Compensar AV1 DE MAYO Valores Agregados" },
   { id: 48, name: "Compensar Bodega Medicamentos Salud" },
   { id: 49, name: "Compensar Cajica Piscinas" },
   { id: 50, name: "Compensar Cajica Recreacion" },
   { id: 51, name: "Compensar CEF Recreacion" },
   { id: 52, name: "Compensar CEF Valores Agregados" },
   { id: 53, name: "Compensar Cl 94 Lavanderia" },
   { id: 54, name: "Compensar Cl 94 Licencias De Maternidad" },
   { id: 55, name: "Compensar Cl 94 Piscinas" },
   { id: 56, name: "Compensar Cl 94 Recreacion" },
   { id: 57, name: "Compensar Cl 94 Salud" },
   { id: 58, name: "Compensar Cl 94 Supernumerarios" },
   { id: 59, name: "Compensar Clinica Palermo Salud" },
   { id: 60, name: "Compensar Club 220 Limpieza de vidrios" },
   { id: 61, name: "Compensar Club 220 Piscinas" },
   { id: 62, name: "Compensar Club 220 Recreacion" },
   { id: 63, name: "Compensar Com Fund Niño Jesus Recreacion" },
   { id: 64, name: "Compensar Consorcio Aseo" },
   { id: 65, name: "Compensar Consorcio Recreacion" },
   { id: 66, name: "Compensar CUR I Aseo" },
   { id: 67, name: "Compensar CUR I Piscinas" },
   { id: 68, name: "Compensar CUR I Recreacion" },
   { id: 69, name: "Compensar Facat Cr 2 4 82 Salud" },
   { id: 70, name: "Compensar Fuentes Piscinas" },
   { id: 71, name: "Compensar Girardot Lago Piscinas" },
   { id: 72, name: "Compensar Jardin Alameda Centro Aseo" },
   { id: 73, name: "Compensar Jardin Alameda Centro Recreacion" },
   { id: 74, name: "Compensar Jardin Cda de Dios la Gloria Aseo" },
   { id: 75, name: "Compensar Jardin Chiquitines Mosquera Aseo" },
   { id: 76, name: "Compensar Jardin Cipres Uval Aseo" },
   { id: 77, name: "Compensar Jardin Gualy Mosquera Aseo" },
   { id: 78, name: "Compensar Jardin Mosqueteritos Mosquera Aseo" },
   { id: 79, name: "Compensar Jardin Yuste Aseo" },
   { id: 80, name: "Compensar Mantenimiento Administrativos Operación" },
   { id: 81, name: "Compensar Mantenimiento Licencias De Maternidad" },
   { id: 82, name: "Compensar Mofly Piscinas" },
   { id: 83, name: "Compensar Pinar F Recreacion" },
   { id: 84, name: "Compensar Pinar G Aseo" },
   { id: 85, name: "Compensar Pinar G Recreacion" },
   { id: 86, name: "Compensar S Centro Mayor Piscinas" },
   { id: 87, name: "Compensar S Cr 69 47 34 TO A Salud" },
   { id: 88, name: "Compensar S Cra 60 Piscinas" },
   { id: 89, name: "Compensar S Eventos Ak 68 49A 47 Aseo" },
   { id: 90, name: "Compensar S Eventos Ak 68 49A 47 Recreacion" },
   { id: 91, name: "Compensar S Eventos Ak 68 49A 47 Supernumerarios" },
   { id: 92, name: "Compensar Sala de ventas Proyecto Maui Cra. 60F #45ª -08 Sur Aseo" },
   { id: 93, name: "Compensar Suba integral Lavanderia" },
   { id: 94, name: "Compensar Suba integral Piscinas" },
   { id: 95, name: "Compensar Suba integral Recreacion" },
   { id: 96, name: "Compensar Suba integral Salud" },
   { id: 97, name: "Compensar Suba integral Supernumerarios" },
   { id: 98, name: "Concrearmado S Av 15 122-35 - Concrearmado Aseo" },
   { id: 99, name: "Conj Res Parque Floresta II S Cr 68b 96-16 Aseo" },
   { id: 100, name: "Conj Res Parque Floresta II S Cr 68b 96-16 Mantenimiento General" },
   { id: 101, name: "Conj Res Parque Floresta III S Cr 68b 96-70 Aseo" },
   { id: 102, name: "Conj Res Parque Floresta III S Cr 68b 96-70 Obra Civil Menor" },
   { id: 103, name: "ConJ Res Portal De Techo III - PH S Cr 71 2a 66 Aseo" },
   { id: 104, name: "ConJ Res Portal De Techo III - PH S Cr 71 2a 66 Mantenimiento General" },
   { id: 105, name: "Conj Res Quintas S Cl 127BIS 88-07 Aseo" },
   { id: 106, name: "Conj Res Quintas S Cl 127BIS 88-07 Mantenimiento General" },
   { id: 107, name: "Conj Res Surala II S Cr 57 138-66 Aseo" },
   { id: 108, name: "Conj Res Surala II S Cr 57 138-66 Mantenimiento General" },
   { id: 230, name: "Conjunto Residencial Atardeceres De Madelena PH S CR 70 C 57 R 57 SUR Aseo" },
   { id: 231, name: "Conjunto Residencial Atardeceres De Madelena PH S CR 70 C 57 R 57 SUR Mantenimiento general" },
   { id: 233, name: "Conjunto Residencial Avatar PH S CR 68b 23 B 35 Aseo general y especializado" },
   { id: 232, name: "Conjunto Residencial Avatar PH S CR 68b 23 B 35 Mantenimiento Locativo" },
   { id: 234, name: "Conjunto Residencial Avatar PH    S CR 68b 23 B 35 Productos implementos de aseo" },
   { id: 109, name: "Conjunto Residencial Austro P H S Cr 68 D 19 A 37 Aseo" },
   { id: 110, name: "Conjunto Residencial Austro P H S Cr 68 D 19 A 37 Mantenimiento General" },
   { id: 392, name: "Conjunto Residencial Bavaro Parque Central Bavaria PH S AC 32 13 83 Aseo" },
   { id: 111, name: "Conjunto Residencial Torres de la 100 Propiedad Horizontal S Cr 65 100 15 Aseo" },
   { id: 112, name: "Conjunto Residencial Torres de la 100 Propiedad Horizontal S Cr 65 100 15 Obra Civil Menor" },
   { id: 113, name: "Consorcio Express SAS S 20 de Julio Cl 32 Sur 3c 08 Aseo" },
   { id: 114, name: "Consorcio Express SAS S AV CL 57 R SUR 72F 50 Aseo" },
   { id: 115, name: "Consorcio Express SAS S AV CL 57 R SUR 72F 50 Supernumerarios" },
   { id: 116, name: "Consorcio Express SAS S Bosa Cr 95a 74 Sur 99 Aseo" },
   { id: 117, name: "Consorcio Express SAS S Cl 191 Ak 45 191 11 Aseo" },
   { id: 118, name: "Consorcio Express SAS S Conejera Cr 101a 161 30 Aseo" },
   { id: 119, name: "Consorcio Express SAS S Cruces Cr 6 0 69 Sur Aseo" },
   { id: 120, name: "Consorcio Express SAS S Engativá Tv 113 64c 48/66 19 Aseo" },
   { id: 121, name: "Consorcio Express SAS S Gaviotas Cr 15 Este 47b 50 Sur Aseo" },
   { id: 122, name: "Consorcio Express SAS S Juan Rey Cr 15 Este 72a Sur 43 Aseo" },
   { id: 123, name: "Consorcio Express SAS S San Francisco Cr 19d 64b 36 Aseo" },
   { id: 124, name: "Consorcio Express SAS S Suba Cl 132 144a 25 Aseo" },
   { id: 125, name: "Consorcio Salud S Cl  73 10-83 Administrativos Operación" },
   { id: 126, name: "Corporacion Club Los Lagartos S Cl 116 72 A 80 Recreacion" },
   { id: 127, name: "Corporacion Tecnologica De Bogotá - CTB S CR 21  53 D 35 Aseo" },
   { id: 128, name: "Corriente Alterna S Cr 71d  51-42 Aseo" },
   { id: 129, name: "Cruz Roja Colombiana S Albergue Casa Volver Cl 63 Supernumerarios" },
   { id: 130, name: "Cruz Roja Colombiana S ED. Admon Cr 23 73 19 Aseo" },
   { id: 131, name: "Cruz Roja Colombiana S ED. Admon Cr 23 73 19 Aseo" },
   { id: 132, name: "Cruz Roja Colombiana S ED. Admon Cr 23 73 19 Supernumerarios" },
   { id: 214, name: "CRUZ ROJA COLOMBIANA S PET CRA 45 # 106B - 18 ASEO" },
   { id: 133, name: "Cruz Roja Colombiana S Salvamento Av 68 68b 31 Piscinas" },
   { id: 134, name: "Cruz Roja Colombiana S Salvamento Av 68 68b 31 Recreacion" },
   { id: 135, name: "Edif Ahorramas S Cr 15a 121-12 Aseo" },
   { id: 136, name: "Edif Banco Ganadero S Av 15 122-35 Aseo" },
   { id: 137, name: "Edif Banco Ganadero S Av 15 122-35 Mantenimiento General" },
   { id: 138, name: "Edif Buganvilla S Cr 11 BIS 124a-66 Aseo" },
   { id: 139, name: "Edif Buganvilla S Cr 11 BIS 124a-66 Obra Civil Menor" },
   { id: 140, name: "Edif Cipres S CL 71 3-51 Aseo" },
   { id: 141, name: "Edif Davivienda S Cl 72 11-23 Aseo" },
   { id: 142, name: "Edif Davivienda S Cl 72 11-23 Obra Civil Menor" },
   { id: 143, name: "Edif El Coral S Cl 81 7-36 Aseo" },
   { id: 144, name: "Edif Era S Cr 10 120-30 Aseo" },
   { id: 145, name: "Edif Era S Cr 10 120-30 Obra Civil Menor" },
   { id: 146, name: "Edif Fiduciaria la previsora S Cl 72 10-03 Aseo" },
   { id: 147, name: "Edif Fiduciaria la previsora S Cl 72 10-03 Obra Civil Menor" },
   { id: 148, name: "Edif Figueras II S Cr 19a 102-70 Aseo" },
   { id: 149, name: "Edif Masters S AUT Norte  118-86 Mantenimiento General" },
   { id: 150, name: "Edif Masters S AUT Norte  118-86 Salud" },
   { id: 151, name: "Edif Monserrat 74 S Cr 11 73-44 Aseo" },
   { id: 152, name: "Edif Monserrat 74 S Cr 11 73-44 Obra Civil Menor" },
   { id: 153, name: "Edif Nueva Avenida S AV 19 114-65  Aseo" },
   { id: 154, name: "Edif Nueva Avenida S AV 19 114-65  Mantenimiento General" },
   { id: 211, name: "Edif Proyecto Neo S Av Cr 15 145a-31 Aseo" },
   { id: 155, name: "Edif Torre Ejecutiva S Cl 67 6-60 Aseo" },
   { id: 156, name: "Edificio Cortezza Calle 93 S Cr 14 93 68 Aseo" },
   { id: 157, name: "Edificio Cortezza Calle 93 S Cr 14 93 68 Mantenimiento General" },
   { id: 158, name: "Educa Edtech Colombia SAS S Cl 104 #18A 52 Santa Bibiana Aseo" },
   { id: 159, name: "Empresa Colombiana De Cables Sas KM 5 5 VIA CAJICA ZIPAQUIRA Aseo" },
   { id: 160, name: "Empresa Colombiana De Cables Sas KM 5 5 VIA CAJICA ZIPAQUIRA Mantenimiento General" },
   { id: 161, name: "Exicarton S Cl 65 Bis 88 57 Aseo" },
   { id: 162, name: "Exicarton S Dg 25g 94-55 Aseo" },
   { id: 163, name: "Fund Niño Jesus S FD Apensar Aseo" },
   { id: 164, name: "Fund Niño Jesus S FD Engativa Aseo" },
   { id: 165, name: "Fund Niño Jesus S FD Principal Aseo" },
   { id: 166, name: "Fund Univ Compensar S Av Cl #32 17-30* Aseo" },
   { id: 167, name: "Fund Univ Compensar S Av Cl #32 17-30* M/miento de Fachadas" },
   { id: 168, name: "Fund Univ Compensar S Av Cl #32 17-30* Obra Civil Menor" },
   { id: 169, name: "Fund Univ Compensar S Campus Ak 68 No. 68 B - 45 Aseo" },
   { id: 170, name: "Fund Univ Compensar S Campus Ak 68 No. 68 B - 45 Obra Civil Menor" },
   { id: 171, name: "Fund Univ Compensar S Campus Ak 68 No. 68 B - 45 Recreacion" },
   { id: 210, name: "FUNDACIÓN UNIVERSITARIA KONRAD LORENZ CRA 9 BIS 62-43 Aseo" },
   { id: 235, name: "Gran Americas Mi Teleferico San Cristobal SAS Est. 20 de Julio - Cr 5 A 31 Sur Aseo general y especializado" },
   { id: 236, name: "Gran Americas Mi Teleferico San Cristobal SAS Est. 20 de Julio - Cr 5 A 31 Sur Aseo Alturas" },
   { id: 237, name: "Gran Americas Mi Teleferico San Cristobal SAS Est. La Victoria - Cl 40 Sur 3 C Este Aseo general y especializado" },
   { id: 238, name: "Gran Americas Mi Teleferico San Cristobal SAS Est. La Victoria - Cl 40 Sur 3 C Este Aseo Alturas" },
   { id: 239, name: "Gran Americas Mi Teleferico San Cristobal SAS Est. La Victoria - Cr 12 A Este 43 Sur Aseo general y especializado" },
   { id: 240, name: "Gran Americas Mi Teleferico San Cristobal SAS Est. La Victoria - Cr 12 A Este 43 Sur Aseo Alturas" },
   { id: 172, name: "Guala S Cl 17 42-75 Aseo" },
   { id: 216, name: "Hacienda Los Lagos P. H. S Cr 54 d 200 54 Aseo" },
   { id: 218, name: "Hacienda Los Lagos P. H. S Cr 54 d 200 54 Mantenimiento General" },
   { id: 217, name: "Hacienda Los Lagos P. H. S Cr 54 d 200 54 Obra Civil Menor" },
   { id: 173, name: "Infinity Brows Studio SAS S CL 24 B 75 18 Cafeteria" },
   { id: 174, name: "Laboratorio Medico Echavarria SAS S Cr 44 20 a 05 Mantenimiento General" },
   { id: 175, name: "Laboratorios Smart S A S S Cl 19 # 69 - 05 Recreacion" },
   { id: 176, name: "Laboratorios Smart S A S S Cl 19 # 69 - 05 Salud" },
   { id: 227, name: "Lagomar Parque Acuatico aseo" },
   { id: 228, name: "Lagomar Parque Acuatico piscinas" },
   { id: 226, name: "Lagosol Parque Acuatico aseo" },
   { id: 229, name: "Lagosol Parque Acuatico piscinas" },
   { id: 177, name: "Lemco Hotel Salvio Aseo" },
   { id: 178, name: "Licencias Online S Cl 98 22-64 Aseo" },
   { id: 179, name: "Loscobos Medical Center S.A.S AK 9 131 A 40 Limpieza de vidrios" },
   { id: 180, name: "Madiautos SAS S Morato Av Cr 70 96  05 Aseo" },
   { id: 181, name: "Madiautos SAS S Niza 1 Cl 127 70g 75 Aseo" },
   { id: 182, name: "Madiautos SAS S Taller Hyundai Cr 69c  99 19 /12 Aseo" },
   { id: 183, name: "Mantener Ingenieria S Cl 25 32-22 Mantener Dirección Comercial" },
   { id: 184, name: "Mantener Ingenieria S Cl 25 32-22 Mantener Gerencia" },
   { id: 185, name: "Mantener Ingenieria S Cl 25 32-22 Mantener M/miento - Infraestructura" },
   { id: 223, name: "Mantener Ingenieria SAS S Cl 25 32-22 Mantener Operaciones" },
   { id: 186, name: "Mariano Moreno S Av Cl 127 7a-47 Aseo" },
   { id: 187, name: "Mariano Moreno S Cl 71 Aseo" },
   { id: 188, name: "Mariano Moreno S Cl 71 Supernumerarios" },
   { id: 189, name: "Mariano Moreno S Modelia Aseo" },
   { id: 190, name: "Medicina Nuclear S Cr 20 62-09  Salud" },
   { id: 224, name: "MEDIPORT SAS S Cr 45 100 34 P6 Jardinería" },
   { id: 191, name: "MEDIPORT SAS S Cr 45 100 34 P6 Salud" },
   { id: 225, name: "MULTIPET SAS S CR 45 # 106 B - 18 aseo" },
   { id: 192, name: "Nabesade SAS S Cl 127a 7 19 CS 601* Salud" },
   { id: 193, name: "Nacobena S Cl 93b 12-18 Aseo" },
   { id: 194, name: "Parko Services S Av Cr 15 106-65 Aseo" },
   { id: 195, name: "Parque Central Pontevedra Primera Etapa - PH S Cl 95 71 45* Aseo" },
   { id: 196, name: "Parque Central Pontevedra Primera Etapa - PH S Cl 95 71 45* Mantenimiento General" },
   { id: 197, name: "Parr. San Francisco S Cr 3 57-61 Supernumerarios" },
   { id: 198, name: "Parr. Santos Ángeles S Cl 28 32a-07 Supernumerarios" },
   { id: 199, name: "Parroquia Madre Laura S CR 2 A ESTE 89 SUR 01 P 1 Supernumerarios" },
   { id: 200, name: "Parroquia Maria Madre De Dios S CR 41 BIS 1G 63 Supernumerarios" },
   { id: 201, name: "Quasfar M&F SA S CL 46A 82 54 BG 10 Par Emp San Cayetano2 Salud" },
   { id: 202, name: "Selika 94 SAS S CR 13 94 A 26 Salud" },
   { id: 203, name: "Servicios Médicos Especializados Neurosalud SAS S Ak 45 # 100 - 48 Salud" },
   { id: 204, name: "Servicios Medicos Integrales Medicol SAS S Edificio Aequi Movistar Salud" },
   { id: 205, name: "Sky Industrial SAS S Cr 106 15-25 Aseo" },
   { id: 206, name: "Sky Logistica Integral SAS S San Carlos II Etapa 4 via Bogota - Faca Aseo" },
   { id: 207, name: "Teleférico Monserrate S Cr 2 Este 21-48 Aseo" },
   { id: 208, name: "Textiles Asitex S.A.S S Cr 63 18 A 43 Aseo" },
   { id: 209, name: "Thomas Gred Seguridad Integral LTDA S CALLE 77 28B 25 Aseo" },
   { id: 219, name: "Urbanizacion Rafael Nuñez V Etapa M3 L2 P H S CL 44 D 45 45 Aseo" },
   { id: 220, name: "Urbanizacion Rafael Nuñez V Etapa M3 L2 P H S CL 44 D 45 45 Mantenimiento General" },
   { id: 215, name: "Universidad De Ciencias Aplicadas Y Ambientales UDCA S CL 222 55 37 Mantenimiento General" },
];

const EPS = [
  { key: 1, value: 'ASOCIACION INDIGENA DEL CAUCA' },
  { key: 2, value: 'ASOCIACION MUTUAL LA ESPERANZA ASMET SALUD' },
  { key: 3, value: 'ASOCIACION MUTUAL SER EMPRESA SOLIDARIA DE SALUS ESS' },
  { key: 4, value: 'ASOCIACIÓN MUTUAL BARRIOS UNIDOS DE QUIBDÓ E.S.S' },
  { key: 5, value: 'CAPITAL SALUD' },
  { key: 6, value: 'CAPITAL SALUD S.A.S.' },
  { key: 7, value: 'CAPRESOCA E.P.S' },
  { key: 8, value: 'COMPARTA' },
  { key: 9, value: 'COOSALUD MOVILIDAD' },
  { key: 10, value: 'ECOOPSOS' },
  { key: 11, value: 'E. P. S. ALIANSALUD' },
  { key: 12, value: 'E. P. S. CAFESALUD' },
  { key: 13, value: 'E. P. S. CAJANAL' },
  { key: 14, value: 'E. P. S. CAPRECOM' },
  { key: 15, value: 'E. P. S. COMFENALCO ANTIOQUIA' },
  { key: 16, value: 'E. P. S. COMFENALCO VALLE' },
  { key: 17, value: 'E. P. S. COMPENSAR' },
  { key: 18, value: 'E. P. S. COOMEVA S. A.' },
  { key: 19, value: 'E. P. S. CRUZ BLANCA S. A.' },
  { key: 20, value: 'E. P. S. FAMISANAR L. T. D. A.' },
  { key: 21, value: 'E. P. S. FOSYGA' },
  { key: 22, value: 'E. P. S. GOLDEN GROUP S. A.' },
  { key: 23, value: 'E. P. S. HUMANA VIVIR' },
  { key: 24, value: 'E. P. S. INSTITUTO DE SEGUROS SOCIALES' },
  { key: 25, value: 'E. P. S. NUEVA E. P. S. S. A.' },
  { key: 26, value: 'E. P. S. RED SALUD' },
  { key: 27, value: 'E. P. S. SALUD COLPATRIA' },
  { key: 28, value: 'E. P. S. SALUD TOTAL' },
  { key: 29, value: 'E. P. S. SALUD VIDA' },
  { key: 30, value: 'E. P. S. SALUDCOOP' },
  { key: 31, value: 'E. P. S. SANITAS S. A.' },
  { key: 32, value: 'E. P. S. SERVICIO OCCIDENTAL DE SALUD S. O. S.' },
  { key: 33, value: 'E. P. S. SOL SALUD' },
  { key: 34, value: 'E. P. S. SURA' },
  { key: 35, value: 'EMSSANAR EPS' },
  { key: 36, value: 'EPS COMPARTA' },
  { key: 37, value: 'EPS MEDIMAS' },
  { key: 38, value: 'EPS MUTUAL SER' },
  { key: 39, value: 'EPS-S CONVIDA' },
  { key: 40, value: 'FUNDACIÓN SALUD MIA EPS' },
  { key: 41, value: 'NUEVA EPS S.A. MOVILIDAD' },
  { key: 42, value: 'SAVIA SALUD EPS' },
];

const FONDOS_PENSIONES = [
  { key: "1", value: "Colfondos" },
  { key: "2", value: "Colpensiones" },
  { key: "3", value: "Horizontes" },
  { key: "4", value: "Porvenir" },
  { key: "5", value: "Protección + I.N.G" },
  { key: "7", value: "Skandia Pensiones y Cesantías S.A" },
  { key: "Otro", value: "Otro" },
];

const NIVELES_EDUCATIVOS = [
  { key: 1, value: 'SIN DEFINIR' },
  { key: 2, value: 'PRIMARIA' },
  { key: 3, value: 'SECUNDARIA' },
  { key: 4, value: 'BACHILLERATO' },
  { key: 5, value: 'TÉCNICO' },
  { key: 6, value: 'TECNOLÓGICO' },
  { key: 7, value: 'UNIVERSITARIO' },
  { key: 8, value: 'ESPECIALIZACIÓN' },
  { key: 9, value: 'DOCTORADO' },
];

const GRUPOS_SANGUINEOS = [
  { key: 1, value: 'Sin definir' },
  { key: 2, value: 'A+' },
  { key: 3, value: 'A-' },
  { key: 4, value: 'B+' },
  { key: 5, value: 'B-' },
  { key: 6, value: 'O+' },
  { key: 7, value: 'O-' },
  { key: 8, value: 'AB+' },
  { key: 9, value: 'AB-' },
];


const TIPOS_IDENTIFICACION = [
   { key: 1, value: 'Cédula de Ciudadania' },
   { key: 2, value: 'Cédula de Extranjería' },
   { key: 3, value: 'Permiso Protección (PPT)' },
   { key: 4, value: 'Tarjeta de Identidad' },
];


const MOTIVOS_CIERRE_PREDEFINIDOS = [
  'Desiste del Proceso',
  'No Cumple Perfil',
  'No asiste a Examenes Medicos',
  'Exámenes No Aptos',
  'Documentación Incompleta',
  'Estudio de Seguridad',
  'Reintegro No Aprobado',
  'No asiste a Contratación',
  'No supera prueba física',
];

// Fecha de la entrevista: mostrar el último guardado real registrado por el backend.
// Si el dato antiguo solo contiene la fecha, no inventamos la hora.
const fechaUltimoGuardadoEntrevista = (entrevista) =>
  entrevista?.FechaActualizacion || entrevista?.fechaActualizacion ||
  entrevista?.FechaCreacion || entrevista?.fechaCreacion || null;

const formatearFechaEntrevistaColombia = (valor) => {
  if (!valor) return 'Fecha no registrada';
  const texto = String(valor).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const [anio, mes, dia] = texto.split('-');
    return `${dia}/${mes}/${anio} · Hora no registrada`;
  }
  // PostgreSQL puede devolver un timestamp sin zona horaria.
  // En ese caso se interpreta en la zona operativa de Colombia.
  const normalizado = texto.replace(' ', 'T');
  const conZona = /^\d{4}-\d{2}-\d{2}T/.test(normalizado) &&
    !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalizado)
      ? `${normalizado}-05:00`
      : normalizado;
  const fecha = new Date(conZona);
  if (Number.isNaN(fecha.getTime())) return 'Fecha no disponible';
  const dia = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota', day: '2-digit', month: '2-digit', year: 'numeric'
  }).format(fecha);
  const hora = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota', hour: 'numeric', minute: '2-digit', hour12: true
  }).format(fecha);
  return `${dia} · ${hora}`;
};

const AspiranteDetailModal = ({ isOpen, onClose, aspirante, onSave }) => {
  const { user } = useAuth();
  const esSuperAdmin = user?.role === 'Super Administrador';
  // Estado para loader al abrir modal
  const [loadingAspiranteDetalle, setLoadingAspiranteDetalle] = useState(false);
  const [detalleListoId, setDetalleListoId] = useState(null);
  const [revisionDetalle, setRevisionDetalle] = useState(0);
  const [errorCargaDetalle, setErrorCargaDetalle] = useState(null);
  const [listaCargo, setListaCargo] = useState([]);
  const [concepto, setconcepto] = useState(null);
  const [desempeñoReportado, setDesempeñoReportado] = useState(null);
  const [motivoRetiro, setMotivoRetiro] = useState(null);
  const [personaQReferencia, setpersonaQReferencia] = useState(null);
  const [telefonoExperiencia, settelefonoExperiencia] = useState(null);
  const [referenciadoPor, setreferenciadoPor] = useState(null);
  const [reEps, setreEps] = useState(null);
  const [tiempoDuracion, setTiempoDuracion] = useState(null);
  const [fechaExpedicion, setFechaExpedicion] = useState(null);
  const [comentariosReferenciador, setComentariosReferenciador] = useState(null);
  const [indexValidacionExperiencia, setIndexValidacionExperiencia] = useState(null);
  const [nombreContacto, setNombreContacto] = useState(null);
  const [cargoExperiencia, setCargoExperiencia] = useState('');
  const [funcionesExperiencia, setFuncionesExperiencia] = useState('');

  // Control exclusivo del motivo de cierre cuando el proceso queda RECHAZADO.
  const [tipoMotivoCierre, setTipoMotivoCierre] = useState('');
  const [motivoCierreOtro, setMotivoCierreOtro] = useState('');

  // Información de solo lectura cuando el rechazo fue registrado desde Contratación.
  const [rechazoContratacion, setRechazoContratacion] = useState({
    esRechazoContratacion: false,
    observacion: '',
    usuario: '',
    fecha: null,
  });

  // ✅ Estado inicial seguro para evitar uncontrolled inputs
  const initialFormData = {
    IdRegistroPersonal: '',
    IdVinculacionLaboral: null,
    IdNivelEducativo: '',
    IdTipoIdentificacion: '',
    DescripcionTipoIdentificacion: '',
    NumeroIdentificacion: '',
    nombres: '',
    apellidos: '',
    email: '',
    telefono: '',
    tieneWhatsapp: false,
    numeroWhatsapp: '',
    fechaNacimiento: '',
    direccion: '',
    estatura: '',
    peso: '',
   grupoSanguineo: '',
   IdGrupoSanguineo: '',
    eps: { idEps: '2' },
    arl: '',
    fondoPensiones: '',
    estadoCivil: '',
    genero: '',
    antecedentesMedicos: '',
    medicamentos: '',
    estudiaActualmente: '',
    comoSeEnteroVacante: '',
    tieneLimitacionesFisicas: '',
    descripcionFormacionAcademica: '',
    DescripcionLugarNacimiento: '',
    datosAdicionales: [],
    estadoFormacion: [],
    estadoProceso: 0,
    experienciaLaboral: [],
    fondoPensiones: [],
    nivelEducativo: [],
    nucleoFamiliar: [],
    referencias: [],
    tipoCargo: [],
    tipoEps: [],
    tipoEstadoCivil: [],
    tipoGenero: [],
    tipoIdentificacion: [],
    nivelAcademico: '',
    nombreEstadoFormacion: '',
    lugarExpedicion: '',
    fechaExpedicion: '',
    descripcionNivelEducativo: '',
    contactoEmergencia: '',
    telefonoContactoEmergencia: '',
    documentos: [],
    seleccion: {},
    formacion: {},
    entrevista: [],        // ✅ (CAMBIO) siempre array para poder usar entrevista[0]
    entrevistas: [],       // ✅ (CAMBIO) array
    referenciasLaborales: [],
    referenciasPersonales: [],
    documentosSeguridad: [],
    asignacionCargo: {},
    estado: '',
    IdTipoEps:2,
    IdFondoPensiones: 1,
  };

  const [formData, setFormData] = useState(initialFormData);
  const [pruebasPendientes, setPruebasPendientes] = useState([]);
  const [procesandoPruebas, setProcesandoPruebas] = useState(false);
  const contextoPruebas = useRef(null);
  useEffect(() => {
    const contexto = {};
    contextoPruebas.current = contexto;
    setPruebasPendientes([]);
    setProcesandoPruebas(false);
    return () => { contextoPruebas.current = null; };
  }, [isOpen, aspirante?.id]);
  const [adjuntandoReferencias, setAdjuntandoReferencias] = useState(false);
  const [adjuntandoTratamientoDatos, setAdjuntandoTratamientoDatos] = useState(false);
  const tratamientoDatosEnProceso = useRef(false);
  const [observacionNucleoOriginal, setObservacionNucleoOriginal] = useState('');
  const [activeTab, setActiveTab] = useState('personal');
  const datosPersonalesGuardados = useRef(null);
  const [campoPersonalPendiente, setCampoPersonalPendiente] = useState(null);
  useEffect(() => {
    if (activeTab !== 'personal' || !campoPersonalPendiente) return;
    const timer = setTimeout(() => {
      const el = document.getElementById(campoPersonalPendiente);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus({ preventScroll: true });
      setCampoPersonalPendiente(null);
    }, 150);
    return () => clearTimeout(timer);
  }, [activeTab, campoPersonalPendiente]);
  const [alertaContexto, setAlertaContexto] = useState(null);
  const [laboral, setLaboral] = useState({ id: null, ciclo: null, texto: '', guardado: '', cargando: true });
  const [guardandoLaboral, setGuardandoLaboral] = useState(false);
  const [academico, setAcademico] = useState({ id: null, ciclo: null, texto: '', guardado: '', cargando: true });
  const [guardandoAcademico, setGuardandoAcademico] = useState(false);
  const [lugarNacimiento, setLugarNacimiento] = useState([]);

  // Separación de información por ciclo laboral.
  // Solo se activa visualmente cuando el backend confirma REINTEGRO.
  const [detalleCiclos, setDetalleCiclos] = useState(null);

  // Empresa contratante del ciclo actual.
  const [empresaContratanteActual, setEmpresaContratanteActual] = useState(null);
  const [empresaContratanteSeleccionada, setEmpresaContratanteSeleccionada] = useState('');
  const [empresaContratanteConfirmada, setEmpresaContratanteConfirmada] = useState(false);
  const [guardandoEmpresaContratante, setGuardandoEmpresaContratante] = useState(false);

  // Clientes: BD como fuente principal y catálogo actual como respaldo seguro.
  const [listaClientes, setListaClientes] = useState(clientesALP);
  const [crearClienteOpen, setCrearClienteOpen] = useState(false);
  const [nuevoClienteNombre, setNuevoClienteNombre] = useState('');
  const [creandoCliente, setCreandoCliente] = useState(false);


  const cargarClientes = async () => {
    try {
      const data = await listarClientesApi();
      const normalizados = (Array.isArray(data) ? data : [])
        .map((cliente) => ({
          id: Number(cliente.IdCliente),
          name: String(cliente.Nombre || '').trim(),
        }))
        .filter((cliente) => cliente.id > 0 && cliente.name)
        .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));

      if (normalizados.length > 0) setListaClientes(normalizados);
    } catch (error) {
      console.error('Error cargando clientes desde BD. Se conserva catálogo actual:', error);
    }
  };

  useEffect(() => {
    const fetchDropDownList = async () => {
      try {
        const response = await getListaCargo();
        setListaCargo(response.data || []);
        await cargarClientes();
        const responseNacimiento = await getListaLugarNacimiento();
        setLugarNacimiento(
          (responseNacimiento.data || [])
            .slice()
            .sort((a, b) =>
              (a?.Nombre || "").localeCompare((b?.Nombre || ""), "es", { sensitivity: "base" })
            )
        );
      } catch (error) {
        console.error('Error cargando lista drop:', error);
      }
    };
    fetchDropDownList();
  }, []);

  // ✅ (CAMBIO) NO borres aspiranteDetalle (te rompe recarga / observaciones)
  // Solo resetea payloads temporales cuando abres o cambias aspirante
  useEffect(() => {
    if (!isOpen) return;

    setEmpresaContratanteActual(null);
    setEmpresaContratanteSeleccionada('');
    setEmpresaContratanteConfirmada(false);
    setGuardandoEmpresaContratante(false);

    console.log("IdNivelEducativo:", formData?.IdNivelEducativo);
  console.log("nivelAcademico:", formData?.nivelAcademico);
    localStorage.removeItem('estadoValidacionExperienciaLaboral_payload_1');
    localStorage.removeItem('estadoValidacionExperienciaLaboral_payload_2');
    localStorage.removeItem('IndexValidacionExperienciaLaboral');
  }, [isOpen, aspirante?.id]);

  // ✅ (CAMBIO) fetch de detalle: accesos seguros + entrevista como array + observaciones correctas
  useEffect(() => {
    if (!aspirante?.id || !isOpen) return;

    let vigente = true;
    setDetalleListoId(null);
    datosPersonalesGuardados.current = null;
    setActiveTab('personal');
    setFormData(initialFormData);
    setErrorCargaDetalle(null);
    setDetalleCiclos(null);
    setLoadingAspiranteDetalle(true);

    let temporizadorCarga;
    const fetchAspiranteDetalle = async () => {
      temporizadorCarga = setTimeout(() => {
        if (!vigente) return;
        vigente = false;
        setErrorCargaDetalle('La consulta tardó demasiado. Cierre y vuelva a abrir el detalle.');
        setLoadingAspiranteDetalle(false);
      }, 45000);
      try {
        // Sincronizar antes de consultar entrevistas, referencias y documentos.
        if (token) {
          try {
            await axios.post(
              `${API_BASE}/aspirantes/${aspirante.id}/sincronizar-seleccion`,
              {},
              { headers: { ...authHeaders } }
            );
          } catch (error) {
            if (error?.response?.status !== 403) {
              toast({
                title: 'Sincronización de Selección pendiente',
                description: error?.response?.data?.detail || 'No se pudo actualizar la información documental.',
                variant: 'destructive',
              });
            }
          }
        }
        if (!vigente) return;
        const consultaCiclos = getAspirantePorCiclos(aspirante.id).catch(error => ({ error }));
        const response = await getAspirante(aspirante.id);
        if (!vigente) return;
        const persona = response?.data?.[0];
        if (!persona) throw new Error('No se encontraron los datos personales.');
        // Presentar los datos personales dentro del modal original, sin habilitar edición parcial.
        setFormData(prev => ({ ...prev,
          IdRegistroPersonal: persona.IdRegistroPersonal || aspirante.id,
          IdTipoIdentificacion: persona.IdTipoIdentificacion ? String(persona.IdTipoIdentificacion) : '',
          NumeroIdentificacion: persona.NumeroIdentificacion || '',
          nombres: persona.Nombres || '', apellidos: persona.Apellidos || '',
          email: persona.Email || '', telefono: persona.Celular || '',
          fechaNacimiento: persona.FechaNacimiento || '', fechaExpedicion: persona.FechaExpedicion || '',
          seleccion: { ...prev.seleccion, fechaExpedicion: persona.FechaExpedicion || '' },
          lugarExpedicion: persona.LugarExpedicion || '',
          direccion: persona.datos_adicionales?.[0]?.Direccion || '',
          IdLugarNacimiento: persona.IdLugarNacimiento || '',
          IdTipoEps: persona.IdTipoEps || '',
          eps: { idEps: persona.IdTipoEps ? String(persona.IdTipoEps) : '2' },
          estatura: persona.AlturaMetros ?? '', peso: persona.PesoKilogramos ?? '',
          IdGrupoSanguineo: persona.datos_adicionales?.[0]?.IdGrupoSanguineo || '',
        }));

         // Consulta adicional por ciclos. Si falla, el modal conserva
         // exactamente el comportamiento legado.
         let ciclosData = null;
         try {
           const responseCiclos = await consultaCiclos;
           if (responseCiclos.error) throw responseCiclos.error;
           ciclosData = responseCiclos?.data || null;
         } catch (error) {
           console.error('No fue posible cargar la separación por ciclos:', error);
           ciclosData = null;
         }

         if (!vigente) return;
         const vinculacionActualEmpresa = ciclosData?.vinculacionActual || null;
         // QA: la empresa de la vinculación real prevalece siempre. Para el
         // aspirante nuevo, consultar su RQ activa sin crear vinculaciones ficticias.
         const idEmpresaVinculacion = Number(vinculacionActualEmpresa?.IdEmpresaContratante);
         const idEmpresaDesdeLista = Number(
           aspirante?.IdEmpresaContratante ?? aspirante?.idEmpresaContratante ??
           aspirante?.vinculacionActual?.IdEmpresaContratante ?? 0
         );
         let empresaRQActiva = null;
         if (![1, 2].includes(idEmpresaVinculacion) && ![1, 2].includes(idEmpresaDesdeLista)) {
           const idRegistroRQ = aspirante?.IdRegistroPersonal ?? aspirante?.idRegistroPersonal ?? aspirante?.id;
           if (idRegistroRQ && token) {
             try {
               const respuestaRQ = await axios.get(
                 `${API_BASE}/seleccion/rq/candidatos/${encodeURIComponent(idRegistroRQ)}/empresa-contratante`,
                 { headers: { ...authHeaders } }
               );
               const empresaCandidata = respuestaRQ?.data?.data;
               if ([1, 2].includes(Number(empresaCandidata?.IdEmpresaContratante))) {
                 empresaRQActiva = empresaCandidata;
               }
             } catch (error) {
               // Sin RQ o sin permiso de consulta: conservar el flujo anterior.
               console.warn('No se pudo consultar la empresa de la RQ activa:', error);
             }
           }
         }
         if (!vigente) return;
         const idEmpresaActual = [1, 2].includes(idEmpresaVinculacion)
           ? idEmpresaVinculacion
           : [1, 2].includes(idEmpresaDesdeLista)
             ? idEmpresaDesdeLista
             : ([1, 2].includes(Number(empresaRQActiva?.IdEmpresaContratante))
               ? Number(empresaRQActiva.IdEmpresaContratante) : null);
         const empresaOrigen = [1, 2].includes(idEmpresaVinculacion)
           ? vinculacionActualEmpresa
           : [1, 2].includes(idEmpresaDesdeLista)
             ? aspirante
             : empresaRQActiva;

         if ([1, 2].includes(Number(idEmpresaActual))) {
           const idEmpresa = Number(idEmpresaActual);
           setEmpresaContratanteActual({
             IdEmpresaContratante: idEmpresa,
             CodigoEmpresa: empresaOrigen?.CodigoEmpresa || empresaOrigen?.CodigoEmpresaContratante ||
               (idEmpresa === 1 ? 'ALP' : 'MI'),
             NombreEmpresa: empresaOrigen?.NombreEmpresa || empresaOrigen?.NombreEmpresaContratante ||
               (idEmpresa === 1 ? 'Aseos La Perfección' : 'Mantener Ingeniería'),
             LogoEmpresa: empresaOrigen?.LogoEmpresa || empresaOrigen?.Logo || '',
           });
           setEmpresaContratanteSeleccionada(String(idEmpresa));
           setEmpresaContratanteConfirmada(true);
         } else {
           setEmpresaContratanteActual(null);
           setEmpresaContratanteSeleccionada('');
           setEmpresaContratanteConfirmada(false);
         }

         const esReintegroActual = Boolean(
           ciclosData?.esReintegroActual &&
           ciclosData?.vinculacionActual?.IdVinculacionLaboral
         );

         // La vinculación actual aplica tanto para procesos NUEVOS como para REINTEGROS.
         // La separación visual por ciclos sigue siendo exclusiva del reintegro.
         const idVinculacionActual =
           ciclosData?.vinculacionActual?.IdVinculacionLaboral || null;

         // Documentos de ingreso:
         // - Aspirante normal: conserva el endpoint legado.
         // - Reintegro: carga únicamente documentos de la vinculación actual.
         // Si la consulta por vinculación falla, se usa el endpoint legado
         // para no bloquear la apertura del modal.
         const opciones = { incluir_contenido: false };
         const consultaIngreso = esReintegroActual
           ? getDocumentacionIngresoPorVinculacion(aspirante.id, idVinculacionActual, opciones)
           : getDocumentacionIngreso(aspirante.id, opciones);
         const consultaSeguridad = esReintegroActual
           ? obtenerDocumentoSeguridadBase64PorVinculacion(aspirante.id, idVinculacionActual)
           : getDocumentosSeguridad(aspirante.id, { incluir_contenido: false }).then(respuesta => {
               if (!Array.isArray(respuesta?.data)) throw new Error('Respuesta de seguridad inválida');
               return { ...respuesta, data: respuesta.data.map(doc => ({ ...doc, _seguridadLiviano: true, _idRegistroSeguridad: aspirante.id })) };
             });
          // Algunos servicios convierten el error HTTP en Error(message) sin response.
          const ausenciaEsperada = (error, mensaje) => {
            const status = error?.response?.status ?? error?.status ?? error?.statusCode;
            if (Number(status) === 404) return true;
            if (status != null) return false;
            return mensaje.test(String(error?.message || error?.detail || error || ''));
          };
         const [documentos, documentosSeguridadResp, responseEntrevista, responseMotivoCierre, asignacionCargoCliente] = await Promise.all([
           consultaIngreso.then(async respuesta => {
             if (!Array.isArray(respuesta?.data)) throw new Error('Respuesta documental inválida');
             return { ...respuesta, data: await Promise.all(respuesta.data.map(async doc => {
               if (doc.DocumentoBase64) return doc;
               const liviano = { ...doc, _ingresoLiviano: true, _idRegistroIngreso: aspirante.id,
                 _idVinculacionIngreso: esReintegroActual ? idVinculacionActual : null };
               return [2, 42].includes(Number(doc.IdTipoDocumentacion)) ? cargarContenidoIngreso(liviano) : liviano;
             })) };
           }),
           consultaSeguridad,
           entrevistaCandidatoService.listarPorRegistro(aspirante.id, idVinculacionActual),
           getMotivoCierre(aspirante.id).catch(error => { if (ausenciaEsperada(error, /no hay motivo de cierre|no existe motivo de cierre/i)) return null; throw error; }),
           getAsignacionCargoCliente(aspirante.id).catch(error => { if (ausenciaEsperada(error, /no existe asignaci[oó]n.*cargo.*cliente.*salario/i)) return {}; throw error; }),
         ]);
         if (!vigente) return;

        // ✅ entrevista SIEMPRE array
        const entrevistaArr = Array.isArray(responseEntrevista?.data)
          ? responseEntrevista.data
          : (responseEntrevista?.data ? [responseEntrevista.data] : []);

         const motivoCierreData = responseMotivoCierre?.data || {};

         const esRechazoContratacion =
           Boolean(
             motivoCierreData?.EsRechazoContratacion ??
             motivoCierreData?.esRechazoContratacion
           ) ||
           String(
             motivoCierreData?.OrigenRechazo ||
             motivoCierreData?.origenRechazo ||
             ''
           ).trim().toUpperCase() === 'CONTRATACION';

         const observacionRechazoContratacion = String(
           motivoCierreData?.ObservacionContratacion ||
           motivoCierreData?.observacionContratacion ||
           motivoCierreData?.ObservacionesRechazo ||
           motivoCierreData?.observacionesRechazo ||
           (esRechazoContratacion ? motivoCierreData?.Observaciones : '') ||
           ''
         ).trim();

         setRechazoContratacion({
           esRechazoContratacion,
           observacion: observacionRechazoContratacion,
           usuario:
             motivoCierreData?.UsuarioRechazoContratacion ||
             motivoCierreData?.usuarioRechazoContratacion ||
             '',
           fecha:
             motivoCierreData?.FechaRechazoContratacion ||
             motivoCierreData?.fechaRechazoContratacion ||
             null,
         });

         const motivoCierreGuardado = esRechazoContratacion
           ? ''
           : (
               motivoCierreData?.MotivoCierre ||
               motivoCierreData?.motivoCierre ||
               ''
             );

         const motivoCierreEsPredefinido =
           MOTIVOS_CIERRE_PREDEFINIDOS.includes(motivoCierreGuardado);

         setTipoMotivoCierre(
           motivoCierreGuardado
             ? (motivoCierreEsPredefinido ? motivoCierreGuardado : 'OTRO')
             : ''
         );

         setMotivoCierreOtro(
           motivoCierreGuardado && !motivoCierreEsPredefinido
             ? motivoCierreGuardado
             : ''
         );

        if (response?.data && Array.isArray(response.data) && response.data.length > 0) {
          const fila = response.data[0];

          const da0 = fila?.datos_adicionales?.[0] || {};
          const gs = da0?.grupo_sanguineo?.Descripcion || '';
          let ds0 = {};
          try {
            const respuestaDS = await axios.get(`${API_BASE}/datos-seleccion/${fila.IdRegistroPersonal ?? aspirante.id}`, { headers: authHeaders });
            ds0 = respuestaDS.data || {};
          } catch (error) {
            if (error.response?.status !== 404) {
              toast({ title: 'No se pudieron consultar los datos personales', description: 'Vuelva a abrir el candidato antes de guardar.', variant: 'destructive' });
              ds0 = { errorConsulta: true };
            }
          }
          if (!vigente) return;
          ds0 = { ...ds0, IdVinculacionLaboral: ds0.IdVinculacionLaboral ?? null, TipoCargo: String(ds0.TipoCargo ?? ''), FechaProceso: ds0.FechaProceso || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).filter(p => p.type !== 'literal').sort((a,b) => ['year','month','day'].indexOf(a.type)-['year','month','day'].indexOf(b.type)).map(p => p.value).join('-') };
          datosPersonalesGuardados.current = { id: String(fila?.IdRegistroPersonal ?? aspirante.id), antecedentes: String(ds0.AntecedentesMedicos ?? '').trim(), medicamentos: String(ds0.Medicamentos ?? '').trim(), respuesta: ds0.HaTrabajadoAntesEnLaEmpresa, tipo: ds0.TipoCargo, ciclo: ds0.IdVinculacionLaboral };

          const usarSeparacionCiclos = esReintegroActual;

          const nucleoActual = usarSeparacionCiclos
            ? (Array.isArray(ciclosData?.actual?.nucleoFamiliar)
                ? ciclosData.actual.nucleoFamiliar
                : [])
            : (fila?.nucleo_familiar || []);

          const referenciasActuales = usarSeparacionCiclos
            ? (Array.isArray(ciclosData?.actual?.referencias)
                ? ciclosData.actual.referencias
                : [])
            : (fila?.referencias || []);

          const experienciaActual = usarSeparacionCiclos
            ? (Array.isArray(ciclosData?.actual?.experienciaLaboral)
                ? ciclosData.actual.experienciaLaboral
                : [])
            : (fila?.experiencia_laboral || []);

          const exp0Val0 = experienciaActual?.[0]?.validaciones?.[0] || {};
          const refPers0 = fila?.referencias_personales_validacion?.[0] || {};

          const obsNF =
            nucleoActual?.[0]?.Observaciones ||
            nucleoActual?.[0]?.observaciones?.Observaciones ||
            nucleoActual?.[0]?.observaciones ||
            '';

          setDetalleCiclos(usarSeparacionCiclos ? ciclosData : null);
            setFormData(prev => ({
            ...prev,
            IdRegistroPersonal: fila?.IdRegistroPersonal || '',
            IdVinculacionLaboral: idVinculacionActual || null,
            IdEmpresaContratante: idEmpresaActual,
            IdRQOperaciones: empresaRQActiva?.IdRQOperaciones ?? aspirante?.IdRQOperaciones ?? null,
            IdTipoIdentificacion: fila?.IdTipoIdentificacion ? String(fila.IdTipoIdentificacion) : '',
            DescripcionTipoIdentificacion: fila?.tipo_identificacion?.Descripcion || '',
            NumeroIdentificacion: fila?.NumeroIdentificacion || '',

            nombres: fila?.Nombres || '',
            apellidos: fila?.Apellidos || '',
            email: fila?.Email || '',
            telefono: fila?.Celular || '',

            tieneWhatsapp: fila?.TieneWhatsapp || false,
            numeroWhatsapp: fila?.NumeroWhatsapp || '',

            fechaNacimiento: fila?.FechaNacimiento || '',
            direccion: da0?.Direccion || '',

            estatura: fila?.AlturaMetros ?? '',
            peso: fila?.PesoKilogramos ?? '',

            grupoSanguineo: gs,
            IdGrupoSanguineo: fila?.datos_adicionales?.[0]?.IdGrupoSanguineo || '',
            eps: { idEps: fila?.IdTipoEps ? String(fila.IdTipoEps) : '2' },

            arl: ds0?.Arl || (prev?.arl || ''),
            AntecedentesMedicos: ds0?.AntecedentesMedicos || (prev?.AntecedentesMedicos || ''),
            medicamentos: ds0?.Medicamentos || (prev?.medicamentos || ''),

            fechaProceso: ds0?.FechaProceso || (prev?.fechaProceso || ''),
            tipoCargo: ds0?.TipoCargo || (prev?.tipoCargo || ''),
            haTrabajadoAntesEmpresa: (ds0?.HaTrabajadoAntesEnLaEmpresa ?? (prev?.haTrabajadoAntesEmpresa || '')),

            fondoPensiones: fila?.fondo_pensiones?.Nombre || '',
            IdFondoPensiones: fila?.fondo_pensiones?.IdFondoPensiones ? String(fila.fondo_pensiones.IdFondoPensiones) : prev?.IdFondoPensiones || '1',
            estadoCivil: fila?.tipo_estado_civil?.Descripcion || '',
            genero: fila?.tipo_genero?.Descripcion || '',

            estudiaActualmente: fila?.EstudiaActualmente || '',
            comoSeEnteroVacante: fila?.ComoSeEnteroVacante || '',
            tieneLimitacionesFisicas: fila?.TieneLimitacionesFisicas || '',
            descripcionFormacionAcademica: fila?.DescripcionFormacionAcademica || '',
            DescripcionLugarNacimiento: fila?.DescripcionLugarNacimiento || '',

            datosAdicionales: fila?.datos_adicionales || [],
            estadoFormacion: fila?.estado_formacion || [],

            estadoProceso: fila?.IdEstadoProceso,
            idEstadoProcesoActual: fila?.IdEstadoProceso,
            estado: fila?.IdEstadoProceso?.toString() || '',

            experienciaLaboral: experienciaActual,
            nucleoFamiliar: nucleoActual,
            referencias: referenciasActuales,

            fondoPensionesObj: fila?.fondo_pensiones || [],
            nivelEducativo: fila?.nivel_educativo || [],

            tipoCargoObj: fila?.tipo_cargo || [],
            tipoEpsObj: fila?.tipo_eps || [],
            tipoEstadoCivilObj: fila?.tipo_estado_civil || [],
            tipoGeneroObj: fila?.tipo_genero || [],
            tipoIdentificacionObj: fila?.tipo_identificacion || [],

            IdNivelEducativo: fila?.IdNivelEducativo || fila?.IdNivelEducativoFormacion || fila?.IdNivelEducativoSeleccion || '',
            nivelAcademico: fila?.DescripcionNivelEducativo || '',
            nombreEstadoFormacion: fila?.estado_formacion?.Nombre || '',
            lugarExpedicion: fila?.LugarExpedicion || '',
            fechaExpedicion: fila?.FechaExpedicion || '',
            descripcionNivelEducativo: fila?.nivel_educativo?.Descripcion || '',

            contactoEmergencia: fila?.ContactoEmergencia || '',
            telefonoContactoEmergencia: fila?.TelefonoContactoEmergencia || '',

            documentos: documentos?.data || [],
            documentosSeguridad: documentosSeguridadResp?.data || [],

            lugarNacimiento: fila?.lugar_nacimiento?.Nombre || '',

            entrevista: {
               ...(Array.isArray(entrevistaArr) ? (entrevistaArr[0] || {}) : {}),
               motivo: motivoCierreGuardado,
            },
            entrevistas: entrevistaArr,

            asignacionCargo: asignacionCargoCliente || {},

            seleccion: {
               ...(prev.seleccion || {}),
               fechaExpedicion: fila?.FechaExpedicion || '',
            },

            referenciaPersonalValidacion: refPers0,
            experienciaLaboralValidacion: exp0Val0,
            datosSeleccion: ds0,

            descripcionEps: fila?.tipo_eps?.Descripcion || '',
            TieneHijos: fila?.TieneHijos ?? null,
            CuantosHijos: fila?.TieneHijos === false ? 0 : (fila?.CuantosHijos ?? ''),
            IdLugarNacimiento: fila?.IdLugarNacimiento || '',
            IdTipoEps: fila?.IdTipoEps || '',
            IdTipoEstadoFormacion: fila?.IdTipoEstadoFormacion || '',

            observacionesNucleFamiliarEntrevista: obsNF,
            }));

            setObservacionNucleoOriginal(obsNF || '');
            setDetalleListoId(aspirante.id);
        }
         } catch (error) {
         if (vigente) setErrorCargaDetalle('No fue posible completar la consulta. Cierre y vuelva a abrir el detalle.');
         console.error('Error al obtener detalle de aspirante:', error);
         } finally {
         clearTimeout(temporizadorCarga);
         if (vigente) {
         setIsAddingRefLab(false);
         setIndexValidacionExperiencia(null);
         setNombreContacto('');
         setLoadingAspiranteDetalle(false);
         }
         }
      };

    fetchAspiranteDetalle();
    return () => { vigente = false; clearTimeout(temporizadorCarga); };
  }, [aspirante?.id, isOpen, revisionDetalle]);

  // ✅ (CAMBIO) Guarda aspiranteDetalle cuando formData ya está actualizado (no al abrir)
  useEffect(() => {
    // guarda el último estado real para que al re-entrar veas observaciones/validaciones
    try {
      if (!isOpen) return;
      if (!aspirante?.id) return;
      if (!formData || loadingAspiranteDetalle || errorCargaDetalle || String(formData.IdRegistroPersonal) !== String(aspirante.id)) return;
      localStorage.setItem('aspiranteDetalle', JSON.stringify(formData));
      } catch (e) {
      console.error('Error al guardar aspiranteDetalle en localStorage:', e);
      }
  }, [isOpen, aspirante?.id, formData, loadingAspiranteDetalle, errorCargaDetalle]);

  // =========================
  // ✅ VALIDACIÓN OBLIGATORIA: Certificado laboral si hay experiencia
  // =========================
   // Indicadores documentales de Selección: mismos catálogos y criterio visual
   // que las tarjetas existentes. No altera carga, eliminación ni backend.
   const docsIngresoIndicador = Array.isArray(formData?.documentos) ? formData.documentos : [];
   const docsSeguridadIndicador = Array.isArray(formData?.documentosSeguridad) ? formData.documentosSeguridad : [];
   const existeDocumentoIndicador = (lista, id) =>
      lista.some((doc) => String(doc?.IdTipoDocumentacion) === String(id));
   const pendientesIngresoSeleccion = requisitosObligatorios.filter(
      (req) => !existeDocumentoIndicador(docsIngresoIndicador, req.id)
   ).length;
   // El indicador cuenta TODOS los documentos sin adjuntar, incluidos los opcionales.
   // La obligatoriedad para avanzar a Contratación se valida por separado.
   const pendientesSeguridadSeleccion = documentosSeguridad.filter(
      (req) => !existeDocumentoIndicador(docsSeguridadIndicador, req.id) &&
         !(String(req.id) === '73' && existeDocumentoIndicador(docsIngresoIndicador, 42))
   ).length;
   const indicadorDocumentosSeleccion = (cantidad) => (
      <span
         className={`inline-flex min-w-[26px] h-7 items-center justify-center rounded-full px-2 text-sm font-extrabold shadow-sm border ${cantidad > 0 ? 'bg-red-600 text-white border-red-700' : 'bg-emerald-700 text-white border-emerald-800'}`}
         title={cantidad > 0 ? `${cantidad} documento(s) pendiente(s)` : 'Sin pendientes'}
         aria-label={cantidad > 0 ? `${cantidad} pendientes` : 'Sin pendientes'}
      >
         {loadingAspiranteDetalle ? '…' : cantidad > 0 ? cantidad : <CheckCircle2 className="w-4 h-4" />}
      </span>
   );

  const cargarContenidoIngreso = async (doc) => {
    if (!doc?._ingresoLiviano || doc.DocumentoBase64) return doc;
    const opciones = { incluir_contenido: true, id_documento: doc.IdDocumento };
    const respuesta = doc._idVinculacionIngreso
      ? await getDocumentacionIngresoPorVinculacion(doc._idRegistroIngreso, doc._idVinculacionIngreso, opciones)
      : await getDocumentacionIngreso(doc._idRegistroIngreso, opciones);
    const completo = respuesta?.data?.find(d => String(d.IdDocumento) === String(doc.IdDocumento));
    if (!completo?.DocumentoBase64) throw new Error('El documento ya no está disponible. Vuelva a abrir el detalle.');
    return { ...doc, ...completo };
  };

  const cargarContenidoSeguridad = async (doc) => {
    if (!doc?._seguridadLiviano || doc.DocumentoBase64 || doc.DocumentoCargado) return doc;
    const respuesta = await getDocumentosSeguridad(doc._idRegistroSeguridad, { incluir_contenido: true, id_documento: doc.IdDocumento });
    const completo = respuesta?.data?.find(d => String(d.IdDocumento) === String(doc.IdDocumento));
    if (!completo?.DocumentoBase64) throw new Error('El documento de seguridad ya no está disponible.');
    return { ...doc, ...completo };
  };

  const tieneDocumentoAdjunto = (docId) => {
    if (!Array.isArray(formData?.documentos)) return false;
    return formData.documentos.some((d) => {
      if (!d) return false;
      const sameId = String(d.IdTipoDocumentacion) === String(docId);
      const hasContent = !!(d.DocumentoBase64 || d.DocumentoCargado || (d._ingresoLiviano && d.IdDocumento));
      return sameId && hasContent;
    });
  };

  const tieneExperienciaLaboral = () => {
    if (Array.isArray(formData?.experienciaLaboral) && formData.experienciaLaboral.length > 0) return true;

    if (Array.isArray(formData?.experiencias) && formData.experiencias.length > 0) {
      return formData.experiencias.some((e) => {
        if (!e) return false;
        return (
          String(e.compañia || e.compania || '').trim() ||
          String(e.cargo || '').trim() ||
          String(e.funciones || '').trim() ||
          String(e.tiempoDuracion || '').trim() ||
          String(e.jefeInmediato || '').trim() ||
          String(e.telefonoJefe || '').trim() ||
          String(e.inicio || '').trim() ||
          String(e.fin || '').trim()
        );
      });
    }
    return false;
  };

  const validarAntesDeGuardar = () => {
    if (tieneExperienciaLaboral() && !tieneDocumentoAdjunto(10)) {
      toast({
        title: "Falta Certificado laboral",
        description:
          "Registraste experiencia laboral, pero no adjuntaste el documento obligatorio: Certificado laboral (id 10).",
        variant: "destructive",
      });

      try { setActiveTab("documentos"); } catch (e) {}
      return false;
    }
    return true;
  };

  // Descarga masiva de documentos de ingreso en .zip
  const handleDescargaMasivaDocumentosIngreso = async () => {
    if (!Array.isArray(formData.documentos) || formData.documentos.length === 0) {
      toast({ title: 'No hay documentos de ingreso para descargar', variant: 'destructive' });
      return;
    }
    const zip = new JSZip();
    const docsIngreso = formData.documentos.filter(doc =>
      requisitosObligatorios.some(req => String(req.id) === String(doc.IdTipoDocumentacion))
    );
    if (docsIngreso.length === 0) {
      toast({ title: 'No hay documentos de ingreso para descargar', variant: 'destructive' });
      return;
    }
    for (const item of docsIngreso) {
      let doc;
      try { doc = await cargarContenidoIngreso(item); }
      catch (error) {
        toast({ title: 'No se pudo descargar el ZIP completo', description: error.message, variant: 'destructive' });
        return;
      }
      if (!doc.DocumentoBase64) continue;
      let ext = 'pdf';
      if (doc.Formato === 'image/png') ext = 'png';
      else if (doc.Formato === 'image/jpeg') ext = 'jpg';

      let base64 = doc.DocumentoBase64;
      if (base64.startsWith('data:')) {
        const match = base64.match(/^data:(.*?);base64,/);
        if (match) {
          const mime = match[1];
          if (mime.includes('pdf')) ext = 'pdf';
          else if (mime.includes('png')) ext = 'png';
          else if (mime.includes('jpeg') || mime.includes('jpg')) ext = 'jpg';
          else if (mime.includes('image')) ext = 'img';
          base64 = base64.split(',')[1];
        }
      }
      const nombre = (doc.Descripcion || 'documento') + '.' + ext;
      try {
        zip.file(nombre.replace(/\s+/g, '_'), base64, { base64: true });
      } catch (e) {}
    }
    try {
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, 'documentos_de_ingreso.zip');
      toast({ title: 'Descarga iniciada', description: 'Se está descargando el archivo .zip con los documentos de ingreso.' });
    } catch (e) {
      toast({ title: 'Error al generar el zip', description: e.message, variant: 'destructive' });
    }
  };

// QA: nunca intentar descargar como PDF una respuesta HTTP fallida o vacía.
const extraerPdfSeleccion = async (respuesta, nombreDocumento) => {
  if (respuesta && typeof respuesta.ok === 'boolean' && !respuesta.ok) {
    const error = await respuesta.json().catch(() => ({}));
    const detalle = typeof error?.detail === 'string' ? error.detail : `HTTP ${respuesta.status}`;
    throw new Error(`${nombreDocumento}: ${detalle}`);
  }
  const datos = respuesta && typeof respuesta.json === 'function'
    ? await respuesta.json()
    : (respuesta?.data || respuesta || {});
  const base64 = datos?.pdf_base64;
  if (!base64 || typeof base64 !== 'string') {
    throw new Error(`${nombreDocumento}: el servidor no devolvió un PDF válido.`);
  }
  return base64;
};

const contextoPdfSeleccion = (idEmpresa = null) => ({
  IdRegistroPersonal: Number(formData?.IdRegistroPersonal || aspirante?.IdRegistroPersonal || aspirante?.id || 0) || null,
  IdEmpresaContratante: idEmpresa ?? empresaContratanteActual?.IdEmpresaContratante ?? formData?.IdEmpresaContratante ?? null,
});

const handleDescargarReferencia = async (ref) => {
  try {
    const validacion = Array.isArray(ref?.validaciones)
      ? (ref.validaciones[0] || {})
      : (ref?.validaciones || {});

    const idExp =
      ref?.IdExperienciaLaboral ||
      ref?.id ||
      null;

    let observacionHojita = '';

    if (idExp) {
      try {
        const resObs = await GetObservacionesExperienciaLaboral(idExp);
        if (resObs?.ok) {
          const dataObs = await resObs.json();
          observacionHojita =
            dataObs?.Observaciones ??
            dataObs?.observaciones ??
            dataObs?.observacionesInternas ??
            dataObs?.observaciones_internas ??
            '';
        }
      } catch (e) {
        console.error('Error consultando observaciones de experiencia laboral:', e);
      }
    }

    const campos = {


      EMPRESA_REFERENCIADA: (ref?.Compania || '').toUpperCase(),
      CARGO: (ref?.Cargo || '').toUpperCase(),
      TIEMPO_LABORADO: (validacion?.TiempoDuracion || ref?.TiempoDuracion || '').toUpperCase(),
      MOTIVO_RETIRO: (validacion?.MotivoRetiroReal || '').toUpperCase(),
      EVALUACION_DESEMPEÑO: (validacion?.DesempenoReportado || '').toUpperCase(),

      NOMBRE_REFERENCIA: (
        validacion?.PersonaQueReferencia ||
        formData?.experienciaLaboralValidacion?.PersonaQueReferencia ||
        ''
      ).toUpperCase(),

      TELEFONO_REFERENCIA: validacion?.Telefono || ref?.TelefonoJefe || '',
      FUNCIONES: (ref?.Funciones || '').toUpperCase(),

      OBSERVACIONES_EXP: (observacionHojita || obsRefLabText || '').toUpperCase(),

      CONCEPTO_FINAL: (validacion?.Concepto || '').toUpperCase(),

      OBSERVACIONES: (
        validacion?.ComentariosDelReferenciado ||
        validacion?.ComentariosDelReferenciador ||
        validacion?.Observaciones ||
        ''
      ).toUpperCase(),

      FECHA_REGISTRO: validacion?.CreadoEn || '',
      REFERENCIADOR_ALP: (validacion?.ReferenciadoPor || '').toUpperCase(),
      IDENTIFICACION: formData?.cedula || '',
    };

    // El cuarto parámetro prepara la empresa de RQ para el ajuste del servicio PDF.
    const response = await DescargarDocumentoPdf(
      campos, 'referencias', formData?.IdVinculacionLaboral ?? null, contextoPdfSeleccion()
    );
    const pdf_base64 = await extraerPdfSeleccion(response, 'Referencias laborales');

    const doc = {
      DocumentoBase64: 'data:application/pdf;base64,' + pdf_base64,
    };

    descargarDocumento(doc);
  } catch (error) {
    console.error('Error al descargar referencia:', error);
    toast({ title: 'No se pudo descargar la referencia', description: error.message, variant: 'destructive' });
  }
};
    // QA: el documento 73 se guarda realmente en Seguridad al generarse.
    // Descargar un PDF sin registrarlo no lo hace aparecer en Carpeta Digital.
    const obtenerTratamientoDatosGuardado = () =>
      Array.isArray(formData?.documentosSeguridad)
        ? formData.documentosSeguridad.find((doc) =>
            String(doc?.IdTipoDocumentacion) === '73' &&
            Boolean(doc?.DocumentoBase64 || doc?.DocumentoCargado || (doc?._seguridadLiviano && doc.IdDocumento))
          )
        : null;

    const generarPdfTratamientoDatos = async () => {
      const firmaDigital = getDocumentoBase64Tipo42();
      if (!firmaDigital) {
        throw new Error('No se encontró la firma digital del aspirante (documento 42).');
      }
      // El registro inicial genera la firma en la fecha de registro, no de expedición de la cédula.
      const fechaRegistro = aspirante?.fechaRegistro || aspirante?.FechaRegistro || null;
      const fechaFirmaRegistro = fechaRegistro ? String(fechaRegistro).slice(0, 10) : '';
      if (!fechaFirmaRegistro) {
        throw new Error('No se encontró la fecha de registro para generar el tratamiento de datos.');
      }
      const campos = {

        NOMBRES: `${formData?.nombres || ''} ${formData?.apellidos || ''}`.trim(),
        TIPO_IDENTIFICACION: formData?.DescripcionTipoIdentificacion || '',
        NUMERO_IDENTIFICACION: formData?.cedula || formData?.NumeroIdentificacion || '',
        CIUDAD_EXPEDICION: formData?.lugarExpedicion || '',
        FECHA_FIRMA: fechaFirmaRegistro,
        FIRMA: firmaDigital,
        EMAIL: formData?.email || '',
      };

      const response = await DescargarDocumentoPdf(
        campos, 'tratamiento_datos', formData?.IdVinculacionLaboral ?? null, contextoPdfSeleccion()
      );
      const pdf = await extraerPdfSeleccion(response, 'Tratamiento de datos');
      const pdfBase64 = String(pdf).replace(/^data:[^,]*;base64,/i, '').replace(/\s/g, '');
      if (!pdfBase64.startsWith('JVBERi0')) {
        throw new Error('El servicio no devolvió un PDF válido para Tratamiento de Datos.');
      }
      return pdfBase64;
    };

    const handleDescargarTratamientoDatos = async () => {
      if (tratamientoDatosEnProceso.current) return;

      // Si ya está adjunto, reutilizar el documento guardado sin duplicarlo.
      const existente = obtenerTratamientoDatosGuardado();
      const empresaAsignada = empresaContratanteActual?.IdEmpresaContratante ?? formData?.IdEmpresaContratante ?? null;
      if (existente && empresaAsignada == null) {
        descargarDocumento(existente);
        return;
      }

      tratamientoDatosEnProceso.current = true;
      setAdjuntandoTratamientoDatos(true);
      try {
        const idRegistroPersonal = Number(
          formData?.IdRegistroPersonal || aspirante?.IdRegistroPersonal || aspirante?.id || 0
        );
        if (!Number.isSafeInteger(idRegistroPersonal) || idRegistroPersonal <= 0) {
          throw new Error('No se encontró un IdRegistroPersonal válido.');
        }

        const pdfBase64 = await generarPdfTratamientoDatos();
        const idVinculacion = Number(formData?.IdVinculacionLaboral || 0) || null;
        const documento = {
          IdTipoDocumentacion: 73,
          Nombre: `Tratamiento_Datos_${idRegistroPersonal}.pdf`,
          DocumentoBase64: `data:application/pdf;base64,${pdfBase64}`,
          Formato: 'application/pdf',
        };
        // Conservar el PDF de autorización ya archivado. La descarga por empresa
        // es una presentación posterior y no reemplaza la evidencia original.
        if (existente) {
          descargarDocumento(documento);
          return;
        }
        const payload = {
          idRegistroPersonal,
          ...(idVinculacion ? { idVinculacionLaboral: idVinculacion } : {}),
          documentos_seguridad: [{
            IdTipoDocumentacion: 73,
            Nombre: documento.Nombre,
            DocumentoCargado: documento.DocumentoBase64,
            Formato: documento.Formato,
          }],
        };
        const respuesta = await RegistrarDocumentosSeguridad(payload);
        if (!respuesta?.ok) {
          const errorApi = await respuesta?.json().catch(() => ({}));
          throw new Error(errorApi?.detail || `No se pudo adjuntar el documento 73 (HTTP ${respuesta?.status || 'desconocido'}).`);
        }

        // Actualizar la vista solamente después de que el backend confirme el guardado.
        setFormData((prev) => ({
          ...prev,
          documentosSeguridad: [
            ...(Array.isArray(prev.documentosSeguridad) ? prev.documentosSeguridad : [])
              .filter((doc) => String(doc?.IdTipoDocumentacion) !== '73'),
            documento,
          ],
        }));
        try {
          const respuestaDocs = detalleCiclos?.esReintegroActual && idVinculacion
            ? await obtenerDocumentoSeguridadBase64PorVinculacion(idRegistroPersonal, idVinculacion)
            : await getDocumentosSeguridad(idRegistroPersonal);
          const documentosActualizados = respuestaDocs?.data;
          if (Array.isArray(documentosActualizados) && documentosActualizados.some((doc) =>
            String(doc?.IdTipoDocumentacion) === '73' &&
            Boolean(doc?.DocumentoBase64 || doc?.DocumentoCargado)
          )) {
            setFormData((prev) => ({ ...prev, documentosSeguridad: documentosActualizados }));
          }
        } catch (errorConsulta) {
          console.warn('Tratamiento 73 guardado; no fue posible refrescar Seguridad:', errorConsulta);
        }

        descargarDocumento(documento);
        toast({
          title: 'Tratamiento de datos adjuntado',
          description: 'El PDF quedó guardado en Documentos de Selección y se descargó.',
        });
      } catch (error) {
        console.error('Error generando o adjuntando tratamiento de datos:', error);
        toast({
          title: 'No se pudo adjuntar el tratamiento de datos',
          description: error?.message || 'Revise el servicio de documentos de seguridad en QA.',
          variant: 'destructive',
        });
      } finally {
        tratamientoDatosEnProceso.current = false;
        setAdjuntandoTratamientoDatos(false);
      }
    };

   const handleVerDocumentoSeguridad = async (doc) => {
      let ventana = null;
      let blobUrl = null;
      try {
         ventana = window.open('about:blank', '_blank');
         if (!ventana) throw new Error('Permita las ventanas emergentes para visualizar el documento.');
         ventana.opener = null;
         doc = await cargarContenidoIngreso(doc);
         doc = await cargarContenidoSeguridad(doc);
         const contenidoOriginal = String(doc?.DocumentoBase64 || doc?.DocumentoCargado || '').trim();
         const tieneDataUri = contenidoOriginal.startsWith('data:');
         const mimeDesdeDataUri = tieneDataUri
            ? (contenidoOriginal.match(/^data:([^;,]+)[;,]/i)?.[1] || '')
            : '';
         const mimeType = mimeDesdeDataUri || doc?.Formato || 'application/pdf';
         const base64Limpio = tieneDataUri
            ? contenidoOriginal.substring(contenidoOriginal.indexOf(',') + 1)
            : contenidoOriginal;
         if (!base64Limpio) throw new Error('El documento no contiene Base64 válido.');
         const byteCharacters = atob(base64Limpio);
         const byteNumbers = new Uint8Array(byteCharacters.length);
         for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
         }
         blobUrl = URL.createObjectURL(new Blob([byteNumbers], { type: mimeType }));
         if (ventana.closed) throw new Error('La pestaña de visualización fue cerrada.');
         ventana.location.replace(blobUrl);
         setTimeout(() => URL.revokeObjectURL(blobUrl), 300000);
      } catch (error) {
         if (ventana && !ventana.closed) ventana.close();
         if (blobUrl) URL.revokeObjectURL(blobUrl);
         console.error('Error al visualizar documento de seguridad:', error);
         alert('No fue posible visualizar el documento. ' + (error?.message || ''));
      }
   };


  // Function to handle viewing reference laboral
    const [refLabEstadosCargados, setRefLabEstadosCargados] = useState({});

    const handleViewRefLaboral = (idx, ref) => {

      const payload_1 = localStorage.getItem('estadoValidacionExperienciaLaboral_payload_1');
      const payload_2 = localStorage.getItem('estadoValidacionExperienciaLaboral_payload_2');
      localStorage.setItem('IndexValidacionExperienciaLaboral', idx + 1);
  
    const aspiranteDetalle = formData;
    const validacionSeleccionada = formData?.experienciaLaboral?.[idx]?.validaciones?.[0] || null;

    if (!payload_1 || !payload_2) {
      setNombreContacto(aspiranteDetalle?.experienciaLaboral?.[idx]?.JefeInmediato || '');
      setIndexValidacionExperiencia(idx + 1);
      setconcepto(validacionSeleccionada?.Concepto || '');
      setDesempeñoReportado(validacionSeleccionada?.DesempenoReportado || '');
      setMotivoRetiro(validacionSeleccionada?.MotivoRetiroReal || '');
      setpersonaQReferencia(validacionSeleccionada?.PersonaQueReferencia || '');
      settelefonoExperiencia(validacionSeleccionada?.Telefono || '');
      setreferenciadoPor(validacionSeleccionada?.ReferenciadoPor || '');
      setreEps(validacionSeleccionada?.Eps || '');
      setTiempoDuracion(validacionSeleccionada?.TiempoDuracion || '');
      setFechaExpedicion(validacionSeleccionada?.FechaExpedicionDocumentoIdentidad || '');
      setComentariosReferenciador(validacionSeleccionada?.ComentariosDelReferenciado || '');
      setCargoExperiencia(formData?.experienciaLaboral?.[idx]?.Cargo || aspiranteDetalle?.experienciaLaboral?.[idx]?.Cargo ||  '');
      setFuncionesExperiencia(formData?.experienciaLaboral?.[idx]?.Funciones || aspiranteDetalle?.experienciaLaboral?.[idx]?.Funciones ||  '');
    }

    if (payload_1 && idx + 1 == 1) {
      let payload = JSON.parse(payload_1);
      setNombreContacto(aspiranteDetalle?.experienciaLaboral?.[idx]?.JefeInmediato || '');
      setIndexValidacionExperiencia(idx + 1);
      setconcepto(payload.Concepto || '');
      setDesempeñoReportado(payload.DesempenoReportado || '');
      setMotivoRetiro(payload.MotivoRetiroReal || '');
      setpersonaQReferencia(payload.PersonaQueReferencia || '');
      settelefonoExperiencia(payload.Telefono || '');
      setreferenciadoPor(payload.ReferenciadoPor || '');
      setreEps(payload.Eps || '');
      setTiempoDuracion(payload.TiempoDuracion || '');
      setFechaExpedicion(payload.FechaExpedicionDocumentoIdentidad || '');
      setComentariosReferenciador(payload.ComentariosDelReferenciado || '');
    }

    if (payload_2 && idx + 1 == 2) {
      let payload = JSON.parse(payload_2);
      setNombreContacto(aspiranteDetalle?.experienciaLaboral?.[idx]?.JefeInmediato || '');
      setIndexValidacionExperiencia(idx + 1);
      setconcepto(payload.Concepto || '');
      setDesempeñoReportado(payload.DesempenoReportado || '');
      setMotivoRetiro(payload.MotivoRetiroReal || '');
      setpersonaQReferencia(payload.PersonaQueReferencia || '');
      settelefonoExperiencia(payload.Telefono || '');
      setreferenciadoPor(payload.ReferenciadoPor || '');
      setreEps(payload.Eps || '');
      setTiempoDuracion(payload.TiempoDuracion || '');
      setFechaExpedicion(payload.FechaExpedicionDocumentoIdentidad || '');
      setComentariosReferenciador(payload.ComentariosDelReferenciado || '');
    }

   
    if (isAddingRefLab && selectedRefLabIdx === idx) {
      setIsAddingRefLab(false);
      setSelectedRefLabIdx(null);
      return;
    }

    setSelectedRefLabIdx(idx);
    setNewRefLaboral(
      ref?.validacion
        ? { ...EMPTY_REF_LAB_VALIDACION, ...ref.validacion }
        : EMPTY_REF_LAB_VALIDACION
    );
// ✅ Precargar fecha de expedición desde Datos Personales
      const fechaExpAspirante = formData?.seleccion?.fechaExpedicion || '';
      setFechaExpedicion(fechaExpAspirante);

    // ✅ Precargar EPS desde Datos Personales (IdTipoEps -> texto)
      const epsTexto =
      EPS?.find((e) => String(e.key) === String(formData?.IdTipoEps))?.value ||
  '';

// ✅ llenar el input del formulario
setreEps(epsTexto);
    setIsAddingRefLab(true);
    setRefLabEstadosCargados(prev => ({ ...prev, [idx]: true }));
  };

  const handleEliminarExperienciaLaboral = async (idx, ref) => {
  try {
    const idExp =
      ref?.IdExperienciaLaboral ||
      ref?.id ||
      formData?.experienciaLaboral?.[idx]?.IdExperienciaLaboral;

    if (!idExp) {
      alert("No se encontró el IdExperienciaLaboral del registro.");
      return;
    }

    const confirmar = window.confirm("¿Seguro que deseas eliminar esta experiencia laboral?");
    if (!confirmar) return;

    const response = await EliminarExperienciaLaboral(idExp);

    if (response.ok) {
      setFormData((prev) => {
        const listaActual = Array.isArray(prev?.experienciaLaboral)
          ? [...prev.experienciaLaboral]
          : [];

        const nuevaLista = listaActual.filter((_, i) => i !== idx);

        return {
          ...prev,
          experienciaLaboral: nuevaLista,
        };
      });

      alert("Experiencia laboral eliminada correctamente.");
    } else {
      const txt = await response.text();
      console.error("Error eliminando experiencia laboral:", response.status, txt);
      alert("No fue posible eliminar la experiencia laboral.");
    }
  } catch (error) {
    console.error("Error inesperado eliminando experiencia laboral:", error);
    alert("Ocurrió un error inesperado al eliminar la experiencia laboral.");
  }
};

  // Devuelve el primer DocumentoBase64 de tipo 42 como string
  const getDocumentoBase64Tipo42 = () => {
    if (!Array.isArray(formData?.documentos)) return '';
    const doc = formData.documentos.find(
      d => d && String(d.IdTipoDocumentacion) === '42' && d.DocumentoBase64
    );
    if (!doc) return '';
    const base64 = doc.DocumentoBase64 || '';
    return base64.startsWith('data:image/png;base64,')
      ? base64
      : 'data:image/png;base64,' + base64;
  };

  function calcularEdad(fechaNacimiento) {
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const mes = hoy.getMonth() - nacimiento.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad;
  }

  // ✅ Convertir IdTipoEps (número) -> nombre (texto) usando el catálogo EPS
      const epsTexto =
      EPS?.find((e) => String(e.key) === String(formData?.IdTipoEps))?.value || '';

  // Consultar la asignación persistida, no el nombre anterior del Select.
  const consultarCargoPdfEntrevista = async () => {
    try {
      const asignacion = await getAsignacionCargoCliente(formData.IdRegistroPersonal);
      const nombre = String(asignacion?.CargoNombre || '').trim();
      if (Number(asignacion?.IdCargo) > 0 && !nombre) {
        throw new Error('El cargo guardado no tiene nombre en el catálogo.');
      }
      return nombre;
    } catch (error) {
      // Se mantiene permitido entrevistar antes de asignar cargo.
      if (/no existe asignaci[oó]n.*cargo.*cliente.*salario/i.test(String(error?.message || ''))) return '';
      throw error;
    }
  };

  // Reutilizar exclusivamente el generador existente de entrevista (67).
  const generarPdfEntrevista = async (cargoNombre, entrevistaGuardada = null) => {
  const entrevistaBase = entrevistaGuardada || (Array.isArray(formData?.entrevista)
  ? (formData.entrevista[0] || {})
  : (formData?.entrevista || {}));

   const contextoLaboralPdf = String(entrevistaBase?.ContextoLaboralSeleccion || '').trim();
   const experienciasValidas = Array.isArray(formData?.experienciaLaboral)
  ? formData.experienciaLaboral
  : [];

let observacionExperiencia = '';
const contextoLaboralEntrevista = String(entrevistaBase?.ContextoLaboralSeleccion || '').trim();

if (experienciasValidas.length > 0) {
  try {
    const observacionesExperiencias = [];

    for (let i = 0; i < experienciasValidas.length; i++) {
      const exp = experienciasValidas[i];

      const idExp =
        exp?.IdExperienciaLaboral ||
        exp?.id ||
        null;

      const empresa = String(
        exp?.Compania ||
        exp?.compania ||
        exp?.Compañia ||
        exp?.compañia ||
        ''
      ).trim();

      const funciones = String(
        exp?.Funciones ||
        exp?.funciones ||
        ''
      ).trim();

      let observacion = '';

      if (idExp && !contextoLaboralEntrevista) {
        const resObs = await GetObservacionesExperienciaLaboral(idExp);

        if (resObs?.ok) {
          const dataObs = await resObs.json();
          observacion = String(
            dataObs?.Observaciones ||
            dataObs?.observaciones ||
            ''
          ).trim();
        }
      }

      if (empresa || funciones || observacion) {
        const partesExperiencia = [];

        partesExperiencia.push(
          empresa
            ? `${i + 1}. ${empresa}`
            : `${i + 1}. EXPERIENCIA LABORAL`
        );

        partesExperiencia.push(
          `FUNCIONES: ${funciones || 'NO REGISTRA'}`
        );

        if (observacion) {
          partesExperiencia.push(
            `OBSERVACIONES EXPERIENCIA LABORAL: ${observacion}`
          );
        }

        observacionesExperiencias.push(partesExperiencia.join('<br>'));
      }
    }

    observacionExperiencia = observacionesExperiencias.join('<br><br>');
  } catch (e) {
    console.error('Error consultando observaciones de experiencia laboral para entrevista:', e);
  }
}

if (contextoLaboralPdf) {
  observacionExperiencia = [observacionExperiencia, `CONCEPTO FINAL DE LAS REFERENCIAS:<br>${contextoLaboralPdf}`].filter(Boolean).join('<br><br>');
}

console.log('observacionExperiencia final:', observacionExperiencia);
const idEmpresaEntrevista = empresaContratanteActual?.IdEmpresaContratante ?? formData?.IdEmpresaContratante ?? null;
// El backend resuelve el logo según la empresa confirmada; sin empresa, no imprime logo.
const campos = {
  NOMBRES: ((formData?.nombres || '').toUpperCase() + ' ' + (formData?.apellidos || '').toUpperCase()).trim(),
  DOCUMENTO: formData?.cedula || '',
  BARRIO: (formData?.datosAdicionales?.[0]?.Barrio || '').toUpperCase(),
  LOCALIDAD: formData?.datosAdicionales?.[0]?.localidad?.Nombre || '',
  CARGO: String(cargoNombre || '').trim().toUpperCase(),
  NUCLEO_FAMILIAR: String(observacionNucleoOriginal || '').trim().toUpperCase(),
  HIJOS: String(formData?.CuantosHijos ?? ''),
  EDAD: calcularEdad(formData?.fechaNacimiento),
  ESTADO_CIVIL: formData?.estadoCivil || '',
  ESTUDIA: formData?.estudiaActualmente || '',
  CELULAR: formData?.celular || '',
  EVALUADOR: (entrevistaBase?.EntrevistadorPor || '').toUpperCase(),
  ASPECTOS_ACADEMICOS: [(getNivelEducativoLabel(formData.IdNivelEducativo) || formData?.nivelEducativo?.Descripcion || '').toUpperCase(), entrevistaBase?.ContextoAcademicoSeleccion || ''].filter(Boolean).join('<br>'),
  EXPERIENCIA: (observacionExperiencia || '').toUpperCase(),
  HA_TRABAJADO_EN_ALP: (
    formData?.datosSeleccion?.HaTrabajadoAntesEnLaEmpresa === true
      ? 'SI'
      : formData?.datosSeleccion?.HaTrabajadoAntesEnLaEmpresa === false
        ? 'NO'
        : (formData?.datosSeleccion?.HaTrabajadoAntesEnLaEmpresa || '')
  ),
  VALIDACION_AM: String(formData?.datosSeleccion?.AntecedentesMedicos ?? '').trim().toUpperCase(),
  EPS: epsTexto || '',
  FORTALEZAS: (entrevistaBase?.Fortalezas || '').toUpperCase(),
  AREAS_DE_MEJORA: (entrevistaBase?.AreasDeMejora || '').toUpperCase(),
  PRUEBA_FISICA: (
    entrevistaBase?.ConceptoFinalPruebaFisica ||
    ''
  ).toUpperCase(),
  CONCEPTO_FINAL: (
    entrevistaBase?.ConceptoFinalSeleccion ||
    entrevistaBase?.ConceptoFinalS ||
    ''
  ).toUpperCase(),
  OBSERVACIONES: (entrevistaBase?.ObservacionesFinales || '').toUpperCase()
};

// El sello del PDF toma el mismo último guardado que aparece en la tabla
// de entrevistas; no se obtiene de la fecha/hora de descarga.
const entrevistaEnHistorial = entrevistaGuardada || (formData?.entrevistas || []).find(
  (item) => String(item?.IdEntrevista ?? item?.IdEntrevistaCandidato ?? '') ===
    String(entrevistaBase?.IdEntrevista ?? entrevistaBase?.IdEntrevistaCandidato ?? '')
) || entrevistaBase;
const fechaDelHistorial = fechaUltimoGuardadoEntrevista(entrevistaEnHistorial);
if (fechaDelHistorial) {
  campos.FECHA_ULTIMO_GUARDADO = String(fechaDelHistorial);
}

console.log('=== VALIDACION FINAL PDF ENTREVISTA ===');
console.log('experienciasValidas:', experienciasValidas);
console.log('observacionExperiencia final:', observacionExperiencia);
console.log('campos.EXPERIENCIA:', campos?.EXPERIENCIA);
console.log('campos completos:', campos);

    const response = await DescargarDocumentoPdf(
      campos, 'entrevista', formData?.IdVinculacionLaboral ?? null,
      contextoPdfSeleccion(idEmpresaEntrevista)
    );
    const pdf = await extraerPdfSeleccion(response, 'Entrevista de selección');
    const base64 = String(pdf).replace(/^data:[^,]*;base64,/i, '').replace(/\s/g, '');
    if (!base64.startsWith('JVBERi0')) throw new Error('El servicio no devolvió un PDF válido.');
    return base64;
  };

  const handleDescargarEntrevista = async () => {
    if (!validarDatosPersonalesEntrevista()) return;
    try {
      const cargoNombre = await consultarCargoPdfEntrevista();
      const pdf_base64 = await generarPdfEntrevista(cargoNombre);
      descargarDocumento({ DocumentoBase64: 'data:application/pdf;base64,' + pdf_base64,
        Nombre: 'Entrevista_Seleccion.pdf', Formato: 'application/pdf' });
    } catch (error) {
      console.error('Error descargando entrevista:', error);
      toast({ title: 'No se pudo descargar la entrevista', description: error.message, variant: 'destructive' });
    }
  };

  // =========================
  // Datos de Proceso (Selección) - API /api/datos-proceso-aspirante/{id}
  // =========================
 

   const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  ""
).replace(/\/+$/, "");

  const token = localStorage.getItem('access_token') || localStorage.getItem('token') || '';
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    let vigente = true;
    const id = aspirante?.id;
    setAcademico({ id, ciclo: null, texto: '', guardado: '', cargando: true });
    if (!isOpen || !id || String(detalleListoId) !== String(id)) return;
    axios.get(`${API_BASE}/candidatos/${id}/formacion-educacion/seleccion`, { headers: authHeaders })
      .then(({ data }) => {
        if (!vigente) return;
        const texto = data.ContextoAcademicoSeleccion || '';
        setAcademico({ id, ciclo: data.IdVinculacionLaboral, texto, guardado: texto, cargando: false });
      })
      .catch(() => { if (vigente) setAcademico({ id, ciclo: null, texto: '', guardado: '', cargando: false, error: true }); });
    return () => { vigente = false; };
  }, [isOpen, aspirante?.id, formData.IdVinculacionLaboral, detalleListoId, revisionDetalle]);

  useEffect(() => {
    let vigente = true;
    const id = aspirante?.id;
    setLaboral({ id, ciclo: null, texto: '', guardado: '', cargando: true });
    if (!isOpen || !id || String(detalleListoId) !== String(id)) return;
    GetContextoLaboralSeleccion(id).then(async res => {
      if (!res.ok) throw new Error('No se pudo consultar el contexto laboral');
      const data = await res.json();
      if (vigente) setLaboral({ id, ciclo: data.IdVinculacionLaboral, texto: data.ContextoLaboralSeleccion || '', guardado: data.ContextoLaboralSeleccion || '', cargando: false });
    }).catch(() => { if (vigente) setLaboral({ id, ciclo: null, texto: '', guardado: '', cargando: false, error: true }); });
    return () => { vigente = false; };
  }, [isOpen, aspirante?.id, formData.IdVinculacionLaboral, detalleListoId, revisionDetalle]);

  const guardarContextoLaboral = async () => {
    const texto = laboral.texto.trim();
    const alerta = (titulo, mensaje, exito = false) => setAlertaContexto({ titulo, mensaje, exito, tab: 'referencias' });
    if (!texto) return alerta('Campo obligatorio', 'Diligencie el concepto final de las referencias.');
    if (laboral.cargando || laboral.error || (laboral.ciclo ?? null) !== (formData.IdVinculacionLaboral ?? null) || String(laboral.id) !== String(formData.IdRegistroPersonal)) return alerta('No se pudo guardar', 'No se encontró el ciclo laboral abierto. Vuelva a abrir el candidato.');
    if (guardandoLaboral) return;
    setGuardandoLaboral(true);
    try {
      const res = await GuardarContextoLaboralSeleccion(laboral.id, { IdVinculacionLaboral: laboral.ciclo ?? null, ContextoLaboralSeleccion: texto });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'No fue posible guardar el concepto final.');
      setLaboral(prev => prev.id === laboral.id && prev.ciclo === laboral.ciclo ? { ...prev, guardado: data.ContextoLaboralSeleccion, texto: prev.texto.trim() === texto ? data.ContextoLaboralSeleccion : prev.texto } : prev);
      alerta('Concepto final guardado correctamente', laboral.ciclo == null ? 'El concepto final quedó guardado antes de asignar empresa.' : 'El concepto final quedó guardado en el ciclo laboral actual.', true);
    } catch (error) { alerta('No se pudo guardar', error.message); }
    finally { setGuardandoLaboral(false); }
  };

  const handleGuardarContactoEmergencia = async () => {
  try {
    if (!formData?.IdRegistroPersonal) {
      alert('No se encontró el IdRegistroPersonal.');
      return;
    }

    const payload = {
      ContactoEmergencia: formData?.contactoEmergencia || '',
      TelefonoContactoEmergencia: formData?.telefonoContactoEmergencia || '',
      UsuarioActualizacion: localStorage.getItem('usuario') || 'sistema',
    };

    const response = await axios.put(
      `${API_BASE}/registro-personal/${formData.IdRegistroPersonal}`,
      payload,
      { headers: { ...authHeaders } }
    );

    if (response?.status === 200) {
      alert('Contacto de emergencia guardado correctamente.');
      return;
    }

    alert('No fue posible guardar el contacto de emergencia.');
  } catch (error) {
    console.error('Error guardando contacto de emergencia:', error);
    alert('Error al guardar el contacto de emergencia.');
  }
};

  const toDateOnly = (value) => {
    if (!value) return null;
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const siNoToBool = (v) => {
    if (v === true || v === false) return v;
    if (typeof v === 'string') {
      const up = v.trim().toUpperCase();
      if (up === 'SI' || up === 'SÍ' || up === 'YES' || up === 'TRUE') return true;
      if (up === 'NO' || up === 'FALSE') return false;
    }
    return null;
  };

  const [loadingDatosProceso, setLoadingDatosProceso] = useState(false);
  const [savingDatosProceso, setSavingDatosProceso] = useState(false);
  const datosProcesoFetchedRef = useRef(false);

  // ✅ (CAMBIO) SOLO reinicia guard (NO escribas localStorage aquí porque aún no está cargado)
  useEffect(() => {
    datosProcesoFetchedRef.current = false;
  }, [isOpen, aspirante?.id]);

  // Carga los 5 campos del back cuando el modal abre
  useEffect(() => {
    if (!isOpen || !aspirante?.id) return;
    if (datosProcesoFetchedRef.current) return;

    const pick = (obj, keys, fallback = '') => {
      for (const k of keys) {
        if (obj && obj[k] !== undefined && obj[k] !== null) return obj[k];
      }
      return fallback;
    };

    const normalizeSiNo = (v) => {
      if (v === true) return 'SI';
      if (v === false) return 'NO';
      if (typeof v === 'string') {
        const up = v.trim().toUpperCase();
        if (up === 'SI' || up === 'SÍ' || up === 'YES' || up === 'TRUE') return 'SI';
        if (up === 'NO' || up === 'FALSE') return 'NO';
      }
      return '';
    };

    const fetchDatosProceso = async () => {
      try {
        setLoadingDatosProceso(true);
        datosProcesoFetchedRef.current = true;

        const { data } = await axios.get(
          `${API_BASE}/datos-proceso-aspirante/${aspirante.id}`,
          { headers: { ...authHeaders } }
        );

        const validacionReintegroFromApi =
          data?.validacionReintegro ||
          data?.validacion_reintegro ||
          {
            cumpleTiempo: pick(data, ['cumpleTiempo', 'cumple_tiempo'], false),
            procesosDisciplinarios: pick(data, ['procesosDisciplinarios', 'procesos_disciplinarios'], false),
            aprobadoOperaciones: pick(data, ['aprobadoOperaciones', 'aprobado_operaciones'], false),
          };

        const nextSeleccion = {
          fechaProceso: toDateOnly(pick(data, ['fechaProceso', 'fecha_proceso'], formData?.seleccion?.fechaProceso || '')) || (formData?.seleccion?.fechaProceso || ''),
          tipoCargo: (() => {
            const v = pick(data, ['id_tipo_cargo', 'tipoCargo', 'tipo_cargo'], formData?.seleccion?.tipoCargo || '');
            return (v === null || v === undefined) ? '' : String(v);
          })(),
          tipoIntegro: pick(data, ['tipoIntegro', 'tipo_integro'], formData?.seleccion?.tipoIntegro || ''),
          haTrabajadoAntesEmpresa: normalizeSiNo(
            pick(data, ['haTrabajadoAntesEmpresa', 'ha_trabajado_antes_empresa', 'ha_trabajado_antes_en_la_empresa'], formData?.seleccion?.haTrabajadoAntesEmpresa ?? '')
          ),
          validacionReintegro: {
            cumpleTiempo: !!validacionReintegroFromApi?.cumpleTiempo,
            procesosDisciplinarios: !!validacionReintegroFromApi?.procesosDisciplinarios,
            aprobadoOperaciones: !!validacionReintegroFromApi?.aprobadoOperaciones,
          },
        };

        setFormData((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            seleccion: {
              ...(prev.seleccion || {}),
              ...nextSeleccion,
            },
            AntecedentesMedicos: pick(
              data,
              ['antecedentes_medicos', 'antecedentesMedicos', 'AntecedentesMedicos'],
              prev?.AntecedentesMedicos || ''
            ),
            medicamentos: pick(data, ['medicamentos'], prev?.medicamentos || ''),
          };
        });
      } catch (error) {
        console.error('Error al cargar /api/datos-proceso-aspirante:', error);
      } finally {
        setLoadingDatosProceso(false);
      }
    };

    fetchDatosProceso();
    // ✅ (CAMBIO) NO dependas de formData para no re-ejecutar infinito
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, aspirante?.id]);

  const actualizarPdfEntrevistaPorCargo = async (cargoNombre) => {
    // Solo actualizar una entrevista ya existente y perteneciente al proceso actual.
    // No llamar al endpoint de guardado de entrevistas ni cambiar su fecha.
    if (!Array.isArray(formData?.entrevistas) || !formData.entrevistas.length) return false;
    const persona = Number(formData.IdRegistroPersonal);
    const ciclo = formData.IdVinculacionLaboral == null ? null : Number(formData.IdVinculacionLaboral);
    if (!Number.isSafeInteger(persona) || persona <= 0 ||
        (ciclo !== null && (!Number.isSafeInteger(ciclo) || ciclo <= 0))) {
      throw new Error('El proceso actual no tiene identificadores válidos.');
    }
    const ciclosConfirmados = (await getAspirantePorCiclos(persona))?.data;
    if (!ciclosConfirmados || (ciclo === null && (ciclosConfirmados.vinculacionActual ||
        (ciclosConfirmados.vinculacionesHistoricas || []).length))) {
      throw new Error('No se pudo confirmar el ciclo de la entrevista.');
    }
    if (ciclo !== null && (Number(ciclosConfirmados.vinculacionActual?.IdVinculacionLaboral) !== ciclo ||
        ciclosConfirmados.vinculacionActual?.EstadoVinculacion !== 'EN_PROCESO')) {
      throw new Error('No se actualizará un documento de una vinculación histórica o activa.');
    }
    const consulta = await entrevistaCandidatoService.listarPorRegistro(persona, ciclo);
    const filas = Array.isArray(consulta?.data) ? consulta.data : (consulta?.data ? [consulta.data] : []);
    const entrevistasActuales = filas.filter(e =>
      Number(e.IdRegistroPersonal ?? e.IdRegistroPerso) === persona &&
      (e.IdVinculacionLaboral == null ? null : Number(e.IdVinculacionLaboral)) === ciclo
    );
    if (entrevistasActuales.length !== 1) {
      throw new Error('No se pudo identificar una única entrevista del proceso actual.');
    }

    // La consulta por ciclo impide modificar una entrevista de otro reintegro.
    const respuestaDocs = ciclo
      ? await obtenerDocumentoSeguridadBase64PorVinculacion(persona, ciclo)
      : await getDocumentosSeguridad(persona, { incluir_contenido: false });
    if (!Array.isArray(respuestaDocs?.data)) throw new Error('No se pudieron consultar los documentos de Seguridad.');
    const docs = respuestaDocs.data.filter(d => Number(d.IdTipoDocumentacion) === 67);
    if (!docs.length) return false;
    if (docs.length !== 1 || !docs[0].IdDocumento) {
      throw new Error('No se pudo identificar un único PDF de entrevista del proceso actual.');
    }

    const original = docs[0];
    const datosGuardados = datosPersonalesGuardados.current;
    const ds = formData.datosSeleccion || {};
    if (!datosGuardados || datosGuardados.id !== String(persona) ||
        (datosGuardados.ciclo ?? null) !== ciclo ||
        datosGuardados.antecedentes !== String(ds.AntecedentesMedicos ?? '').trim() ||
        datosGuardados.medicamentos !== String(ds.Medicamentos ?? '').trim() ||
        datosGuardados.respuesta !== ds.HaTrabajadoAntesEnLaEmpresa ||
        datosGuardados.tipo !== String(ds.TipoCargo)) {
      throw new Error('Hay datos personales pendientes de guardar. No se reemplazó el PDF existente.');
    }
    const pdf = await generarPdfEntrevista(cargoNombre, entrevistasActuales[0]);
    const contenido = 'data:application/pdf;base64,' + pdf;
    const respuesta = await RegistrarDocumentosSeguridad({
      idRegistroPersonal: persona,
      ...(ciclo ? { idVinculacionLaboral: ciclo } : {}),
      documentos_seguridad: [{
        IdTipoDocumentacion: 67,
        Nombre: original.Nombre || `Entrevista_Seleccion_${persona}.pdf`,
        Formato: 'application/pdf',
        DocumentoCargado: contenido,
      }],
    });
    if (!respuesta?.ok) {
      const detalle = await respuesta?.json().catch(() => ({}));
      throw new Error(typeof detalle?.detail === 'string' ? detalle.detail : 'No fue posible actualizar el PDF de entrevista.');
    }
    setFormData(prev => Number(prev.IdRegistroPersonal) !== persona ? prev : ({
      ...prev,
      documentosSeguridad: (prev.documentosSeguridad || []).map(doc =>
        String(doc.IdDocumento) === String(original.IdDocumento)
          ? { ...doc, DocumentoBase64: contenido, DocumentoCargado: contenido, _seguridadLiviano: false }
          : doc
      ),
    }));
    return true;
  };

  const handleGuardarAsignacionCargoCliente = async () => {
    // Protección visual/funcional de cargo, salario y cliente.
    // Estado 24 permite ajustes desde Selección; estados posteriores permanecen bloqueados.
    if (!puedeModificarAsignacionDesdeSeleccion) {
      toast({
        title: 'Registro de solo consulta',
        description: 'El trabajador ya no se encuentra en un estado modificable desde Selección.',
        variant: 'destructive',
      });
      return;
    }

    setSavingDatosProceso(true);
    try {
      setLoadingAspiranteDetalle(true);
      if (!formData.asignacionCargo?.IdCargo) {
  toast({
    title: 'Campo requerido',
    description: 'Debe seleccionar un cargo antes de guardar.',
    variant: 'destructive',
  });
  return;
}
      const payload = {
      IdRegistroPersonal: formData.IdRegistroPersonal,
      IdCliente: formData.asignacionCargo?.IdCliente
         ? Number(formData.asignacionCargo.IdCliente)
         : null,
      IdCargo: formData.asignacionCargo?.IdCargo
         ? Number(formData.asignacionCargo.IdCargo)
         : null,
      UsuarioActualizacion: localStorage.getItem('usuario') || 'sistema',
      Salario:
         formData?.asignacionCargo?.Salario !== undefined &&
         formData?.asignacionCargo?.Salario !== null &&
         String(formData.asignacionCargo.Salario).trim() !== ''
            ? Number(formData.asignacionCargo.Salario)
            : null
      };
      const response = await upsertAsignacionCargoCliente(payload);
      if (response.ok) {
        // El guardado del cargo fue confirmado. Sincronizar el nombre devuelto
        // por la API y después actualizar el PDF existente de forma independiente.
        try {
          const asignacionGuardada = await response.json();
          setFormData(prev => Number(prev.IdRegistroPersonal) !== Number(payload.IdRegistroPersonal) ? prev : ({
            ...prev,
            asignacionCargo: { ...prev.asignacionCargo, CargoNombre: asignacionGuardada?.CargoNombre || '' },
          }));
          if (Array.isArray(formData?.entrevistas) && formData.entrevistas.length) {
            const cargoNombre = await consultarCargoPdfEntrevista();
            const actualizado = cargoNombre ? await actualizarPdfEntrevistaPorCargo(cargoNombre) : false;
            if (actualizado) {
              toast({ title: 'Entrevista actualizada', description: 'El cargo se actualizó en el documento de Seguridad sin volver a guardar la entrevista.' });
            }
          }
        } catch (errorPdf) {
          console.error('Cargo guardado; PDF de entrevista pendiente:', errorPdf);
          toast({
            title: 'Cargo guardado, entrevista pendiente de actualizar',
            description: errorPdf?.message || 'No se pudo actualizar el PDF de entrevista. Intente nuevamente al guardar el cargo.',
            variant: 'destructive',
          });
          return;
        }
        toast({
          title: 'Asignación guardada correctamente',
          description: payload.IdCargo > 0 && payload.IdCliente > 0 && Number.isFinite(payload.Salario) && payload.Salario > 0
            ? 'El cargo, salario y cliente se guardaron correctamente.'
            : 'El cargo se guardó correctamente.',
          className: 'seleccion-toast-exito bg-white border-emerald-500 border-2 text-slate-900 shadow-xl',
        });
      }
    } catch (error) {
      toast({
        title: 'Advertencia cargo',
        description: 'Lo sentimos, no fue posible actualizar el estado proceso, si el error persiste comunicarse con el administrador',
        variant: 'destructive',
      });
      setLoadingAspiranteDetalle(false);
    } finally {
      setSavingDatosProceso(false);
      setLoadingAspiranteDetalle(false);
    }
  };

  const mostrarAlertaAsignacionPendiente = () => {
    setAlertaContexto({
      titulo: 'Asignación pendiente de guardar',
      mensaje: 'No es posible avanzar a Contratación. Complete el cargo, cliente y salario y oprima Guardar en Asignación de cargo y cliente, incluso si los datos ya aparecen diligenciados desde la RQ. Luego intente nuevamente.',
      exito: false,
      tab: 'entrevista',
      asignacion: true,
    });
  };

  // No basta con que los valores estén visibles: pueden provenir de una RQ
  // o del ciclo laboral sin haber sido guardados en AsignacionCargoCliente.
  const verificarAsignacionGuardadaParaAvance = async () => {
    try {
      const id = formData.idRegistroPersonal ?? formData.IdRegistroPersonal;
      const respuesta = await axios.get(
        `${API_BASE}/aspirantes/${id}/asignacion-guardada`,
        { headers: authHeaders }
      );
      const guardada = respuesta?.data?.data;
      const formulario = formData?.asignacionCargo || {};
      const campos = ['IdCargo', 'IdCliente', 'Salario'];
      if (!respuesta?.data?.success || !guardada ||
          !campos.every(campo => Number(guardada[campo]) > 0 &&
            Number(guardada[campo]) === Number(formulario[campo]))) {
        mostrarAlertaAsignacionPendiente();
        return false;
      }
      return true;
    } catch (error) {
      const detalle = error?.response?.data?.detail;
      if (Number(error?.response?.status) === 400 &&
          typeof detalle === 'string' && /asignación pendiente de guardar|cargo, cliente y salario/i.test(detalle)) {
        mostrarAlertaAsignacionPendiente();
      } else {
        setAlertaContexto({
          titulo: 'No fue posible verificar la asignación',
          mensaje: 'No se pudo comprobar la asignación guardada. Intente nuevamente; el estado no ha cambiado.',
          exito: false,
          tab: 'entrevista',
          asignacion: true,
        });
      }
      return false;
    }
  };

  // Muestra las validaciones de negocio devueltas por el API, tanto si
  // el servicio retorna un Response HTTP como si lanza un error.
  const mostrarErrorActualizacionEstado = (detalle, estadoInt, statusHttp) => {
    if (typeof detalle !== 'string' || !detalle.trim()) return false;
    const mensaje = detalle.trim();
    const codigo = Number(statusHttp);

    // Los fallos internos pueden contener detalles técnicos: no se muestran.
    if (codigo >= 500) return false;

    if (estadoInt === 24 && /Guarde nuevamente la entrevista con (las observaciones laborales|el concepto final de las referencias|la descripción académica)/i.test(mensaje)) {
      setAlertaContexto({ titulo: 'Entrevista desactualizada', mensaje, exito: false, tab: 'entrevista' });
      return true;
    }
    if (estadoInt === 24 && /cargo, cliente y salario/i.test(mensaje)) {
      mostrarAlertaAsignacionPendiente();
      return true;
    }
    if (mensaje.includes('documentos obligatorios de Seguridad')) {
      setDocumentosSeguridadFaltantes(mensaje.split('Documentos pendientes:')[1]?.trim().split(';').map(s => s.trim()).filter(Boolean) || ['Revise los documentos de Seguridad']);
      return true;
    }
    if (mensaje.includes('confirmación de referencias laborales')) {
      setAlertaReferenciacionObligatoria(true);
      return true;
    }
    if (mensaje.includes('entrevista de Selección')) {
      setAlertaEntrevistaObligatoria(true);
      return true;
    }

    // Las tres validaciones de vinculación se reconocen aun si el servicio
    // encapsula la respuesta y no conserva el código HTTP.
    const mensajesVinculacion = [
      'El candidato no tiene una vinculación laboral. Asigne la empresa contratante.',
      'La vinculación laboral no tiene empresa contratante asignada.',
      'La empresa contratante asignada no está activa.',
    ];
    if ((estadoInt === 24 && mensajesVinculacion.includes(mensaje)) ||
        (codigo >= 400 && codigo < 500)) {
      window.alert(mensaje);
      return true;
    }
    return false;
  };

 const handleActualizarEstadoProceso = async () => {
  setSavingDatosProceso(true);
  try {
    setLoadingAspiranteDetalle(true);

    const estadoInt = parseInt(formData.estadoProceso, 10);
    const motivoCierreFinal = String(
      formData?.entrevista?.[0]?.motivo ||
      formData?.entrevista?.motivo ||
      ''
    ).trim();

    if (estadoInt === 28 && !rechazoContratacion.esRechazoContratacion) {
      if (!tipoMotivoCierre) {
        window.alert(
          'Motivo de cierre requerido\n\nDebe seleccionar el motivo por el cual se rechaza al candidato.'
        );
        return;
      }

      if (tipoMotivoCierre === 'OTRO' && !motivoCierreOtro.trim()) {
        window.alert(
          'Motivo de cierre requerido\n\nDebe escribir el motivo del rechazo.'
        );
        return;
      }

      if (!motivoCierreFinal) {
        window.alert(
          'Motivo de cierre requerido\n\nDebe registrar un motivo válido para rechazar al candidato.'
        );
        return;
      }
    }

    const tieneCargoCompleto =
      formData?.asignacionCargo?.IdCargo !== undefined &&
      formData?.asignacionCargo?.IdCargo !== null &&
      String(formData.asignacionCargo.IdCargo).trim() !== '' &&
      String(formData.asignacionCargo.IdCargo) !== '0';

    const tieneClienteCompleto =
      formData?.asignacionCargo?.IdCliente !== undefined &&
      formData?.asignacionCargo?.IdCliente !== null &&
      String(formData.asignacionCargo.IdCliente).trim() !== '' &&
      String(formData.asignacionCargo.IdCliente) !== '0';

    const tieneSalarioCompleto =
      formData?.asignacionCargo?.Salario !== undefined &&
      formData?.asignacionCargo?.Salario !== null &&
      String(formData.asignacionCargo.Salario).trim() !== '' &&
      Number(formData.asignacionCargo.Salario) > 0;

    if (estadoInt === 24) {
      if (!tieneCargoCompleto || !tieneClienteCompleto || !tieneSalarioCompleto) {
        mostrarAlertaAsignacionPendiente();
        return;
      }
      if (!(await verificarAsignacionGuardadaParaAvance())) return;
      if (!validarDatosPersonalesEntrevista() || !validarContextoFamiliarGuardado() || !validarContextoAcademicoGuardado() || !validarContextoLaboralGuardado()) return;
    }

    if (estadoInt === 24) {
      const idVinculacion = detalleCiclos?.esReintegroActual
        ? detalleCiclos?.vinculacionActual?.IdVinculacionLaboral
        : null;
      try {
        const resultado = await entrevistaCandidatoService.listarPorRegistro(
          formData.idRegistroPersonal,
          idVinculacion
        );
        const entrevistas = Array.isArray(resultado?.data)
          ? resultado.data
          : (Array.isArray(resultado?.datos) ? resultado.datos : []);
        if (entrevistas.length === 0) {
          setAlertaEntrevistaObligatoria(true);
          return;
        }
      } catch (error) {
        toast({
          title: 'No fue posible verificar la entrevista',
          description: 'Intente nuevamente. El estado no se ha modificado.',
          variant: 'destructive',
        });
        return;
      }
    }

    // QA: verificar el documento 68 persistido antes de solicitar el estado 24.
    if (estadoInt === 24) {
      try {
        const idVinculacion = detalleCiclos?.esReintegroActual
          ? detalleCiclos?.vinculacionActual?.IdVinculacionLaboral
          : null;
        const respuestaDocumentos = idVinculacion
          ? await obtenerDocumentoSeguridadBase64PorVinculacion(formData.idRegistroPersonal, idVinculacion)
          : await getDocumentosSeguridad(formData.idRegistroPersonal);
        const documentosGuardados = Array.isArray(respuestaDocumentos?.data)
          ? respuestaDocumentos.data : [];
        const referenciaAdjunta = documentosGuardados.some(doc =>
          Number(doc.IdTipoDocumentacion) === 68 &&
          Boolean(doc.DocumentoCargado || doc.DocumentoBase64 || doc.IdDocumento)
        );
        if (!referenciaAdjunta) {
          setAlertaReferenciacionObligatoria(true);
          return;
        }
      } catch (error) {
        toast({
          title: 'No fue posible verificar la referenciación laboral',
          description: 'Intente nuevamente. El estado no se ha modificado.',
          variant: 'destructive',
        });
        return;
      }
    }

    // QA: documentos obligatorios de Seguridad, excluyendo entrevista y referencias
    // (ya validadas arriba) y los tres tipos expresamente opcionales.
    if (estadoInt === 24) {
      try {
        const idVinculacion = detalleCiclos?.esReintegroActual
          ? detalleCiclos?.vinculacionActual?.IdVinculacionLaboral : null;
        const respuesta = idVinculacion
          ? await obtenerDocumentoSeguridadBase64PorVinculacion(formData.idRegistroPersonal, idVinculacion)
          : await getDocumentosSeguridad(formData.idRegistroPersonal);
        const guardados = Array.isArray(respuesta?.data) ? respuesta.data : [];
        const idsGuardados = new Set(guardados.filter(d =>
          Boolean(d.DocumentoCargado || d.DocumentoBase64 || d.IdDocumento)
        ).map(d => Number(d.IdTipoDocumentacion)));
        // Compatibilidad existente: tratamiento de datos puede estar representado por firma digital (42).
        const ingreso = Array.isArray(formData?.documentos) ? formData.documentos : [];
        const tieneFirma = ingreso.some(d => Number(d.IdTipoDocumentacion) === 42 &&
          Boolean(d.DocumentoCargado || d.DocumentoBase64 || d.IdDocumento));
        const faltantes = documentosSeguridadObligatorios.filter(d =>
          !idsGuardados.has(d.id) && !(d.id === 73 && tieneFirma)
        );
        if (faltantes.length) {
          setDocumentosSeguridadFaltantes(faltantes.map(d => d.label));
          return;
        }
      } catch (error) {
        toast({title: 'No fue posible verificar los documentos de Seguridad',
          description: 'Intente nuevamente. El estado no se ha modificado.', variant: 'destructive'});
        return;
      }
    }

    const response = await ActualizarEstadoProcesoService(
      formData.idRegistroPersonal,
      estadoInt,
      localStorage.getItem('usuario') || 'sistema'
    );

    if (estadoInt === 28 && !rechazoContratacion.esRechazoContratacion) {
      const payload = {
        MotivoCierre: motivoCierreFinal,
        Observaciones: '',
        UsuarioActualizacion: localStorage.getItem('usuario') || 'sistema',
      };

      const responseMotivo = await upsertMotivoCierre(
        formData.IdRegistroPersonal,
        payload
      );

      if (!responseMotivo.data.ok) {
        window.alert(
          'Estado actualizado, pero ocurrió un problema al guardar el motivo de cierre.'
        );
        return;
      }
    }

    if (response.ok) {
      toast({
        title: 'Estado actualizado correctamente',
        description: estadoInt === 28
          ? `Candidato rechazado correctamente. Motivo: ${motivoCierreFinal}`
          : estadoInt === 24
            ? 'El candidato avanzó a Contratación exitosamente.'
            : 'El estado del proceso fue actualizado con éxito.',
        className: 'seleccion-toast-exito bg-white border-emerald-500 border-2 text-slate-900 shadow-xl',
      });
    } else {
      let cuerpoError = null;
      if (typeof response?.clone === 'function') {
        cuerpoError = await response.clone().json().catch(() => null);
      } else if (typeof response?.json === 'function') {
        cuerpoError = await response.json().catch(() => null);
      }
      const detalle = cuerpoError?.detail ?? response?.data?.detail ?? response?.detail;
      if (mostrarErrorActualizacionEstado(detalle, estadoInt, response?.status)) return;

      window.alert(
        'No fue posible actualizar el estado.\n\nVerifique la información e intente nuevamente.'
      );
    }
  } catch (error) {
    const detalleBackend = error?.response?.data?.detail ?? error?.data?.detail;
    const codigoHttp = error?.response?.status ?? error?.status;
    const estadoInt = parseInt(formData.estadoProceso, 10);
    if (mostrarErrorActualizacionEstado(detalleBackend, estadoInt, codigoHttp)) return;

    // Compatibilidad con servicios que convierten la validación del API en
    // Error.message. Solo se reconocen los mensajes funcionales conocidos.
    if (detalleBackend == null && mostrarErrorActualizacionEstado(error?.message, estadoInt,
        Number(codigoHttp) >= 500 ? codigoHttp : undefined)) return;

    window.alert(
      'Error al actualizar el estado.\n\nNo fue posible actualizar el estado del proceso. Si el error persiste, comuníquese con el administrador.'
    );
    console.error('Error al actualizar estado del proceso:', error);
  } finally {
    setSavingDatosProceso(false);
    setLoadingAspiranteDetalle(false);
  }
};

  const [clienteQuery, setClienteQuery] = useState('');
  const clientesFiltrados = listaClientes.filter((c) =>
    c.name.toLowerCase().includes(clienteQuery.toLowerCase().trim())
  );

  const handleCrearCliente = async () => {
    const nombre = nuevoClienteNombre.trim().replace(/\s+/g, ' ');
    if (!nombre) {
      toast({ title: 'Campo requerido', description: 'Debe escribir el nombre del cliente.', variant: 'destructive' });
      return;
    }

    setCreandoCliente(true);
    try {
      const nuevo = await crearClienteApi({
        Nombre: nombre,
        CreadoPor: localStorage.getItem('usuario') || 'sistema',
      });

      const clienteCreado = { id: Number(nuevo.IdCliente), name: String(nuevo.Nombre || nombre).trim() };
      setListaClientes((prev) => {
        const sinDuplicar = prev.filter((c) => Number(c.id) !== clienteCreado.id);
        return [...sinDuplicar, clienteCreado].sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));
      });
      setFormData((prev) => ({
        ...prev,
        asignacionCargo: { ...(prev.asignacionCargo || {}), IdCliente: clienteCreado.id },
      }));
      setClienteQuery('');
      setNuevoClienteNombre('');
      setCrearClienteOpen(false);
      toast({
        title: 'Cliente creado',
        description: `El cliente ${clienteCreado.name} fue creado y seleccionado.`,
        className: 'bg-white border-2 border-emerald-500 text-slate-900 shadow-xl',
      });
    } catch (error) {
      const esDuplicado = error?.status === 409;

      toast({
        title: esDuplicado
          ? 'Cliente existente'
          : 'No fue posible crear el cliente',
        description:
          error?.detail ||
          error?.message ||
          'Intente nuevamente.',
        className: esDuplicado
          ? 'bg-white border-2 border-amber-500 text-slate-900 shadow-xl'
          : 'bg-white border-2 border-red-500 text-slate-900 shadow-xl',
      });
    } finally {
      setCreandoCliente(false);
    }
  };

  // Helper states for dynamic lists
  const [newFamiliar, setNewFamiliar] = useState({
    parentesco: '',
    nombre: '',
    edad: '',
    ocupacion: '',
    observaciones: formData?.observacionesNucleFamiliarEntrevista
  });

  // ✅ Estructuras de validación (Selección)
  const EMPTY_REF_LAB_VALIDACION = {
    concepto: 'Sin hallazgo',
    desempeñoReportado: 'Desempeño positivo',
    motivoRetiroReal: 'Renuncia voluntaria',
    personaQueReferencia: '',
    telefono: '',
    referenciadoPor: 'Genoveva Cubides',
    eps: '',
    tiempoDuracion: 'Menos de 2 meses',
    comentariosEntrevistador: '',
  };

  const EMPTY_REF_PERS_VALIDACION = {
    tiempoDuracion: '',
    descripcion: '',
    lugarVivienda: '',
    tieneHijos: '',
    ObservacionesReferenciador: '',
  };

  const [newRefLaboral, setNewRefLaboral] = useState(EMPTY_REF_LAB_VALIDACION);
  const [newRefPersonal, setNewRefPersonal] = useState(EMPTY_REF_PERS_VALIDACION);

  const EMPTY_EXPERIENCIA_LABORAL = {
  IdExperienciaLaboral: null,
  Compania: '',
  Cargo: '',
  Funciones: '',
  TiempoDuracion: '',
  JefeInmediato: '',
  TelefonoJefe: '',
  FechaIngreso: '',
  FechaRetiro: '',
};

const [isAddingExperiencia, setIsAddingExperiencia] = useState(false);
const [newExperiencia, setNewExperiencia] = useState(EMPTY_EXPERIENCIA_LABORAL);

const soloLetras = (valor) => valor.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
const soloLetrasYNumeros = (valor) => valor.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s]/g, '');
const soloNumeros = (valor) => valor.replace(/[^0-9]/g, '');

  const [selectedRefLabIdx, setSelectedRefLabIdx] = useState(null);
  const [selectedRefPersIdx, setSelectedRefPersIdx] = useState(null);

  // ✅ Modal Observaciones (solo para referencia laboral)
  const [obsRefLabOpen, setObsRefLabOpen] = useState(false);
  const [obsRefLabText, setObsRefLabText] = useState('');

  const [isAddingFamiliar, setIsAddingFamiliar] = useState(false);
  const [isAddingRefLab, setIsAddingRefLab] = useState(false);
  const [isAddingRefPers, setIsAddingRefPers] = useState(false);

  // Entrevista Modal State
  const [entrevistaModalOpen, setEntrevistaModalOpen] = useState(false);
  const [alertaEntrevistaObligatoria, setAlertaEntrevistaObligatoria] = useState(false);
  const [alertaReferenciacionObligatoria, setAlertaReferenciacionObligatoria] = useState(false);
  const [documentosSeguridadFaltantes, setDocumentosSeguridadFaltantes] = useState([]);
  const [selectedEntrevista, setSelectedEntrevista] = useState(null);

  // ✅ (CAMBIO) Estados para el Select "Estado del Proceso General"
  const statusOptions = (() => {
    const filtered = (ALL_STATUS_OPTIONS || []).filter(
      (s) => s !== 'Contratación Validada' && s !== 'CONTRATACIÓN VALIDADA'
    );
    return filtered.includes('RECHAZADO') ? filtered : ['RECHAZADO', ...filtered];
  })();

  // Estados cuyo ESTADO GENERAL Selección puede consultar, pero no modificar.
  // El 24 permanece protegido para evitar que el aspirante regrese al flujo de Selección.
  const estadosSoloConsultaSeleccion = new Set([24, 25, 30, 31, 32, 33, 35]);
  const estadoActualProceso = Number(
    formData?.idEstadoProcesoActual ?? formData?.estadoProceso ?? 0
  );
  const puedeModificarEstadoDesdeSeleccion =
    !estadosSoloConsultaSeleccion.has(estadoActualProceso);

  // Cargo, salario y cliente:
  // En estado 24 - Avanza a Contratación, Selección SÍ puede ajustarlos.
  // Desde 25 en adelante continúan siendo de solo consulta desde Selección.
  const estadosAsignacionSoloConsultaSeleccion = new Set([25, 30, 31, 32, 33, 35]);
  const puedeModificarAsignacionDesdeSeleccion =
    !estadosAsignacionSoloConsultaSeleccion.has(estadoActualProceso);

  useEffect(() => {
    if (aspirante) {
      const estadoFinal =
        aspirante.IdEstadoProceso !== undefined && aspirante.IdEstadoProceso !== null
          ? aspirante.IdEstadoProceso
          : (aspirante.estado && aspirante.estado !== 'Contratación Validada' && aspirante.estado !== 'CONTRATACIÓN VALIDADA'
            ? aspirante.estado
            : 'RECHAZADO');

      setFormData(prev => ({
        ...initialFormData,
        ...aspirante,
        estado: estadoFinal?.toString(),
        seleccion: aspirante.seleccion || {
          fechaProceso: aspirante.fechaRegistro || new Date().toISOString().split('T')[0],
          tipoCargo: aspirante.cargo || 'Operativo',
          tipoIntegro: 'Nuevo',
          identificacion: aspirante.cedula,
          haTrabajadoAntesEmpresa: (aspirante.seleccion && aspirante.seleccion.haTrabajadoAntesEmpresa) ? aspirante.seleccion.haTrabajadoAntesEmpresa : '',
          validacionReintegro: (aspirante.seleccion && aspirante.seleccion.validacionReintegro) ? aspirante.seleccion.validacionReintegro : {
            cumpleTiempo: false,
            procesosDisciplinarios: false,
            aprobadoOperaciones: false
          }
        },
        formacion: aspirante.formacion || {
          nivelAcademico: '',
          formacionAcademica: '',
          estudiaActualmente: 'No',
          experienciaPrevia: 'No',
          estado: ''
        },
        // ✅ (CAMBIO) entrevista como array (para entrevista[0])
        entrevista: Array.isArray(aspirante.entrevista)
          ? aspirante.entrevista
          : (aspirante.entrevista ? [aspirante.entrevista] : []),

        entrevistas: aspirante.entrevistas || [],
        referenciasLaborales: aspirante.referenciasLaborales || [],
        referenciasPersonales: aspirante.referenciasPersonales || aspirante.referencias || [],
        contactoEmergencia: aspirante.contactoEmergencia || { nombre: '', parentesco: '', telefono: '', direccion: '' },

        // ⚠️ Nota: aquí tu "documentos" es objeto, pero arriba en el fetch es array.
        // Lo dejo igual como lo tenías para no romper nada; solo asegúrate que en tu UI no mezclas ambos.
        documentos: aspirante.documentos || {
          fotoFrontalUrl: '',
          conflictoInteres: 'NO',
          autorizacionDatos: false,
          firmaDigitalUrl: '',
          hojaVida: false,
          cedulaCiudadania: false,
          certificadosLaborales: false,
          certificadoEstudio: false,
          certificadosPersonales: false,
          tarjetaProfesional: false,
          certificadoFondosPension: false,
          certificadoAfiliacionEPS: false,
          carnetVacunas: false,
          fotoReciboPublico: false,
          certificacionBancaria: false
        }
      }));
    }
  }, [aspirante, isOpen]);

  const handleConfirmarEmpresaContratante = async () => {
    if (!aspirante?.id || !empresaContratanteSeleccionada) {
      toast({
        title: 'Empresa contratante obligatoria',
        description: 'Selecciona Aseos La Perfección o Mantener Ingeniería para continuar.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setGuardandoEmpresaContratante(true);

      const response = await axios.post(
        `${API_BASE}/aspirantes/${aspirante.id}/empresa-contratante`,
        {
          IdEmpresaContratante: Number(empresaContratanteSeleccionada),
          UsuarioActualizacion: localStorage.getItem('usuario') || null,
        },
        { headers: { ...authHeaders } }
      );

      const data = response?.data || {};
      setEmpresaContratanteActual({
        IdEmpresaContratante: Number(data?.IdEmpresaContratante),
        CodigoEmpresa: data?.CodigoEmpresa || '',
        NombreEmpresa: data?.NombreEmpresa || '',
        LogoEmpresa: data?.LogoEmpresa || '',
      });
      setEmpresaContratanteSeleccionada(String(data?.IdEmpresaContratante));
      setEmpresaContratanteConfirmada(true);

      datosPersonalesGuardados.current = null;
      setDetalleListoId(null);
      setLoadingAspiranteDetalle(true);
      setRevisionDetalle(prev => prev + 1);

      toast({
        title: 'Empresa contratante asignada',
        description: `${data?.CodigoEmpresa || ''} ${data?.NombreEmpresa || ''}`.trim(),
      });
    } catch (error) {
      console.error('Error asignando empresa contratante:', error);
      toast({
        title: 'No fue posible asignar la empresa',
        description: error?.response?.data?.detail || 'Ocurrió un error al guardar la empresa contratante.',
        variant: 'destructive',
      });
    } finally {
      setGuardandoEmpresaContratante(false);
    }
  };

  // El modal original permanece visible; bloquear acciones hasta completar la carga.
  const detalleBloqueado = loadingAspiranteDetalle || Boolean(errorCargaDetalle) ||
    String(detalleListoId) !== String(aspirante?.id);

  if (!formData) return null;

  
   // Modificar handleInputChange para guardar el texto (label) si value es un objeto de lista
   const handleInputChange = (section, field, value) => {
         let processedValue = value;
         // Si el campo es 'estado' en la raíz, siempre guardar el id (número)
         if (section === 'root' && field === 'estado') {
            processedValue = value ? Number(value) : '';
         } else if (value && typeof value === 'object' && value.label) {
            processedValue = value.label;
         }
         setFormData(prev => {
            if (!prev) return prev;
            // Sincronizar IdTipoEstadoFormacion y estadoFormacion.IdTipoEstadoFormacion
            if (section === 'root' && field === 'IdTipoEstadoFormacion') {
               return {
                  ...prev,
                  IdTipoEstadoFormacion: processedValue,
                  estadoFormacion: {
                     ...prev.estadoFormacion,
                     IdTipoEstadoFormacion: processedValue
                  }
               };
            }
            // Sincronizar DescripcionFormacionAcademica y descripcionFormacionAcademica
            if (section === 'root' && (field === 'DescripcionFormacionAcademica' || field === 'descripcionFormacionAcademica')) {
               return {
                  ...prev,
                  descripcionFormacionAcademica: processedValue
               };
            }
            if (section === 'root') {
               return { ...prev, [field]: processedValue };
            }
            if (section === 'newRefLaboral') {
               return { ...prev, newRefLaboral: { ...prev.newRefLaboral, [field]: processedValue } };
            }
            if (section) {
               return { ...prev, [section]: { ...prev[section], [field]: processedValue } };
            }
            return { ...prev, [field]: processedValue };
         });
      // Si el campo es de newRefLaboral, actualizar el estado correspondiente
      if (section === 'newRefLaboral') {
         setNewRefLaboral(prev => ({ ...prev, [field]: processedValue }));
      }
      // Si el campo es de newRefPersonal, actualizar el estado correspondiente
      if (section === 'newRefPersonal') {
         setNewRefPersonal(prev => ({ ...prev, [field]: processedValue }));
      }
   };


   // Elimina documentos (seguridad u obligatorios) del estado
 const removeDocument = async (docId) => {
  try {
    const idRegistroPersonal =
      formData?.IdRegistroPersonal ||
      aspirante?.id ||
      aspirante?.IdRegistroPersonal ||
      null;

    if (!idRegistroPersonal) {
      alert('No se encontró el IdRegistroPersonal.');
      return;
    }

    const idVinculacionLaboralActual =
      detalleCiclos?.esReintegroActual
        ? detalleCiclos?.vinculacionActual?.IdVinculacionLaboral || null
        : null;

    const response = await EliminarDocumentoSeguridadPorTipo(
      idRegistroPersonal,
      docId,
      idVinculacionLaboralActual
    );

    if (!response.ok) {
      const txt = await response.text();
      console.error('Error eliminando documento de seguridad:', txt);
      alert('No fue posible eliminar el documento.');
      return;
    }

    const respDocsSeguridad = idVinculacionLaboralActual
      ? await obtenerDocumentoSeguridadBase64PorVinculacion(
          idRegistroPersonal,
          idVinculacionLaboralActual
        )
      : await getDocumentosSeguridad(idRegistroPersonal);

    const documentosSeguridadActualizados = respDocsSeguridad?.data || [];

    setFormData(prev => ({
      ...prev,
      documentosSeguridad: documentosSeguridadActualizados,
    }));

    alert('Documento eliminado correctamente.');
  } catch (error) {
    console.error('Error eliminando documento de seguridad:', error);
    alert('Ocurrió un error al eliminar el documento.');
  }
};

   const extensionesPruebas = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.webp,.bmp,.tif,.tiff,.txt,.csv,.odt,.ods,.odp';
   const cargarPruebas = async (event) => {
      const archivos = Array.from(event.target.files || []);
      event.target.value = '';
      const contexto = contextoPruebas.current;
      if (!archivos.length || procesandoPruebas) return;
      setProcesandoPruebas(true);
      try {
         if (archivos.some(file => !file.size || !extensionesPruebas.split(',').includes('.' + file.name.split('.').pop().toLowerCase()))) {
            throw new Error('Seleccione archivos no vacíos de los formatos permitidos.');
         }
         const nuevos = await Promise.all(archivos.map(file => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('No se pudo leer ' + file.name));
            reader.onload = () => resolve({ IdTipoDocumentacion: 21, Nombre: file.name,
               DocumentoBase64: reader.result, Formato: file.type || 'application/octet-stream' });
            reader.readAsDataURL(file);
         })));
         if (contextoPruebas.current === contexto) setPruebasPendientes(prev => [...prev, ...nuevos]);
      } catch (error) {
         toast({ title: 'No se pudieron adjuntar las pruebas', description: error.message, variant: 'destructive' });
      } finally {
         if (contextoPruebas.current === contexto) setProcesandoPruebas(false);
      }
   };

   const eliminarPruebaGuardada = async (doc) => {
      if (procesandoPruebas || !doc.IdDocumento || !window.confirm('¿Eliminar esta prueba de conocimiento?')) return;
      const contexto = contextoPruebas.current;
      const idRegistro = formData.IdRegistroPersonal || aspirante?.id;
      const idCiclo = formData.IdVinculacionLaboral || detalleCiclos?.vinculacionActual?.IdVinculacionLaboral || null;
      setProcesandoPruebas(true);
      try {
         const respuesta = await EliminarPruebaConocimiento(idRegistro, doc.IdDocumento, idCiclo);
         if (!respuesta.ok) {
            const error = await respuesta.json().catch(() => ({}));
            throw new Error(typeof error.detail === 'string' ? error.detail : 'No fue posible eliminar la prueba.');
         }
         if (contextoPruebas.current === contexto) setFormData(prev => ({ ...prev,
            documentosSeguridad: (prev.documentosSeguridad || []).filter(d => String(d.IdDocumento) !== String(doc.IdDocumento))
         }));
         toast({ title: 'Prueba eliminada correctamente' });
      } catch (error) {
         toast({ title: 'No se pudo eliminar la prueba', description: error.message, variant: 'destructive' });
      } finally {
         if (contextoPruebas.current === contexto) setProcesandoPruebas(false);
      }
   };

   // QA: guardar documentos de Selección y generar el 73 únicamente si falta.
   const handleEnviarDocumentosSeguridad = async (docsSeguridad) => {
      setLoadingAspiranteDetalle(true);
      try {
         const idRegistroPersonal = Number(
            formData?.IdRegistroPersonal || aspirante?.IdRegistroPersonal || aspirante?.id || 0
         );
         if (!Number.isSafeInteger(idRegistroPersonal) || idRegistroPersonal <= 0) {
            throw new Error('No se encontró un IdRegistroPersonal válido.');
         }

         // No reenviar entradas vacías; no confundir una tarjeta con un archivo real.
         const docsSeguridadFinal = (Array.isArray(docsSeguridad) ? docsSeguridad : [])
            .filter((doc) => String(doc.IdTipoDocumentacion) !== '21' && Boolean(doc?.DocumentoBase64 || doc?.DocumentoCargado));
         docsSeguridadFinal.push(...pruebasPendientes);
         const yaTieneTratamiento = Boolean(obtenerTratamientoDatosGuardado()) ||
            docsSeguridadFinal.some((doc) => String(doc.IdTipoDocumentacion) === '73');
         let errorTratamiento = null;

         if (!yaTieneTratamiento) {
            try {
               const pdfBase64 = await generarPdfTratamientoDatos();
               docsSeguridadFinal.push({
                  IdTipoDocumentacion: 73,
                  Nombre: `Tratamiento_Datos_${idRegistroPersonal}.pdf`,
                  DocumentoBase64: `data:application/pdf;base64,${pdfBase64}`,
                  Formato: 'application/pdf',
               });
            } catch (error) {
               errorTratamiento = error;
               console.warn('No se pudo generar Tratamiento de Datos (73):', error);
            }
         }

         // Conservar el bloqueo de producción si falta generar el documento obligatorio.
         if (errorTratamiento) throw errorTratamiento;

         if (docsSeguridadFinal.length === 0) {
            toast({ title: 'No hay documentos nuevos para guardar' });
            return;
         }

         // El backend QA identifica el ciclo incluso en una contratación NUEVA.
         // No guardar el 73 como legado cuando la vinculación actual ya existe.
         const idVinculacionLaboralActual = Number(
            formData?.IdVinculacionLaboral ||
            detalleCiclos?.vinculacionActual?.IdVinculacionLaboral || 0
         ) || null;
         const payload = {
            idRegistroPersonal,
            ...(idVinculacionLaboralActual
               ? { idVinculacionLaboral: idVinculacionLaboralActual }
               : {}),
            documentos_seguridad: docsSeguridadFinal.map((doc) => ({
               IdTipoDocumentacion: doc.IdTipoDocumentacion,
               Nombre: doc.Nombre,
               DocumentoCargado: doc.DocumentoBase64 || doc.DocumentoCargado,
               Formato: doc.Formato || 'application/pdf',
            })),
         };
         const respuesta = await RegistrarDocumentosSeguridad(payload);
         if (!respuesta?.ok) {
            const errorApi = await respuesta?.json().catch(() => ({}));
            throw new Error(errorApi?.detail || `Error al guardar documentos de Selección (HTTP ${respuesta?.status || 'desconocido'}).`);
         }

         setPruebasPendientes([]);
         const tratamientoGuardadoAhora = docsSeguridadFinal.find(
            (doc) => String(doc.IdTipoDocumentacion) === '73'
         );
         if (tratamientoGuardadoAhora) {
            setFormData((prev) => ({
               ...prev,
               documentosSeguridad: [
                  ...(Array.isArray(prev.documentosSeguridad) ? prev.documentosSeguridad : [])
                     .filter((doc) => String(doc?.IdTipoDocumentacion) !== '73'),
                  tratamientoGuardadoAhora,
               ],
            }));
         }

         try {
            const respDocs = idVinculacionLaboralActual
               ? await obtenerDocumentoSeguridadBase64PorVinculacion(
                   idRegistroPersonal, idVinculacionLaboralActual
                 )
               : await getDocumentosSeguridad(idRegistroPersonal);
            if (Array.isArray(respDocs?.data)) {
               setFormData((prev) => ({ ...prev, documentosSeguridad: respDocs.data }));
            }
         } catch (errorConsulta) {
            console.warn('Documentos guardados; no se pudo refrescar Seguridad:', errorConsulta);
         }

         toast({ title: 'Documentos de Selección guardados correctamente' });
      } catch (error) {
         console.error('Error al guardar documentos de Selección:', error);
         toast({
            title: 'No se pudieron guardar los documentos de Selección',
            description: error?.message || 'Revise la respuesta del backend de QA.',
            variant: 'destructive',
         });
      } finally {
         setLoadingAspiranteDetalle(false);
      }
   };


   // field: id del documento, value: base64 o url
   const handleDocumentChange = (field, value, extra = {}) => {
      setFormData(prev => {
         let documentos = Array.isArray(prev.documentos) ? [...prev.documentos] : [];
         let documentosSeguridad = Array.isArray(prev.documentosSeguridad) ? [...prev.documentosSeguridad] : [];
         // Si ya existe, reemplaza; si no, agrega
         const idx = documentos.findIndex(d => String(d.IdTipoDocumentacion) === String(field));
         const idxSeg = documentosSeguridad.findIndex(d => String(d.IdTipoDocumentacion) === String(field));
         const newDoc = {
            IdTipoDocumentacion: field,
            DocumentoBase64: value,
            ...extra
         };
         if (idx !== -1) {
            documentos[idx] = { ...documentos[idx], ...newDoc };
         } else {
            documentos.push(newDoc);
         }
         // Si es un documento de seguridad, también actualizar documentosSeguridad
         const isSeguridad = documentosSeguridad.some(d => String(d.IdTipoDocumentacion) === String(field)) ||
            (typeof field !== 'undefined' && documentosSeguridad.length < 1 && documentosSeguridad !== undefined &&
              (Array.isArray(documentosSeguridad) || documentosSeguridad === undefined));
         if (documentosSeguridad && documentosSeguridad.length >= 0 &&
            (documentosSeguridad.some(d => String(d.IdTipoDocumentacion) === String(field)) ||
             documentosSeguridad.length === 0 || idxSeg === -1)) {
            if (idxSeg !== -1) {
               documentosSeguridad[idxSeg] = { ...documentosSeguridad[idxSeg], ...newDoc };
            } else {
               documentosSeguridad.push(newDoc);
            }
         }
         return {
            ...prev,
            documentos,
            documentosSeguridad
         };
      });
   };

   // field: id del documento, event: input event
   const handleFileUpload = (field, event) => {
      let file, docId;
      // Permitir ambos órdenes de argumentos por compatibilidad con UI
      if (typeof field === 'object' && event) {
         // llamado como (e, id)
         file = field.target.files[0];
         docId = event;
      } else {
         // llamado como (id, e)
         file = event.target.files[0];
         docId = field;
      }
      if (file && docId) {
         const reader = new FileReader();
         reader.onloadend = () => {
            handleDocumentChange(docId, reader.result, { Nombre: file.name });
         };
         reader.readAsDataURL(file);
      }
   };

   // Simple signature pad component using canvas
   const SignaturePad = ({ value, onChange }) => {
      const canvasRef = useRef(null);
      const drawing = useRef(false);

      useEffect(() => {
         const canvas = canvasRef.current;
         if (!canvas) return;
         const ctx = canvas.getContext('2d');
         ctx.lineWidth = 2;
         ctx.lineCap = 'round';
         // If there's an existing value (dataURL), draw it as image
         if (value) {
            const img = new Image();
            img.onload = () => {
               ctx.clearRect(0, 0, canvas.width, canvas.height);
               ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            };
            img.src = value;
         }
      }, [value]);

      const getPos = (e) => {
         const rect = canvasRef.current.getBoundingClientRect();
         if (e.touches && e.touches[0]) {
            return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
         }
         return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };

      const start = (e) => {
         drawing.current = true;
         const pos = getPos(e);
         const ctx = canvasRef.current.getContext('2d');
         ctx.beginPath();
         ctx.moveTo(pos.x, pos.y);
         e.preventDefault();
      };

      const move = (e) => {
         if (!drawing.current) return;
         const pos = getPos(e);
         const ctx = canvasRef.current.getContext('2d');
         ctx.lineTo(pos.x, pos.y);
         ctx.stroke();
         e.preventDefault();
      };

      const end = (e) => {
         if (!drawing.current) return;
         drawing.current = false;
         e.preventDefault();
      };

      const clear = () => {
         const canvas = canvasRef.current;
         const ctx = canvas.getContext('2d');
         ctx.clearRect(0, 0, canvas.width, canvas.height);
         onChange('');
      };

      const save = () => {
         const dataUrl = canvasRef.current.toDataURL('image/png');
         onChange(dataUrl);
      };

      return (
         <div className="flex flex-col items-start gap-2">
            <canvas
               ref={canvasRef}
               width={380}
               height={120}
               className="border rounded-md touch-none"
               onMouseDown={start}
               onMouseMove={move}
               onMouseUp={end}
               onMouseLeave={end}
               onTouchStart={start}
               onTouchMove={move}
               onTouchEnd={end}
            />
            
         </div>
      );
   };

  // --- Dynamic List Handlers ---

  // Familiar
   const addFamiliar = () => {
      // Mapear las propiedades a las que espera el renderizado (mayúsculas)
      const familiar = {
         Nombre: newFamiliar.nombre || '',
         Parentesco: newFamiliar.parentesco || '',
         Edad: newFamiliar.edad || '',
         Ocupacion: newFamiliar.ocupacion || '',
         Telefono: newFamiliar.telefono || '',
         DependeEconomicamente: newFamiliar.depende || '',
         Observaciones: newFamiliar.observaciones || '',
         observaciones: { Observaciones: newFamiliar.observaciones || '' },
      };
      setFormData(prev => ({ ...prev, nucleoFamiliar: [...prev.nucleoFamiliar, familiar] }));
      setNewFamiliar({ parentesco: '', nombre: '', edad: '', ocupacion: '', telefono: '', depende: '', observaciones: formData?.observacionesNucleFamiliarEntrevista });
      setIsAddingFamiliar(false);
   };
  const removeFamiliar = (index) => {
    setFormData(prev => ({ ...prev, nucleoFamiliar: prev.nucleoFamiliar.filter((_, i) => i !== index) }));
  };

   const cancelarRefLaboral = async () => {
      setIndexValidacionExperiencia(null);
      setNombreContacto('');
      setIsAddingRefLab(false);
   };


  // Adjunto del consolidado 68, reutilizable tras guardar una validación
  // y mediante el botón de reintento para referencias ya registradas.
  // No modifica las experiencias ni crea nuevas validaciones laborales.
  const adjuntarPdfConsolidadoReferencias = async () => {
    const idRegistroPersonal = Number(
      formData?.IdRegistroPersonal || aspirante?.IdRegistroPersonal || aspirante?.id || 0
    );
    if (!Number.isSafeInteger(idRegistroPersonal) || idRegistroPersonal <= 0) {
      throw new Error('No se encontró un IdRegistroPersonal válido.');
    }

    const respPdf = await GenerarPdfConsolidadoReferencias(idRegistroPersonal);
    const cuerpoPdf = await respPdf.text();
    let dataPdf = {};
    try {
      dataPdf = JSON.parse(cuerpoPdf);
    } catch (_) {
      // Si el servidor responde HTML o texto en vez de JSON, se informará.
    }

    if (!respPdf.ok) {
      const detalle = typeof dataPdf?.detail === 'string'
        ? dataPdf.detail
        : (dataPdf?.error || dataPdf?.mensaje || `HTTP ${respPdf.status}`);
      throw new Error(`No se pudo generar el PDF consolidado: ${detalle}`);
    }

    // El servicio devuelve un Response; no debe exigirse "ok: true" dentro
    // del JSON si el backend ya respondió exitosamente y envió el PDF.
    if (dataPdf?.ok === false) {
      throw new Error(dataPdf?.mensaje || dataPdf?.error || 'El backend no pudo generar el consolidado.');
    }
    const pdfRespuesta = dataPdf?.pdf_base64 ?? dataPdf?.data?.pdf_base64;
    if (typeof pdfRespuesta !== 'string' || !pdfRespuesta.trim()) {
      throw new Error('El consolidado no devolvió pdf_base64. Revisar /generar-consolidado en QA.');
    }
    const pdfBase64 = pdfRespuesta
      .replace(/^data:[^,]*;base64,/, '')
      .replace(/\s/g, '');
    if (!pdfBase64.startsWith('JVBERi0')) {
      throw new Error('La respuesta del consolidado no parece un archivo PDF válido.');
    }

    // Mantener la separación que ya usa el formulario para reintegros.
    const idVinculacionLaboralActual = detalleCiclos?.esReintegroActual
      ? (detalleCiclos?.vinculacionActual?.IdVinculacionLaboral || null)
      : null;

    const payloadDocumento = {
      idRegistroPersonal,
      ...(idVinculacionLaboralActual
        ? { idVinculacionLaboral: idVinculacionLaboralActual }
        : {}),
      documentos_seguridad: [{
        IdTipoDocumentacion: 68,
        DocumentoCargado: `data:application/pdf;base64,${pdfBase64}`,
        Formato: 'application/pdf',
        Nombre: `Confirmacion_Referencias_${idRegistroPersonal}.pdf`,
      }],
    };

    const respuestaUpload = await RegistrarDocumentosSeguridad(payloadDocumento);
    if (!respuestaUpload?.ok) {
      const cuerpoError = await respuestaUpload?.json().catch(() => ({}));
      const detalle = typeof cuerpoError?.detail === 'string'
        ? cuerpoError.detail
        : (cuerpoError?.error || `HTTP ${respuestaUpload?.status ?? 'sin respuesta'}`);
      throw new Error(`No se pudo adjuntar el PDF de referencias: ${detalle}`);
    }

    // El upload ya fue confirmado; un fallo al refrescar la vista no debe
    // presentarse como si el documento no se hubiera guardado.
    try {
      const respDocsSeguridad = idVinculacionLaboralActual
        ? await obtenerDocumentoSeguridadBase64PorVinculacion(
            idRegistroPersonal, idVinculacionLaboralActual
          )
        : await getDocumentosSeguridad(idRegistroPersonal);
      setFormData(prev => ({
        ...prev,
        documentosSeguridad: respDocsSeguridad?.data || [],
      }));
    } catch (errorConsulta) {
      console.warn('Documento 68 guardado; no fue posible refrescar Seguridad:', errorConsulta);
    }
  };

  const reintentarAdjuntoReferencias = async () => {
    if (adjuntandoReferencias) return;
    setAdjuntandoReferencias(true);
    try {
      await adjuntarPdfConsolidadoReferencias();
      toast({
        title: 'Referencias adjuntadas',
        description: 'El PDF consolidado de referencias quedó guardado en Documentos de Seguridad.',
      });
    } catch (error) {
      console.error('[Selección] Error reintentando adjunto 68:', error);
      toast({
        title: 'No se pudo adjuntar el consolidado de referencias',
        description: error?.message || 'Revise la respuesta del generador de consolidado en QA.',
        variant: 'destructive',
      });
    } finally {
      setAdjuntandoReferencias(false);
    }
  };

   const addRefLaboral = async () => {
      if (selectedRefLabIdx === null || selectedRefLabIdx === undefined) {
         // No cerrar ni limpiar, solo salir
         return;
      }

      const refLab = (formData.referenciasLaborales || [])[selectedRefLabIdx] || {};
      let idExperienciaLaboral = null;
      if (Array.isArray(formData.experienciaLaboral) && formData.experienciaLaboral[selectedRefLabIdx]) {
        idExperienciaLaboral = formData.experienciaLaboral[selectedRefLabIdx].IdExperienciaLaboral || null;
      } else {
        idExperienciaLaboral = refLab.id || refLab.IdExperienciaLaboral || null;
      }
      // Si los campos son objetos de lista, extraer el texto, si no, enviar el valor tal cual
      const getTextValue = (val) => {
         if (!val) return '';
         if (typeof val === 'object' && val.label) return val.label;
         return val;
      };

      const payload = {
         IdExperienciaLaboral: idExperienciaLaboral,
         Concepto: concepto || '',
         DesempenoReportado: desempeñoReportado || '',
         MotivoRetiroReal: motivoRetiro || '',
         PersonaQueReferencia: personaQReferencia || '',
         CreadoEn: new Date().toISOString(),
         ActualizadoEn: new Date().toISOString(),
         Telefono: telefonoExperiencia || '',
         ReferenciadoPor: referenciadoPor || '',
         Eps: reEps || '',
         TiempoDuracion: tiempoDuracion || '',
         FechaExpedicionDocumentoIdentidad: fechaExpedicion || '',
         ComentariosDelReferenciado: comentariosReferenciador || '',
      };

    // Primero registrar la validación; el PDF es una operación independiente.
    // Acepta cualquier estado HTTP exitoso (200, 201, etc.).
    try {
      const response = await ValidarExperienciaLaboral(payload);
      if (!response?.ok) {
        const errorApi = await response?.json().catch(() => ({}));
        const detalle = typeof errorApi?.detail === 'string'
          ? errorApi.detail
          : (errorApi?.error || `HTTP ${response?.status ?? 'sin respuesta'}`);
        throw new Error(`No se guardó la validación laboral: ${detalle}`);
      }

      await ActualizarEstadoValidacionExperienciaLaboral(payload);
      setIsAddingRefLab(false);
      setNombreContacto('');
      setIndexValidacionExperiencia(null);

      // La validación ya quedó guardada. Si falla el adjunto 68, informar
      // sin volver a registrar ni duplicar esta validación.
      try {
        await adjuntarPdfConsolidadoReferencias();
        toast({
          title: 'Referencia validada',
          description: 'El PDF consolidado de referencias quedó adjunto en Documentos de Seguridad.',
        });
      } catch (errorAdjunto) {
        console.error('[Selección] Validación guardada; documento 68 pendiente:', errorAdjunto);
        toast({
          title: 'Referencia guardada, consolidado pendiente',
          description: errorAdjunto?.message || 'No se pudo adjuntar el PDF consolidado. Informe al administrador para recuperar el documento.',
          variant: 'destructive',
        });
      }
    } catch (errorValidacion) {
      console.error('[Selección] Error validando referencia laboral:', errorValidacion);
      toast({
        title: 'No se pudo guardar la validación laboral',
        description: errorValidacion?.message || 'Revise el servicio de validación.',
        variant: 'destructive',
      });
    }
   };

   const ActualizarEstadoValidacionExperienciaLaboral = async (payload) => {
      const index = localStorage.getItem('IndexValidacionExperienciaLaboral');
      if(index === "1"){
         localStorage.setItem('estadoValidacionExperienciaLaboral_payload_1', JSON.stringify(payload));   
      } else {
         localStorage.setItem('estadoValidacionExperienciaLaboral_payload_2', JSON.stringify(payload));   
      }
      setconcepto(payload.Concepto);
      setDesempeñoReportado(payload.DesempenoReportado);
      setMotivoRetiro(payload.MotivoRetiroReal);
      setpersonaQReferencia(payload.PersonaQueReferencia);
      settelefonoExperiencia(payload.Telefono);
      setreferenciadoPor(payload.ReferenciadoPor);
      setreEps(payload.Eps);
      setTiempoDuracion(payload.TiempoDuracion);
      setFechaExpedicion(payload.FechaExpedicionDocumentoIdentidad);
      setComentariosReferenciador(payload.ComentariosDelReferenciado);
   }

  const addDatosSeleccion = async () => {
   if (!validarDatosPersonalesEntrevista(false)) return;
   // if (!validarAntesDeGuardar()) return;

   const estadoSeleccionado = String(formData?.estado || formData?.estadoProceso || '');

   const tieneCargoCompleto = !!formData?.asignacionCargo?.IdCargo;
   const tieneClienteCompleto = !!formData?.asignacionCargo?.IdCliente;
   const tieneSalarioCompleto =
      formData?.asignacionCargo?.Salario !== undefined &&
      formData?.asignacionCargo?.Salario !== null &&
      String(formData.asignacionCargo.Salario).trim() !== '';

   if (estadoSeleccionado === '24') {
      if ( !validarContextoFamiliarGuardado() || !validarContextoAcademicoGuardado() || !validarContextoLaboralGuardado()) return;
      if (!tieneCargoCompleto || !tieneClienteCompleto || !tieneSalarioCompleto) {
         toast({
            title: 'No es posible avanzar a contratación',
            description: 'Complete el cargo, cliente y salario y oprima el botón Guardar en Asignación de Cargo y Cliente. Luego intente avanzar nuevamente.',
            variant: 'destructive',
         });
         return;
      }
   }

   const payload = {
      IdRegistroPersonal: formData.IdRegistroPersonal || '',
      IdVinculacionLaboral: formData.IdVinculacionLaboral ?? null,
      TipoCargo: formData.datosSeleccion?.TipoCargo || '',
      HaTrabajadoAntesEnLaEmpresa: formData.datosSeleccion.HaTrabajadoAntesEnLaEmpresa,
      Arl: formData.datosSeleccion?.Arl || '',
      AntecedentesMedicos: formData.datosSeleccion?.AntecedentesMedicos || '',
      Medicamentos: formData.datosSeleccion?.Medicamentos || '',
      UsuarioActualizacion: localStorage.getItem('usuario') || 'sistema',
   };

      // Asegurar que IdGrupoSanguineo sea numérico
      let idGrupoSanguineo = formData?.IdGrupoSanguineo;
      if (typeof idGrupoSanguineo === 'string') {
        const found = GRUPOS_SANGUINEOS.find(g => g.value === idGrupoSanguineo);
        idGrupoSanguineo = found ? found.key : 2;
      }
      const payloadDatosSeleccion = {
         IdTipoIdentificacion: formData.IdTipoIdentificacion || '',
         NumeroIdentificacion: formData.NumeroIdentificacion || '',
         FechaExpedicion: formData.fechaExpedicion || '',
         LugarExpedicion: formData.lugarExpedicion || '',
         Nombres: formData.nombres || '',
         Apellidos: formData.apellidos || '',
         FechaNacimiento: formData.fechaNacimiento || '',
         IdLugarNacimiento: formData.IdLugarNacimiento || '',
         Email: formData.email || '',
         Celular: formData.celular || '',
         DireccionDatosAdicionales: formData.direccion || '',
         IdGrupoSanguineo: idGrupoSanguineo || 2,
         AlturaMetros: formData.estatura || '',
         PesoKilogramos: formData.peso || '',
         IdTipoEps: formData?.IdTipoEps || 1, // Usar el nuevo método para obtener el ID de EPS
         IdFondoPensiones: formData?.IdFondoPensiones || 2,
      };

      // Mostrar el payload en consola para depuración
      
      datosPersonalesGuardados.current = null;
      let seleccionPersistida = false;
      const mensajeError = async (response) => {
        const body = await response.json().catch(() => ({}));
        return typeof body.detail === 'string' ? body.detail : Array.isArray(body.detail) ? body.detail.map(e => `${e.loc?.slice(-1)[0] || 'Campo'}: ${e.msg}`).join('; ') : `HTTP ${response.status}`;
      };
      try {
        const response = await DatosSeleccion(payload);
        if (!response.ok) throw new Error(await mensajeError(response));
        seleccionPersistida = true;
        const guardado = await response.json();
        const responseDatosSeleccion = await ActualizarDatosSeleccion(formData.IdRegistroPersonal, payloadDatosSeleccion);
        if (!responseDatosSeleccion.ok) throw new Error(await mensajeError(responseDatosSeleccion));
        datosPersonalesGuardados.current = { id: String(formData.IdRegistroPersonal), antecedentes: guardado.AntecedentesMedicos.trim(), medicamentos: String(guardado.Medicamentos ?? payload.Medicamentos ?? '').trim(), respuesta: guardado.HaTrabajadoAntesEnLaEmpresa, tipo: String(guardado.TipoCargo), ciclo: guardado.IdVinculacionLaboral };
        setFormData(prev => ({ ...prev, datosSeleccion: { ...prev.datosSeleccion, FechaProceso: guardado.FechaProceso, IdVinculacionLaboral: guardado.IdVinculacionLaboral } }));
        alert('Datos de selección guardados correctamente.');
      } catch (error) {
        alert((seleccionPersistida ? 'Guardado parcial: datos de selección guardados, actualización personal pendiente. ' : 'No se pudieron guardar los datos de selección. ') + (error.message || 'Error de conexión.'));
        return;
      }

      setNewRefLaboral(EMPTY_REF_LAB_VALIDACION);
      setIsAddingRefLab(false);
      setSelectedRefLabIdx(null);
   };

  const ActualizarDatosFormacion = async () => {
    const texto = academico.texto.trim();
    const alerta = (titulo, mensaje, exito = false) => setAlertaContexto({ titulo, mensaje, exito, tab: 'formacion' });
    if (!texto) return alerta('Campo obligatorio', 'Diligencie la descripción académica de Selección.');
    if (academico.cargando || academico.error || (academico.ciclo ?? null) !== (formData.IdVinculacionLaboral ?? null) || String(academico.id) !== String(formData.IdRegistroPersonal)) return alerta('No se pudo guardar', 'No se encontró el ciclo laboral abierto. Vuelva a abrir el candidato.');
    if (guardandoAcademico) return;
    setGuardandoAcademico(true);
    try {
      const { data } = await axios.put(`${API_BASE}/candidatos/${formData.IdRegistroPersonal}/formacion-educacion/seleccion`, {
        IdNivelEducativo: Number(formData.IdNivelEducativo) || null,
        EstudiaActualmente: formData.estudiaActualmente || null,
        IdTipoEstadoFormacion: Number(formData.IdTipoEstadoFormacion || formData.estadoFormacion?.IdTipoEstadoFormacion) || null,
        ContextoAcademicoSeleccion: texto,
        IdVinculacionLaboral: academico.ciclo ?? null,
      }, { headers: authHeaders });
      setAcademico(prev => prev.id === academico.id && prev.ciclo === academico.ciclo ? { ...prev, guardado: data.ContextoAcademicoSeleccion, texto: prev.texto.trim() === texto ? data.ContextoAcademicoSeleccion : prev.texto } : prev);
      alerta('Formación guardada correctamente', academico.ciclo == null ? 'La descripción académica quedó guardada antes de asignar empresa.' : 'La descripción académica quedó guardada en el ciclo laboral actual.', true);
    } catch (error) {
      alerta('No se pudo guardar', typeof error.response?.data?.detail === 'string' ? error.response.data.detail : 'No fue posible guardar la formación de Selección.');
    } finally { setGuardandoAcademico(false); }
  };

  const removeRefLaboral = (index) => {
    setFormData(prev => ({ ...prev, referenciasLaborales: prev.referenciasLaborales.filter((_, i) => i !== index) }));
  };

  // Referencia Personal
  const addRefPersonal = async () => {
      if (selectedRefPersIdx === null || selectedRefPersIdx === undefined) {
         setIsAddingRefPers(false);
         return;
      }

      // Armar el payload solicitado
      const aspirante_id = aspirante?.id || null;
      const ref_idx = selectedRefPersIdx;
      const validado = true;
      const validado_por = 0; // Ajusta según corresponda
      const payload = {
         IdReferencia: formData.referencias[0].IdReferencia,
         HaceCuantoLoConoce: formData.referenciaPersonalValidacion.HaceCuantoLoConoce || '',
         Descripcion: formData.referenciaPersonalValidacion.Descripcion || '',
         LugarVivienda: formData.referenciaPersonalValidacion.LugarVivienda || '',
         TieneHijos: formData.referenciaPersonalValidacion.TieneHijos === '1' ? true : false,
         Observaciones: formData.referenciaPersonalValidacion.ObservacionesReferenciador || '',
         IdRegistroPersonal: formData.idRegistroPersonal || '',
      };

      const referenciaPayload = {
         aspirante_id,
         ref_idx,
         validado,
         payload,
         validado_por,
      };

      // Mostrar el payload en consola para depuración
      console.log('Payload referencia personal a enviar:', referenciaPayload);

      setFormData(prev => {
         const next = [...(prev.referenciasPersonales || [])];
         const current = next[selectedRefPersIdx] || {};
         next[selectedRefPersIdx] = {
            ...current,
            validacion: { ...newRefPersonal },
            validado: true,
            fechaValidacion: new Date().toISOString().split('T')[0],
         };
         return { ...prev, referenciasPersonales: next };
      });

      setNewRefPersonal(EMPTY_REF_PERS_VALIDACION);
      setIsAddingRefPers(false);
      setSelectedRefPersIdx(null);
      const response = await ValidarReferenciaPersonal(payload);
      if (response.statusText == "OK" || response.status === 201) {
         alert('Referencia personal validada correctamente.');
      }else {
         alert('Error al validar la referencia personal.');
      }
   };
  const removeRefPersonal = (index) => {
    setFormData(prev => ({ ...prev, referenciasPersonales: prev.referenciasPersonales.filter((_, i) => i !== index) }));
  };

  // --- Entrevista Handlers ---
  const validarDatosPersonalesEntrevista = (exigirGuardado = true) => {
    const ds = formData?.datosSeleccion || {};
    const antecedentes = String(ds.AntecedentesMedicos ?? '').trim();
    const medicamentos = String(ds.Medicamentos ?? '').trim();
    const respuesta = ds.HaTrabajadoAntesEnLaEmpresa;
    const faltantes = [];
    if (ds.errorConsulta || (exigirGuardado && (ds.IdVinculacionLaboral ?? null) !== (formData.IdVinculacionLaboral ?? null))) { alert('Vuelva a abrir el candidato antes de guardar.'); return false; }
    if (!['5', '6'].includes(String(ds.TipoCargo))) faltantes.push(['Tipo de cargo', 'seleccion-tipo-cargo']);
    if (!antecedentes) faltantes.push(['Antecedentes médicos', 'seleccion-antecedentes-medicos']);
    if (!medicamentos) faltantes.push(['Medicamentos', 'seleccion-medicamentos']);
    if (typeof respuesta !== 'boolean') faltantes.push(['¿Ha trabajado antes en la empresa?', 'seleccion-trabajado-empresa']);
    const guardado = datosPersonalesGuardados.current;
    if (faltantes.length || (exigirGuardado && (!guardado || guardado.id !== String(formData.IdRegistroPersonal) || guardado.antecedentes !== antecedentes || guardado.medicamentos !== medicamentos || guardado.respuesta !== respuesta || guardado.tipo !== String(ds.TipoCargo) || (guardado.ciclo ?? null) !== (ds.IdVinculacionLaboral ?? null)))) {
      setAlertaContexto({ titulo: 'Datos personales obligatorios', mensaje: faltantes.length ? 'Falta diligenciar: ' + faltantes.map(f => f[0]).join('; ') + '. Luego pulse Actualizar registro.' : 'Guarde los datos personales mediante Actualizar registro antes de continuar.', exito: false, tab: 'personal', campo: faltantes[0]?.[1] || 'seleccion-antecedentes-medicos' });
      return false;
    }
    return true;
  };
  const validarContextoLaboralGuardado = () => {
    if (laboral.cargando || guardandoLaboral || laboral.error || (laboral.ciclo ?? null) !== (formData.IdVinculacionLaboral ?? null) || String(laboral.id) !== String(formData.IdRegistroPersonal) || !laboral.texto.trim() || laboral.texto.trim() !== laboral.guardado.trim()) {
      setAlertaContexto({ titulo: 'Concepto final de referencias obligatorio', mensaje: 'Diligencie y guarde el concepto final de las referencias en Referencias antes de continuar.', exito: false, tab: 'referencias' });
      return false;
    }
    return true;
  };
  const validarContextoAcademicoGuardado = () => {
    if (academico.cargando || guardandoAcademico || academico.error || (academico.ciclo ?? null) !== (formData.IdVinculacionLaboral ?? null) || String(academico.id) !== String(formData.IdRegistroPersonal) || !academico.texto.trim() || academico.texto.trim() !== String(academico.guardado || '').trim()) {
      setAlertaContexto({ titulo: 'Descripción académica obligatoria', mensaje: 'Diligencie y guarde la descripción académica en Formación y Educación antes de continuar.', exito: false, tab: 'formacion' });
      return false;
    }
    return true;
  };
  const validarContextoFamiliarGuardado = () => {
    const contexto = String(formData?.observacionesNucleFamiliarEntrevista || '').trim();
    if (!contexto || contexto !== String(observacionNucleoOriginal || '').trim()) {
      setAlertaContexto({ titulo: 'Contexto del núcleo familiar obligatorio', mensaje: 'Diligencie y guarde el contexto del núcleo familiar antes de guardar la entrevista o avanzar a Contratación.', exito: false });
      return false;
    }
    return true;
  };
  const handleAddEntrevista = () => {
    if (!validarDatosPersonalesEntrevista() || !validarContextoFamiliarGuardado() || !validarContextoAcademicoGuardado() || !validarContextoLaboralGuardado()) return;
    setSelectedEntrevista(null);
    setEntrevistaModalOpen(true);
  };

  const handleEditEntrevista = (entrevista, index) => {
    if (!validarDatosPersonalesEntrevista() || !validarContextoFamiliarGuardado() || !validarContextoAcademicoGuardado() || !validarContextoLaboralGuardado()) return;
    setSelectedEntrevista({ ...entrevista, _index: index });
    setEntrevistaModalOpen(true);
  };

 const handleSaveEntrevista = async (entrevistaData) => {
  try {
    let documentosSeguridadActualizados = [];

    const idVinculacionLaboralActual =
      detalleCiclos?.esReintegroActual
        ? detalleCiclos?.vinculacionActual?.IdVinculacionLaboral || null
        : null;

    const entrevistaDataCiclo = idVinculacionLaboralActual
      ? {
          ...entrevistaData,
          IdVinculacionLaboral: idVinculacionLaboralActual,
        }
      : entrevistaData;

    if (aspirante?.id) {
      const respDocsSeguridad = idVinculacionLaboralActual
        ? await obtenerDocumentoSeguridadBase64PorVinculacion(
            aspirante.id,
            idVinculacionLaboralActual
          )
        : await getDocumentosSeguridad(aspirante.id);

      documentosSeguridadActualizados = respDocsSeguridad?.data || [];
    }

    setFormData(prev => {
      let newEntrevistas = [...(prev.entrevistas || [])];

      if (selectedEntrevista && selectedEntrevista._index !== undefined) {
        newEntrevistas[selectedEntrevista._index] = entrevistaDataCiclo;
      } else {
        newEntrevistas.push(entrevistaDataCiclo);
      }

      return {
        ...prev,
        entrevistas: newEntrevistas,
        entrevista: [entrevistaDataCiclo],
        documentosSeguridad: documentosSeguridadActualizados,
      };
    });

    setEntrevistaModalOpen(false);
  } catch (error) {
    console.error('Error recargando documentos de seguridad después de guardar entrevista:', error);

    const idVinculacionLaboralActual =
      detalleCiclos?.esReintegroActual
        ? detalleCiclos?.vinculacionActual?.IdVinculacionLaboral || null
        : null;

    const entrevistaDataCiclo = idVinculacionLaboralActual
      ? {
          ...entrevistaData,
          IdVinculacionLaboral: idVinculacionLaboralActual,
        }
      : entrevistaData;

    setFormData(prev => {
      let newEntrevistas = [...(prev.entrevistas || [])];

      if (selectedEntrevista && selectedEntrevista._index !== undefined) {
        newEntrevistas[selectedEntrevista._index] = entrevistaDataCiclo;
      } else {
        newEntrevistas.push(entrevistaDataCiclo);
      }

      return {
        ...prev,
        entrevistas: newEntrevistas,
        entrevista: [entrevistaDataCiclo],
      };
    });

    setEntrevistaModalOpen(false);
  }
};

  const handleRemoveEntrevista = (index) => {
    setFormData(prev => ({ ...prev, entrevistas: prev.entrevistas.filter((_, i) => i !== index) }));
  };

  const handleSave = async () => {
    try {
       if (!validarAntesDeGuardar()) return;
      // 1) Guardar primero los 5 campos (Selección) en el backend
      if (aspirante?.id) {
        setSavingDatosProceso(true);

        const tipoCargoRaw = formData?.datosSeleccion?.TipoCargo;
        const tipoCargoStr = (tipoCargoRaw ?? '').toString().trim();
        const idTipoCargo = /^\d+$/.test(tipoCargoStr) ? Number(tipoCargoStr) : null;

        const payload = {
          // ✅ Ajustado a tu estructura actual (backend espera: date + bool)
          fecha_proceso: toDateOnly(formData?.datosSeleccion?.FechaProceso),
          id_tipo_cargo: idTipoCargo,
          tipo_cargo: tipoCargoRaw || null, // se deja por compatibilidad si ya lo usan como texto en tu back
          tipo_integro: formData?.seleccion?.tipoIntegro || null,
          ha_trabajado_antes_empresa: siNoToBool(formData?.datosSeleccion?.HaTrabajadoAntesEnLaEmpresa),
          antecedentes_medicos: String(formData?.datosSeleccion?.AntecedentesMedicos ?? '').trim() || null,
          medicamentos: (formData?.datosSeleccion?.Medicamentos || '').trim() || null,
          validacion_reintegro: {
            cumpleTiempo: !!formData?.seleccion?.validacionReintegro?.cumpleTiempo,
            procesosDisciplinarios: !!formData?.seleccion?.validacionReintegro?.procesosDisciplinarios,
            aprobadoOperaciones: !!formData?.seleccion?.validacionReintegro?.aprobadoOperaciones,
          },
        };

       await axios.put(
         `${API_BASE}/datos-proceso-aspirante/${aspirante.id}`,
         payload,
         { headers: { ...authHeaders } }
         );

      }

      await fetchDatosProceso(); // ✅ vuelve a consultar y actualiza el estado

      // 2) Mantener tu lógica existente
       await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Error guardando /api/datos-proceso-aspirante:', error);
      // Si falla, NO cerramos el modal para que puedas corregir y volver a guardar
    } finally {
      setSavingDatosProceso(false);
    }
  };

  const descargarDocumento = async (doc) => {
    try {
      doc = await cargarContenidoIngreso(doc);
      doc = await cargarContenidoSeguridad(doc);
      if (!doc?.DocumentoBase64) {
        console.error('No se recibió contenido para descargar el documento.');
        return;
      }

      const contenidoOriginal = String(doc.DocumentoBase64).trim();

      // El backend puede entregar Base64 puro o una data URI completa.
      // Se normaliza antes de crear el archivo para evitar prefijos duplicados
      // y PDFs que Adobe interpreta como dañados.
      const tieneDataUri = contenidoOriginal.startsWith('data:');
      const mimeDesdeDataUri = tieneDataUri
        ? (contenidoOriginal.match(/^data:([^;,]+)[;,]/i)?.[1] || '')
        : '';

      const mimeType =
        mimeDesdeDataUri ||
        doc?.Formato ||
        'application/pdf';

      const base64Limpio = tieneDataUri
        ? contenidoOriginal.substring(contenidoOriginal.indexOf(',') + 1)
        : contenidoOriginal;

      if (!base64Limpio) {
        console.error('El documento no contiene Base64 válido.');
        return;
      }

      const byteCharacters = atob(base64Limpio);
      const byteNumbers = new Uint8Array(byteCharacters.length);

      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      const blob = new Blob([byteNumbers], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);

      const extension = mimeType === 'application/pdf'
        ? '.pdf'
        : mimeType === 'image/png'
          ? '.png'
          : '';

      let nombreArchivo = String(doc?.Nombre || 'documento').trim() || 'documento';
      if (extension && !nombreArchivo.toLowerCase().endsWith(extension)) {
        nombreArchivo += extension;
      }

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = nombreArchivo;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Se libera la URL temporal después de iniciar la descarga.
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (error) {
      console.error('Error al descargar documento:', error);
      toast({ title: 'No se pudo descargar el documento', description: error.message, variant: 'destructive' });
      alert('No fue posible descargar el documento.');
    }
  };

  const handelObservacionesExperienciaLaboral = async () => {
  setSavingDatosProceso(true);

  try {
    setLoadingAspiranteDetalle(true);

    // ✅ validar idx seleccionado
    if (selectedRefLabIdx === null || selectedRefLabIdx === undefined) {
      toast({
        title: 'Observaciones experiencia laboral',
        description: 'No hay experiencia seleccionada.',
        variant: 'destructive',
      });
      return;
    }

    // ✅ sacar el registro correcto según la fila abierta
    const exp = formData?.experienciaLaboral?.[selectedRefLabIdx];
    const idExp = exp?.IdExperienciaLaboral || exp?.id || null;

    if (!idExp) {
      toast({
        title: 'Observaciones experiencia laboral',
        description: 'No se encontró IdExperienciaLaboral del registro.',
        variant: 'destructive',
      });
      return;
    }

    const obs = (obsRefLabText ?? '').trim();
    if (!obs) {
      toast({
        title: 'Observaciones experiencia laboral',
        description: 'Escribe una observación antes de guardar.',
        variant: 'destructive',
      });
      return;
    }

    // ✅ ojo: a veces el backend espera "observaciones" en minúscula
    // Te dejo ambas (la que no use la ignora, pero no falla)
    const payload = {
      Observaciones: obs,
      observaciones: obs,
      UsuarioActualizacion: localStorage.getItem('usuario') || 'sistema',
      usuarioActualizacion: localStorage.getItem('usuario') || 'sistema',
    };

    const response = await ObservacionesExperienciaLaboral(payload, idExp);

    if (response?.ok || response?.status === 200 || response?.status === 201) {
      // ✅ actualizar el estado local para que al cerrar y abrir quede visible
      setFormData((prev) => {
        const list = Array.isArray(prev?.experienciaLaboral) ? [...prev.experienciaLaboral] : [];
        if (!list[selectedRefLabIdx]) return prev;

        list[selectedRefLabIdx] = {
          ...list[selectedRefLabIdx],
          observacionesInternas: obs,
          ObservacionesInternas: obs,
          Observaciones: obs,
          observaciones: obs,
        };

        return { ...prev, experienciaLaboral: list };
      });

      toast({
        title: 'Observaciones experiencia laboral',
        description: 'Guardadas con éxito.',
        variant: 'success',
      });

      // ✅ si tú quieres cerrar el modal de obs al guardar:
      setObsRefLabOpen(false);
    } else {
      const txt = response?.text ? await response.text() : '';
      console.error('Error guardando obs exp laboral:', response?.status, txt);

      toast({
        title: 'Observaciones experiencia laboral',
        description: 'No fue posible guardar. Revisa consola (Network).',
        variant: 'destructive',
      });
    }
  } catch (error) {
    console.error(error);
    toast({
      title: 'Observaciones experiencia laboral',
      description: 'Error inesperado al guardar.',
      variant: 'destructive',
    });
  } finally {
    setSavingDatosProceso(false);
    setLoadingAspiranteDetalle(false);
  }
};

  if (!formData) return null;

  // QA: permitir consultar y entrevistar aspirantes sin empresa contratante.
  // La empresa se asignará al vincular el candidato a una RQ, no al abrir su ficha.

  const getFondoLabelFromAny = (raw) => {
  if (raw == null) return "";

  const s = String(raw).trim();

  // Si ya viene exactamente como texto, lo devolvemos
  const existsByLabel = FONDOS_PENSIONES.some(f => f.value === s);
  if (existsByLabel) return s;

  // Si viene como ID ("1","2","4"), lo convertimos a texto
  const byKey = FONDOS_PENSIONES.find(f => String(f.key) === s);
  if (byKey) return byKey.value;

  // Si viene en otro formato raro (ej: "PORVENIR"), intenta match simple
  const upper = s.toUpperCase();
  const approx = FONDOS_PENSIONES.find(f => f.value.toUpperCase() === upper);
  return approx ? approx.value : "";
};


   const getNivelEducativoLabel = (raw) => {
   if (raw == null) return "";

   const s = String(raw).trim();

   // si viene como id
   if (/^\d+$/.test(s)) {
      const found = NIVELES_EDUCATIVOS.find(n => String(n.key) === s);
      return found ? found.value : "";
   }

   // si viene como texto
   const exact = NIVELES_EDUCATIVOS.find(n => n.value === s);
   if (exact) return exact.value;

   const approx = NIVELES_EDUCATIVOS.find(n => n.value.toUpperCase() === s.toUpperCase());
   return approx ? approx.value : s; // no lo borra si no coincide
   };

   const getNivelEducativoIdFromLabel = (label) => {
   const found = NIVELES_EDUCATIVOS.find(n => n.value === label);
   return found ? found.key : "";
   };


  return (
    <>
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={cn("w-[95vw] max-w-[1400px] h-[90vh] flex flex-col p-0 overflow-hidden bg-gray-50", esSuperAdmin && "max-md:!w-[calc(100vw-16px)] max-md:!max-w-none max-md:!h-[calc(100dvh-16px)] max-md:!max-h-none max-md:!p-0")}>
        <DialogHeader className={cn("px-6 py-4 bg-white border-b border-gray-200 shrink-0", esSuperAdmin && "max-md:px-4 max-md:py-3 max-md:pr-10")}>
          <div className="flex items-center justify-between">
             <div>
                <div className="flex items-center gap-3">
                  <DialogTitle className="text-xl font-bold text-gray-800">Detalle del Candidato</DialogTitle>
                  {empresaContratanteActual?.IdEmpresaContratante && (
                    <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      {empresaContratanteActual?.CodigoEmpresa ||
                        (Number(empresaContratanteActual?.IdEmpresaContratante) === 1 ? 'ALP' : 'MI')}
                    </span>
                  )}
                </div>
                <DialogDescription className="text-sm text-gray-500">
                   Gestiona la información completa de {String(formData.IdRegistroPersonal) === String(aspirante?.id) ? `${formData.nombres} ${formData.apellidos}` : ""}
                   {empresaContratanteActual?.NombreEmpresa ? ` · ${empresaContratanteActual.NombreEmpresa}` : ''}
                </DialogDescription>
             </div>
          </div>
        </DialogHeader>

        {detalleBloqueado && (
          <div role="status" className="px-6 py-2 bg-gray-50 text-sm text-gray-600 border-b border-gray-200 shrink-0">
            {errorCargaDetalle || 'Cargando información del candidato…'}
          </div>
        )}
        <div className="flex-1 min-h-0 min-w-0 overflow-hidden flex" ref={node => { if (node) node.inert = detalleBloqueado; }} aria-busy={detalleBloqueado && !errorCargaDetalle}>
           <Tabs value={activeTab} onValueChange={setActiveTab} orientation="vertical" className={cn("flex-1 flex h-full min-h-0 min-w-0", esSuperAdmin && "max-md:flex-col")}>
              {/* Sidebar Navigation for Tabs */}
              <div className={cn("w-64 bg-white border-r border-gray-200 h-full overflow-y-auto shrink-0 py-2", esSuperAdmin && "max-md:w-full max-md:h-auto max-md:overflow-x-auto max-md:overflow-y-hidden max-md:border-r-0 max-md:border-b max-md:py-1")}>
                 <TabsList className={cn("flex flex-col h-auto w-full bg-transparent space-y-1 p-2", esSuperAdmin && "max-md:flex-row max-md:w-max max-md:min-w-full max-md:space-y-0 max-md:gap-1 max-md:p-2")}>
                    {[
                       { id: 'personal', label: 'Datos Personales', icon: User },
                       { id: 'familiar', label: 'Núcleo Familiar', icon: Users },
                       { id: 'formacion', label: 'Formación', icon: GraduationCap },
                       { id: 'referencias', label: 'Referencias', icon: Users },
                       { id: 'contacto', label: 'Contacto Emergencia', icon: Phone },
                       { id: 'documentos', label: 'Documentos', icon: FileText },
                       { id: 'entrevista', label: 'Entrevista', icon: User }
                     //   { id: 'seguimiento de instrucciones', label: 'Seguimiento de Instrucciones', icon: CheckSquare },

                    ].map(tab => (
                       <TabsTrigger 
                          key={tab.id} 
                          value={tab.id} 
                          className={cn("w-full justify-start px-3 py-2.5 text-sm font-medium text-gray-600 data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700 data-[state=active]:border-r-4 data-[state=active]:border-emerald-600 rounded-none transition-all", esSuperAdmin && "max-md:w-auto max-md:shrink-0 max-md:whitespace-nowrap max-md:rounded-lg max-md:px-3 max-md:py-2 max-md:data-[state=active]:border-r-0 max-md:data-[state=active]:border-b-2")}
                       >
                          <tab.icon className="w-4 h-4 mr-3" />
                          {tab.label}
                       </TabsTrigger>
                    ))}
                 </TabsList>
              </div>

              {/* Content Area */}
              <div className={cn("aspirante-detail-scroll flex-1 h-full min-h-0 overflow-y-scroll bg-gray-50/50", esSuperAdmin && "aspirante-superadmin-mobile max-md:min-w-0 max-md:w-full max-md:overflow-x-hidden")}>
                  <style>{`
                    @media (max-width: 767px) {
                      .aspirante-superadmin-mobile .bg-white.p-6.rounded-xl {
                        padding: 0.875rem;
                        min-width: 0;
                      }
                      .aspirante-superadmin-mobile input,
                      .aspirante-superadmin-mobile textarea,
                      .aspirante-superadmin-mobile select {
                        max-width: 100%;
                      }
                      .aspirante-superadmin-mobile table {
                        max-width: none;
                      }
                    }
                    .aspirante-detail-scroll {
                      scrollbar-width: auto;
                      scrollbar-color: #6b7280 #f3f4f6;
                    }

                    .aspirante-detail-scroll::-webkit-scrollbar {
                      width: 14px;
                      display: block;
                    }

                    .aspirante-detail-scroll::-webkit-scrollbar-track {
                      background: #f3f4f6;
                    }

                    .aspirante-detail-scroll::-webkit-scrollbar-thumb {
                      background: #6b7280;
                      border-radius: 8px;
                      border: 3px solid #f3f4f6;
                    }

                    .aspirante-detail-scroll::-webkit-scrollbar-thumb:hover {
                      background: #4b5563;
                    }
                  `}</style>
                 <div style={String(formData.IdRegistroPersonal) !== String(aspirante?.id) ? { visibility: "hidden" } : undefined} className={cn("p-6 max-w-4xl mx-auto pb-20", esSuperAdmin && "max-md:w-full max-md:min-w-0 max-md:p-3 max-md:pb-20")}>
                    {/* 2. Datos Personales */}
                    <TabsContent value="personal" className="mt-0 space-y-6">
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                           <h3 className="text-lg font-bold text-gray-800 mb-6 border-b pb-2">Datos Personales</h3>
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Identificación y Registro */}
                              <div className="space-y-2">
                                 <Label>Tipo de identificación</Label>
                                 <Select
                                    value={formData?.IdTipoIdentificacion ? String(formData.IdTipoIdentificacion) : ''}
                                    onValueChange={(value) => {
                                       const tipoSeleccionado = TIPOS_IDENTIFICACION.find(
                                          (tipo) => String(tipo.key) === String(value)
                                       );

                                       setFormData(prev => ({
                                          ...prev,
                                          IdTipoIdentificacion: String(value),
                                          DescripcionTipoIdentificacion: tipoSeleccionado?.value || '',
                                       }));
                                    }}
                                 >
                                    <SelectTrigger>
                                       <SelectValue placeholder="Seleccione tipo de identificación" />
                                    </SelectTrigger>
                                    <SelectContent>
                                       {TIPOS_IDENTIFICACION.map((tipo) => (
                                          <SelectItem key={tipo.key} value={String(tipo.key)}>
                                             {tipo.value}
                                          </SelectItem>
                                       ))}
                                    </SelectContent>
                                 </Select>
                              </div>
                              <div className="space-y-2">
                                 <Label>Número de identificación</Label>
                                 <Input
                                    value={formData?.NumeroIdentificacion || ''}
                                    onChange={(e) => handleInputChange('root', 'NumeroIdentificacion', e.target.value)}
                                    className="bg-gray-50"
                                 />
                              </div>
                              <div className="space-y-2">
                                 <Label>Fecha de expedición</Label>
                                 <Input
                                 type="date" value={formData?.seleccion?.fechaExpedicion || ''} onChange={(e) => handleInputChange('seleccion', 'fechaExpedicion', e.target.value)}
                                 />
                              </div>
                              <div className="space-y-2">
                                 <Label>Lugar de expedición</Label>
                                 <Input value={formData?.lugarExpedicion || ''} onChange={(e) => handleInputChange('root', 'lugarExpedicion', e.target.value)} />
                              </div>
                                       
                              {/* Datos personales */}
                              <div className="space-y-2">
                                 <Label>Nombres</Label>
                                 <Input value={formData.nombres || ''} onChange={(e) => handleInputChange('root', 'nombres', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                 <Label>Apellidos</Label>
                                 <Input value={formData.apellidos || ''} onChange={(e) => handleInputChange('root', 'apellidos', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                 <Label>Fecha de nacimiento</Label>
                                 <Input type="date" value={formData.fechaNacimiento || ''} onChange={(e) => handleInputChange('root', 'fechaNacimiento', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                 <Label>Lugar de Nacimiento *</Label>
                                 <Select
                                 value={formData.IdLugarNacimiento !== undefined && formData.IdLugarNacimiento !== null && formData.IdLugarNacimiento !== '' ? String(formData.IdLugarNacimiento) : ''}
                                 // onValueChange={v => setFormData(prev => ({ ...prev, IdLugarNacimiento: Number(v) }))}
                                 onValueChange={(value) => handleInputChange('root', 'IdLugarNacimiento', value)}
                                 >
                                 <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar..." />
                                 </SelectTrigger>
                                 <SelectContent className="max-h-60 overflow-y-auto">
                                    {lugarNacimiento.length > 0
                                       ? lugarNacimiento.map((item) => (
                                          <SelectItem key={item.IdLugarNacimiento} value={String(item.IdLugarNacimiento)}>
                                             {item.Nombre}
                                          </SelectItem>
                                       ))
                                       : <div className="px-3 py-2 text-sm text-gray-500">Sin opciones</div>
                                    }
                                 </SelectContent>
                                 </Select>
                              </div>
                              {/* Información de contacto */}
                              <div className="space-y-2">
                                 <Label>Correo electrónico</Label>
                                 <Input value={formData.email || ''} onChange={(e) => handleInputChange('root', 'email', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                 <Label>Teléfono</Label>
                                 <Input value={formData.telefono || ''} onChange={(e) => handleInputChange('root', 'telefono', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                 <Label>Dirección</Label>
                                 <Input value={formData.direccion || ''} onChange={(e) => handleInputChange('root', 'direccion', e.target.value)} />
                              </div>
                              {/* Datos físicos y salud */}
                              <div className="space-y-2">
                                 <Label>Estatura (cm)</Label>
                                 <Input value={formData.estatura} onChange={(e) => handleInputChange('root', 'estatura', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                 <Label>Peso (kg)</Label>
                                 <Input value={formData.peso} onChange={(e) => handleInputChange('root', 'peso', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                              <Label>Grupo sanguíneo</Label>

                              <Select
                                 value={formData.IdGrupoSanguineo || 1}
                                 onValueChange={(value) => handleInputChange('root', 'IdGrupoSanguineo', Number(value))}
                              >
                                 <SelectTrigger>
                                    <SelectValue placeholder="Selecciona grupo sanguíneo" />
                                 </SelectTrigger>

                                 <SelectContent>
                                    {GRUPOS_SANGUINEOS.map((g) => (
                                    <SelectItem key={g.key} value={g.key}>
                                       {g.value}
                                    </SelectItem>
                                    ))}
                                 </SelectContent>
                              </Select>
                              </div>

                              <div className="space-y-2">
                                <div className="space-y-2">
                                 <Label>EPS</Label>
                                 <Select
                                    value={formData.IdTipoEps ||1}
                                    onValueChange={(value) => handleInputChange('root', 'IdTipoEps', Number(value))}
                                 >
                                    <SelectTrigger>
                                       <SelectValue placeholder="Seleccione una EPS" />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-72 overflow-y-auto z-50">
                                       {EPS.map((e) => (
                                          <SelectItem key={e.key} value={e.key}>
                                             {e.value}
                                          </SelectItem>
                                       ))}
                                    </SelectContent>
                                 </Select>
                              </div>
                              </div>
                            <div className="space-y-2">
                              <Label>Fondo de pensiones</Label>

                              <Select
                                 value={formData.IdFondoPensiones?.toString() || ''}
                                 onValueChange={v => setFormData(prev => ({ ...prev, IdFondoPensiones: v }))}
                              >
                                 <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar Fondo de Pensiones" />
                                 </SelectTrigger>
                                 <SelectContent className="max-h-60 overflow-y-auto z-50 pointer-events-auto overscroll-contain"
                                    onWheelCapture={e => e.stopPropagation()}
                                    onTouchMoveCapture={e => e.stopPropagation()}>
                                    {FONDOS_PENSIONES.map((f) => (
                                      <SelectItem key={f.key} value={f.key.toString()}>
                                        {f.value}
                                      </SelectItem>
                                    ))}
                                 </SelectContent>
                              </Select>
                              </div>
                              <div className="space-y-2">
                                 <Label htmlFor="seleccion-antecedentes-medicos">Antecedentes Médicos *</Label>
                                 <Input id="seleccion-antecedentes-medicos" value={formData.datosSeleccion?.AntecedentesMedicos || ''} onChange={(e) => handleInputChange('datosSeleccion', 'AntecedentesMedicos', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                 <Label htmlFor="seleccion-medicamentos">Medicamentos <span className="text-red-600">*</span></Label>
                                 <Input id="seleccion-medicamentos" required aria-required="true" placeholder="Si no consume, escriba NO" value={formData.datosSeleccion?.Medicamentos || ''} onChange={(e) => handleInputChange('datosSeleccion', 'Medicamentos', e.target.value)} />
                              </div>
                              <div className="space-y-2">
                                 <Label>Fecha de proceso</Label>
                                 <Input type="date" value={formData.datosSeleccion?.FechaProceso || ''} readOnly />
                              </div>
                              <div className="space-y-2">
                                 <Label htmlFor="seleccion-tipo-cargo">Tipo de cargo *</Label>
                                 <Select value={formData.datosSeleccion?.TipoCargo || ''} onValueChange={(v) => handleInputChange('datosSeleccion', 'TipoCargo', v)}>
                                    <SelectTrigger id="seleccion-tipo-cargo"><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                                    <SelectContent>
                                       <SelectItem value="5">Administrativo</SelectItem>
                                    <SelectItem value="6">Operativo</SelectItem> 
                                    </SelectContent>  
                                 </Select>
                              </div>
                              {/* Select de Asignación cargo y cliente solo si hay cargo asignado */}
                              {Number(formData?.asignacionCargo?.idCargo) > 0 && (
                                 <div className="space-y-2">
                                    <Label>Asignación cargo y cliente</Label>
                                    <Select
                                       value={formData.asignacionCargo?.idCargo ? String(formData.asignacionCargo.idCargo) : ''}
                                       onValueChange={v => {
                                          setFormData(prev => ({
                                             ...prev,
                                             asignacionCargo: {
                                                ...prev.asignacionCargo,
                                                idCargo: v
                                             }
                                          }));
                                       }}
                                    >
                                       <SelectTrigger><SelectValue placeholder="Seleccione un cargo" /></SelectTrigger>
                                       <SelectContent>
                                          {listaCargo.map(cargo => (
                                             <SelectItem key={cargo.id} value={String(cargo.id)}>{cargo.name}</SelectItem>
                                          ))}
                                       </SelectContent>
                                    </Select>
                                    {/* Aquí podrías agregar un select de cliente si lo necesitas */}
                                 </div>
                              )}
                              {/* ✅✅✅ (ÚNICO CAMBIO EN EL FORMULARIO) */}
                              <div className="space-y-2">
                                 <Label htmlFor="seleccion-trabajado-empresa">¿Ha trabajado antes en la empresa? *</Label>
                                    <Select 
                                 value={formData.datosSeleccion?.HaTrabajadoAntesEnLaEmpresa === true ? 'SI' : formData.datosSeleccion?.HaTrabajadoAntesEnLaEmpresa === false ? 'NO' : ''}
                                 onValueChange={(v) => {
                                 handleInputChange('datosSeleccion', 'HaTrabajadoAntesEnLaEmpresa', v === 'SI');
                                 handleInputChange('seleccion', 'haTrabajadoAntesEmpresa', v); // ✅ guarda true/false
                                 if (v === 'NO') {
                                    handleInputChange('seleccion', 'validacionReintegro', {
                                       cumpleTiempo: false,
                                       procesosDisciplinarios: false,
                                       aprobadoOperaciones: false
                                    });
                                 }
                                 }}
                                    >
                                    <SelectTrigger id="seleccion-trabajado-empresa"><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                                    <SelectContent>
                                       <SelectItem value="SI">SI</SelectItem>
                                       <SelectItem value="NO">NO</SelectItem>
                                    </SelectContent>
                                 </Select>
                              </div>
                           </div>
                        </div>
                        <Button
                           type="button"
                           variant="outline"
                           onClick={() => {
                              addDatosSeleccion()
                           }}
                        >Actualizar registro</Button>
                    </TabsContent>

                    {/* 3. Núcleo Familiar */}
                    <TabsContent value="familiar" className="mt-0 space-y-6">
                       <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                          <h3 className="text-lg font-bold text-gray-800 mb-3 border-b pb-2">Núcleo Familiar</h3>

                          {detalleCiclos?.esReintegroActual && (
                            <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
                              <div className="font-semibold text-emerald-800">
                                Proceso actual · Reintegro · Ciclo {detalleCiclos?.vinculacionActual?.NumeroCiclo || ''}
                              </div>
                              <div className="mt-1 text-sm text-emerald-700">
                                Esta sección muestra únicamente la información del ciclo laboral actual.
                              </div>
                            </div>
                          )}
                          {/* <div className="flex justify-between items-center mb-4">
                             <Button size="sm" variant="outline" onClick={() => setIsAddingFamiliar(true)}><Plus className="w-4 h-4 mr-2"/> Agregar Familiar</Button>
                          </div> */}
                          {isAddingFamiliar && (
                             <div className="bg-gray-50 p-3 rounded-lg mb-4 border border-emerald-200">
                                <div className="grid grid-cols-1 md:grid-cols-7 gap-2 mb-3">
                                   <Input placeholder="Nombre" value={newFamiliar.nombre} onChange={(e) => setNewFamiliar({...newFamiliar, nombre: e.target.value})} />
                                   <Input placeholder="Parentesco" value={newFamiliar.parentesco} onChange={(e) => setNewFamiliar({...newFamiliar, parentesco: e.target.value})} />
                                   <Input placeholder="Edad" value={newFamiliar.edad} onChange={(e) => setNewFamiliar({...newFamiliar, edad: e.target.value})} />
                                   <Select value={newFamiliar.ocupacion} onValueChange={(v) => setNewFamiliar({...newFamiliar, ocupacion: v})}>
                                      <SelectTrigger><SelectValue placeholder="Ocupación" /></SelectTrigger>
                                      <SelectContent>
                                         <SelectItem value="Empleado">Empleado</SelectItem>
                                         <SelectItem value="Independiente">Independiente</SelectItem>
                                         <SelectItem value="Estudiante">Estudiante</SelectItem>
                                         <SelectItem value="Desempleado">Desempleado</SelectItem>
                                         <SelectItem value="Otro">Otro</SelectItem>
                                      </SelectContent>
                                   </Select>
                                   <Input placeholder="Teléfono" value={newFamiliar.telefono || ''} onChange={(e) => setNewFamiliar({...newFamiliar, telefono: e.target.value})} />
                                   <Select value={newFamiliar.depende || ''} onValueChange={(v) => setNewFamiliar({...newFamiliar, depende: v})}>
                                      <SelectTrigger><SelectValue placeholder="¿Depende del aspirante?" /></SelectTrigger>
                                      <SelectContent>
                                         <SelectItem value="SI">SI</SelectItem>
                                         <SelectItem value="NO">NO</SelectItem>
                                      </SelectContent>
                                   </Select>
                                  
                                </div>
                                <div className="flex justify-end gap-2">
                                   <Button size="sm" variant="ghost" onClick={() => setIsAddingFamiliar(false)}>Cancelar</Button>
                                   <Button size="sm" onClick={addFamiliar}>Guardar Familiar</Button>
                                </div>
                             </div>
                          )}

                          
                          <div className="overflow-x-auto">
                            <table className="min-w-[400px] w-full border border-gray-200 rounded-lg table-auto">
                              <thead className="bg-gray-100">
                                <tr>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Nombre</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Parentesco</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Edad</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Ocupación</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Teléfono</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Depende económicamente</th>
                                  {/* <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Acciones</th> */}
                                </tr>
                              </thead>
                              <tbody>
                                {formData.nucleoFamiliar.length === 0 && (
                                  <tr>
                                   <td colSpan={6} className="text-center text-sm text-gray-500 italic py-4">No hay familiares registrados.</td>
                                  </tr>
                                )}
                                {formData.nucleoFamiliar.map((fam, idx) => (
                                  <tr key={idx} className="border-t">
                                    <td className="px-3 py-2 text-sm">{fam.Nombre}</td>
                                    <td className="px-3 py-2 text-sm">{fam.Parentesco}</td>
                                    <td className="px-3 py-2 text-sm">{fam.Edad}</td>
                                    <td className="px-3 py-2 text-sm">{fam.Ocupacion}</td>
                                    <td className="px-3 py-2 text-sm">{fam.Telefono}</td>
                                    <td className="px-3 py-2 text-sm">{fam.DependeEconomicamente == null ? 'No' : fam.DependeEconomicamente}</td>

                                    {/* <td className="px-3 py-2 text-sm">
                                      <Button size="icon" variant="ghost" className="h-6 w-6 text-red-400 hover:text-red-600 shrink-0" onClick={() => removeFamiliar(idx)}>
                                        <Trash2 className="w-3 h-3"/>
                                      </Button>
                                    </td> */}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {detalleCiclos?.esReintegroActual &&
                            Array.isArray(detalleCiclos?.historico?.nucleoFamiliar) &&
                            detalleCiclos.historico.nucleoFamiliar.length > 0 && (
                              <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
                                <div className="mb-3">
                                  <h4 className="font-semibold text-gray-800">Histórico laboral anterior</h4>
                                  <p className="text-sm text-gray-500">
                                    Solo consulta. Estos registros pertenecen a ciclos anteriores.
                                  </p>
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="min-w-[400px] w-full border border-gray-200 bg-white rounded-lg table-auto">
                                    <thead className="bg-gray-100">
                                      <tr>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Nombre</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Parentesco</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Edad</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Ocupación</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Teléfono</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Ciclo</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {detalleCiclos.historico.nucleoFamiliar.map((fam, idx) => (
                                        <tr key={`hist-nf-${fam?.IdNucleoFamiliar || idx}`} className="border-t">
                                          <td className="px-3 py-2 text-sm">{fam?.Nombre || ''}</td>
                                          <td className="px-3 py-2 text-sm">{fam?.Parentesco || ''}</td>
                                          <td className="px-3 py-2 text-sm">{fam?.Edad ?? ''}</td>
                                          <td className="px-3 py-2 text-sm">{fam?.Ocupacion || ''}</td>
                                          <td className="px-3 py-2 text-sm">{fam?.Telefono || ''}</td>
                                          <td className="px-3 py-2 text-xs text-gray-500">
                                            {fam?.IdVinculacionLaboral
                                              ? `Vinculación ${fam.IdVinculacionLaboral}`
                                              : 'Histórico anterior'}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                        <div className="mt-6 border-t pt-4">
                        <Label className="text-sm font-semibold text-gray-700 mb-2 block">
                           Contexto del núcleo familiar <span className="text-red-600">*</span>
                        </Label>
                        <p className="text-xs font-semibold text-emerald-700 mb-1">Campo exclusivo para Selección</p>
                        <p className="text-xs text-gray-600 mb-2">Campo obligatorio para la entrevista de Selección.</p>

                        <Textarea
                           className="min-h-[120px] resize-y"
                           placeholder="Escribe aquí el contexto del núcleo familiar del candidato..."
                           required
                           aria-required="true"
                           value={formData?.observacionesNucleFamiliarEntrevista || ""}
                           onChange={(e) =>
                              setFormData((prev) => ({
                              ...prev,
                              observacionesNucleFamiliarEntrevista: e.target.value,
                              }))
                           }
                        />

                        <div className="flex justify-end mt-3">
                           <Button
                              type="button"
                              className="bg-emerald-600 hover:bg-emerald-700 text-white"
                              onClick={async () => {
                              try {
                                 const token =
                                    localStorage.getItem("access_token") ||
                                    localStorage.getItem("token") ||
                                    "";

                                 const idNucleoFamiliar = formData?.nucleoFamiliar?.[0]?.IdNucleoFamiliar;
                                 const observaciones = (formData?.observacionesNucleFamiliarEntrevista || "").trim();

                                 if (!observaciones) {
                                    setAlertaContexto({ titulo: 'Campo obligatorio', mensaje: 'Debe diligenciar el contexto del núcleo familiar.', exito: false });
                                    return;
                                 }
                                 if (!idNucleoFamiliar) {
                                    setAlertaContexto({ titulo: 'No se pudo guardar el contexto', mensaje: 'No se encontró un registro de núcleo familiar.', exito: false });
                                    return;
                                 }

                                 const res = await fetch(                                   
                                    `${API_BASE}/nucleo-familiar/${idNucleoFamiliar}/observaciones`,
                                    {
                                    method: "PUT",
                                    headers: {
                                       "Content-Type": "application/json",
                                       ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                    },
                                   body: JSON.stringify({
                                    observaciones: observaciones,
                                    usuarioActualizacion: localStorage.getItem("usuario") || "sistema",
                                    }),
                                    }
                                 );

                                 if (!res.ok) {
                                    throw new Error("No fue posible guardar la observación");
                                 }

                                 setObservacionNucleoOriginal(observaciones);
                                 setFormData(prev => ({ ...prev, observacionesNucleFamiliarEntrevista: observaciones }));
                                 setAlertaContexto({ titulo: 'Contexto guardado correctamente', mensaje: 'El contexto del núcleo familiar se ha guardado exitosamente.', exito: true });
                              } catch (error) {
                                 console.error("Error guardando observación:", error);
                                 setAlertaContexto({ titulo: 'Error guardando contexto', mensaje: 'No fue posible guardar el contexto del núcleo familiar.', exito: false });
                              }
                              }}
                           >
                              Guardar contexto
                           </Button>
                        </div>
                        </div>

                       </div>
                    </TabsContent>

                    {/* 4. Formación */}
                    <TabsContent value="formacion" className="mt-0 space-y-6">
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                           <h3 className="text-lg font-bold text-gray-800 mb-6 border-b pb-2">Formación y Educación</h3>
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div className="space-y-2">
                               <div className="space-y-2">
                                 <Label>Nivel académico</Label>
                                 <Select
                                    value={getNivelEducativoLabel(formData.IdNivelEducativo) || ""}
                                    onValueChange={(label) => {
                                       const id = getNivelEducativoIdFromLabel(label);
                                       setFormData(prev => ({
                                          ...prev,
                                          IdNivelEducativo: id,
                                          nivelAcademico: label, // opcional
                                       }));
                                    }}
                                    >
                                    <SelectTrigger>
                                       <SelectValue placeholder="Seleccionar nivel académico" />
                                    </SelectTrigger>

                                    <SelectContent
                                       className="max-h-60 overflow-y-auto z-50 pointer-events-auto overscroll-contain"
                                       onWheelCapture={(e) => e.stopPropagation()}
                                       onTouchMoveCapture={(e) => e.stopPropagation()}
                                    >
                                       {NIVELES_EDUCATIVOS.map((n) => (
                                       <SelectItem key={n.key} value={n.value}>
                                          {n.value}
                                       </SelectItem>
                                       ))}
                                    </SelectContent>
                                 </Select>
                                 </div>
                              </div>

                              <div className="space-y-2">
                                 <Label>Estudia actualmente</Label>
                                 <Select value={formData.estudiaActualmente || ''} onValueChange={v => handleInputChange('root', 'estudiaActualmente', v)}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                    <SelectContent>
                                       <SelectItem value="No">No</SelectItem>
                                       <SelectItem value="Si-Presencial">Sí, presencial</SelectItem>
                                       <SelectItem value="Si-Virtual">Sí, virtual</SelectItem>
                                    </SelectContent>
                                 </Select>
                              </div>
                             
                              <div className="space-y-2 md:col-span-2">
                                 <Label>Descripción formación / especialidad <span className="text-red-600">*</span></Label>
                                 <p className="text-xs font-semibold text-emerald-700">Campo exclusivo para Selección</p>
                                 <p className="text-xs text-gray-600">Campo obligatorio para la entrevista de Selección.</p>
                                 <Textarea
                                    value={academico.texto}
                                    disabled={academico.cargando || guardandoAcademico || academico.error}
                                    onChange={e => setAcademico(prev => ({ ...prev, texto: e.target.value }))}
                                    placeholder="Ejemplo: Ingeniería de Sistemas, Especialidad en Seguridad Informática"
                                 />
                              </div>
                              <div className="space-y-2" style={{ width: '100px !important' }}>
                                 <Label>Estado formación</Label>
                                 <div className="flex gap-2">
                                    {ESTADOS_FORMACION.map((estado) => (
                                       <Button
                                          key={estado.key}
                                          type="button"
                                          variant={
                                             String(formData?.IdTipoEstadoFormacion) === String(estado.key)
                                                ? "default"
                                                : "outline"
                                          }
                                          onClick={() => handleInputChange("root", "IdTipoEstadoFormacion", estado.key)}
                                          style={estado.value === 'En curso' ? { minWidth: 120 } : {}}
                                       >
                                          {estado.value}
                                       </Button>
                                    ))}
                                 </div>
                              </div>
                           </div>
                           <Button
                                 type="button"
                                 variant="outline"
                                 style={{ marginTop: '1rem' }}
                                 onClick={() => {
                                    ActualizarDatosFormacion()
                                 }}
                              >Actualizar registro</Button>
                        </div>
                    </TabsContent>

                    {/* Experiencia Laboral */}
                     <TabsContent value="experiencia" className="mt-0 space-y-6">
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                           <h3 className="text-lg font-bold text-gray-800 mb-6 border-b pb-2">Experiencia Laboral</h3>
                           <div className="space-y-4">
                              {formData.experiencias && formData.experiencias.map((exp, index) => (
                                 <div key={index} className="p-4 border rounded-lg bg-gray-50/50 relative">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                       <div className="space-y-1"><Label>Compañía</Label><Input value={exp.compañia || ''} onChange={e => {
                                          const val = e.target.value;
                                          setFormData(prev => {
                                             const experiencias = [...prev.experiencias];
                                             experiencias[index].compañia = val;
                                             return { ...prev, experiencias };
                                          });
                                       }} /></div>
                                       <div className="space-y-1"><Label>Cargo desempeñado</Label><Input value={exp.cargo || ''} onChange={e => {
                                          const val = e.target.value;
                                          setFormData(prev => {
                                             const experiencias = [...prev.experiencias];
                                             experiencias[index].cargo = val;
                                             return { ...prev, experiencias };
                                          });
                                       }} /></div>
                                       <div className="space-y-1">
                                          <Label>Tiempo duración</Label>
                                          <Select value={exp.tiempoDuracion || ''} onValueChange={v => {
                                             setFormData(prev => {
                                                const experiencias = [...prev.experiencias];
                                                experiencias[index].tiempoDuracion = v;
                                                return { ...prev, experiencias };
                                             });
                                          }}>
                                             <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                             <SelectContent>
                                                <SelectItem value="menos de 2 meses">Menos de 2 meses</SelectItem>
                                                <SelectItem value="2 meses a 1 año">De 2 meses a 1 año</SelectItem>
                                                <SelectItem value="más de 1 año">Más de 1 año</SelectItem>
                                             </SelectContent>
                                          </Select>
                                       </div>
                                       <div className="space-y-1"><Label>Fecha de inicio</Label><Input value={exp.inicio || ''} onChange={e => {
                                          const val = e.target.value;
                                          setFormData(prev => {
                                             const experiencias = [...prev.experiencias];
                                             experiencias[index].inicio = val;
                                             return { ...prev, experiencias };
                                          });
                                       }} type="date" /></div>
                                       <div className="space-y-1"><Label>Fecha de fin</Label><Input value={exp.fin || ''} onChange={e => {
                                          const val = e.target.value;
                                          setFormData(prev => {
                                             const experiencias = [...prev.experiencias];
                                             experiencias[index].fin = val;
                                             return { ...prev, experiencias };
                                          });
                                       }} type="date" /></div>
                                       <div className="col-span-1 md:col-span-2 space-y-1"><Label>Funciones</Label><Textarea value={exp.funciones || ''} onChange={e => {
                                          const val = e.target.value;
                                          setFormData(prev => {
                                             const experiencias = [...prev.experiencias];
                                             experiencias[index].funciones = val;
                                             return { ...prev, experiencias };
                                          });
                                       }} /></div>
                                       <div className="space-y-1 md:col-span-2">
                                          <Label>Nombre de jefe inmediato</Label>
                                          <Input value={exp.jefeInmediato || ''} onChange={e => {
                                             const val = e.target.value;
                                             setFormData(prev => {
                                                const experiencias = [...prev.experiencias];
                                                experiencias[index].jefeInmediato = val;
                                                return { ...prev, experiencias };
                                             });
                                          }} placeholder="Nombre del jefe inmediato" />
                                       </div>
                                       <div className="space-y-1 md:col-span-2">
                                          <Label>Teléfono empresa o jefe inmediato</Label>
                                          <Input value={exp.telefonoJefe || ''} onChange={e => {
                                             const val = e.target.value;
                                             setFormData(prev => {
                                                const experiencias = [...prev.experiencias];
                                                experiencias[index].telefonoJefe = val;
                                                return { ...prev, experiencias };
                                             });
                                          }} placeholder="Teléfono de contacto" />
                                       </div>
                                    </div>
                                    {formData.experiencias.length > 1 && (
                                       <Button type="button" variant="destructive" size="sm" className="absolute -top-3 -right-3" onClick={() => {
                                          setFormData(prev => {
                                             const experiencias = [...prev.experiencias];
                                             experiencias.splice(index, 1);
                                             return { ...prev, experiencias };
                                          });
                                       }}><Trash2 className="w-4 h-4" /></Button>
                                    )}
                                 </div>
                              ))}
                              <Button type="button" variant="outline" onClick={() => {
                                 setFormData(prev => ({
                                    ...prev,
                                    experiencias: [...(prev.experiencias || []), { inicio: '', fin: '', compañia: '', cargo: '', funciones: '', tiempoDuracion: '', jefeInmediato: '', telefonoJefe: '' }]
                                 }));
                              }}>Añadir Experiencia</Button>
                           </div>
                        </div>
                        
                     </TabsContent>

                    {/* 5. Referencias */}
                    <TabsContent value="referencias" className="mt-0 space-y-6">
                       {/* Laborales */}
                       <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                          <div className="flex justify-between items-center mb-4 border-b pb-2">
                              <div>
                                <h3 className="text-lg font-bold text-gray-800">Experiencia Laboral</h3>
                                {detalleCiclos?.esReintegroActual && (
                                  <div className="mt-1 text-xs font-medium text-emerald-700">
                                    Proceso actual · Reintegro · Ciclo {detalleCiclos?.vinculacionActual?.NumeroCiclo || ''}
                                  </div>
                                )}
                              </div>
                              <div className="mt-1 text-sm text-gray-600">
                                 {isAddingRefLab && selectedRefLabIdx != null
                                   ? `Validación ${selectedRefLabIdx + 1} · ${String(formData.experienciaLaboral?.[selectedRefLabIdx]?.Compania || '').trim().toUpperCase() || 'EMPRESA NO REGISTRADA'}`
                                   : 'Validación de referencias'}
                              </div>
                          </div>
                          {/* Recuperación de adjuntos sin volver a validar la experiencia. */}
                          {false && Array.isArray(formData?.experienciaLaboral) &&
                            formData.experienciaLaboral.some(ref =>
                              Array.isArray(ref?.validaciones)
                                ? ref.validaciones.length > 0
                                : Boolean(ref?.validaciones)
                            ) && (
                              <div className="mb-4 flex justify-end">
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={reintentarAdjuntoReferencias}
                                  disabled={adjuntandoReferencias}
                                >
                                  {adjuntandoReferencias
                                    ? 'Preparando consolidado...'
                                    : formData?.documentosSeguridad?.some(doc =>
                                        String(doc?.IdTipoDocumentacion) === '68'
                                      )
                                      ? 'Actualizar PDF de referencias'
                                      : 'Adjuntar referencias a Seguridad'}
                                </Button>
                              </div>
                            )}
                          {isAddingRefLab && (
                             <div className="bg-gray-50 p-4 rounded-lg mb-4 border border-emerald-200">
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className='space-y-2'>
                                          <Label className="mb-2">Concepto</Label>
                                          <Select
                                             placeholder="Concepto"
                                             value={concepto || ''}
                                             onValueChange={v => {
                                                setconcepto(v);
                                                setFormData(prev => ({
                                                   ...prev,
                                                   experiencia_laboral: {
                                                      ...prev.experiencia_laboral,
                                                      Concepto: v
                                                   }
                                                }));
                                             }}
                                          >
                                          <SelectTrigger><SelectValue placeholder="Concepto" /></SelectTrigger>
                                          <SelectContent>
                                             <SelectItem value="Sin hallazgo">Sin hallazgo</SelectItem>
                                             <SelectItem value="Con hallazgo menor">Con hallazgo menor</SelectItem>
                                             <SelectItem value="Con hallazgo">Con hallazgo</SelectItem>
                                          </SelectContent>
                                       </Select>
                                    </div>
                                    <div className='space-y-2'>
                                          <Label className="mb-2">Desempeño reportado</Label>
                                          <Select
                                             placeholder="Desempeño reportado"
                                             value={desempeñoReportado || ''}
                                             onValueChange={v => {
                                                setDesempeñoReportado(v);
                                                setFormData(prev => ({
                                                   ...prev,
                                                   experiencia_laboral: {
                                                      ...prev.experiencia_laboral,
                                                      validaciones: {
                                                         ...prev.experiencia_laboral?.validaciones,
                                                         DesempenoReportado: v
                                                      }
                                                   }
                                                }));
                                             }}
                                          >
                                          <SelectTrigger><SelectValue placeholder="Desempeño reportado" /></SelectTrigger>
                                          <SelectContent>
                                             <SelectItem value="Desempeño positivo">Desempeño positivo</SelectItem>
                                             <SelectItem value="Desempeño negativo">Desempeño negativo</SelectItem>
                                             <SelectItem value="Desempeño neutral">Desempeño neutral</SelectItem>
                                             <SelectItem value="Desempeño con novedad">Desempeño con novedad</SelectItem>
                                             <SelectItem value="No reporta">No reporta</SelectItem>
                                             <SelectItem value="Sin experiencia">Sin experiencia</SelectItem>
                                          </SelectContent>
                                       </Select>
                                    </div>
                                    <div className='space-y-2'>
                                          <Label className="mb-2">Motivo retiro real</Label>
                                          <Select
                                             placeholder="Motivo retiro real"
                                             value={motivoRetiro || ''}
                                             onValueChange={v => {
                                                setMotivoRetiro(v);
                                                setFormData(prev => ({
                                                   ...prev,
                                                   experiencia_laboral: {
                                                      ...prev.experiencia_laboral,
                                                      validaciones: {
                                                         ...prev.experiencia_laboral?.validaciones,
                                                         MotivoRetiroReal: v
                                                      }
                                                   }
                                                }));
                                             }}
                                          >
                                          <SelectTrigger><SelectValue placeholder="Motivo retiro real" /></SelectTrigger>
                                          <SelectContent>
                                             <SelectItem value="Renuncia voluntaria">Renuncia voluntaria</SelectItem>
                                             <SelectItem value="Despido con justa causa">Despido con justa causa</SelectItem>
                                             <SelectItem value="Despido sin justa causa">Despido sin justa causa</SelectItem>
                                             <SelectItem value="Terminación de contrato">Terminación de contrato</SelectItem>
                                             <SelectItem value="Incapacidad permanente">Incapacidad permanente</SelectItem>
                                          </SelectContent>
                                       </Select>
                                    </div>
                                    <div className='space-y-2'>
                                       <Label className="mb-2">Persona que Referencia</Label>
                                    <Input
                                       placeholder="Persona que referencia"
                                       value={personaQReferencia || ""}
                                       onChange={(e) => {
                                          const cleaned = e.target.value.replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]/g, ""); // ✅ solo letras + espacios
                                          setpersonaQReferencia(cleaned);
                                          setFormData((prev) => ({
                                             ...prev,
                                             experiencia_laboral: {
                                             ...prev.experiencia_laboral,
                                             validaciones: {
                                                ...prev.experiencia_laboral?.validaciones,
                                                PersonaQueReferencia: cleaned,
                                             },
                                             },
                                          }));
                                       }}
                                    />
                                    </div>
                                    <div className='space-y-2'>
                                       <Label className="mb-2">Teléfono</Label>
                                       <Input
                                       placeholder="Teléfono"
                                       value={telefonoExperiencia || ""}
                                       onChange={(e) => {
                                          const cleaned = e.target.value.replace(/[^\d]/g, "").slice(0, 10); // ✅ solo números, máx 10
                                          settelefonoExperiencia(cleaned);
                                          setFormData((prev) => ({
                                             ...prev,
                                             experiencia_laboral: {
                                             ...prev.experiencia_laboral,
                                             validaciones: {
                                                ...prev.experiencia_laboral?.validaciones,
                                                Telefono: cleaned,
                                             },
                                             },
                                          }));
                                       }}
                                       inputMode="numeric"
                                       pattern="[0-9]*"
                                       />
                                    </div>
                                    <div className='space-y-2'>
                                       <Label className="mb-2">Referenciado por</Label>
                                          <Select
                                             placeholder="Referenciado por"
                                             value={referenciadoPor || ''}
                                             onValueChange={v => {
                                                setreferenciadoPor(v);
                                                setFormData(prev => ({
                                                   ...prev,
                                                   experiencia_laboral: {
                                                      ...prev.experiencia_laboral,
                                                      validaciones: {
                                                         ...prev.experiencia_laboral?.validaciones,
                                                         ReferenciadoPor: v
                                                      }
                                                   }
                                                }));
                                             }}
                                          >
                                          <SelectTrigger><SelectValue placeholder="Referenciado por" /></SelectTrigger>
                                          <SelectContent>
                                             <SelectItem value="Genoveva Cubides">Genoveva Cubides</SelectItem>
                                             <SelectItem value="Cecilia Duque">Cecilia Duque</SelectItem>
                                             <SelectItem value="Aprendiz">Aprendiz</SelectItem>
                                          </SelectContent>
                                       </Select>
                                    </div>
                                    <div className='space-y-2'>
                                       <Label className="mb-2">Eps</Label>
                                       <Input
                                          placeholder="eps"
                                          value={reEps || ''}
                                          onChange={e => {
                                             setreEps(e.target.value);
                                             setFormData(prev => ({
                                                ...prev,
                                                experiencia_laboral: {
                                                   ...prev.experiencia_laboral,
                                                   validaciones: {
                                                      ...prev.experiencia_laboral?.validaciones,
                                                      descripcionEps: e.target.value
                                                   }
                                                }
                                             }));
                                          }}
                                       />
                                    </div>
                                    <div className='space-y-2'>
                                       <Label className="mb-2">Tiempo Duracion</Label>
                                          <Select
                                             placeholder="tiempo duracion"
                                             value={tiempoDuracion || ''}
                                             onValueChange={v => {
                                                setTiempoDuracion(v);
                                                setFormData(prev => ({
                                                   ...prev,
                                                   experiencia_laboral: {
                                                      ...prev.experiencia_laboral,
                                                      validaciones: {
                                                         ...prev.experiencia_laboral?.validaciones,
                                                         TiempoDuracion: v
                                                      }
                                                   }
                                                }));
                                             }}
                                          >
                                          <SelectTrigger><SelectValue placeholder="tiempo duracion" /></SelectTrigger>
                                          <SelectContent>
                                             <SelectItem value="Menos de 2 meses">Menos de 2 meses</SelectItem>
                                             <SelectItem value="De 2 meses a 1 año">De 2 meses a 1 año</SelectItem>
                                             <SelectItem value="Más de 1 año">Más de 1 año</SelectItem>
                                          </SelectContent>
                                       </Select>
                                    </div>
                                  <div className="space-y-2">
                                    <Label>Fecha de expedición Documento Identidad</Label>
                                    <Input
                                       type="date"
                                       placeholder="Fecha de expedición Documento Identidad"
                                       value={fechaExpedicion || ''}
                                       onChange={e => {
                                          setFechaExpedicion(e.target.value);
                                          setFormData(prev => ({
                                             ...prev,
                                             experiencia_laboral: {
                                                ...prev.experiencia_laboral,
                                                validaciones: {
                                                   ...prev.experiencia_laboral?.validaciones,
                                                   FechaExpedicionDocumentoIdentidad: e.target.value
                                                }
                                             }
                                          }));
                                       }}
                                    />
                                 </div>

                                 <div className="space-y-2">
                                    <Label>Cargo desempeñado</Label>
                                    <Input value={cargoExperiencia || ''} disabled />
                                 </div>

                                 <div className="space-y-2 md:col-span-2">
                                    <Label>Funciones realizadas</Label>
                                    <Textarea
                                       value={funcionesExperiencia || ''}
                                       disabled
                                       className="min-h-[110px]"
                                    />
                                 </div>

                                 <div className="mb-2">
                                    <Label>Comentarios del referenciador</Label>
                                       <Textarea
                                          placeholder="Comentarios del referenciador..."
                                          value={comentariosReferenciador || ''}
                                          onChange={e => {
                                             setComentariosReferenciador(e.target.value);
                                             setFormData(prev => ({
                                                ...prev,
                                                experiencia_laboral: {
                                                   ...prev.experiencia_laboral,
                                                   validaciones: {
                                                      ...prev.experiencia_laboral?.validaciones,
                                                      ComentariosDelReferenciado: e.target.value
                                                   }
                                                }
                                             }));
                                          }}
                                       />
                                    </div>
                                 </div>
                                 <div className="flex justify-end gap-2">
                                    <Button size="sm" variant="ghost" onClick={cancelarRefLaboral}>Cancelar</Button>
                                    <Button size="sm" onClick={addRefLaboral}>Guardar</Button>
                                 </div>
                          <div className="mt-4 rounded-lg border border-emerald-200 bg-white p-3 space-y-2">
                            <p className="text-xs font-semibold text-emerald-700">Campo exclusivo para Selección</p>
                            <label htmlFor="concepto-final-referencias" className="block font-semibold text-sm">Concepto final de las referencias <span className="text-red-600">*</span></label>
                            <p className="text-xs text-gray-600">Campo obligatorio para la entrevista de Selección. Revise la información de Referenciación antes de diligenciarlo.</p>
                            <textarea id="concepto-final-referencias" aria-required="true" placeholder="Ingrese el concepto final de las referencias..." className="w-full rounded-md border border-gray-300 p-2 text-sm" rows={2}
                              value={laboral.texto} disabled={laboral.cargando || guardandoLaboral || laboral.error || (laboral.ciclo ?? null) !== (formData.IdVinculacionLaboral ?? null)}
                              onChange={e => setLaboral(prev => ({ ...prev, texto: e.target.value }))} />
                            {!laboral.cargando && laboral.error && <p className="text-sm text-red-600">No fue posible consultar las referencias. Vuelva a abrir el candidato.</p>}
                            <Button size="sm" type="button" onClick={guardarContextoLaboral} disabled={laboral.cargando || guardandoLaboral || laboral.error || (laboral.ciclo ?? null) !== (formData.IdVinculacionLaboral ?? null)}>
                              {guardandoLaboral ? 'Guardando...' : 'Guardar concepto final'}
                            </Button>
                          </div>
                           </div>
                              )}

                              <div className="flex justify-end mb-3">
                              <Button
                                 type="button"
                                 variant="outline"
                                 onClick={() => {
                                    setIsAddingExperiencia(true);
                                    setNewExperiencia(EMPTY_EXPERIENCIA_LABORAL);
                                 }}
                              >
                                 Añadir experiencia
                              </Button>
                              </div>

                              {isAddingExperiencia && (
                              <div className="border rounded-xl p-4 mb-4 bg-gray-50">
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                    <Label>Empresa</Label>
                                       <Input
                                          value={newExperiencia.Compania}
                                          onChange={(e) =>
                                             setNewExperiencia((prev) => ({
                                             ...prev,
                                             Compania: soloLetrasYNumeros(e.target.value),
                                             }))
                                          }
                                       />
                                    </div>

                                 <div>
                                    <Label>Cargo</Label>
                                    <Input
                                       value={newExperiencia.Cargo}
                                       onChange={(e) =>
                                          setNewExperiencia((prev) => ({
                                          ...prev,
                                          Cargo: soloLetras(e.target.value),
                                          }))
                                       }
                                    />
                                    </div>

                                    <div>
                                       <Label>Funciones</Label>
                                       <Textarea
                                          value={newExperiencia.Funciones}
                                          onChange={(e) =>
                                             setNewExperiencia((prev) => ({
                                             ...prev,
                                             Funciones: soloLetrasYNumeros(e.target.value),
                                             }))
                                          }
                                       />
                                    </div>
                                 <div>
                                    <Label>Tiempo de duración</Label>
                                    <Input
                                       value={newExperiencia.TiempoDuracion}
                                       onChange={(e) =>
                                          setNewExperiencia((prev) => ({
                                          ...prev,
                                          TiempoDuracion: soloLetrasYNumeros(e.target.value),
                                          }))
                                       }
                                    />
                                    </div>

                                 <div>
                                    <Label>Jefe inmediato</Label>
                                    <Input
                                       value={newExperiencia.JefeInmediato}
                                       onChange={(e) =>
                                          setNewExperiencia((prev) => ({
                                          ...prev,
                                          JefeInmediato: soloLetras(e.target.value),
                                          }))
                                       }
                                    />
                                    </div>

                                 <div>
                                    <Label>Teléfono jefe</Label>
                                    <Input
                                       value={newExperiencia.TelefonoJefe}
                                       onChange={(e) =>
                                          setNewExperiencia((prev) => ({
                                          ...prev,
                                          TelefonoJefe: soloNumeros(e.target.value),
                                          }))
                                       }
                                    />
                                    </div>
                                 </div>

                                 <div className="flex justify-end gap-2 mt-4">
                                    <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                       setIsAddingExperiencia(false);
                                       setNewExperiencia(EMPTY_EXPERIENCIA_LABORAL);
                                    }}
                                    >
                                    Cancelar
                                    </Button>
                              <Button
                              type="button"
                              onClick={async () => {
                                 try {
                                    if (!newExperiencia.Compania?.trim() || !newExperiencia.Cargo?.trim()) {
                                    return;
                                    }

                                    const payloadExperiencia = {
                                    IdRegistroPersonal: aspirante?.id,
                                    Cargo: newExperiencia.Cargo || '',
                                    Compania: newExperiencia.Compania || '',
                                    TiempoDuracion: newExperiencia.TiempoDuracion || '',
                                    Funciones: newExperiencia.Funciones || '',
                                    JefeInmediato: newExperiencia.JefeInmediato || '',
                                    TelefonoJefe: newExperiencia.TelefonoJefe || '',
                                    TieneExperienciaPrevia: true,
                                    };

                                    const response = await axios.post(
                                    `${API_BASE}/experiencia-laboral`,
                                    payloadExperiencia,
                                    { headers: { ...authHeaders } }
                                    );

                                    const experienciaCreada = response?.data;

                                    setFormData((prev) => ({
                                    ...prev,
                                    experienciaLaboral: [
                                       ...(Array.isArray(prev?.experienciaLaboral) ? prev.experienciaLaboral : []),
                                       { ...experienciaCreada },
                                    ],
                                    }));

                                    setIsAddingExperiencia(false);
                                    setNewExperiencia(EMPTY_EXPERIENCIA_LABORAL);

                                    toast({
                                    title: 'Experiencia laboral',
                                    description: 'Experiencia agregada correctamente.',
                                    });
                                 } catch (error) {
                                    console.error('Error creando experiencia laboral:', error);
                                    toast({
                                    title: 'Error',
                                    description: 'No se pudo guardar la experiencia laboral.',
                                    variant: 'destructive',
                                    });
                                 }
                              }}
                              >
                              Agregar
                              </Button>
                                 </div>
                              </div>
                              )}

                              <div className="overflow-x-auto">
                            <table className="min-w-full border border-gray-200 rounded-lg">
                              <thead className="bg-gray-100">
                                <tr>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Nombre contacto</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Telefono</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Nombre Empresa</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Cargo</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Duración</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Acciones</th>
                                </tr>
                              </thead>
                              <tbody>
                                {formData.experienciaLaboral.length === 0 &&  (
                                  <tr>
                                    <td colSpan={7} className="text-center text-sm text-gray-500 italic py-4">No hay referencias laborales registradas.</td>
                                  </tr>
                                )}
                                {formData.experienciaLaboral.map((ref, idx) => (
                                  <tr key={idx} className="border-t">
                                    <td className="px-3 py-2 text-sm">{ref.JefeInmediato}</td>
                                    <td className="px-3 py-2 text-sm">{ref.TelefonoJefe}</td>
                                    <td className="px-3 py-2 text-sm">{ref.Compania}</td>
                                    <td className="px-3 py-2 text-sm">{ref.Cargo}</td>
                                    <td className="px-3 py-2 text-sm whitespace-pre-wrap">{ref.TiempoDuracion}</td>
                                    <td className="px-3 py-2 text-sm">
                                       <div className="flex flex-row items-center justify-center gap-2 w-full">
                                          <Button
                                             type="button"
                                             size="icon"
                                             variant="outline"
                                             className="h-9 w-9 flex items-center justify-center"
                                             onClick={() => handleDescargarReferencia(ref)}
                                          >
                                             <Download size={18} />
                                          </Button>
                                          <Button
                                             size="icon"
                                             variant="outline"
                                             className="h-9 w-9 flex items-center justify-center"
                                             onClick={() => handleViewRefLaboral(idx, ref)}
                                          >
                                             <Eye className="w-5 h-5" />
                                          </Button>
                                          <Button
                                          size="icon"
                                          variant="outline"
                                          className="h-9 w-9 flex items-center justify-center border-red-200 text-red-600 hover:bg-red-50"
                                          onClick={() => handleEliminarExperienciaLaboral(idx, ref)}
                                          >
                                          <Trash2 className="w-5 h-5" />
                                          </Button>
                                          </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Sin experiencia laboral: conservar acceso al concepto obligatorio. */}
                          {!isAddingRefLab && formData.experienciaLaboral.length === 0 && (
                            <>
                          <div className="mt-4 rounded-lg border border-emerald-200 bg-white p-3 space-y-2">
                            <p className="text-xs font-semibold text-emerald-700">Campo exclusivo para Selección</p>
                            <label htmlFor="concepto-final-referencias" className="block font-semibold text-sm">Concepto final de las referencias <span className="text-red-600">*</span></label>
                            <p className="text-xs text-gray-600">Campo obligatorio para la entrevista de Selección. Revise la información de Referenciación antes de diligenciarlo.</p>
                            <textarea id="concepto-final-referencias" aria-required="true" placeholder="Ingrese el concepto final de las referencias..." className="w-full rounded-md border border-gray-300 p-2 text-sm" rows={2}
                              value={laboral.texto} disabled={laboral.cargando || guardandoLaboral || laboral.error || (laboral.ciclo ?? null) !== (formData.IdVinculacionLaboral ?? null)}
                              onChange={e => setLaboral(prev => ({ ...prev, texto: e.target.value }))} />
                            {!laboral.cargando && laboral.error && <p className="text-sm text-red-600">No fue posible consultar las referencias. Vuelva a abrir el candidato.</p>}
                            <Button size="sm" type="button" onClick={guardarContextoLaboral} disabled={laboral.cargando || guardandoLaboral || laboral.error || (laboral.ciclo ?? null) !== (formData.IdVinculacionLaboral ?? null)}>
                              {guardandoLaboral ? 'Guardando...' : 'Guardar concepto final'}
                            </Button>
                          </div>
                            </>
                          )}
                          {detalleCiclos?.esReintegroActual &&
                            Array.isArray(detalleCiclos?.historico?.experienciaLaboral) &&
                            detalleCiclos.historico.experienciaLaboral.length > 0 && (
                              <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
                                <div className="mb-3">
                                  <h4 className="font-semibold text-gray-800">Experiencia laboral histórica</h4>
                                  <p className="text-sm text-gray-500">
                                    Solo consulta. No usa acciones de validación ni eliminación del proceso actual.
                                  </p>
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="min-w-full border border-gray-200 bg-white rounded-lg">
                                    <thead className="bg-gray-100">
                                      <tr>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Contacto</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Teléfono</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Empresa</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Cargo</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Duración</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Ciclo</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {detalleCiclos.historico.experienciaLaboral.map((ref, idx) => (
                                        <tr key={`hist-exp-${ref?.IdExperienciaLaboral || idx}`} className="border-t">
                                          <td className="px-3 py-2 text-sm">{ref?.JefeInmediato || ''}</td>
                                          <td className="px-3 py-2 text-sm">{ref?.TelefonoJefe || ''}</td>
                                          <td className="px-3 py-2 text-sm">{ref?.Compania || ''}</td>
                                          <td className="px-3 py-2 text-sm">{ref?.Cargo || ''}</td>
                                          <td className="px-3 py-2 text-sm">{ref?.TiempoDuracion || ''}</td>
                                          <td className="px-3 py-2 text-xs text-gray-500">
                                            {ref?.IdVinculacionLaboral
                                              ? `Vinculación ${ref.IdVinculacionLaboral}`
                                              : 'Histórico anterior'}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                          {detalleCiclos?.esReintegroActual &&
                            Array.isArray(detalleCiclos?.historico?.referencias) &&
                            detalleCiclos.historico.referencias.length > 0 && (
                              <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
                                <div className="mb-3">
                                  <h4 className="font-semibold text-gray-800">Referencias personales históricas</h4>
                                  <p className="text-sm text-gray-500">
                                    Solo consulta. Se mantienen separadas del ciclo actual.
                                  </p>
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="min-w-full border border-gray-200 bg-white rounded-lg">
                                    <thead className="bg-gray-100">
                                      <tr>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Nombre</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Teléfono</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Parentesco / Relación</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Tiempo de conocerlo</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Ciclo</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {detalleCiclos.historico.referencias.map((ref, idx) => (
                                        <tr key={`hist-ref-${ref?.IdReferencia || idx}`} className="border-t">
                                          <td className="px-3 py-2 text-sm">{ref?.Nombre || ''}</td>
                                          <td className="px-3 py-2 text-sm">{ref?.Telefono || ''}</td>
                                          <td className="px-3 py-2 text-sm">{ref?.Parentesco || ''}</td>
                                          <td className="px-3 py-2 text-sm">{ref?.TiempoConocerlo || ''}</td>
                                          <td className="px-3 py-2 text-xs text-gray-500">
                                            {ref?.IdVinculacionLaboral
                                              ? `Vinculación ${ref.IdVinculacionLaboral}`
                                              : 'Histórico anterior'}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}
                       </div>
                      {/* ✅ Referencias Personales (OCULTO) */}
                        {false && (
                        <>
                           {/* Personales */}
                           <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                              <div className="flex justify-between items-center mb-4 border-b pb-2">
                              <h3 className="text-lg font-bold text-gray-800">Referencias Personales</h3>
                              </div>

                              {isAddingRefPers && (
                              <div className="bg-gray-50 p-4 rounded-lg mb-4 border border-emerald-200">
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-3">
                                    <div className="space-y-2">
                                    <Label className="mb-2">Hace cuanto lo conoce</Label>
                                    <Select
                                       placeholder="Hace cuanto lo conoce"
                                       value={formData.referenciaPersonalValidacion.HaceCuantoLoConoce || ''}
                                       onValueChange={(v) =>
                                          setFormData((prev) => ({
                                          ...prev,
                                          referenciaPersonalValidacion: {
                                             ...prev.referenciaPersonalValidacion,
                                             HaceCuantoLoConoce: v,
                                          },
                                          }))
                                       }
                                    >
                                       <SelectTrigger>
                                          <SelectValue placeholder="Hace cuanto lo conoce" />
                                       </SelectTrigger>
                                       <SelectContent>
                                          <SelectItem value="Menos de 1 año">Menos de 1 año</SelectItem>
                                          <SelectItem value="Más de 1 año">Más de 1 año</SelectItem>
                                       </SelectContent>
                                    </Select>
                                    </div>

                                    <div className="space-y-2">
                                    <Label className="mb-2">Descripción</Label>
                                    <Select
                                       placeholder="Descripción"
                                       value={formData.referenciaPersonalValidacion.Descripcion || ''}
                                       onValueChange={(v) =>
                                          setFormData((prev) => ({
                                          ...prev,
                                          referenciaPersonalValidacion: {
                                             ...prev.referenciaPersonalValidacion,
                                             Descripcion: v,
                                          },
                                          }))
                                       }
                                    >
                                       <SelectTrigger>
                                          <SelectValue placeholder="Seleccionar descripción" />
                                       </SelectTrigger>
                                       <SelectContent>
                                          <SelectItem value="bueno">Bueno - Refiere comportamiento adecuado</SelectItem>
                                          <SelectItem value="regular">Regular - Refiere comportamiento neutral</SelectItem>
                                          <SelectItem value="malo">Malo - Refiere comportamiento inadecuado</SelectItem>
                                       </SelectContent>
                                    </Select>
                                    </div>

                                    <div className="space-y-2">
                                    <Label className="mb-2">Lugar de vivienda</Label>
                                    {/* <Select placeholder="Lugar de vivienda" value={formData.referenciaPersonalValidacion.LugarVivienda || ''} onValueChange={(v) => setNewRefPersonal({...newRefPersonal, lugarVivienda: v})}> */}
                                    <Select
                                       placeholder="Lugar de vivienda"
                                       value={formData.referenciaPersonalValidacion.LugarVivienda || ''}
                                       onValueChange={(v) =>
                                          setFormData((prev) => ({
                                          ...prev,
                                          referenciaPersonalValidacion: {
                                             ...prev.referenciaPersonalValidacion,
                                             LugarVivienda: v,
                                          },
                                          }))
                                       }
                                    >
                                       <SelectTrigger>
                                          <SelectValue placeholder="Seleccionar localidad" />
                                       </SelectTrigger>
                                       <SelectContent position="popper" className="max-h-72 overflow-y-auto">
                                          <SelectItem value="Usaquen">Usaquén</SelectItem>
                                          <SelectItem value="Chapinero">Chapinero</SelectItem>
                                          <SelectItem value="SantaFe">Santa Fe</SelectItem>
                                          <SelectItem value="SanCristobal">San Cristóbal</SelectItem>
                                          <SelectItem value="Usme">Usme</SelectItem>
                                          <SelectItem value="Tunjuelito">Tunjuelito</SelectItem>
                                          <SelectItem value="Bosa">Bosa</SelectItem>
                                          <SelectItem value="Kennedy">Kennedy</SelectItem>
                                          <SelectItem value="Fontibon">Fontibón</SelectItem>
                                          <SelectItem value="Engativa">Engativá</SelectItem>
                                          <SelectItem value="Suba">Suba</SelectItem>
                                          <SelectItem value="BarriosUnidos">Barrios Unidos</SelectItem>
                                          <SelectItem value="Teusaquillo">Teusaquillo</SelectItem>
                                          <SelectItem value="AntonioNarino">Antonio Nariño</SelectItem>
                                          <SelectItem value="PuenteAranda">Puente Aranda</SelectItem>
                                          <SelectItem value="LaCandelaria">La Candelaria</SelectItem>
                                          <SelectItem value="RafaelUribe">Rafael Uribe Uribe</SelectItem>
                                          <SelectItem value="CiudadBolivar">Ciudad Bolívar</SelectItem>
                                          <SelectItem value="Sumapaz">Sumapaz</SelectItem>
                                       </SelectContent>
                                    </Select>
                                    </div>

                                    <div className="space-y-2">
                                    <Label className="mb-2">Tiene hijos</Label>
                                    <Select
                                       placeholder="Tiene hijos"
                                       value={formData.referenciaPersonalValidacion.TieneHijos || ''}
                                       onValueChange={(v) =>
                                          setFormData((prev) => ({
                                          ...prev,
                                          referenciaPersonalValidacion: {
                                             ...prev.referenciaPersonalValidacion,
                                             TieneHijos: v,
                                          },
                                          }))
                                       }
                                    >
                                       <SelectTrigger>
                                          <SelectValue placeholder="Tiene hijos" />
                                       </SelectTrigger>
                                       <SelectContent>
                                          <SelectItem value="1">SI</SelectItem>
                                          <SelectItem value="2">NO</SelectItem>
                                       </SelectContent>
                                    </Select>
                                    </div>
                                 </div>

                                 <div className="mb-3">
                                    <Label className="mb-2">Observaciones del Referenciador</Label>
                                    <Textarea
                                    placeholder="Observaciones del referenciador..."
                                    value={formData.referenciaPersonalValidacion.ObservacionesReferenciador || ''}
                                    onChange={(e) =>
                                       setFormData((prev) => ({
                                          ...prev,
                                          referenciaPersonalValidacion: {
                                          ...prev.referenciaPersonalValidacion,
                                          ObservacionesReferenciador: e.target.value,
                                          },
                                       }))
                                    }
                                    />
                                 </div>

                                 <div className="flex justify-end gap-2">
                                    <Button size="sm" variant="ghost" onClick={() => setIsAddingRefPers(false)}>
                                    Cancelar
                                    </Button>
                                    <Button size="sm" onClick={addRefPersonal}>
                                    Guardar
                                    </Button>
                                 </div>
                              </div>
                              )}

                              <div className="overflow-x-auto">
                              <table className="min-w-full border border-gray-200 rounded-lg">
                                 <thead className="bg-gray-100">
                                    <tr>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Nombre</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Teléfono</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Parentesco-Relación</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">
                                       Tiempo de conocer al aspirante
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Acciones</th>
                                    </tr>
                                 </thead>

                                 <tbody>
                                    {formData.referencias.length === 0 && (
                                    <tr>
                                       <td colSpan={6} className="text-center text-sm text-gray-500 italic py-4">
                                          No hay referencias personales registradas.
                                       </td>
                                    </tr>
                                    )}

                                    {formData.referencias.map((ref, idx) => (
                                    <tr key={idx} className="border-t">
                                       <td className="px-3 py-2 text-sm">{ref.Nombre}</td>
                                       <td className="px-3 py-2 text-sm">{ref.Telefono}</td>
                                       <td className="px-3 py-2 text-sm">{ref.Parentesco}</td>
                                       <td className="px-3 py-2 text-sm whitespace-pre-wrap">{ref.TiempoConocerlo}</td>
                                       <td className="px-3 py-2 text-sm">
                                          <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => {
                                             setSelectedRefPersIdx(idx);
                                             setNewRefPersonal(
                                                ref?.validacion
                                                ? { ...EMPTY_REF_PERS_VALIDACION, ...ref.validacion }
                                                : EMPTY_REF_PERS_VALIDACION
                                             );
                                             setIsAddingRefPers(true);
                                          }}
                                          >
                                          <Eye className="w-4 h-4 mr-2" /> Validar Ref
                                          </Button>
                                       </td>
                                    </tr>
                                    ))}
                                 </tbody>
                              </table>
                              </div>
                           </div>
                              </>
                        )}
                    </TabsContent>

                   {/* 6. Contacto Emergencia */}
                     <TabsContent value="contacto" className="mt-0 space-y-6">
                     <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                        <h3 className="text-lg font-bold text-gray-800 mb-6 border-b pb-2">
                           CONTACTO DE EMERGENCIA
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           <div className="space-y-2">
                           <Label>NOMBRE COMPLETO</Label>
                           <Input
                              value={formData.contactoEmergencia || ""}
                              onChange={(e) =>
                                 setFormData((prev) => ({
                                 ...prev,
                                 contactoEmergencia: e.target.value,
                                 }))
                              }
                           />
                           </div>

                           <div className="space-y-2">
                           <Label>Teléfono</Label>
                          <Input
                           value={formData.telefonoContactoEmergencia || ""}
                           inputMode="numeric"
                           maxLength={10}
                           onChange={(e) => {
                              const soloNumeros = e.target.value.replace(/\D/g, '').slice(0, 10);
                              setFormData((prev) => ({
                                 ...prev,
                                 telefonoContactoEmergencia: soloNumeros,
                              }));
                           }}
                           />
                           </div>
                        </div>

                        <div className="flex justify-end mt-6">
                           <Button
                           type="button"
                           className="bg-emerald-600 hover:bg-emerald-700 text-white"
                           onClick={handleGuardarContactoEmergencia}
                           >
                           Guardar contacto de emergencia
                           </Button>
                        </div>
                     </div>
                     </TabsContent>

                    {/* 7. Documentos */}
                    <TabsContent value="documentos" className="mt-0 space-y-6">
                       <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                          <h3 className="text-lg font-bold text-gray-800 mb-6 border-b pb-2">Documentación Legal</h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                             <div className="border p-4 rounded-lg flex flex-col items-center justify-center bg-gray-50 border-dashed border-gray-300 min-h-[200px]">
                                <Label htmlFor="fotoFrontal" className="cursor-pointer flex flex-col items-center gap-2">
                                    {(() => {
                                       let fotoDoc = null;
                                       if (Array.isArray(formData.documentos)) {
                                          fotoDoc = formData.documentos.find(d => String(d.IdTipoDocumentacion) === '2');
                                       }
                                       if (fotoDoc && fotoDoc.DocumentoBase64) {
                                          // Si el base64 no tiene prefijo, agregarlo
                                          let src = fotoDoc.DocumentoBase64;
                                          if (!src.startsWith('data:image')) {
                                             src = 'data:image/jpeg;base64,' + src;
                                          }
                                          return (
                                             <img src={src} alt="Foto Frontal" className="w-24 h-24 object-cover rounded-full mb-2" />
                                          );
                                       } else {
                                          return (
                                             <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mb-2">
                                                <ImageIcon className="w-8 h-8 text-gray-400" />
                                             </div>
                                          );
                                       }
                                    })()}
                                   <span className="text-sm font-medium text-gray-600">Foto Frontal</span>
                                </Label>
                             </div>
                             
                             <div className="space-y-4">
                                <div className="border p-3 rounded-lg">
                                   <Label className="mb-2 block">FIRMA DIGITAL</Label>
                                   <div className="flex flex-col md:flex-row gap-4">
                                      <div>
                                       {/* Mostrar firma digital si existe en documentos (id: 42) */}
                                       {(() => {
                                          let firmaDoc = null;
                                          if (Array.isArray(formData.documentos)) {
                                             firmaDoc = formData.documentos.find(d => String(d.IdTipoDocumentacion) === '42');
                                          }
                                          if (firmaDoc && firmaDoc.DocumentoBase64) {
                                             let src = firmaDoc.DocumentoBase64;
                                             if (!src.startsWith('data:image')) {
                                                src = 'data:image/png;base64,' + src;
                                             }
                                             return (
                                                <img src={src} alt="Firma digital" className="w-40 h-20 object-contain border rounded bg-white mb-2" />
                                             );
                                          } else {
                                             return (
                                                <SignaturePad value={formData.documentos.firmaDigitalUrl} onChange={(dataUrl) => handleDocumentChange('firmaDigitalUrl', dataUrl)} />
                                             );
                                          }
                                       })()}
                                      </div>
                                      <div className="flex flex-col justify-center gap-2">
                                         <div className="text-sm text-gray-500">También puedes subir una imagen de la firma</div>
                                         <Input id="firmaDigital" type="file" className="hidden" onChange={(e) => handleFileUpload('firmaDigitalUrl', e)} />
                                         <label htmlFor="firmaDigital" className="text-sm inline-block px-3 py-1 border rounded-md cursor-pointer bg-white hover:bg-emerald-50">Cargar Imagen</label>
                                         {formData.documentos.firmaDigitalUrl && (
                                            <a href={formData.documentos.firmaDigitalUrl} download="firma.png" className="text-sm text-emerald-600 mt-2">Descargar firma</a>
                                         )}
                                      </div>
                                   </div>
                                </div>
                             </div>
                         
                              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mt-12 w-full max-w-none">
                              <div className="w-full flex justify-end mb-2">
                                 <Button
                                    type="button"
                                    variant="outline"
                                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                                    onClick={handleDescargaMasivaDocumentosIngreso}
                                 >
                                    Descargar masivamente documentos de ingreso
                                 </Button>
                              </div>
                              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2"><FileText className="w-5 h-5 text-emerald-600"/> Documentos de Ingreso {indicadorDocumentosSeleccion(pendientesIngresoSeleccion)}</h3>
                               <div className="grid grid-cols-2 sm:grid-cols-2 gap-4">
                              {requisitosObligatorios.map((req) => {
                                 // Buscar el documento correspondiente en el array de documentos
                                 let doc = Array.isArray(formData.documentos)
                                    ? formData.documentos.find(d => String(d.IdTipoDocumentacion) === String(req.id))
                                    : null;
                                 let hasFile = !!doc;
                                 let accept = '.pdf,image/*';
                                 if (req.id === 'fotoAspirante') accept = 'image/*';
                                 if (req.id === 'reciboPublico') accept = '.pdf,image/*';
                                 return (
                                    <div key={req.id} className="border border-gray-200 rounded-xl p-5 bg-white shadow-sm flex flex-col justify-between h-full group w-full">
                                       <div>
                                          <h4 className="font-semibold text-gray-800 mb-3 text-sm leading-tight min-h-[40px]">{req.label}</h4>
                                          <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium mb-4 border ${hasFile ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-600 border-red-100'}`}> 
                                             {hasFile ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />} 
                                             {hasFile ? 'Adjuntado' : 'Falta adjuntar'}
                                          </div>
                                       </div>
                                       <div className="space-y-3">
                                          {!hasFile && (
                                             <div className="flex gap-2">
                                                <div className="relative flex-1">
                                                   <input 
                                                      type="file" 
                                                      id={`file-${req.id}`} 
                                                      className="hidden" 
                                                      onChange={(e) => handleFileUpload(e, req.id)} 
                                                      accept={accept}
                                                   />
                                                   {/* <label 
                                                      htmlFor={`file-${req.id}`}
                                                      className="cursor-pointer flex items-center justify-center w-full px-3 py-2 border border-gray-300 shadow-sm text-xs font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                                                   >
                                                      Cargar
                                                   </label> */}
                                                </div>
                                             </div>
                                          )}
                                          {hasFile && (
                                             <div className="flex flex-col gap-2 w-full">
                                                <Button 
                                                   type="button" 
                                                   variant="outline" 
                                                   size="sm"
                                                   className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 px-3 h-auto w-full"
                                                   onClick={() => descargarDocumento(doc)}
                                                >
                                                   Descargar
                                                </Button>
                                                {/* <Button 
                                                   type="button" 
                                                   variant="outline" 
                                                   size="sm"
                                                   className="text-red-600 border-red-200 hover:bg-red-50 px-3 h-auto w-full"
                                                   onClick={() => removeDocument(req.id)}
                                                >
                                                   Eliminar
                                                </Button> */}
                                             </div>
                                          )}
                                          <p className="text-xs text-gray-400 truncate h-4">
                                             {hasFile && doc ? doc.Nombre : 'Sin archivo'}
                                          </p>
                                       </div>
                                    </div>
                                 );
                              })}
                                       </div>
                                 </div>
                                 {/* Sección Documentos de Seguridad */}
                                 <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mt-12 w-full max-w-none">
                                    <div className="w-full flex justify-end mb-2">
                                       <Button
                                          type="button"
                                          variant="outline"
                                          className="bg-emerald-600 text-white hover:bg-emerald-700"
                                          disabled={procesandoPruebas || loadingAspiranteDetalle}
                                          onClick={() => {
                                             // Filtrar documentos de seguridad cargados
                                             const docsSeguridad = Array.isArray(formData.documentos)
                                                ? formData.documentos.filter(d => documentosSeguridad.some(s => String(s.id) === String(d.IdTipoDocumentacion)))
                                                : [];
                                             handleEnviarDocumentosSeguridad(docsSeguridad);
                                          }}
                                       >
                                          Guardar documentos de selección
                                       </Button>
                                    </div>
                                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2"><FileText className="w-5 h-5 text-emerald-600"/> Documentos de Seguridad {indicadorDocumentosSeleccion(pendientesSeguridadSeleccion)}</h3>
                                    <div className="w-full flex flex-wrap gap-6 justify-center">
                                       {documentosSeguridad.map((seguridadDoc) => {
                                          if (Number(seguridadDoc.id) === 21) {
                                             const guardadas = (formData.documentosSeguridad || []).filter(d => Number(d.IdTipoDocumentacion) === 21);
                                             return (
                                                <div key={21} className="border border-gray-200 rounded-xl p-5 bg-white shadow-sm w-full max-w-xs min-w-[220px] flex-1">
                                                   <h4 className="font-semibold text-gray-800 mb-3 text-sm">Pruebas de conocimiento</h4>
                                                   <p className="text-xs text-gray-600 mb-3">{guardadas.length} documento(s) guardado(s) · {pruebasPendientes.length} pendiente(s)</p>
                                                   <input type="file" multiple accept={extensionesPruebas} id="file-pruebas-conocimiento" className="hidden" disabled={procesandoPruebas || loadingAspiranteDetalle} onChange={cargarPruebas} />
                                                   <label htmlFor="file-pruebas-conocimiento" className="cursor-pointer flex justify-center px-3 py-2 border rounded-lg text-xs font-medium">Adjuntar documentos</label>
                                                   <div className="space-y-2 mt-3 max-h-64 overflow-y-auto">
                                                      {[...guardadas.map(doc => ({ doc, pendiente: false })), ...pruebasPendientes.map(doc => ({ doc, pendiente: true }))].map(({ doc, pendiente }, i) => (
                                                         <div key={pendiente ? `pendiente-${i}` : `guardado-${doc.IdDocumento}-${i}`} className="border rounded-md p-2">
                                                            <p className="text-xs break-all" title={doc.Nombre}>{doc.Nombre}</p>
                                                            {pendiente && <p className="text-xs text-amber-700">Pendiente de guardar</p>}
                                                            <div className="flex gap-1 mt-1">
                                                               {/\.(pdf|jpg|jpeg|png|gif|webp|bmp)$/i.test(doc.Nombre || '') && /^(application\/pdf|image\/(jpeg|png|gif|webp|bmp))$/i.test(doc.Formato || '') && <Button type="button" variant="ghost" size="sm" title="Ver" onClick={() => handleVerDocumentoSeguridad(doc)}><Eye className="w-4 h-4" /></Button>}
                                                               <Button type="button" variant="ghost" size="sm" title="Descargar" onClick={() => descargarDocumento(doc)}><Download className="w-4 h-4" /></Button>
                                                               <Button type="button" variant="ghost" size="sm" title="Eliminar" disabled={procesandoPruebas || loadingAspiranteDetalle || (!pendiente && !doc.IdDocumento)} onClick={() => pendiente ? setPruebasPendientes(prev => prev.filter(d => d !== doc)) : eliminarPruebaGuardada(doc)}><Trash2 className="w-4 h-4 text-red-600" /></Button>
                                                            </div>
                                                         </div>
                                                      ))}
                                                   </div>
                                                </div>
                                             );
                                          }
                                          const isTratamientoDatos = String(seguridadDoc.id) === '73';
                                          const foundDoc = Array.isArray(formData.documentosSeguridad)
                                          ? formData.documentosSeguridad.find(d => String(d.IdTipoDocumentacion) === String(seguridadDoc.id))
                                          : null;
                                          const hasFile = isTratamientoDatos
                                            ? !!(foundDoc?.DocumentoBase64 || foundDoc?.DocumentoCargado || (foundDoc?._seguridadLiviano && foundDoc.IdDocumento))
                                            : !!foundDoc;
                                          let accept = '.pdf,image/*';
                                          return (
                                             <div key={seguridadDoc.id} className="border border-gray-200 rounded-xl p-5 bg-white shadow-sm flex flex-col justify-between h-full group w-full max-w-xs min-w-[220px] flex-1">
                                                <div>
                                                   <h4 className="font-semibold text-gray-800 mb-3 text-sm leading-tight min-h-[40px]">{seguridadDoc.label}</h4>
                                                   <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium mb-4 border ${hasFile ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-600 border-red-100'}`}> 
                                                      {hasFile ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />} 
                                                      {hasFile ? 'Adjuntado' : IDS_SEGURIDAD_OPCIONALES.has(seguridadDoc.id) ? 'Opcional' : isTratamientoDatos ? 'Pendiente de generar' : 'Falta adjuntar'}
                                                   </div>
                                                </div>
                                                <div className="space-y-3">
                                                   {!hasFile && isTratamientoDatos && (
                                                      <Button
                                                         type="button"
                                                         variant="outline"
                                                         size="sm"
                                                         className="text-emerald-700 border-emerald-200 hover:bg-emerald-50 w-full"
                                                         disabled={adjuntandoTratamientoDatos}
                                                         onClick={() => handleDescargarTratamientoDatos()}
                                                      >
                                                         {adjuntandoTratamientoDatos ? 'Generando y adjuntando...' : 'Generar, adjuntar y descargar'}
                                                      </Button>
                                                   )}
                                                   {!hasFile && !isTratamientoDatos && (
                                                      <div className="flex gap-2">
                                                         <div className="relative flex-1">
                                                            <input 
                                                               type="file" 
                                                               id={`file-seguridad-${seguridadDoc.id}`} 
                                                               className="hidden" 
                                                               onChange={(e) => handleFileUpload(seguridadDoc.id, e)} 
                                                               accept={accept}
                                                            />
                                                            <label 
                                                               htmlFor={`file-seguridad-${seguridadDoc.id}`}
                                                               className="cursor-pointer flex items-center justify-center w-full px-3 py-2 border border-gray-300 shadow-sm text-xs font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                                                            >
                                                               Cargar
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
                                                         className="text-sky-600 border-sky-200 hover:bg-sky-50 px-3 h-auto w-full"
                                                         onClick={() => handleVerDocumentoSeguridad(foundDoc)}
                                                      >
                                                         Ver
                                                      </Button>

                                                      <Button 
                                                         type="button" 
                                                         variant="outline" 
                                                         size="sm"
                                                         className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 px-3 h-auto w-full"
                                                         onClick={() => {
                                                            descargarDocumento(foundDoc);
                                                         }}
                                                      >
                                                         Descargar
                                                      </Button>

                                                      {!isTratamientoDatos && (
                                                      <Button 
                                                         type="button" 
                                                         variant="outline" 
                                                         size="sm"
                                                         className="text-red-600 border-red-200 hover:bg-red-50 px-3 h-auto w-full"
                                                         onClick={() => removeDocument(seguridadDoc.id)}
                                                      >
                                                         Eliminar
                                                      </Button>
                                                      )}
                                                   </div>
)}
                                                   <p className="text-xs text-gray-400 truncate h-4">
                                                      {hasFile && foundDoc ? foundDoc.Nombre : (isTratamientoDatos ? 'Pendiente de generar' : 'Sin archivo')}
                                                   </p>
                                                </div>
                                             </div>
                                          );
                                       })}
                                    </div>
                                 </div>
                              </div>
                           </div>
                     </TabsContent>
                    <TabsContent value="entrevista" className="mt-0 space-y-6">
                           {/* ✅✅✅ NUEVO BLOQUE: Asignación cargo y cliente (JUSTO AQUÍ, debajo del historial) */}
                           <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Para realizar la entrevista, primero debe asignar y guardar el cargo del aspirante.</div>
                           <summary id="seleccion-asignacion-cargo-cliente" className="cursor-pointer select-none list-none px-4 py-3 flex items-center justify-between">
                              <span className="font-semibold text-gray-800">
                                 Asignación cargo y cliente
                              </span>

                              {/* <span className="text-xs text-gray-500">Clic para desplegar</span> */}
                           </summary>

                           <div className="px-4 pb-4 pt-2">
                              <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1.4fr] gap-6 items-start">

                                 {/* CARGO */}
                                 <div className="space-y-2 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                       <Label>Cargo</Label>
                                    </div>

                                    <Select
                                       disabled={!puedeModificarAsignacionDesdeSeleccion}
                                       value={
                                          formData?.asignacionCargo?.IdCargo
                                             ? String(formData.asignacionCargo.IdCargo)
                                             : ''
                                       }
                                       onValueChange={(v) => {
                                          setFormData((prev) => ({
                                             ...prev,
                                             asignacionCargo: {
                                                ...prev.asignacionCargo,
                                                IdCargo: parseInt(v, 10),
                                             },
                                          }));
                                       }}
                                    >
                                       <SelectTrigger
                                          className="
                                             w-full
                                             min-h-10
                                             h-auto
                                             py-2
                                             items-start
                                             [&>span]:whitespace-normal
                                             [&>span]:break-words
                                             [&>span]:text-left
                                             [&>span]:leading-5
                                          "
                                       >
                                          <SelectValue placeholder="Seleccionar..." />
                                       </SelectTrigger>

                                       <SelectContent className="max-h-60 overflow-y-auto">
                                          {listaCargo.length > 0 ? (
                                             listaCargo.map((item) => (
                                                <SelectItem
                                                   key={item.IdCargo}
                                                   value={String(item.IdCargo)}
                                                   className="
                                                      whitespace-normal
                                                      break-words
                                                      leading-5
                                                      py-2
                                                   "
                                                >
                                                   {item.NombreCargo}
                                                </SelectItem>
                                             ))
                                          ) : (
                                             <div className="px-3 py-2 text-sm text-gray-500">
                                                Sin opciones
                                             </div>
                                          )}
                                       </SelectContent>
                                    </Select>
                                 </div>

                                 {/* SALARIO */}
                                 <div className="space-y-2 min-w-0">
                                    <Label>Salario</Label>

                                    <Input
                                       disabled={!puedeModificarAsignacionDesdeSeleccion}
                                       value={formData?.asignacionCargo?.Salario || ''}
                                       inputMode="numeric"
                                       pattern="[0-9]*"
                                       placeholder="Ej: 1300000"
                                       onChange={(e) => {
                                          const onlyNums = (e.target.value || '')
                                             .replace(/\D/g, '')
                                             .slice(0, 7);

                                          handleInputChange(
                                             'asignacionCargo',
                                             'Salario',
                                             onlyNums
                                          );
                                       }}
                                    />
                                 </div>

                                 {/* CLIENTE */}
                                 <div className="space-y-2 min-w-0">
                                    <div className="flex min-h-7 items-center justify-between gap-2">
                                       <Label>Cliente</Label>
                                       {MOSTRAR_CREAR_CLIENTE_EN_SELECCION && (
                                          <Button
                                             type="button"
                                             variant="ghost"
                                             size="sm"
                                             className="h-7 px-2 text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50"
                                             onClick={() => {
                                                setNuevoClienteNombre('');
                                                setCrearClienteOpen(true);
                                             }}
                                          >
                                             <Plus className="h-4 w-4 mr-1" />
                                             Crear cliente
                                          </Button>
                                       )}
                                    </div>

                                    <Select
                                       disabled={!puedeModificarAsignacionDesdeSeleccion}
                                       value={
                                          formData?.asignacionCargo?.IdCliente
                                             ? String(formData.asignacionCargo.IdCliente)
                                             : ''
                                       }
                                       onValueChange={(v) => {
                                          setFormData((prev) => ({
                                             ...prev,
                                             asignacionCargo: {
                                                ...prev.asignacionCargo,
                                                IdCliente: parseInt(v, 10),
                                             },
                                          }));
                                       }}
                                       onOpenChange={(open) => {
                                          if (!open) {
                                             setClienteQuery('');
                                          }
                                       }}
                                    >
                                       <SelectTrigger
                                          className="
                                             w-full
                                             min-h-10
                                             h-auto
                                             py-2
                                             items-start
                                             bg-white
                                             border-gray-200
                                             [&>span]:whitespace-normal
                                             [&>span]:break-words
                                             [&>span]:text-left
                                             [&>span]:leading-5
                                          "
                                       >
                                          <SelectValue placeholder="Seleccionar cliente" />
                                       </SelectTrigger>

                                       <SelectContent className="max-h-72 overflow-y-auto">
                                          <div className="sticky top-0 z-10 bg-popover p-2 border-b">
                                             <Input
                                                value={clienteQuery}
                                                onChange={(e) => setClienteQuery(e.target.value)}
                                                placeholder="Buscar cliente..."
                                                className="h-9"
                                             />
                                          </div>

                                          {clientesFiltrados.length > 0 ? (
                                             clientesFiltrados.map((c) => (
                                                <SelectItem
                                                   key={c.id}
                                                   value={String(c.id)}
                                                   className="
                                                      whitespace-normal
                                                      break-words
                                                      leading-5
                                                      py-2
                                                   "
                                                >
                                                   {c.name}
                                                </SelectItem>
                                             ))
                                          ) : (
                                             <div className="px-3 py-2 text-sm text-muted-foreground">
                                                Sin resultados
                                             </div>
                                          )}
                                       </SelectContent>
                                    </Select>
                                 </div>

                                 {/* BOTÓN GUARDAR: solo disponible en estados manipulables por Selección */}
                                 {puedeModificarAsignacionDesdeSeleccion && (
                                    <Button
                                       type="button"
                                       size="sm"
                                       className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white"
                                       onClick={handleGuardarAsignacionCargoCliente}
                                    >
                                       Guardar
                                    </Button>
                                 )}
                              </div>
                           </div>


                           {/* </details> */}

                           {isOpen && (
                              <AsignacionPerfilZona
                                 key={aspirante?.IdRegistroPersonal ?? aspirante?.idRegistroPersonal ?? aspirante?.id}
                                 idRegistroPersonal={aspirante?.IdRegistroPersonal ?? aspirante?.idRegistroPersonal ?? aspirante?.id}
                                 puedeModificar={puedeModificarAsignacionDesdeSeleccion}
                              />
                           )}

                       <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                         {/* 8. Entrevista */}
                           <TabsContent value="entrevista" className="mt-0 space-y-6">
                           <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                              <h3 className="text-lg font-bold text-gray-800 mb-6 border-b pb-2">
                                 Gestión de Entrevista
                              </h3>

                              {/* Fila 1: Botón Registrar Información Entrevista */}
                              {!(formData?.entrevistas && formData.entrevistas.length > 0) && (
                                <div className="mb-6 flex justify-center">
                                   <Button
                                   onClick={handleAddEntrevista}
                                   className="w-full md:w-auto bg-white text-emerald-600 border border-emerald-600 hover:bg-emerald-50 shadow-sm"
                                   >
                                   <Plus className="w-4 h-4 mr-2" />
                                   Registrar Información de Entrevista
                                   </Button>
                                </div>
                              )}

                              {/* Fila 3: Historial de Entrevistas */}
                              <div className="mb-6">
                                 <h4 className="font-medium text-gray-700 mb-3">HISTORIAL DE ENTREVISTAS</h4>

                                 <div className="border rounded-lg overflow-hidden">
                                 <Table>
                                    <TableHeader>
                                       <TableRow className="bg-gray-50">
                                       <TableHead>ÚLTIMO GUARDADO (COLOMBIA)</TableHead>
                                       <TableHead>CONCEPTO SELECCIÓN</TableHead>
                                       <TableHead>ENTREVISTADOR</TableHead>
                                       <TableHead className="text-right">ACCIONES</TableHead>
                                       </TableRow>
                                    </TableHeader>

                                    <TableBody>
                                       {formData?.entrevistas && formData.entrevistas.length > 0 ? (
                                       formData.entrevistas.map((ent, idx) => (
                                          <TableRow key={idx}>
                                             <TableCell className="text-sm whitespace-nowrap">{formatearFechaEntrevistaColombia(fechaUltimoGuardadoEntrevista(ent))}</TableCell>
                                             <TableCell>
                                             <span
                                                className={cn(
                                                   "px-2 py-1 rounded-full text-xs font-semibold",
                                                    ent.ConceptoFinalSeleccion === "Aprobado"
                                                   ? "bg-green-100 text-green-700"
                                                   : ent.ConceptoFinalSeleccion === "Rechazado"
                                                   ? "bg-red-100 text-red-700"
                                                   : "bg-yellow-100 text-yellow-700"
                                                )}
                                             >
                                                {ent.ConceptoFinalSeleccion}
                                             </span>
                                             </TableCell>

                                             <TableCell>{ent.EntrevistadorPor}</TableCell>

                                             <TableCell className="text-right">
                                             <div className="flex justify-end gap-2">
                                                <Button
                                                   size="icon"
                                                   variant="ghost"
                                                   className="h-8 w-8"
                                                   onClick={() => handleEditEntrevista(ent, idx)}
                                                >
                                                   <Eye className="w-4 h-4 text-blue-500" />
                                                </Button>

                                                <Button
                                                   size="icon"
                                                   variant="ghost"
                                                   className="h-8 w-8"
                                                   onClick={() => handleRemoveEntrevista(idx)}
                                                >
                                                   <Trash2 className="w-4 h-4 text-red-500" />
                                                </Button>
                                             </div>
                                             </TableCell>
                                          </TableRow>
                                       ))
                                       ) : (
                                       <TableRow>
                                          <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                                             NO SE HAN REGISTRADO ENTREVISTAS AÚN.
                                          </TableCell>
                                       </TableRow>
                                       )}
                                    </TableBody>
                                 </Table>
                                 </div>
                              </div>
                              <Button
                                 type="button"
                                 size="sm"
                                 className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white"
                                 onClick={() => {
                                 console.log('CLICK BOTON DESCARGAR ENTREVISTA');
                                 handleDescargarEntrevista();
                                 }}
                                 style={{ marginTop: '1rem' }}
                              >
                                 Descargar entrevista
                              </Button>
                           </div>
                           </TabsContent>

                           {/* CONTENEDOR: Estado del proceso general y motivo de cierre */}
                           {puedeModificarEstadoDesdeSeleccion && (
                           <div className="mb-6 p-4 rounded-xl border border-emerald-200 flex flex-col gap-4" style={{ marginTop: '20px' }}>
                              <div>
                                 <Label className="mb-2">Estado del Proceso General</Label>
                                 <Select value={formData.estadoProceso} onValueChange={(v) => handleInputChange('root', 'estadoProceso', v)}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar motivo" /></SelectTrigger>
                                    <SelectContent>
                                       <SelectItem value={18}>Nuevo</SelectItem>
                                       <SelectItem value={19}>Entrevista</SelectItem>
                                       <SelectItem value={20}>Entrevista Jefe Inmediato</SelectItem>
                                       <SelectItem value={21}>Exámenes</SelectItem>
                                       <SelectItem value={22}>Seguridad</SelectItem>
                                       <SelectItem value={24}>Avanza a Contratación</SelectItem>
                                       <SelectItem value={26}>Referenciación</SelectItem>
                                       <SelectItem value={27}>Desiste del Proceso</SelectItem>
                                       <SelectItem value={28}>Rechazado</SelectItem>
                                       <SelectItem value={34}>Pendiente de Contratación</SelectItem>
                                    </SelectContent>
                                 </Select>
                              </div>
                              {formData.estadoProceso?.toString() === '28' && (
                                 rechazoContratacion.esRechazoContratacion ? (
                                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
                                       <Label className="text-amber-900">
                                          Rechazo registrado por Contratación
                                       </Label>
                                       <p className="mt-2 text-sm font-semibold text-gray-700">
                                          Observación
                                       </p>
                                       <div className="mt-1 min-h-[72px] whitespace-pre-wrap rounded-lg border border-amber-200 bg-white p-3 text-sm text-gray-800">
                                          {rechazoContratacion.observacion || 'Sin observación registrada.'}
                                       </div>
                                       {(rechazoContratacion.usuario || rechazoContratacion.fecha) && (
                                          <p className="mt-2 text-xs text-gray-500">
                                             {rechazoContratacion.usuario
                                                ? `Registrado por: ${rechazoContratacion.usuario}`
                                                : ''}
                                             {rechazoContratacion.usuario && rechazoContratacion.fecha
                                                ? ' · '
                                                : ''}
                                             {rechazoContratacion.fecha
                                                ? `Fecha: ${new Date(rechazoContratacion.fecha).toLocaleString('es-CO')}`
                                                : ''}
                                          </p>
                                       )}
                                    </div>
                                 ) : (
                                    <div className="flex flex-col gap-4">
                                       <div>
                                          <Label className="mb-2">Motivo (Cierre)</Label>
                                          <Select
                                             value={tipoMotivoCierre}
                                             onValueChange={(v) => {
                                                setTipoMotivoCierre(v);

                                                if (v === 'OTRO') {
                                                   setMotivoCierreOtro('');
                                                   handleInputChange('entrevista', 'motivo', '');
                                                   return;
                                                }

                                                setMotivoCierreOtro('');
                                                handleInputChange('entrevista', 'motivo', v);
                                             }}
                                          >
                                             <SelectTrigger>
                                                <SelectValue placeholder="Seleccionar motivo" />
                                             </SelectTrigger>
                                             <SelectContent>
                                                <SelectItem value="Desiste del Proceso">DESISTE DEL PROCESO</SelectItem>
                                                <SelectItem value="No Cumple Perfil">NO CUMPLE PERFIL</SelectItem>
                                                <SelectItem value="No asiste a Examenes Medicos">NO ASISTE A EXAMENES MEDICOS</SelectItem>
                                                <SelectItem value="Exámenes No Aptos">EXÁMENES NO APTOS</SelectItem>
                                                <SelectItem value="Documentación Incompleta">DOCUMENTACIÓN INCOMPLETA</SelectItem>
                                                <SelectItem value="Estudio de Seguridad">ESTUDIO DE SEGURIDAD</SelectItem>
                                                <SelectItem value="Reintegro No Aprobado">REINTEGRO NO APROBADO</SelectItem>
                                                <SelectItem value="No asiste a Contratación">NO ASISTE A CONTRATACIÓN</SelectItem>
                                                <SelectItem value="No supera prueba física">NO SUPERA PRUEBA FÍSICA</SelectItem>
                                                <SelectItem value="OTRO">OTRO</SelectItem>
                                             </SelectContent>
                                          </Select>
                                       </div>

                                       {tipoMotivoCierre === 'OTRO' && (
                                          <div>
                                             <Label className="mb-2">Especifique el motivo</Label>
                                             <Textarea
                                                value={motivoCierreOtro}
                                                onChange={(e) => {
                                                   const valor = e.target.value;
                                                   setMotivoCierreOtro(valor);
                                                   handleInputChange('entrevista', 'motivo', valor);
                                                }}
                                                placeholder="Escriba el motivo del rechazo"
                                                maxLength={500}
                                             />
                                          </div>
                                       )}
                                    </div>
                                 )
                              )}
                              <div className="flex justify-end">
                                 <Button type="button" className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={handleActualizarEstadoProceso}>
                                    Actualizar Estado Proceso
                                 </Button>
                              </div>
                           </div>
                           )}
                       </div>
                    </TabsContent>
                 </div>
              </div>
           </Tabs>
        </div>
      </DialogContent>
    </Dialog>


    <Dialog open={Boolean(alertaContexto)} onOpenChange={(open) => { if (!open) setAlertaContexto(null); }}>
      <DialogContent className="max-w-md rounded-2xl border-2 p-7 shadow-2xl" style={{ backgroundColor: '#ffffff', color: '#111827', zIndex: 10000, borderColor: alertaContexto?.exito ? '#059669' : '#fecaca' }}>
        <DialogHeader>
          {alertaContexto?.asignacion && (
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100">
              <AlertCircle className="h-8 w-8 text-amber-700" />
            </div>
          )}
          <DialogTitle className={alertaContexto?.exito ? 'text-xl font-bold text-emerald-700' : 'text-xl font-bold text-red-700'}>{alertaContexto?.titulo}</DialogTitle>
          <DialogDescription className="pt-3 text-base text-slate-800">{alertaContexto?.mensaje}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => { if (!alertaContexto?.exito) { setActiveTab(alertaContexto?.tab || 'familiar'); if (alertaContexto?.campo) setCampoPersonalPendiente(alertaContexto.campo); if (alertaContexto?.asignacion) requestAnimationFrame(() => document.getElementById('seleccion-asignacion-cargo-cliente')?.scrollIntoView({ block: 'start', behavior: 'smooth' })); } setAlertaContexto(null); }}>{alertaContexto?.exito ? 'Aceptar' : alertaContexto?.asignacion ? 'Ir a asignación de cargo y cliente' : alertaContexto?.tab === 'personal' ? 'Ir a Datos Personales' : alertaContexto?.tab === 'formacion' ? 'Ir a Formación y Educación' : alertaContexto?.tab === 'referencias' ? 'Ir a Referencias' : alertaContexto?.tab === 'entrevista' ? 'Ir a Entrevista' : 'Ir a Núcleo Familiar'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={alertaEntrevistaObligatoria} onOpenChange={setAlertaEntrevistaObligatoria}>
      <DialogContent className="max-w-lg rounded-2xl border-2 border-red-200 p-7 shadow-2xl" style={{ backgroundColor: "#ffffff", color: "#111827", opacity: 1 }}>
        <DialogHeader>
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <DialogTitle className="text-xl font-bold" style={{ color: "#b91c1c" }}>No es posible avanzar a Contratación</DialogTitle>
          <DialogDescription className="pt-3 text-base font-medium leading-7" style={{ color: "#1f2937", opacity: 1 }}>
            Este aspirante aún no tiene una entrevista registrada para su proceso actual.
            Realice y guarde la entrevista antes de avanzar al estado 24 — Avanza a Contratación.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" onClick={() => setAlertaEntrevistaObligatoria(false)} className="bg-emerald-600 font-semibold text-white hover:bg-emerald-700" style={{ color: "#ffffff" }}>Entendido</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={alertaReferenciacionObligatoria} onOpenChange={setAlertaReferenciacionObligatoria}>
      <DialogContent className="max-w-lg rounded-2xl border-2 border-red-200 p-7 shadow-2xl" style={{ backgroundColor: "#ffffff", color: "#111827", opacity: 1 }}>
        <DialogHeader>
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <DialogTitle className="text-xl font-bold" style={{ color: "#b91c1c" }}>No es posible avanzar a Contratación</DialogTitle>
          <DialogDescription className="pt-3 text-base font-medium leading-7" style={{ color: "#1f2937", opacity: 1 }}>
            Este aspirante aún no tiene adjunta la confirmación de referencias laborales en los documentos de Seguridad de Selección para su proceso actual.
            Realice y guarde la referenciación antes de avanzar al estado 24 — Avanza a Contratación.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" onClick={() => setAlertaReferenciacionObligatoria(false)} className="bg-emerald-600 font-semibold text-white hover:bg-emerald-700" style={{ color: "#ffffff" }}>Entendido</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Modal Crear Cliente */}
    <Dialog
      open={crearClienteOpen}
      onOpenChange={(open) => {
        if (creandoCliente) return;
        setCrearClienteOpen(open);
        if (!open) setNuevoClienteNombre('');
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Crear cliente</DialogTitle>
          <DialogDescription>
            Registre el nombre del nuevo cliente. Al crearlo quedará seleccionado automáticamente.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <Label htmlFor="nuevo-cliente-nombre">Nombre del cliente</Label>
          <Input
            id="nuevo-cliente-nombre"
            value={nuevoClienteNombre}
            onChange={(e) => setNuevoClienteNombre(e.target.value)}
            placeholder="Ej: Nombre del cliente - servicio"
            maxLength={250}
            disabled={creandoCliente}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !creandoCliente) {
                e.preventDefault();
                handleCrearCliente();
              }
            }}
          />
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={creandoCliente} onClick={() => { setCrearClienteOpen(false); setNuevoClienteNombre(''); }}>
            Cancelar
          </Button>
          <Button type="button" className="bg-emerald-600 text-white hover:bg-emerald-700" disabled={creandoCliente || !nuevoClienteNombre.trim()} onClick={handleCrearCliente}>
            {creandoCliente ? 'Creando...' : 'Crear cliente'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={documentosSeguridadFaltantes.length > 0} onOpenChange={(open) => {if (!open) setDocumentosSeguridadFaltantes([]);}}>
      <DialogContent className="max-w-lg rounded-2xl border-2 border-red-200 p-7 shadow-2xl" style={{backgroundColor:'#ffffff', color:'#111827'}}>
        <DialogHeader>
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-100"><AlertCircle className="h-8 w-8 text-red-600" /></div>
          <DialogTitle className="text-xl font-bold" style={{color:'#b91c1c'}}>No es posible avanzar a Contratación</DialogTitle>
          <DialogDescription className="pt-3 text-base font-medium leading-7" style={{color:'#1f2937'}}>
            Este aspirante tiene documentos obligatorios pendientes en Seguridad de Selección. Adjunte los siguientes documentos antes de avanzar al estado 24:
          </DialogDescription>
        </DialogHeader>
        <ul className="list-disc pl-6 text-sm text-gray-800 max-h-52 overflow-y-auto">
          {documentosSeguridadFaltantes.map((nombre, i) => <li key={i}>{nombre}</li>)}
        </ul>
        <DialogFooter><Button type="button" onClick={() => setDocumentosSeguridadFaltantes([])} className="bg-emerald-600 text-white hover:bg-emerald-700">Entendido</Button></DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Modal Observaciones - Experiencia Laboral */}
    <Dialog open={obsRefLabOpen} onOpenChange={setObsRefLabOpen}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Observaciones - Experiencia Laboral</DialogTitle>
          <DialogDescription>
            Notas internas de selección (independientes de la validación).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label>Observaciones</Label>
          <Textarea
            value={obsRefLabText}
            onChange={(e) => setObsRefLabText(e.target.value)}
            placeholder="Escribe acá las observaciones..."
          />
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setObsRefLabOpen(false)}>
            Cancelar
          </Button>
          <Button
            onClick={async () => {
               if (selectedRefLabIdx === null || selectedRefLabIdx === undefined) return;
                  setFormData(prev => {
                     const next = [...(prev.referenciasLaborales || [])];
                     const current = next[selectedRefLabIdx] || {};
                     next[selectedRefLabIdx] = {
                        ...current,
                        observacionesInternas: obsRefLabText,
                        fechaObservacion: new Date().toISOString().split('T')[0],
                     };
                     return { ...prev, referenciasLaborales: next };
                  });
                  await handelObservacionesExperienciaLaboral();
                  setObsRefLabOpen(false);
                  setSelectedRefLabIdx(null);
               }}
            >
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Nested Entrevista Modal */}
    <EntrevistaModal 
        isOpen={entrevistaModalOpen} 
        onClose={() => setEntrevistaModalOpen(false)} 
        onSave={handleSaveEntrevista} 
        aspirante={{ ...formData, ContextoAcademicoSeleccion: academico.guardado, ContextoLaboralSeleccion: laboral.guardado, IdVinculacionLaboral: academico.ciclo ?? null }}
        idEmpresaContratante={empresaContratanteActual?.IdEmpresaContratante ?? formData?.IdEmpresaContratante}
        existingData={selectedEntrevista}
    />
    </>
  );
};
export default AspiranteDetailModal;