function initializeFieldManualBook() {
  const intro = document.querySelector<HTMLElement>("[data-book-intro]");
  const frame = document.querySelector<HTMLIFrameElement>("[data-manual-frame]");
  const skip = document.querySelector<HTMLButtonElement>("[data-book-skip]");
  if (!intro || !frame) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let motionDisabled = false;
  try { motionDisabled = localStorage.getItem("atelier-motion") === "off"; } catch {}
  if (motion.matches || motionDisabled) return;
  intro.hidden = false;
  frame.inert = true;
  frame.setAttribute("aria-hidden", "true");

  let timer = 0;
  let finished = false;
  let fading = false;
  const unlock = (focusReader = false) => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    intro.hidden = true;
    frame.inert = false;
    frame.removeAttribute("aria-hidden");
    motion.removeEventListener("change", onMotion);
    if (focusReader || intro.contains(document.activeElement)) frame.focus();
  };
  const reveal = () => {
    if (finished || fading) return;
    fading = true;
    window.clearTimeout(timer);
    intro.classList.add("is-finished");
    timer = window.setTimeout(() => unlock(), 360);
  };
  const onMotion = (event: MediaQueryListEvent) => {
    if (event.matches) unlock();
  };
  motion.addEventListener("change", onMotion);
  skip?.addEventListener("click", () => unlock(true));
  document.querySelector("[data-motion-toggle]")?.addEventListener("click", () => unlock());
  intro.addEventListener("keydown", (event) => {
    if (event.key === "Escape") unlock(true);
  });
  intro.addEventListener("animationend", (event) => {
    if (event.animationName === "atelier-spread") reveal();
  });
  // A hard fallback ensures a missing animation event can never trap the reader.
  intro.classList.add("is-opening");
  timer = window.setTimeout(reveal, 1850);
}

function initializePage() {
  initializeFieldManualBook();

  const navigation = document.querySelector<HTMLDetailsElement>("[data-mobile-nav]");
  navigation?.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navigation.open) {
      navigation.open = false;
      navigation.querySelector("summary")?.focus();
    }
  });

  navigation?.addEventListener("focusout", (event) => {
    if (event.relatedTarget instanceof Node && !navigation.contains(event.relatedTarget)) {
      navigation.open = false;
    }
  });

  navigation?.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("nav a")) navigation.open = false;
  });
  if (navigation) {
    document.addEventListener("pointerdown", (event) => {
      if (navigation.open && event.target instanceof Node && !navigation.contains(event.target)) {
        navigation.open = false;
      }
    });
  }

  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy-email]")) {
    button.addEventListener("click", async () => {
      const email = button.dataset.copyEmail;
      const status = button.parentElement?.querySelector<HTMLElement>("[data-copy-status]");
      if (!email || !status) return;
      try {
        await navigator.clipboard.writeText(email);
        status.textContent = "Email address copied.";
      } catch {
        status.textContent = "Clipboard access failed. Select the address above to copy it.";
      }
    });
  }

  const search = document.querySelector<HTMLInputElement>("[data-writeup-search]");
  const category = document.querySelector<HTMLSelectElement>("[data-writeup-category]");
  const tag = document.querySelector<HTMLSelectElement>("[data-writeup-tag]");
  const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-writeup-card]"));
  const count = document.querySelector<HTMLElement>("[data-results-count]");
  const empty = document.querySelector<HTMLElement>("[data-no-results]");

  const cardTags = cards.map(card => JSON.parse(card.dataset.tags ?? "[]") as string[]);
  function filterWriteups() {
    const terms = search?.value.toLowerCase().trim().split(/\s+/).filter(Boolean) ?? [];
    let matches = 0;
    for (const [index, card] of cards.entries()) {
      const matchesText = terms.every((term) => card.dataset.search?.includes(term));
      const matchesCategory = !category?.value || card.dataset.category === category.value;
      const matchesTag = !tag?.value || cardTags[index].includes(tag.value);
      card.hidden = !(matchesText && matchesCategory && matchesTag);
      if (!card.hidden) matches += 1;
    }
    if (count) count.textContent = `${matches} ${matches === 1 ? "writeup" : "writeups"}`;
    if (empty) empty.hidden = matches > 0;
  }
  search?.addEventListener("input", filterWriteups);
  category?.addEventListener("change", filterWriteups);
  tag?.addEventListener("change", filterWriteups);
  document.querySelector("[data-reset-filters]")?.addEventListener("click", () => {
    if (search && category && tag) {
      search.value = category.value = tag.value = "";
      filterWriteups();
      search.focus();
    }
  });
  if (search) filterWriteups();

  for (const image of document.querySelectorAll<HTMLImageElement>("[data-external-image]")) {
    function showFallback() {
      image.hidden = true;
      const fallback = image.nextElementSibling as HTMLElement | null;
      if (fallback) fallback.hidden = false;
    }
    image.addEventListener("error", showFallback, { once: true });
    if (image.complete && image.naturalWidth === 0) showFallback();
  }

  const article = document.querySelector<HTMLElement>(".article-prose");
  const progress = document.querySelector<HTMLProgressElement>("[data-reading-progress]");
  if (article) {
    // Only overflow regions need an extra stop in the keyboard tab order.
    const scrolling = article.querySelectorAll<HTMLElement>("pre, table");
    const resize = new ResizeObserver(entries => {
      for (const { target } of entries) {
        if (target.scrollWidth > target.clientWidth) target.setAttribute("tabindex", "0");
        else target.removeAttribute("tabindex");
      }
    });
    scrolling.forEach(element => resize.observe(element));
    for (const checkbox of article.querySelectorAll(".task-list-item > input[disabled]")) {
      const label = checkbox.parentElement?.textContent?.trim();
      if (label) checkbox.setAttribute("aria-label", label);
    }
  }

  if (article && progress) {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const { top, height } = article.getBoundingClientRect();
        progress.value = Math.min(1, Math.max(0, (window.innerHeight - top) / Math.max(1, height)));
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  window.addEventListener("pageshow", () => {
    if (navigation) navigation.open = false;
    if (search) filterWriteups();
  });
}

initializePage();

// Count sections only. Never forward queries, article names or manual searches.
function countSection() {
  const origin = document.querySelector<HTMLMetaElement>('meta[name="page-counter"]')?.content;
  const privacy = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (!origin || location.hostname !== "www.armanmishra.in" || window.top !== window ||
      privacy.globalPrivacyControl || navigator.doNotTrack === "1") return;
  const section = location.pathname.split("/")[1];
  const allowed = ["", "projects", "research", "writeups", "blog", "about", "contact",
    "credentials", "skills", "certifications", "achievements", "github", "resume", "field-manual"];
  if (!allowed.includes(section)) return;
  const url = new URL("/count", origin);
  url.searchParams.set("p", section ? `/${section}/` : "/");
  void fetch(url, { mode: "no-cors", credentials: "omit", referrerPolicy: "no-referrer",
    cache: "no-store" }).catch(() => {});
}

countSection();
