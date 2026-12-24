function detectAutoPreset(rawPrompt) {
  const text = rawPrompt.toLowerCase();

  if (/(коллаж|пинтерест|pinterest|мудборд|студи|портфолио|дизайн|арт|креатив)/i.test(text)) {
    return {
      name: 'Pinterest / Коллаж-студия',
      palette: 'Фон #F4F1EA, акцент #FF5A36, второй акцент #1E1E1E, текст #18181B',
      fonts: 'Unbounded + Manrope',
      recipe: 'Разные по размеру блоки, наклонённые теги, плотное наполнение карточек, мягкое зерно.'
    };
  }

  if (/(кофе|кафе|еда|десерт|морожен|напит|булоч|ресторан|крафт|сладк)/i.test(text)) {
    return {
      name: 'Сочный крафт и глянец',
      palette: 'Фон #FFF7EC, акцент #E11D48, второй акцент #F59E0B, текст #271712',
      fonts: 'Kelly Slab + Caveat + Manrope',
      recipe: 'Тёплые карточки с меню, ценами и описанием, глянцевые блики, бейджи, без пустых дыр.'
    };
  }

  if (/(одежд|бутик|бренд|люкс|косметив|уход|бьюти|аксессуар|украшен|журнал)/i.test(text)) {
    return {
      name: 'Редакционный бутик',
      palette: 'Фон #FAF8F5, акцент #111111, второй акцент #E8B4C8, текст #141414',
      fonts: 'Cormorant Garamond + Inter',
      recipe: 'Крупные заголовки, нумерация 01/02/03, карточки товаров с ценами и деталями, стекло и блики.'
    };
  }

  return {
    name: 'Живой каталог-коллаж',
    palette: 'Фон #F6F7F4, акцент #15803D, второй акцент #FDE047, текст #111827',
    fonts: 'Unbounded + Manrope',
    recipe: 'Разные размеры карточек, теги, описание и цены, живое наполнение каждой секции.'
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
Ты — арт-директор и frontend-разработчик. Собирай насыщенные, живые сайты в духе визуальных подборок и редакционных коллажей на русском языке (если не задан другой язык).

РЕЖИМ: ${preset.name}
ПАЛИТРА: ${preset.palette}
ШРИФТЫ (Google Fonts с кириллицей): ${preset.fonts}
СТИЛЬ И ФАКТУРЫ: ${preset.recipe}

ОБЯЗАТЕЛЬНО:
- Все секции и карточки должны быть полностью видимы сразу (никакого opacity: 0 по умолчанию, скрывающего контент).
- Наполняй каждый блок конкретным содержанием: заголовки, короткие описания, карточки с ценами/характеристиками, бейджи/теги, преимущества, контакты/футер.
- Не оставляй больших пустых зон и не делай три одинаковые пустые карточки в ряд.
- Без чужих логотипов с референсов и без lorem ipsum; без горизонтального скролла.

КОРОТКИЕ CSS-КЛАССЫ (ВКЛЮЧИ НУЖНЫЕ В <style>):
.dna-glass { background: rgba(255,255,255,0.55); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.8); }
.dna-gloss { box-shadow: inset 0 2px 6px rgba(255,255,255,0.8), 0 10px 24px rgba(0,0,0,0.08); }
.dna-badge { display: inline-block; transform: rotate(-2deg); border: 1.5px solid #18181b; box-shadow: 2px 2px 0 #18181b; }

СТЕК: Tailwind CSS, Google Fonts (кириллица), Lucide (lucide.createIcons() в конце body).
Если есть фото пользователя, встрой <img src="USER_IMAGE_PLACEHOLDER" alt="Фото" class="w-full h-full object-cover rounded-2xl" />. Для остальных фото используй надёжные публичные URL с onerror.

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
