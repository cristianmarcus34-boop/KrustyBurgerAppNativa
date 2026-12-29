import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export const RECARGO_SUPER_INICIAL = 2000;

interface EstadoConfiguracionBurger {
  recargoSuper: number;
  cargando: boolean;
  cargado: boolean;
  error: string | null;
  cargarConfiguracion: () => Promise<{ success: boolean; error?: string }>;
  actualizarRecargoSuper: (recargo: number) => Promise<{ success: boolean; error?: string }>;
}

export const tiendaConfiguracionBurger = create<EstadoConfiguracionBurger>((set) => ({
  recargoSuper: RECARGO_SUPER_INICIAL,
  cargando: false,
  cargado: false,
  error: null,

  cargarConfiguracion: async () => {
    set({ cargando: true, error: null });
    try {
      const { data, error } = await supabase
        .from('configuracion_burgers')
        .select('recargo_super')
        .eq('id', 1)
        .single();

      if (error) throw error;

      const recargo = Number(data.recargo_super);
      if (!Number.isFinite(recargo) || recargo < 0) {
        throw new Error('El recargo de Súper guardado no es válido.');
      }

      set({ recargoSuper: recargo, cargando: false, cargado: true, error: null });
      return { success: true };
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'No se pudo cargar el recargo de Súper.';
      console.error('Error cargando recargo de hamburguesas:', error);
      set({ cargando: false, cargado: false, error: mensaje });
      return { success: false, error: mensaje };
    }
  },

  actualizarRecargoSuper: async (recargo) => {
    if (!Number.isFinite(recargo) || recargo < 0) {
      return { success: false, error: 'El recargo debe ser un número mayor o igual a cero.' };
    }

    set({ cargando: true, error: null });
    try {
      const { data, error } = await supabase
        .from('configuracion_burgers')
        .update({ recargo_super: recargo, actualizado_en: new Date().toISOString() })
        .eq('id', 1)
        .select('recargo_super')
        .single();

      if (error) throw error;
      if (!data) throw new Error('No existe la configuración del recargo de Súper.');

      set({ recargoSuper: recargo, cargando: false, cargado: true, error: null });
      return { success: true };
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'No se pudo guardar el recargo de Súper.';
      console.error('Error actualizando recargo de hamburguesas:', error);
      set({ cargando: false, error: mensaje });
      return { success: false, error: mensaje };
    }
  },
}));
