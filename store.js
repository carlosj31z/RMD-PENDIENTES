// api/store.js
// Almacenamiento clave-valor compartido usando Vercel KV.
// Requiere conectar una base de datos KV desde el panel de Vercel
// (Storage → Create Database → KV). Vercel añade automáticamente
// las variables de entorno necesarias (KV_REST_API_URL, KV_REST_API_TOKEN, etc.).

import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  const { key } = req.query;

  try {
    if (req.method === 'GET') {
      if (!key) return res.status(400).json({ error: 'Falta el parámetro "key".' });
      const value = await kv.get(key);
      return res.status(200).json({ value: value ?? null });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const { key: bodyKey, value } = body || {};
      if (!bodyKey) return res.status(400).json({ error: 'Falta "key" en el cuerpo de la petición.' });
      await kv.set(bodyKey, value);
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'DELETE') {
      if (!key) return res.status(400).json({ error: 'Falta el parámetro "key".' });
      await kv.del(key);
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', ['GET', 'POST', 'DELETE']);
    return res.status(405).json({ error: 'Método no permitido.' });
  } catch (err) {
    console.error('Error en /api/store:', err);
    return res.status(500).json({ error: err.message || 'Error desconocido.' });
  }
}
