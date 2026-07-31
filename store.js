// api/store.js
// Endpoint serverless (se ejecuta en Vercel) que guarda/lee pares clave-valor en una base de
// datos Redis de Upstash. Esto es lo que permite que los datos (Excel cargados, RMD autorizados,
// marcas manuales, etc.) queden guardados en un solo lugar compartido, en vez de quedar solo en
// el navegador de una computadora. Cualquier persona que abra la app desde cualquier equipo verá
// los mismos datos.
//
// Requiere instalar la integración "Upstash" desde el Marketplace de Storage de Vercel (ver
// README.md para el paso a paso). Al conectarla, Vercel/Upstash inyectan automáticamente las
// variables de entorno (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN, o su equivalente
// KV_REST_API_URL / KV_REST_API_TOKEN), así que este archivo no necesita configuración manual
// de credenciales: Redis.fromEnv() las detecta solo.

import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();

// Prefijo para no mezclar estas claves con otras que pudiera usar el mismo Redis en el futuro.
const NAMESPACE = 'programaProduccion';
const nsKey = (key) => `${NAMESPACE}:${key}`;

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const { key } = req.query;
      if (!key) return res.status(400).json({ error: 'Falta el parámetro "key".' });
      const value = await redis.get(nsKey(key));
      return res.status(200).json({ value: value ?? null });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const { key, value } = body || {};
      if (!key) return res.status(400).json({ error: 'Falta "key" en el cuerpo de la petición.' });
      await redis.set(nsKey(key), value);
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'DELETE') {
      const { key } = req.query;
      if (!key) return res.status(400).json({ error: 'Falta el parámetro "key".' });
      await redis.del(nsKey(key));
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', ['GET', 'POST', 'DELETE']);
    return res.status(405).json({ error: `Método ${req.method} no permitido.` });
  } catch (err) {
    console.error('Error en /api/store:', err);
    return res.status(500).json({ error: 'Error interno guardando/leyendo los datos.' });
  }
}

