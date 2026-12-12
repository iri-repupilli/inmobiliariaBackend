import { Router } from 'express';
import { enviarContacto } from './contacto.controller.js';

const contactoRouter = Router();
contactoRouter.post('/', enviarContacto);

export { contactoRouter };
