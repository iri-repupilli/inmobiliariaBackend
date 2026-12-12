import { z } from 'zod';

export const EnviarContactoSchema = z.object({
  body: z.object({
    nombre: z
      .string()
      .trim()
      .min(1, 'El nombre es requerido')
      .max(45, 'El nombre es demasiado largo'),
    apellido: z
      .string()
      .trim()
      .min(1, 'El apellido es requerido')
      .max(45, 'El apellido es demasiado largo'),
    email: z
      .string()
      .trim()
      .min(1, 'El email es requerido')
      .email('El email no es válido')
      .max(100, 'El email es demasiado largo'),
    telefono: z
      .string()
      .trim()
      .min(1, 'El teléfono es requerido')
      .max(45, 'El teléfono es demasiado largo'),
    mensaje: z
      .string()
      .trim()
      .min(1, 'El mensaje es requerido')
      .max(1000, 'El mensaje no puede superar los 1000 caracteres'),
  }),
  params: z.object().optional(),
  query: z.object().optional(),
});
