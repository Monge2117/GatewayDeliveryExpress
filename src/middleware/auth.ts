import { Request, Response, NextFunction } from 'express';
import jwt, { JsonWebTokenError } from 'jsonwebtoken';
import axios from 'axios';

export const authMiddleware = (requiredRoles: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const rolesApiUrl = process.env.ROLES_API_URL;
    const jwtSecret = process.env.JWT_SECRET;

    // 1. Validar configuración del entorno al inicio de la petición
    if (!rolesApiUrl || !jwtSecret) {
      console.error('Error de configuración: JWT_SECRET o ROLES_API_URL no están definidos en el entorno.');
      return res.status(500).json({ message: 'Error de configuración interna del servidor.' });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Acceso no autorizado. Se requiere un token Bearer.' });
    }

    const token = authHeader.split(' ')[1];

    try {
      // 2. Se verifica que el token sea válido (firma y expiración)
      jwt.verify(token, jwtSecret);

      // 3. Se consumen los roles desde el API de configuración externa
      const { data: rolesResponse } = await axios.get(rolesApiUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // 4. Se valida que la respuesta del API de roles sea la esperada
      if (!rolesResponse || !Array.isArray(rolesResponse.roles)) {
        console.error('Respuesta inválida desde el API de roles:', rolesResponse);
        return res.status(500).json({ message: 'Error interno al procesar los permisos de usuario.' });
      }

      const userRoles: string[] = rolesResponse.roles;

      // 5. Se comprueba si el usuario tiene alguno de los roles requeridos para la ruta
      const hasAccess = requiredRoles.some(role => userRoles.includes(role));

      if (hasAccess) {
        return next();
      } else {
        return res.status(403).json({ message: 'Acceso denegado. No tienes los roles necesarios.' });
      }
    } catch (error) {
      // 6. Manejo de errores diferenciado
      if (axios.isAxiosError(error)) {
        // Error de red o de la API de roles (e.g., 4xx, 5xx)
        console.error(`Error al conectar con el API de roles (${rolesApiUrl}):`, error.message);
        if (error.response) {
          console.error('Axios Response Error:', { status: error.response.status, data: error.response.data });
        } else if (error.request) {
          console.error('Axios Request Error: No se recibió respuesta.');
        }
        return res.status(503).json({ message: 'El servicio de autorización no está disponible en este momento.' });
      }

      if (error instanceof JsonWebTokenError) {
        // Error de JWT (firma inválida, expiración, etc.)
        console.error('Token inválido o expirado:', error.message);
        return res.status(401).json({ message: 'Token inválido o expirado.', details: error.message });
      }
      

      if (error instanceof Error) {
        // Captura genérica para otros tipos de Error que puedan ocurrir.
        console.error('Error inesperado en el middleware de autenticación:', error.stack);
        return res.status(500).json({ message: 'Error interno del servidor.', details: error.message });
      }

      // Fallback para errores que no son objetos Error (ej. `throw "una cadena"`)
      console.error('Error desconocido capturado en el middleware de autenticación:', error);
      return res.status(500).json({ message: 'Error interno del servidor desconocido.' });
    }
  };
};
