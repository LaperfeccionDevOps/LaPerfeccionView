import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const estilos = {
  exito: { Icono: CheckCircle2, color: 'text-emerald-600', fondo: 'bg-emerald-50' },
  error: { Icono: XCircle, color: 'text-red-600', fondo: 'bg-red-50' },
  advertencia: { Icono: AlertTriangle, color: 'text-amber-600', fondo: 'bg-amber-50' },
  informacion: { Icono: Info, color: 'text-blue-600', fondo: 'bg-blue-50' },
};

const AlertaComercial = ({ abierta = false, tipo = 'exito', titulo = 'Operación exitosa', mensaje = '', detalle, onCerrar, onConfirmar, textoConfirmar = 'Aceptar', textoCancelar = 'Cancelar' }) => {
  const { Icono, color, fondo } = estilos[tipo] || estilos.informacion;
  return (
    <Dialog open={abierta} onOpenChange={(open) => { if (!open) onCerrar?.(); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl border-t-4 border-t-emerald-700 bg-white p-6 shadow-2xl sm:p-8" style={{ backgroundColor: "#ffffff", borderRadius: "1rem" }}>
        <div className="flex flex-col items-center gap-4 text-center">
          <div className={`flex h-20 w-20 items-center justify-center rounded-full ${fondo}`}>
            <Icono className={`h-12 w-12 ${color}`} aria-hidden="true" />
          </div>
          <DialogTitle className="text-center text-2xl font-bold text-gray-900">{titulo}</DialogTitle>
          <DialogDescription className="whitespace-pre-wrap text-center text-sm text-gray-600">{mensaje}</DialogDescription>
          {detalle && <div className="w-full rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">{detalle}</div>}
          <div className="flex w-full gap-3 pt-2">
            {onConfirmar && <Button type="button" variant="outline" className="flex-1" onClick={onCerrar}>{textoCancelar}</Button>}
            <Button type="button" className="flex-1 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800" onClick={onConfirmar || onCerrar}>{textoConfirmar}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AlertaComercial;
