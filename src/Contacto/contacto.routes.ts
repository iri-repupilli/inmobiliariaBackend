import { Router } from 'express';
import { enviarContacto } from './contacto.controller.js';
import { schemaValidation } from '../MiddleWares/schemaValidator.middleware.js';
import { EnviarContactoSchema } from '../Schemas/contacto.schema.js';

const contactoRouter = Router();
contactoRouter.post(
  '/',
  schemaValidation(EnviarContactoSchema),
  enviarContacto,
);

export { contactoRouter };
