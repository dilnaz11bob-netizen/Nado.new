export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Метод не поддерживается' });
  }

  const { prompt, aspectRatio = '1:1' } = req.body || {};

  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Нужен текстовый запрос (prompt)' });
  }

  if (!process.env.HF_TOKEN) {
    return res.status(500).json({
      error: 'Ключ HF_TOKEN не найден в Environment Variables на Vercel!'
    });
  }

  const sizeMap = {
    '1:1': { width: 1024, height: 1024 },
    '4:3': { width: 1024, height: 768 },
    '3:4': { width: 768, height: 1024 },
    '16:9': { width: 1280, height: 720 }
  };

  const dims = sizeMap[aspectRatio] || sizeMap['1:1'];

  try {
    const response = await fetch(
      'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.HF_TOKEN}`,
          'Content-Type': 'application/json',
          Accept: 'image/png'
        },
        body: JSON.stringify({
          inputs: prompt.slice(0, 1000),
          parameters: {
            width: dims.width,
            height: dims.height
          }
        })
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        error: `Ошибка генерации изображения (${response.status}): ${errText.slice(0, 300)}`
      });
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = response.headers.get('content-type') || 'image/png';

    return res.status(200).json({
      imageUrl: `data:${mimeType};base64,${base64}`
    });
  } catch (err) {
    return res.status(500).json({
      error: 'Ошибка соединения с генератором картинок: ' + err.message
    });
  }
}
