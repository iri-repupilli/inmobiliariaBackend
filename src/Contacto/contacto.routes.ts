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

//SCHEMA SWAGGER
/**
 * @swagger
 * components:
 *   schemas:
 *     Contacto:
 *       type: object
 *       required:
 *        - nombre
 *        - apellido
 *        - email
 *        - telefono
 *        - mensaje
 *       properties:
 *         nombre:
 *           type: string
 *           maxLength: 45
 *           description: Nombre de quien envía la consulta
 *         apellido:
 *           type: string
 *           maxLength: 45
 *           description: Apellido de quien envía la consulta
 *         email:
 *           type: string
 *           format: email
 *           maxLength: 100
 *           description: Email de contacto. Se usa como "responder a" y para la confirmación
 *         telefono:
 *           type: string
 *           maxLength: 45
 *           description: Teléfono de contacto
 *         mensaje:
 *           type: string
 *           maxLength: 1000
 *           description: Texto de la consulta
 *       example:
 *        nombre: 'Juan'
 *        apellido: 'Pérez'
 *        email: 'juan@test.com'
 *        telefono: '3415551234'
 *        mensaje: 'Hola, quiero más información sobre un inmueble'
 */

//TAG SWAGGER
/**
 * @swagger
 * tags:
 *   name: Contacto
 *   description: Formulario de contacto con la inmobiliaria
 */

//POST SWAGGER
/**
 * @swagger
 * /api/contacto:
 *   post:
 *     summary: Envía una consulta a la inmobiliaria
 *     description: Endpoint público. Envía un mail a la inmobiliaria con los datos del formulario y una confirmación al email del visitante.
 *     tags: [Contacto]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Contacto'
 *     responses:
 *       200:
 *         description: Mensaje enviado
 *       400:
 *         description: Body validation error
 *       500:
 *         description: No se pudo enviar el mensaje
 */

export { contactoRouter };
