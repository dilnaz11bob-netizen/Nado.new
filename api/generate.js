function detectAutoPreset(rawPrompt) {
  const text = rawPrompt.toLowerCase();

  if (/(напит|кофе|кафе|еда|десерт|экл|чай|бабл|булоч|ресторан|вкус|ягод)/i.test(text)) {
    return {
      name: 'Сочный бренд напитков и десертов',
      palette: 'Тёплый кремовый/пастельный фон с яркими акцентными пятнами (розовый, жёлтый, лайм, карамель) и контрастным тёмным текстом',
      fonts: 'Kelly Slab + Unbounded + Manrope',
      recipe: 'Крупный заголовок и сочный герой-блок с напитком/десертом, волнистые переходы, 3–4 цветные карточки преимуществ с цифрами, витрина вкусов и живые кадры.'
    };
  }

  if (/(одежд|бутик|бренд|сумк|аксессуар|украшен|косметив|уход|бьюти|очк|каталог)/i.test(text)) {
    return {
      name: 'Фэшн-бутик и витрина коллекций',
      palette: 'Светлый студийный фон, контрастные чёрные или пастельные секции, акцентные бейджи и чёткая типографика',
      fonts: 'Cormorant Garamond + Unbounded + Manrope',
      recipe: 'Крупный слоган с центральным объектом, полоса категорий, сетка товаров с ценами и кнопками, редакционный блок с коллажем деталей.'
    };
  }

  return {
    name: 'Живой бренд-коллаж и витрина',
    palette: 'Многослойный фон с акцентными цветами, крупная акцентная типографика, стикеры/бейджи и плотные блоки без пустот',
    fonts: 'Unbounded + Manrope',
    recipe: 'Насыщенная страница как в бренд-кейсах: яркий первый экран, карточки с цифрами и описаниями, витрина предложений и живые визуалы.'
  };
}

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

  const preset = detectAutoPreset(prompt);

  const COMPACT_DNA_PROMPT = `
Ты — арт-директор и frontend-разработчик. Создавай живые, насыщенные брендовые сайты и каталоги на русском языке (если не задан другой язык), опираясь на визуальную плотность и характер бренд-кейсов.

НАПРАВЛЕНИЕ: ${preset.name}
ЦВЕТОВОЙ РИТМ: ${preset.palette}
ШРИФТЫ (подключи Google Fonts с кириллицей): ${preset.fonts}
КОМПОЗИЦИЯ И НАПОЛНЕНИЕ: ${preset.recipe}

ПРАВИЛА КАРТИНОК (будут автоматически сгенерированы через /api/image):
- Вставь 3–5 тегов <img data-ai-prompt="..." data-aspect="..." alt="..." class="w-full h-full object-cover" /> в ключевых слотах (герой, карточки каталога/вкусов, коллаж).
- data-ai-prompt пиши на английском, подробно описывая сцену, объект, фактуру, освещение и фон под тему запроса пользователя (например: студийное фото товара, аппетитный десерт или напиток с брызгами, стильный портрет/сцена, текстура или 3D-объект).
- data-aspect указывай подходящий под рамку: "1:1", "3:4", "4:3" или "16:9".

ОБЯЗАТЕЛЬНО:
- Все элементы видимы сразу (никакого opacity: 0 по умолчанию, скрывающего секции или карточки).
- Никаких пустых блоков, заглушек «Lorem ipsum» или огромных пустых полей; не допускай горизонтального скролла.
- Наполняй карточки реальными названиями, описаниями, ценами/характеристиками, бейджами, кнопками и содержательным подвалом.

СТЕК: Tailwind CSS, Google Fonts (кириллица), Lucide (lucide.createIcons() в конце body).
Выводи ТОЛЬКО чистый HTML-код (со <style> и <script>), без markdown-рамок \`\`\` и пояснений.
`.trim();

  const safeCurrentHtml =
    typeof currentHtml === 'string' && currentHtml.length > 0 && currentHtml.length < 10000
      ? currentHtml.replace(/\s{2,}/g, ' ')
      : '';

  const messages = [
    { role: 'system', content: COMPACT_DNA_PROMPT },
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
        temperature: 0.85,
        max_tokens: 7000,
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
