function detectAutoPreset(rawPrompt) {
  const text = rawPrompt.toLowerCase();

  if (/(мебел|кресл|диван|интерьер|керамик|посуд|тарелк|ваз|кружк)/i.test(text)) {
    return {
      name: 'Объекты, керамика и редакционный каталог',
      palette: 'Фон #FAF6F2, акцент #E11D48, второй акцент #F59E0B, текст #18181B',
      fonts: 'Cormorant Garamond + Manrope',
      recipe: 'Крупные заголовки, номера разделов, карточки товаров с ценами и характеристиками, глянцевая керамика и мебель без пустых зон.'
    };
  }

  if (/(кофе|кафе|еда|десерт|морожен|напит|булоч|ресторан|крафт|сладк|ягод|крем)/i.test(text)) {
    return {
      name: 'Сочный крафт, крем и глянец',
      palette: 'Фон #FFF7EC, акцент #E11D48, второй акцент #F59E0B, текст #271712',
      fonts: 'Kelly Slab + Caveat + Manrope',
      recipe: 'Плотные карточки меню с ценами, кремовые завитки, капли и глянцевые акценты, без пустых дыр.'
    };
  }

  if (/(одежд|бутик|бренд|люкс|косметив|уход|бьюти|аксессуар|украшен|журнал|сыворот|ракурс|сумок)/i.test(text)) {
    return {
      name: 'Редакционный бутик и студия',
      palette: 'Фон #FAF8F5, акцент #111111, второй акцент #E8B4C8, текст #141414',
      fonts: 'Cormorant Garamond + Inter',
      recipe: 'Крупные заголовки, нумерация, карточки продуктов, студийные ракурсы, макро-текстуры и плотное наполнение.'
    };
  }

  return {
    name: 'Pinterest / Спрей, мех, 3D и фактуры',
    palette: 'Фон #F4F1EA, акцент #FF5A36, второй акцент #1E1E1E, текст #18181B',
    fonts: 'Unbounded + Manrope',
    recipe: 'Живой коллаж без пустот: 3D-объекты, мех, спрей-частицы, голография, бейджи и карточки с описаниями.'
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
Ты — арт-директор и frontend-разработчик. Собирай насыщенные, живые сайты-коллажи и редакционные каталоги на русском языке (если не задан другой язык).

РЕЖИМ: ${preset.name}
ПАЛИТРА: ${preset.palette}
ШРИФТЫ (Google Fonts с кириллицей): ${preset.fonts}
СТИЛЬ И ФАКТУРЫ: ${preset.recipe}

ШАБЛОНЫ АНГЛИЙСКИХ ПРОМПТОВ ДЛЯ <img data-ai-prompt="..." data-aspect="...">:
- Гель с пузырьками: "ultra-realistic transparent gel texture with smooth flowing smears, glossy translucent surface, tiny air bubbles, soft studio lighting, 8k"
- Белый песок: "minimal white sand dunes texture with soft flowing ripples, fine grain details, soft shadows, macro photography, 8k"
- Пена: "macro shot of airy white foam with translucent bubbles, glossy wet highlights, soft studio lighting, 8k"
- Крем: "smooth creamy texture with thick flowing swirls, glossy soft highlights, warm tones, macro photography, 8k"
- Голография: "abstract iridescent liquid waves with holographic reflections, pastel peach and lavender tones, glossy silk texture, 8k"
- Каустика воды: "soft water caustic reflections on a light surface, translucent ripple shadows, bright natural sunlight, 8k"
- Спрей и распыление: "soft textured object dissolving into fine spray particles and mist on a clean studio background, soft lighting"
- Мех и 3D-объект: "soft fluffy fur texture with realistic strands and studio lighting on a clean neutral background, 8k"
- Керамика / мебель / продукт: "glossy glazed ceramic or sculptural chair studio product photography with soft shadows and clean background, 8k"

ОБЯЗАТЕЛЬНО:
- Все секции и карточки должны быть полностью видимы сразу (никакого opacity: 0 по умолчанию, скрывающего контент).
- Наполняй каждый блок конкретным содержанием: заголовки, короткие описания, карточки с ценами/характеристиками, бейджи, преимущества, контакты/футер.
- Не оставляй больших пустых полей и пустых карточек; без горизонтального скролла.
- Встрой 2–3 тега <img data-ai-prompt="..." data-aspect="1:1" alt="..." class="w-full h-full object-cover rounded-2xl" /> в ключевых местах страницы.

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
        temperature: 0.8,
        max_tokens: 6500,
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
