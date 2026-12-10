      const SETTINGS_KEY = "launcher_settings_v1";
      const CUSTOM_PRESETS_KEY = "launcher_custom_favicons_v1";

      let erudaInitialized = false;

      function raiseErudaLayer() {
        const container = document.getElementById("eruda");
        if (container) {
          container.style.zIndex = "2147483647";
          container.style.position = "fixed";
        }
      }

      function applyErudaState(enabled) {
        if (!window.eruda) return;
        if (enabled) {
          if (!erudaInitialized) {
            eruda.init();
            erudaInitialized = true;
          } else {
            const container = document.getElementById("eruda");
            if (container) container.style.display = "";
          }
          raiseErudaLayer();
        } else if (erudaInitialized) {
          try {
            eruda.destroy();
            erudaInitialized = false;
          } catch (_) {
            const container = document.getElementById("eruda");
            if (container) container.style.display = "none";
          }
        }
      }

      const AD_HOST_PATTERNS = [
        "googlesyndication.com",
        "googletagmanager.com",
        "google-analytics.com",
        "doubleclick.net",
        "adservice.google.",
        "pagead2.googlesyndication.com",
        "fundingchoicesmessages.google.com",
        "clarity.ms",
        "hotjar.com",
        "sentry.io",
        "amplitude.com",
        "mixpanel.com",
        "taboola.com",
        "outbrain.com",
        "adnxs.com",
        "pubmatic.com",
        "criteo.com",
      ];

      const AD_PATH_PATTERNS = [
        "/pagead/",
        "/adsbygoogle",
        "/gampad/",
        "/prebid",
        "/analytics.js",
        "/gtag/js",
      ];

      function isBlockedAdUrl(rawUrl, fallbackBase) {
        if (!rawUrl || typeof rawUrl !== "string") return false;
        try {
          const parsed = new URL(rawUrl, fallbackBase || window.location.href);
          const host = parsed.hostname.toLowerCase();
          const full = parsed.href.toLowerCase();
          if (
            AD_HOST_PATTERNS.some(
              (p) => host === p || host.endsWith("." + p) || host.includes(p),
            )
          ) {
            return true;
          }
          return AD_PATH_PATTERNS.some((p) => full.includes(p));
        } catch (_) {
          const lower = rawUrl.toLowerCase();
          return AD_PATH_PATTERNS.some((p) => lower.includes(p));
        }
      }

      let adCleanupObserver = null;

      function applyPageAdBlocker(enabled) {
        let styleEl = document.getElementById("launcher-ad-style");
        if (!enabled) {
          if (styleEl) styleEl.remove();
          if (adCleanupObserver) {
            adCleanupObserver.disconnect();
            adCleanupObserver = null;
          }
          return;
        }

        if (!styleEl) {
          styleEl = document.createElement("style");
          styleEl.id = "launcher-ad-style";
          styleEl.textContent = `
            ins.adsbygoogle,
            [id^="google_ads_iframe"],
            [id^="div-gpt-ad"],
            iframe[src*="googlesyndication.com"],
            iframe[src*="doubleclick.net"],
            .ad-banner,
            .ad-container,
            .ads-box,
            .sponsored-ad {
              display: none !important;
              visibility: hidden !important;
            }
          `;
          (document.head || document.documentElement).appendChild(styleEl);
        }

        if (!adCleanupObserver && document.body) {
          adCleanupObserver = new MutationObserver(function () {
            document
              .querySelectorAll(
                "script[src], iframe[src], link[href], img[src]",
              )
              .forEach(function (el) {
                const src = el.src || el.href || "";
                if (isBlockedAdUrl(src, window.location.href)) {
                  el.remove();
                }
              });
          });
          adCleanupObserver.observe(document.body, {
            childList: true,
            subtree: true,
          });
        }
      }

      const HostNativeFetch = window.fetch;
      if (HostNativeFetch) {
        window.fetch = async function (input, init) {
          const rawUrl =
            typeof input === "string" ? input : (input && input.url) || "";
          const settings = loadSettings();
          if (
            settings.adBlock &&
            isBlockedAdUrl(rawUrl, window.location.href)
          ) {
            return new Response("", { status: 204 });
          }
          return HostNativeFetch(input, init);
        };
      }

      function svgDataUrl(svg) {
        return "data:image/svg+xml," + encodeURIComponent(svg);
      }

      const BUILTIN_FAVICON_PRESETS = {
        default: {
          label: "Default Sign-In",
          href: svgDataUrl(
            "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='#1a73e8'/><circle cx='32' cy='24' r='10' fill='#fff'/><path d='M14 52c0-10 8-16 18-16s18 6 18 16' fill='#fff'/></svg>",
          ),
        },
        classroom: {
          label: "Classroom Board",
          href: svgDataUrl(
            "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='12' fill='#137333'/><rect x='10' y='12' width='44' height='32' rx='4' fill='#e6f4ea' stroke='#0f9d58' stroke-width='3'/><circle cx='25' cy='25' r='4' fill='#137333'/><path d='M18 36c0-4 3-6 7-6s7 2 7 6' fill='#137333'/><line x1='36' y1='23' x2='48' y2='23' stroke='#137333' stroke-width='3' stroke-linecap='round'/><line x1='36' y1='31' x2='46' y2='31' stroke='#1373e8' stroke-width='3' stroke-linecap='round'/></svg>",
          ),
        },
        docs: {
          label: "Document Page",
          href: svgDataUrl(
            "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><path d='M14 8h24l12 12v36a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z' fill='#4285f4'/><path d='M38 8v12h12z' fill='#a1c2fa'/><rect x='18' y='28' width='22' height='3.5' rx='1.5' fill='#fff'/><rect x='18' y='36' width='28' height='3.5' rx='1.5' fill='#fff'/><rect x='18' y='44' width='20' height='3.5' rx='1.5' fill='#fff'/></svg>",
          ),
        },
        slides: {
          label: "Presentation Deck",
          href: svgDataUrl(
            "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect x='8' y='12' width='48' height='40' rx='6' fill='#fbbc04'/><rect x='15' y='20' width='34' height='24' rx='2' fill='#fff'/><rect x='20' y='26' width='24' height='12' rx='2' fill='#fef7e0' stroke='#f29900' stroke-width='2'/></svg>",
          ),
        },
        folder: {
          label: "Drive Folder",
          href: svgDataUrl(
            "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><path d='M8 16h18l5 6h25a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V20a4 4 0 0 1 4-4z' fill='#5f6368'/></svg>",
          ),
        },
        blank: {
          label: "Blank / Minimal",
          href: svgDataUrl(
            "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='12' fill='#f8f9fa' stroke='#dadce0' stroke-width='3'/></svg>",
          ),
        },
      };

      // mode options: "old" (Blob + iframe), "direct" (opens URL directly in new tab), "blob" (iframe-free Blob tab)
      const PASSWORD_ROUTES = {
        hcraft: {
          title: "Google Classroom",
          url: "https://cdn.jsdelivr.net/gh/HamCraft-UB/Singlefile@main/assets/games.html",
          baseHref:
            "https://cdn.jsdelivr.net/gh/HamCraft-UB/Singlefile@main/assets/",
          mode: "blob",
        },
        flappy: {
          title: "Google Classroom",
          url: "https://cdn.jsdelivr.net/gh/tristans3030/flappy-bird-godot-html@main/singlefile.html",
          baseHref:
            "https://cdn.jsdelivr.net/gh/tristans3030/flappy-bird-godot-html@main/",
          mode: "old",
          useSrcdoc: true,
        },
        gn: {
          title: "Google Classroom",
          url: "https://prageru-server.s3.amazonaws.com/mathematics.html",
          baseHref: "https://prageru-server.s3.amazonaws.com/",
          mode: "blob",
        },
        list: {
          title: "Google Classroom",
          url: "https://yourworstnightmare1.github.io/proxy-list/",
          baseHref: "https://yourworstnightmare1.github.io/proxy-list/",
          mode: "blob",
        },
        sigma: {
          title: "Google Classroom",
          url: "https://fastly.jsdelivr.net/gh/obamamegagon/linkmaker@main/sigmagames.svg?2",
          baseHref: "https://fastly.jsdelivr.net/gh/obamamegagon/linkmaker@main/",
          mode: "blob",
        },
        seabean: {
          title: "Google Classroom",
          url: "https://cdn.jsdelivr.net/gh/Mr-Calvin-Math-Class/irrational-derivatives-8705@main/INVADDEX.SVG ",
          baseHref: "https://cdn.jsdelivr.net/gh/Mr-Calvin-Math-Class/irrational-derivatives-8705@main/",
          mode: "blob",
        },
        custom: {
          title: "Google Classroom",
          url: "",
          baseHref: "",
          mode: "blob",
          isCustomUrl: true,
        },
        html: {
          title: "Google Classroom",
          mode: "blob",
          isCustomHtml: true,
        },
        // Add HTML-backed passwords here. Escape closing script tags as <\/script>.
        gsingle: {
          title: "Google Classroom",
          mode: "blob",
          url: "https://cdn.jsdelivr.net/gh/tristans3030/random-info-desk-signin@18dd94c723c12a07dfff4db0317d13868bfcfbf2/gsingle.html",
          baseHref: "https://cdn.jsdelivr.net/gh/tristans3030/random-info-desk-signin@18dd94c723c12a07dfff4db0317d13868bfcfbf2/",
        },
      };

      const DEFAULT_SETTINGS = {
        customUrl: "",
        customHtml: "",
        modeOverride: "route",
        titleOverride: "",
        faviconPreset: "default",
        enableEruda: true,
        adBlock: true,
        workerGuard: true,
        wispStub: true,
      };

      const faviconSelect = document.getElementById("opt-favicon");
      const customUrlGroup = document.getElementById("custom-url-group");
      const customUrlInput = document.getElementById("opt-custom-url");
      const customHtmlGroup = document.getElementById("custom-html-group");
      const customHtmlInput = document.getElementById("opt-custom-html");
      const passwordInput = document.getElementById("password");
      const errorMsg = document.getElementById("error-msg");

      function loadCustomPresets() {
        try {
          const parsed = JSON.parse(
            localStorage.getItem(CUSTOM_PRESETS_KEY) || "{}",
          );
          return parsed && typeof parsed === "object" ? parsed : {};
        } catch (_) {
          return {};
        }
      }

      function saveCustomPresets(presets) {
        localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(presets));
      }

      function getAllFaviconPresets() {
        return Object.assign({}, BUILTIN_FAVICON_PRESETS, loadCustomPresets());
      }

      function rebuildFaviconOptions(selectedKey) {
        const allPresets = getAllFaviconPresets();
        faviconSelect.innerHTML = "";
        Object.entries(allPresets).forEach(function ([key, preset]) {
          const option = document.createElement("option");
          option.value = key;
          option.textContent = preset.label;
          faviconSelect.appendChild(option);
        });
        faviconSelect.value = Object.prototype.hasOwnProperty.call(
          allPresets,
          selectedKey,
        )
          ? selectedKey
          : DEFAULT_SETTINGS.faviconPreset;
      }

      function getFaviconPresetEntry(presetKey) {
        const allPresets = getAllFaviconPresets();
        return Object.prototype.hasOwnProperty.call(allPresets, presetKey)
          ? allPresets[presetKey]
          : BUILTIN_FAVICON_PRESETS.default;
      }

      function getFaviconMimeType(href) {
        if (typeof href === "string" && href.startsWith("data:")) {
          const match = href.match(/^data:([^;,]+)/i);
          if (match) return match[1];
        }
        return "image/svg+xml";
      }

      function applyFaviconToDocument(doc, presetKey) {
        const entry = getFaviconPresetEntry(presetKey);
        const href = entry.href;
        let link = doc.querySelector("link[rel~='icon']");
        if (!link) {
          link = doc.createElement("link");
          link.rel = "icon";
          const head = doc.head || doc.documentElement;
          head.appendChild(link);
        }
        link.type = getFaviconMimeType(href);
        link.href = href;

        const preview = document.getElementById("favicon-preview");
        if (preview && doc === document) {
          preview.src = href;
        }
      }

      function loadSettings() {
        try {
          const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
          return Object.assign({}, DEFAULT_SETTINGS, saved);
        } catch (_) {
          return Object.assign({}, DEFAULT_SETTINGS);
        }
      }

      function saveSettings(settings) {
        try {
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
          return true;
        } catch (_) {
          errorMsg.textContent = "Could not save settings. Check browser storage or use less HTML.";
          return false;
        }
      }

      function getCurrentSettingsFromUI() {
        return {
          customUrl: customUrlInput.value.trim(),
          customHtml: customHtmlInput.value,
          modeOverride: document.getElementById("opt-mode").value,
          titleOverride: document.getElementById("opt-title").value.trim(),
          faviconPreset: faviconSelect.value,
          enableEruda: document.getElementById("opt-eruda").checked,
          adBlock: document.getElementById("opt-ad-block").checked,
          workerGuard: document.getElementById("opt-worker-guard").checked,
          wispStub: document.getElementById("opt-wisp-stub").checked,
        };
      }

      function applySettingsToUI(settings) {
        rebuildFaviconOptions(settings.faviconPreset);
        const validPreset = faviconSelect.value;

        customUrlInput.value = settings.customUrl || "";
        customHtmlInput.value = settings.customHtml || "";
        document.getElementById("opt-mode").value = settings.modeOverride;
        document.getElementById("opt-title").value = settings.titleOverride;
        document.getElementById("opt-eruda").checked = Boolean(
          settings.enableEruda,
        );
        document.getElementById("opt-ad-block").checked = Boolean(
          settings.adBlock,
        );
        document.getElementById("opt-worker-guard").checked =
          settings.workerGuard;
        document.getElementById("opt-wisp-stub").checked = settings.wispStub;
        applyFaviconToDocument(document, validPreset);
        applyErudaState(Boolean(settings.enableEruda));
        applyPageAdBlocker(Boolean(settings.adBlock));
        syncCustomFieldsVisibility();
      }

      function syncCustomFieldsVisibility() {
        const pw = passwordInput.value;
        const route = Object.prototype.hasOwnProperty.call(PASSWORD_ROUTES, pw)
          ? PASSWORD_ROUTES[pw]
          : null;
        const isCustomUrl = Boolean(route && route.isCustomUrl);
        const isCustomHtml = Boolean(route && route.isCustomHtml);
        customUrlGroup.classList.toggle("visible", isCustomUrl);
        customHtmlGroup.classList.toggle("visible", isCustomHtml);
        if (isCustomUrl || isCustomHtml) {
          setSettingsPanelOpen(true);
        }
      }

      applySettingsToUI(loadSettings());

      passwordInput.addEventListener("input", syncCustomFieldsVisibility);
      passwordInput.addEventListener("change", syncCustomFieldsVisibility);

      function normalizeTargetUrl(rawUrl) {
        const trimmed = (rawUrl || "").trim();
        if (!trimmed) return "";
        if (/^https?:\/\//i.test(trimmed)) return trimmed;
        return "https://" + trimmed;
      }

      function deriveBaseHref(targetUrl) {
        try {
          const u = new URL(targetUrl);
          const path = u.pathname || "/";
          const dir = path.endsWith("/")
            ? path
            : path.slice(0, path.lastIndexOf("/") + 1) || "/";
          return u.origin + dir;
        } catch (_) {
          return window.location.origin + "/";
        }
      }

      function resolveRouteForPassword(enteredPassword, settings) {
        if (
          !Object.prototype.hasOwnProperty.call(
            PASSWORD_ROUTES,
            enteredPassword,
          )
        ) {
          return null;
        }
        const baseRoute = PASSWORD_ROUTES[enteredPassword];
        if (baseRoute.isCustomHtml) {
          if (!settings.customHtml.trim()) {
            throw new Error("Enter HTML in Settings first");
          }
          return Object.assign({}, baseRoute, { html: settings.customHtml });
        }
        if (!baseRoute.isCustomUrl) {
          return baseRoute;
        }

        const normalizedUrl = normalizeTargetUrl(settings.customUrl);
        if (!normalizedUrl) {
          throw new Error("Enter a site URL in Settings first");
        }

        return Object.assign({}, baseRoute, {
          url: normalizedUrl,
          baseHref: deriveBaseHref(normalizedUrl),
        });
      }

      document
        .getElementById("opt-favicon-file")
        .addEventListener("change", function (e) {
          const input = e.target;
          const file = input.files && input.files[0];
          if (!file) return;

          const reader = new FileReader();
          reader.onload = function () {
            if (typeof reader.result !== "string") return;

            const baseName =
              file.name.replace(/\.[^/.]+$/, "").trim() || "Custom Icon";
            const slug = baseName
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "");
            const presetKey = "custom-" + (slug || Date.now());

            const customPresets = loadCustomPresets();
            customPresets[presetKey] = {
              label: baseName + " (Saved)",
              href: reader.result,
            };

            try {
              saveCustomPresets(customPresets);
            } catch (_) {
              errorMsg.textContent =
                "Icon is too large for browser storage. Try a smaller image.";
              input.value = "";
              return;
            }

            errorMsg.textContent = "";
            const current = getCurrentSettingsFromUI();
            current.faviconPreset = presetKey;
            saveSettings(current);
            applySettingsToUI(current);
            input.value = "";
          };
          reader.readAsDataURL(file);
        });

      const usernameInput = document.getElementById("username");
      const settingsPanel = document.getElementById("settings-panel");

      function setSettingsPanelOpen(open) {
        settingsPanel.classList.toggle("open", open);
      }

      function checkUsernameCommand() {
        if (usernameInput.value.trim().toLowerCase() === "/settings") {
          setSettingsPanelOpen(true);
          errorMsg.textContent = "";
        }
      }

      usernameInput.addEventListener("input", checkUsernameCommand);
      usernameInput.addEventListener("change", checkUsernameCommand);

      document
        .getElementById("close-settings")
        .addEventListener("click", function () {
          setSettingsPanelOpen(false);
        });

      [
        "opt-custom-url",
        "opt-custom-html",
        "opt-mode",
        "opt-title",
        "opt-favicon",
        "opt-eruda",
        "opt-ad-block",
        "opt-worker-guard",
        "opt-wisp-stub",
      ].forEach(function (id) {
        document.getElementById(id).addEventListener("change", function () {
          const current = getCurrentSettingsFromUI();
          applyFaviconToDocument(document, current.faviconPreset);
          applyErudaState(current.enableEruda);
          applyPageAdBlocker(current.adBlock);
          saveSettings(current);
        });
      });

      document
        .getElementById("reset-settings")
        .addEventListener("click", function () {
          try {
            localStorage.removeItem(CUSTOM_PRESETS_KEY);
          } catch (_) {}
          applySettingsToUI(DEFAULT_SETTINGS);
          saveSettings(DEFAULT_SETTINGS);
        });

      function escapeHtmlAttr(str) {
        return String(str).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
      }

      function looksLikeHtml(text) {
        if (typeof text !== "string") return false;
        const head = text.trimStart().slice(0, 256).toLowerCase();
        return (
          head.startsWith("<!doctype html") ||
          head.startsWith("<html") ||
          head.includes("<head") ||
          head.includes("<body")
        );
      }

      async function launchOldBlobIframe(route, effectiveTitle, settings) {
        const doc = document.implementation.createHTMLDocument(
          effectiveTitle || "App",
        );
        applyFaviconToDocument(doc, settings.faviconPreset);
        doc.body.style.margin = "0";
        doc.body.style.background = "#000";

        const frame = doc.createElement("iframe");
        frame.style.width = "100vw";
        frame.style.height = "100vh";
        frame.style.border = "none";

        if (route.useSrcdoc) {
          try {
            const res = await fetch(route.url);
            if (!res.ok) throw new Error("HTTP " + res.status);
            let html = await res.text();
            if (route.baseHref) {
              const baseTag = `<base href="${escapeHtmlAttr(route.baseHref)}">`;
              html = /<head[^>]*>/i.test(html)
                ? html.replace(/<head([^>]*)>/i, `<head$1>${baseTag}`)
                : baseTag + html;
            }
            frame.srcdoc = html;
          } catch (_) {
            frame.src = route.url;
          }
        } else {
          frame.src = route.url;
        }

        doc.body.appendChild(frame);
        const fullHtml = "<!DOCTYPE html>" + doc.documentElement.outerHTML;
        const blob = new Blob([fullHtml], { type: "text/html;charset=utf-8" });
        window.open(URL.createObjectURL(blob), "_blank");
      }

      function launchDirect(route) {
        window.open(route.url, "_blank", "noopener,noreferrer");
      }

      function svgAsHtml(rawText) {
        const svgDocument = new DOMParser().parseFromString(rawText, "image/svg+xml");
        const root = svgDocument.documentElement;
        if (root.localName !== "svg" || root.namespaceURI !== "http://www.w3.org/2000/svg") {
          throw new Error("Invalid SVG document");
        }

        const svgText = JSON.stringify(rawText).replace(/</g, "\\u003c");
        return `<!doctype html>
<html><head><meta charset="UTF-8"><style>html, body { margin: 0; width: 100%; height: 100%; }</style>\x3c/head>
<body><script>
  (async function () {
    const svgDocument = new DOMParser().parseFromString(${svgText}, "image/svg+xml");
    const svg = document.importNode(svgDocument.documentElement, true);
    const scripts = Array.from(svg.querySelectorAll("script"), function (oldScript) {
      const marker = document.createComment("svg-script");
      oldScript.parentNode.replaceChild(marker, oldScript);
      return { oldScript, marker };
    });
    document.body.appendChild(svg);

    for (const { oldScript, marker } of scripts) {
      const script = document.createElement("script");
      for (const attr of oldScript.attributes) {
        script.setAttribute(attr.name, attr.value);
      }
      const src = oldScript.getAttribute("src") || oldScript.getAttribute("href") ||
        oldScript.getAttributeNS("http://www.w3.org/1999/xlink", "href");
      if (src) script.src = src;
      else script.textContent = oldScript.textContent;

      const type = (script.getAttribute("type") || "").trim().toLowerCase();
      const executable = !type || type === "module" ||
        /^(text|application)\\/(java|ecma)script(?:\\s*;|$)/.test(type);
      if (executable && src) {
        script.async = false;
        await new Promise(function (resolve, reject) {
          script.onload = resolve;
          script.onerror = function () {
            reject(new Error("Failed to load SVG script: " + src));
          };
          marker.parentNode.replaceChild(script, marker);
        });
      } else {
        marker.parentNode.replaceChild(script, marker);
      }
    }
  })().catch(function (err) {
    console.error("Failed to run SVG scripts:", err);
  });
${"</" + "script>"}\x3c/body>\x3c/html>`;
      }

      // Builds an iframe-free HTML Blob with metadata, base href, runtime guards, and Eruda
function buildIframeFreeBlob(rawText, route, effectiveTitle, settings) {
  // Start with fetched source text
  let content = route.url && new URL(route.url).pathname.toLowerCase().endsWith(".svg")
    ? svgAsHtml(rawText)
    : rawText;

  // Resolve active favicon preset entry
  const faviconEntry = getFaviconPresetEntry(settings.faviconPreset);
  // Extract icon URL/data URI
  const faviconHref = faviconEntry.href;
  // Resolve icon MIME type
  const faviconMime = getFaviconMimeType(faviconHref);
  // Construct icon <link> tag
  const iconTag = `<link rel="icon" type="${escapeHtmlAttr(faviconMime)}" href="${escapeHtmlAttr(faviconHref)}">`;
  // Replace existing icon link if present
  if (/<link[^>]*rel=["'][^"']*icon[^"']*["'][^>]*>/i.test(content)) {
    // Swap existing icon link tag
    content = content.replace(
      /<link[^>]*rel=["'][^"']*icon[^"']*["'][^>]*>/i,
      iconTag,
    );
  // Otherwise insert inside <head>
  } else if (/<head[^>]*>/i.test(content)) {
    // Inject icon link right after opening <head>
    content = content.replace(/<head([^>]*)>/i, `<head$1>${iconTag}`);
  // Fallback if document lacks <head>
  } else {
    // Prepend icon link to content
    content = iconTag + content;
  }

  // Apply title override if provided
  if (effectiveTitle) {
    // Build <title> element string
    const titleTag = `<title>${escapeHtmlAttr(effectiveTitle)}</title>`;
    // Replace existing <title> tag if present
    if (/<title[^>]*>.*?<\/title>/is.test(content)) {
      // Replace title tag content
      content = content.replace(/<title[^>]*>.*?<\/title>/is, titleTag);
    // Inject <title> inside <head> if missing
    } else if (/<head[^>]*>/i.test(content)) {
      // Insert title tag after <head>
      content = content.replace(/<head([^>]*)>/i, `<head$1>${titleTag}`);
    }
  }

  // Inject <base href> if a base URL is configured
  if (route.baseHref) {
    // Build <base> tag string
    const baseTag = `<base href="${escapeHtmlAttr(route.baseHref)}">`;
    // Insert inside <head> if present
    if (/<head[^>]*>/i.test(content)) {
      // Inject base tag after <head>
      content = content.replace(/<head([^>]*)>/i, `<head$1>${baseTag}`);
    // Prepend if no <head> tag exists
    } else {
      // Prepend base tag
      content = baseTag + content;
    }
  }

  // Fallback base URL used by runtime guards inside the blob page
  const fallbackBase = escapeHtmlAttr(
    route.baseHref || window.location.origin + "/",
  );
  // Boolean flags injected into blob runtime script
  const enableEruda = Boolean(settings.enableEruda);
  // Ad blocker flag
  const enableAdBlock = Boolean(settings.adBlock);
  // URL & SharedWorker guard flag
  const enableWorkerGuard = Boolean(settings.workerGuard);
  // Wisp WebSocket stub flag
  const enableWispStub = Boolean(settings.wispStub);
  // JSON-encoded locked title, favicon URL, and favicon MIME type
  const lockedTitleJson = JSON.stringify(effectiveTitle || "");
  const lockedFaviconHrefJson = JSON.stringify(faviconHref || "");
  const lockedFaviconMimeJson = JSON.stringify(faviconMime || "image/svg+xml");
  // JSON-encoded ad host patterns
  const adHostsJson = JSON.stringify(AD_HOST_PATTERNS);
  // JSON-encoded ad path patterns
  const adPathsJson = JSON.stringify(AD_PATH_PATTERNS);
  // Split closing script tag string so template literal does not break HTML parsing
  const endScriptTag = "</" + "script>";

  // Self-executing runtime guard script injected into the blob document
  const runtimeGuard = `<script>
  // Isolate runtime guard variables inside an IIFE
  (function () {
    // Base URL fallback inside blob document
    const FALLBACK_BASE = "${fallbackBase}";
    // Toggle for post-load Eruda injection
    const ENABLE_ERUDA = ${enableEruda};
    // Toggle for ad/tracker blocking inside blob document
    const ENABLE_AD_BLOCK = ${enableAdBlock};
    // Toggle for URL and SharedWorker guards
    const ENABLE_WORKER_GUARD = ${enableWorkerGuard};
    // Toggle for ws://wisp stubbing
    const ENABLE_WISP_STUB = ${enableWispStub};
    // Locked tab title and favicon values
    const LOCKED_TITLE = ${lockedTitleJson};
    const LOCKED_FAVICON_HREF = ${lockedFaviconHrefJson};
    const LOCKED_FAVICON_MIME = ${lockedFaviconMimeJson};
    // Blocked ad hostnames
    const AD_HOSTS = ${adHostsJson};
    // Blocked ad URL paths
    const AD_PATHS = ${adPathsJson};
    // Save reference to native window.URL constructor
    const NativeURL = window.URL;

    // Keeps document.title and <title> synced to LOCKED_TITLE
    function enforceTitleLock() {
      if (!LOCKED_TITLE) return;
      if (document.title !== LOCKED_TITLE) {
        document.title = LOCKED_TITLE;
      }
      const titleEl = document.querySelector("title");
      if (titleEl && titleEl.textContent !== LOCKED_TITLE) {
        titleEl.textContent = LOCKED_TITLE;
      }
    }

    // Checks whether an element is an icon <link> tag
    function isIconLink(el) {
      if (!el || el.tagName !== "LINK") return false;
      const rel = (el.getAttribute("rel") || "").toLowerCase();
      return rel.split(/\\s+/).includes("icon");
    }

    // Enforces LOCKED_FAVICON_HREF and removes extra icon <link> elements
    function enforceFaviconLock() {
      if (!LOCKED_FAVICON_HREF) return;
      const head = document.head || document.documentElement;
      if (!head) return;

      const icons = Array.from(document.querySelectorAll("link")).filter(isIconLink);
      let primary = icons[0];

      if (!primary) {
        primary = document.createElement("link");
        primary.setAttribute("rel", "icon");
        head.appendChild(primary);
      }

      if (LOCKED_FAVICON_MIME && primary.getAttribute("type") !== LOCKED_FAVICON_MIME) {
        primary.setAttribute("type", LOCKED_FAVICON_MIME);
      }
      if (primary.getAttribute("href") !== LOCKED_FAVICON_HREF) {
        primary.setAttribute("href", LOCKED_FAVICON_HREF);
      }

      for (let i = 1; i < icons.length; i++) {
        icons[i].remove();
      }
    }

    // Lock document title against script changes and DOM mutations
    if (LOCKED_TITLE) {
      enforceTitleLock();
      try {
        Object.defineProperty(document, "title", {
          configurable: true,
          get() {
            return LOCKED_TITLE;
          },
          set(_) {
            enforceTitleLock();
          }
        });
      } catch (_) {}

      const titleTarget = document.querySelector("title") || document.head || document.documentElement;
      if (titleTarget) {
        new MutationObserver(enforceTitleLock).observe(titleTarget, {
          childList: true,
          characterData: true,
          subtree: true
        });
      }
    }

    // Lock favicon <link> elements against edits, additions, or removals
    if (LOCKED_FAVICON_HREF) {
      enforceFaviconLock();
      const iconObserverTarget = document.head || document.documentElement;
      if (iconObserverTarget) {
        new MutationObserver(function (mutations) {
          for (const m of mutations) {
            if (m.type === "attributes" && isIconLink(m.target)) {
              enforceFaviconLock();
              return;
            }
            if (m.type === "childList") {
              const touchedIcon =
                Array.from(m.addedNodes).some(isIconLink) ||
                Array.from(m.removedNodes).some(isIconLink);
              if (touchedIcon) {
                enforceFaviconLock();
                return;
              }
            }
          }
        }).observe(iconObserverTarget, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["href", "rel", "type"]
        });
      }
    }

    // Detects HTML markup in fetched response text
    function isHtmlPayload(text) {
      // Reject non-string payloads
      if (typeof text !== "string") return false;
      // Check leading 256 characters lowercased
      const head = text.trimStart().slice(0, 256).toLowerCase();
      // Return true for HTML doctype or structural tags
      return (
        head.startsWith("<!doctype html") ||
        head.startsWith("<html") ||
        head.includes("<head") ||
        head.includes("<body")
      );
    }

    // Resolves a URL safely without throwing Invalid URL on blob/empty bases
    function safeResolveUrl(input, base) {
      // Return fallback base for blank/non-string inputs
      if (typeof input !== "string" || !input.trim()) {
        // Fallback base URL
        return FALLBACK_BASE;
      }
      try {
        // Attempt standard URL resolution
        return new NativeURL(input, base || FALLBACK_BASE).href;
      // Retry against FALLBACK_BASE if provided base fails
      } catch (_) {
        try {
          // Resolve against FALLBACK_BASE
          return new NativeURL(input, FALLBACK_BASE).href;
        // Return fallback base if all attempts fail
        } catch (__) {
          // Fallback base URL
          return FALLBACK_BASE;
        }
      }
    }

    // Checks if a URL inside the blob page matches ad/tracker patterns
    function isAdUrl(rawUrl) {
      // Skip if ad block disabled or URL invalid
      if (!ENABLE_AD_BLOCK || !rawUrl || typeof rawUrl !== "string") {
        // Not blocked
        return false;
      }
      try {
        // Parse URL using native URL constructor
        const parsed = NativeURL ? new NativeURL(rawUrl, FALLBACK_BASE) : new URL(rawUrl, FALLBACK_BASE);
        // Extract lowercase hostname
        const host = parsed.hostname.toLowerCase();
        // Extract lowercase full URL
        const full = parsed.href.toLowerCase();
        // Match host against ad host patterns
        if (AD_HOSTS.some((p) => host === p || host.endsWith("." + p) || host.includes(p))) {
          // Blocked ad host
          return true;
        }
        // Match full URL against ad path patterns
        return AD_PATHS.some((p) => full.includes(p));
      // Fallback substring check on parse error
      } catch (_) {
        // Lowercase raw string
        const lower = rawUrl.toLowerCase();
        // Match against ad paths
        return AD_PATHS.some((p) => lower.includes(p));
      }
    }

    // Inject CSS hiding rules and DOM mutation ad cleanup inside blob page
    if (ENABLE_AD_BLOCK) {
      // Create style element for ad selectors
      const styleEl = document.createElement("style");
      // Hide common ad slots and iframes
      styleEl.textContent = \`
        ins.adsbygoogle,
        [id^="google_ads_iframe"],
        [id^="div-gpt-ad"],
        iframe[src*="googlesyndication.com"],
        iframe[src*="doubleclick.net"],
        .ad-banner,
        .ad-container,
        .ads-box,
        .sponsored-ad {
          display: none !important;
          visibility: hidden !important;
        }
      \`;
      // Append stylesheet to head or document root
      (document.head || document.documentElement).appendChild(styleEl);

      // Watch for dynamically inserted ad nodes
      const observer = new MutationObserver(function () {
        // Scan elements with src or href attributes
        document.querySelectorAll("script[src], iframe[src], link[href], img[src]").forEach(function (el) {
          // Read target URL attribute
          const src = el.src || el.href || "";
          // Remove element if blocked
          if (isAdUrl(src)) {
            // Remove ad node
            el.remove();
          }
        });
      });
      // Observe entire documentElement subtree
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    // Wrap window.URL to handle empty strings and blob: base URLs safely
    if (ENABLE_WORKER_GUARD && NativeURL) {
      // Replacement URL constructor
      const PatchedURL = function (url, base) {
        // Handle blank string URLs by returning FALLBACK_BASE
        if (typeof url === "string" && !url.trim()) {
          // Construct URL from fallback base
          return new NativeURL(FALLBACK_BASE);
        }
        try {
          // Pass base only when explicitly provided
          return base !== undefined
            ? new NativeURL(url, base)
            : new NativeURL(url);
        // Recover from invalid base (such as blob: origin) using FALLBACK_BASE
        } catch (_) {
          // Replace blob: base with FALLBACK_BASE
          const effectiveBase = typeof base === "string" && base.startsWith("blob:")
            ? FALLBACK_BASE
            : (base || FALLBACK_BASE);
          try {
            // Retry with effectiveBase
            return new NativeURL(url, effectiveBase);
          // Final fallback if still invalid
          } catch (__) {
            // Return fallback base URL
            return new NativeURL(FALLBACK_BASE);
          }
        }
      };
      // Preserve prototype chain
      PatchedURL.prototype = NativeURL.prototype;
      // Forward static createObjectURL method
      PatchedURL.createObjectURL = NativeURL.createObjectURL.bind(NativeURL);
      // Forward static revokeObjectURL method
      PatchedURL.revokeObjectURL = NativeURL.revokeObjectURL.bind(NativeURL);
      // Forward static canParse method if supported
      if (NativeURL.canParse) {
        // Bind canParse to NativeURL
        PatchedURL.canParse = NativeURL.canParse.bind(NativeURL);
      }
      // Install patched URL constructor
      window.URL = PatchedURL;
    }

    // Save native fetch inside blob context
    const NativeFetch = window.fetch;
    // Wrap fetch to block ad URLs and normalize text/html on jsDelivr HTML payloads
    if (NativeFetch) {
      // Override window.fetch in blob context
      window.fetch = async function (input, init) {
        // Extract target URL string
        const targetUrl = typeof input === "string" ? input : (input && input.url) || "";
        // Block ad requests with 204 response
        if (isAdUrl(targetUrl)) {
          // Return empty 204 response
          return new Response("", { status: 204 });
        }
        // Perform underlying fetch
        const res = await NativeFetch(input, init);
        // Normalize Content-Type for HTML served from jsDelivr
        if (targetUrl.includes("cdn.jsdelivr.net")) {
          // Read existing content-type header
          const ct = (res.headers.get("content-type") || "").toLowerCase();
          // Check if not already marked text/html
          if (!ct.includes("text/html")) {
            // Clone response so body can be inspected as text
            const cloned = res.clone();
            // Read response body text
            const bodyText = await cloned.text();
            // Verify URL ends in .html or body looks like HTML
            if (
              targetUrl.endsWith(".html") ||
              targetUrl.includes(".html?") ||
              isHtmlPayload(bodyText)
            ) {
              // Copy response headers and set text/html
              const headers = new Headers(res.headers);
              // Set HTML content type header
              headers.set("Content-Type", "text/html; charset=utf-8");
              // Return new Response with corrected Content-Type
              return new Response(bodyText, {
                // Preserve status code
                status: res.status,
                // Preserve status text
                statusText: res.statusText,
                // Use updated headers
                headers
              });
            }
          }
        }
        // Return original response otherwise
        return res;
      };
    }

    // Save native WebSocket constructor
    const NativeWebSocket = window.WebSocket;
    // Stub ws://wisp and wss://wisp connections so apps don't error out
    if (ENABLE_WISP_STUB && NativeWebSocket) {
      // Replacement WebSocket constructor
      window.WebSocket = function (url, protocols) {
        // Convert URL argument to string
        const strUrl = typeof url === "string" ? url : "";
        // Match wisp WebSocket URLs
        if (
          strUrl === "ws://wisp" ||
          strUrl.startsWith("ws://wisp/") ||
          strUrl === "wss://wisp" ||
          strUrl.startsWith("wss://wisp/")
        ) {
          // Build closed WebSocket stub object
          const stub = {
            // Store requested URL
            url: strUrl,
            // Mark state as CLOSED (3)
            readyState: 3,
            // Zero buffered bytes
            bufferedAmount: 0,
            // Empty extensions string
            extensions: "",
            // Empty subprotocol string
            protocol: "",
            // Default binaryType
            binaryType: "blob",
            // Event handler placeholders
            onopen: null,
            // Message handler placeholder
            onmessage: null,
            // Error handler placeholder
            onerror: null,
            // Close handler placeholder
            onclose: null,
            // No-op send method
            send() {},
            // No-op close method
            close() {},
            // No-op event listener methods
            addEventListener() {},
            // No-op removeEventListener
            removeEventListener() {},
            // No-op dispatchEvent
            dispatchEvent() { return false; }
          };
          // Fire onclose asynchronously on next tick if defined
          setTimeout(() => {
            // Invoke close callback if assigned
            if (typeof stub.onclose === "function") {
              // Pass close event details
              stub.onclose({ code: 1006, reason: "Wisp stubbed in blob mode", wasClean: false });
            }
          }, 0);
          // Return stub instance
          return stub;
        }
        // Delegate normal WebSocket connections to native WebSocket
        return protocols !== undefined
          ? new NativeWebSocket(url, protocols)
          : new NativeWebSocket(url);
      };
      // Preserve prototype
      window.WebSocket.prototype = NativeWebSocket.prototype;
      // Expose standard WebSocket readyState constants
      window.WebSocket.CONNECTING = 0;
      // OPEN constant
      window.WebSocket.OPEN = 1;
      // CLOSING constant
      window.WebSocket.CLOSING = 2;
      // CLOSED constant
      window.WebSocket.CLOSED = 3;
    }

    // Save native SharedWorker constructor
    const NativeSharedWorker = window.SharedWorker;
    // Guard cross-origin SharedWorker creation inside blob pages
    if (ENABLE_WORKER_GUARD && NativeSharedWorker) {
      // Creates a no-op SharedWorker stub with a message port
      function createStubWorker() {
        // Return stub object matching SharedWorker interface
        return {
          // Stub MessagePort interface
          port: {
            // No-op postMessage
            postMessage() {},
            // No-op start
            start() {},
            // No-op close
            close() {},
            // No-op addEventListener
            addEventListener() {},
            // No-op removeEventListener
            removeEventListener() {},
            // Placeholder onmessage handler
            onmessage: null
          },
          // Placeholder onerror handler
          onerror: null,
          // No-op worker event listeners
          addEventListener() {},
          // No-op removeEventListener
          removeEventListener() {}
        };
      }

      // Replacement SharedWorker constructor
      window.SharedWorker = function (scriptURL, options) {
        // Resolve worker script URL against document.baseURI
        const resolvedUrl = safeResolveUrl(scriptURL, document.baseURI);
        // Variable for parsed URL
        let parsed;
        try {
          // Parse resolved worker URL
          parsed = new NativeURL(resolvedUrl);
        // Return stub worker on invalid URL
        } catch (_) {
          // Fallback to stub worker
          return createStubWorker();
        }

        // Cross-origin worker scripts cannot be loaded directly from a blob: origin
        if (parsed.origin !== window.location.origin && parsed.protocol !== "blob:") {
          try {
            // Synchronously fetch worker script text via XHR
            const xhr = new XMLHttpRequest();
            // Open synchronous GET request
            xhr.open("GET", resolvedUrl, false);
            // Send request
            xhr.send(null);
            // Wrap script text in a JS Blob if request succeeded
            if (xhr.status >= 200 && xhr.status < 300) {
              // Create JavaScript Blob from fetched worker code
              const workerBlob = new Blob([xhr.responseText], { type: "application/javascript" });
              // Instantiate SharedWorker from same-origin blob URL
              return new NativeSharedWorker(NativeURL.createObjectURL(workerBlob), options);
            }
          // Ignore XHR errors and fall back to stub
          } catch (_) {}

          // Return stub worker when cross-origin worker cannot be wrapped
          return createStubWorker();
        }

        try {
          // Instantiate same-origin or blob: SharedWorker normally
          return new NativeSharedWorker(resolvedUrl, options);
        // Fallback to stub if instantiation throws
        } catch (_) {
          // Return stub worker
          return createStubWorker();
        }
      };
      // Preserve SharedWorker prototype
      window.SharedWorker.prototype = NativeSharedWorker.prototype;
    }

    // Post-load Eruda DevTools loader and layer pinner for blob pages
    if (ENABLE_ERUDA) {
      let erudaContainer = null;

      // Pins the #eruda element to the top z-index layer
      function bringErudaToFront() {
        // Find Eruda container element
        const el = document.getElementById("eruda");
        // Apply fixed positioning and top z-index
        if (el) {
          // Pin position fixed
          el.style.position = "fixed";
          // Set maximum z-index
          el.style.zIndex = "2147483647";
        }
      }

      // Initializes window.eruda if loaded and pins its container on top
      function initAndPinEruda() {
        // Abort if eruda global is not yet available
        if (!window.eruda) return;
        // Initialize Eruda in its own container
        if (!document.getElementById("eruda")) {
          try {
            window.eruda.init();
          } catch (err) {
            console.error("Failed to initialize Eruda:", err);
          }
        }
        erudaContainer = document.getElementById("eruda");
        // Keep Eruda above page content
        bringErudaToFront();
      }

      // Ensures Eruda script is appended and initialized once available
      function ensureErudaScript() {
        // Wait until document.body exists
        if (!document.body) return;
        // If window.eruda is already loaded, initialize and pin it
        if (window.eruda) {
          // Init and pin Eruda
          initAndPinEruda();
          // Done
          return;
        }
        // Avoid appending duplicate loader script tags
        if (document.getElementById("blob-eruda-script")) return;
        // Create script element pointing to Eruda bundle
        const script = document.createElement("script");
        // Set unique script ID
        script.id = "blob-eruda-script";
        // Set Eruda script URL
        script.src = "https://cdn.jsdelivr.net/npm/eruda";
        // Initialize and pin Eruda once script finishes loading
        script.onload = function () {
          // Init and pin Eruda
          initAndPinEruda();
        };
        script.onerror = function () {
          console.error("Failed to load Eruda from " + script.src);
        };
        // Append script tag to document body
        document.body.appendChild(script);
      }

      // Restore Eruda if the page replaces its contents after loading
      function runPostLoadErudaChecks() {
        ensureErudaScript();
        new MutationObserver(function () {
          if (!document.body) return;
          if (erudaContainer && !erudaContainer.isConnected) {
            document.body.appendChild(erudaContainer);
            bringErudaToFront();
          } else if (!window.eruda && !document.getElementById("blob-eruda-script")) {
            ensureErudaScript();
          }
        }).observe(document, { childList: true, subtree: true });

        [500, 1500, 3000].forEach(function (delay) {
          setTimeout(ensureErudaScript, delay);
        });
      }

      // Trigger post-load checks immediately if already complete, else wait for load
      if (document.readyState === "complete") {
        // Run checks now
        runPostLoadErudaChecks();
      // Otherwise wait for window load event
      } else {
        // Attach one-time load listener
        window.addEventListener("load", runPostLoadErudaChecks, { once: true });
      }
    }
  })();
// Close runtimeGuard <script> tag cleanly
${endScriptTag}`;

  // Inject runtimeGuard right after opening <body> tag if present
  if (/<body[^>]*>/i.test(content)) {
    // Insert runtimeGuard after <body> attributes
    content = content.replace(
      /<body([^>]*)>/i,
      `<body$1>${runtimeGuard}`,
    );
  // Otherwise prepend runtimeGuard to the document
  } else {
    // Prepend runtimeGuard
    content = runtimeGuard + content;
  }

  // Determine MIME type for the Blob
  const mimeType =
    looksLikeHtml(content) || /\.html?(\?|#|$)/i.test(route.url || "")
      ? "text/html"
      : "text/html";

  // Return new HTML Blob with UTF-8 charset
  return new Blob([content], { type: `${mimeType};charset=utf-8` });
}

      async function launchBlobDirect(route, effectiveTitle, settings) {
        let content = route.html;
        if (typeof content !== "string") {
          const res = await fetch(route.url);
          if (!res.ok) throw new Error("HTTP " + res.status);
          content = await res.text();
        }
        const blob = buildIframeFreeBlob(content, route, effectiveTitle, settings);
        const blobUrl = URL.createObjectURL(blob);
        if (!window.open(blobUrl, "_blank")) {
          URL.revokeObjectURL(blobUrl);
          throw new Error("Could not open blob tab; check your popup blocker");
        }
      }

      async function launchRoute(route, settings) {
        if (typeof route.html === "string") {
          await launchBlobDirect(route, settings.titleOverride || route.title, settings);
          return;
        }
        const mode =
          settings.modeOverride && settings.modeOverride !== "route"
            ? settings.modeOverride
            : route.mode;
        const effectiveTitle = settings.titleOverride || route.title;

        switch (mode) {
          case "old":
            await launchOldBlobIframe(route, effectiveTitle, settings);
            break;
          case "direct":
            launchDirect(route);
            break;
          case "blob":
          default:
            await launchBlobDirect(route, effectiveTitle, settings);
            break;
        }
      }

      async function attemptLaunch() {
        const enteredPassword = passwordInput.value;
        const btn = document.getElementById("btn");
        const openBtn = document.getElementById("open-btn");

        const settings = getCurrentSettingsFromUI();
        if (!saveSettings(settings)) return;

        let route;
        try {
          route = resolveRouteForPassword(enteredPassword, settings);
        } catch (err) {
          setSettingsPanelOpen(true);
          syncCustomFieldsVisibility();
          errorMsg.textContent = err.message + ".";
          return;
        }

        if (!route) {
          errorMsg.textContent = "Incorrect password. Please try again.";
          return;
        }

        errorMsg.textContent = "";
        btn.disabled = true;
        openBtn.disabled = true;
        btn.textContent = "Loading...";
        openBtn.textContent = "Opening...";

        try {
          await launchRoute(route, settings);
        } catch (err) {
          errorMsg.textContent = "Failed to load (" + err.message + ").";
        } finally {
          btn.disabled = false;
          openBtn.disabled = false;
          btn.textContent = "Sign in";
          openBtn.textContent = "Open";
        }
      }

      document
        .getElementById("open-btn")
        .addEventListener("click", attemptLaunch);

      document
        .getElementById("login-form")
        .addEventListener("submit", async function (e) {
          e.preventDefault();
          await attemptLaunch();
        });

