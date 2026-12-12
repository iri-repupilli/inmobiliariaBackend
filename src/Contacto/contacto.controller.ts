import { Request, Response } from 'express';
import {
  enviarMailContacto,
  enviarMailConfirmacionContacto,
} from '../shared/mail/mailer.js';

async function enviarContacto(req: Request, res: Response) {
  const { nombre, apellido, email, telefono, mensaje } = req.body;

  if (!nombre || !apellido || !email || !telefono || !mensaje) {
    return res.status(400).json({ message: 'Faltan campos obligatorios' });
  }

  try {
    await enviarMailContacto({ nombre, apellido, email, telefono, mensaje });

    enviarMailConfirmacionContacto(email, nombre, mensaje).catch((err) =>
      console.error('Error al enviar confirmación de contacto:', err),
    );

    res.status(200).json({ message: 'Mensaje enviado' });
  } catch (error) {
    console.error('Error al enviar mail de contacto:', error);
    res.status(500).json({ message: 'No se pudo enviar el mensaje' });
  }
}

export { enviarContacto };
