// utils/horarioAtencion.ts
// Lógica de horario de atención de Krusty Burger.
// Mié-Vie: 19:30-23:30
// Sáb-Dom: 12:00-15:30 y 19:30-23:30
// Lun-Mar: cerrado

export interface BloqueHorario {
    apertura: { hora: number; minuto: number };
    cierre: { hora: number; minuto: number };
}

export interface DiaHorario {
    dia: number; // 0=Domingo, 1=Lunes, ..., 6=Sábado
    nombre: string;
    bloques: BloqueHorario[];
}

// Horario semanal (en hora local del dispositivo)
export const HORARIO_SEMANAL: DiaHorario[] = [
    {
        dia: 0, // Domingo
        nombre: 'Domingo',
        bloques: [
            { apertura: { hora: 12, minuto: 0 }, cierre: { hora: 15, minuto: 30 } },
            { apertura: { hora: 19, minuto: 30 }, cierre: { hora: 23, minuto: 30 } },
        ],
    },
    {
        dia: 1, // Lunes
        nombre: 'Lunes',
        bloques: [], // cerrado
    },
    {
        dia: 2, // Martes
        nombre: 'Martes',
        bloques: [], // cerrado
    },
    {
        dia: 3, // Miércoles
        nombre: 'Miércoles',
        bloques: [
            { apertura: { hora: 19, minuto: 30 }, cierre: { hora: 23, minuto: 30 } },
        ],
    },
    {
        dia: 4, // Jueves
        nombre: 'Jueves',
        bloques: [
            { apertura: { hora: 19, minuto: 30 }, cierre: { hora: 23, minuto: 30 } },
        ],
    },
    {
        dia: 5, // Viernes
        nombre: 'Viernes',
        bloques: [
            { apertura: { hora: 19, minuto: 30 }, cierre: { hora: 23, minuto: 30 } },
        ],
    },
    {
        dia: 6, // Sábado
        nombre: 'Sábado',
        bloques: [
            { apertura: { hora: 12, minuto: 0 }, cierre: { hora: 15, minuto: 30 } },
            { apertura: { hora: 19, minuto: 30 }, cierre: { hora: 23, minuto: 30 } },
        ],
    },
];

// Helpers de tiempo
const minutosDelDia = (hora: number, minuto: number): number => hora * 60 + minuto;

export type EstadoApertura = 'abierto' | 'cerrado' | 'por_abrir' | 'por_cerrar';

export interface InfoApertura {
    abierto: boolean;
    estado: EstadoApertura;
    /** Texto corto para badge: "Abierto", "Cerrado", "Abre 19:30", "Cierra 23:30" */
    textoBadge: string;
    /** Texto largo para modal: "El soporte responde de 19:30 a 23:30. Tu mensaje será respondido cuando abramos." */
    textoLargo: string;
    /** Próxima apertura (si está cerrado): "Abre hoy a las 19:30" o "Abre el miércoles a las 19:30" */
    proximaApertura: string | null;
    /** Próximo cierre (si está abierto): "Cierra a las 23:30" */
    proximoCierre: string | null;
}

const formatearHora = (hora: number, minuto: number): string => {
    const h = String(hora).padStart(2, '0');
    const m = String(minuto).padStart(2, '0');
    return `${h}:${m}`;
};

const NOMBRES_DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/**
 * Calcula el estado de apertura según la hora actual.
 */
export function calcularEstadoApertura(ahora: Date = new Date()): InfoApertura {
    const diaActual = ahora.getDay();
    const minutosActuales = minutosDelDia(ahora.getHours(), ahora.getMinutes());
    const diaConfig = HORARIO_SEMANAL[diaActual];

    // 1. ¿Está abierto ahora?
    for (const bloque of diaConfig.bloques) {
        const apertura = minutosDelDia(bloque.apertura.hora, bloque.apertura.minuto);
        const cierre = minutosDelDia(bloque.cierre.hora, bloque.cierre.minuto);

        if (minutosActuales >= apertura && minutosActuales < cierre) {
            const minutosParaCerrar = cierre - minutosActuales;

            // Si cierra en menos de 30 min → "Por cerrar"
            if (minutosParaCerrar <= 30) {
                return {
                    abierto: true,
                    estado: 'por_cerrar',
                    textoBadge: `Cierra ${formatearHora(bloque.cierre.hora, bloque.cierre.minuto)}`,
                    textoLargo: `Estamos abiertos. Cerramos a las ${formatearHora(bloque.cierre.hora, bloque.cierre.minuto)}.`,
                    proximaApertura: null,
                    proximoCierre: formatearHora(bloque.cierre.hora, bloque.cierre.minuto),
                };
            }

            // Si abre en menos de 30 min (borde) o está en pleno horario
            return {
                abierto: true,
                estado: 'abierto',
                textoBadge: 'Abierto',
                textoLargo: `Estamos abiertos hasta las ${formatearHora(bloque.cierre.hora, bloque.cierre.minuto)}.`,
                proximaApertura: null,
                proximoCierre: formatearHora(bloque.cierre.hora, bloque.cierre.minuto),
            };
        }
    }

    // 2. No está abierto ahora → buscar próxima apertura
    //    a) Primero, ¿hay otro bloque HOY más tarde?
    for (const bloque of diaConfig.bloques) {
        const apertura = minutosDelDia(bloque.apertura.hora, bloque.apertura.minuto);
        if (minutosActuales < apertura) {
            const minutosParaAbrir = apertura - minutosActuales;

            // Si abre en menos de 30 min → "Por abrir"
            if (minutosParaAbrir <= 30) {
                return {
                    abierto: false,
                    estado: 'por_abrir',
                    textoBadge: `Abre ${formatearHora(bloque.apertura.hora, bloque.apertura.minuto)}`,
                    textoLargo: `Abrimos hoy a las ${formatearHora(bloque.apertura.hora, bloque.apertura.minuto)}.`,
                    proximaApertura: `Hoy a las ${formatearHora(bloque.apertura.hora, bloque.apertura.minuto)}`,
                    proximoCierre: null,
                };
            }

            return {
                abierto: false,
                estado: 'cerrado',
                textoBadge: `Abre ${formatearHora(bloque.apertura.hora, bloque.apertura.minuto)}`,
                textoLargo: `Abrimos hoy a las ${formatearHora(bloque.apertura.hora, bloque.apertura.minuto)}. Tu mensaje será respondido cuando abramos.`,
                proximaApertura: `Hoy a las ${formatearHora(bloque.apertura.hora, bloque.apertura.minuto)}`,
                proximoCierre: null,
            };
        }
    }

    //    b) Buscar en días siguientes
    for (let i = 1; i <= 7; i++) {
        const diaFuturo = (diaActual + i) % 7;
        const configFuturo = HORARIO_SEMANAL[diaFuturo];

        if (configFuturo.bloques.length > 0) {
            const primerBloque = configFuturo.bloques[0];
            const horaApertura = formatearHora(primerBloque.apertura.hora, primerBloque.apertura.minuto);
            const nombreDia = i === 1 ? 'mañana' : `el ${NOMBRES_DIAS_CORTOS[diaFuturo]}`;

            return {
                abierto: false,
                estado: 'cerrado',
                textoBadge: 'Cerrado',
                textoLargo: `Estamos cerrados. Abrimos ${nombreDia} a las ${horaApertura}. Tu mensaje será respondido cuando abramos.`,
                proximaApertura: `${nombreDia} a las ${horaApertura}`,
                proximoCierre: null,
            };
        }
    }

    // Fallback (no debería pasar)
    return {
        abierto: false,
        estado: 'cerrado',
        textoBadge: 'Cerrado',
        textoLargo: 'Estamos cerrados. Tu mensaje será respondido cuando abramos.',
        proximaApertura: null,
        proximoCierre: null,
    };
}

/**
 * Hook que devuelve el estado actual y se actualiza cada minuto.
 */
export function useEstadoApertura(): InfoApertura {
    const [info, setInfo] = React.useState<InfoApertura>(() => calcularEstadoApertura());

    React.useEffect(() => {
        const actualizar = () => setInfo(calcularEstadoApertura());
        // Actualizar cada 60 segundos
        const interval = setInterval(actualizar, 60_000);
        return () => clearInterval(interval);
    }, []);

    return info;
}

// Import necesario para el hook
import React from 'react';