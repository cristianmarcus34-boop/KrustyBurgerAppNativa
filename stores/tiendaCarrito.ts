// stores/tiendaCarrito.ts - CON AGREGAR POR CANTIDAD Y RANKING DIFERIDO
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Producto, ElementoCarrito } from '../lib/tipos';
import { tiendaFavoritos } from './tiendaFavoritos';
import { tiendaAutenticacion } from './tiendaAutenticacion';
import { supabase } from '../lib/supabase';
import {
  esHamburguesa,
  obtenerClaveElementoCarrito,
  obtenerPrecioElementoCarrito,
  type TamanoBurger,
} from '../lib/burgers';
import { tiendaConfiguracionBurger } from './tiendaConfiguracionBurger';

// ============================================================
// ⏱️ TIMERS DE RANKING POR PRODUCTO
// ============================================================
// Guardamos los timers acá para poder cancelarlos si el producto
// se quita del carrito antes de los 2s.
const timersRanking: Record<string, ReturnType<typeof setTimeout>> = {};
let timerSincronizacionRemota: ReturnType<typeof setTimeout> | null = null;

const getProductoId = (producto: Producto): string | null => {
  const id = producto?.id || (producto as any)?.identificacion;
  return id != null ? String(id) : null;
};

const sincronizarCarritoRemoto = (elementos: ElementoCarrito[]) => {
  if (timerSincronizacionRemota) {
    clearTimeout(timerSincronizacionRemota);
  }

  timerSincronizacionRemota = setTimeout(async () => {
    try {
      const { perfil, sesion } = tiendaAutenticacion.getState();
      if (!sesion || !perfil?.id || perfil.acepta_promociones !== true) return;

      const items = elementos
        .map((elemento) => ({
          id: getProductoId(elemento.producto),
          cantidad: Math.max(1, Math.min(999, Math.floor(elemento.cantidad))),
        }))
        .filter((item): item is { id: string; cantidad: number } =>
          item.id !== null
        );

      const { error } = await supabase.rpc(
        'sincronizar_carrito_abandonado',
        { p_items: items },
      );

      if (error) {
        console.warn('⚠️ [Carrito] No se pudo sincronizar el snapshot:', error.message);
      }
    } catch (error) {
      console.warn('⚠️ [Carrito] Error sincronizando snapshot:', error);
    }
  }, 1000);
};

// ============================================================
// 📦 STORE
// ============================================================
interface EstadoCarrito {
  elementos: ElementoCarrito[];
  cargando: boolean;

  cargarCarrito: () => Promise<void>;
  agregarProducto: (producto: Producto, cantidad?: number, tamanoBurger?: TamanoBurger) => Promise<void>;
  quitarProducto: (claveElemento: string) => Promise<void>;
  aumentarCantidad: (claveElemento: string) => Promise<void>;
  disminuirCantidad: (claveElemento: string) => Promise<void>;
  vaciarCarrito: () => Promise<void>;
  calcularTotal: () => number;
  cantidadTotal: () => number;
}

export const tiendaCarrito = create<EstadoCarrito>((set, get) => ({
  elementos: [],
  cargando: true,

  // ============================================================
  // 🔄 CARGAR
  // ============================================================
  cargarCarrito: async () => {
    try {
      const guardado = await AsyncStorage.getItem('carrito_krusty');
      if (guardado) {
        const elementos = JSON.parse(guardado) as ElementoCarrito[];
        set({ elementos, cargando: false });
        sincronizarCarritoRemoto(elementos);
      } else {
        set({ cargando: false });
      }
    } catch (error) {
      console.error('❌ Error cargando carrito:', error);
      set({ cargando: false });
    }
  },

  // ============================================================
  // ➕ AGREGAR PRODUCTO (con cantidad)
  // ============================================================
  agregarProducto: async (producto, cantidad = 1, tamanoBurger) => {
    const idProducto = getProductoId(producto);
    if (!idProducto || cantidad <= 0) return;

    const tamanoSeleccionado = esHamburguesa(producto)
      ? tamanoBurger || 'regular'
      : undefined;
    const nuevoElemento: ElementoCarrito = {
      producto,
      cantidad,
      ...(tamanoSeleccionado ? { tamanoBurger: tamanoSeleccionado } : {}),
    };
    const claveNuevoElemento = obtenerClaveElementoCarrito(nuevoElemento);

    // 1. Actualizar estado INMEDIATAMENTE
    const nuevosElementos = [...get().elementos];
    const indice = nuevosElementos.findIndex(
      (elemento) => obtenerClaveElementoCarrito(elemento) === claveNuevoElemento,
    );

    if (indice !== -1) {
      nuevosElementos[indice] = {
        ...nuevosElementos[indice],
        cantidad: nuevosElementos[indice].cantidad + cantidad,
      };
    } else {
      nuevosElementos.push(nuevoElemento);
    }

    set({ elementos: nuevosElementos });
    sincronizarCarritoRemoto(nuevosElementos);
    console.log('🛒 [Carrito] Producto agregado x', cantidad, '→ total:', get().cantidadTotal());

    // 2. Persistir en background
    setTimeout(() => {
      AsyncStorage.setItem('carrito_krusty', JSON.stringify(nuevosElementos))
        .catch((error) => console.error('❌ Error guardando carrito:', error));
    }, 0);

    // 3. Ranking diferido (2s) — SOLO UNA VEZ por producto, y cancelable
    //    Si el timer ya existe, lo cancelamos y lo recreamos para acumular.
    if (timersRanking[idProducto]) {
      clearTimeout(timersRanking[idProducto]);
      delete timersRanking[idProducto];
    }

    timersRanking[idProducto] = setTimeout(() => {
      try {
        // ✅ Solo registrar si el producto SIGUE en el carrito
        const sigueEnCarrito = get().elementos.some(
          (e) => getProductoId(e.producto) === idProducto
        );

        if (!sigueEnCarrito) {
          console.log('⏭️ [Ranking] Producto ya no está en carrito, skip:', idProducto);
          delete timersRanking[idProducto];
          return;
        }

        const { perfil } = tiendaAutenticacion.getState();
        if (perfil?.id) {
          tiendaFavoritos
            .getState()
            .agregarAlRanking(String(perfil.id), producto)
            .catch((favError) =>
              console.log('⚠️ [Ranking] Error registrando:', favError)
            );
        }
      } catch (favError) {
        console.log('⚠️ [Ranking] Error inesperado:', favError);
      } finally {
        delete timersRanking[idProducto];
      }
    }, 2000);
  },

  // ============================================================
  // ➖ QUITAR PRODUCTO
  // ============================================================
  quitarProducto: async (claveElemento) => {
    try {
      const elemento = get().elementos.find(
        (actual) => obtenerClaveElementoCarrito(actual) === claveElemento,
      );
      const idProducto = elemento ? getProductoId(elemento.producto) : null;

      const elementos = get().elementos.filter(
        (actual) => obtenerClaveElementoCarrito(actual) !== claveElemento
      );
      const quedanVariantesProducto = idProducto && elementos.some(
        (actual) => getProductoId(actual.producto) === idProducto,
      );
      if (idProducto && !quedanVariantesProducto && timersRanking[idProducto]) {
        clearTimeout(timersRanking[idProducto]);
        delete timersRanking[idProducto];
      }

      set({ elementos });
      sincronizarCarritoRemoto(elementos);
      console.log('🛒 [Carrito] Producto quitado → total:', get().cantidadTotal());

      setTimeout(() => {
        AsyncStorage.setItem('carrito_krusty', JSON.stringify(elementos))
          .catch((error) => console.error('❌ Error guardando carrito:', error));
      }, 0);
    } catch (error) {
      console.error('❌ Error quitando producto:', error);
    }
  },

  // ============================================================
  // ⬆️ AUMENTAR
  // ============================================================
  aumentarCantidad: async (claveElemento) => {
    try {
      const elementos = get().elementos.map((e) => {
        if (obtenerClaveElementoCarrito(e) === claveElemento) {
          return { ...e, cantidad: e.cantidad + 1 };
        }
        return e;
      });

      set({ elementos });
      sincronizarCarritoRemoto(elementos);

      setTimeout(() => {
        AsyncStorage.setItem('carrito_krusty', JSON.stringify(elementos))
          .catch((error) => console.error('❌ Error guardando carrito:', error));
      }, 0);
    } catch (error) {
      console.error('❌ Error aumentando cantidad:', error);
    }
  },

  // ============================================================
  // ⬇️ DISMINUIR
  // ============================================================
  disminuirCantidad: async (claveElemento) => {
    try {
      const elementos = get().elementos
        .map((e) => {
          if (obtenerClaveElementoCarrito(e) === claveElemento) {
            return { ...e, cantidad: Math.max(0, e.cantidad - 1) };
          }
          return e;
        })
        .filter((e) => e.cantidad > 0);

      // ✅ Si el producto llegó a 0 y fue eliminado, cancelar timer
      const sigueExistiendo = elementos.some(
        (e) => obtenerClaveElementoCarrito(e) === claveElemento
      );
      const idProducto = claveElemento.split(':')[0];
      const quedanVariantesProducto = elementos.some(
        (elemento) => getProductoId(elemento.producto) === idProducto,
      );
      if (!sigueExistiendo && !quedanVariantesProducto && timersRanking[idProducto]) {
        clearTimeout(timersRanking[idProducto]);
        delete timersRanking[idProducto];
      }

      set({ elementos });
      sincronizarCarritoRemoto(elementos);

      setTimeout(() => {
        AsyncStorage.setItem('carrito_krusty', JSON.stringify(elementos))
          .catch((error) => console.error('❌ Error guardando carrito:', error));
      }, 0);
    } catch (error) {
      console.error('❌ Error disminuyendo cantidad:', error);
    }
  },

  // ============================================================
  // 🗑️ VACIAR
  // ============================================================
  vaciarCarrito: async () => {
    try {
      // ✅ Cancelar TODOS los timers
      Object.keys(timersRanking).forEach((id) => {
        clearTimeout(timersRanking[id]);
        delete timersRanking[id];
      });

      set({ elementos: [] });
      sincronizarCarritoRemoto([]);

      setTimeout(() => {
        AsyncStorage.removeItem('carrito_krusty')
          .catch((error) => console.error('❌ Error eliminando carrito:', error));
      }, 0);
    } catch (error) {
      console.error('❌ Error vaciando carrito:', error);
    }
  },

  // ============================================================
  // 💰 CÁLCULOS
  // ============================================================
  calcularTotal: () => {
    const recargoSuper = tiendaConfiguracionBurger.getState().recargoSuper;
    return get().elementos.reduce((suma, e) => {
      const precio = obtenerPrecioElementoCarrito(e, recargoSuper);
      return suma + precio * e.cantidad;
    }, 0);
  },

  cantidadTotal: () => {
    return get().elementos.reduce((suma, e) => suma + e.cantidad, 0);
  },
}));