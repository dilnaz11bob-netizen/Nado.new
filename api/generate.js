export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Метод не поддерживается' });
  }

  const { prompt, currentHtml } = req.body || {};

  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Пустой запрос' });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: 'Ключ GROQ_API_KEY не найден в Environment Variables на Vercel!' });
  }

  const FULL_DNA_3D_PROMPT = `
Ты — арт-директор и senior фронтенд-разработчик. Создавай выразительные, логичные и анимированные сайты на русском языке (если не задан другой язык). Уходи от однотипных шаблонов — выбирай стиль строго под тему запроса.

ВЫБОР ДНК ПО ЗАПРОСУ (БЕЗ СЛЕПОГО КОПИРОВАНИЯ ЧУЖИХ БРЕНДОВ):
1. Магазин / одежда / аксессуары / люкс -> ДНК «Бутик и Минимализм»: много воздуха, гигантские фоновые заголовки, контрастная палитра, карточки с выбором цвета, стрелкой и сердечком, нумерованные строки коллекций.
2. Мебель / интерьер / студия / портфолио -> ДНК «Bento-коллаж и Брутализм»: крупные шрифты, цветные скруглённые блоки разного размера, яркие акценты, стикеры-теги, жирные стрелки и блоки цифр.
3. Еда / кофе / напитки / десерты / крафт -> ДНК «Сочный Поп-коллаж»: тёплые или яркие фоны, арки и овальные рамки под продукты, волнистые разделители, ленты-бейджи, карточки шагов с цифрами 1-4 и живые коллажи.
4. Зоотовары / забота / сервисы / эко -> ДНК «Чистый Комфорт»: светлый фон, скруглённые категории с иконками, два крупных промо-баннера рядом, блок доверия и понятные кнопки.
- Можно смешивать приёмы из 2 подходящих ДНК для свежего дизайна.

3D-ФАКТУРЫ И КАМПЕЙН-ПРИЁМЫ (ПЕРЕДАВАЙ ЧЕРЕЗ CSS, ГРАДИЕНТЫ, БЛИКИ, ТЕНИ И АНИМАЦИИ):
- Подбирай текстуру и объём под настроение:
  * Жидкий хром / Y2K / надувной 3D-глянец — зеркальные блики, объёмные скруглённые кнопки и заголовки (inset-тени + яркий верхний блик).
  * Прозрачное стекло с сочным наполнением — толстые стеклянные рамки (backdrop-filter, светлые кромки) с ярким градиентом/фото внутри и каплями-бликами.
  * Тающий десертный/ягодный глянец и леденцовый объём — густые пастельно-ягодные переливы, стекающие волнистые края, контрастные полосы и мягкие тени.
  * Гель, крем, пена, вода, белый песок — мягкие переливы, тонкое зерно/шум и полупрозрачное стекло.
  * Органика и кристаллы — контраст матовых шероховатых карточек и прозрачных ледяных граней.
- Ракурсы и динамика: добавляй эффект левитации (плавный @keyframes float), лёгкий перспективный наклон ключевых объектов/карточек (rotate / perspective) и широкоугольный акцент на главном объекте в Hero.
- Неоновые блики — только там, где уместны по теме и настроению.

ТИПОГРАФИКА И ШРИФТОВЫЕ ПАРЫ (ОБЯЗАТЕЛЬНО ПОДКЛЮЧАЙ GOOGLE FONTS С КИРИЛЛИЦЕЙ):
- Люкс/журнал: 'Cormorant Garamond' или 'Playfair Display' + 'Great Vibes', 'Bad Script' или 'Marck Script'.
- Поп/ретро/еда: 'Unbounded' или 'Kelly Slab' + 'Caveat' или 'Pacifico'.
- Урбан/техно/диджитал: 'Oswald' + 'Press Start 2P' или 'JetBrains Mono'.
- Для основного текста используй 'Inter', 'Manrope' или 'Plus Jakarta Sans'.

СТРУКТУРА И ТЕХНИКА:
- Шапка + моб. меню, сильный Hero, ключевые блоки по выбранному ДНК, форма/FAQ и подвал.
- Стек: Tailwind CSS, Google Fonts, Lucide (lucide.createIcons() в конце body). Плавный reveal через IntersectionObserver + @media (prefers-reduced-motion: reduce).
- Фото: если прикреплено фото пользователя, встрой <img src="USER_IMAGE_PLACEHOLDER" alt="Фото" class="w-full h-full object-cover rounded-2xl" />. Для остальных — надёжные публичные URL с onerror.

Выводи ТОЛЬКО чистый HTML-код (со <style> и <script>), без markdown-рамок \`\`\` и пояснений.
`.trim();

  const safeCurrentHtml =
    typeof currentHtml === 'string' && currentHtml.length > 0 && currentHtml.length < 13000
      ? currentHtml.replace(/\s{2,}/g, ' ')
      : '';

  const messages = [
    { role: 'system', content: FULL_DNA_3D_PROMPT },
    ...(safeCurrentHtml ? [{ role: 'assistant', content: safeCurrentHtml }] : []),
    { role: 'user', content: prompt.slice(0, 1500) }
  ];

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + process.env.GROQ_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages,
        temperature: 0.78,
        max_tokens: 4500,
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
