import { NextFunction, Request, Response } from 'express';
import multer from 'multer';

const multerMiddleware = async (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (
    err instanceof multer.MulterError ||
    err?.name === 'UploadValidationError'
  ) {
    return res.status(400).json({ message: err.message });
  }

  console.error('Error al subir archivo:', err);
  return res.status(500).json({ message: 'Error al subir el archivo' });
};

export { multerMiddleware };
