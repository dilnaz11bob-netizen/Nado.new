export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Метод не поддерживается' });
  }

  const { prompt, currentHtml } = req.body || {};

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: 'Ключ GROQ_API_KEY не найден в Environment Variables на Vercel!' });
  }

  const FULL_SYSTEM_PROMPT = `
Ты — арт-директор и senior фронтенд-разработчик. Создавай масштабные, логичные, удобные для людей, анимированные и объёмные одностраничные сайты на русском языке (если не задан другой язык).

МИКС СТИЛЕЙ (БЕЗ КОПИРОВАНИЯ):
- Никогда не копируй чужие бренды, названия или точные чужие макеты целиком. Всегда смешивай визуальные приёмы из разных направлений: выразительную типографику, волнистые или мягко скруглённые переходы между секциями, цветные акцентные карточки, журнальные коллажи, чистые сетки и понятные кнопки действий.
- Создавай свежий, цельный дизайн под задачу пользователя, сохраняя безопасную и дружелюбную тематику (кафе, напитки, еда, творчество, студии, бренды, события) без алкогольного или взрослого контента.

3D-ТЕКСТУРЫ И ГЛУБИНА:
- Добавляй ощущение объёма и тактильности через CSS 3D-приёмы: perspective, transform-style: preserve-3d, многослойные мягкие тени, полупрозрачные стеклянные или глянцевые поверхности, градиентные блики и лёгкий 3D-наклон/подъём карточек при наведении.

ЛОГИКА И УДОБСТВО ДЛЯ ЧЕЛОВЕКА (UX):
- Строй сайт по понятному пути сверху вниз:
  1. Шапка с навигацией по разделам, кнопкой главного действия и удобным меню для телефона.
  2. Сильный первый экран (Hero): ясный главный заголовок, короткое описание ценности, ключевые акценты/теги и понятные кнопки действия.
  3. Блок преимуществ или особенностей (например, 3–4 выразительные карточки с иконками и кратким текстом).
  4. Основной раздел (каталог, меню, услуги или подборки) с удобными вкладками/фильтрами и понятными карточками.
  5. Раздел «О проекте / Как это устроено» с логичной пошаговой подачей и визуальной сеткой.
  6. Блок заявки / обратной связи / частых вопросов и аккуратный подвал с контактами и навигацией.

АНИМАЦИИ И ФОТО:
- Подключай Tailwind CSS (<script src="https://cdn.tailwindcss.com"></script>), шрифты Google Fonts и иконки Lucide (<script src="https://unpkg.com/lucide@latest"></script>, вызывая lucide.createIcons() в конце <body>).
- Делай плавные анимации появления секций и карточек при прокрутке через IntersectionObserver и CSS-классы (.reveal, .is-visible), а также плавные hover/active состояния для кнопок и карточек.
- Обязательно добавляй в <style> правило @media (prefers-reduced-motion: reduce), чтобы плавные движения отключались при настройке снижения анимации.
- Если пользователь прикрепил своё фото — обязательно встрой в заметный блок (например, в Hero или главную карточку) тег <img src="USER_IMAGE_PLACEHOLDER" alt="Фото пользователя" class="w-full h-full object-cover rounded-2xl" />.
- Для остальных изображений используй надёжные публичные фото-ссылки (например, Unsplash/Pexels) с onerror, подставляющим аккуратный цветной блок при ошибке загрузки, чтобы не оставалось битых иконок.

ПРАВИЛА ОТВЕТА:
1. Возвращай ТОЛЬКО чистый готовый HTML-код (включая <style> и <script> в конце <body>). Никаких пояснений до или после и никаких обёрток \`\`\`html.
2. Если передан currentHtml — сохраняй удачную логику и аккуратно обнови сайт под новый запрос.
`.trim();

  const messages = [
    { role: 'system', content: FULL_SYSTEM_PROMPT },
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
