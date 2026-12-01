// Envío de correos con Resend. Configuración en .env: RESEND_API_KEY y MAIL_FROM.
// MAIL_FROM debe usar un dominio verificado en https://resend.com/domains (ej. "Verificación <no-reply@tudominio.com>").
import { Resend } from "resend";

import { env } from "~/env";

const resend = new Resend(env.RESEND_API_KEY);

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function sendAdminResetCodeEmail(to: string, name: string, code: string) {
  const html = `<!doctype html>
<html lang="es">
  <body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px;">
          <tr><td>
            <p style="margin:0;font-size:14px;font-weight:bold;color:#059669;">MiniSúper Pro</p>
            <h1 style="margin:8px 0 0;font-size:22px;">Recuperación de contraseña</h1>
            <p style="font-size:15px;line-height:1.5;color:#334155;">Hola ${escapeHtml(name)}, usa este código para crear una nueva contraseña de administrador:</p>
            <p style="margin:24px 0;text-align:center;">
              <span style="display:inline-block;font-size:32px;font-weight:bold;letter-spacing:10px;background:#0f172a;color:#ffffff;border-radius:12px;padding:14px 24px;">${code}</span>
            </p>
            <p style="font-size:14px;line-height:1.5;color:#334155;">El código vence en <strong>10 minutos</strong> y solo puede intentarse <strong>3 veces</strong>.</p>
            <p style="font-size:13px;color:#64748b;">Si no solicitaste este cambio, ignora este correo: tu contraseña no cambiará.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

  const text = `Hola ${name}.\n\nTu código para recuperar la contraseña de administrador es: ${code}\n\nVence en 10 minutos y admite 3 intentos. Si no lo solicitaste, ignora este correo.`;

  // Resend no lanza excepciones: devuelve { data, error }, así que hay que revisar error explícitamente.
  const { data, error } = await resend.emails.send({
    from: env.MAIL_FROM,
    to: [to],
    subject: "Código para recuperar tu contraseña - MiniSúper Pro",
    text,
    html,
  });

  if (error) {
    throw new Error(`Error enviando correo con Resend: ${error.message}`);
  }

  return data;
}
