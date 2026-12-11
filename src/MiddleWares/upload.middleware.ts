import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../config/cloudinary.js';

export class UploadValidationError extends Error {}

// esto hace que no se guarde el archivo en la carpeta temporal de multer,
// sino que se suba directamente a Cloudinary
const storage = new CloudinaryStorage({
  cloudinary,
  params: async (_req, file) => ({
    folder: 'inmobiliaria/inmuebles',
    public_id: `${Date.now()}-${file.originalname}`,
    resource_type: file.mimetype === 'video/mp4' ? 'video' : 'image',
  }),
});
// Función para filtrar archivos según el tipo de medio (imagen o video)
const filterMedia =
  (mediaType: 'image' | 'video'): multer.Options['fileFilter'] =>
  (_req, file, callback) => {
    const isImage =
      mediaType === 'image' &&
      ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype) &&
      /\.(jpe?g|png|webp)$/i.test(file.originalname);
    const isVideo =
      mediaType === 'video' &&
      file.mimetype === 'video/mp4' &&
      /\.mp4$/i.test(file.originalname);

    if (isImage || isVideo) {
      callback(null, true);
      return;
    }

    const error = new Error(
      mediaType === 'image'
        ? 'Solo se permiten imágenes JPG, PNG o WebP'
        : 'Solo se permiten videos MP4',
    );
    error.name = 'UploadValidationError';
    callback(error);
  };

// Middleware para subir imágenes con un límite de tamaño de 2 MB
export const imageUpload = multer({
  storage,
  fileFilter: filterMedia('image'),
  limits: { fileSize: 2 * 1024 * 1024 },
});

// Middleware para subir videos con un límite de tamaño de 15 MB
export const videoUpload = multer({
  storage,
  fileFilter: filterMedia('video'),
  limits: { fileSize: 15 * 1024 * 1024 },
});
