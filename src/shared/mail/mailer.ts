import nodemailer from 'nodemailer';

export async function enviarMailRecuperacion(destino: string, link: string) {
  const transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT),
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });

  const html = `
  <!DOCTYPE html>
  <html lang="es">
    <body style="margin:0;padding:0;background-color:#f4f6f8;font-family:Arial,Helvetica,sans-serif;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f8;padding:32px 16px;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">

              <!-- Encabezado -->
              <tr>
                <td align="center" style="background-color:#1e3a5f;padding:28px 24px;">
                  <h1 style="margin:0;color:#ffffff;font-size:22px;letter-spacing:0.5px;">🏠 Inmobiliaria</h1>
                </td>
              </tr>

              <!-- Contenido -->
              <tr>
                <td style="padding:32px 28px;color:#333333;">
                  <h2 style="margin:0 0 16px;font-size:20px;color:#1e3a5f;">Recuperá tu contraseña</h2>
                  <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">
                    Recibimos un pedido para restablecer la contraseña de tu cuenta.
                    Hacé click en el botón para elegir una nueva:
                  </p>

                  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px auto;">
                    <tr>
                      <td align="center" style="background-color:#0d6efd;border-radius:8px;">
                        <a href="${link}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;">
                          Cambiar contraseña
                        </a>
                      </td>
                    </tr>
                  </table>

                  <p style="margin:0 0 8px;font-size:13px;color:#666666;line-height:1.6;">
                    ⏰ Este link vence en <strong>1 hora</strong> y solo se puede usar una vez.
                  </p>
                  <p style="margin:0;font-size:13px;color:#666666;line-height:1.6;">
                    Si vos no lo pediste, ignorá este mail: tu contraseña no cambia.
                  </p>
                </td>
              </tr>

              <!-- Link alternativo -->
              <tr>
                <td style="padding:0 28px 28px;">
                  <p style="margin:0 0 6px;font-size:12px;color:#999999;">
                    Si el botón no funciona, copiá y pegá este link en tu navegador:
                  </p>
                  <p style="margin:0;font-size:12px;word-break:break-all;">
                    <a href="${link}" style="color:#0d6efd;">${link}</a>
                  </p>
                </td>
              </tr>

              <!-- Pie -->
              <tr>
                <td align="center" style="background-color:#f4f6f8;padding:16px;font-size:12px;color:#999999;">
                  © ${new Date().getFullYear()} Inmobiliaria. Este es un mensaje automático, no respondas este mail.
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;

  await transporter.sendMail({
    from: `"Inmobiliaria" <${process.env.MAIL_USER}>`,
    to: destino,
    subject: 'Recuperá tu contraseña',
    html,
    // Versión texto plano, por si el cliente de mail no muestra HTML
    text: `Pediste recuperar tu contraseña. Entrá a este link para elegir una nueva (vence en 1 hora): ${link}`,
  });
}
