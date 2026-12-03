function updateCatalog() {
  const filterGroup = document.querySelector(".filters");
  if (!filterGroup) return;

  const cards = [...document.querySelectorAll("[data-service]")];
  const buttons = [...filterGroup.querySelectorAll("[data-filter]")];
  const status = document.querySelector("[data-filter-status]");

  function setFilter(filter) {
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
    }

    let visibleCount = 0;
    for (const card of cards) {
      const topics = card.dataset.topics.split(" ");
      const visible = filter === "all" || card.dataset.access === filter || topics.includes(filter);
      card.hidden = !visible;
      if (visible) visibleCount++;
    }
    status.textContent = `Показано сервисов: ${visibleCount} из ${cards.length}.`;
  }

  for (const button of buttons) {
    button.addEventListener("click", () => setFilter(button.dataset.filter));
  }

  function showLinkedCard() {
    const linkedCard = cards.find(card => "#" + card.id === location.hash);
    if (!linkedCard?.hidden) return;
    setFilter("all");
    linkedCard.scrollIntoView();
  }

  window.addEventListener("hashchange", showLinkedCard);
  filterGroup.hidden = false;
}

function selectText(source) {
  if (source instanceof HTMLTextAreaElement) {
    source.focus();
    source.select();
    return;
  }
  const range = document.createRange();
  range.selectNodeContents(source);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

async function copyText(source, button) {
  const text = source instanceof HTMLTextAreaElement ? source.value : source.textContent.trim();
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers can still copy selected text, including from a local file.
    selectText(source);
    if (document.execCommand?.("copy")) {
      window.getSelection().removeAllRanges();
      button.focus();
      return true;
    }
    return false;
  }
}

function enableCopyButtons() {
  for (const button of document.querySelectorAll("[data-copy]")) {
    if (button.dataset.copy !== "built-prompt") button.hidden = false;
    button.addEventListener("click", async () => {
      const source = document.getElementById(button.dataset.copy);
      const status = button.parentElement.querySelector(".copy-status");
      const copied = await copyText(source, button);
      status.textContent = copied ? "Скопировано" : "Текст выделен. Нажми Ctrl+C или ⌘C.";
    });
  }
}

const scenarios = {
  study: {
    examples: [
      "Объясни, откуда берутся времена года.",
      "Я учусь в 8-м классе и уже знаю, что Земля вращается вокруг Солнца.",
      "Короткое объяснение, наглядная аналогия и два вопроса для самопроверки."
    ],
    hint: "Объясни ход рассуждений простыми словами. Расшифруй новые термины.",
    service: ["chatgpt", "ChatGPT"]
  },
  write: {
    examples: [
      "Напиши приглашение на школьный книжный обмен.",
      "Приглашение для одноклассников. Дата и место ещё неизвестны.",
      "Дай два варианта по 60–80 слов. Оставь место для даты и адреса."
    ],
    hint: "Сохрани заданный тон и используй только те факты, которые я дал.",
    service: ["chatgpt", "ChatGPT"]
  },
  research: {
    examples: [
      "Найди материалы о переработке батареек.",
      "Я готовлю короткий доклад и хочу понять, что происходит с батарейками после сбора.",
      "Три источника с активными ссылками, датами и кратким объяснением, чем каждый полезен."
    ],
    hint: "Отдавай приоритет первоисточникам. Укажи, какие факты требуют дополнительной проверки.",
    service: ["perplexity", "Perplexity"]
  },
  image: {
    examples: [
      "Создай обложку для школьного клуба чтения.",
      "На переднем плане открытая книга, из неё вылетают бумажные звёзды. Цвета сиреневый и тёмно-синий.",
      "Горизонтальный кадр 16:9. Оставь сверху место для заголовка."
    ],
    hint: "Соблюдай описание композиции и палитры. Оставь изображение без надписей.",
    service: ["gemini", "Gemini"]
  },
  code: {
    examples: [
      "Объясни, почему мой счётчик на JavaScript сбрасывается после обновления страницы.",
      "Это учебная страница без сервера. Я храню число в переменной.",
      "Краткое объяснение, небольшой пример и два шага для проверки в браузере."
    ],
    hint: "Укажи, где менять код и как проверить результат. Если нужен фрагмент кода, попроси его.",
    service: ["codex", "Codex"]
  }
};

function enableWorkshop() {
  const workshop = document.querySelector("[data-workshop]");
  if (!workshop) return;

  const form = workshop.querySelector("form");
  const { scenario, task, context, format } = form.elements;
  const output = document.getElementById("built-prompt");
  const placeholder = workshop.querySelector("[data-prompt-placeholder]");
  const copy = workshop.querySelector("[data-copy]");
  const status = workshop.querySelector(".copy-status");
  const match = workshop.querySelector("[data-match]");
  const matchLink = workshop.querySelector("[data-match-link]");

  function clearOutput() {
    output.hidden = true;
    copy.hidden = true;
    match.hidden = true;
    placeholder.hidden = false;
    status.textContent = "";
  }

  function updateHints() {
    [task.placeholder, context.placeholder, format.placeholder] = scenarios[scenario.value].examples;
  }

  form.addEventListener("input", () => {
    task.setCustomValidity(task.value && !task.value.trim() ? "Опиши задачу словами." : "");
    clearOutput();
  });

  scenario.addEventListener("change", updateHints);
  workshop.querySelector("[data-example]").addEventListener("click", () => {
    [task.value, context.value, format.value] = scenarios[scenario.value].examples;
    task.setCustomValidity("");
    clearOutput();
    task.focus();
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    const settings = scenarios[scenario.value];
    const parts = [`Задача: ${task.value.trim()}`];
    if (context.value.trim()) parts.push(`Контекст: ${context.value.trim()}`);
    if (format.value.trim()) parts.push(`Формат ответа: ${format.value.trim()}`);
    parts.push(settings.hint);

    output.value = parts.join("\n\n");
    output.hidden = false;
    placeholder.hidden = true;
    copy.hidden = false;
    matchLink.href = "index.html#" + settings.service[0];
    matchLink.textContent = settings.service[1];
    match.hidden = false;
    status.textContent = "";
    output.focus();
  });

  updateHints();
  workshop.hidden = false;
}

updateCatalog();
enableCopyButtons();
enableWorkshop();
