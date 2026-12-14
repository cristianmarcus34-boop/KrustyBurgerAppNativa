import { createClient } from "npm:@supabase/supabase-js@2";
import type {
  NotificacionReferidoOutbox,
  PayloadPrimeraCompraReferido,
} from "../../../lib/tipos.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const expoProjectId = Deno.env.get("EXPO_PROJECT_ID");
const EXPO_PUSH_API = "https://exp.host/--/api/v2/push/send";
const MAX_INTENTOS = 5;
const BACKOFF_MINUTOS = [1, 5, 15, 60];

if (!supabaseUrl || !serviceRoleKey || !expoProjectId) {
  throw new Error(
    "Faltan SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY o EXPO_PROJECT_ID en la Edge Function.",
  );
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

interface ExpoPushTicket {
  status?: "ok" | "error";
  message?: string;
  details?: {
    error?: string;
  };
}

interface ExpoPushResponse {
  data?: ExpoPushTicket | ExpoPushTicket[];
  errors?: Array<{ message?: string }>;
}

type CambiosOutbox = Partial<
  Pick<
    NotificacionReferidoOutbox,
    "estado" | "intentos" | "proximo_intento_en" | "enviado_en" | "ultimo_error"
  >
>;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Content-Type": "application/json",
};

const responder = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: CORS_HEADERS });

const mensajeDeError = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error);
  } catch {
    return "Error desconocido";
  }
};

const limitarError = (error: string) => error.slice(0, 1000);

const actualizarEvento = async (
  evento: NotificacionReferidoOutbox,
  cambios: CambiosOutbox,
): Promise<boolean> => {
  try {
    const { data, error } = await supabaseAdmin
      .from("referidos_push_outbox")
      .update(cambios)
      .eq("id", evento.id)
      .eq("estado", "procesando")
      .eq("proximo_intento_en", evento.proximo_intento_en)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error(`No se pudo actualizar el evento ${evento.id}:`, error);
      return false;
    }

    if (!data) {
      console.warn(`El evento ${evento.id} ya no pertenece a esta ejecución.`);
      return false;
    }

    return true;
  } catch (error) {
    console.error(`Falló la actualización del evento ${evento.id}:`, error);
    return false;
  }
};

const marcarExpirado = async (
  evento: NotificacionReferidoOutbox,
  ultimoError: string,
) => {
  await actualizarEvento(evento, {
    estado: "expirado",
    ultimo_error: limitarError(ultimoError),
  });
};

const marcarFallido = async (
  evento: NotificacionReferidoOutbox,
  intentos: number,
  ultimoError: string,
) => {
  await actualizarEvento(evento, {
    estado: "fallido",
    intentos,
    proximo_intento_en: new Date().toISOString(),
    ultimo_error: limitarError(ultimoError),
  });
};

const programarReintento = async (
  evento: NotificacionReferidoOutbox,
  ultimoError: string,
) => {
  const intentos = evento.intentos + 1;
  const ahora = Date.now();
  const expiraEn = Date.parse(evento.expira_en);

  if (Number.isFinite(expiraEn) && expiraEn <= ahora) {
    await actualizarEvento(evento, {
      estado: "expirado",
      intentos,
      ultimo_error: "expirado",
    });
    return;
  }

  if (intentos >= MAX_INTENTOS) {
    await marcarFallido(evento, intentos, ultimoError);
    return;
  }

  const demoraMinutos = BACKOFF_MINUTOS[intentos - 1];
  const proximoIntento = new Date(
    ahora + demoraMinutos * 60 * 1000,
  ).toISOString();

  await actualizarEvento(evento, {
    estado: "pendiente",
    intentos,
    proximo_intento_en: proximoIntento,
    ultimo_error: limitarError(ultimoError),
  });
};

const obtenerToken = async (
  evento: NotificacionReferidoOutbox,
): Promise<string | null> => {
  const { data: dispositivos, error: errorDispositivos } = await supabaseAdmin
    .from("dispositivos_push")
    .select("expo_push_token")
    .eq("usuario_actual_id", evento.destinatario_id)
    .eq("activo", true)
    .not("expo_push_token", "is", null)
    .limit(1);

  if (errorDispositivos) {
    throw new Error(
      `No se pudieron consultar los dispositivos: ${errorDispositivos.message}`,
    );
  }

  const tokenDispositivo = dispositivos?.[0]?.expo_push_token;
  if (typeof tokenDispositivo === "string" && tokenDispositivo.trim()) {
    return tokenDispositivo.trim();
  }

  return null;
};

const desactivarTokenInvalido = async (
  evento: NotificacionReferidoOutbox,
  token: string,
) => {
  const { error: errorDispositivo } = await supabaseAdmin
    .from("dispositivos_push")
    .update({ activo: false })
    .eq("usuario_actual_id", evento.destinatario_id)
    .eq("expo_push_token", token);

  if (errorDispositivo) {
    console.error(
      `No se pudo desactivar el token Expo del evento ${evento.id}:`,
      errorDispositivo,
    );
  }

  const { error: errorPerfil } = await supabaseAdmin
    .from("perfiles")
    .update({ fcm_token: null })
    .eq("id", evento.destinatario_id)
    .eq("fcm_token", token);

  if (errorPerfil) {
    console.error(
      `No se pudo limpiar perfiles.fcm_token para el evento ${evento.id}:`,
      errorPerfil,
    );
  }
};

const construirMensaje = (
  token: string,
  payload: PayloadPrimeraCompraReferido,
) => ({
  to: token,
  title: "¡Tu invitado hizo su primera compra! 🎉",
  body: "Ganaste 500 puntos. Gracias por invitar a un amigo.",
  data: {
    tipo: "recompensa",
    referido_id: payload.referido_id,
    pedido_id: payload.pedido_id,
    puntos_referido: payload.puntos_referido,
    puntos_referidor: payload.puntos_referidor,
    screen: "Perfil",
  },
  priority: "high",
  channelId: "recompensa",
  sound: "default",
});

const procesarEvento = async (evento: NotificacionReferidoOutbox) => {
  try {
    if (Date.parse(evento.expira_en) <= Date.now()) {
      await marcarExpirado(evento, "expirado");
      return;
    }

    if (evento.intentos >= MAX_INTENTOS) {
      await marcarFallido(
        evento,
        evento.intentos,
        evento.ultimo_error || "max_intentos",
      );
      return;
    }

    const token = await obtenerToken(evento);
    if (!token) {
      await marcarExpirado(evento, "sin_token");
      return;
    }

    const mensaje = construirMensaje(token, evento.payload);
    const respuesta = await fetch(EXPO_PUSH_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Expo-Project-Id": expoProjectId,
      },
      body: JSON.stringify([mensaje]),
      signal: AbortSignal.timeout(15_000),
    });

    const textoRespuesta = await respuesta.text();
    let resultado: ExpoPushResponse;
    try {
      resultado = JSON.parse(textoRespuesta) as ExpoPushResponse;
    } catch {
      throw new Error(
        `Expo devolvió una respuesta inválida (HTTP ${respuesta.status}).`,
      );
    }

    const ticket = Array.isArray(resultado.data)
      ? resultado.data[0]
      : resultado.data;

    if (ticket?.details?.error === "DeviceNotRegistered") {
      await desactivarTokenInvalido(evento, token);
      await marcarFallido(
        evento,
        evento.intentos + 1,
        "DeviceNotRegistered",
      );
      return;
    }

    if (!respuesta.ok) {
      const errorExpo = resultado.errors?.[0]?.message ||
        ticket?.message ||
        `Expo devolvió HTTP ${respuesta.status}.`;
      await programarReintento(evento, errorExpo);
      return;
    }

    if (ticket?.status === "ok") {
      await actualizarEvento(evento, {
        estado: "enviado",
        enviado_en: new Date().toISOString(),
        ultimo_error: null,
      });
      return;
    }

    const errorExpo = ticket?.message ||
      resultado.errors?.[0]?.message ||
      "Expo no confirmó el envío.";
    await programarReintento(evento, errorExpo);
  } catch (error) {
    const detalle = mensajeDeError(error);
    console.error(
      `Error procesando el evento de referido ${evento.id}:`,
      detalle,
    );
    await programarReintento(evento, detalle);
  }
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (request.method !== "POST") {
    return responder(405, { error: "Método no permitido." });
  }

  if (request.headers.get("authorization") !== `Bearer ${serviceRoleKey}`) {
    return responder(401, { error: "No autorizado." });
  }

  try {
    const { data, error } = await supabaseAdmin.rpc(
      "reclamar_referidos_push_outbox",
    );

    if (error) {
      console.error("No se pudieron reclamar eventos de referidos:", error);
      return responder(500, {
        error: "No se pudo obtener la cola de notificaciones.",
      });
    }

    const eventos = (data || []) as NotificacionReferidoOutbox[];
    const concurrencia = 10;

    for (let inicio = 0; inicio < eventos.length; inicio += concurrencia) {
      const lote = eventos.slice(inicio, inicio + concurrencia);
      await Promise.all(lote.map((evento) => procesarEvento(evento)));
    }

    return responder(200, {
      reclamados: eventos.length,
      procesados: eventos.length,
    });
  } catch (error) {
    console.error("Falló el procesamiento de la cola de referidos:", error);
    return responder(500, { error: "Falló el procesamiento de la cola." });
  }
});
