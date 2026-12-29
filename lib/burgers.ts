import type { ElementoCarrito, Producto } from './tipos';

export type TamanoBurger = 'regular' | 'super';

const CATEGORIAS_BURGERS = new Set([
  'burger',
  'burgers',
  'hamburguesa',
  'hamburguesas',
]);

export const esHamburguesa = (producto: Pick<Producto, 'categoria'>): boolean =>
  CATEGORIAS_BURGERS.has(String(producto.categoria || '').trim().toLowerCase());

export const obtenerTamanoBurger = (elemento: ElementoCarrito): TamanoBurger | null => {
  if (!esHamburguesa(elemento.producto)) return null;
  return elemento.tamanoBurger || 'regular';
};

export const obtenerClaveElementoCarrito = (elemento: ElementoCarrito): string => {
  const tamano = obtenerTamanoBurger(elemento);
  return tamano ? `${elemento.producto.id}:${tamano}` : String(elemento.producto.id);
};

export const obtenerPrecioElementoCarrito = (
  elemento: ElementoCarrito,
  recargoSuper: number,
): number => {
  const precioBase = Number(elemento.producto.precio) || 0;
  return precioBase + (obtenerTamanoBurger(elemento) === 'super' ? recargoSuper : 0);
};

export const obtenerDescripcionTamanoBurger = (tamano: TamanoBurger): string =>
  tamano === 'super' ? 'Súper · 125 g · pan artesano' : 'Regular · 85 g · pan de sésamo';
