import { supabase } from '../lib/supabase';
import type { EstadoReferido, Referido } from '../lib/tipos';

export interface ReferidoConNombre extends Referido {
    nombre_invitado: string | null;
}

export interface ResumenReferidos {
    codigo: string;
    estado: EstadoReferido | 'sin_referidor';
    invitaciones: number;
    puntosGanados: number;
}

type PerfilRelacionado = { nombre_cliente: string };

interface ReferidoConPerfilInvitado extends Referido {
    invitado: PerfilRelacionado | PerfilRelacionado[] | null;
}

interface ReferidorRelacionado {
    referidor: PerfilRelacionado | PerfilRelacionado[] | null;
}

const validarUsuarioId = (usuarioId: string): void => {
    if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
            .test(usuarioId)
    ) {
        throw new Error('El identificador del usuario no es válido.');
    }
};

const normalizarCodigoReferido = (codigo: string): string | null => {
    const codigoNormalizado = codigo.trim().toUpperCase();
    return /^KB[A-F0-9]{16}$/.test(codigoNormalizado)
        ? codigoNormalizado
        : null;
};

const obtenerCodigoPerfil = async (usuarioId: string): Promise<string> => {
    const { data, error } = await supabase
        .from('perfiles')
        .select('codigo_referido')
        .eq('id', usuarioId)
        .single();

    if (error) {
        throw error;
    }

    if (!data?.codigo_referido) {
        throw new Error('El perfil no tiene un código de referido.');
    }

    return data.codigo_referido;
};

const traducirErrorVinculacion = (mensaje: string): string => {
    const errorNormalizado = mensaje.toLocaleLowerCase();

    if (errorNormalizado.includes('código de referido no existe')) {
        return 'El código no existe.';
    }
    if (errorNormalizado.includes('límite de 10 referidos')) {
        return 'El referidor alcanzó el límite de 10 referidos del mes.';
    }
    if (errorNormalizado.includes('ya tiene un referidor vinculado')) {
        return 'Ya tenés un referidor vinculado.';
    }
    if (errorNormalizado.includes('después de crear un pedido')) {
        return 'No podés vincular un código después de crear un pedido.';
    }
    if (errorNormalizado.includes('propio código de referido')) {
        return 'No podés vincular tu propio código.';
    }

    return mensaje || 'No se pudo vincular el código. Intentá nuevamente.';
};

export const referidosService = {
    async obtenerMiCodigo(usuarioId: string): Promise<string> {
        validarUsuarioId(usuarioId);
        return obtenerCodigoPerfil(usuarioId);
    },

    async vincularCodigo(
        usuarioId: string,
        codigo: string
    ): Promise<{ success: boolean; error?: string }> {
        try {
            validarUsuarioId(usuarioId);
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error
                    ? error.message
                    : 'El identificador del usuario no es válido.',
            };
        }

        const codigoNormalizado = normalizarCodigoReferido(codigo);
        if (!codigoNormalizado) {
            return { success: false, error: 'El código no existe o no tiene un formato válido.' };
        }

        const { data: usuarioAutenticado, error: errorAutenticacion } =
            await supabase.auth.getUser();

        if (errorAutenticacion) {
            return {
                success: false,
                error: 'No se pudo validar la sesión. Iniciá sesión e intentá nuevamente.',
            };
        }

        if (!usuarioAutenticado.user || usuarioAutenticado.user.id !== usuarioId) {
            return {
                success: false,
                error: 'Iniciá sesión con tu cuenta para vincular el código.',
            };
        }

        const { error } = await supabase.rpc('vincular_referido', {
            p_codigo: codigoNormalizado,
        });

        if (error) {
            return {
                success: false,
                error: traducirErrorVinculacion(error.message),
            };
        }

        return { success: true };
    },

    async obtenerMisReferidos(usuarioId: string): Promise<ReferidoConNombre[]> {
        validarUsuarioId(usuarioId);

        const { data, error } = await supabase
            .from('referidos')
            .select(`
                *,
                invitado:perfiles!referidos_referido_id_fkey(nombre_cliente)
            `)
            .eq('referidor_id', usuarioId)
            .order('creado_en', { ascending: false });

        if (error) {
            throw error;
        }

        const referidos: ReferidoConPerfilInvitado[] = data ?? [];

        return referidos.map(({ invitado, ...referido }) => {
            const perfilInvitado = Array.isArray(invitado)
                ? invitado[0]
                : invitado;

            return {
                ...referido,
                nombre_invitado: perfilInvitado?.nombre_cliente ?? null,
            };
        });
    },

    async obtenerMiReferidor(
        usuarioId: string
    ): Promise<{ nombre: string } | null> {
        validarUsuarioId(usuarioId);

        const { data, error } = await supabase
            .from('referidos')
            .select(`
                referidor:perfiles!referidos_referidor_id_fkey(nombre_cliente)
            `)
            .eq('referido_id', usuarioId)
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!data) {
            return null;
        }

        const relacion = data as ReferidorRelacionado;
        const perfilReferidor = Array.isArray(relacion.referidor)
            ? relacion.referidor[0]
            : relacion.referidor;

        if (!perfilReferidor?.nombre_cliente) {
            throw new Error('No se pudo obtener el nombre de tu referidor.');
        }

        return { nombre: perfilReferidor.nombre_cliente };
    },

    async obtenerResumenReferidos(usuarioId: string): Promise<ResumenReferidos> {
        validarUsuarioId(usuarioId);

        const [codigo, resultadoReferidos] = await Promise.all([
            obtenerCodigoPerfil(usuarioId),
            supabase
                .from('referidos')
                .select('*')
                .or(`referidor_id.eq.${usuarioId},referido_id.eq.${usuarioId}`),
        ]);

        if (resultadoReferidos.error) {
            throw resultadoReferidos.error;
        }

        const referidos: Referido[] = resultadoReferidos.data ?? [];
        const invitaciones = referidos.filter(
            (referido) => referido.referidor_id === usuarioId
        );
        const miReferido = referidos.find(
            (referido) => referido.referido_id === usuarioId
        );

        const puntosComoReferidor = invitaciones.reduce(
            (total, referido) => total + referido.puntos_referidor_otorgados,
            0
        );
        const puntosComoReferido = miReferido?.puntos_referido_otorgados ?? 0;

        return {
            codigo,
            estado: miReferido?.estado ?? 'sin_referidor',
            invitaciones: invitaciones.length,
            puntosGanados: puntosComoReferidor + puntosComoReferido,
        };
    },
};
