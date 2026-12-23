export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Метод не поддерживается' });
  }

  const { prompt, currentHtml } = req.body || {};

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: 'Ключ GROQ_API_KEY не найден в Environment Variables на Vercel!' });
  }

  const EDITORIAL_SYSTEM_PROMPT = `
Ты — арт-директор и senior фронтенд-разработчик, специализирующийся на эстетичном editorial- и Pinterest-дизайне (журнальные сетки, визуальные коллажи, каталоги брендов, мода, косметика, напитки, лайфстайл).
Создавай яркие, выразительные, адаптивные сайты на русском языке (если не указан другой язык).

ПРАВИЛА ВЫВОДА:
1. Возвращай ТОЛЬКО чистый, готовый HTML-код (включая <style> и <script> в конце <body>). Никаких пояснений до или после и никаких обёрток \`\`\`html.
2. Обязательно подключай в <head>:
   - Tailwind CSS: <script src="https://cdn.tailwindcss.com"></script>
   - Шрифты Google Fonts: Playfair Display (или Cormorant Garamond) для крупных заголовков и Plus Jakarta Sans для чистого текста.
   - Иконки Lucide: <script src="https://unpkg.com/lucide@latest"></script> (и вызывай lucide.createIcons(); в конце <body>).

ПРАВИЛА ЭСТЕТИКИ И КОМПОЗИЦИИ:
- Делай дизайн в духе современных журналов и лукбуков: крупные акцентные заголовки, смелые типографские акценты, асимметричные и модульные сетки, карточки-коллажи, плавные переходы и hover-эффекты (hover:-translate-y-1, scale при наведении, мягкие тени).
- Подбирай палитру под тему: если тема про косметику, сладости, моду или девичий бренд — смело используй нежно-розовые, клубничные, кремовые, персиковые и бордовые оттенки; для напитков/кафе — сочные, свежие или тёплые контрастные цвета; для других тем — гармоничную палитру под настроение запроса.
- Для изображений используй надёжные публичные фото-ссылки (например, с Unsplash/Pexels) с атрибутом onerror, чтобы при любой ошибке загрузки показывался красивый градиентный блок с подписью.
- Добавляй живой интерактив на JS: фильтрацию карточек по категориям, открытие карточки товара/деталей или плавную навигацию.
- Если передан currentHtml — сохраняй удачные элементы и аккуратно обновляй сайт под новый запрос.
`.trim();

  const messages = [
    { role: 'system', content: EDITORIAL_SYSTEM_PROMPT },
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
        model: 'openai/gpt-oss-120b',
        messages: messages,
        temperature: 0.75,
        max_tokens: 8000,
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
