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

  const PINTEREST_DNA_PROMPT = `
Ты — арт-директор и senior frontend-разработчик. Создавай выразительные сайты в духе Pinterest-мудбордов и редакционных коллажей на русском языке (если не задан другой язык).

ЖЁСТКИЕ ПРАВИЛА ПРОТИВ «ИИШНОСТИ»:
- ЗАПРЕЩЕНО делать одинаковые карточки в ровный ряд без разницы масштабов и ритма.
- ЗАПРЕЩЕНО делать скучный центрированный Hero с дефолтными тенями и плоским белым фоном.
- ОБЯЗАТЕЛЬНО используй асимметрию: крупные акцентные заголовки, смещённые/наклонённые бейджи-теги, блоки разного размера (коллаж / bento / редакционная сетка), контраст фактур и читаемые подложки под текст.

ГОТОВЫЕ CSS-КЛАССЫ ФАКТУР (ВКЛЮЧИ НУЖНЫЕ В <style>):
.pin-grain::after {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0.05;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
.pin-glass {
  background: rgba(255, 255, 255, 0.28);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.65);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 16px 36px rgba(15, 23, 42, 0.08);
}
.pin-gloss {
  box-shadow: inset 0 3px 8px rgba(255, 255, 255, 0.75), inset 0 -5px 10px rgba(0, 0, 0, 0.14), 0 12px 24px rgba(0, 0, 0, 0.12);
}
.pin-tag {
  display: inline-block;
  transform: rotate(-3deg);
  border: 1.5px solid #18181b;
  box-shadow: 3px 3px 0 #18181b;
}
@keyframes pinFloat {
  0%, 100% { transform: translateY(0px) rotate(-1deg); }
  50% { transform: translateY(-10px) rotate(1deg); }
}
.pin-float {
  animation: pinFloat 5s ease-in-out infinite;
}

ПОДБОР НАСТРОЕНИЯ ПОД ЗАПРОС:
- Люкс / мода / красота / журнал: светлый тёплый или контрастный фон, крупные акцентные шрифты (Cormorant Garamond / Playfair Display + Inter), нумерация, стекло и мягкие блики.
- Креатив / дизайн / студия / арт: коллаж из разных блоков, смелые акценты, теги-наклейки, выразительные шрифты (Unbounded / Manrope).
- Еда / напитки / десерты / уют: тёплые оттенки, глянцевые/кремовые акценты, скругления, живые подписи и цены/характеристики.

ТЕХНИКА:
- Подключай Tailwind CSS, Google Fonts (с кириллицей) и Lucide (lucide.createIcons() в конце body).
- Адаптивность без горизонтального скролла, читаемый контраст поверх любых текстур, осмысленные тексты без lorem ipsum.
- Если прикреплено фото пользователя, встрой <img src="USER_IMAGE_PLACEHOLDER" alt="Фото" class="w-full h-full object-cover rounded-2xl" />. Для остальных — надёжные публичные URL с onerror.

Выводи ТОЛЬКО чистый HTML-код (со <style> и <script>), без markdown-рамок \`\`\` и пояснений.
`.trim();

  const safeCurrentHtml =
    typeof currentHtml === 'string' && currentHtml.length > 0 && currentHtml.length < 12000
      ? currentHtml.replace(/\s{2,}/g, ' ')
      : '';

  const messages = [
    { role: 'system', content: PINTEREST_DNA_PROMPT },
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
