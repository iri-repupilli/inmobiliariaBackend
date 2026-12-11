import { Imagen } from './imagen.entity.js';
import { getOrm } from '../shared/db/orm.js';
import { Request, Response } from 'express';
import { Inmueble } from '../Inmueble/inmueble.entity.js';
import cloudinary from '../config/cloudinary.js';

//Las proximas son funciones para la optimizacion del uso de la nube cloudinary

// Función para optimizar la URL de Cloudinary agregando parámetros de optimización
//f_auto: Formato automático, q_auto: Calidad automática
const optimizeCloudinaryUrl = (url: string) =>
  url.includes('/upload/f_auto,q_auto/')
    ? url
    : url.replace('/upload/', '/upload/f_auto,q_auto/');

// Función para serializar la información de la imagen, incluyendo la URL optimizada
const serializeMedia = (media: Imagen) => ({
  id: media.id,
  url: optimizeCloudinaryUrl(media.url),
  publicId: media.publicId,
  mediaType: media.mediaType || 'image',
});

// Función para eliminar un archivo de Cloudinary utilizando su publicId y tipo de medio
const destroyMedia = (media: Pick<Imagen, 'publicId' | 'mediaType'>) =>
  cloudinary.uploader.destroy(media.publicId, {
    resource_type: media.mediaType === 'video' ? 'video' : 'image',
  });

// Función para eliminar archivos subidos a Cloudinary en caso de error o cuando no se necesita guardar
const destroyUploadedFiles = (files: Express.Multer.File[]) =>
  Promise.all(
    files.map((file) =>
      cloudinary.uploader.destroy(file.filename, {
        resource_type: file.mimetype === 'video/mp4' ? 'video' : 'image',
      }),
    ),
  );

async function findAll(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const imagenes = await em.find(Imagen, {});
    res
      .status(200)
      .json({
        message: 'Found all imagenes',
        data: imagenes.map(serializeMedia),
      });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

async function findOne(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const id = Number.parseInt(req.params.id);
    const imagen = await em.findOne(Imagen, { id });
    if (!imagen) {
      return res.status(404).json({ message: 'Imagen no encontrada' });
    }
    return res
      .status(200)
      .json({ message: 'Found imagen', data: serializeMedia(imagen) });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

async function getImagenesByInmueble(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const inmuebleId = Number(req.params.id);

    const inmueble = await em.findOne(Inmueble, { id: inmuebleId });

    if (!inmueble) {
      return res.status(404).json({ message: 'Inmueble no encontrado' });
    }

    const imagenes = await em.find(Imagen, { inmueble });

    return res.status(200).json({
      message: 'Imágenes encontradas',
      data: imagenes.map(serializeMedia),
    });
  } catch (error: any) {
    return res.status(500).json({ message: error.message });
  }
}

async function addImagenToInmueble(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const inmuebleId = Number(req.params.id);
    const inmueble = await em.findOne(Inmueble, { id: inmuebleId });

    if (!inmueble) {
      const uploadedFiles = Array.isArray(req.files)
        ? req.files
        : req.file
          ? [req.file]
          : [];
      await destroyUploadedFiles(uploadedFiles);
      return res.status(404).json({ message: 'Inmueble no encontrado' });
    }

    // Verificar si se enviaron archivos
    const files = Array.isArray(req.files)
      ? req.files
      : req.file
        ? [req.file]
        : [];
    if (files.length === 0) {
      return res.status(400).json({ message: 'No se enviaron archivos' });
    }
    // Verificar si se excede el límite de imágenes o videos por inmueble
    const mediaType = files[0].mimetype === 'video/mp4' ? 'video' : 'image';
    const existingMedia = await em.find(Imagen, { inmueble });
    const existingCount = existingMedia.filter(
      (media) => (media.mediaType || 'image') === mediaType,
    ).length;
    const exceedsLimit =
      mediaType === 'image'
        ? existingCount + files.length > 8
        : existingCount + files.length > 1;

    if (exceedsLimit) {
      await destroyUploadedFiles(files);
      return res.status(400).json({
        message:
          mediaType === 'image'
            ? 'Cada inmueble puede tener como máximo 8 imágenes'
            : 'Cada inmueble puede tener como máximo 1 video',
      });
    }
    // Crear y guardar las imágenes o videos en la nube y en la base de datos
    const media = files.map((file) =>
      em.create(Imagen, {
        url: optimizeCloudinaryUrl(file.path),
        publicId: file.filename,
        mediaType,
        inmueble,
      }),
    );
    await em.persistAndFlush(media);

    return res.status(201).json({
      message:
        mediaType === 'video'
          ? 'Video subido correctamente'
          : 'Imágenes subidas correctamente',
      data: media.map(serializeMedia),
    });
  } catch (error: any) {
    console.error('Error al guardar el archivo:', error);
    return res.status(500).json({
      message: error.message,
      error,
    });
  }
}

async function remove(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const id = Number.parseInt(req.params.id);
    const imagen = await em.findOne(Imagen, { id });

    if (!imagen) {
      return res.status(404).json({ message: 'Imagen not found' });
    }

    // Eliminar el archivo de Cloudinary antes de eliminar la entidad de la base de datos
    await destroyMedia(imagen);
    await em.removeAndFlush(imagen);

    return res.status(200).json({ message: 'Imagen deleted successfully' });
  } catch (error: any) {
    console.error('Error al eliminar el archivo:', error);
    return res.status(500).json({ message: error.message });
  }
}

async function update(req: Request, res: Response) {
  try {
    const orm = await getOrm();
    const em = orm.em.fork();
    const id = Number.parseInt(req.params.id);
    const imagen = await em.findOneOrFail(Imagen, id);
    em.assign(imagen, req.body);
    await em.flush();
    res
      .status(200)
      .json({
        message: 'Imagen updated successfully',
        data: serializeMedia(imagen),
      });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export {
  findAll,
  findOne,
  remove,
  update,
  addImagenToInmueble,
  getImagenesByInmueble,
};
