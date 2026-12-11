import { Request, Response } from 'express';
import { getOrm } from '../shared/db/orm.js';
import {
  Casa,
  Departamento,
  Cochera,
  Terreno,
  Inmueble,
} from './inmueble.entity.js';
import { TipoServicio } from '../TipoServicio/tipoServicio.entity.js';
import { Imagen } from '../Imagenes/imagen.entity.js';
import cloudinary from '../config/cloudinary.js';

const tipoClasesMap = {
  casa: Casa,
  departamento: Departamento,
  cochera: Cochera,
  terreno: Terreno,
};

const aNumero = (valor: unknown): number | undefined => {
  if (valor === undefined || valor === null) return undefined;
  const texto = String(valor).trim();
  if (texto === '') return undefined;
  const numero = Number(texto);
  return Number.isFinite(numero) ? numero : undefined;
};

const aBooleano = (valor: unknown): boolean | undefined => {
  if (valor === 'true') return true;
  if (valor === 'false') return false;
  return undefined;
};

async function findAll(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const tipo = (req.query.tipo || '').toString().trim().toLowerCase();
    const calle = (req.query.calle || '').toString().trim();
    const localidad = (req.query.localidad || '').toString().trim();
    const precioDolar = (req.query.precioDolar || '').toString().trim();
    const tipoServicio = (req.query.tipoServicio || '').toString().trim();
    const precioMin = aNumero(req.query.precioMin);
    const precioMax = aNumero(req.query.precioMax);
    const antiguedadMax = aNumero(req.query.antiguedadMax);
    const ambientes = aNumero(req.query.ambientes);
    const banios = aNumero(req.query.banios);

    if (
      precioMin !== undefined &&
      precioMax !== undefined &&
      precioMin > precioMax
    ) {
      return res.status(400).json({
        message: 'El precio mínimo no puede ser mayor que el precio máximo',
      });
    }

    const where: any = {};
    if (calle) where.direccionCalle = { $like: `%${calle}%` };
    if (localidad) where.localidad = localidad;
    if (req.query.soloPublicados === 'true') {
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      where.fechaPublicacion = { $lte: hoy };
    }

    if (precioMin !== undefined || precioMax !== undefined) {
      where.precioDolar = {
        ...(precioMin !== undefined && { $gte: precioMin }),
        ...(precioMax !== undefined && { $lte: precioMax }),
      };
    }

    if (antiguedadMax !== undefined) {
      const fechaLimite = new Date();
      fechaLimite.setFullYear(fechaLimite.getFullYear() - antiguedadMax);
      where.fechaConstruccion = { $gte: fechaLimite };
    }

    if (tipo === 'casa' || tipo === 'departamento') {
      if (ambientes !== undefined) where.cantAmbientes = { $gte: ambientes };
      if (banios !== undefined) where.cantBanios = { $gte: banios };
    }
    if (tipo === 'casa') {
      const patio = aBooleano(req.query.patio);
      const pileta = aBooleano(req.query.pileta);
      if (patio !== undefined) where.patio = patio;
      if (pileta !== undefined) where.pileta = pileta;
    }
    if (tipo === 'departamento') {
      const balcon = aBooleano(req.query.balcon);
      if (balcon !== undefined) where.balcon = balcon;
    }

    if (tipoServicio) {
      const tipoServicioObj = await em.findOne(TipoServicio, {
        nombreTipoServicio: tipoServicio,
      });
      if (tipoServicioObj) {
        where.tipoServicio = tipoServicioObj.id;
      } else {
        return res.status(200).json({
          message: 'No se encontraron inmuebles para ese tipo de servicio',
          data: [],
        });
      }
    }

    const Entidad: typeof Inmueble = Object.keys(tipoClasesMap).includes(tipo)
      ? tipoClasesMap[tipo as keyof typeof tipoClasesMap]
      : Inmueble;

    const inmuebles = await em.find(Entidad, where, {
      populate: [
        'propietario',
        'tipoServicio',
        'localidad',
        'consultas',
        'visita',
      ],
    });

    const inmueblesPlain = inmuebles.map((i) => ({
      ...(i as any),
      tipo: i.constructor.name.toLowerCase(),
    }));
    res.status(200).json({
      message: 'se encontraron todos los inmuebles',
      data: inmueblesPlain,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

async function findCalles(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const localidad = aNumero(req.query.localidad);
    const where: any = {};
    if (localidad !== undefined) where.localidad = localidad;
    const inmuebles = await em.find(Inmueble, where);
    const calles = [
      ...new Set(inmuebles.map((i) => i.direccionCalle.trim())),
    ].sort((a, b) => a.localeCompare(b));
    res
      .status(200)
      .json({ message: 'se encontraron las calles', data: calles });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

async function findOne(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const id = Number.parseInt(req.params.id);
    const inmueble = await em.findOneOrFail(
      Inmueble,
      { id },
      {
        populate: [
          'propietario',
          'tipoServicio',
          'localidad',
          'consultas.usuario',
          'visita',
        ],
      },
    );
    const inmueblePlain = {
      ...(inmueble as any),
      tipo: inmueble.constructor.name.toLowerCase(),
    };
    res
      .status(200)
      .json({ message: 'se encontró el inmueble', data: inmueblePlain });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

async function add(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const tipo = req.body.tipo;
    const ClaseInmueble = tipoClasesMap[tipo as keyof typeof tipoClasesMap];
    const inmueble = em.create(ClaseInmueble, req.body);
    await em.persistAndFlush(inmueble);
    res
      .status(201)
      .json({ message: `${tipo} agregad@ correctamente`, data: inmueble });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

async function update(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const id = Number.parseInt(req.params.id);
    const inmuebleToUpdate = await em.findOneOrFail(Inmueble, { id });
    em.assign(inmuebleToUpdate, req.body);
    await em.flush();
    res.status(200).json({ message: 'inmueble actualizado correctamente' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

async function remove(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const id = Number.parseInt(req.params.id);
    const inmueble = await em.findOne(Inmueble, { id });
    if (!inmueble) {
      return res.status(404).json({ message: 'Inmueble no encontrado' });
    }

    const imagenes = await em.find(Imagen, { inmueble });
    await Promise.all(
      imagenes.map((imagen) =>
        cloudinary.uploader.destroy(imagen.publicId, {
          resource_type: imagen.mediaType === 'video' ? 'video' : 'image',
        }),
      ),
    );

    await em.removeAndFlush(inmueble);
    return res
      .status(200)
      .json({ message: 'inmueble eliminado correctamente' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export { findAll, findOne, update, add, remove, findCalles };
