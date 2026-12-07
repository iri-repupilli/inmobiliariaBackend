import { Request, Response } from 'express';
import { getOrm } from '../shared/db/orm.js';
import { Consulta } from './consulta.entity.js';
import { enviarMailRespuestaConsulta } from '../shared/mail/mailer.js';
import {
  moderarTexto,
  ModeracionNoDisponibleError,
} from '../shared/ai/moderation.service.js';

async function findAll(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const { condicion } = req.query;
    const where: any = {};

    if (condicion === 'true') {
      where.respuesta = '';
    }
    const consultas = await em.find(Consulta, where, {});
    res
      .status(200)
      .json({ message: 'encontradas todas las consultass', data: consultas });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

async function findOne(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const id = Number.parseInt(req.params.id);
    const consulta = await em.findOneOrFail(Consulta, { id });
    res.status(200).json({ message: 'Consulta encontrada', data: consulta });
  } catch (error: any) {
    res.status(404).json({ message: 'Consulta not found' });
  }
}

async function add(req: Request, res: Response) {
  try {
    const moderacion = await moderarTexto(req.body.descripcion);
    if (!moderacion.aprobado) {
      return res.status(400).json({ message: moderacion.motivo });
    }

    const orm = await getOrm();
    const em = orm.em.fork();
    const consulta = em.create(Consulta, req.body);
    await em.persistAndFlush(consulta);
    res.status(201).json({ message: 'consulta creada', data: consulta });
  } catch (error: any) {
    if (error instanceof ModeracionNoDisponibleError) {
      return res.status(503).json({
        message:
          'No pudimos verificar tu consulta en este momento. Intentá nuevamente en unos minutos.',
      });
    }
    res.status(500).json({ message: error.message });
  }
}

async function update(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const id = Number.parseInt(req.params.id);
    const consulta = await em.findOneOrFail(Consulta, id, {
      populate: ['usuario', 'inmueble'],
    });

    const respuestaAnterior = consulta.respuesta;
    em.assign(consulta, req.body);
    await em.flush();

    // solo se manda si existe respuesta nueva o si cambió
    const hayRespuestaNueva =
      !!consulta.respuesta && consulta.respuesta !== respuestaAnterior;

    if (hayRespuestaNueva) {
      enviarMailRespuestaConsulta(
        consulta.usuario.email,
        consulta.usuario.nombre,
        consulta.respuesta!,
        consulta.inmueble.id,
      ).catch((err) =>
        console.error('Error al enviar mail de respuesta:', err),
      );
    }

    res.status(200).json({ message: 'consulta actualizada' });
  } catch (error: any) {
    res.status(404).json({ message: 'Consulta not found' });
  }
}

async function remove(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const id = Number.parseInt(req.params.id);
    const consulta = em.getReference(Consulta, id);
    await em.removeAndFlush(consulta);
    res.status(200).send({ message: 'consulta eliminada' });
  } catch (error: any) {
    res.status(404).json({ message: 'Consulta not found' });
  }
}

export { findAll, findOne, add, update, remove };
