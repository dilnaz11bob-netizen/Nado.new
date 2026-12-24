function detectAutoPreset(rawPrompt) {
  const text = rawPrompt.toLowerCase();

  if (/(коллаж|пинтерест|pinterest|мудборд|студи|портфолио|дизайн|арт|креатив)/i.test(text)) {
    return {
      name: 'Pinterest / Коллаж-студия',
      palette: 'Фон #F4F1EA, главный акцент #FF5A36, второй акцент #1E1E1E, текст #18181B',
      fonts: 'Unbounded (заголовки) + Manrope (текст)',
      recipe: 'Разные по размеру блоки (асимметрия), наклонённые теги/бейджи, частичное наложение элементов, контрастные карточки, спрей-акценты и зерно.'
    };
  }

  if (/(кофе|кафе|еда|десерт|морожен|напит|булоч|ресторан|крафт|сладк)/i.test(text)) {
    return {
      name: 'Сочный крафт и глянец',
      palette: 'Фон #FFF7EC, главный акцент #E11D48, второй акцент #F59E0B, текст #271712',
      fonts: 'Kelly Slab или Unbounded (заголовки) + Caveat (акцент) + Manrope (текст)',
      recipe: 'Тёплые объёмные карточки, тающий десертный глянец, стекло с сочным наполнением, бейджи и живые подписи с ценами.'
    };
  }

  if (/(одежд|бутик|бренд|люкс|косметив|уход|бьюти|аксессуар|украшен|журнал)/i.test(text)) {
    return {
      name: 'Редакционный бутик',
      palette: 'Фон #FAF8F5, главный акцент #111111, второй акцент #E8B4C8, текст #141414',
      fonts: 'Cormorant Garamond или Playfair Display (заголовки) + Inter (текст)',
      recipe: 'Крупная типографика, нумерованные списки (01, 02, 03), воздух между блоками, каустика/водные блики, гель и стекло.'
    };
  }

  return {
    name: 'Живой каталог-коллаж',
    palette: 'Фон #F6F7F4, главный акцент #1D4ED8 или #15803D, второй акцент #FDE047, текст #111827',
    fonts: 'Unbounded (заголовки) + Plus Jakarta Sans или Manrope (текст)',
    recipe: 'Контрастные размеры карточек, живые теги-категории, фактурное зерно/мох/частицы и аккуратные кнопки.'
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

  const AUTO_STYLE_SYSTEM_PROMPT = `
Ты — арт-директор и senior frontend-разработчик. Сам собирай выразительные, живые сайты в духе визуальных подборок и редакционных коллажей на русском языке (если не задан другой язык).

АВТОПОДБРАННЫЙ РЕЖИМ ДЛЯ ЭТОГО ЗАПРОСА:
- Профиль: ${preset.name}
- Палитра: ${preset.palette}
- Шрифты (подключи через Google Fonts с поддержкой кириллицы): ${preset.fonts}
- Композиция и фактуры: ${preset.recipe}

ЖЁСТКИЕ ПРАВИЛА ПРОТИВ ШАБЛОННОСТИ И ПУСТОТЫ:
- Не делай скучный центрированный Hero с тремя одинаковыми карточками в ровный ряд.
- Запрещено оставлять огромные пустые дыры и незаполненные пространства: наполняй секции живыми деталями — тегами, бейджами, короткими подписями, цифрами/пунктами (01, 02, 03), акцентными плашками и фактурными подложками.
- Меняй масштаб блоков, добавляй асимметрию, акцентные теги/бейджи, контрастные заголовки и живые детали.
- Поверх любой текстуры ставь читаемую подложку или контрастный блок, чтобы текст и кнопки легко читались.
- Без чужих логотипов с референсов и без lorem ipsum; без горизонтального скролла на мобильных и десктопе.

БАЗОВЫЕ CSS-КЛАССЫ ФАКТУР (ВКЛЮЧИ НУЖНЫЕ В <style>):
.dna-grain::after {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0.05;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
.dna-glass {
  background: rgba(255, 255, 255, 0.32);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.65);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 16px 34px rgba(15, 23, 42, 0.08);
}
.dna-gloss {
  box-shadow: inset 0 3px 8px rgba(255, 255, 255, 0.75), inset 0 -5px 10px rgba(0, 0, 0, 0.14), 0 12px 24px rgba(0, 0, 0, 0.12);
}
.dna-melt {
  border-radius: 28px 36px 46px 24px / 32px 24px 42px 36px;
  box-shadow: inset 0 5px 12px rgba(255, 255, 255, 0.8), inset 0 -8px 14px rgba(190, 24, 93, 0.14), 0 14px 28px rgba(15, 23, 42, 0.1);
}
.dna-caustic {
  background-image:
    radial-gradient(circle at 20% 25%, rgba(255, 255, 255, 0.55) 0%, transparent 38%),
    radial-gradient(circle at 75% 35%, rgba(224, 242, 254, 0.5) 0%, transparent 42%),
    radial-gradient(circle at 48% 80%, rgba(255, 255, 255, 0.45) 0%, transparent 45%);
}
.dna-spray {
  background-image: radial-gradient(rgba(24, 24, 27, 0.22) 1px, transparent 0);
  background-size: 10px 10px;
}
.dna-badge {
  display: inline-block;
  transform: rotate(-3deg);
  border: 1.5px solid #18181b;
  box-shadow: 3px 3px 0 #18181b;
}
@keyframes dnaFloat {
  0%, 100% { transform: translateY(0px) rotate(-1deg); }
  50% { transform: translateY(-10px) rotate(1deg); }
}
.dna-float {
  animation: dnaFloat 5s ease-in-out infinite;
}

ТЕХНИКА:
- Подключай Tailwind CSS, Google Fonts (с кириллицей) и Lucide (lucide.createIcons() в конце body).
- Если прикреплено фото пользователя, встрой <img src="USER_IMAGE_PLACEHOLDER" alt="Фото" class="w-full h-full object-cover rounded-2xl" />. Для остальных — надёжные публичные URL с onerror.

Выводи ТОЛЬКО чистый HTML-код (со <style> и <script>), без markdown-рамок \`\`\` и пояснений.
`.trim();

  const safeCurrentHtml =
    typeof currentHtml === 'string' && currentHtml.length > 0 && currentHtml.length < 12000
      ? currentHtml.replace(/\s{2,}/g, ' ')
      : '';

  const messages = [
    { role: 'system', content: AUTO_STYLE_SYSTEM_PROMPT },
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
