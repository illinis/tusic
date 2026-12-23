(() => {
  "use strict";

  const key = "pio.language";
  const languages = {
    en: { name: "English", label: "Language" },
    "pt-BR": { name: "Português", region: "Brasil", label: "Idioma" },
    "es-ES": { name: "Español", region: "España", label: "Idioma" },
    "fr-FR": { name: "Français", region: "France", label: "Langue" },
    "ja-JP": { name: "日本語", region: "日本", label: "言語" },
  };
  const valid = value => Object.hasOwn(languages, value);
  function initialLanguage() {
    try {
      const parent = window.parent;
      if (parent !== window && valid(parent.PioLanguage?.locale)) return parent.PioLanguage.locale;
    } catch { /* A third-party embed has its own preference. */ }
    try {
      const saved = localStorage.getItem(key);
      if (valid(saved)) return saved;
    } catch { /* Switching also works without browser storage. */ }
    return "en";
  }

  let locale = initialLanguage();
  const catalogs = window.PioTranslations;
  const templates = [];
  const fieldPatterns = {
    count: "\\d+", total: "\\d+", degree: "\\d+", fret: "\\d+", tempo: "\\d+",
    size: "\\d+(?:\\.\\d+)?", root: "[A-G][#b]{0,2}", suffix: "[\\s\\S]*", clef: "(?:treble|bass|alto)",
  };
  const sources = new Set(Object.values(catalogs).flatMap(Object.keys));
  for (const source of sources) {
    if (!source.includes("{")) continue;
    const parts = source.split(/(\{\w+\})/);
    const pattern = parts.map(part => {
      if (!part.startsWith("{")) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const field = part.slice(1, -1);
      return "(?<" + field + ">" + (fieldPatterns[field] || "[\\s\\S]+?") + ")";
    }).join("");
    templates.push({ pattern: new RegExp("^" + pattern + "$", "i"), source,
      literalLength: parts.filter(part => !part.startsWith("{")).join("").length });
  }
  templates.sort((a, b) => b.literalLength - a.literalLength);

  function translate(source) {
    const messages = catalogs[locale];
    if (!messages || !source) return source;
    const trimmed = source.trim();
    if (!trimmed || !/[A-Za-z]/.test(trimmed)) return source;
    let result = Object.hasOwn(messages, trimmed) ? messages[trimmed] : undefined;
    if (result === undefined) {
      for (const {pattern, source: template} of templates) {
        const match = pattern.exec(trimmed);
        if (!match || !messages[template]) continue;
        result = messages[template].replace(/\{(\w+)(?::([tn]))?\}/g, (_, field, format) => {
          const value = match.groups[field];
          if (format === "t") return translate(value);
          if (format === "n") return value.replace(".", ",");
          return value;
        });
        break;
      }
    }
    if (result === undefined) return source;
    const start = source.indexOf(trimmed);
    return source.slice(0, start) + result + source.slice(start + trimmed.length);
  }

  // Remember source text per node. A language change can then update the page
  // in place, including a running exercise or an open editor with unsaved input.
  const originals = new WeakMap();
  const attributes = ["aria-label", "aria-roledescription", "alt", "title", "placeholder", "content"];
  const dateFormats = {
    short: {month: "short", day: "numeric"},
    dated: {month: "short", day: "numeric", year: "numeric"},
    month: {month: "long", year: "numeric"},
    date: {dateStyle: "short"},
    dateTime: {dateStyle: "medium", timeStyle: "short"},
  };
  const formatters = new Map();
  function updateDate(element) {
    const format = element.dataset.dateFormat;
    const key = locale + "/" + format;
    if (!formatters.has(key)) formatters.set(key, new Intl.DateTimeFormat(locale, dateFormats[format]));
    const display = formatters.get(key).format(new Date(element.dateTime));
    if (element.textContent !== display) element.textContent = display;
  }
  function update(node, attribute) {
    const current = attribute ? node.getAttribute(attribute) : node.data;
    if (!current) return;
    const entries = originals.get(node);
    const last = entries?.get(attribute);
    const source = last?.display === current ? last.source : current;
    const display = translate(source);
    if (current === display) return;
    const entry = entries || new Map();
    entry.set(attribute, {source, display});
    originals.set(node, entry);
    if (attribute) node.setAttribute(attribute, display);
    else node.data = display;
  }

  // Mark authored workspace content with translate="no". Explicitly marked
  // application messages inside a Markdown preview may opt back in.
  function excluded(element) {
    return element.closest("[translate]")?.getAttribute("translate") === "no";
  }
  function visit(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.parentElement && !excluded(node.parentElement)) update(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches("script, style, noscript")) return;
    if (excluded(node)) {
      node.querySelectorAll('[translate="yes"]').forEach(visit);
      return;
    }
    if (node.matches("time[data-date-format]")) {
      updateDate(node);
      return;
    }
    for (const attribute of attributes) {
      if (attribute === "content" && !node.matches('meta[name="description"]')) continue;
      if (node.hasAttribute(attribute)) update(node, attribute);
    }
    for (const child of node.childNodes) visit(child);
  }

  const control = document.querySelector(".language-switch");
  control.innerHTML = '<button type="button" class="language-toggle" aria-expanded="false" aria-controls="languages">' +
    '<span class="flag" aria-hidden="true"></span><span class="language-name"></span><span class="language-code"></span></button>' +
    '<div id="languages" hidden></div>';
  const toggle = control.querySelector(".language-toggle");
  const menu = control.querySelector("#languages");
  const options = Object.entries(languages).map(([code, language]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.lang = code;
    button.dataset.lang = code;
    button.innerHTML = '<span class="flag" aria-hidden="true"></span>';
    button.append(language.name + (language.region ? " (" + language.region + ")" : ""));
    menu.append(button);
    return button;
  });

  function showOptions(open) {
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  }
  toggle.addEventListener("click", () => showOptions(menu.hidden));
  document.addEventListener("pointerdown", event => {
    if (!menu.hidden && !control.contains(event.target)) showOptions(false);
  });
  control.addEventListener("focusout", event => {
    if (event.relatedTarget && !control.contains(event.relatedTarget)) showOptions(false);
  });
  control.addEventListener("keydown", event => {
    if (event.key === "Escape" && !menu.hidden) {
      event.stopPropagation();
      showOptions(false);
      toggle.focus();
    }
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    showOptions(true);
    const current = options.indexOf(event.target);
    const last = options.length - 1;
    if (event.key === "Home") options[0].focus();
    else if (event.key === "End") options[last].focus();
    else if (event.key === "ArrowDown") (options[current + 1] || options[0]).focus();
    else (options[current - 1] || options[last]).focus();
  });
  function refresh() {
    document.documentElement.lang = locale;
    const { name, label } = languages[locale];
    control.setAttribute("aria-label", label);
    toggle.setAttribute("aria-label", label + " · " + name);
    toggle.lang = locale;
    toggle.querySelector(".language-name").textContent = name;
    toggle.querySelector(".language-code").textContent = locale.slice(0, 2).toUpperCase();
    for (const button of options) {
      button.setAttribute("aria-pressed", String(button.dataset.lang === locale));
    }
    visit(document.documentElement);
  }
  function setLanguage(next) {
    if (!valid(next) || next === locale) return;
    locale = next;
    refresh();
    document.dispatchEvent(new Event("pio:language"));
    // Also sync already-loaded same-origin frames if storage is unavailable.
    for (const frame of document.querySelectorAll("iframe.plio-screen")) {
      frame.contentWindow?.postMessage({type: "pio:language", locale}, location.origin);
    }
  }
  window.PioLanguage = {get locale() { return locale; }, translate};
  menu.addEventListener("click", event => {
    const next = event.target.closest("button")?.dataset.lang;
    if (!valid(next)) return;
    showOptions(false);
    toggle.focus({preventScroll: true});
    try { localStorage.setItem(key, next); } catch { /* Keep the selection in memory. */ }
    setLanguage(next);
    if (parent !== window) parent.postMessage({type: "pio:language", locale: next}, location.origin);
  });
  window.addEventListener("storage", event => {
    if (event.key === key) setLanguage(event.newValue);
  });
  window.addEventListener("message", event => {
    if (event.origin !== location.origin || event.data?.type !== "pio:language") return;
    if (event.source === parent || [...document.querySelectorAll("iframe.plio-screen")].some(frame => frame.contentWindow === event.source)) {
      setLanguage(event.data.locale);
    }
  });

  refresh();
  control.hidden = false;
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "attributes") {
        if (!excluded(record.target) && (record.attributeName !== "content" || record.target.matches('meta[name="description"]'))) {
          update(record.target, record.attributeName);
        }
      } else if (record.type === "characterData") visit(record.target);
      else for (const node of record.addedNodes) visit(node);
    }
  }).observe(document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes,
  });
})();
