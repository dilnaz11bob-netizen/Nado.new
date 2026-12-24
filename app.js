async function hydrateAiImages(root = document) {
  const imgs = Array.from(root.querySelectorAll('img[data-ai-prompt]'));

  await Promise.all(
    imgs.map(async (img) => {
      const prompt = img.getAttribute('data-ai-prompt');
      const aspectRatio = img.getAttribute('data-aspect') || '1:1';
      const kind = img.getAttribute('data-kind') || 'auto';
      if (!prompt) return;

      try {
        const res = await fetch('/api/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, aspectRatio, kind })
        });
        const data = await res.json();
        if (res.ok && data.imageUrl) {
          img.src = data.imageUrl;
        }
      } catch (e) {
        console.error('Ошибка загрузки картинки/текстуры:', e);
      }
    })
  );
}

window.generateSite = async function generateSite(promptText, previewContainer, currentHtml = '') {
  if (!promptText || !previewContainer) return;

  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: promptText, currentHtml })
  });

  const data = await res.json();
  if (!res.ok || !data.html) {
    throw new Error(data.error || 'Не удалось сгенерировать страницу');
  }

  previewContainer.innerHTML = data.html;
  await hydrateAiImages(previewContainer);
  return data.html;
};
