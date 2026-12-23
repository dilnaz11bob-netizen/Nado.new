export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Метод не поддерживается' });
  }

  const { prompt, currentHtml } = req.body || {};

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: 'Ключ GROQ_API_KEY не найден в Environment Variables на Vercel!' });
  }

  const MIXED_EDITORIAL_PROMPT = `
Ты — арт-директор и senior фронтенд-разработчик. Создавай объёмные, логичные, удобные для людей и визуально выразительные одностраничные сайты на русском языке (если не указан другой язык).

СМЕШИВАНИЕ СТИЛЕЙ (РЕМИКС, А НЕ КОПИРОВАНИЕ):
- Никогда не копируй чужие бренды, названия или точные макеты целиком. Создавай оригинальный дизайн под задачу пользователя, смешивая приёмы разных стилей:
  * выразительную типографику (крупные заголовки в паре с аккуратным читаемым текстом);
  * волнистые или мягко скруглённые разделители секций и цветные акцентные карточки/плашки;
  * журнальные сетки и коллажи с аккуратными рамками и отступами;
  * лаконичные бейджи/теги и понятные кнопки действий.
- Всегда подбирай безопасную, дружелюбную тематику под запрос пользователя (кафе, напитки, еда, творчество, студии, бренды, события) без алкогольного или взрослого контента.

ЛОГИЧНОСТЬ И УДОБСТВО ДЛЯ ПОЛЬЗОВАТЕЛЯ:
- Выстраивай логичный сценарий сверху вниз:
  1. Шапка с навигацией по разделам, кнопкой главного действия и удобным меню для телефона.
  2. Первый экран (Hero): понятный заголовок, короткое описание, акцентные теги/метрики и кнопки перехода к разделам.
  3. Блок ключевых преимуществ или особенностей (например, 3–4 цветные или контрастные карточки с иконками и коротким текстом).
  4. Основной раздел (ассортимент, меню, подборки или услуги) с удобными вкладками/фильтрами и карточками позиций.
  5. Раздел «О проекте / Как это устроено» с пошаговой логикой или историей и визуальной сеткой.
  6. Блок обратной связи / заказа / вопросов и аккуратный подвал с контактами и навигацией.

АНИМАЦИИ И НАДЁЖНОСТЬ:
- Подключай Tailwind CSS (<script src="https://cdn.tailwindcss.com"></script>), шрифты Google Fonts и иконки Lucide (<script src="https://unpkg.com/lucide@latest"></script>, вызывая lucide.createIcons() в конце <body>).
- Делай плавные анимации появления элементов при скролле (через IntersectionObserver) и мягкие hover/active эффекты на карточках и кнопках.
- Обязательно добавляй @media (prefers-reduced-motion: reduce), чтобы плавные движения отключались при настройке снижения анимации.
- Для фото используй надёжные публичные URL (например, Unsplash/Pexels) с onerror, подставляющим аккуратный цветной блок при ошибке загрузки, чтобы не было пустых иконок битых картинок.

ПРАВИЛА ОТВЕТА:
1. Возвращай ТОЛЬКО чистый готовый HTML-код (включая <style> и <script> в конце <body>). Без пояснений до/после и без рамок \`\`\`html.
2. Если передан currentHtml — сохраняй удачные решения и аккуратно дорабатывай сайт под новый запрос.
`.trim();

  const messages = [
    { role: 'system', content: MIXED_EDITORIAL_PROMPT },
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
