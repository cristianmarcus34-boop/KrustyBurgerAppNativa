// supabase/functions/send-welcome-email/index.ts
// Edge Function: envía el correo de bienvenida con Resend
// Se dispara desde el trigger trg_send_welcome_email en perfiles

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const FROM_EMAIL = 'Krusty Burger <no-reply@mail.krustyburger.com.ar>';
const RESEND_URL = 'https://api.resend.com/emails';

interface Payload {
    email: string;
    nombre: string;
    puntos: number;
}

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
    // CORS preflight
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        if (!RESEND_API_KEY) {
            console.error('❌ RESEND_API_KEY no está configurada');
            return new Response(
                JSON.stringify({ error: 'RESEND_API_KEY no configurada' }),
                { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
            );
        }

        const payload: Payload = await req.json();
        const { email, nombre, puntos } = payload;

        if (!email) {
            return new Response(
                JSON.stringify({ error: 'Falta el email' }),
                { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
            );
        }

        const nombreSeguro = (nombre || 'Cliente').trim();
        const puntosSeguro = typeof puntos === 'number' ? puntos : 500;

        console.log(`📧 Enviando bienvenida a ${email} (${nombreSeguro}, ${puntosSeguro} pts)`);

        const html = construirHTML({ nombre: nombreSeguro, puntos: puntosSeguro });

        const resendRes = await fetch(RESEND_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: FROM_EMAIL,
                to: [email],
                subject: '🍔 ¡Bienvenido a Krusty Burger!',
                html,
            }),
        });

        const resendData = await resendRes.json();

        if (!resendRes.ok) {
            console.error('❌ Error de Resend:', resendData);
            return new Response(
                JSON.stringify({ error: 'Error al enviar el correo', detalle: resendData }),
                { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
            );
        }

        console.log('✅ Correo enviado:', resendData.id);

        return new Response(
            JSON.stringify({ success: true, id: resendData.id }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
    } catch (error) {
        console.error('❌ Error inesperado:', error);
        return new Response(
            JSON.stringify({ error: 'Error inesperado', detalle: String(error) }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
    }
});

// ============================================================
// 🎨 HTML del correo de bienvenida
// ============================================================
function construirHTML({ nombre, puntos }: { nombre: string; puntos: number }): string {
    return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bienvenido a Krusty Burger</title>
</head>
<body style="margin:0; padding:0; background-color:#F5F2ED; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F5F2ED; padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px; background-color:#FFFFFF; border-radius:20px; overflow:hidden; box-shadow:0 8px 24px rgba(0,0,0,0.08);">
          
          <!-- HEADER -->
          <tr>
            <td style="background:linear-gradient(135deg,#E53935 0%,#FF6F00 100%); padding:36px 24px; text-align:center;">
              <div style="font-size:44px; line-height:1; margin-bottom:8px;">🍔</div>
              <h1 style="margin:0; color:#FFFFFF; font-size:26px; font-weight:800; letter-spacing:1px;">KRUSTY BURGER</h1>
              <p style="margin:6px 0 0; color:rgba(255,255,255,0.9); font-size:13px; font-style:italic;">"El Jefe tiene la última palabra"</p>
            </td>
          </tr>

          <!-- BODY -->
          <tr>
            <td style="padding:32px 28px 24px;">
              <h2 style="margin:0 0 12px; color:#1A1A1A; font-size:22px; font-weight:700;">¡Hola, ${escapeHtml(nombre)}! 🎉</h2>
              <p style="margin:0 0 16px; color:#444; font-size:15px; line-height:1.6;">
                Tu cuenta en <strong>Krusty Burger</strong> ya está lista. A partir de ahora podés pedir tus hamburguesas favoritas, seguir tus pedidos en tiempo real y sumar puntos en cada compra.
              </p>

              <!-- BONUS DE PUNTOS -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FFF8E1; border:1px solid #FFD54F; border-radius:14px; margin:20px 0;">
                <tr>
                  <td style="padding:18px 16px; text-align:center;">
                    <div style="font-size:30px; line-height:1; margin-bottom:6px;">🎁</div>
                    <p style="margin:0; color:#7A5C00; font-size:13px; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">Regalo de bienvenida</p>
                    <p style="margin:6px 0 0; color:#E65100; font-size:32px; font-weight:800; line-height:1;">${puntos} puntos</p>
                    <p style="margin:8px 0 0; color:#7A5C00; font-size:13px;">Ya están cargados en tu cuenta</p>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 20px; color:#444; font-size:15px; line-height:1.6;">
                Canjealos por descuentos en tus próximos pedidos y seguí sumando con cada compra.
              </p>

              <!-- CTA -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center" style="padding:8px 0 12px;">
                    <a href="https://www.krustyburger.com.ar" style="display:inline-block; background:linear-gradient(135deg,#FF6F00,#E53935); color:#FFFFFF; text-decoration:none; font-size:16px; font-weight:700; padding:14px 36px; border-radius:12px; letter-spacing:0.3px;">
                      Ver el menú 🍟
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background-color:#F8F6F2; padding:20px 28px; text-align:center; border-top:1px solid #EDE8E0;">
              <p style="margin:0 0 6px; color:#888; font-size:12px; line-height:1.5;">
                Si no creaste esta cuenta, podés ignorar este correo.
              </p>
              <p style="margin:0; color:#AAA; font-size:11px;">
                © ${new Date().getFullYear()} Krusty Burger · San Francisco Solano, Quilmes
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

function escapeHtml(s: string): string {
    return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}