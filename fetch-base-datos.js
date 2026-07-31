// api/fetch-base-datos.js
// Descarga el Excel de "Base de Datos" desde SharePoint y lo devuelve en base64.
// Requiere la variable de entorno SHAREPOINT_BASE_DATOS_URL con el enlace para compartir
// (debe tener permiso "Cualquier persona con el vínculo puede ver/descargar", sin inicio de sesión).

export default async function handler(req, res) {
  const shareUrl = process.env.SHAREPOINT_BASE_DATOS_URL;

  if (!shareUrl) {
    return res.status(500).json({
      error: 'Falta configurar la variable de entorno SHAREPOINT_BASE_DATOS_URL en Vercel.'
    });
  }

  try {
    // Truco para forzar descarga directa del archivo en lugar de abrir el visor de Office Online.
    const downloadUrl = shareUrl.includes('?') ? `${shareUrl}&download=1` : `${shareUrl}?download=1`;

    const response = await fetch(downloadUrl, { redirect: 'follow' });

    if (!response.ok) {
      return res.status(502).json({ error: `SharePoint respondió con estado ${response.status}.` });
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      return res.status(502).json({
        error:
          'SharePoint devolvió una página HTML en vez del archivo. Es probable que el enlace pida inicio ' +
          'de sesión: verifica que el permiso del enlace sea "Cualquier persona con el vínculo".'
      });
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    return res.status(200).json({ base64 });
  } catch (err) {
    console.error('Error descargando Base de Datos desde SharePoint:', err);
    return res.status(500).json({ error: err.message || 'Error desconocido al descargar el archivo.' });
  }
}
