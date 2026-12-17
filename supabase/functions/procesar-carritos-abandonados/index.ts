import { createClient } from "npm:@supabase/supabase-js@2";

interface MarketingPushOutbox {
  id: number;
  usuario_id: string;
  campania_id: "carrito_abandonado";
  carrito_id: string | null;
  revision_carrito: number | null;
  clave_idempotencia: string;
  payload: Record<string, unknown>;
  estado:
    | "pendiente"
    | "procesando"
    | "enviado"
    | "fallido"
    | "expirado"
    | "cancelado";
  intentos: number;
  proximo_intento_en: string;
  reclamo_hasta: string;
  creado_en: string;
  enviado_en: string | null;
  ultimo_error: string | null;
  convertido_pedido_id: number | null;
  convertido_en: string | null;
}

interface DispositivoPush {
  expo_push_token: string | null;
  expo_project_id: string | null;
}

interface ExpoPushTicket {
  status?: string;
  message?: string;
  details?: { error?: string };
}

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SERVICE_ROLE_KEY");
const EXPO_PUSH_API = "https://exp.host/--/api/v2/push/send";
const MAX_INTENTOS = 5;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    "Faltan SUPABASE_URL o SERVICE_ROLE_KEY.",
  );
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Content-Type": "application/json",
};

const responder = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: CORS_HEADERS });

const limitarError = (error: string) => error.slice(0, 1000);

const estadosCompraEfectiva = [
  "confirmado",
  "preparando",
  "listo",
  "en_camino",
  "entregado",
];

const actualizarOutbox = async (
  evento: MarketingPushOutbox,
  cambios: Partial<MarketingPushOutbox>,
) => {
  const { data, error } = await supabaseAdmin
    .from("marketing_push_outbox")
    .update(cambios)
    .eq("id", evento.id)
    .eq("estado", "procesando")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error(`No se pudo actualizar el evento ${evento.id}:`, error);
  }
  return Boolean(data);
};

const reprogramarFallido = async (
  evento: MarketingPushOutbox,
  ultimoError: string,
) => {
  const intentos = evento.intentos;

  if (intentos >= MAX_INTENTOS) {
    await actualizarOutbox(evento, {
      estado: "fallido",
      intentos,
      ultimo_error: limitarError(ultimoError),
    });
    return;
  }

  const demoras = [1, 5, 15, 60];
  const minutos = demoras[Math.min(intentos - 1, demoras.length - 1)];
  await actualizarOutbox(evento, {
    estado: "pendiente",
    intentos,
    proximo_intento_en: new Date(
      Date.now() + minutos * 60 * 1000,
    ).toISOString(),
    ultimo_error: limitarError(ultimoError),
  });
};

const procesarEvento = async (evento: MarketingPushOutbox) => {
  try {
    if (Date.parse(evento.reclamo_hasta) <= Date.now()) {
      await actualizarOutbox(evento, {
        estado: "expirado",
        ultimo_error: "expirado",
      });
      return;
    }

    const { data: perfil, error: errorPerfil } = await supabaseAdmin
      .from("perfiles")
      .select("acepta_promociones")
      .eq("id", evento.usuario_id)
      .maybeSingle();

    if (errorPerfil) throw errorPerfil;
    if (!perfil?.acepta_promociones) {
      await actualizarOutbox(evento, {
        estado: "cancelado",
        ultimo_error: "consentimiento retirado",
      });
      return;
    }

    if (!evento.carrito_id || evento.revision_carrito == null) {
      await actualizarOutbox(evento, {
        estado: "cancelado",
        ultimo_error: "snapshot inexistente",
      });
      return;
    }

    const { data: carrito, error: errorCarrito } = await supabaseAdmin
      .from("carritos_abandonados")
      .select("carrito_id, revision, actualizado_en")
      .eq("usuario_id", evento.usuario_id)
      .maybeSingle();

    if (errorCarrito) throw errorCarrito;

    if (
      !carrito ||
      carrito.carrito_id !== evento.carrito_id ||
      carrito.revision !== evento.revision_carrito
    ) {
      await actualizarOutbox(evento, {
        estado: "cancelado",
        ultimo_error: "carrito actualizado",
      });
      return;
    }

    const { data: compra, error: errorCompra } = await supabaseAdmin
      .from("pedidos")
      .select("id")
      .eq("id_de_usuario", evento.usuario_id)
      .in("estado", estadosCompraEfectiva)
      .gte("creado_en", carrito.actualizado_en)
      .order("creado_en", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (errorCompra) throw errorCompra;

    if (compra) {
      await actualizarOutbox(evento, {
        estado: "cancelado",
        convertido_pedido_id: compra.id,
        convertido_en: new Date().toISOString(),
      });
      return;
    }

    const limiteFrecuencia = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const { data: envioReciente, error: errorFrecuencia } =
      await supabaseAdmin
        .from("marketing_push_outbox")
        .select("id")
        .eq("usuario_id", evento.usuario_id)
        .eq("campania_id", "carrito_abandonado")
        .eq("estado", "enviado")
        .gte("creado_en", limiteFrecuencia)
        .neq("id", evento.id)
        .limit(1)
        .maybeSingle();

    if (errorFrecuencia) throw errorFrecuencia;

    if (envioReciente) {
      await actualizarOutbox(evento, {
        estado: "cancelado",
        ultimo_error: "limite de frecuencia",
      });
      return;
    }

    const { data: dispositivos, error: errorDispositivos } =
      await supabaseAdmin
        .from("dispositivos_push")
        .select("expo_push_token, expo_project_id")
        .eq("usuario_actual_id", evento.usuario_id)
        .eq("activo", true)
        .not("expo_push_token", "is", null);

    if (errorDispositivos) throw errorDispositivos;

    const gruposPorProyecto = new Map<string, string[]>();
    let tokensSinProyecto = 0;

    for (const dispositivo of (dispositivos || []) as DispositivoPush[]) {
      const token = dispositivo.expo_push_token;
      if (
        !token ||
        (!token.startsWith("ExponentPushToken[") &&
          !token.startsWith("ExpoPushToken["))
      ) {
        continue;
      }

      if (!dispositivo.expo_project_id) {
        tokensSinProyecto += 1;
        continue;
      }

      const tokensProyecto =
        gruposPorProyecto.get(dispositivo.expo_project_id) || [];
      tokensProyecto.push(token);
      gruposPorProyecto.set(dispositivo.expo_project_id, tokensProyecto);
    }

    if (tokensSinProyecto > 0) {
      console.warn(
        `Se omitieron ${tokensSinProyecto} token(s) sin proyecto Expo asociado.`,
      );
    }

    if (gruposPorProyecto.size === 0) {
      await actualizarOutbox(evento, {
        estado: "cancelado",
        ultimo_error: "sin dispositivo activo con proyecto Expo asociado",
      });
      return;
    }

    const tokensInvalidos: string[] = [];
    let algunoEnviado = false;
    const erroresEnvio: string[] = [];

    for (const [projectId, tokens] of gruposPorProyecto) {
      for (let inicio = 0; inicio < tokens.length; inicio += 100) {
        const loteTokens = tokens.slice(inicio, inicio + 100);
        const mensajes = loteTokens.map((token) => ({
          to: token,
          title: "Tu carrito te espera",
          body: "Todavia podes completar tu pedido en Krusty Burger.",
          sound: "default",
          channelId: "promociones",
          data: {
            tipo: "carrito_abandonado",
            destino: "Carrito",
            campania_id: "carrito_abandonado",
            carrito_id: evento.carrito_id,
            revision: evento.revision_carrito,
          },
        }));

        try {
          const respuesta = await fetch(EXPO_PUSH_API, {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Accept-Encoding": "gzip, deflate",
              "Content-Type": "application/json",
              "X-Expo-Project-Id": projectId,
            },
            body: JSON.stringify(mensajes),
            signal: AbortSignal.timeout(15_000),
          });

          const texto = await respuesta.text();
          let resultado: {
            data?: ExpoPushTicket[];
            errors?: Array<{ message?: string }>;
          };

          try {
            resultado = JSON.parse(texto);
          } catch {
            throw new Error(
              `Expo devolvio una respuesta invalida (HTTP ${respuesta.status}).`,
            );
          }

          if (!respuesta.ok || resultado.errors?.length) {
            throw new Error(
              resultado.errors?.[0]?.message ||
                `Expo devolvio HTTP ${respuesta.status}.`,
            );
          }

          const resultados = resultado.data || [];
          if (resultados.length !== loteTokens.length) {
            throw new Error(
              "Expo devolvio una cantidad inesperada de tickets.",
            );
          }

          resultados.forEach((ticket, indice) => {
            if (ticket.status === "ok") {
              algunoEnviado = true;
            } else if (
              ticket.details?.error === "DeviceNotRegistered" ||
              ticket.details?.error === "InvalidCredentials"
            ) {
              tokensInvalidos.push(loteTokens[indice]);
            } else {
              erroresEnvio.push(
                ticket.message || ticket.details?.error ||
                  "Expo no acepto el dispositivo.",
              );
            }
          });
        } catch (error) {
          const mensaje = error instanceof Error ? error.message : String(error);
          erroresEnvio.push(`Proyecto ${projectId}: ${mensaje}`);
        }
      }
    }

    if (tokensInvalidos.length) {
      const { error } = await supabaseAdmin
        .from("dispositivos_push")
        .update({ activo: false })
        .eq("usuario_actual_id", evento.usuario_id)
        .in("expo_push_token", tokensInvalidos);

      if (error) {
        console.error(
          `No se pudieron desactivar tokens inválidos del carrito ${evento.id}:`,
          error,
        );
      }
    }

    if (algunoEnviado) {
      await actualizarOutbox(evento, {
        estado: "enviado",
        enviado_en: new Date().toISOString(),
        ultimo_error: erroresEnvio.length
          ? limitarError(erroresEnvio.join("; "))
          : null,
      });
    } else {
      await reprogramarFallido(
        evento,
        erroresEnvio.join("; ") || "Expo no acepto ningun dispositivo",
      );
    }
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error(`Error procesando carrito ${evento.id}:`, mensaje);
    await reprogramarFallido(evento, mensaje);
  }
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (request.method !== "POST") {
    return responder(405, { error: "Metodo no permitido." });
  }

  if (request.headers.get("authorization") !== `Bearer ${serviceRoleKey}`) {
    return responder(401, { error: "No autorizado." });
  }

  try {
    const { data, error } = await supabaseAdmin.rpc(
      "reclamar_marketing_push_outbox",
    );

    if (error) throw error;

    const eventos = (data || []) as MarketingPushOutbox[];

    for (let inicio = 0; inicio < eventos.length; inicio += 10) {
      const lote = eventos.slice(inicio, inicio + 10);
      await Promise.all(lote.map((evento) => procesarEvento(evento)));
    }

    return responder(200, {
      reclamados: eventos.length,
      procesados: eventos.length,
    });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error("Fallo el procesamiento:", mensaje);
    return responder(500, { error: "Fallo el procesamiento." });
  }
});
