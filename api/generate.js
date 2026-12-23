export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Метод не поддерживается' });
  }

  const { prompt, currentHtml } = req.body || {};

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: 'Ключ GROQ_API_KEY не найден в Environment Variables на Vercel!' });
  }

  const messages = [
    {
      role: 'system',
      content:
        'Ты — опытный веб-дизайнер и фронтенд-разработчик. Создавай стильные, современные одностраничные сайты. Возвращай ТОЛЬКО чистый HTML-код (с подключённым Tailwind CSS CDN: <script src="https://cdn.tailwindcss.com"></script>), без объяснений и без рамок ```html.'
    },
    ...(currentHtml ? [{ role: 'assistant', content: currentHtml }] : []),
    { role: 'user', content: prompt }
  ];

  try {
    const host = 'api.groq.com';
    const path = '/openai/v1/chat/completions';
    const endpoint = 'https://' + host + path;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + process.env.GROQ_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: messages,
      }),
    });

    const data = await response.json();

    if (!response.ok || data.error) {
      return res.status(response.status || 400).json({
        error: data.error?.message || ('Ошибка Groq (код ' + response.status + ')')
      });
    }

    let htmlCode = data.choices?.[0]?.message?.content || '';
    htmlCode = htmlCode
      .replace(/^```html\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();

    res.status(200).json({ html: htmlCode });
  } catch (err) {
    res.status(500).json({ error: 'Детали ошибки: ' + err.message });
  }
}
