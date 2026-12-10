import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ProcesosDisciplinariosView from "@/pages/ProcesosDisciplinariosView";
import IndicadoresProcesosDisciplinariosView from "@/pages/IndicadoresProcesosDisciplinariosView";
import AgendaDisciplinariaView from "@/pages/AgendaDisciplinariaView";
import AgendaGeneralRRLLView from "@/components/AgendaGeneralRRLLView";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/* =========================================================
   ✅ LISTA REAL DE CLIENTES (pegada en el mismo archivo)
========================================================= */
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
   { id: 26, name: "Caja De Compensación Familiar Cafam S Ak 68 64 45 Piscinas" },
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
   { id: 109, name: "Conjunto Residencial Austro P H S Cr 68 D 19 A 37 Aseo" },
   { id: 110, name: "Conjunto Residencial Austro P H S Cr 68 D 19 A 37 Mantenimiento General" },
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
   { id: 172, name: "Guala S Cl 17 42-75 Aseo" },
   { id: 173, name: "Infinity Brows Studio SAS S CL 24 B 75 18 Cafeteria" },
   { id: 174, name: "Laboratorio Medico Echavarria SAS S Cr 44 20 a 05 Mantenimiento General" },
   { id: 175, name: "Laboratorios Smart S A S S Cl 19 # 69 - 05 Recreacion" },
   { id: 176, name: "Laboratorios Smart S A S S Cl 19 # 69 - 05 Salud" },
   { id: 177, name: "Lemco Hotel Salvio Aseo" },
   { id: 178, name: "Licencias Online S Cl 98 22-64 Aseo" },
   { id: 179, name: "Loscobos Medical Center S.A.S AK 9 131 A 40 Limpieza de vidrios" },
   { id: 180, name: "Madiautos SAS S Morato Av Cr 70 96  05 Aseo" },
   { id: 181, name: "Madiautos SAS S Niza 1 Cl 127 70g 75 Aseo" },
   { id: 182, name: "Madiautos SAS S Taller Hyundai Cr 69c  99 19 /12 Aseo" },
   { id: 183, name: "Mantener Ingenieria S Cl 25 32-22 Mantener Dirección Comercial" },
   { id: 184, name: "Mantener Ingenieria S Cl 25 32-22 Mantener Gerencia" },
   { id: 185, name: "Mantener Ingenieria S Cl 25 32-22 Mantener M/miento - Infraestructura" },
   { id: 186, name: "Mariano Moreno S Av Cl 127 7a-47 Aseo" },
   { id: 187, name: "Mariano Moreno S Cl 71 Aseo" },
   { id: 188, name: "Mariano Moreno S Cl 71 Supernumerarios" },
   { id: 189, name: "Mariano Moreno S Modelia Aseo" },
   { id: 190, name: "Medicina Nuclear S Cr 20 62-09  Salud" },
   { id: 191, name: "MEDIPORT SAS S Cr 45 100 34 P6 Salud" },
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
];

/* =========================================================
   ✅ MOTIVOS -> ID (NECESARIO para PUT IdMotivoRetiro)
========================================================= */
const MOTIVO_ID_MAP = {
  "RETIRO VOLUNTARIO": 1,
  "TERMINACIÓN DE CONTRATO CON JUSTA CAUSA/ABANDONO DE CARGO": 2,
  "TERMINACIÓN DE CONTRATO SIN JUSTA CAUSA": 3,
  "TERMINACIÓN DE CONTRATO CON JUSTA CAUSA": 4,
  "TERMINACIÓN DE CONTRATO PERIODO DE PRUEBA": 5,
  "TERMINACIÓN DE CONTRATO OBRA LABOR": 6,
  "TERMINACIÓN DE CONTRATO DE APRENDIZAJE": 7,
  "MUERTE DEL COLABORADOR": 8,
  "MUTUO ACUERDO": 9,
  "NUNCA INGRESÓ": 10,
  "ACUERDO TRANSACCIONAL": 11,
};

const MOTIVO_NAME_BY_ID = {
  1: "RETIRO VOLUNTARIO",
  2: "TERMINACIÓN DE CONTRATO CON JUSTA CAUSA/ABANDONO DE CARGO",
  3: "TERMINACIÓN DE CONTRATO SIN JUSTA CAUSA",
  4: "TERMINACIÓN DE CONTRATO CON JUSTA CAUSA",
  5: "TERMINACIÓN DE CONTRATO PERIODO DE PRUEBA",
  6: "TERMINACIÓN DE CONTRATO OBRA LABOR",
  7: "TERMINACIÓN DE CONTRATO DE APRENDIZAJE",
  8: "MUERTE DEL COLABORADOR",
  9: "MUTUO ACUERDO",
  10: "NUNCA INGRESÓ",
  11: "ACUERDO TRANSACCIONAL",
};

/* =========================================================
   ✅ TIPIFICACIONES (PENDIENTE)
========================================================= */
const TIPIFICACIONES_RETIRO = [
  { id: 1, label: "ABANDONO" },
  { id: 2, label: "FALLECIMIENTO" },
  { id: 3, label: "FINALIZACIÓN DE CONTRATO APRENDIZAJE" },
  { id: 4, label: "JORNADAS LABORALES EXTENSAS" },
  { id: 5, label: "MALA RELACIÓN ENTRE COMPAÑEROS" },
  { id: 6, label: "MANEJO DE PROCEDIMIENTOS COMPLEJOS" },
  { id: 7, label: "MEJOR OFERTA LABORAL" },
  { id: 8, label: "MOTIVOS PERSONALES" },
  { id: 9, label: "MOTIVOS PERSONALES - VIAJES" },
  { id: 10, label: "NO DESCANSO DOMINICAL" },
  { id: 11, label: "NORMAS Y POLÍTICAS ALP" },
  { id: 12, label: "NUNCA INGRESO" },
  { id: 13, label: "PROGRAMACIÓN NO OPORTUNA" },
  { id: 14, label: "SEDE ASIGNADA MUY LEJOS" },
  { id: 15, label: "TERMINACIÓN CONTRATO (JUSTA CAUSA)" },
  { id: 16, label: "TERMINACIÓN DE CONTRATO (PERIODO DE PRUEBA)" },
  { id: 17, label: "TERMINACIÓN DE CONTRATO MUTUO ACUERDO" },
  { id: 18, label: "TERMINACIÓN CONTRATO OBRA LABOR" },
  { id: 19, label: "TRATO DE LA SUPERVISIÓN" },
];


const TIPO_DOCUMENTO_RETIRO = [
  { id: 1, nombre: "CARTA DE RENUNCIA", tipo: "ADJUNTABLE" },
  { id: 2, nombre: "PAZ Y SALVO", tipo: "ADJUNTABLE" },
  { id: 3, nombre: "ACTA DE ENTREGA DE CARNET", tipo: "ADJUNTABLE" },
  { id: 4, nombre: "CARTA DE FINALIZACIÓN DEL CONTRATO", tipo: "GENERADO" },
  { id: 5, nombre: "EDICTO", tipo: "GENERADO" },
  { id: 6, nombre: "DOCUMENTOS BENEFICIARIOS", tipo: "ADJUNTABLE" },
  { id: 7, nombre: "ACTA DE MUTUO ACUERDO", tipo: "GENERADO" },
  { id: 8, nombre: "ACTA O EVIDENCIA DE NO INGRESO", tipo: "ADJUNTABLE" },
  { id: 9, nombre: "OTROS SOPORTES", tipo: "ADJUNTABLE" },
  { id: 10, nombre: "PAQUETE DE RETIRO", tipo: "PAQUETE" },
  { id: 11, nombre: "EVIDENCIA PRIMER LLAMADO", tipo: "ADJUNTABLE" },
  { id: 12, nombre: "EVIDENCIA SEGUNDO LLAMADO", tipo: "ADJUNTABLE" },
  { id: 13, nombre: "PRIMER LLAMADO ABANDONO INASISTENCIA AL CARGO", tipo: "GENERADO" },
  { id: 14, nombre: "SEGUNDO LLAMADO ABANDONO INASISTENCIA AL CARGO", tipo: "GENERADO" },
  {
  id: 19,
  nombre: "EVIDENCIA CARTA FINALIZACIÓN DEL CONTRATO",
  tipo: "ADJUNTABLE",
},
];
/* =========================================================
   ✅ REQUISITOS POR MOTIVO (ESTRUCTURA UNIFICADA)
========================================================= */
const REQUISITOS_POR_MOTIVO = {
  "RETIRO VOLUNTARIO": [
    { label: "PAZ Y SALVO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 2 },
    { label: "CARTA DE RENUNCIA", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 1 },
    { label: "DEVOLUCIÓN CARNET", tipo: "SI/NO" },
    {
      label: "ACTA CARNET",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 3,
      showIf: { label: "DEVOLUCIÓN CARNET", equals: "NO" },
    },
    { label: "PAQUETE DE RETIRO", tipo: "PAQUETE", idTipoDocumentoRetiro: 10 },
    { label: "OBSERVACIONES", tipo: "ESCRIBIR" },
  ],

  "TERMINACIÓN DE CONTRATO CON JUSTA CAUSA/ABANDONO DE CARGO": [
   { label: "PAZ Y SALVO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 2 },
    {
      label: "PRIMER LLAMADO ABANDONO INASISTENCIA AL CARGO",
      tipo: "GENERADO",
      idTipoDocumentoRetiro: 13,
    },
    {
      label: "SEGUNDO LLAMADO ABANDONO INASISTENCIA AL CARGO",
      tipo: "GENERADO",
      idTipoDocumentoRetiro: 14,
    },
    {
      label: "CARTA DE FINALIZACIÓN DEL CONTRATO",
      tipo: "GENERADO",
      idTipoDocumentoRetiro: 4,
    },
    {
      label: "EVIDENCIA PRIMER LLAMADO",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 11,
    },
    {
      label: "EVIDENCIA SEGUNDO LLAMADO",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 12,
    },
    {
      label: "EVIDENCIA CARTA FINALIZACIÓN DEL CONTRATO",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 19,
    },
    { label: "PAQUETE DE RETIRO", tipo: "PAQUETE", idTipoDocumentoRetiro: 10 },
    { label: "OBSERVACIONES", tipo: "ESCRIBIR" },
  ],

  "TERMINACIÓN DE CONTRATO CON JUSTA CAUSA": [
   { label: "PAZ Y SALVO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 2 },
    {
      label: "CARTA DE FINALIZACIÓN DEL CONTRATO",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 4,
    },
    { label: "DEVOLUCIÓN CARNET", tipo: "SI/NO" },
    {
      label: "ACTA CARNET",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 3,
      showIf: { label: "DEVOLUCIÓN CARNET", equals: "NO" },
    },
    { label: "PAQUETE DE RETIRO", tipo: "PAQUETE", idTipoDocumentoRetiro: 10 },
    { label: "OBSERVACIONES", tipo: "ESCRIBIR" },
  ],

  "TERMINACIÓN DE CONTRATO SIN JUSTA CAUSA": [
    { label: "PAZ Y SALVO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 2 },
    {
      label: "CARTA DE FINALIZACIÓN DEL CONTRATO",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 4,
    },
    { label: "DEVOLUCIÓN CARNET", tipo: "SI/NO" },
    {
      label: "ACTA CARNET",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 3,
      showIf: { label: "DEVOLUCIÓN CARNET", equals: "NO" },
    },
    { label: "PAQUETE DE RETIRO", tipo: "PAQUETE", idTipoDocumentoRetiro: 10 },
    { label: "OBSERVACIONES", tipo: "ESCRIBIR" },
  ],

  "TERMINACIÓN DE CONTRATO PERIODO DE PRUEBA": [
    { label: "PAZ Y SALVO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 2 },
    {
      label: "CARTA DE FINALIZACIÓN DEL CONTRATO",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 4,
    },
    { label: "DEVOLUCIÓN CARNET", tipo: "SI/NO" },
    {
      label: "ACTA CARNET",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 3,
      showIf: { label: "DEVOLUCIÓN CARNET", equals: "NO" },
    },
    { label: "PAQUETE DE RETIRO", tipo: "PAQUETE", idTipoDocumentoRetiro: 10 },
    { label: "OBSERVACIONES", tipo: "ESCRIBIR" },
  ],

  "TERMINACIÓN DE CONTRATO OBRA LABOR": [
   { label: "PAZ Y SALVO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 2 },
    {
      label: "CARTA DE FINALIZACIÓN DEL CONTRATO",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 4,
    },
    { label: "DEVOLUCIÓN CARNET", tipo: "SI/NO" },
    {
      label: "ACTA CARNET",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 3,
      showIf: { label: "DEVOLUCIÓN CARNET", equals: "NO" },
    },
    { label: "PAQUETE DE RETIRO", tipo: "PAQUETE", idTipoDocumentoRetiro: 10 },
    { label: "OBSERVACIONES", tipo: "ESCRIBIR" },
  ],

  "TERMINACIÓN DE CONTRATO DE APRENDIZAJE": [
    { label: "PAZ Y SALVO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 2 },
    {
      label: "CARTA DE FINALIZACIÓN DEL CONTRATO",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 4,
    },
    { label: "DEVOLUCIÓN CARNET", tipo: "SI/NO" },
    {
      label: "ACTA CARNET",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 3,
      showIf: { label: "DEVOLUCIÓN CARNET", equals: "NO" },
    },
    { label: "PAQUETE DE RETIRO", tipo: "PAQUETE", idTipoDocumentoRetiro: 10 },
    { label: "OBSERVACIONES", tipo: "ESCRIBIR" },
  ],

  "MUERTE DEL COLABORADOR": [
    { label: "PAZ Y SALVO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 2 },
    { label: "EDICTO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 5 },
    {
      label: "DOCUMENTOS BENEFICIARIOS",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 6,
    },
    { label: "PAQUETE DE RETIRO", tipo: "PAQUETE", idTipoDocumentoRetiro: 10 },
  ],

  "MUTUO ACUERDO": [
   { label: "PAZ Y SALVO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 2 },
    {
      label: "ACTA DE MUTUO ACUERDO",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 7,
    },
    { label: "DEVOLUCIÓN CARNET", tipo: "SI/NO" },
    {
      label: "ACTA CARNET",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 3,
      showIf: { label: "DEVOLUCIÓN CARNET", equals: "NO" },
    },
    { label: "PAQUETE DE RETIRO", tipo: "PAQUETE", idTipoDocumentoRetiro: 10 },
    { label: "OBSERVACIONES", tipo: "ESCRIBIR" },
    ],
    "NUNCA INGRESÓ": [
      {
        label: "ACTA O EVIDENCIA DE NO INGRESO",
        tipo: "ADJUNTABLE",
        idTipoDocumentoRetiro: 8,
      },
      { label: "OBSERVACIONES", tipo: "ESCRIBIR" },
    ],


  "ACUERDO TRANSACCIONAL": [
    { label: "PAZ Y SALVO", tipo: "ADJUNTABLE", idTipoDocumentoRetiro: 2 },
    {
      label: "ACTA DE MUTUO ACUERDO",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 7,
    },
    { label: "DEVOLUCIÓN CARNET", tipo: "SI/NO" },
    {
      label: "ACTA CARNET",
      tipo: "ADJUNTABLE",
      idTipoDocumentoRetiro: 3,
      showIf: { label: "DEVOLUCIÓN CARNET", equals: "NO" },
    },
    { label: "PAQUETE DE RETIRO", tipo: "PAQUETE", idTipoDocumentoRetiro: 10 },
    { label: "OBSERVACIONES", tipo: "ESCRIBIR" },
  ],
};
function pretty(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|\s)\S/g, (t) => t.toUpperCase());
}

function keyFromLabel(label) {
  return String(label || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}


const EVIDENCIA_OPERACIONES_LABELS = {
  NOVEDADES_NOMINA: "Documentos de novedades de nómina",
  FORMATO_DESCUENTO_VACUNAS: "Formato descuento de vacunas",
  CARNET_ACCESO: "Foto / documento carnet de acceso",
  LISTADO_HERRAMIENTAS: "Foto listado de herramientas",
  PLANILLA_NOMINA: "Foto planilla de nómina",
};

function getLabelEvidenciaOperaciones(tipoEvidencia) {
  const codigo = String(tipoEvidencia || "").trim().toUpperCase();
  return EVIDENCIA_OPERACIONES_LABELS[codigo] || pretty(codigo.replace(/_/g, " "));
}

function formatFileSize(bytes) {
  const value = Number(bytes || 0);
  if (!Number.isFinite(value) || value <= 0) return "";

  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

/* =========================================================
   ✅ FIX CLAVE: toDateInput (ANTES NO EXISTÍA y rompía la carga)
   Convierte cualquier fecha a formato YYYY-MM-DD para inputs type="date"
========================================================= */
function toDateInput(value) {
  if (!value) return "";

  /*
   * Cuando el backend devuelve una fecha o timestamp ISO, conservamos
   * directamente su fecha calendario original.
   *
   * Ejemplo:
   * 2026-07-22T21:50:24.017-05:00 -> 2026-07-22
   *
   * No usamos toISOString(), porque convierte a UTC y después de las
   * 7:00 p. m. de Colombia puede cambiarla al día siguiente.
   */
  if (typeof value === "string") {
    const valor = value.trim();
    const fechaIso = valor.match(/^(\d{4}-\d{2}-\d{2})(?:[T\s]|$)/);

    if (fechaIso) {
      return fechaIso[1];
    }
  }

  try {
    const fecha = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(fecha.getTime())) {
      return "";
    }

    const partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(fecha);

    const valores = Object.fromEntries(
      partes
        .filter((parte) => parte.type !== "literal")
        .map((parte) => [parte.type, parte.value])
    );

    return `${valores.year}-${valores.month}-${valores.day}`;
  } catch {
    return "";
  }
}

// Fecha calendario de Colombia sin convertir a UTC.
// Evita que después de las 7:00 p. m. se guarde el día siguiente.
function obtenerFechaColombia() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const valores = Object.fromEntries(
    partes
      .filter((parte) => parte.type !== "literal")
      .map((parte) => [parte.type, parte.value])
  );

  return `${valores.year}-${valores.month}-${valores.day}`;
}

// ✅ descarga local del archivo seleccionado (UI)
function downloadLocalFile(file) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name || "archivo";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ✅ ver archivo local en otra pestaña (UI)
function viewLocalFile(file) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  window.open(url, "_blank", "noopener,noreferrer");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function viewBackendAdjunto(apiBase, file) {
  if (!file?.IdRetiroLaboralAdjunto) return;

  const nombreArchivo = String(
    file?.NombreArchivoOriginal ||
    file?.NombreArchivo ||
    ""
  ).toLowerCase();

  const extensionDesdeCampo = String(
    file?.ExtensionArchivo || ""
  ).toLowerCase().trim();

  const extension = extensionDesdeCampo
    ? extensionDesdeCampo.startsWith(".")
      ? extensionDesdeCampo
      : `.${extensionDesdeCampo}`
    : (nombreArchivo.match(/\.[a-z0-9]+$/i)?.[0] || "");

  if ([".xls", ".xlsx"].includes(extension)) {
    throw new Error(
      "Los archivos de Excel se encuentran disponibles únicamente para descarga."
    );
  }

  const res = await fetch(
    `${apiBase}/rrll/adjuntos/${file.IdRetiroLaboralAdjunto}/ver`,
    {
      method: "GET",
    }
  );

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    const mensaje =
      errorData?.detail || "No se pudo abrir el adjunto.";
    throw new Error(mensaje);
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");

  setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 60000);
}

async function downloadBackendAdjunto(apiBase, file) {
  if (!file?.IdRetiroLaboralAdjunto) return;

  const res = await fetch(
    `${apiBase}/rrll/adjuntos/${file.IdRetiroLaboralAdjunto}/descargar`,
    {
      method: "GET",
    }
  );

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    const mensaje =
      errorData?.detail || "No se pudo descargar el adjunto.";
    throw new Error(mensaje);
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = file?.NombreArchivoOriginal || "adjunto.pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();

  window.URL.revokeObjectURL(url);
}

const DocCard = ({
  idx,
  title,
  subtitle,
  file,
  displayFileName,
  actions,
  fileNode,
  children,
}) => (
  <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm sm:p-5">
    <div className="flex items-start justify-between gap-3 flex-wrap">
      <div>
        <p className="text-base font-bold text-slate-900">
          {idx}. {title}
        </p>
        <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
      </div>
      {actions}
    </div>

    <div className="mt-3">
      {file ? (
        <div className="text-xs text-emerald-700">
          <b className="break-words">
            {displayFileName ||
              `Archivo: ${
                file?.NombreArchivoOriginal || file?.name || "archivo"
              }`}
          </b>
        </div>
      ) : (
        <div className="text-xs text-slate-500">Sin archivo</div>
      )}
    </div>

    {fileNode ? <div className="mt-4">{fileNode}</div> : null}
    {children ? <div className="mt-3">{children}</div> : null}
  </div>
);

function getEmpresaContratanteInfo(source = {}) {
  const codigo = String(
    source?.CodigoEmpresa || source?.codigoEmpresa || source?.empresaCodigo || ""
  )
    .trim()
    .toUpperCase();

  const nombreBackend = String(
    source?.NombreEmpresa || source?.nombreEmpresa || source?.empresaNombre || ""
  ).trim();

  if (codigo === "ALP") {
    return {
      codigo: "ALP",
      nombre: nombreBackend || "Aseos La Perfección",
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    };
  }

  if (codigo === "MI") {
    return {
      codigo: "MI",
      nombre: nombreBackend || "Mantener Ingeniería",
      badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
    };
  }

  return {
    codigo: "SIN ASIGNAR",
    nombre: "Sin empresa contratante asignada",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  };
}

export default function RelacionesLaboralesView() {
  const navigate = useNavigate();

  // ✅ lee tu .env (debe ser: http://localhost:8000/api)
  const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
  const API_BASE_ENTREVISTA = API_BASE.replace(/\/api$/, "");

  const [step, setStep] = useState("inicio");
  const [idProcesoAgenda, setIdProcesoAgenda] = useState(null);

  const [solicitudesViernes, setSolicitudesViernes] = useState([]);
  const [loadingSolicitudesViernes, setLoadingSolicitudesViernes] = useState(false);
  const [errorSolicitudesViernes, setErrorSolicitudesViernes] = useState("");
  const [solicitudSeleccionada, setSolicitudSeleccionada] = useState(null);
  const [accionSolicitud, setAccionSolicitud] = useState("");
  const [horarioSolicitud, setHorarioSolicitud] = useState("");
  const [observacionSolicitud, setObservacionSolicitud] = useState("");
  const [procesandoSolicitud, setProcesandoSolicitud] = useState(false);

  const [fechaInicioExcel, setFechaInicioExcel] = useState("");
  const [fechaFinExcel, setFechaFinExcel] = useState("");


  const [retirosDevueltosNomina, setRetirosDevueltosNomina] = useState([]);
  const [loadingDevueltosNomina, setLoadingDevueltosNomina] = useState(false);
  const [errorDevueltosNomina, setErrorDevueltosNomina] = useState("");

  const [bandejaRetirosRRLL, setBandejaRetirosRRLL] = useState({
    abiertos_operaciones: [],
    cerrados_operaciones: [],
  });
  const [consultaHistorica, setConsultaHistorica] = useState(null);
  const [cancelacionConsulta, setCancelacionConsulta] = useState(null);
  const [tabBandejaRetirosRRLL, setTabBandejaRetirosRRLL] = useState("ABIERTOS_OPERACIONES");
  const [busquedaBandejaRetirosRRLL, setBusquedaBandejaRetirosRRLL] = useState("");
  const [paginaBandejaRetirosRRLL, setPaginaBandejaRetirosRRLL] = useState(1);
  const [loadingBandejaRetirosRRLL, setLoadingBandejaRetirosRRLL] = useState(false);
  const [errorBandejaRetirosRRLL, setErrorBandejaRetirosRRLL] = useState("");

  const [
    fechaInicioExcelDisciplinarios,
    setFechaInicioExcelDisciplinarios,
  ] = useState("");

  const [
    fechaFinExcelDisciplinarios,
    setFechaFinExcelDisciplinarios,
  ] = useState("");


  // ✅ filtros
  const [filtroTipoDocumento, setFiltroTipoDocumento] = useState("CC");
  const [filtroDocumento, setFiltroDocumento] = useState("");
  const [resultadosBusqueda, setResultadosBusqueda] = useState([]);

  // ✅ estados UX
  const [loadingBuscar, setLoadingBuscar] = useState(false);
  const [errorBuscar, setErrorBuscar] = useState("");

    // ✅ QR GENERAL - entrevista retiro
  const [numeroIdentificacionQr, setNumeroIdentificacionQr] = useState("");
  const [nombreTrabajadorQr, setNombreTrabajadorQr] = useState("");
  const [idRegistroPersonalQr, setIdRegistroPersonalQr] = useState(null);
  const [idRetiroLaboralQr, setIdRetiroLaboralQr] = useState(null);
  const [mensajeValidacionQr, setMensajeValidacionQr] = useState("");
  const [validadoQr, setValidadoQr] = useState(false);
  const [loadingValidacionQr, setLoadingValidacionQr] = useState(false);
  const [loadingGuardarQr, setLoadingGuardarQr] = useState(false);
  // ✅ NUEVO (solo UX del botón actualizar)
  const [loadingActualizar, setLoadingActualizar] = useState(false);
  const [msgActualizar, setMsgActualizar] = useState("");

  const validarIdentificacionEntrevistaQr = async () => {
    try {
      setLoadingValidacionQr(true);
      setMensajeValidacionQr("");
      setValidadoQr(false);
      setNombreTrabajadorQr("");
      setIdRegistroPersonalQr(null);
      setIdRetiroLaboralQr(null);

      const numero = (numeroIdentificacionQr || "").trim();

      if (!numero) {
        setMensajeValidacionQr("Debe ingresar el número de identificación.");
        return;
      }

      const res = await fetch(
        `${API_BASE_ENTREVISTA}/entrevista-retiro/validar-identificacion`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            numero_identificacion: numero,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data?.detail ||
            data?.message ||
            "No se pudo validar la identificación."
        );
      }

      const info = data?.data || {};

      setNombreTrabajadorQr(info?.NombreCompleto || "");
      setIdRegistroPersonalQr(info?.IdRegistroPersonal || null);
      setIdRetiroLaboralQr(info?.IdRetiroLaboral || null);
      setValidadoQr(true);
      setMensajeValidacionQr(
        "Identificación validada correctamente. Verifique que el nombre corresponda a sus datos antes de continuar."
      );
    } catch (error) {
      setValidadoQr(false);
      setNombreTrabajadorQr("");
      setIdRegistroPersonalQr(null);
      setIdRetiroLaboralQr(null);
      setMensajeValidacionQr(
        error?.message || "Error al validar la identificación."
      );
    } finally {
      setLoadingValidacionQr(false);
    }
  };

  const [form, setForm] = useState({
  // ids para luego POST/PUT retiro
  idRegistroPersonal: null,
  idCliente: null,

  // ✅ NUEVO: para poder hacer PUT
  idRetiroLaboral: null,
  idMotivoRetiro: null,
  idVinculacionLaboral: null,
  idEmpresaContratante: null,
  codigoEmpresa: "",
  nombreEmpresa: "",
  logoEmpresa: "",

  fechaProceso: "",
  tipoId: "",
  numeroDocumento: "",
  nombre: "",
  cargo: "",
  direccionResidencia: "",
  barrio: "",
  telefono: "",
  correo: "",
  fechaInicio: "",
  fechaFinal: "",
  fechaEnvioOperaciones: "",
  fechaCierreProceso: "",
  motivoRetiro: "",
  cliente: "",
});

  const [adjuntos, setAdjuntos] = useState({});
  const [observaciones, setObservaciones] = useState({});
  const [checks, setChecks] = useState({});

  const [adjuntosBackend, setAdjuntosBackend] = useState({});
  const [loadingAdjuntosBackend, setLoadingAdjuntosBackend] = useState(false);


  // Evidencias cargadas por Operaciones y asociadas al Paz y Salvo.
  // RRLL solo las consulta/visualiza; no se mezclan con RetiroLaboralAdjunto.
  const [evidenciasOperaciones, setEvidenciasOperaciones] = useState([]);
  const [loadingEvidenciasOperaciones, setLoadingEvidenciasOperaciones] = useState(false);
  const [errorEvidenciasOperaciones, setErrorEvidenciasOperaciones] = useState("");

  const [entrevistaRetiroData, setEntrevistaRetiroData] = useState(null);
  const [loadingEntrevistaRetiro, setLoadingEntrevistaRetiro] = useState(false);

  // Validación oficial del motivo de retiro por RRLL.
  // La respuesta original del trabajador se consulta en modo solo lectura.
  const [motivoRRLLData, setMotivoRRLLData] = useState(null);
  const [descripcionRetiroRRLL, setDescripcionRetiroRRLL] = useState("");
  const [loadingMotivoRRLL, setLoadingMotivoRRLL] = useState(false);
  const [guardandoMotivoRRLL, setGuardandoMotivoRRLL] = useState(false);
  const [mensajeMotivoRRLL, setMensajeMotivoRRLL] = useState({
    tipo: "",
    texto: "",
  });

  const [qrEntrevistaInfo, setQrEntrevistaInfo] = useState({
  open: false,
  link: "",
  mensaje: "",
});

const [mensajeEntrevista, setMensajeEntrevista] = useState({
  tipo: "",
  texto: "",
});

  const motivos = useMemo(() => Object.keys(REQUISITOS_POR_MOTIVO), []);
  const tiposId = useMemo(() => ["CC", "CE", "TI", "PPT"], []);

    const getTipoDocumentoById = (idTipo) => {
    const map = {
      1: "CC",
      2: "CE",
      3: "PPT",
      4: "TI",
    };
    return map[Number(idTipo)] || "CC";
  };

  const detectarTipoDocumentoPorNumero = async (numeroDocumento) => {
    const numero = String(numeroDocumento || "").trim();

    if (!numero) {
      throw new Error("Debe ingresar el número de documento.");
    }

    const res = await fetch(
      `${API_BASE}/rrll/trabajador/por-numero?numero_documento=${encodeURIComponent(numero)}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
      }
    );

    const raw = await res.text().catch(() => "");

    if (!res.ok) {
      throw new Error(raw || "No se pudo detectar el tipo de documento.");
    }

    const data = raw ? JSON.parse(raw) : {};
    return data;
  };


 const cargarBandejaRetirosRRLL = async () => {
   try {
     setLoadingBandejaRetirosRRLL(true);
     setErrorBandejaRetirosRRLL("");

     if (!API_BASE) {
       setBandejaRetirosRRLL({ abiertos_operaciones: [], cerrados_operaciones: [] });
       setErrorBandejaRetirosRRLL("No se encontró VITE_API_BASE_URL en el .env");
       return;
     }

     const token = localStorage.getItem("token");
     const response = await fetch(`${API_BASE}/retiros-laborales/bandeja-rrll`, {
       method: "GET",
       headers: {
         Accept: "application/json",
         ...(token ? { Authorization: `Bearer ${token}` } : {}),
       },
     });

     const data = await response.json().catch(() => ({}));
     if (!response.ok || !data?.success) {
       throw new Error(
         data?.detail || data?.message || "No fue posible consultar la bandeja de retiros."
       );
     }

     setBandejaRetirosRRLL({
       abiertos_operaciones: Array.isArray(data?.data?.abiertos_operaciones)
         ? data.data.abiertos_operaciones
         : [],
       cancelados: Array.isArray(data?.data?.cancelados) ? data.data.cancelados : [],
       cerrados_operaciones: Array.isArray(data?.data?.cerrados_operaciones)
         ? data.data.cerrados_operaciones
         : [],
     });
   } catch (error) {
     console.error("Error consultando bandeja de retiros RRLL:", error);
     setBandejaRetirosRRLL({ abiertos_operaciones: [], cerrados_operaciones: [] });
     setErrorBandejaRetirosRRLL(
       error?.message || "No fue posible consultar la bandeja de retiros."
     );
   } finally {
     setLoadingBandejaRetirosRRLL(false);
   }
 };

 const verRetiroHistorico = async (retiro) => {
   const id = retiro?.IdRetiroLaboral;
   if (!id) return;
   setConsultaHistorica({ retiro, loading: true });
   try {
     const [detalle, adjuntos, entrevista] = await Promise.all([
       consultarDetalleRetiroBackend(id),
       listarAdjuntosRetiroBackend(id),
       consultarEntrevistaRetiroBackend(id).catch(() => ({ error: true })),
     ]);
     if (!detalle?.success || String(detalle?.data?.IdRetiroLaboral) !== String(id)) {
       throw new Error("No se pudo verificar el retiro seleccionado.");
     }
     setConsultaHistorica(prev => prev?.retiro?.IdRetiroLaboral === id ? {
       retiro, detalle: detalle.data, adjuntos: Array.isArray(adjuntos) ? adjuntos : [], entrevista, loading: false,
     } : prev);
   } catch (error) {
     setConsultaHistorica(prev => prev?.retiro?.IdRetiroLaboral === id ? { retiro, error: error.message, loading: false } : prev);
   }
 };

 const abrirRetiroDesdeBandejaRRLL = async (retiro) => {
   if (String(retiro?.EstadoCasoRRLL || "").trim().toUpperCase() !== "ABIERTO") {
     setErrorBandejaRetirosRRLL("Este retiro no está pendiente de gestión en Relaciones Laborales.");
     return;
   }

   const numeroDocumento = String(retiro?.NumeroIdentificacion || "").trim();

   if (!numeroDocumento) {
     setErrorBandejaRetirosRRLL("El retiro no tiene número de identificación disponible.");
     return;
   }

   try {
     setErrorBandejaRetirosRRLL("");
     setErrorBuscar("");
     setMsgActualizar("");
     setResultadosBusqueda([]);
     setFiltroDocumento(numeroDocumento);

     const trabajadorDetectado = await detectarTipoDocumentoPorNumero(numeroDocumento);
     setStep("retiros");
     await handleBuscar({
       ...trabajadorDetectado,
       NumeroDocumento:
         trabajadorDetectado?.NumeroDocumento ||
         trabajadorDetectado?.NumeroIdentificacion ||
         numeroDocumento,
     });
   } catch (error) {
     console.error("Error abriendo retiro desde bandeja RRLL:", error);
     setStep("retiros_inicio");
     setErrorBandejaRetirosRRLL(
       error?.message || "No fue posible abrir el retiro para su gestión."
     );
   }
 };

 const cargarRetirosDevueltosNomina = async () => {
   try {
     setLoadingDevueltosNomina(true);
     setErrorDevueltosNomina("");

     if (!API_BASE) {
       setRetirosDevueltosNomina([]);
       setErrorDevueltosNomina("No se encontró VITE_API_BASE_URL en el .env");
       return;
     }

     const token = localStorage.getItem("token");

     const response = await fetch(
       `${API_BASE}/retiros-laborales/devueltos-nomina`,
       {
         method: "GET",
         headers: {
           Accept: "application/json",
           ...(token ? { Authorization: `Bearer ${token}` } : {}),
         },
       }
     );

     const data = await response.json().catch(() => ({}));

     if (!response.ok || !data?.success) {
       throw new Error(
         data?.detail ||
           data?.message ||
           "No fue posible consultar los retiros devueltos por Nómina."
       );
     }

     setRetirosDevueltosNomina(
       Array.isArray(data?.data) ? data.data : []
     );
   } catch (error) {
     console.error("Error consultando retiros devueltos por Nómina:", error);
     setRetirosDevueltosNomina([]);
     setErrorDevueltosNomina(
       error?.message ||
         "No fue posible consultar los retiros devueltos por Nómina."
     );
   } finally {
     setLoadingDevueltosNomina(false);
   }
 };

 const gestionarRetiroDevuelto = async (retiro) => {
   const numeroDocumento = String(
     retiro?.NumeroIdentificacion || retiro?.numeroIdentificacion || ""
   ).trim();

   if (!numeroDocumento) {
     setErrorDevueltosNomina(
       "El retiro devuelto no tiene número de identificación disponible."
     );
     return;
   }

   try {
     setErrorDevueltosNomina("");
     setErrorBuscar("");
     setMsgActualizar("");
     setResultadosBusqueda([]);
     setFiltroDocumento(numeroDocumento);

     // No asumimos que el trabajador sea CC.
     // Primero consultamos el tipo real de identificación y luego reutilizamos
     // la búsqueda normal de RRLL con los datos completos del trabajador.
     const trabajadorDetectado =
       await detectarTipoDocumentoPorNumero(numeroDocumento);

     setStep("retiros");

     await handleBuscar({
       ...trabajadorDetectado,
       NumeroDocumento:
         trabajadorDetectado?.NumeroDocumento ||
         trabajadorDetectado?.NumeroIdentificacion ||
         numeroDocumento,
     });
   } catch (error) {
     console.error("Error abriendo retiro devuelto por Nómina:", error);
     setStep("retiros");
     setErrorBuscar(
       error?.message ||
         "No fue posible abrir el retiro devuelto para su gestión."
     );
   }
 };

 useEffect(() => {
   if (step === "retiros_inicio") {
     cargarBandejaRetirosRRLL();
     cargarRetirosDevueltosNomina();
   }
 }, [step]);

 const handleDescargarExcel = async () => {
   try {
  if (!fechaInicioExcel || !fechaFinExcel) {
    alert("Debes seleccionar ambas fechas.");
    return;
  }

  if (fechaInicioExcel > fechaFinExcel) {
    alert("La fecha de inicio no puede ser mayor que la fecha final.");
    return;
  }

  const url = `${API_BASE}/rrll-excel/exportar-retiros?fecha_inicio=${fechaInicioExcel}&fecha_fin=${fechaFinExcel}`;

  const response = await fetch(url, {
    method: "GET",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "No se pudo descargar el archivo Excel.");
  }

  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = `reporte_retiros_rrll_${fechaInicioExcel}_a_${fechaFinExcel}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();

    window.URL.revokeObjectURL(downloadUrl);
  } catch (error) {
    console.error("Error al descargar Excel:", error);
    alert("Ocurrió un error al descargar el Excel.");
  }
};

  // ✅ Estado general del caso (solo visual por ahora)
  const [estadoProceso, setEstadoProceso] = useState("ABIERTO"); // ABIERTO | CERRADO

  const [ownerProceso, setOwnerProceso] = useState("RRLL"); // RRLL | NOMINA
  const [estadoSeleccionado, setEstadoSeleccionado] = useState("ENVIADO_NOMINA");

  // ✅ Tipificación retiro (pendiente lista)
  const [tipificacionRetiro, setTipificacionRetiro] = useState("");
  const [retiroLegalizado, setRetiroLegalizado] = useState("");

  const [motivoPersistidoId, setMotivoPersistidoId] = useState(null);

  // ✅ Clientes reales (alfabético + sin duplicados)
  const clientes = useMemo(() => {
    const nombres = (clientesALP || [])
      .map((x) => (x?.name ?? "").trim())
      .filter(Boolean);

    const unicos = Array.from(new Set(nombres));

    return unicos.sort((a, b) =>
      a.localeCompare(b, "es", { sensitivity: "base" })
    );
  }, []);

  // ✅ helper: obtener IdCliente desde el nombre seleccionado
  const getClienteIdByName = (nombreCliente) => {
    const n = String(nombreCliente || "").trim();
    const found = (clientesALP || []).find(
      (x) => String(x?.name || "").trim() === n
    );
    return found?.id ?? null;
  };

  const getClienteNameById = (idCliente) => {
  const nId = Number(idCliente);

  const foundEnClientesALP = (clientesALP || []).find(
    (x) => Number(x?.id) === nId
  );
  if (foundEnClientesALP?.name) return String(foundEnClientesALP.name).trim();



  const foundEnClientes = (clientes || []).find((x) => {
    if (typeof x === "object" && x !== null) {
      return Number(x?.id ?? x?.IdCliente) === nId;
    }
    return false;
  });

  if (foundEnClientes) {
    if (typeof foundEnClientes === "object") {
      return String(
        foundEnClientes?.name ??
        foundEnClientes?.Nombre ??
        foundEnClientes?.cliente ??
        ""
      ).trim();
    }
  }

  return "";
};

const getMotivoValueById = (idMotivo) => {
  const nId = Number(idMotivo);
  const found = (motivos || []).find((m) => Number(MOTIVO_ID_MAP[m]) === nId);
  return found || "";
};
  // ✅ motivos donde NO va entrevista
  const EXCLUIR_ENTREVISTA_POR_MOTIVO = useMemo(
    () =>
      new Set([
        "TERMINACIÓN DE CONTRATO CON JUSTA CAUSA/ABANDONO DE CARGO",
        "MUERTE DEL COLABORADOR",
        "NUNCA INGRESÓ",
      ]),
    []
  );

  const motivoActualNormalizado = String(form?.motivoRetiro || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();

  const esNuncaIngreso =
    Number(form?.idMotivoRetiro) === 10 ||
    motivoActualNormalizado === "NUNCA INGRESO";

  const requisitosActuales = useMemo(() => {
    if (!form.motivoRetiro) return [];
    const base = REQUISITOS_POR_MOTIVO[form.motivoRetiro] || [];

    const shouldAddEntrevista = !EXCLUIR_ENTREVISTA_POR_MOTIVO.has(
      form.motivoRetiro
    );

    const all = (() => {
      if (!shouldAddEntrevista) return [...base];

      const entrevistaReq = { label: "ENTREVISTA DE RETIRO", tipo: "ENTREVISTA" };
      const tipificacionReq = {
        label: "TIPIFICACIÓN DE RETIRO",
        tipo: "TIPIFICACION",
      };

      const retiroLegalizadoReq = {
        label: "RETIRO LEGALIZADO",
        tipo: "RETIRO_LEGALIZADO",
      };

      const idxObs = base.findIndex(
        (x) =>
          String(x?.tipo).toUpperCase() === "ESCRIBIR" &&
          String(x?.label).toUpperCase().includes("OBSERV")
      );

      if (idxObs >= 0) {
  return [
    ...base.slice(0, idxObs),
    entrevistaReq,
    tipificacionReq,
    retiroLegalizadoReq,
    ...base.slice(idxObs),
  ];
}

      return [...base, entrevistaReq, tipificacionReq];
    })();

    return all.map((r) => {
      const key = keyFromLabel(`${form.motivoRetiro}_${r.label}`);
      const showIfKey = r.showIf?.label
        ? keyFromLabel(`${form.motivoRetiro}_${r.showIf.label}`)
        : null;

      return {
        ...r,
        key,
        showIfKey,
        labelPretty: pretty(r.label),
      };
    });
  }, [form.motivoRetiro, EXCLUIR_ENTREVISTA_POR_MOTIVO]);

  // BOTÓN BUSCAR: permite consultar por documento o por nombre.
  // Cuando el nombre devuelve varias coincidencias, se muestran para seleccionar.
  const handleBuscar = async (trabajadorSeleccionado = null) => {
  try {
    setErrorBuscar("");
    setMsgActualizar("");

    const criterioIngresado = String(
      trabajadorSeleccionado?.NumeroDocumento || filtroDocumento || ""
    ).trim();

    if (!criterioIngresado) {
      setErrorBuscar("Debe escribir el número de documento o el nombre del trabajador.");
      return;
    }

    if (!API_BASE) {
      setErrorBuscar("No se encontró VITE_API_BASE_URL en el .env");
      return;
    }

    setLoadingBuscar(true);

    const esDocumento = /^\d+$/.test(
      criterioIngresado.replace(/[.\s-]/g, "")
    );

    // Si se escribió un nombre, primero obtenemos las coincidencias.
    if (!trabajadorSeleccionado && !esDocumento) {
      const urlBusqueda =
        `${API_BASE}/rrll/trabajador/buscar` +
        `?busqueda=${encodeURIComponent(criterioIngresado)}` +
        `&limite=20`;

      const respuestaBusqueda = await fetch(urlBusqueda, {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      const textoBusqueda = await respuestaBusqueda.text().catch(() => "");

      if (!respuestaBusqueda.ok) {
        throw new Error(
          textoBusqueda ||
            `Error buscando trabajadores (${respuestaBusqueda.status})`
        );
      }

      const coincidencias = textoBusqueda ? JSON.parse(textoBusqueda) : [];

      if (!Array.isArray(coincidencias) || coincidencias.length === 0) {
        setResultadosBusqueda([]);
        setErrorBuscar("No se encontraron trabajadores con ese nombre.");
        return;
      }

      if (coincidencias.length > 1) {
        setResultadosBusqueda(coincidencias);
        return;
      }

      trabajadorSeleccionado = coincidencias[0];
    }

    const numero = String(
      trabajadorSeleccionado?.NumeroDocumento || criterioIngresado
    ).trim();

    setFiltroDocumento(numero);
    setResultadosBusqueda([]);

    // Detectar automáticamente el tipo real del trabajador.
    const trabajadorDetectado =
      trabajadorSeleccionado ||
      (await detectarTipoDocumentoPorNumero(numero));

    const tipoDetectado = getTipoDocumentoById(
      trabajadorDetectado?.IdTipoIdentificacion
    );

    setFiltroTipoDocumento(tipoDetectado);

    const tipo = tipoDetectado;

    const url =
      `${API_BASE}/rrll/trabajador/detalle` +
      `?tipo_documento=${encodeURIComponent(tipo)}` +
      `&numero_documento=${encodeURIComponent(numero)}`;

    console.log("URL BUSCAR TRABAJADOR =>", url);
    console.log("TIPO DETECTADO =>", tipo, "NUMERO =>", numero);

    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    console.log("STATUS =>", res.status);
    const raw = await res.text().catch(() => "");
    console.log("RESPUESTA RAW =>", raw);

    if (!res.ok) {
      throw new Error(raw || `Error consultando trabajador (${res.status})`);
    }

    const data = raw ? JSON.parse(raw) : {};
    console.log("DATA PARSEADA =>", data);

    let detalleRetiroBusqueda = null;

    if (data?.IdRetiroLaboral) {
      try {
        const respDetalle = await consultarDetalleRetiroBackend(
          data.IdRetiroLaboral
        );
        detalleRetiroBusqueda = respDetalle?.data ?? null;
        console.log("DETALLE RETIRO BUSQUEDA =>", detalleRetiroBusqueda);
      } catch (err) {
        console.error(
          "No se pudo consultar detalle del retiro en búsqueda:",
          err
        );
      }
    }

    // consultar retiro activo para traer IdRetiroLaboral, IdMotivoRetiro y FechaRetiro
    let retiroActivo = null;
    try {
      const rpId = data?.IdRegistroPersonal ?? null;
      if (rpId) {
        const r2 = await fetch(`${API_BASE}/rrll/retiro/activo/${rpId}`, {
          method: "GET",
          headers: { Accept: "application/json" },
        });
        if (r2.ok) {
          retiroActivo = await r2.json();
        }
      }

      console.log("RETIRO ACTIVO =>", retiroActivo);
      console.log(
        "ESTADO RRLL DESDE ACTIVO =>",
        retiroActivo?.retiro?.EstadoCasoRRLL || retiroActivo?.EstadoCasoRRLL
      );

      console.log(
        "PAZ Y SALVO =>",
        data?.PazYSalvo ?? data?.pazYSalvo ?? data?.paz_y_salvo
      );
      console.log(
        "FechaUltimoDiaLaborado =>",
        data?.FechaUltimoDiaLaborado,
        data?.fechaUltimoDiaLaborado,
        data?.PazYSalvo?.FechaUltimoDiaLaborado,
        data?.pazYSalvo?.FechaUltimoDiaLaborado
      );
    } catch (e) {
      // silencioso para no romper nada
    }

    const retiroDb = retiroActivo?.retiro ?? null;
    const retiroObj = retiroActivo?.retiro ?? retiroActivo;

    const estadoRecuperadoBusqueda = String(
      retiroDb?.EstadoCasoRRLL ||
        retiroObj?.EstadoCasoRRLL ||
        detalleRetiroBusqueda?.EstadoCasoRRLL ||
        ""
    ).toUpperCase();

  if (estadoRecuperadoBusqueda === "ENVIADO_NOMINA") {
  setEstadoProceso("ENVIADO_NOMINA");
  setEstadoSeleccionado("CERRADO");
  setOwnerProceso("NOMINA");
} else if (estadoRecuperadoBusqueda === "CERRADO") {
  setEstadoProceso("CERRADO");
  setEstadoSeleccionado("CERRADO");
  setOwnerProceso("NOMINA");
} else {
  setEstadoProceso("ABIERTO");
  setEstadoSeleccionado("ABIERTO");
  setOwnerProceso("RRLL");
}

    const fechaFinalFromBackend =
      toDateInput(retiroObj?.FechaRetiro) ||
      toDateInput(data?.FechaUltimoDiaLaborado) ||
      toDateInput(data?.fechaUltimoDiaLaborado) ||
      toDateInput(data?.PazYSalvo?.FechaUltimoDiaLaborado) ||
      toDateInput(data?.pazYSalvo?.FechaUltimoDiaLaborado) ||
      toDateInput(retiroObj?.FechaUltimoDiaLaborado) ||
      toDateInput(retiroObj?.fechaUltimoDiaLaborado) ||
      toDateInput(retiroObj?.fecha_ultimo_dia_laborado) ||
      "";

    const fechaProcesoFromBackend =
      toDateInput(retiroDb?.FechaProceso || data?.FechaProceso) || "";

    const motivoIdDb =
      retiroDb?.IdMotivoRetiro ??
      detalleRetiroBusqueda?.IdMotivoRetiro ??
      data?.IdMotivoRetiro ??
      null;

    setMotivoPersistidoId(motivoIdDb ?? null);

    const motivoVisualFinal =
      String(data?.MotivoRetiroNombre || "").trim() ||
      getMotivoValueById(motivoIdDb) ||
      "";

    console.log("ANTES DE SETFORM", data);

    setForm((prev) => {
      const clienteIdFinal =
        retiroDb?.IdCliente ?? data?.IdCliente ?? prev.idCliente ?? null;

      const clienteNombreFinal =
        (clienteIdFinal ? getClienteNameById(clienteIdFinal) : "") ||
        String(data?.ClienteNombre || "")
          .replace(/\s+/g, " ")
          .trim() ||
        prev.cliente ||
        "";

      return {
        ...prev,
        idRegistroPersonal: data?.IdRegistroPersonal ?? null,
        idRetiroLaboral:
          retiroDb?.IdRetiroLaboral ??
          detalleRetiroBusqueda?.IdRetiroLaboral ??
          data?.IdRetiroLaboral ??
          prev.idRetiroLaboral ??
          null,

        idCliente: clienteIdFinal,
        cliente: clienteNombreFinal,

        idMotivoRetiro: motivoIdDb ?? prev.idMotivoRetiro ?? null,
        motivoRetiro: motivoVisualFinal || prev.motivoRetiro || "",

        idVinculacionLaboral:
          detalleRetiroBusqueda?.IdVinculacionLaboral ??
          retiroDb?.IdVinculacionLaboral ??
          data?.IdVinculacionLaboral ??
          null,
        idEmpresaContratante:
          detalleRetiroBusqueda?.IdEmpresaContratante ??
          retiroDb?.IdEmpresaContratante ??
          data?.IdEmpresaContratante ??
          null,
        codigoEmpresa:
          detalleRetiroBusqueda?.CodigoEmpresa ??
          retiroDb?.CodigoEmpresa ??
          data?.CodigoEmpresa ??
          "",
        nombreEmpresa:
          detalleRetiroBusqueda?.NombreEmpresa ??
          retiroDb?.NombreEmpresa ??
          data?.NombreEmpresa ??
          "",
        logoEmpresa:
          detalleRetiroBusqueda?.LogoEmpresa ??
          retiroDb?.LogoEmpresa ??
          data?.LogoEmpresa ??
          "",

        fechaFinal: fechaFinalFromBackend || "",
        fechaProceso: fechaProcesoFromBackend || prev.fechaProceso || "",
        fechaCierreProceso:
          toDateInput(retiroDb?.FechaCierre || data?.FechaCierre) || "",
        fechaEnvioOperaciones:
          toDateInput(
            retiroDb?.FechaEnvioOperaciones || data?.FechaEnvioOperaciones
          ) || "",

        tipoId: tipo,
        numeroDocumento: data?.NumeroDocumento ?? numero,

        nombre:
          data?.NombreCompleto ||
          `${data?.Nombres ?? ""} ${data?.Apellidos ?? ""}`.trim() ||
          "—",

        cargo: data?.Cargo ?? "—",
        direccionResidencia: data?.Direccion ?? "—",
        barrio: data?.Barrio ?? "—",
        telefono: data?.Telefono ?? "—",
        correo: data?.Correo ?? "—",

        fechaInicio: toDateInput(data?.FechaInicio),
      };
    });

    setTipificacionRetiro(
      detalleRetiroBusqueda?.IdTipificacionRetiro != null
        ? String(detalleRetiroBusqueda.IdTipificacionRetiro)
        : data?.IdTipificacionRetiro != null
        ? String(data.IdTipificacionRetiro)
        : ""
    );

    const valorRetiroLegalizado =
      detalleRetiroBusqueda?.RetiroLegalizado ??
      retiroDb?.RetiroLegalizado ??
      data?.RetiroLegalizado ??
      "";

    setRetiroLegalizado(valorRetiroLegalizado);

    setObservaciones((prev) => ({
      ...prev,
      [keyFromLabel(`${motivoVisualFinal || ""}_OBSERVACIONES`)]:
        detalleRetiroBusqueda?.ObservacionRetiro ||
        retiroDb?.ObservacionRetiro ||
        "",
    }));

    setChecks((prev) => ({
      ...prev,
      [keyFromLabel(`${motivoVisualFinal || ""}_DEVOLUCIÓN CARNET`)]:
        detalleRetiroBusqueda?.DevolucionCarnet === true
          ? "SI"
          : detalleRetiroBusqueda?.DevolucionCarnet === false
          ? "NO"
          : retiroDb?.DevolucionCarnet === true
          ? "SI"
          : retiroDb?.DevolucionCarnet === false
          ? "NO"
          : "",
    }));

    console.log("DESPUÉS DE SETFORM");
  } catch (e) {
    console.error("💥 ERROR handleBuscar =>", e);

    setErrorBuscar(
      e?.message?.includes("No se encontró")
        ? e.message
        : e?.message ||
            "No se pudo cargar el trabajador. Verifique el documento, el nombre o el backend."
    );
  } finally {
    setLoadingBuscar(false);
  }
};
      // ✅ Mantengo tu comportamiento: seleccionar motivo abre docs,
      // pero ahora también guardamos idMotivoRetiro para el PUT.
        const handleSelectMotivo = async (value) => {
  try {
    if (retiroBloqueado) return;

    const id = MOTIVO_ID_MAP[value] ?? null;
    const cambioDeMotivo = String(form.motivoRetiro || "") !== String(value || "");

    // ✅ Si cambió de motivo, limpiar TODO lo visible del motivo anterior
    if (cambioDeMotivo) {
      setAdjuntos({});
      setAdjuntosBackend({});
      setObservaciones({});
      setChecks({});
      setTipificacionRetiro("");
      setMsgActualizar("");
    }

    // ✅ Actualizar motivo en pantalla
    setForm((p) => ({
      ...p,
      motivoRetiro: value,
      idMotivoRetiro: id,
    }));

    // ✅ Si no existe retiro todavía, lo aseguramos
    let idRetiro = form.idRetiroLaboral;

    if (!idRetiro) {
      idRetiro = await asegurarRetiroActivo();
    }

    // ✅ Ir a documentos con el nuevo motivo
    if (idRetiro || form.idRetiroLaboral) {
      setStep("retiros_docs");
    }
  } catch (error) {
    console.error("Error cambiando motivo de retiro:", error);
    setMsgActualizar(error?.message || "No se pudo cambiar el motivo de retiro.");
  }
};

    // ✅ NUEVO: volver/ir a la vista de documentos del retiro actual
        const abrirVistaDocumentos = async (idRetiro) => {
        // si no viene idRetiro, intentamos asegurarlo (GET/POST)
        let finalId = idRetiro || form?.idRetiroLaboral || null;

        if (!finalId) {
          finalId = await asegurarRetiroActivo();
        }

        if (!finalId) {
          setMsgActualizar("⚠️ Aún no hay un retiro activo. Presiona Buscar o selecciona un motivo para crearlo.");
          return;
        }

        setMsgActualizar("");
        setForm((p) => ({ ...p, idRetiroLaboral: finalId }));
        setStep("retiros_docs");
      };

      const ESTADO_PROCESO_ID_MAP = {
        ABIERTO: 1,
        CERRADO: 2,
      };

      const faltaPazYSalvo = !form?.fechaFinal;

      // ✅ NUEVO: botón actualizar cabecera (Fecha final + Cliente + Motivo)
      const handleActualizarCabecera = async () => {

        if (retiroBloqueado) {
            setMsgActualizar("El retiro está cerrado. No se puede modificar.");
            return;
          }

          try {
          setMsgActualizar("");
          setErrorBuscar("");

          if (!API_BASE) {
            setMsgActualizar("No se encontró VITE_API_BASE_URL en el .env");
            return;
          }

        if (!form?.idRegistroPersonal) {
          setMsgActualizar("Primero busque el trabajador (IdRegistroPersonal vacío).");
          return;
        }

        if (!form?.idCliente) {
          setMsgActualizar("Seleccione un cliente válido (IdCliente vacío).");
          return;
        }

        if (!form?.idMotivoRetiro) {
          setMsgActualizar("Seleccione un motivo válido (IdMotivoRetiro vacío).");
          return;
        }

        setLoadingActualizar(true);

        // ✅ 1) Si no hay retiro activo, lo creamos primero
        let idRetiro = form.idRetiroLaboral;

        // ✅ Si no tengo idRetiro, primero miro si ya existe retiro activo
        if (!idRetiro) {
          const r0 = await fetch(
            `${API_BASE}/rrll/retiro/activo/${Number(form.idRegistroPersonal)}`,
            { method: "GET", headers: { Accept: "application/json" } }
          );

          if (r0.ok) {
            const activo0 = await r0.json();
            const retiro0 = activo0?.retiro ?? activo0;
            const existing0 = retiro0?.IdRetiroLaboral ?? null;
            if (existing0) {
              idRetiro = existing0;
              setForm((p) => ({ ...p, idRetiroLaboral: existing0 }));
            }
          }
        }

        if (!idRetiro) {
          const resCreate = await fetch(`${API_BASE}/rrll/retiro`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              IdRegistroPersonal: Number(form.idRegistroPersonal),
              IdCliente: Number(form.idCliente),
              IdMotivoRetiro: Number(form.idMotivoRetiro),
              FechaRetiro: form.fechaFinal ? form.fechaFinal : null,
              IdEstadoProceso: ESTADO_PROCESO_ID_MAP[estadoProceso] ?? 1,
              FechaProceso: form.fechaProceso
                ? form.fechaProceso
                : obtenerFechaColombia(),
              UsuarioCreacion: "RRLL",
            }),
          });

          if (!resCreate.ok) {
            const msg = await resCreate.text().catch(() => "");

            // ✅ Asegura que exista retiro activo y deja cabecera guardada en BD
            const asegurarRetiroActivo = async ({ forceUpdate = false } = {}) => {
              if (!API_BASE) {
                setMsgActualizar("No se encontró VITE_API_BASE_URL en el .env");
                return null;
              }

              if (!form?.idRegistroPersonal) {
                setMsgActualizar("Primero busque el trabajador.");
                return null;
              }

              if (!form?.idCliente) {
                setMsgActualizar("Seleccione un cliente válido.");
                return null;
              }

              if (!form?.idMotivoRetiro) {
                setMsgActualizar("Seleccione un motivo válido.");
                return null;
              }

              try {
                setMsgActualizar("");

                // 1) Intentar traer retiro activo
                let idRetiro = form.idRetiroLaboral ?? null;

                const r0 = await fetch(
                  `${API_BASE}/rrll/retiro/activo/${Number(form.idRegistroPersonal)}`,
                  { method: "GET", headers: { Accept: "application/json" } }
                );

                if (r0.ok) {
                  const activo0 = await r0.json();
                  const retiro0 = activo0?.retiro ?? activo0;
                  const existing0 = retiro0?.IdRetiroLaboral ?? null;

                  if (existing0) {
                    idRetiro = existing0;
                    setForm((p) => ({ ...p, idRetiroLaboral: existing0 }));
                  }
                }

                // 2) Si no hay retiro -> crear
                if (!idRetiro) {
                  const resCreate = await fetch(`${API_BASE}/rrll/retiro`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Accept: "application/json" },
                    body: JSON.stringify({
                      IdRegistroPersonal: Number(form.idRegistroPersonal),
                      IdCliente: Number(form.idCliente),
                      IdMotivoRetiro: Number(form.idMotivoRetiro),
                      FechaRetiro: form.fechaFinal ? form.fechaFinal : null,
                      // Puedes dejar fijo "ABIERTO" si así lo manejas:
                      EstadoCasoRRLL: "ABIERTO",
                      FechaProceso: form.fechaProceso ? form.fechaProceso : obtenerFechaColombia(),
                      UsuarioActualizacion: "RRLL",
                      ObservacionGeneral: null,
                    }),
                  });

                  if (!resCreate.ok) {
                    const msg = await resCreate.text().catch(() => "");
                    setMsgActualizar(msg || "No se pudo crear el retiro.");
                    return null;
                  }

                  const created = await resCreate.json();
                  const newId = created?.IdRetiroLaboral ?? null;

                  if (!newId) {
                    setMsgActualizar("El backend creó el retiro pero no devolvió IdRetiroLaboral.");
                    return null;
                  }

                  idRetiro = newId;
                  setForm((p) => ({ ...p, idRetiroLaboral: newId }));
                }

                // 3) (Opcional pero recomendado) Si ya existe retiro, sincronizar cabecera cuando cambien cosas
                // Esto evita que mañana el retiro quede con cliente/motivo viejos.
                if (idRetiro && (forceUpdate || true)) {
                  await fetch(`${API_BASE}/rrll/retiro/${Number(idRetiro)}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json", Accept: "application/json" },
                    body: JSON.stringify({
                      IdCliente: Number(form.idCliente),
                      IdMotivoRetiro: Number(form.idMotivoRetiro),
                      FechaRetiro: form.fechaFinal ? form.fechaFinal : null,
                      FechaProceso: form.fechaProceso ? form.fechaProceso : obtenerFechaColombia(),
                      UsuarioActualizacion: "RRLL",
                      // EstadoCasoRRLL: "ABIERTO", // si aplica en tu modelo
                    }),
                  }).catch(() => {});
                }

                return idRetiro;
              } catch (e) {
                setMsgActualizar(e?.message || "Error asegurando retiro activo.");
                return null;
              }
            };

            // ✅ Caso: ya existe retiro activo -> consulto el retiro activo y uso ese ID
            if (String(msg).includes("Ya existe un retiro activo")) {
              const r3 = await fetch(
                `${API_BASE}/rrll/retiro/activo/${Number(form.idRegistroPersonal)}`,
                { method: "GET", headers: { Accept: "application/json" } }
              );

              if (!r3.ok) {
                const msg2 = await r3.text().catch(() => "");
                throw new Error(
                  msg2 || "Ya existe retiro activo, pero no se pudo consultar retiro/activo."
                );
              }

              const activo = await r3.json();
              const retiroObj = activo?.retiro ?? activo;

              let existingId =
                retiroObj?.IdRetiroLaboral ??
                retiroObj?.idRetiroLaboral ??
                retiroObj?.IdRetiro ??
                retiroObj?.idRetiro ??
                null;

              if (!existingId && activo?.detail) {
                const match = String(activo.detail).match(/IdRetiroLaboral\s*=\s*(\d+)/i);
                if (match) existingId = Number(match[1]);
              }

              if (!existingId) {
                throw new Error(
                  "El backend dice que existe retiro activo, pero el GET /retiro/activo no devolvió IdRetiroLaboral."
                );
              }

              idRetiro = existingId;
              setForm((p) => ({ ...p, idRetiroLaboral: existingId }));
            } else {
              throw new Error(msg || `No se pudo crear el retiro (${resCreate.status})`);
            }
          } else {
            const created = await resCreate.json();

            idRetiro =
              created?.IdRetiroLaboral ??
              created?.idRetiroLaboral ??
              created?.id ??
              null;

            if (!idRetiro) {
              throw new Error("Se creó el retiro, pero el backend no devolvió IdRetiroLaboral.");
            }

            setForm((p) => ({ ...p, idRetiroLaboral: idRetiro }));
          }
        }

        // ✅ 2) PUT actualizar
        const payload = {
          IdCliente: Number(form.idCliente),
          IdMotivoRetiro: Number(form.idMotivoRetiro),
          FechaRetiro: form.fechaFinal ? form.fechaFinal : null,
          IdEstadoProceso: ESTADO_PROCESO_ID_MAP[estadoProceso] ?? 1,
          FechaProceso: form.fechaProceso
            ? form.fechaProceso
            : obtenerFechaColombia(),
          UsuarioActualizacion: "RRLL",
        };

        const res = await fetch(`${API_BASE}/rrll/retiro/${idRetiro}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
        const msg = await res.text().catch(() => "");
        throw new Error(msg || `Error actualizando (${res.status})`);
      }

      setMotivoPersistidoId(Number(form.idMotivoRetiro) || null);
      setMsgActualizar("✅ Actualizado correctamente.");

    } catch (e) {
      setMsgActualizar(
        String(e?.message || "No se pudo actualizar. Verifica backend.")
          .replace(/^\{.*"detail":\s*"?/s, "")
            .replace(/"\}\s*$/s, "")
        );
      } finally {
        setLoadingActualizar(false);
      }
    };

        const handleEnviarOperaciones = async () => {
      try {
        setMsgActualizar("");

        if (!API_BASE) {
          setMsgActualizar("No se encontró VITE_API_BASE_URL en el .env");
          return;
        }

        if (!form?.idRetiroLaboral) {
          setMsgActualizar("⚠️ No existe IdRetiroLaboral. Primero busque el trabajador o actualice la cabecera.");
          return;
        }

        if (retiroBloqueado) {
          setMsgActualizar("⚠️ El retiro está cerrado. No se puede enviar a operaciones.");
          return;
        }

        const ahora = new Date();
        const fechaHoraLocal = new Date(
          ahora.getTime() - ahora.getTimezoneOffset() * 60000
        )
          .toISOString()
          .slice(0, 19);

        const res = await fetch(`${API_BASE}/rrll/retiro/${Number(form.idRetiroLaboral)}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            FechaEnvioOperaciones: fechaHoraLocal,
            UsuarioActualizacion: "RRLL",
          }),
        });

        if (!res.ok) {
          const msg = await res.text().catch(() => "");
          throw new Error(msg || "No se pudo registrar la fecha de envío a operaciones.");
        }

        setForm((prev) => ({
          ...prev,
          fechaEnvioOperaciones: fechaHoraLocal.slice(0, 10),
        }));

        setMsgActualizar("✅ Fecha de envío a operaciones registrada correctamente.");
      } catch (error) {
        console.error("Error enviando a operaciones:", error);
        setMsgActualizar(
          error?.message || "No se pudo registrar el envío a operaciones."
        );
      }
    };

    const resetDocsState = () => {
      setAdjuntos({});
      setObservaciones({});
      setChecks({});
      setTipificacionRetiro("");
      setRetiroLegalizado("");
      setEvidenciasOperaciones([]);
      setErrorEvidenciasOperaciones("");
    };

    // ✅ util: quitar adjunto sin romper nada
    const removeAdjuntoByKey = (k) => {
      setAdjuntos((p) => {
        const copy = { ...p };
        delete copy[k];
        return copy;
      });
    };

    const listarAdjuntosRetiroBackend = async (idRetiroLaboral) => {
  const res = await fetch(
    `${API_BASE}/rrll/retiro/${idRetiroLaboral}/adjuntos`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "No se pudieron consultar los adjuntos del retiro.");
  }

  return await res.json();
};

const cargarAdjuntosDesdeBackend = async (idRetiroLaboral) => {
  if (!idRetiroLaboral) return;

  try {
    setLoadingAdjuntosBackend(true);

    const data = await listarAdjuntosRetiroBackend(idRetiroLaboral);
    const agrupados = {};

    for (const item of data || []) {
      const tipoDoc = Number(item.IdTipoDocumentoRetiro || 0);

      const reqMatch = requisitosActuales.find(
        (req) => Number(req.idTipoDocumentoRetiro || 0) === tipoDoc
      );

      if (!reqMatch) continue;

      // ✅ Si el motivo actual NO es el persistido,
      // permitir también Paquete de Retiro (10)
      if (!motivoActualEsPersistido && ![2, 8, 10].includes(tipoDoc)) {
        continue;
      }

      const actual = agrupados[reqMatch.key];

      if (!actual) {
        agrupados[reqMatch.key] = item;
        continue;
      }

      const actualEsGenerado =
        String(actual.OrigenArchivo || "").toUpperCase() === "GENERADO";

      const nuevoEsGenerado =
        String(item.OrigenArchivo || "").toUpperCase() === "GENERADO";

      // ✅ Si el actual es generado y el nuevo no, mostrar el nuevo
      if (actualEsGenerado && !nuevoEsGenerado) {
        agrupados[reqMatch.key] = item;
        continue;
      }

      // ✅ Si ambos son del mismo tipo, dejar el más reciente
      const idActual = Number(actual.IdRetiroLaboralAdjunto || 0);
      const idNuevo = Number(item.IdRetiroLaboralAdjunto || 0);

      if (idNuevo > idActual) {
        agrupados[reqMatch.key] = item;
      }
    }

    setAdjuntosBackend(agrupados);
  } catch (error) {
    console.error("Error cargando adjuntos desde backend:", error);
    setAdjuntosBackend({});
  } finally {
    setLoadingAdjuntosBackend(false);
  }
};

const listarEvidenciasOperacionesBackend = async (idRetiroLaboral) => {
  if (!idRetiroLaboral) return [];

  const token = localStorage.getItem("token");

  const res = await fetch(
    `${API_BASE}/retiros-laborales/${idRetiroLaboral}/evidencias-operaciones`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }
  );

  const data = await res.json().catch(() => ({}));

  if (!res.ok || !data?.success) {
    throw new Error(
      data?.detail ||
        data?.message ||
        "No se pudieron consultar las evidencias de Operaciones."
    );
  }

  return Array.isArray(data?.data) ? data.data : [];
};

const cargarEvidenciasOperaciones = async (idRetiroLaboral) => {
  if (!idRetiroLaboral) {
    setEvidenciasOperaciones([]);
    setErrorEvidenciasOperaciones("");
    return;
  }

  try {
    setLoadingEvidenciasOperaciones(true);
    setErrorEvidenciasOperaciones("");

    const data = await listarEvidenciasOperacionesBackend(idRetiroLaboral);
    setEvidenciasOperaciones(data);
  } catch (error) {
    console.error("Error cargando evidencias de Operaciones:", error);
    setEvidenciasOperaciones([]);
    setErrorEvidenciasOperaciones(
      error?.message || "No se pudieron consultar las evidencias de Operaciones."
    );
  } finally {
    setLoadingEvidenciasOperaciones(false);
  }
};

const abrirEvidenciaOperaciones = async (evidencia) => {
  if (!form?.idRetiroLaboral || !evidencia?.IdPazYSalvoEvidencia) return;

  const nombreArchivo = String(
    evidencia?.NombreArchivoOriginal ||
      evidencia?.NombreArchivo ||
      ""
  ).toLowerCase();

  const extensionDesdeCampo = String(
    evidencia?.ExtensionArchivo || ""
  ).toLowerCase().trim();

  const extension = extensionDesdeCampo
    ? extensionDesdeCampo.startsWith(".")
      ? extensionDesdeCampo
      : `.${extensionDesdeCampo}`
    : (nombreArchivo.match(/\.[a-z0-9]+$/i)?.[0] || "");

  if ([".xls", ".xlsx"].includes(extension)) {
    throw new Error(
      "Los archivos de Excel se encuentran disponibles únicamente para descarga."
    );
  }

  const token = localStorage.getItem("token");

  const res = await fetch(
    `${API_BASE}/retiros-laborales/${form.idRetiroLaboral}/evidencias-operaciones/${evidencia.IdPazYSalvoEvidencia}/descargar`,
    {
      method: "GET",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }
  );

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.detail || "No se pudo abrir la evidencia de Operaciones."
    );
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");

  setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 60000);
};

const descargarEvidenciaOperaciones = async (evidencia) => {
  if (!form?.idRetiroLaboral || !evidencia?.IdPazYSalvoEvidencia) return;

  const token = localStorage.getItem("token");

  const res = await fetch(
    `${API_BASE}/retiros-laborales/${form.idRetiroLaboral}/evidencias-operaciones/${evidencia.IdPazYSalvoEvidencia}/descargar`,
    {
      method: "GET",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }
  );

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.detail || "No se pudo descargar la evidencia de Operaciones."
    );
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download =
    evidencia?.NombreArchivoOriginal ||
    evidencia?.NombreArchivo ||
    `evidencia_operaciones_${evidencia.IdPazYSalvoEvidencia}`;
  document.body.appendChild(a);
  a.click();
  a.remove();

  window.URL.revokeObjectURL(url);
};

const retiroBloqueado =
  estadoProceso === "ENVIADO_NOMINA" ||
  estadoProceso === "CERRADO" ||
  ownerProceso === "NOMINA";

const motivoActualEsPersistido =
  !form.idRetiroLaboral ||
  !motivoPersistidoId ||
  Number(form.idMotivoRetiro) === Number(motivoPersistidoId);

// useEffect(() => {
//   if (
//     step === "retiros_docs" &&
//     form.idRetiroLaboral &&
//     Array.isArray(requisitosActuales) &&
//     requisitosActuales.length > 0
//   ) {
//     cargarAdjuntosDesdeBackend(form.idRetiroLaboral);
//   }
// }, [step, form.idRetiroLaboral, requisitosActuales, motivoActualEsPersistido]);



useEffect(() => {
  if (
    step === "retiros_docs" &&
    form.idRetiroLaboral &&
    Array.isArray(requisitosActuales) &&
    requisitosActuales.length > 0
  ) {
    if (motivoActualEsPersistido) {
      cargarAdjuntosDesdeBackend(form.idRetiroLaboral);
    } else {
      setAdjuntosBackend({});
    }
  }
}, [step, form.idRetiroLaboral, requisitosActuales, motivoActualEsPersistido]);

useEffect(() => {
  const hidratarDetalleRetiro = async () => {
    try {
      if (!form.idRetiroLaboral) return;

      // ✅ Si el usuario cambió el motivo y aún no corresponde al persistido,
      // no traer detalle del backend para que la vista quede limpia.
      if (!motivoActualEsPersistido) {
        setTipificacionRetiro("");
        return;
      }

      const resp = await consultarDetalleRetiroBackend(form.idRetiroLaboral);
      const retiro = resp?.data || null;
      if (!retiro) return;

      const estadoRecuperado = (retiro?.EstadoCasoRRLL || "").toUpperCase();
      if (estadoRecuperado === "CERRADO" || estadoRecuperado === "ABIERTO") {
        setEstadoProceso(estadoRecuperado);
        setEstadoSeleccionado(estadoRecuperado);
        setOwnerProceso(estadoRecuperado === "CERRADO" ? "NOMINA" : "RRLL");
      }

      setTipificacionRetiro(
        retiro?.IdTipificacionRetiro != null
          ? String(retiro.IdTipificacionRetiro)
          : ""
      );

      setObservaciones((prev) => ({
        ...prev,
        [keyFromLabel(`${form.motivoRetiro || ""}_OBSERVACIONES`)]: retiro?.ObservacionRetiro || "",
      }));

      setChecks((prev) => ({
        ...prev,
        [keyFromLabel(`${form.motivoRetiro || ""}_DEVOLUCIÓN CARNET`)]:
          retiro?.DevolucionCarnet === true
            ? "SI"
            : retiro?.DevolucionCarnet === false
            ? "NO"
            : "",
      }));
    } catch (error) {
      console.error("Error hidratando detalle del retiro:", error);
    }
  };

  if (step === "retiros_docs" && form.idRetiroLaboral) {
    hidratarDetalleRetiro();
  }
}, [step, form.idRetiroLaboral, form.motivoRetiro, motivoActualEsPersistido]);

useEffect(() => {
  if (step === "retiros_docs" && form.idRetiroLaboral) {
    cargarEntrevistaRetiroDesdeBackend(form.idRetiroLaboral);
    cargarMotivoRRLLDesdeBackend(form.idRetiroLaboral);
  } else {
    setEntrevistaRetiroData(null);
    setMotivoRRLLData(null);
    setDescripcionRetiroRRLL("");
    setMensajeMotivoRRLL({ tipo: "", texto: "" });
  }
}, [step, form.idRetiroLaboral]);


useEffect(() => {
  if (step !== "retiros_docs") {
    setEvidenciasOperaciones([]);
    setErrorEvidenciasOperaciones("");
    return;
  }

  const idRetiroActual = Number(form.idRetiroLaboral || 0);

  if (!idRetiroActual) {
    setEvidenciasOperaciones([]);
    setErrorEvidenciasOperaciones("");
    return;
  }

  console.log(
    "CARGANDO EVIDENCIAS OPERACIONES - IdRetiroLaboral =>",
    idRetiroActual
  );

  cargarEvidenciasOperaciones(idRetiroActual);
}, [step, form.idRetiroLaboral]);

const subirAdjuntoRetiroBackend = async ({
  idRetiroLaboral,
  idTipoDocumentoRetiro,
  file,
}) => {
  const formData = new FormData();
  formData.append("IdTipoDocumentoRetiro", String(idTipoDocumentoRetiro));
  formData.append("file", file);

  const res = await fetch(
    `${API_BASE}/rrll/retiro/${idRetiroLaboral}/adjuntos`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "No se pudo guardar el adjunto.");
  }

  return await res.json();
};

const verAdjuntoRetiroBackend = async (idAdjunto) => {
  const res = await fetch(
    `${API_BASE}/rrll/adjuntos/${idAdjunto}/descargar`,
    {
      method: "GET",
    }
  );

  if (!res.ok) {
  const errorData = await res.json().catch(() => null);
  const mensaje =
    errorData?.detail || "No se pudo abrir el adjunto.";
  throw new Error(mensaje);
}

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");

  setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 60000);
};

const descargarAdjuntoRetiroBackend = async (
  idAdjunto,
  nombreArchivo = "adjunto.pdf"
) => {
  const res = await fetch(
    `${API_BASE}/rrll/adjuntos/${idAdjunto}/descargar`,
    {
      method: "GET",
    }
  );

 if (!res.ok) {
  const errorData = await res.json().catch(() => null);
  const mensaje =
    errorData?.detail || "No se pudo descargar el adjunto.";
  throw new Error(mensaje);
}

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 60000);
};

const consultarMotivoRRLLBackend = async (idRetiroLaboral) => {
  const res = await fetch(
    `${API_BASE}/rrll/retiro/${idRetiroLaboral}/motivo-rrll`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (res.status === 404) return null;

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      data?.detail || "No se pudo consultar la validación oficial de RRLL."
    );
  }

  return data;
};

const cargarMotivoRRLLDesdeBackend = async (idRetiroLaboral) => {
  if (!idRetiroLaboral) {
    setMotivoRRLLData(null);
    setDescripcionRetiroRRLL("");
    return;
  }

  try {
    setLoadingMotivoRRLL(true);
    setMensajeMotivoRRLL({ tipo: "", texto: "" });

    const data = await consultarMotivoRRLLBackend(idRetiroLaboral);

    setMotivoRRLLData(data);
    setDescripcionRetiroRRLL(data?.DescripcionRetiroRRLL || "");
  } catch (error) {
    console.error("Error cargando validación oficial de RRLL:", error);
    setMotivoRRLLData(null);
    setDescripcionRetiroRRLL("");
    setMensajeMotivoRRLL({
      tipo: "error",
      texto:
        error?.message ||
        "No se pudo cargar la validación oficial del motivo de retiro.",
    });
  } finally {
    setLoadingMotivoRRLL(false);
  }
};

const guardarMotivoRRLL = async () => {
  try {
    if (!form.idRetiroLaboral) {
      throw new Error("No existe un retiro laboral para guardar la validación.");
    }

    const cabeceraEntrevista = entrevistaRetiroData?.cabecera || null;
    const respuestasEntrevista = entrevistaRetiroData?.respuestas || [];
    const entrevistaDiligenciada =
      !!cabeceraEntrevista?.IdEntrevistaRetiro &&
      respuestasEntrevista.length > 0;

    if (!entrevistaDiligenciada) {
      throw new Error(
        "La entrevista aún no ha sido diligenciada por el trabajador."
      );
    }

    if (retiroBloqueado) {
      throw new Error(
        "El retiro se encuentra bloqueado y no permite modificaciones."
      );
    }

    const descripcion = String(descripcionRetiroRRLL || "").trim();

    if (descripcion.length < 3) {
      throw new Error(
        "El motivo oficial validado por RRLL debe tener al menos 3 caracteres."
      );
    }

    setGuardandoMotivoRRLL(true);
    setMensajeMotivoRRLL({ tipo: "", texto: "" });

    const res = await fetch(
      `${API_BASE}/rrll/retiro/${form.idRetiroLaboral}/motivo-rrll`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          DescripcionRetiroRRLL: descripcion,
          UsuarioValidacionRRLL: "RRLL",
        }),
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(
        data?.detail || "No se pudo guardar la validación oficial de RRLL."
      );
    }

    setMotivoRRLLData(data);
    setDescripcionRetiroRRLL(data?.DescripcionRetiroRRLL || descripcion);
    setMensajeMotivoRRLL({
      tipo: "exito",
      texto: "La validación oficial de RRLL fue guardada correctamente.",
    });
  } catch (error) {
    console.error("Error guardando validación oficial de RRLL:", error);
    setMensajeMotivoRRLL({
      tipo: "error",
      texto:
        error?.message ||
        "No se pudo guardar la validación oficial del motivo de retiro.",
    });
  } finally {
    setGuardandoMotivoRRLL(false);
  }
};

const consultarEntrevistaRetiroBackend = async (idRetiroLaboral) => {
  const res = await fetch(`${API_BASE_ENTREVISTA}/entrevista-retiro/${idRetiroLaboral}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  if (res.status === 404) return null;

  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "No se pudo consultar la entrevista de retiro.");
  }

  return await res.json();
};

const cargarEntrevistaRetiroDesdeBackend = async (idRetiroLaboral) => {
  if (!idRetiroLaboral) {
    setEntrevistaRetiroData(null);
    return;
  }

  try {
    setLoadingEntrevistaRetiro(true);
    const resp = await consultarEntrevistaRetiroBackend(idRetiroLaboral);
    setEntrevistaRetiroData(resp?.data ?? null);
  } catch (error) {
    console.error("Error cargando entrevista de retiro:", error);
    setEntrevistaRetiroData(null);
  } finally {
    setLoadingEntrevistaRetiro(false);
  }
};

const verPdfEntrevistaRetiro = (idRetiroLaboral) => {
  if (!idRetiroLaboral) return;
  const url = `${API_BASE_ENTREVISTA}/entrevista-retiro/${idRetiroLaboral}/pdf`;
  window.open(url, "_blank", "noopener,noreferrer");
};

const descargarPdfEntrevistaRetiro = async (idRetiroLaboral) => {
  if (!idRetiroLaboral) return;

  const res = await fetch(
    `${API_BASE_ENTREVISTA}/entrevista-retiro/${idRetiroLaboral}/pdf`,
    {
      method: "GET",
      headers: {
        Accept: "application/pdf",
      },
    }
  );

  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "No se pudo descargar el PDF de la entrevista.");
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `entrevista_retiro_${idRetiroLaboral}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 60000);
};

const generarQrEntrevistaRetiro = async (idRetiroLaboral) => {
  try {
    if (!idRetiroLaboral) {
      setQrEntrevistaInfo({
        open: true,
        link: "",
        mensaje: "No existe IdRetiroLaboral para generar el enlace de la entrevista.",
      });
      return;
    }

    const res = await fetch(
      `${API_BASE_ENTREVISTA}/entrevista-retiro/generar-token/${idRetiroLaboral}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!res.ok) {
      const msg = await res.text().catch(() => "");
      throw new Error(msg || "No se pudo generar el token de entrevista.");
    }

    const data = await res.json();

    const linkFormulario =
      data?.data?.LinkFormulario ||
      data?.data?.linkFormulario ||
      data?.linkFormulario ||
      "";

    setQrEntrevistaInfo({
      open: true,
      link: linkFormulario,
     mensaje: linkFormulario
  ? "Escanee este código QR con el celular del trabajador para diligenciar la entrevista."
  : "Código QR generado correctamente.",
    });
  } catch (error) {
    console.error("Error generando QR de entrevista:", error);
    setQrEntrevistaInfo({
      open: true,
      link: "",
      mensaje: error.message || "No se pudo generar el QR de la entrevista.",
    });
  }
};
const actualizarDetalleRetiroBackend = async ({
  idRetiroLaboral,
  idTipificacionRetiro,
  observacionRetiro,
  devolucionCarnet,
  retiroLegalizado,
  usuarioActualizacion = "RRLL",
}) => {
  const res = await fetch(
    `${API_BASE}/retiros-laborales/${idRetiroLaboral}/detalle`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        IdTipificacionRetiro: idTipificacionRetiro,
        ObservacionRetiro: observacionRetiro,
        DevolucionCarnet: devolucionCarnet,
        RetiroLegalizado: retiroLegalizado,
        UsuarioActualizacion: usuarioActualizacion,
      }),
    }
  );

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.detail || "No se pudo actualizar el detalle del retiro.");
  }

  return data;
};

const consultarDetalleRetiroBackend = async (idRetiroLaboral) => {
  const res = await fetch(`${API_BASE}/retiros-laborales/${idRetiroLaboral}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "No se pudo consultar el detalle del retiro.");
  }

  return await res.json();
};


const generarPrimerLlamadoBackend = async (idRetiroLaboral) => {
  const res = await fetch(
    `${API_BASE}/retiros-laborales/${idRetiroLaboral}/documentos/primer-llamado/generar`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "No se pudo generar el primer llamado.");
  }

  return await res.json();
};

const generarSegundoLlamadoBackend = async (idRetiroLaboral) => {
  const res = await fetch(
    `${API_BASE}/retiros-laborales/${idRetiroLaboral}/documentos/segundo-llamado/generar`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "No se pudo generar el segundo llamado.");
  }

  return await res.json();
};

const generarCartaFinalizacionBackend = async (idRetiroLaboral) => {
  const res = await fetch(
    `${API_BASE}/retiros-laborales/${idRetiroLaboral}/documentos/carta-finalizacion/generar`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "No se pudo generar la carta de finalización.");
  }

  return await res.json();
};

const generarPaqueteRetiroBackend = async (idRetiroLaboral) => {
  const res = await fetch(
    `${API_BASE}/retiros-laborales/${idRetiroLaboral}/documentos/paquete-retiro/generar`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "No se pudo generar el paquete de retiro.");
  }

  return await res.json();
};

const handleActualizarEstadoProceso = async () => {
  try {
    setMsgActualizar("");
    setErrorBuscar("");

    if (!API_BASE) {
      setMsgActualizar("No se encontró VITE_API_BASE_URL en el .env");
      return;
    }

    if (!form?.idRetiroLaboral) {
      setMsgActualizar("No se encontró el IdRetiroLaboral para actualizar el estado.");
      return;
    }

    if (estadoSeleccionado === "CERRADO" && !esNuncaIngreso) {
      const keyPazYSalvo = keyFromLabel(`${form.motivoRetiro}_PAZ Y SALVO`);
      const pazYSalvoBackend = adjuntosBackend[keyPazYSalvo];
      const pazYSalvoLocal = adjuntos[keyPazYSalvo];

      if (!pazYSalvoBackend && !pazYSalvoLocal) {
        setMsgActualizar("Debe adjuntar el Paz y Salvo antes de cerrar el proceso.");
        return;
      }
    }

    setLoadingActualizar(true);

    const esEnvioNomina = estadoSeleccionado === "CERRADO";

    const estadoCasoRRLL = esEnvioNomina ? "ENVIADO_NOMINA" : "ABIERTO";
    const idEstadoProceso = esEnvioNomina ? 32 : 30;
    const fechaActual = new Date().toISOString();

    const payload = {
      EstadoCasoRRLL: estadoCasoRRLL,
      IdEstadoProceso: idEstadoProceso,
      FechaCierre: esEnvioNomina ? fechaActual : null,
      FechaEnvioNomina: esEnvioNomina ? fechaActual : null,
      UsuarioActualizacion: "RRLL",
    };

    const res = await fetch(
      `${API_BASE}/retiros-laborales/${form.idRetiroLaboral}/estado`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (!res.ok) {
      const msg = await res.text().catch(() => "");
      throw new Error(msg || "No se pudo actualizar el estado del proceso.");
    }

    const data = await res.json();

    if (data?.success) {
      setEstadoProceso(estadoCasoRRLL);
      setOwnerProceso(estadoCasoRRLL === "ENVIADO_NOMINA" ? "NOMINA" : "RRLL");
      setMsgActualizar("✅ Estado del proceso actualizado correctamente.");
    } else {
      setMsgActualizar("No fue posible actualizar el estado del proceso.");
    }
  } catch (error) {
    console.error("Error al actualizar estado del proceso:", error);
    setMsgActualizar(error?.message || "Ocurrió un error al actualizar el estado del proceso.");
  } finally {
    setLoadingActualizar(false);
  }
};



const HORARIOS_SOLICITUD_VIERNES = [
  { value: "07:10|07:50", label: "07:10 a. m. - 07:50 a. m." },
  { value: "07:50|08:30", label: "07:50 a. m. - 08:30 a. m." },
  { value: "08:30|09:10", label: "08:30 a. m. - 09:10 a. m." },
  { value: "09:10|09:50", label: "09:10 a. m. - 09:50 a. m." },
  { value: "09:50|10:30", label: "09:50 a. m. - 10:30 a. m." },
  { value: "10:30|11:10", label: "10:30 a. m. - 11:10 a. m." },
  { value: "11:10|11:50", label: "11:10 a. m. - 11:50 a. m." },
  { value: "11:50|12:30", label: "11:50 a. m. - 12:30 p. m." },
  { value: "14:00|14:40", label: "02:00 p. m. - 02:40 p. m." },
  { value: "14:40|15:20", label: "02:40 p. m. - 03:20 p. m." },
  { value: "15:20|16:00", label: "03:20 p. m. - 04:00 p. m." },
];

const formatearFechaSolicitud = (fecha) => {
  if (!fecha) return "Sin fecha";

  const partes = String(fecha).slice(0, 10).split("-");
  if (partes.length !== 3) return fecha;

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
};

const obtenerMensajeErrorApi = (data, mensajeDefecto) => {
  if (typeof data?.detail === "string") return data.detail;
  if (data?.detail?.mensaje) return data.detail.mensaje;
  if (data?.message) return data.message;
  return mensajeDefecto;
};

const cargarSolicitudesViernes = async () => {
  try {
    setLoadingSolicitudesViernes(true);
    setErrorSolicitudesViernes("");

    const response = await fetch(
      `${API_BASE}/solicitudes-autorizacion-agenda-disciplinaria/pendientes`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      }
    );

    const data = await response.json().catch(() => []);

    if (!response.ok) {
      throw new Error(
        obtenerMensajeErrorApi(
          data,
          "No fue posible consultar las solicitudes pendientes."
        )
      );
    }

    const solicitudesBase = Array.isArray(data) ? data : [];

    const solicitudesEnriquecidas = await Promise.all(
      solicitudesBase.map(async (solicitud) => {
        const nombreBackend = String(
          solicitud?.NombreCompleto || ""
        ).trim();

        const numeroBackend = String(
          solicitud?.NumeroDocumento || ""
        ).trim();

        const tipoBackend = String(
          solicitud?.TipoDocumento || ""
        ).trim();

        if (nombreBackend || numeroBackend) {
          return {
            ...solicitud,
            NombreCompletoTrabajador:
              nombreBackend ||
              `Registro #${solicitud.IdRegistroPersonal}`,
            NumeroDocumentoTrabajador: numeroBackend,
            TipoDocumentoTrabajador: tipoBackend || "CC",
          };
        }

        try {
          const idProceso = solicitud?.IdProcesoDisciplinario;

          if (!idProceso) {
            return solicitud;
          }

          const respuestaExpediente = await fetch(
            `${API_BASE}/procesos-disciplinarios/${idProceso}/expediente`,
            {
              method: "GET",
              headers: {
                Accept: "application/json",
              },
            }
          );

          if (!respuestaExpediente.ok) {
            return solicitud;
          }

          const expediente = await respuestaExpediente.json();
          const trabajador =
            expediente?.trabajador ||
            expediente?.Trabajador ||
            expediente?.datosTrabajador ||
            expediente?.RegistroPersonal ||
            expediente;

          const nombreCompleto = String(
            trabajador?.NombreCompleto ||
              expediente?.NombreCompleto ||
              `${trabajador?.Nombres || expediente?.Nombres || ""} ${
                trabajador?.Apellidos || expediente?.Apellidos || ""
              }`
          ).trim();

          const numeroDocumento = String(
            trabajador?.NumeroDocumento ||
              trabajador?.NumeroIdentificacion ||
              trabajador?.Identificacion ||
              expediente?.NumeroDocumento ||
              expediente?.NumeroIdentificacion ||
              expediente?.Identificacion ||
              ""
          ).trim();

          const tiposDocumento = {
            1: "CC",
            2: "CE",
            3: "PPT",
            4: "TI",
          };

          const tipoDocumento = String(
            trabajador?.TipoDocumento ||
              trabajador?.NombreTipoIdentificacion ||
              expediente?.TipoDocumento ||
              expediente?.NombreTipoIdentificacion ||
              tiposDocumento[
                Number(
                  trabajador?.IdTipoIdentificacion ||
                    expediente?.IdTipoIdentificacion
                )
              ] ||
              "CC"
          ).trim();

          return {
            ...solicitud,
            NombreCompletoTrabajador:
              nombreCompleto ||
              `Registro #${solicitud.IdRegistroPersonal}`,
            NumeroDocumentoTrabajador: numeroDocumento,
            TipoDocumentoTrabajador: tipoDocumento || "CC",
          };
        } catch (error) {
          console.error(
            "No fue posible consultar el trabajador de la solicitud:",
            error
          );

          return solicitud;
        }
      })
    );

    setSolicitudesViernes(solicitudesEnriquecidas);
  } catch (error) {
    console.error("Error consultando solicitudes de viernes:", error);
    setSolicitudesViernes([]);
    setErrorSolicitudesViernes(
      error?.message || "No fue posible consultar las solicitudes pendientes."
    );
  } finally {
    setLoadingSolicitudesViernes(false);
  }
};

useEffect(() => {
  if (step === "solicitudes_viernes") {
    cargarSolicitudesViernes();
  }
}, [step]);

const abrirDecisionSolicitud = (solicitud, accion) => {
  setSolicitudSeleccionada(solicitud);
  setAccionSolicitud(accion);
  setHorarioSolicitud("");
  setObservacionSolicitud("");
};

const cerrarDecisionSolicitud = () => {
  if (procesandoSolicitud) return;

  setSolicitudSeleccionada(null);
  setAccionSolicitud("");
  setHorarioSolicitud("");
  setObservacionSolicitud("");
};

const resolverSolicitudViernes = async () => {
  if (!solicitudSeleccionada?.IdSolicitudAutorizacion) return;

  if (accionSolicitud === "aprobar" && !horarioSolicitud) {
    alert("Debe seleccionar el horario que se habilitará.");
    return;
  }

  if (
    accionSolicitud === "rechazar" &&
    observacionSolicitud.trim().length < 5
  ) {
    alert("Debe escribir el motivo del rechazo.");
    return;
  }

  try {
    setProcesandoSolicitud(true);

    const idSolicitud = solicitudSeleccionada.IdSolicitudAutorizacion;
    const endpoint =
      accionSolicitud === "aprobar"
        ? `${API_BASE}/solicitudes-autorizacion-agenda-disciplinaria/${idSolicitud}/aprobar`
        : `${API_BASE}/solicitudes-autorizacion-agenda-disciplinaria/${idSolicitud}/rechazar`;

    let body;

    if (accionSolicitud === "aprobar") {
      const [horaInicio, horaFin] = horarioSolicitud.split("|");

      body = {
        HoraInicio: horaInicio,
        HoraFin: horaFin,
        UsuarioResuelve: "rrll",
        ObservacionResolucion: observacionSolicitud.trim() || null,
      };
    } else {
      body = {
        UsuarioResuelve: "rrll",
        ObservacionResolucion: observacionSolicitud.trim(),
      };
    }

    const response = await fetch(endpoint, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        obtenerMensajeErrorApi(
          data,
          accionSolicitud === "aprobar"
            ? "No fue posible aprobar la solicitud."
            : "No fue posible rechazar la solicitud."
        )
      );
    }

    alert(
      accionSolicitud === "aprobar"
        ? "Solicitud aprobada correctamente. El viernes y horario quedaron habilitados."
        : "Solicitud rechazada correctamente."
    );

    cerrarDecisionSolicitud();
    await cargarSolicitudesViernes();
  } catch (error) {
    console.error("Error resolviendo solicitud de viernes:", error);
    alert(error?.message || "No fue posible resolver la solicitud.");
  } finally {
    setProcesandoSolicitud(false);
  }
};

if (step === "solicitudes_viernes") {
  return (
    <div className="p-4 md:p-6">
      <div className="bg-white rounded-2xl shadow-xl p-5 md:p-8 border-t-4 border-amber-500">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-700">
              Relaciones Laborales
            </p>
            <h2 className="text-2xl font-bold text-gray-800">
              Solicitudes de autorización para viernes
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Revise los casos críticos enviados por Operaciones y apruebe o rechace cada solicitud.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => setStep("inicio")}
            className="w-full md:w-auto"
          >
            Volver
          </Button>
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-semibold text-amber-900">
              Solicitudes pendientes
            </p>
            <p className="text-sm text-amber-800">
              Al aprobar, seleccione uno de los bloques de 40 minutos disponibles.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={cargarSolicitudesViernes}
            disabled={loadingSolicitudesViernes}
            className="w-full border-amber-400 text-amber-800 hover:bg-amber-100 md:w-auto"
          >
            {loadingSolicitudesViernes ? "Actualizando..." : "Actualizar"}
          </Button>
        </div>

        {errorSolicitudesViernes ? (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {errorSolicitudesViernes}
          </div>
        ) : null}

        {loadingSolicitudesViernes ? (
          <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-8 text-center text-gray-500">
            Consultando solicitudes pendientes...
          </div>
        ) : solicitudesViernes.length === 0 ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-8 text-center">
            <p className="font-semibold text-emerald-800">
              No hay solicitudes pendientes.
            </p>
            <p className="mt-1 text-sm text-emerald-700">
              Las nuevas solicitudes enviadas por Operaciones aparecerán aquí.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
            {solicitudesViernes.map((solicitud) => (
              <article
                key={solicitud.IdSolicitudAutorizacion}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Solicitud #{solicitud.IdSolicitudAutorizacion}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-gray-900">
                      Expediente disciplinario #{solicitud.IdProcesoDisciplinario}
                    </h3>
                  </div>

                  <span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                    {solicitud.EstadoSolicitud}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-gray-50 p-3">
                    <dt className="text-xs font-semibold text-gray-500">
                      Trabajador
                    </dt>
                    <dd className="mt-1 font-semibold text-gray-800">
                      <span className="block">
                        {solicitud.NombreCompletoTrabajador
                          ? String(solicitud.NombreCompletoTrabajador).toUpperCase()
                          : `Registro #${solicitud.IdRegistroPersonal}`}
                      </span>
                      <span className="mt-1 block text-sm font-medium text-gray-600">
                        {solicitud.NumeroDocumentoTrabajador
                          ? `${solicitud.TipoDocumentoTrabajador || "CC"} ${
                              solicitud.NumeroDocumentoTrabajador
                            }`
                          : `Registro #${solicitud.IdRegistroPersonal}`}
                      </span>
                    </dd>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-3">
                    <dt className="text-xs font-semibold text-gray-500">
                      Viernes solicitado
                    </dt>
                    <dd className="mt-1 font-semibold text-gray-800">
                      {formatearFechaSolicitud(solicitud.FechaSolicitada)}
                    </dd>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-3 sm:col-span-2">
                    <dt className="text-xs font-semibold text-gray-500">
                      Solicitado por
                    </dt>
                    <dd className="mt-1 font-semibold text-gray-800">
                      {solicitud.UsuarioSolicita || "Operaciones"}
                    </dd>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-3 sm:col-span-2">
                    <dt className="text-xs font-semibold text-gray-500">
                      Motivo
                    </dt>
                    <dd className="mt-1 text-sm leading-6 text-gray-700">
                      {solicitud.MotivoSolicitud}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => abrirDecisionSolicitud(solicitud, "rechazar")}
                    className="border-red-300 text-red-700 hover:bg-red-50"
                  >
                    Rechazar
                  </Button>

                  <Button
                    type="button"
                    onClick={() => abrirDecisionSolicitud(solicitud, "aprobar")}
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    Aprobar
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {solicitudSeleccionada ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl md:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  {accionSolicitud === "aprobar"
                    ? "Aprobar solicitud"
                    : "Rechazar solicitud"}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Expediente #{solicitudSeleccionada.IdProcesoDisciplinario} · Viernes{" "}
                  {formatearFechaSolicitud(solicitudSeleccionada.FechaSolicitada)}
                </p>
              </div>

              <button
                type="button"
                onClick={cerrarDecisionSolicitud}
                disabled={procesandoSolicitud}
                className="rounded-lg px-3 py-1 text-xl text-gray-500 hover:bg-gray-100"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            {accionSolicitud === "aprobar" ? (
              <div className="mt-5">
                <Label htmlFor="horario-solicitud-viernes">
                  Horario que se habilitará
                </Label>
                <select
                  id="horario-solicitud-viernes"
                  value={horarioSolicitud}
                  onChange={(event) => setHorarioSolicitud(event.target.value)}
                  className="mt-2 h-12 w-full rounded-md border border-gray-300 bg-white px-3 text-sm"
                >
                  <option value="">Seleccione un horario</option>
                  {HORARIOS_SOLICITUD_VIERNES.map((horario) => (
                    <option key={horario.value} value={horario.value}>
                      {horario.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="mt-5">
              <Label htmlFor="observacion-solicitud-viernes">
                {accionSolicitud === "aprobar"
                  ? "Observación de RRLL (opcional)"
                  : "Motivo del rechazo"}
              </Label>
              <textarea
                id="observacion-solicitud-viernes"
                value={observacionSolicitud}
                onChange={(event) => setObservacionSolicitud(event.target.value)}
                rows={4}
                placeholder={
                  accionSolicitud === "aprobar"
                    ? "Escriba una observación si aplica."
                    : "Explique por qué no se autoriza la atención del viernes."
                }
                className="mt-2 w-full rounded-md border border-gray-300 bg-white p-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button
                type="button"
                variant="outline"
                onClick={cerrarDecisionSolicitud}
                disabled={procesandoSolicitud}
              >
                Cancelar
              </Button>

              <Button
                type="button"
                onClick={resolverSolicitudViernes}
                disabled={procesandoSolicitud}
                className={
                  accionSolicitud === "aprobar"
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-red-600 text-white hover:bg-red-700"
                }
              >
                {procesandoSolicitud
                  ? "Guardando..."
                  : accionSolicitud === "aprobar"
                    ? "Confirmar aprobación"
                    : "Confirmar rechazo"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

if (step === "procesos_disciplinarios") {
  return (
    <ProcesosDisciplinariosView
      onBack={() => {
        setIdProcesoAgenda(null);
        setStep("inicio");
      }}
      idProcesoDesdeAgenda={idProcesoAgenda}
    />
  );
}

if (step === "indicadores_procesos_disciplinarios") {
  return (
    <IndicadoresProcesosDisciplinariosView
      onBack={() => {
        setIdProcesoAgenda(null);
        setStep("inicio");
      }}
    />
  );
}

if (step === "agenda_disciplinaria") {
  return (
    <AgendaDisciplinariaView
      onVolver={() => {
        setIdProcesoAgenda(null);
        setStep("inicio");
      }}
      onAbrirAgendaGeneral={() => {
        setIdProcesoAgenda(null);
        setStep("agenda_general_rrll");
      }}
      onAbrirProceso={(idProceso) => {
        setIdProcesoAgenda(idProceso);
        setStep("procesos_disciplinarios");
      }}
    />
  );
}

if (step === "agenda_general_rrll") {
  return (
    <AgendaGeneralRRLLView
      onVolver={() => {
        setIdProcesoAgenda(null);
        setStep("agenda_disciplinaria");
      }}
      onAbrirProceso={(idProceso) => {
        setIdProcesoAgenda(idProceso);
        setStep("procesos_disciplinarios");
      }}
    />
  );
}

  const handleDescargarExcelDisciplinarios = async () => {
    try {
      if (
        !fechaInicioExcelDisciplinarios ||
        !fechaFinExcelDisciplinarios
      ) {
        alert("Debes seleccionar ambas fechas.");
        return;
      }

      if (
        fechaInicioExcelDisciplinarios >
        fechaFinExcelDisciplinarios
      ) {
        alert(
          "La fecha de inicio no puede ser mayor que la fecha final."
        );
        return;
      }

      const url =
        `${API_BASE}/rrll-excel/exportar-procesos-disciplinarios` +
        `?fecha_inicio=${fechaInicioExcelDisciplinarios}` +
        `&fecha_fin=${fechaFinExcelDisciplinarios}`;

      const response = await fetch(url, {
        method: "GET",
      });

      if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
          errorText ||
            "No se pudo descargar el Excel de procesos disciplinarios."
        );
      }

      const blob = await response.blob();

      const contentDisposition =
        response.headers.get("Content-Disposition") || "";

      const matchNombre = contentDisposition.match(
        /filename="?([^"]+)"?/i
      );

      const nombreArchivo =
        matchNombre?.[1] ||
        `reporte_procesos_disciplinarios_${fechaInicioExcelDisciplinarios}_a_${fechaFinExcelDisciplinarios}.xlsx`;

      const objectUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = nombreArchivo;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(objectUrl);
    } catch (error) {
      console.error(
        "Error al descargar Excel de procesos disciplinarios:",
        error
      );

      alert(
        error?.message ||
          "No se pudo descargar el Excel de procesos disciplinarios."
      );
    }
  };


  // --------------------------
  // PORTADA DEL MÓDULO RRLL
  // --------------------------
  if (step === "inicio") {
    return (
      <div className="w-full min-w-0 px-0 py-3 sm:p-4 md:p-6 xl:w-[calc(100%+12rem)] xl:-ml-24">
        <div className="min-w-0 w-full rounded-2xl border-t-4 border-emerald-600 bg-white p-3 shadow-xl sm:p-5 md:p-8">
          <div className="mb-6">
            <p className="text-sm font-semibold text-emerald-700">
              Talento Humano
            </p>

            <h2 className="text-2xl font-bold text-gray-800">
              Relaciones Laborales
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Seleccione el proceso que desea gestionar.
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 sm:p-6">
            <div className="mb-5">
              <h3 className="text-lg font-bold text-gray-800">
                Gestión de Relaciones Laborales
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Acceda a los procesos de retiros, gestión disciplinaria o panel gerencial.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <button
                type="button"
                onClick={() => setStep("retiros_inicio")}
                className="group min-w-0 w-full rounded-2xl border border-emerald-200 bg-white p-4 text-left transition hover:border-emerald-400 hover:shadow-md sm:p-6"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-lg font-bold text-emerald-700">
                  R
                </div>

                <p className="text-lg font-bold text-emerald-700">
                  Retiros
                </p>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Gestión de retiros, documentación, indicadores y reportes.
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate("/relaciones-laborales/procesos-disciplinarios")
                }
                className="group min-w-0 w-full rounded-2xl border border-blue-200 bg-white p-4 text-left transition hover:border-blue-400 hover:shadow-md sm:p-6"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-blue-700">
                  PD
                </div>

                <p className="text-lg font-bold text-blue-700">
                  Procesos Disciplinarios
                </p>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Agenda, indicadores, autorizaciones y reportes disciplinarios.
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigate("/panel-gerencial-rrll")}
                className="group min-w-0 w-full rounded-2xl border border-slate-300 bg-white p-4 text-left transition hover:border-slate-500 hover:shadow-md sm:p-6"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-lg font-bold text-slate-700">
                  PG
                </div>

                <p className="text-lg font-bold text-slate-700">
                  Panel Gerencial
                </p>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Consulta consolidada para seguimiento y control gerencial.
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --------------------------
  // VISTA INICIAL DE RETIROS
  // --------------------------
  if (step === "retiros_inicio") {
    const abiertosOperaciones = bandejaRetirosRRLL.abiertos_operaciones || [];
    const recibidosOperaciones = bandejaRetirosRRLL.cerrados_operaciones || [];
    const estadoBandeja = (retiro) => String(retiro?.EstadoCasoRRLL || "").trim().toUpperCase();
    const cerradosOperaciones = recibidosOperaciones.filter((retiro) => estadoBandeja(retiro) === "ABIERTO");
    const enviadosNomina = recibidosOperaciones.filter((retiro) => ["ENVIADO_NOMINA", "CERRADO"].includes(estadoBandeja(retiro)));
    // Los DEVUELTO_NOMINA conservan su bandeja independiente existente.
    const tabsRetiros = [
      { id: "ABIERTOS_OPERACIONES", label: "Abiertos en Operaciones", rows: abiertosOperaciones, mensaje: "Estos trabajadores todavía están siendo gestionados por Operaciones. La información es únicamente de consulta para Relaciones Laborales.", vacio: "No hay retiros abiertos actualmente en Operaciones.", accion: "En Operaciones · Solo consulta" },
      { id: "CERRADOS_OPERACIONES", label: "Cerrados por Operaciones", rows: cerradosOperaciones, mensaje: "Estos procesos fueron recibidos por Relaciones Laborales y están pendientes de gestión. Selecciona Gestionar para continuar el retiro.", vacio: "No hay retiros pendientes de gestión en RRLL.", accion: "Gestionar" },
      { id: "CANCELADOS", label: "Cancelados por Operaciones", rows: bandejaRetirosRRLL.cancelados || [], mensaje: "Histórico de cancelaciones. Solo consulta.", vacio: "No hay retiros cancelados.", accion: "Ver" },
      { id: "ENVIADOS_NOMINA", label: "Enviados a Nómina", rows: enviadosNomina, mensaje: "Histórico de retiros enviados a Nómina, pendientes y finalizados. Información de solo consulta.", vacio: "No hay retiros enviados a Nómina.", accion: "Ver" },
    ];
    const tabActual = tabsRetiros.find((tab) => tab.id === tabBandejaRetirosRRLL) || tabsRetiros[0];
    const retirosBase = tabActual.rows;

    const terminoBusquedaBandeja = String(busquedaBandejaRetirosRRLL || "")
      .trim()
      .toLowerCase();

    const retirosFiltrados = retirosBase.filter((retiro) => {
      if (!terminoBusquedaBandeja) return true;

      const nombreCompleto = String(
        retiro?.NombreCompleto ||
          `${retiro?.Nombres || ""} ${retiro?.Apellidos || ""}`
      )
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      const identificacion = String(retiro?.NumeroIdentificacion || "")
        .trim()
        .toLowerCase();

      return (
        nombreCompleto.includes(terminoBusquedaBandeja) ||
        identificacion.includes(terminoBusquedaBandeja)
      );
    });

    const RETIROS_POR_PAGINA = 10;
    const totalPaginasBandeja = Math.max(
      1,
      Math.ceil(retirosFiltrados.length / RETIROS_POR_PAGINA)
    );
    const paginaActualBandeja = Math.min(
      paginaBandejaRetirosRRLL,
      totalPaginasBandeja
    );
    const indiceInicioBandeja =
      (paginaActualBandeja - 1) * RETIROS_POR_PAGINA;
    const retirosMostrados = retirosFiltrados.slice(
      indiceInicioBandeja,
      indiceInicioBandeja + RETIROS_POR_PAGINA
    );

    const formatearFechaBandeja = (fecha) => {
      if (!fecha) return "Sin fecha";
      try {
        return new Date(fecha).toLocaleString("es-CO", {
          timeZone: "America/Bogota",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        });
      } catch (error) {
        return String(fecha);
      }
    };

    return (
      <div className="w-full min-w-0 px-0 py-3 sm:p-4 md:p-6 xl:w-[calc(100%+12rem)] xl:-ml-24">
        {consultaHistorica && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Consulta histórica del retiro">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Detalle del retiro · Solo consulta</h2>
                <Button type="button" variant="outline" onClick={() => setConsultaHistorica(null)}>Cerrar</Button>
              </div>
              <p className="mt-3 font-semibold">{consultaHistorica.retiro.NombreCompleto} · {consultaHistorica.retiro.NumeroIdentificacion}</p>
              {consultaHistorica.loading && <p className="mt-4">Consultando retiro...</p>}
              {consultaHistorica.error && <p className="mt-4 text-red-700">{consultaHistorica.error}</p>}
              {consultaHistorica.detalle && (
                <>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    {[
                      ["Proceso", consultaHistorica.detalle.IdRetiroLaboral],
                      ["Empresa", consultaHistorica.detalle.NombreEmpresa],
                      ["Cliente", consultaHistorica.detalle.NombreCliente],
                      ["Motivo", consultaHistorica.detalle.NombreMotivoRetiro],
                      ["Estado", consultaHistorica.detalle.EstadoCasoRRLL === "CERRADO" ? "Finalizado" : consultaHistorica.detalle.EstadoCasoRRLL],
                      ["Fecha retiro", toDateInput(consultaHistorica.detalle.FechaRetiro)],
                      ["Envío desde Operaciones a RRLL", formatearFechaBandeja(consultaHistorica.retiro.FechaEnvioOperaciones)],
                      ["Fecha registrada en Nómina", formatearFechaBandeja(consultaHistorica.detalle.FechaEnvioNomina)],
                      ["Fecha cierre", formatearFechaBandeja(consultaHistorica.detalle.FechaCierre)],
                      ["Observación general", consultaHistorica.detalle.ObservacionGeneral],
                      ["Observación retiro", consultaHistorica.detalle.ObservacionRetiro],
                      ["Observación Nómina", consultaHistorica.detalle.ObservacionNomina],
                    ].map(([label, value]) => <div key={label} className="rounded-lg bg-gray-50 p-3 break-words"><dt className="font-semibold">{label}</dt><dd>{value ?? "Sin información"}</dd></div>)}
                  </dl>
                  <h3 className="mt-5 font-bold">Entrevista de retiro</h3>
                  {consultaHistorica.entrevista?.error ? <p className="text-sm text-red-700">No se pudo consultar la entrevista.</p> : consultaHistorica.entrevista?.data ? (
                    <Button type="button" variant="outline" onClick={() => descargarPdfEntrevistaRetiro(consultaHistorica.retiro.IdRetiroLaboral).catch(error => window.alert(error.message))}>Descargar entrevista</Button>
                  ) : <p className="text-sm text-gray-500">Sin entrevista registrada.</p>}
                  <h3 className="mt-5 font-bold">Documentos adjuntos</h3>
                  {!consultaHistorica.adjuntos.length && <p className="text-sm text-gray-500">Sin adjuntos.</p>}
                  {consultaHistorica.adjuntos.map(file => (
                    <div key={file.IdRetiroLaboralAdjunto} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                      <span className="break-all">{file.NombreArchivoOriginal || file.NombreArchivo || "Documento"}</span>
                      <Button type="button" variant="outline" size="sm" onClick={() => downloadBackendAdjunto(API_BASE, file).catch(error => window.alert(error.message))}>Descargar</Button>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        )}
        <div className="min-w-0 w-full rounded-2xl border-t-4 border-emerald-600 bg-white p-3 shadow-xl sm:p-5 md:p-8">
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <button type="button" onClick={() => setStep("retiros")} className="text-left bg-white rounded-xl border border-emerald-200 p-5 hover:border-emerald-400 hover:shadow-sm transition">
              <p className="font-bold text-emerald-700">Retiros</p>
              <p className="mt-1 text-xs text-gray-500">Gestión de retiros y documentación.</p>
            </button>
            <button type="button" onClick={() => navigate("/indicadores-rrll")} className="text-left bg-white rounded-xl border border-emerald-200 p-5 hover:border-emerald-400 hover:shadow-sm transition">
              <p className="font-bold text-emerald-700">Indicadores de Retiros</p>
              <p className="mt-1 text-xs text-gray-500">Consulta y seguimiento de los indicadores del proceso de retiro.</p>
            </button>
          </div>
            {/* ========================================================= */}
            {/* EXCEL DE RETIROS */}
            {/* ========================================================= */}

            <div className="mt-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="text-base font-bold text-emerald-700">
                  Excel de Retiros
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  Descarga el reporte de retiros dentro del rango de fechas
                  seleccionado.
                </p>
              </div>

              <div className="flex flex-col gap-4 md:flex-row md:items-end">
                <div className="w-full md:w-auto">
                  <Label className="text-sm font-medium text-gray-700">
                    Fecha inicio:
                  </Label>

                  <Input
                    type="date"
                    value={fechaInicioExcel}
                    onChange={(e) =>
                      setFechaInicioExcel(e.target.value)
                    }
                    className="mt-2 h-12 w-full bg-white md:w-[190px]"
                  />
                </div>

                <div className="w-full md:w-auto">
                  <Label className="text-sm font-medium text-gray-700">
                    Fecha fin:
                  </Label>

                  <Input
                    type="date"
                    value={fechaFinExcel}
                    onChange={(e) =>
                      setFechaFinExcel(e.target.value)
                    }
                    className="mt-2 h-12 w-full bg-white md:w-[190px]"
                  />
                </div>

                <div className="w-full md:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleDescargarExcel}
                    className="h-12 w-full border-emerald-500 text-emerald-700 hover:bg-emerald-50 md:w-[220px]"
                  >
                    Descargar Excel
                  </Button>
                </div>
              </div>
            </div>
          <section className="my-6 overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-50 px-5 py-4">
              <div>
                <h3 className="font-bold text-gray-900">Devueltos por Nómina ({loadingDevueltosNomina ? "..." : retirosDevueltosNomina.length})</h3>
                <p className="text-xs text-gray-600">Procesos que requieren corrección por parte de Relaciones Laborales.</p>
              </div>
              <Button type="button" variant="outline" onClick={cargarRetirosDevueltosNomina} disabled={loadingDevueltosNomina}>{loadingDevueltosNomina ? "Actualizando..." : "Actualizar"}</Button>
            </div>
            {errorDevueltosNomina && <p className="p-4 text-sm text-red-700">{errorDevueltosNomina}</p>}
            {loadingDevueltosNomina ? <p className="p-4 text-sm text-gray-500">Consultando devoluciones de Nómina...</p> : (
              <div className="divide-y divide-gray-100">
                {retirosDevueltosNomina.map((retiro) => (
                  <div key={retiro.IdRetiroLaboral} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0 flex-1 break-words text-sm">
                      <p className="font-semibold">{retiro.NombreCompleto || `${retiro.Nombres || ""} ${retiro.Apellidos || ""}`.trim() || "Sin información"}</p>
                      <p>Identificación: {retiro.NumeroIdentificacion || "Sin información"}</p>
                      <p>Fecha devolución: {formatearFechaBandeja(retiro.FechaDevolucionNomina || retiro.FechaObservacionNomina)}</p>
                      <p className="whitespace-pre-wrap">Motivo: {retiro.MotivoDevolucion || retiro.ObservacionNomina || "Sin motivo registrado"}</p>
                    </div>
                    <Button type="button" size="sm" disabled={loadingBuscar} onClick={() => gestionarRetiroDevuelto(retiro)}>Gestionar</Button>
                  </div>
                ))}
                {!retirosDevueltosNomina.length && !errorDevueltosNomina && <p className="p-5 text-center text-sm text-gray-500">No hay retiros devueltos por Nómina pendientes de gestión.</p>}
              </div>
            )}
          </section>
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-800 sm:text-2xl">Retiros recibidos</h2>
              <p className="mt-1 text-sm text-gray-500">
                Seguimiento de los retiros iniciados por Operaciones y gestión de los casos enviados a Relaciones Laborales.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={cargarBandejaRetirosRRLL}
              disabled={loadingBandejaRetirosRRLL}
              className="w-full border-emerald-500 text-emerald-700 hover:bg-emerald-50 sm:w-auto"
            >
              {loadingBandejaRetirosRRLL ? "Actualizando..." : "Actualizar"}
            </Button>
          </div>

          <div className="mt-6 border-b border-gray-200">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-8">
              {tabsRetiros.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setTabBandejaRetirosRRLL(tab.id);
                    setPaginaBandejaRetirosRRLL(1);
                  }}
                  className={`border-b-2 px-1 pb-3 text-sm font-semibold transition ${
                    tabBandejaRetirosRRLL === tab.id
                      ? "border-emerald-600 text-emerald-700"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {tab.label} ({tab.rows.length})
                </button>
              ))}
            </div>
          </div>

          <div className={`mt-5 rounded-xl border px-4 py-3 text-sm ${
            tabBandejaRetirosRRLL === "CERRADOS_OPERACIONES"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-blue-200 bg-blue-50 text-blue-800"
          }`}>
            {tabActual.mensaje}
          </div>

          {errorBandejaRetirosRRLL && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorBandejaRetirosRRLL}
            </div>
          )}

          <div className="mt-5">
            <Input
              type="text"
              value={busquedaBandejaRetirosRRLL}
              onChange={(event) => {
                setBusquedaBandejaRetirosRRLL(event.target.value);
                setPaginaBandejaRetirosRRLL(1);
              }}
              placeholder="Buscar por nombre o número de identificación..."
              className="h-11 min-w-0 w-full"
            />
          </div>

          {/* En celular, los retiros se presentan como tarjetas; la tabla de escritorio se conserva. */}
          <div className="mt-6 space-y-3 md:hidden">
            {loadingBandejaRetirosRRLL && (
              <p className="rounded-xl border bg-white p-5 text-center text-sm text-gray-500">Consultando retiros...</p>
            )}
            {!loadingBandejaRetirosRRLL && retirosMostrados.map((retiro) => {
              const nombreCompleto = retiro?.NombreCompleto ||
                `${retiro?.Nombres || ""} ${retiro?.Apellidos || ""}`.replace(/\\s+/g, " ").trim() ||
                "Sin información";
              const empresaRetiro = getEmpresaContratanteInfo(retiro);
              const esDevueltoNomina = String(retiro?.EstadoCasoRRLL || "").toUpperCase() === "DEVUELTO_NOMINA";
              const pazCerrado = String(retiro?.EstadoPazYSalvo || "").toUpperCase() === "CERRADO";
              return (
                <article key={retiro?.IdRetiroLaboral} className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="min-w-0 flex-1 break-words text-sm font-bold text-gray-900">{String(nombreCompleto).toUpperCase()}</p>
                    <span className={`shrink-0 rounded-full border px-2 py-1 text-[11px] font-bold ${empresaRetiro.badgeClass}`}>{empresaRetiro.codigo}</span>
                  </div>
                  <p className="mt-1 text-xs text-gray-600">Identificación: <span className="font-semibold">{retiro?.NumeroIdentificacion || "Sin información"}</span></p>
                  {tabActual.id === "CANCELADOS" && <p className="mt-2 font-semibold text-red-700">Retiro #{retiro.IdRetiroLaboral} · CANCELADO</p>}
                  {esDevueltoNomina && <p className="mt-2 text-xs font-semibold text-amber-700">Devuelto por Nómina</p>}
                  <div className="mt-3 space-y-2 border-t border-gray-100 pt-3 text-xs">
                    <p className="break-words"><span className="font-semibold text-gray-600">Empresa:</span> {empresaRetiro.nombre}</p>
                    <p className="break-words"><span className="font-semibold text-gray-600">Cliente:</span> {retiro?.NombreCliente || "Sin información"}</p>
                    <p className="break-words"><span className="font-semibold text-gray-600">Motivo:</span> {retiro?.NombreMotivoRetiro || "Sin información"}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-gray-600">Paz y Salvo:</span>
                      <span className={`rounded-full px-2 py-1 font-semibold ${tabActual.id === "CANCELADOS" ? "bg-red-100 text-red-800" : pazCerrado ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"}`}>{retiro?.EstadoPazYSalvo || "SIN ESTADO"}</span>
                    </div>
                    <p className="break-words"><span className="font-semibold text-gray-600">{tabActual.id === "CANCELADOS" ? "Fecha cancelación:" : tabBandejaRetirosRRLL === "ABIERTOS_OPERACIONES" ? "Fecha proceso:" : "Fecha envío Operaciones:"}</span>{" "}
                      {formatearFechaBandeja(tabActual.id === "CANCELADOS" ? retiro.FechaCancelacion : tabBandejaRetirosRRLL === "ABIERTOS_OPERACIONES" ? retiro?.FechaProceso : retiro?.FechaEnvioOperaciones)}
                    </p>
                  </div>
                  {tabBandejaRetirosRRLL === "CERRADOS_OPERACIONES" ? (
                    <Button type="button" size="sm" onClick={() => abrirRetiroDesdeBandejaRRLL(retiro)}
                      disabled={loadingBuscar} className="mt-3 w-full bg-emerald-600 text-white hover:bg-emerald-700">Gestionar</Button>
                  ) : tabActual.id === "CANCELADOS" ? (<Button type="button" variant="outline" size="sm" onClick={() => setCancelacionConsulta(retiro)}>Ver</Button>) : tabActual.id === "ENVIADOS_NOMINA" ? (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs font-semibold">{estadoBandeja(retiro) === "CERRADO" ? "Finalizado" : "Pendiente en Nómina"}</p>
                      <Button type="button" variant="outline" className="w-full" onClick={() => verRetiroHistorico(retiro)}>Ver</Button>
                    </div>
                  ) : (
                    <div className="mt-3 rounded-lg bg-gray-100 px-3 py-2 text-center text-xs font-semibold text-gray-600">{tabActual.accion}</div>
                  )}
                </article>
              );
            })}
            {!loadingBandejaRetirosRRLL && retirosFiltrados.length === 0 && !errorBandejaRetirosRRLL && (
              <p className="rounded-xl border bg-white p-5 text-center text-sm text-gray-500">
                {terminoBusquedaBandeja
                  ? "No se encontraron retiros que coincidan con la búsqueda."
                  : tabActual.vacio}
              </p>
            )}
          </div>

          <div className="mt-6 hidden overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1220px] text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">Empresa</th>
                    <th className="px-5 py-3 text-left font-semibold">Identificación</th>
                    <th className="px-5 py-3 text-left font-semibold">Trabajador</th>
                    <th className="px-5 py-3 text-left font-semibold">Cliente</th>
                    <th className="px-5 py-3 text-left font-semibold">Motivo</th>
                    <th className="px-5 py-3 text-left font-semibold">Paz y Salvo</th>
                    <th className="px-5 py-3 text-left font-semibold">
                      {tabActual.id === "CANCELADOS" ? "Fecha cancelación" : tabBandejaRetirosRRLL === "ABIERTOS_OPERACIONES"
                        ? "Fecha proceso"
                        : "Fecha envío Operaciones"}
                    </th>
                    <th className="px-5 py-3 text-center font-semibold">Acción</th>
                  </tr>
                </thead>

                <tbody>
                  {loadingBandejaRetirosRRLL && (
                    <tr>
                      <td colSpan="8" className="px-5 py-10 text-center text-gray-500">
                        Consultando retiros...
                      </td>
                    </tr>
                  )}

                  {!loadingBandejaRetirosRRLL &&
                    retirosMostrados.map((retiro) => {
                      const nombreCompleto =
                        retiro?.NombreCompleto ||
                        `${retiro?.Nombres || ""} ${retiro?.Apellidos || ""}`
                          .replace(/\s+/g, " ")
                          .trim() ||
                        "Sin información";

                      const esDevueltoNomina =
                        String(retiro?.EstadoCasoRRLL || "").toUpperCase() ===
                        "DEVUELTO_NOMINA";

                      const empresaRetiro = getEmpresaContratanteInfo(retiro);

                      return (
                        <tr
                          key={retiro?.IdRetiroLaboral}
                          className="border-t border-gray-100 hover:bg-gray-50"
                        >
                          <td className="px-5 py-4">
                            <div className="flex min-w-[190px] flex-col items-start gap-1.5">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${empresaRetiro.badgeClass}`}
                              >
                                {empresaRetiro.codigo}
                              </span>
                              <span className="text-xs font-medium leading-4 text-gray-600">
                                {empresaRetiro.nombre}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4 font-medium text-gray-800">
                            {retiro?.NumeroIdentificacion || "Sin información"}
                          </td>
                          <td className="px-5 py-4 font-semibold text-gray-900">
                            <div>{String(nombreCompleto).toUpperCase()}</div>
                            {tabActual.id === "CANCELADOS" && <div className="text-xs font-semibold text-red-700">Retiro #{retiro.IdRetiroLaboral} · CANCELADO</div>}
                            {esDevueltoNomina && (
                              <span className="mt-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                                Devuelto por Nómina
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-gray-700">
                            {retiro?.NombreCliente || "Sin información"}
                          </td>
                          <td className="px-5 py-4 text-gray-700">
                            {retiro?.NombreMotivoRetiro || "Sin información"}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                tabActual.id === "CANCELADOS" ? "bg-red-100 text-red-800" : String(retiro?.EstadoPazYSalvo || "").toUpperCase() === "CERRADO"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {retiro?.EstadoPazYSalvo || "SIN ESTADO"}
                            </span>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap text-gray-700">
                            {formatearFechaBandeja(
                              tabActual.id === "CANCELADOS" ? retiro.FechaCancelacion : tabBandejaRetirosRRLL === "ABIERTOS_OPERACIONES"
                                ? retiro?.FechaProceso
                                : retiro?.FechaEnvioOperaciones
                            )}
                          </td>
                          <td className="px-5 py-4 text-center">
                            {tabBandejaRetirosRRLL === "CERRADOS_OPERACIONES" ? (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => abrirRetiroDesdeBandejaRRLL(retiro)}
                                disabled={loadingBuscar}
                                className="bg-emerald-600 text-white hover:bg-emerald-700"
                              >
                                Gestionar
                              </Button>
                            ) : tabActual.id === "CANCELADOS" ? (<Button type="button" variant="outline" size="sm" onClick={() => setCancelacionConsulta(retiro)}>Ver</Button>) : tabActual.id === "ENVIADOS_NOMINA" ? (
                              <div className="flex flex-col items-center gap-2">
                                <span className="text-xs font-semibold">{estadoBandeja(retiro) === "CERRADO" ? "Finalizado" : "Pendiente en Nómina"}</span>
                                <Button type="button" size="sm" variant="outline" onClick={() => verRetiroHistorico(retiro)}>Ver</Button>
                              </div>
                            ) : (
                              <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                                {tabActual.accion}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}

                  {!loadingBandejaRetirosRRLL &&
                    retirosFiltrados.length === 0 &&
                    !errorBandejaRetirosRRLL && (
                      <tr>
                        <td colSpan="8" className="px-5 py-12 text-center text-gray-500">
                          {terminoBusquedaBandeja
                            ? "No se encontraron retiros que coincidan con la búsqueda."
                            : tabActual.vacio}
                        </td>
                      </tr>
                    )}
                </tbody>
              </table>
            </div>
          </div>

          {!loadingBandejaRetirosRRLL && retirosFiltrados.length > 0 && (
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500">
                Mostrando {indiceInicioBandeja + 1} a{" "}
                {Math.min(
                  indiceInicioBandeja + RETIROS_POR_PAGINA,
                  retirosFiltrados.length
                )}{" "}
                de {retirosFiltrados.length} registro
                {retirosFiltrados.length === 1 ? "" : "s"}
              </p>

              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setPaginaBandejaRetirosRRLL((pagina) =>
                      Math.max(1, pagina - 1)
                    )
                  }
                  disabled={paginaActualBandeja <= 1}
                >
                  Anterior
                </Button>

                <span className="text-sm font-medium text-gray-700">
                  Página {paginaActualBandeja} de {totalPaginasBandeja}
                </span>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setPaginaBandejaRetirosRRLL((pagina) =>
                      Math.min(totalPaginasBandeja, pagina + 1)
                    )
                  }
                  disabled={paginaActualBandeja >= totalPaginasBandeja}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}

          {cancelacionConsulta && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setCancelacionConsulta(null)}>
              <section role="dialog" aria-modal="true" aria-label="Detalle de cancelación" className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center gap-3"><h2 className="text-xl font-bold">Detalle del retiro #{cancelacionConsulta.IdRetiroLaboral}</h2><Button autoFocus variant="outline" onClick={() => setCancelacionConsulta(null)}>Cerrar</Button></div>
                <p className="mt-3 font-semibold text-red-700">CANCELADO · Solo consulta</p>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <p><strong>Trabajador:</strong> {cancelacionConsulta.NombreCompleto || `${cancelacionConsulta.Nombres || ""} ${cancelacionConsulta.Apellidos || ""}`}</p>
                  <p><strong>Identificación:</strong> {cancelacionConsulta.NumeroIdentificacion}</p>
                  <p><strong>Empresa:</strong> {getEmpresaContratanteInfo(cancelacionConsulta).nombre}</p>
                  <p><strong>Cliente:</strong> {cancelacionConsulta.NombreCliente || "Sin información"}</p>
                  <p><strong>Motivo original:</strong> {cancelacionConsulta.NombreMotivoRetiro || "Sin información"}</p>
                  <p><strong>Paz y salvo:</strong> {cancelacionConsulta.EstadoPazYSalvo || "Sin información"}</p>
                  <p><strong>Fecha creación:</strong> {formatearFechaBandeja(cancelacionConsulta.FechaCreacion)}</p>
                  <p><strong>Fecha cancelación:</strong> {formatearFechaBandeja(cancelacionConsulta.FechaCancelacion)}</p>
                  <p><strong>Cancelado por:</strong> {cancelacionConsulta.NombreUsuarioCancelacion || cancelacionConsulta.UsuarioCancelacion || "Sin información"}</p>
                  <p><strong>Usuario de acceso:</strong> {cancelacionConsulta.UsuarioCancelacion || "Sin información"}</p>
                  <p><strong>RQ asociada:</strong> {cancelacionConsulta.IdRQOperaciones ? `#${cancelacionConsulta.IdRQOperaciones}` : "Sin RQ asociada"}</p>
                  <p><strong>Consecutivo RQ:</strong> {cancelacionConsulta.ConsecutivoRQ ?? "Sin consecutivo"}</p>
                  <p><strong>Envío a RRLL:</strong> {cancelacionConsulta.FechaEnvioOperaciones ? formatearFechaBandeja(cancelacionConsulta.FechaEnvioOperaciones) : "No enviado"}</p>
                </div>
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm"><strong>Motivo de cancelación</strong><p className="mt-2 whitespace-pre-wrap break-words">{cancelacionConsulta.MotivoCancelacion || "Sin información"}</p></div>
              </section>
            </div>
          )}
          <div className="mt-5">
            <Button type="button" variant="outline" onClick={() => setStep("inicio")}>
              Volver al módulo
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // --------------------------
  // VISTA DOCUMENTOS (REQUISITOS)
  // --------------------------
if (step === "retiros_docs") {
  const motivo = form.motivoRetiro;

 const copiarLinkEntrevista = async () => {
  try {
    if (!qrEntrevistaInfo.link) return;

    await navigator.clipboard.writeText(qrEntrevistaInfo.link);

    setQrEntrevistaInfo((prev) => ({
      ...prev,
      mensaje: "Enlace copiado correctamente.",
    }));
  } catch (error) {
    console.error("Error copiando enlace:", error);

    setQrEntrevistaInfo((prev) => ({
      ...prev,
      mensaje: "No se pudo copiar el enlace.",
    }));
  }
};

  const entrevistaCabecera = entrevistaRetiroData?.cabecera || null;
  const entrevistaRespuestas = entrevistaRetiroData?.respuestas || [];
  const tieneEntrevistaRetiro =
    !!entrevistaCabecera?.IdEntrevistaRetiro && entrevistaRespuestas.length > 0;

    console.log("entrevistaRetiroData =>", entrevistaRetiroData);
  console.log("entrevistaCabecera =>", entrevistaCabecera);
  console.log("entrevistaRespuestas =>", entrevistaRespuestas);
  console.log("tieneEntrevistaRetiro =>", tieneEntrevistaRetiro);
  console.log("form.idRetiroLaboral =>", form.idRetiroLaboral);

        return (
          <div className="w-full min-w-0 px-0 py-3 sm:p-4 md:p-6 xl:w-[calc(100%+12rem)] xl:-ml-24">
          <div className="min-w-0 w-full rounded-2xl border-t-4 border-emerald-600 bg-white p-3 shadow-xl sm:p-5 md:p-8">
            {qrEntrevistaInfo.open && (
      <div className="fixed top-4 right-4 z-50 w-[420px] max-w-[95vw] rounded-xl border border-emerald-200 bg-white shadow-2xl px-4 py-4 text-sm text-slate-800">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="font-semibold text-emerald-700">
              {qrEntrevistaInfo.mensaje}
            </div>
    {qrEntrevistaInfo.link ? (
      <div className="mt-4 flex flex-col items-center">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <QRCodeSVG value={qrEntrevistaInfo.link} size={180} />
        </div>
      </div>
    ) : null}

            <div className="mt-4 flex gap-2 flex-wrap">
              {qrEntrevistaInfo.link ? (
                <Button
                  type="button"
                  variant="outline"
                  className="border-gray-200"
                  onClick={copiarLinkEntrevista}
                >
                  Copiar enlace
                </Button>
              ) : null}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="border-gray-200"
            onClick={() =>
              setQrEntrevistaInfo({
                open: false,
                link: "",
                mensaje: "",
              })
            }
          >
            Cerrar
          </Button>
        </div>
      </div>
    )}

      <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Retiros</h2>
              <p className="text-sm text-gray-500">Documentos y requisitos</p>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="border-gray-200"
                onClick={() => setStep("retiros")}
              >
                Volver a cabecera
              </Button>

              <Button
                variant="outline"
                className="border-gray-200"
                onClick={() => {
                  resetDocsState();
                  setStep("retiros");
                }}
              >
                Limpiar requisitos
              </Button>
            </div>
          </div>

          {/* Empresa contratante del ciclo laboral asociado al retiro */}
          {(() => {
            const empresa = getEmpresaContratanteInfo({
              CodigoEmpresa: form.codigoEmpresa,
              NombreEmpresa: form.nombreEmpresa,
            });

            return (
              <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Empresa contratante
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${empresa.badgeClass}`}
                  >
                    {empresa.codigo}
                  </span>
                  <span className="font-semibold text-gray-800">{empresa.nombre}</span>
                </div>
              </div>
            );
          })()}

          {/* Motivo seleccionado */}
          <div className="mt-6 min-w-0 rounded-xl border border-gray-100 bg-gray-50 p-3 sm:p-5">
            <p className="text-sm font-semibold text-gray-700">
              Motivo seleccionado
            </p>
            <div className="mt-2 rounded-xl bg-white border border-emerald-100 px-4 py-3">
              <p className="font-bold text-emerald-700">{pretty(motivo)}</p>
            </div>
          </div>

          {/* Requisitos */}
          <div className="mt-6 bg-white p-5 rounded-xl border border-gray-100">
            <p className="font-semibold text-gray-700 mb-4">
              Requisitos / Documentos
            </p>

            <div className="space-y-4">
              {requisitosActuales.map((req, idx) => {
                if (req.showIf && req.showIfKey) {
                  const val = checks[req.showIfKey] || "";
                  if (String(val) !== String(req.showIf.equals)) return null;
                }

            const tipo = String(req.tipo || "ADJUNTABLE").toUpperCase();
            const fileLocal = adjuntos[req.key];
            const fileBackend = adjuntosBackend[req.key] || null;
            const file = fileBackend || fileLocal || null;

            const displayFileName =
              tipo === "GENERADO"
                ? `Archivo generado: ${req.labelPretty}`
                : `Archivo: ${file?.NombreArchivoOriginal || file?.name || "archivo"}`;

            const esTarjetaEntrevista = tipo === "ENTREVISTA";
            const archivoEntrevistaVisible = tieneEntrevistaRetiro
              ? { NombreArchivoOriginal: `entrevista_retiro_${form.idRetiroLaboral}.pdf` }
              : file;

               if (tipo === "VIEW_ONLY") {
                  return (
                    <DocCard
                      key={req.key}
                      idx={idx + 1}
                      title={req.labelPretty}
                      subtitle="Tipo: Solo ver (Operaciones adjunta)"
                      file={file}
                      actions={
                        <div className="flex flex-wrap gap-2 justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            className="border-gray-200"
                            disabled={!file}
                            onClick={async () => {
                              try {
                                const fileBackend = adjuntosBackend[req.key] || null;
                                const fileLocal = adjuntos[req.key] || null;

                                if (fileBackend?.IdRetiroLaboralAdjunto) {
                                  await verAdjuntoRetiroBackend(fileBackend.IdRetiroLaboralAdjunto);
                                  return;
                                }

                                if (fileLocal) {
                                  viewLocalFile(fileLocal);
                                }
                              } catch (error) {
                                console.error("Error abriendo adjunto VIEW_ONLY:", error);
                                alert(error.message || "No se pudo abrir el adjunto.");
                              }
                            }}
                          >
                            Ver
                          </Button>
                        </div>
                      }
                    />
                  );
                }

                if (tipo === "ADJUNTABLE") {
                  return (
                    <DocCard
                      key={req.key}
                      idx={idx + 1}
                      title={req.labelPretty}
                      subtitle="Tipo: Adjuntable"
                      file={file}
                      actions={
                        <div className="flex flex-wrap gap-2 justify-end">
                          <Button
                          type="button"
                          variant="outline"
                          className="border-gray-200"
                          disabled={!file}
                          onClick={async () => {
                            try {
                              const fileBackend = adjuntosBackend[req.key] || null;
                              const fileLocal = adjuntos[req.key] || null;

                              if (fileBackend?.IdRetiroLaboralAdjunto) {
                                await verAdjuntoRetiroBackend(fileBackend.IdRetiroLaboralAdjunto);
                                return;
                              }

                              if (fileLocal) {
                                viewLocalFile(fileLocal);
                              }
                            } catch (error) {
                              console.error("Error abriendo adjunto:", error);
                              alert(error.message || "No se pudo abrir el adjunto.");
                            }
                          }}
                        >
                          Ver
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          className="border-gray-200"
                          disabled={!file}
                          onClick={async () => {
                            try {
                              const fileBackend = adjuntosBackend[req.key] || null;
                              const fileLocal = adjuntos[req.key] || null;

                              if (fileBackend?.IdRetiroLaboralAdjunto) {
                                await descargarAdjuntoRetiroBackend(
                                  fileBackend.IdRetiroLaboralAdjunto,
                                  fileBackend.NombreArchivoOriginal || "adjunto.pdf"
                                );
                                return;
                              }

                              if (fileLocal) {
                                downloadLocalFile(fileLocal);
                              }
                            } catch (error) {
                              console.error("Error descargando adjunto:", error);
                              alert(error.message || "No se pudo descargar el adjunto.");
                            }
                          }}
                        >
                          Descargar
                        </Button>

                        <Button
                        type="button"
                        variant="outline"
                        className="border-gray-200"
                        disabled={!file || retiroBloqueado}
                        onClick={async () => {
                          try {
                            if (retiroBloqueado) return;

                            const fileBackend = adjuntosBackend[req.key] || null;
                            const fileLocal = adjuntos[req.key] || null;

                            if (fileBackend?.IdRetiroLaboralAdjunto) {
                              const res = await fetch(
                                `${API_BASE}/rrll/adjuntos/${fileBackend.IdRetiroLaboralAdjunto}`,
                                {
                                  method: "DELETE",
                                }
                              );

                              if (!res.ok) {
                                const msg = await res.text().catch(() => "");
                                throw new Error(msg || "No se pudo eliminar el adjunto.");
                              }

                              await cargarAdjuntosDesdeBackend(form.idRetiroLaboral);

                              setAdjuntos((p) => {
                                const copy = { ...p };
                                delete copy[req.key];
                                return copy;
                              });

                              return;
                            }

                            if (fileLocal) {
                              setAdjuntos((p) => {
                                const copy = { ...p };
                                delete copy[req.key];
                                return copy;
                              });
                            }
                          } catch (error) {
                            console.error("Error eliminando adjunto:", error);
                            alert(error.message || "No se pudo eliminar el adjunto.");
                          }
                        }}
                      >
                        Eliminar
                      </Button>

                         <label className="inline-flex items-center">
                          <input
                            type="file"
                            className="hidden"
                            disabled={retiroBloqueado}
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;

                              try {
                                if (retiroBloqueado) return;

                                if (!form.idRetiroLaboral) {
                                  alert("No existe IdRetiroLaboral para guardar el adjunto.");
                                  return;
                                }

                                if (!req.idTipoDocumentoRetiro) {
                                  alert(`El requisito ${req.label} no tiene idTipoDocumentoRetiro configurado.`);
                                  return;
                                }

                                await subirAdjuntoRetiroBackend({
                                  idRetiroLaboral: form.idRetiroLaboral,
                                  idTipoDocumentoRetiro: req.idTipoDocumentoRetiro,
                                  file: f,
                                });

                                await cargarAdjuntosDesdeBackend(form.idRetiroLaboral);

                                setAdjuntos((p) => {
                                  const copy = { ...p };
                                  delete copy[req.key];
                                  return copy;
                                });
                              } catch (error) {
                                console.error("Error subiendo adjunto:", error);
                                alert(error.message || "No se pudo guardar el adjunto.");
                              } finally {
                                e.target.value = "";
                              }
                            }}
                          />
                          <span
                            className={`h-10 px-4 rounded-xl font-semibold flex items-center ${
                              retiroBloqueado
                                ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                                : "bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                            }`}
                          >
                            Adjuntar
                          </span>
                        </label>
                        </div>
                      }
                    />
                  );
                }

             if (tipo === "PAQUETE") {
              return (
                <DocCard
                  key={req.key}
                  idx={idx + 1}
                  title={req.labelPretty}
                  subtitle="Tipo: Paquete de retiro (Generar + cargar firmado)"
                  file={file}
                  actions={
                    <div className="flex flex-wrap gap-2 justify-end">
                      <Button
                        type="button"
                        className="bg-emerald-600 hover:bg-emerald-700"
                        disabled={retiroBloqueado}
                        onClick={async () => {
                          try {
                            if (retiroBloqueado) {
                              alert("El retiro está cerrado. No se puede modificar.");
                              return;
                            }

                            if (!form.idRetiroLaboral) {
                              alert("Primero debes guardar/crear el retiro laboral para poder generar el paquete.");
                              return;
                            }

                            await generarPaqueteRetiroBackend(form.idRetiroLaboral);
                            await cargarAdjuntosDesdeBackend(form.idRetiroLaboral);

                            setAdjuntos((prev) => ({
                              ...prev,
                              [req.key]: null,
                            }));

                            alert("Paquete de retiro generado correctamente.");
                          } catch (e) {
                            console.error(e);
                            alert(e.message || "No se pudo generar el paquete de retiro.");
                          }
                        }}
                      >
                        Generar
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        className="border-gray-200"
                        disabled={!file}
                        onClick={() => {
                          if (file?.IdRetiroLaboralAdjunto) {
                            viewBackendAdjunto(API_BASE, file);
                          } else {
                            viewLocalFile(file);
                          }
                        }}
                      >
                        Ver
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        className="border-gray-200"
                        disabled={!file}
                        onClick={() => {
                          if (file?.IdRetiroLaboralAdjunto) {
                            downloadBackendAdjunto(API_BASE, file);
                          } else {
                            downloadLocalFile(file);
                          }
                        }}
                      >
                        Descargar
                      </Button>

                     <Button
                      type="button"
                      variant="outline"
                      className="border-gray-200"
                      disabled={!file || retiroBloqueado}
                      onClick={async () => {
                        try {
                          if (retiroBloqueado) return;

                          const fileBackend = adjuntosBackend[req.key] || null;
                          const fileLocal = adjuntos[req.key] || null;

                          if (fileBackend?.IdRetiroLaboralAdjunto) {
                            const res = await fetch(
                              `${API_BASE}/rrll/adjuntos/${fileBackend.IdRetiroLaboralAdjunto}`,
                              {
                                method: "DELETE",
                              }
                            );

                            if (!res.ok) {
                              const errorData = await res.json().catch(() => null);
                              const mensaje =
                                errorData?.detail || "No se pudo eliminar el paquete.";
                              throw new Error(mensaje);
                            }

                            await cargarAdjuntosDesdeBackend(form.idRetiroLaboral);

                            setAdjuntos((p) => {
                              const copy = { ...p };
                              delete copy[req.key];
                              return copy;
                            });

                            alert("Paquete eliminado correctamente.");
                            return;
                          }

                          if (fileLocal) {
                            setAdjuntos((p) => {
                              const copy = { ...p };
                              delete copy[req.key];
                              return copy;
                            });

                            alert("Paquete eliminado correctamente.");
                          }
                        } catch (error) {
                          console.error("Error eliminando paquete:", error);
                          alert(error.message || "No se pudo eliminar el paquete.");
                        }
                      }}
                    >
                      Eliminar
                    </Button>

                      <label className="inline-flex items-center">
                        <input
                          type="file"
                          className="hidden"
                          disabled={retiroBloqueado}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;

                            try {
                              if (retiroBloqueado) return;

                              if (!form.idRetiroLaboral) {
                                alert("No existe IdRetiroLaboral para guardar el paquete firmado.");
                                return;
                              }

                              if (!req.idTipoDocumentoRetiro) {
                                alert(`El requisito ${req.label} no tiene idTipoDocumentoRetiro configurado.`);
                                return;
                              }

                              await subirAdjuntoRetiroBackend({
                                idRetiroLaboral: form.idRetiroLaboral,
                                idTipoDocumentoRetiro: req.idTipoDocumentoRetiro,
                                file: f,
                              });

                              await cargarAdjuntosDesdeBackend(form.idRetiroLaboral);

                              setAdjuntos((p) => {
                                const copy = { ...p };
                                delete copy[req.key];
                                return copy;
                              });

                              alert("Paquete firmado adjuntado correctamente.");
                            } catch (error) {
                              console.error("Error subiendo paquete firmado:", error);
                              alert(error.message || "No se pudo guardar el paquete firmado.");
                            } finally {
                              e.target.value = "";
                            }
                          }}
                        />
                        <span
                          className={`h-10 px-4 rounded-xl font-semibold flex items-center ${
                            retiroBloqueado
                              ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                              : "bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                          }`}
                        >
                          Adjuntar firmado
                        </span>
                      </label>
                    </div>
                  }
                >
                  <div className="text-xs text-slate-500 leading-5">
                    1) Generar paquete → 2) Descargar y enviar → 3) Firma → 4)
                    Adjuntar firmado.
                  </div>
                </DocCard>
              );
            }
                if (tipo === "GENERADO") {
                  return (
                    <DocCard
                        key={req.key}
                        idx={idx + 1}
                        title={req.labelPretty}
                        subtitle="Tipo: Generado automáticamente"
                        file={file}
                        displayFileName={displayFileName}
                        actions={
                        <div className="flex flex-wrap gap-2 justify-end">
                          <Button
                          type="button"
                          className="bg-emerald-600 hover:bg-emerald-700"
                          disabled={retiroBloqueado}
                          onClick={async () => {
                            try {
                              if (retiroBloqueado) return;

                              if (!form.idRetiroLaboral) {
                                alert("No existe IdRetiroLaboral para generar el documento.");
                                return;
                              }

                          if (Number(req.idTipoDocumentoRetiro) === 13) {
                            await generarPrimerLlamadoBackend(form.idRetiroLaboral);
                          } else if (Number(req.idTipoDocumentoRetiro) === 14) {
                            await generarSegundoLlamadoBackend(form.idRetiroLaboral);
                          } else if (Number(req.idTipoDocumentoRetiro) === 4) {
                            await generarCartaFinalizacionBackend(form.idRetiroLaboral);
                          } else {
                            alert("Por ahora este documento generado aún no está conectado.");
                            return;
                          }

                              await cargarAdjuntosDesdeBackend(form.idRetiroLaboral);
                              setAdjuntos((p) => {
                                const copy = { ...p };
                                delete copy[req.key];
                                return copy;
                              });

                              alert(`${req.labelPretty} generado correctamente.`);
                            } catch (error) {
                              console.error("Error generando documento:", error);
                              alert(error.message || "No se pudo generar el documento.");
                            }
                          }}
                        >
                          Generar
                        </Button>

                          <Button
                            type="button"
                            variant="outline"
                            className="border-gray-200"
                            disabled={!file}
                            onClick={async () => {
                              try {
                                const fileBackend = adjuntosBackend[req.key] || null;
                                const fileLocal = adjuntos[req.key] || null;

                                if (fileBackend?.IdRetiroLaboralAdjunto) {
                                  await verAdjuntoRetiroBackend(fileBackend.IdRetiroLaboralAdjunto);
                                  return;
                                }

                                if (fileLocal) {
                                  viewLocalFile(fileLocal);
                                }
                              } catch (error) {
                                console.error("Error abriendo documento generado:", error);
                                alert(error.message || "No se pudo abrir el documento.");
                              }
                            }}
                          >
                            Ver
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            className="border-gray-200"
                            disabled={!file}
                            onClick={async () => {
                              try {
                                const fileBackend = adjuntosBackend[req.key] || null;
                                const fileLocal = adjuntos[req.key] || null;

                                if (fileBackend?.IdRetiroLaboralAdjunto) {
                                  await descargarAdjuntoRetiroBackend(
                                    fileBackend.IdRetiroLaboralAdjunto,
                                    fileBackend.NombreArchivoOriginal || "documento_generado.docx"
                                  );
                                  return;
                                }

                                if (fileLocal) {
                                  downloadLocalFile(fileLocal);
                                }
                              } catch (error) {
                                console.error("Error descargando documento generado:", error);
                                alert(error.message || "No se pudo descargar el documento.");
                              }
                            }}
                          >
                            Descargar
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            className="border-gray-200"
                            disabled={!file || retiroBloqueado}
                            onClick={async () => {
                              try {
                                if (retiroBloqueado) return;

                                const fileBackend = adjuntosBackend[req.key] || null;
                                const fileLocal = adjuntos[req.key] || null;

                                if (fileBackend?.IdRetiroLaboralAdjunto) {
                                  const res = await fetch(
                                    `${API_BASE}/rrll/adjuntos/${fileBackend.IdRetiroLaboralAdjunto}`,
                                    {
                                      method: "DELETE",
                                    }
                                  );

                                  if (!res.ok) {
                                    const msg = await res.text().catch(() => "");
                                    throw new Error(msg || "No se pudo eliminar el documento.");
                                  }

                                  await cargarAdjuntosDesdeBackend(form.idRetiroLaboral);

                                  setAdjuntos((p) => {
                                    const copy = { ...p };
                                    delete copy[req.key];
                                    return copy;
                                  });

                                  return;
                                }

                                if (fileLocal) {
                                  setAdjuntos((p) => {
                                    const copy = { ...p };
                                    delete copy[req.key];
                                    return copy;
                                  });
                                }
                              } catch (error) {
                                console.error("Error eliminando documento generado:", error);
                                alert(error.message || "No se pudo eliminar el documento.");
                              }
                            }}
                          >
                            Eliminar
                          </Button>
                        </div>
                      }
                     fileNode={null}
                    />
                  );
                }

   if (tipo === "ENTREVISTA") {
  return (
    <DocCard
      key={req.key}
      idx={idx + 1}
      title={req.labelPretty}
      subtitle="Tipo: Entrevista (QR / cargue automático pendiente)"
      file={
        tieneEntrevistaRetiro
          ? { NombreArchivoOriginal: `entrevista_retiro_${form.idRetiroLaboral}.pdf` }
          : null
      }
      actions={
        <div className="flex flex-wrap gap-2 justify-end">
          <Button
            type="button"
            variant="outline"
            className="border-gray-200"
            disabled={!tieneEntrevistaRetiro}
            onClick={() => verPdfEntrevistaRetiro(form.idRetiroLaboral)}
          >
            Ver
          </Button>

          <Button
            type="button"
            variant="outline"
            className="border-gray-200"
            disabled={!tieneEntrevistaRetiro}
            onClick={() => descargarPdfEntrevistaRetiro(form.idRetiroLaboral)}
          >
            Descargar
          </Button>

         {false && (
            <Button
              type="button"
              className="bg-slate-900 text-white hover:bg-slate-800"
              disabled={!form.idRetiroLaboral}
              onClick={() => generarQrEntrevistaRetiro(form.idRetiroLaboral)}
            >
              Generar QR
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        <div className="text-xs text-slate-500">
          {tieneEntrevistaRetiro
            ? "La entrevista fue diligenciada por el trabajador y ya se encuentra disponible en PDF."
            : "La entrevista aún no ha sido diligenciada por el trabajador. Genere el QR para que pueda responderla."}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-800">
                Validación del motivo de retiro por RRLL
              </p>
              <p className="mt-1 text-xs text-slate-500">
                La respuesta original del trabajador no se modifica. RRLL registra
                una descripción oficial independiente.
              </p>
            </div>

            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                motivoRRLLData?.EstadoValidacionRRLL === "VALIDADO"
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-700"
              }`}
            >
              {motivoRRLLData?.EstadoValidacionRRLL || "PENDIENTE"}
            </span>
          </div>

          {loadingMotivoRRLL ? (
            <p className="mt-4 text-sm text-slate-500">
              Cargando validación de RRLL...
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4">
              <div>
                <Label className="text-xs font-semibold text-slate-600">
                  Respuesta original del trabajador
                </Label>
                <textarea
                  value={motivoRRLLData?.DescripcionTrabajador || ""}
                  readOnly
                  rows={4}
                  placeholder={
                    tieneEntrevistaRetiro
                      ? "La entrevista no contiene una respuesta para la descripción del retiro."
                      : "La entrevista todavía no ha sido diligenciada."
                  }
                  className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-600">
                  Motivo oficial validado por RRLL
                </Label>
                <textarea
                  value={descripcionRetiroRRLL}
                  onChange={(event) =>
                    setDescripcionRetiroRRLL(event.target.value)
                  }
                  rows={4}
                  maxLength={5000}
                  disabled={
                    !tieneEntrevistaRetiro ||
                    retiroBloqueado ||
                    guardandoMotivoRRLL
                  }
                  placeholder="Escriba el motivo oficial que RRLL dejará registrado."
                  className={`mt-2 w-full resize-y rounded-xl border p-3 text-sm outline-none ${
                    !tieneEntrevistaRetiro || retiroBloqueado
                      ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500"
                      : "border-slate-300 bg-white text-slate-800 focus:border-emerald-500"
                  }`}
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-400">
                    {descripcionRetiroRRLL.length}/5000 caracteres
                  </span>

                  {!retiroBloqueado && (
                    <Button
                      type="button"
                      onClick={guardarMotivoRRLL}
                      disabled={
                        !tieneEntrevistaRetiro ||
                        guardandoMotivoRRLL ||
                        descripcionRetiroRRLL.trim().length < 3
                      }
                      className="bg-emerald-600 text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {guardandoMotivoRRLL
                        ? "Guardando..."
                        : motivoRRLLData?.EstadoValidacionRRLL === "VALIDADO"
                        ? "Actualizar validación"
                        : "Guardar validación"}
                    </Button>
                  )}
                </div>

                {retiroBloqueado && (
                  <p className="mt-2 text-xs text-slate-500">
                    Esta validación quedó en modo solo lectura porque el proceso
                    fue enviado a Nómina o se encuentra cerrado.
                  </p>
                )}
              </div>

              {motivoRRLLData?.EstadoValidacionRRLL === "VALIDADO" && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
                  <p>
                    <b>Validado por:</b>{" "}
                    {motivoRRLLData?.UsuarioValidacionRRLL || "RRLL"}
                  </p>
                  {motivoRRLLData?.FechaValidacionRRLL && (
                    <p className="mt-1">
                      <b>Fecha:</b>{" "}
                      {new Date(
                        motivoRRLLData.FechaValidacionRRLL
                      ).toLocaleString("es-CO", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  )}
                </div>
              )}

              {mensajeMotivoRRLL.texto && (
                <div
                  className={`rounded-xl border px-4 py-3 text-sm ${
                    mensajeMotivoRRLL.tipo === "exito"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  {mensajeMotivoRRLL.texto}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </DocCard>
  );
}

            if (tipo === "TIPIFICACION") {
              return (
                <div
                  key={req.key}
                  className="min-w-0 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm sm:p-5"
                >
                  <p className="text-base font-bold text-slate-900">
                    {idx + 1}. {req.labelPretty}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Tipo: <span className="font-semibold">Tipificación</span> (lista pendiente)
                  </p>

                  <div className="mt-4 max-w-md">
                    <Select
                      value={tipificacionRetiro || ""}
                      disabled={retiroBloqueado}
                      onValueChange={async (value) => {
                        try {
                          if (retiroBloqueado) return;

                          setTipificacionRetiro(value);

                          if (!form.idRetiroLaboral) return;

                          const devolucionCarnetActual =
                            checks[keyFromLabel(`${form.motivoRetiro || ""}_DEVOLUCIÓN CARNET`)] === "SI"
                              ? true
                              : checks[keyFromLabel(`${form.motivoRetiro || ""}_DEVOLUCIÓN CARNET`)] === "NO"
                              ? false
                              : null;

                          const observacionActual =
                            observaciones[keyFromLabel(`${form.motivoRetiro || ""}_OBSERVACIONES`)] || "";

                          await actualizarDetalleRetiroBackend({
                            idRetiroLaboral: form.idRetiroLaboral,
                            idTipificacionRetiro: value ? Number(value) : null,
                            observacionRetiro: observacionActual,
                            devolucionCarnet: devolucionCarnetActual,
                            usuarioActualizacion: "RRLL",
                          });
                        } catch (error) {
                          console.error("Error guardando tipificación:", error);
                          alert(error.message || "No se pudo guardar la tipificación.");
                        }
                      }}
                    >
                      <SelectTrigger
                        className={`h-12 ${
                          retiroBloqueado ? "bg-slate-100 text-slate-500 cursor-not-allowed" : "bg-white"
                        }`}
                      >
                        <SelectValue placeholder="Seleccionar tipificación..." />
                      </SelectTrigger>

                      <SelectContent className="max-h-60 overflow-y-auto">
                        {(TIPIFICACIONES_RETIRO || []).length === 0 ? (
                          <SelectItem value="PENDIENTE" disabled>
                            (Pendiente: faltan las tipificaciones)
                          </SelectItem>
                        ) : (
                          TIPIFICACIONES_RETIRO.map((t) => (
                            <SelectItem key={t.id} value={String(t.id)}>
                              {t.label}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              );
            }

      if (tipo === "RETIRO_LEGALIZADO") {
                  return (
                    <div
                      key={req.key}
                      className="min-w-0 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm sm:p-5"
                    >
                      <p className="text-base font-bold text-slate-900">
                        {idx + 1}. {req.labelPretty}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Tipo: <span className="font-semibold">Retiro legalizado</span>
                      </p>

                      <div className="mt-4 max-w-md">
                       <Select
                          value={
                            retiroLegalizado === "SI"
                              ? "PRESENCIAL"
                              : retiroLegalizado === "NO"
                              ? "VIRTUAL"
                              : ""
                          }
                          disabled={retiroBloqueado}
                          onValueChange={async (value) => {
                            try {
                              if (retiroBloqueado) return;

                              const valorBackend =
                                value === "PRESENCIAL"
                                  ? "SI"
                                  : value === "VIRTUAL"
                                  ? "NO"
                                  : "";

                              setRetiroLegalizado(valorBackend);

                              if (!form.idRetiroLaboral) return;

                              await actualizarDetalleRetiroBackend({
                                idRetiroLaboral: form.idRetiroLaboral,
                                retiroLegalizado: valorBackend,
                                usuarioActualizacion: "RRLL",
                              });
                            } catch (error) {
                              console.error("Error guardando retiro legalizado:", error);
                              alert(error.message || "No se pudo guardar el retiro legalizado.");
                            }
                          }}
                        >
                          <SelectTrigger
                            className={`h-12 ${
                              retiroBloqueado ? "bg-slate-100 text-slate-500 cursor-not-allowed" : "bg-white"
                            }`}
                          >
                            <SelectValue placeholder="Seleccionar." />
                          </SelectTrigger>

                          <SelectContent>
                            <SelectItem value="PRESENCIAL">PRESENCIAL</SelectItem>
                            <SelectItem value="VIRTUAL">VIRTUAL</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  );
                }

                if (tipo === "ESCRIBIR") {
                  return (
                    <div
                      key={req.key}
                      className="min-w-0 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm sm:p-5"
                    >
                      <p className="text-base font-bold text-slate-900">
                        {idx + 1}. {req.labelPretty}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Tipo: <span className="font-semibold">Observaciones</span>
                      </p>

                     <textarea
                      className={`mt-4 w-full min-h-[130px] rounded-xl border border-slate-200 p-3 text-sm outline-none ${
                        retiroBloqueado ? "bg-slate-100 text-slate-500 cursor-not-allowed" : "bg-white"
                      }`}
                      placeholder="Escriba aquí..."
                      value={observaciones[req.key] || ""}
                      disabled={retiroBloqueado}
                      onChange={(e) =>
                        setObservaciones((p) => ({
                          ...p,
                          [req.key]: e.target.value,
                        }))
                      }
                      onBlur={async (e) => {
                        try {
                          if (retiroBloqueado) return;
                          if (!form.idRetiroLaboral) return;

                          const devolucionCarnetActual =
                            checks[keyFromLabel(`${form.motivoRetiro || ""}_DEVOLUCIÓN CARNET`)] === "SI"
                              ? true
                              : checks[keyFromLabel(`${form.motivoRetiro || ""}_DEVOLUCIÓN CARNET`)] === "NO"
                              ? false
                              : null;

                          await actualizarDetalleRetiroBackend({
                            idRetiroLaboral: form.idRetiroLaboral,
                            idTipificacionRetiro: tipificacionRetiro ? Number(tipificacionRetiro) : null,
                            observacionRetiro: e.target.value || "",
                            devolucionCarnet: devolucionCarnetActual,
                            usuarioActualizacion: "RRLL",
                          });
                        } catch (error) {
                          console.error("Error guardando observación:", error);
                          alert(error.message || "No se pudo guardar la observación.");
                        }
                      }}
                    />
                    </div>
                  );
                }

                if (tipo === "SI/NO") {
                return (
                  <div
                    key={req.key}
                    className="min-w-0 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm sm:p-5"
                  >
                    <p className="text-base font-bold text-slate-900">
                      {idx + 1}. {req.labelPretty}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Tipo: <span className="font-semibold">Selección (SI / NO)</span>
                    </p>

                    <div className="mt-4 max-w-sm">
                      <Select
                        value={checks[req.key] || ""}
                        disabled={retiroBloqueado}
                        onValueChange={async (v) => {
                          try {
                            if (retiroBloqueado) return;

                            setChecks((p) => ({ ...p, [req.key]: v }));

                            if (!form.idRetiroLaboral) return;

                            const devolucionCarnetActual =
                              v === "SI" ? true : v === "NO" ? false : null;

                            const observacionActual =
                              observaciones[keyFromLabel(`${form.motivoRetiro || ""}_OBSERVACIONES`)] || "";

                            await actualizarDetalleRetiroBackend({
                              idRetiroLaboral: form.idRetiroLaboral,
                              idTipificacionRetiro: tipificacionRetiro ? Number(tipificacionRetiro) : null,
                              observacionRetiro: observacionActual,
                              devolucionCarnet: devolucionCarnetActual,
                              usuarioActualizacion: "RRLL",
                            });
                          } catch (error) {
                            console.error("Error guardando devolución carnet:", error);
                            alert(error.message || "No se pudo guardar devolución carnet.");
                          }
                        }}
                      >
                        <SelectTrigger
                          className={`h-12 ${
                            retiroBloqueado
                              ? "bg-slate-100 text-slate-500 cursor-not-allowed"
                              : checks[req.key] === "SI"
                              ? "bg-white text-emerald-600 font-semibold"
                              : checks[req.key] === "NO"
                              ? "bg-white text-rose-600 font-semibold"
                              : "bg-white"
                          }`}
                        >
                          <SelectValue placeholder="Seleccionar..." />
                        </SelectTrigger>
                        <SelectContent className="max-h-60 overflow-y-auto">
                          <SelectItem value="SI">SI</SelectItem>
                          <SelectItem value="NO">NO</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                );
              }

              if (tipo === "VIEW_DOWNLOAD") {
                return (
                  <DocCard
                    key={req.key}
                    idx={idx + 1}
                    title={req.labelPretty}
                    subtitle="Tipo: Solo consulta (Operaciones adjunta)"
                    file={file}
                    actions={
                      <div className="flex flex-wrap gap-2 justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          className="border-gray-200"
                          disabled={!file}
                          onClick={async () => {
                            try {
                              const fileBackend = adjuntosBackend[req.key] || null;
                              const fileLocal = adjuntos[req.key] || null;

                              if (fileBackend?.IdRetiroLaboralAdjunto) {
                                await verAdjuntoRetiroBackend(fileBackend.IdRetiroLaboralAdjunto);
                                return;
                              }

                              if (fileLocal) {
                                viewLocalFile(fileLocal);
                              }
                            } catch (error) {
                              console.error("Error abriendo adjunto VIEW_DOWNLOAD:", error);
                              alert(error.message || "No se pudo abrir el adjunto.");
                            }
                          }}
                        >
                          Ver
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          className="border-gray-200"
                          disabled={!file}
                          onClick={async () => {
                            try {
                              const fileBackend = adjuntosBackend[req.key] || null;
                              const fileLocal = adjuntos[req.key] || null;

                              if (fileBackend?.IdRetiroLaboralAdjunto) {
                                await descargarAdjuntoRetiroBackend(
                                  fileBackend.IdRetiroLaboralAdjunto,
                                  fileBackend.NombreArchivoOriginal || "adjunto.pdf"
                                );
                                return;
                              }

                              if (fileLocal) {
                                downloadLocalFile(fileLocal);
                              }
                            } catch (error) {
                              console.error("Error descargando adjunto VIEW_DOWNLOAD:", error);
                              alert(error.message || "No se pudo descargar el adjunto.");
                            }
                          }}
                        >
                          Descargar
                        </Button>
                      </div>
                    }
                  />
                );
              }

                return null;
              })}
            </div>

            <div className="mt-5 text-xs text-gray-500">
              * Los documentos del retiro se administran según el flujo definido para RRLL.
            </div>
          </div>

          {/* Sección RRLL: evidencias asociadas al Paz y Salvo de Operaciones */}
          <div className="mt-6 bg-white p-5 rounded-xl border border-gray-100">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <p className="font-semibold text-gray-700">
                  Evidencias de Operaciones
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Soportes asociados al Paz y Salvo enviado por Operaciones.
                  Son documentos de consulta para RRLL y no hacen parte del PDF oficial.
                </p>
              </div>

              {!loadingEvidenciasOperaciones &&
                evidenciasOperaciones.length > 0 && (
                  <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-3 py-1">
                    {evidenciasOperaciones.length} evidencia
                    {evidenciasOperaciones.length === 1 ? "" : "s"}
                  </div>
                )}
            </div>

            {loadingEvidenciasOperaciones ? (
              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-4 text-sm text-slate-600">
                Cargando evidencias de Operaciones...
              </div>
            ) : errorEvidenciasOperaciones ? (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700">
                {errorEvidenciasOperaciones}
              </div>
            ) : evidenciasOperaciones.length === 0 ? (
              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-4 text-sm text-slate-500">
                No hay evidencias de Operaciones registradas para este retiro.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {evidenciasOperaciones.map((evidencia, index) => {
                  const nombreArchivo =
                    evidencia?.NombreArchivoOriginal ||
                    evidencia?.NombreArchivo ||
                    "archivo";

                  const extension = String(
                    evidencia?.ExtensionArchivo ||
                      (nombreArchivo.match(/\.[a-z0-9]+$/i)?.[0] || "")
                  )
                    .toLowerCase()
                    .trim();

                  const esExcel = [".xls", ".xlsx", "xls", "xlsx"].includes(
                    extension
                  );

                  return (
                    <div
                      key={
                        evidencia?.IdPazYSalvoEvidencia ||
                        `${evidencia?.TipoEvidencia || "evidencia"}-${index}`
                      }
                      className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                    >
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900">
                            {index + 1}.{" "}
                            {getLabelEvidenciaOperaciones(
                              evidencia?.TipoEvidencia
                            )}
                          </p>

                          <p className="mt-1 text-xs text-emerald-700 font-semibold break-words">
                            {nombreArchivo}
                          </p>

                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                            {evidencia?.ExtensionArchivo ? (
                              <span>{evidencia.ExtensionArchivo}</span>
                            ) : null}
                            {evidencia?.PesoArchivo ? (
                              <span>
                                {formatFileSize(evidencia.PesoArchivo)}
                              </span>
                            ) : null}
                            {evidencia?.CreadoPor ? (
                              <span>
                                Cargado por: {evidencia.CreadoPor}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            className="border-gray-200"
                            disabled={esExcel}
                            title={
                              esExcel
                                ? "Los archivos de Excel se descargan para su consulta."
                                : "Ver evidencia"
                            }
                            onClick={async () => {
                              try {
                                await abrirEvidenciaOperaciones(evidencia);
                              } catch (error) {
                                console.error(
                                  "Error abriendo evidencia de Operaciones:",
                                  error
                                );
                                alert(
                                  error?.message ||
                                    "No se pudo abrir la evidencia de Operaciones."
                                );
                              }
                            }}
                          >
                            Ver
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            className="border-gray-200"
                            onClick={async () => {
                              try {
                                await descargarEvidenciaOperaciones(evidencia);
                              } catch (error) {
                                console.error(
                                  "Error descargando evidencia de Operaciones:",
                                  error
                                );
                                alert(
                                  error?.message ||
                                    "No se pudo descargar la evidencia de Operaciones."
                                );
                              }
                            }}
                          >
                            Descargar
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ✅ Estado del Proceso General (UI) — AL FINAL */}
          <div className="mt-6 bg-white p-5 rounded-xl border border-gray-100">
            <p className="font-semibold text-gray-700 mb-3">
              Estado del Proceso General
            </p>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-8">
                <Label className="text-xs text-gray-600">Estado</Label>

                <Select
                  value={estadoSeleccionado}
                  onValueChange={setEstadoSeleccionado}
                >
                  <SelectTrigger className="bg-white h-12 border border-emerald-200">
                    <SelectValue placeholder="Seleccionar." />
                  </SelectTrigger>

                  <SelectContent className="max-h-60 overflow-y-auto">
                   <SelectItem value="CERRADO">ENVIAR A NÓMINA</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-4">
                <Button
                  type="button"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 h-12"
                  onClick={handleActualizarEstadoProceso}
                  disabled={loadingActualizar}
                >
                  {loadingActualizar ? "Actualizando..." : "Actualizar Estado Proceso"}
                </Button>
              </div>
            </div>

            {estadoSeleccionado === "CERRADO" &&
              !esNuncaIngreso &&
              !adjuntosBackend[keyFromLabel(`${form.motivoRetiro}_PAZ Y SALVO`)] &&
              !adjuntos[keyFromLabel(`${form.motivoRetiro}_PAZ Y SALVO`)] && (
                <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Falta adjuntar el Paz y Salvo para poder cerrar el proceso.
                </div>
              )}
          </div>

          <div className="mt-3 text-xs text-gray-500">
            Estado actual: <b>{estadoProceso}</b> | Owner: <b>{ownerProceso}</b>
          </div>

          {retiroBloqueado && (
            <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Este retiro se encuentra <b>CERRADO</b>. Para modificarlo nuevamente, Nómina debe devolverlo a estado <b>ABIERTO</b>.
            </div>
          )}
        </div>
      </div>
    );
  }

  // --------------------------
  // VISTA RETIROS (CABECERA)
  // --------------------------
  return (
    <div className="w-full min-w-0 px-0 py-3 sm:p-4 md:p-6 xl:w-[calc(100%+12rem)] xl:-ml-24">
      <div className="min-w-0 w-full rounded-2xl border-t-4 border-emerald-600 bg-white p-3 shadow-xl sm:p-5 md:p-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Relaciones Laborales</h2>
            <p className="text-sm text-gray-500">Retiros - búsqueda y cabecera</p>
          </div>

          <Button
            variant="outline"
            className="border-gray-200"
            onClick={() => setStep("retiros_inicio")}
          >
            Volver
          </Button>
        </div>

        {/* Filtro */}
        <div className="mt-6 min-w-0 rounded-xl border border-gray-100 bg-gray-50 p-3 sm:p-5">
          <p className="font-semibold text-gray-700">Filtro</p>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end mt-3">
            <div className="md:col-span-4">
              <Label className="text-xs text-gray-600">Tipo Documento</Label>
              <Select
                value={filtroTipoDocumento || ""}
                onValueChange={(v) => setFiltroTipoDocumento(v)}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Seleccionar..." />
                </SelectTrigger>
                <SelectContent>
                  {["CC", "CE", "TI", "PPT"].map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-6">
              <Label className="text-xs text-gray-600">
                Número de documento o nombre
              </Label>
              <Input
                value={filtroDocumento}
                onChange={(e) => {
                  setFiltroDocumento(e.target.value);
                  setResultadosBusqueda([]);
                  setErrorBuscar("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !loadingBuscar) {
                    handleBuscar();
                  }
                }}
                placeholder="Escriba el número de documento o nombre"
                className="bg-white"
              />
              <p className="mt-1 text-[11px] text-gray-500">
                Puede escribir el documento completo o una parte del nombre y los apellidos.
              </p>
            </div>

            <div className="md:col-span-2">
              <Button
                onClick={() => handleBuscar()}
                className="w-full bg-emerald-600 hover:bg-emerald-700"
                disabled={loadingBuscar}
              >
                {loadingBuscar ? "Buscando..." : "Buscar"}
              </Button>
            </div>
          </div>

          {errorBuscar ? (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {errorBuscar}
            </div>
          ) : null}

          {resultadosBusqueda.length > 1 ? (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-4">
              <div className="mb-3">
                <p className="font-semibold text-gray-800">
                  Seleccione el trabajador
                </p>
                <p className="text-xs text-gray-500">
                  Se encontraron {resultadosBusqueda.length} coincidencias.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {resultadosBusqueda.map((trabajador) => (
                  <button
                    key={trabajador.IdRegistroPersonal}
                    type="button"
                    onClick={() => handleBuscar(trabajador)}
                    className="rounded-xl border border-gray-200 bg-white p-3 text-left transition hover:border-emerald-500 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <p className="font-semibold text-gray-800">
                      {String(trabajador.NombreCompleto ||
                        `${trabajador.Nombres || ""} ${trabajador.Apellidos || ""}`.trim()).toUpperCase()}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-600">
                      <span className="rounded-full bg-gray-100 px-2 py-1">
                        {getTipoDocumentoById(trabajador.IdTipoIdentificacion)}
                      </span>
                      <span>{trabajador.NumeroDocumento}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Datos Personales */}
        <div className="mt-6 bg-white p-5 rounded-xl border border-gray-100">
          <p className="font-semibold text-gray-700 mb-4">Datos Personales</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-4">
            <div className="col-span-1 sm:col-span-2 md:col-span-12">
              <Label className="text-xs text-gray-600">Empresa contratante</Label>
              {(() => {
                const empresa = getEmpresaContratanteInfo({
                  CodigoEmpresa: form.codigoEmpresa,
                  NombreEmpresa: form.nombreEmpresa,
                });

                return (
                  <div className="mt-1 flex min-h-[42px] flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5">
                    <span
                      className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${empresa.badgeClass}`}
                    >
                      {empresa.codigo}
                    </span>
                    <span className="font-semibold text-gray-800">{empresa.nombre}</span>
                  </div>
                );
              })()}
            </div>

           <div className="col-span-1 sm:col-span-2 md:col-span-3">
              <Label className="text-xs text-gray-600">Fecha de Proceso</Label>
             <Input
              type="date"
              value={form.fechaProceso || ""}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  fechaProceso: e.target.value,
                }))
              }
            />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Tipo ID</Label>
              <Select
                value={form.tipoId || ""}
                onValueChange={(v) => setForm((p) => ({ ...p, tipoId: v }))}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Seleccionar..." />
                </SelectTrigger>
                <SelectContent>
                  {["CC", "CE", "TI", "PPT"].map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Número documento</Label>
              <Input value={form.numeroDocumento || ""} readOnly className="bg-gray-50" />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Nombre</Label>
              <Input value={String(form.nombre || "").toUpperCase()} readOnly className="bg-gray-50" />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Cargo</Label>
              <Input value={form.cargo} readOnly className="bg-gray-50" />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Dirección de residencia</Label>
              <Input value={form.direccionResidencia} readOnly className="bg-gray-50" />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Barrio</Label>
              <Input value={form.barrio} readOnly className="bg-gray-50" />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Teléfono</Label>
              <Input value={form.telefono} readOnly className="bg-gray-50" />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Correo</Label>
              <Input value={form.correo} readOnly className="bg-gray-50" />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Fecha de ingreso</Label>
              <Input type="date" value={form.fechaInicio || ""} readOnly className="bg-gray-50" />
            </div>



            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Fecha envío operaciones</Label>
              <Input
                type="text"
                value={form.fechaEnvioOperaciones || ""}
                readOnly
                className="bg-white font-bold text-gray-700 cursor-default"
              />
            </div>

           <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Último día laborado</Label>
              <Input
                type="date"
                value={form.fechaFinal || ""}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    fechaFinal: e.target.value,
                  }))
                }
                className="bg-white font-bold text-gray-700"
                title={
                  form.fechaFinal
                    ? "Puede ajustarse manualmente mientras Operaciones no haya registrado el Paz y Salvo."
                    : "Ingrese manualmente el último día laborado mientras Operaciones registra el Paz y Salvo."
                }
              />
            </div>

            <div className="md:col-span-3">
              <Label className="text-xs text-gray-600">Fecha cierre proceso</Label>
              <Input
                type="text"
                value={form.fechaCierreProceso || ""}
                readOnly
                className="bg-white font-bold text-gray-700 cursor-default"
              />
            </div>

            {faltaPazYSalvo && (
              <div className="md:col-span-12">
                <p className="mt-2 text-xs text-gray-500">
                  ⚠️ Aún no hay Paz y Salvo de Operaciones. El <b>último día laborado</b> se cargará
                  automáticamente cuando Operaciones lo registre. (Presiona <b>Buscar</b> para refrescar)
                </p>
              </div>
            )}

            {/* Cliente */}
            <div className="col-span-1 sm:col-span-2 md:col-span-3">
              <Label className="text-xs text-gray-600">Cliente</Label>
              <Select
                value={form.cliente || ""}
                onValueChange={(v) =>
                  setForm((p) => ({
                    ...p,
                    cliente: v,
                    idCliente: getClienteIdByName(v),
                  }))
                }
              >
                <SelectTrigger className="bg-white min-h-[64px] h-auto items-start py-2">
                  <SelectValue
                    placeholder="Seleccionar."
                    className="whitespace-normal break-words text-left leading-5"
                  />
                </SelectTrigger>

                <SelectContent className="max-h-72 overflow-y-auto">
                  {clientes.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="hidden">
              IdRegistroPersonal: <b>{String(form.idRegistroPersonal ?? "")}</b> | IdRetiroLaboral:{" "}
              <b>{String(form.idRetiroLaboral ?? "")}</b> | IdCliente:{" "}
              <b>{String(form.idCliente ?? "")}</b> | IdMotivoRetiro:{" "}
              <b>{String(form.idMotivoRetiro ?? "")}</b>
            </div>
            </div>

             {/* Motivo de retiro */}
            <div className="col-span-1 sm:col-span-2 md:col-span-4">
                <Label className="text-xs text-gray-600">Motivo de retiro</Label>

            <Select
                  value={
                    form.idMotivoRetiro
                      ? getMotivoValueById(form.idMotivoRetiro)
                      : (form.motivoRetiro || "")
                  }
                  onValueChange={handleSelectMotivo}
                  disabled={retiroBloqueado}
                >
                <SelectTrigger
                        className={`bg-white min-h-[64px] h-auto items-start py-2 ${
                          retiroBloqueado
                            ? "bg-slate-100 text-slate-500 cursor-not-allowed"
                            : "bg-white"
                        }`}
                      >
                    <SelectValue
                      placeholder="Seleccionar."
                      className="whitespace-normal break-words text-left leading-5"
                    />
                  </SelectTrigger>

                  <SelectContent className="max-h-64 overflow-y-auto">
                    {motivos.map((m) => (
                      <SelectItem key={m} value={m}>
                        {pretty(m)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <p className="mt-2 text-xs text-gray-500">
                  * Al seleccionar un motivo se abre la vista de documentos automáticamente.
                </p>

                {retiroBloqueado && (
                <p className="mt-2 text-xs text-amber-700">
                  ⚠️ El motivo de retiro no se puede cambiar porque el proceso ya está en estado <b>CERRADO</b>.
                </p>
              )}

                {/* ✅ BOTONES */}
                <div className="mt-3 flex flex-wrap items-center justify-start gap-3">
                <button
                type="button"
                className="bg-sky-600 hover:bg-sky-700 text-white shadow-md rounded-xl px-6 py-3"
                onClick={() => {
                  console.log("CLICK BOTON IR DOCS", form.idRetiroLaboral);

                  if (!form.idRetiroLaboral) {
                    setMsgActualizar("⚠️ Aún no hay un retiro activo. Presiona Buscar o selecciona un motivo para crearlo.");
                    return;
                  }

                  abrirVistaDocumentos(form.idRetiroLaboral);
                }}
                title={form.idRetiroLaboral ? "Volver a documentos" : "Aún no hay retiro activo"}
              >
                  Ir a documentos
                </button>
                    <Button
                      type="button"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-md rounded-xl px-6"
                      onClick={handleActualizarCabecera}
                      disabled={loadingActualizar}
                    >
                      {loadingActualizar ? "Actualizando..." : "Actualizar"}
                    </Button>
                  </div>

                  {/* ✅ ALERTA BONITA (pegada al campo) */}
                  {msgActualizar ? (
                    <div className="mt-3 w-full max-w-md rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      {msgActualizar}
                    </div>
                  ) : null}

                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        }