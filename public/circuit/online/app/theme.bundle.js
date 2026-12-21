"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // app/theme-model.ts
  var theme_model_exports = {};
  __export(theme_model_exports, {
    COLORS: () => COLORS,
    DEFAULT: () => DEFAULT,
    THEMES: () => THEMES,
    colors: () => colors,
    fromURL: () => fromURL,
    hex: () => hex,
    isLight: () => isLight,
    onAccent: () => onAccent,
    problems: () => problems,
    read: () => read,
    toURL: () => toURL,
    validTheme: () => validTheme
  });
  var THEMES = [
    ["dark", "Dark"],
    ["light", "Light"],
    ["midnight", "Midnight blue"],
    ["forest", "Forest green"],
    ["sunset", "Sunset orange"],
    ["violet", "Violet"],
    ["carbon", "Carbon and yellow"],
    ["ocean", "Ocean (light)"],
    ["custom", "Custom (your own colours)"]
  ];
  var COLORS = [
    ["bg", "Background", "The page and drawing canvas"],
    ["panel", "Panels", "The header, cards and dialogs"],
    ["ink", "Text", "Headings and normal text"],
    ["muted", "Quiet text", "Labels, hints and inactive tabs"],
    ["line", "Lines", "Borders, dividers and the grid"],
    ["accent", "Accent", "Main buttons, selections and active tabs"]
  ];
  var DEFAULT = {
    bg: "#171b21",
    panel: "#222831",
    ink: "#e8e6e1",
    muted: "#98a0ab",
    line: "#343b47",
    accent: "#e5484d"
  };
  var validTheme = (value) => THEMES.some(([key]) => key === value);
  function hex(value) {
    if (typeof value !== "string") return "";
    const match = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(value.trim());
    if (!match) return "";
    const digits = match[1].toLowerCase();
    return "#" + (digits.length === 3 ? [...digits].map((c) => c + c).join("") : digits);
  }
  function colors(value) {
    return Object.fromEntries(COLORS.map(([key]) => [key, hex(value?.[key]) || DEFAULT[key]]));
  }
  function read(value) {
    if (typeof value === "string") {
      if (validTheme(value)) return { theme: value, customColors: null };
      try {
        value = JSON.parse(value);
      } catch {
        return { theme: "dark", customColors: null };
      }
    }
    if (!value || typeof value !== "object" || Array.isArray(value)) return { theme: "dark", customColors: null };
    return {
      theme: validTheme(value.theme) ? value.theme : "dark",
      customColors: value.customColors && typeof value.customColors === "object" && !Array.isArray(value.customColors) ? colors(value.customColors) : null
    };
  }
  var luminance = (value) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  var ratio = (a, b) => {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  var isLight = (value) => luminance(hex(value) || DEFAULT.panel) > 0.35;
  var onAccent = (value) => ratio(hex(value) || DEFAULT.accent, "#ffffff") >= 3.7 ? "#ffffff" : "#000000";
  function problems(value) {
    const c = colors(value), out = [];
    if (Math.min(ratio(c.ink, c.bg), ratio(c.ink, c.panel)) < 3)
      out.push("Text is too close to the background or panels. Choose more contrasting colours.");
    if (Math.min(ratio(c.muted, c.bg), ratio(c.muted, c.panel)) < 2)
      out.push("Quiet text may be hard to read against the background or panels.");
    if (ratio(c.accent, c.bg) < 2)
      out.push("The accent is close to the background, so selected items may be hard to see.");
    return out;
  }
  function fromURL(url) {
    const theme = url.searchParams.get("sfTheme");
    if (!validTheme(theme)) return null;
    const raw = url.searchParams.get("sfColors");
    if (raw === null) return theme === "custom" ? null : { theme };
    const parts = raw.split(",");
    if (parts.length !== COLORS.length || parts.some((part) => !hex("#" + part)))
      return theme === "custom" ? null : { theme };
    return {
      theme,
      customColors: Object.fromEntries(COLORS.map(([key], i) => [key, hex("#" + parts[i])]))
    };
  }
  function toURL(url, value) {
    const state = read(value);
    url.searchParams.set("sfTheme", state.theme);
    if (state.customColors)
      url.searchParams.set("sfColors", COLORS.map(([key]) => state.customColors[key].slice(1)).join(","));
    else url.searchParams.delete("sfColors");
    return url;
  }

  // app/theme.ts
  (function() {
    "use strict";
    const T = theme_model_exports, root = document.documentElement, key = "slotforge.appearance.v1", legacyKey = "slotforge.theme.v1";
    const fileMode = location.protocol === "file:", packageRoot = new URL("../", document.currentScript.src);
    let state = T.read(null), ready = false, storageOK = true, ui = null;
    try {
      state = T.read(localStorage.getItem(key) || localStorage.getItem(legacyKey));
    } catch {
      storageOK = false;
    }
    if (fileMode) {
      const incoming = T.fromURL(new URL(location.href));
      if (incoming) {
        state = T.read({ ...state, ...incoming });
        save();
      }
    }
    function save() {
      try {
        localStorage.setItem(key, JSON.stringify(state));
        localStorage.setItem(legacyKey, state.theme);
        storageOK = true;
      } catch {
        storageOK = false;
      }
    }
    function updateLinks() {
      if (!fileMode) return;
      document.querySelectorAll("a[href]").forEach((link) => {
        const href = link.getAttribute("href");
        if (!href || href.startsWith("#") || link.hasAttribute("download")) return;
        let url;
        try {
          url = new URL(href, location.href);
        } catch {
          return;
        }
        if (url.protocol === "file:" && url.href.startsWith(packageRoot.href) && /\.html$/i.test(url.pathname))
          link.href = T.toURL(url, state).href;
      });
    }
    function palette(theme) {
      const sample = document.createElement("span");
      sample.dataset.theme = theme;
      sample.hidden = true;
      document.body.append(sample);
      const css = getComputedStyle(sample), result = Object.fromEntries(
        T.COLORS.map(([k]) => [k, T.hex(css.getPropertyValue("--" + k)) || T.DEFAULT[k]])
      );
      sample.remove();
      return result;
    }
    function customStyle(element, colors2) {
      for (const [k] of T.COLORS) element.style.setProperty("--" + k, colors2[k]);
      element.style.setProperty("--on-accent", T.onAccent(colors2.accent));
    }
    function apply(remember = false) {
      root.dataset.theme = state.theme;
      const custom = state.theme === "custom", c = T.colors(state.customColors);
      for (const [k] of T.COLORS) root.style.setProperty("--" + k, custom ? c[k] : "");
      root.style.setProperty("--on-accent", custom ? T.onAccent(c.accent) : "");
      const light = custom ? T.isLight(c.panel) : ["light", "ocean"].includes(state.theme);
      root.dataset.tone = light ? "light" : "dark";
      root.style.colorScheme = light ? "light" : "dark";
      if (remember) {
        save();
        if (fileMode) {
          try {
            history.replaceState(history.state, "", T.toURL(new URL(location.href), state).href);
          } catch {
          }
        }
      }
      if (ready) {
        document.querySelectorAll("[data-theme-choice],[data-pick-theme]").forEach(
          (button) => button.setAttribute(
            "aria-pressed",
            String((button.dataset.themeChoice || button.dataset.pickTheme) === state.theme)
          )
        );
        document.querySelectorAll(".theme-switch").forEach(
          (group) => group.title = "Current theme: " + T.THEMES.find(([k]) => k === state.theme)[1]
        );
        updateUI();
        updateLinks();
      }
    }
    function choose(theme) {
      if (!T.validTheme(theme)) return;
      if (theme === "custom" && !state.customColors)
        state.customColors = palette(state.theme === "custom" ? "dark" : state.theme);
      state.theme = theme;
      apply(true);
    }
    function updateUI() {
      if (!ui) return;
      const c = T.colors(state.customColors);
      customStyle(ui.customTile, c);
      ui.inputs.forEach(({ key: key2, input, output }) => {
        if (document.activeElement !== input) input.value = c[key2];
        output.textContent = c[key2];
      });
      const warnings = state.theme === "custom" ? T.problems(c) : [];
      ui.warning.textContent = warnings.join(" ");
      ui.warning.hidden = !warnings.length;
      ui.status.textContent = storageOK ? "Theme changes are saved automatically in this browser." : "Your theme is applied, but this browser is blocking preference saving.";
      ui.current.textContent = T.THEMES.find(([k]) => k === state.theme)[1];
    }
    function mount() {
      if (!document.getElementById("app-theme-settings")) return;
      const grid = document.getElementById("theme-presets");
      for (const [id, name] of T.THEMES) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "theme-pick";
        button.dataset.pickTheme = id;
        button.dataset.theme = id;
        const swatches = document.createElement("span");
        swatches.className = "theme-swatches";
        swatches.setAttribute("aria-hidden", "true");
        for (let i = 0; i < 4; i++) swatches.append(document.createElement("i"));
        const label = document.createElement("span");
        label.className = "theme-pick-label";
        label.textContent = name;
        button.append(swatches, label);
        button.addEventListener("click", () => choose(id));
        grid.append(button);
      }
      const list = document.getElementById("theme-colors"), inputs = [];
      for (const [key2, name, where] of T.COLORS) {
        const label = document.createElement("label");
        label.className = "theme-color-row";
        const input = document.createElement("input");
        input.type = "color";
        input.dataset.themeColor = key2;
        input.setAttribute("aria-label", name + " colour");
        const text = document.createElement("span"), title = document.createElement("strong"), hint = document.createElement("small"), output = document.createElement("output");
        title.textContent = name;
        hint.textContent = where;
        output.className = "theme-hex";
        text.append(title, hint, output);
        label.append(input, text);
        list.append(label);
        inputs.push({ key: key2, input, output });
        const edit = () => {
          if (!state.customColors) state.customColors = palette(state.theme === "custom" ? "dark" : state.theme);
          state.customColors[key2] = T.hex(input.value) || state.customColors[key2];
          state.theme = "custom";
          apply(true);
        };
        input.addEventListener("input", edit);
        input.addEventListener("change", edit);
      }
      const from = document.getElementById("theme-copy-from");
      for (const [id, name] of T.THEMES.filter(([id2]) => id2 !== "custom")) {
        const option = document.createElement("option");
        option.value = id;
        option.textContent = name;
        from.append(option);
      }
      from.value = state.theme === "custom" ? "dark" : state.theme;
      document.getElementById("theme-copy").addEventListener("click", () => {
        state.customColors = palette(from.value);
        state.theme = "custom";
        apply(true);
      });
      ui = {
        customTile: grid.querySelector('[data-pick-theme="custom"]'),
        inputs,
        warning: document.getElementById("theme-contrast"),
        status: document.getElementById("theme-save-status"),
        current: document.getElementById("theme-current")
      };
    }
    apply();
    document.addEventListener("DOMContentLoaded", () => {
      ready = true;
      mount();
      document.querySelectorAll("[data-theme-choice]").forEach(
        (button) => button.addEventListener("click", () => choose(button.dataset.themeChoice))
      );
      apply();
      document.addEventListener("click", updateLinks, true);
    });
    window.addEventListener("storage", (event) => {
      if (event.key === key) {
        state = T.read(event.newValue);
        apply();
      }
    });
    window.addEventListener("pageshow", () => {
      try {
        const saved = localStorage.getItem(key);
        if (saved) {
          state = T.read(saved);
          apply();
        }
      } catch {
      }
    });
  })();
})();
