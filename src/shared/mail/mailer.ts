import nodemailer from 'nodemailer';

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT),
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });
}

function escapeHtml(texto: string) {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function plantilla(opts: {
  titulo: string;
  contenido: string;
  textoBoton: string;
  link: string;
  nota: string;
}) {
  const { titulo, contenido, textoBoton, link, nota } = opts;
  return `
  <!DOCTYPE html>
  <html lang="es">
    <body style="margin:0;padding:0;background-color:#f4f6f8;font-family:Arial,Helvetica,sans-serif;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f8;padding:32px 16px;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
              <tr>
                <td align="center" style="background-color:#1e3a5f;padding:28px 24px;">
                  <h1 style="margin:0;color:#ffffff;font-size:22px;letter-spacing:0.5px;">🏠 Inmobiliaria</h1>
                </td>
              </tr>
              <tr>
                <td style="padding:32px 28px;color:#333333;">
                  <h2 style="margin:0 0 16px;font-size:20px;color:#1e3a5f;">${titulo}</h2>
                  <div style="font-size:15px;line-height:1.6;">${contenido}</div>
                  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px auto;">
                    <tr>
                      <td align="center" style="background-color:#0d6efd;border-radius:8px;">
                        <a href="${link}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;">
                          ${textoBoton}
                        </a>
                      </td>
                    </tr>
                  </table>
                  <p style="margin:0;font-size:13px;color:#666666;line-height:1.6;">${nota}</p>
                </td>
              </tr>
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
}

export async function enviarMailContacto(datos: {
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  mensaje: string;
}) {
  const { nombre, apellido, email, telefono, mensaje } = datos;
  const destino = process.env.MAIL_CONTACTO || process.env.MAIL_USER;

  await getTransporter().sendMail({
    from: `"Inmobiliaria" <${process.env.MAIL_USER}>`,
    to: destino,
    // Al tocar "Responder" en Gmail, le contestás directo a quien escribió
    replyTo: email,
    subject: `Nueva consulta de ${nombre} ${apellido}`,
    html: `
      <h2>Nueva consulta desde el formulario de contacto</h2>
      <p><strong>Nombre:</strong> ${escapeHtml(nombre)} ${escapeHtml(apellido)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Teléfono:</strong> ${escapeHtml(telefono)}</p>
      <p><strong>Mensaje:</strong></p>
      <p style="white-space:pre-wrap;">${escapeHtml(mensaje)}</p>
    `,
    text: `Consulta de ${nombre} ${apellido} (${email}, ${telefono}):\n\n${mensaje}`,
  });
}

export async function enviarMailConfirmacionContacto(
  destino: string,
  nombre: string,
  mensaje: string,
) {
  const link = `${process.env.FRONTEND_URL}/comprar`;
  await getTransporter().sendMail({
    from: `"Inmobiliaria" <${process.env.MAIL_USER}>`,
    to: destino,
    subject: 'Recibimos tu consulta',
    html: plantilla({
      titulo: `Hola, ${escapeHtml(nombre)}`,
      contenido: `
        <p style="margin:0 0 12px;">Recibimos tu consulta y te vamos a responder a la brevedad. Este es el mensaje que nos enviaste:</p>
        <div style="background-color:#f4f6f8;border-left:4px solid #0d6efd;padding:12px 16px;border-radius:4px;white-space:pre-wrap;">${escapeHtml(mensaje)}</div>`,
      textoBoton: 'Ver inmuebles',
      link,
      nota: 'Si vos no enviaste esta consulta, ignorá este mail.',
    }),
    text: `Hola, ${nombre}. Recibimos tu consulta y te vamos a responder a la brevedad.`,
  });
}

export async function enviarMailRecuperacion(destino: string, link: string) {
  await getTransporter().sendMail({
    from: `"Inmobiliaria" <${process.env.MAIL_USER}>`,
    to: destino,
    subject: 'Recuperá tu contraseña',
    html: plantilla({
      titulo: 'Recuperá tu contraseña',
      contenido:
        '<p style="margin:0;">Recibimos un pedido para restablecer la contraseña de tu cuenta. Hacé click en el botón para elegir una nueva:</p>',
      textoBoton: 'Cambiar contraseña',
      link,
      nota: '⏰ Este link vence en <strong>1 hora</strong> y solo se puede usar una vez.<br>Si vos no lo pediste, ignorá este mail: tu contraseña no cambia.',
    }),
    text: `Pediste recuperar tu contraseña. Entrá a este link para elegir una nueva (vence en 1 hora): ${link}`,
  });
}

export async function enviarMailBienvenida(destino: string, nombre: string) {
  const link = `${process.env.FRONTEND_URL}/login`;
  await getTransporter().sendMail({
    from: `"Inmobiliaria" <${process.env.MAIL_USER}>`,
    to: destino,
    subject: '¡Bienvenido/a a Inmobiliaria!',
    html: plantilla({
      titulo: `¡Bienvenido/a, ${escapeHtml(nombre)}!`,
      contenido:
        '<p style="margin:0;">Tu cuenta se creó correctamente. Ya podés explorar inmuebles, dejar tus opiniones y solicitar visitas.</p>',
      textoBoton: 'Iniciar sesión',
      link,
      nota: 'Si vos no creaste esta cuenta, ignorá este mail.',
    }),
    text: `¡Bienvenido/a, ${nombre}! Tu cuenta se creó correctamente. Iniciá sesión acá: ${link}`,
  });
}

export async function enviarMailRespuestaConsulta(
  destino: string,
  nombre: string,
  respuesta: string,
  idInmueble: number,
) {
  const link = `${process.env.FRONTEND_URL}/uninmueble/${idInmueble}`;
  await getTransporter().sendMail({
    from: `"Inmobiliaria" <${process.env.MAIL_USER}>`,
    to: destino,
    subject: 'Respondieron tu consulta',
    html: plantilla({
      titulo: `Hola, ${escapeHtml(nombre)}`,
      contenido: `
        <p style="margin:0 0 12px;">Un administrador respondió tu consulta:</p>
        <div style="background-color:#f4f6f8;border-left:4px solid #0d6efd;padding:12px 16px;border-radius:4px;">
          ${escapeHtml(respuesta)}
        </div>`,
      textoBoton: 'Ver el inmueble',
      link,
      nota: 'Podés ver la respuesta completa en la página del inmueble.',
    }),
    text: `Hola, ${nombre}. Respondieron tu consulta: "${respuesta}". Mirala acá: ${link}`,
  });
}
