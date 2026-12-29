/**
 * Comportement de l’application installée : navigation immédiate, transitions
 * et panneaux. Le site ouvert dans un navigateur n’est pas concerné.
 */
import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from 'astro:transitions/client';
import { isAppLayout } from './lib/app-layout';

const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* --- Pages en mémoire --------------------------------------------------- */

// Gardées pour la session seulement : pas de page périmée après une mise à jour du site.
const PAGE_LIFETIME = 10 * 60 * 1000;
const PAGE_LIMIT = 30;
const pages = new Map<string, { html: Promise<string | null>; time: number }>();

function loadPage(url: URL, priority: RequestPriority = 'high'): Promise<string | null> {
  const known = pages.get(url.pathname);
  if (known && Date.now() - known.time < PAGE_LIFETIME) return known.html;

  const html = fetch(url.pathname, { priority })
    .then(async (response) => {
      const type = response.headers.get('content-type') ?? '';
      if (!response.ok || response.redirected || !type.includes('text/html')) return null;
      const text = await response.text();
      // La page « hors connexion » n’a pas cette balise : on ne la garde pas.
      return text.includes('astro-view-transitions-enabled') ? text : null;
    })
    .catch(() => null);

  pages.delete(url.pathname);
  pages.set(url.pathname, { html, time: Date.now() });
  if (pages.size > PAGE_LIMIT) pages.delete(pages.keys().next().value!);
  html.then((text) => {
    if (text === null) pages.delete(url.pathname);
  });
  return html;
}

function pageLink(target: EventTarget | null): HTMLAnchorElement | undefined {
  const link = target instanceof Element ? target.closest('a') : null;
  if (!link || link.origin !== location.origin || link.target === '_blank') return undefined;
  if (link.pathname === location.pathname || /\.[a-z0-9]+$/i.test(link.pathname)) return undefined;
  return link;
}

/** Attend les styles propres à la nouvelle page, pour ne pas l’afficher sans mise en forme. */
function preloadStyles(page: Document) {
  const pending = [...page.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')]
    .map((link) => link.getAttribute('href') ?? '')
    .filter((href) => href && !document.head.querySelector(`link[href="${CSS.escape(href)}"]`))
    .map(
      (href) =>
        new Promise<void>((resolve) => {
          const preload = document.createElement('link');
          preload.rel = 'preload';
          preload.as = 'style';
          preload.href = href;
          preload.onload = preload.onerror = () => resolve();
          document.head.append(preload);
        }),
    );
  return Promise.all(pending);
}

// Le doigt posé suffit à lancer le chargement. Cet écouteur active aussi :active sur iOS.
document.addEventListener(
  'touchstart',
  (event) => {
    const link = pageLink(event.target);
    if (link && isAppLayout()) loadPage(new URL(link.href));
  },
  { passive: true },
);

function loadTabs() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (!isAppLayout() || connection?.saveData) return;
  document.querySelectorAll<HTMLAnchorElement>('[data-app-tab]').forEach((tab) => {
    if (pageLink(tab)) loadPage(new URL(tab.href), 'low');
  });
}
window.addEventListener('load', () => window.setTimeout(loadTabs, 1500));

/* --- Transitions entre pages --------------------------------------------- */

type AppTransition = 'tab' | 'push' | 'back' | 'none';
let nextTransition: AppTransition = 'push';
let backPressed = false;
let sheetClosing: Promise<void> | undefined; // La page ne change qu’une fois le panneau rangé.
let loadingTimer = 0;

/**
 * Après le geste de retour, iOS a déjà affiché la page précédente. La capture
 * faite par startViewTransition remontrerait un instant celle qu’on quitte :
 * pour cette navigation, Astro échange donc les pages tout de suite.
 */
function swapWithoutCapture() {
  document.startViewTransition = ((update: () => Promise<void>) => {
    restoreCapture();
    const done = Promise.resolve().then(update);
    return {
      updateCallbackDone: done,
      ready: done,
      finished: done,
      skipTransition: () => undefined,
      types: new Set<string>(),
    };
  }) as unknown as typeof document.startViewTransition;
}

/** Retire le remplacement ci-dessus : la méthode du navigateur reprend sa place. */
function restoreCapture() {
  Reflect.deleteProperty(document, 'startViewTransition');
}

document.addEventListener('astro:before-preparation', (event) => {
  if (!isAppLayout()) return;
  const navigation = event as TransitionBeforePreparationEvent;
  const source = navigation.sourceElement;

  if (navigation.navigationType === 'traverse') {
    // Le geste de retour du téléphone a déjà sa propre animation.
    nextTransition = backPressed ? 'back' : 'none';
  } else if (source?.closest('[data-app-tab], [data-lang-switch]')) {
    nextTransition = 'tab';
  } else {
    nextTransition = source?.closest('[data-app-back]') ? 'back' : 'push';
  }
  backPressed = false;
  if (nextTransition === 'none') swapWithoutCapture();
  else restoreCapture();

  window.clearTimeout(loadingTimer);
  loadingTimer = window.setTimeout(() => {
    document.documentElement.toggleAttribute('data-app-loading', true);
  }, 250);

  const defaultLoader = navigation.loader;
  navigation.loader = async () => {
    const html = navigation.formData ? null : await loadPage(navigation.to);
    if (navigation.signal.aborted) return;
    if (html === null) {
      await defaultLoader();
      return;
    }
    const page = new DOMParser().parseFromString(html, 'text/html');
    page.querySelectorAll('noscript').forEach((element) => element.remove());
    await Promise.all([preloadStyles(page), sheetClosing]);
    navigation.newDocument = page;
  };
});

document.addEventListener('astro:after-preparation', () => {
  window.clearTimeout(loadingTimer);
  document.documentElement.removeAttribute('data-app-loading');
});

document.addEventListener('astro:before-swap', (event) => {
  if (!isAppLayout()) return;
  const { newDocument, viewTransition } = event as TransitionBeforeSwapEvent;
  const transition = nextTransition;
  newDocument.documentElement.dataset.appTransition = transition;
  viewTransition.finished.finally(() => {
    if (document.documentElement.dataset.appTransition === transition) {
      delete document.documentElement.dataset.appTransition;
    }
  });
});

/* --- Panneaux ------------------------------------------------------------ */

const getSheet = () => document.querySelector<HTMLDialogElement>('[data-app-sheet]');

async function closeSheet(sheet: HTMLDialogElement) {
  if (!sheet.open || sheet.dataset.closing !== undefined) return;
  sheet.dataset.closing = '';
  if (!reducedMotion()) {
    await sheet
      .animate([{ transform: 'translateY(100%)' }], { duration: 220, easing: EASE, fill: 'forwards' })
      .finished.then((animation) => {
        sheet.close();
        animation.cancel();
      })
      .catch(() => undefined);
  }
  sheet.close();
  sheet.style.transform = '';
  delete sheet.dataset.closing;
}

/** Un panneau se ferme aussi en le tirant vers le bas. */
let drag: { panel: HTMLElement; startY: number; y: number; time: number; active: boolean } | undefined;

document.addEventListener(
  'touchstart',
  (event) => {
    drag = undefined;
    if (!isAppLayout() || event.touches.length !== 1 || !(event.target instanceof Element)) return;
    const panel = event.target.closest<HTMLElement>('[data-app-sheet], [data-dropdown-panel]');
    if (!panel || panel.scrollTop > 0) return;
    drag = { panel, startY: event.touches[0].clientY, y: 0, time: event.timeStamp, active: false };
  },
  { passive: true },
);

document.addEventListener(
  'touchmove',
  (event) => {
    if (!drag) return;
    const y = event.touches[0].clientY - drag.startY;
    if (!drag.active) {
      if (y < -4) {
        drag = undefined; // On fait défiler la liste.
        return;
      }
      if (y < 8) return;
      drag.active = true;
    }
    event.preventDefault();
    drag.y = Math.max(0, y);
    drag.panel.style.transition = 'none';
    drag.panel.style.transform = `translateY(${drag.y}px)`;
  },
  { passive: false },
);

function endDrag(event: TouchEvent) {
  if (!drag?.active) return;
  const { panel, y, time } = drag;
  drag = undefined;
  const speed = y / Math.max(1, event.timeStamp - time);
  const closes = event.type === 'touchend' && (y > panel.offsetHeight * 0.3 || speed > 0.5);

  if (closes && panel instanceof HTMLDialogElement) {
    closeSheet(panel);
    return;
  }
  // La position posée au doigt laisse la main aux transitions de la feuille de style.
  void panel.offsetHeight;
  panel.style.transition = '';
  panel.style.transform = '';
  if (closes) {
    panel
      .closest('[data-dropdown]')
      ?.querySelector<HTMLButtonElement>('[data-dropdown-trigger]')
      ?.click();
  }
}
document.addEventListener('touchend', endDrag);
document.addEventListener('touchcancel', endDrag);

/* --- Appuis --------------------------------------------------------------- */

// Un seul écouteur : le contenu de la page est remplacé à chaque navigation.
document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const target = event.target;
  const sheet = getSheet();

  if (target.closest('[data-app-more]')) {
    sheet?.showModal();
    return;
  }
  // Un appui sur le fond vise l’élément <dialog> lui-même.
  if (sheet && (target === sheet || target.closest('[data-app-sheet-close], [data-app-sheet] a'))) {
    sheetClosing = closeSheet(sheet);
  }
  if (target.closest('[data-app-share]')) {
    document.querySelector<HTMLButtonElement>('[data-share]')?.click();
  }
  const heart = target.closest('[data-favorite-toggle]')?.querySelector('svg');
  if (heart && isAppLayout() && !reducedMotion()) {
    heart.animate(
      { transform: ['scale(1)', 'scale(0.75)', 'scale(1.2)', 'scale(1)'] },
      { duration: 320, easing: 'ease-out' },
    );
  }
});

// En phase de capture, pour passer avant la navigation d’Astro.
document.addEventListener(
  'click',
  (event) => {
    if (!(event.target instanceof Element)) return;
    const back = event.target.closest('[data-app-back]');
    const tab = event.target.closest<HTMLAnchorElement>('[data-app-tab][aria-current="page"]');
    // Astro numérote les pages de l’historique ; à 0, le lien mène à la rubrique.
    if (back && window.history.state?.index > 0) {
      event.preventDefault();
      backPressed = true;
      window.history.back();
    } else if (tab) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  },
  { capture: true },
);

// La barre est transparente tant que la photo de la fiche est derrière elle.
let heroObserver: IntersectionObserver | undefined;
document.addEventListener('astro:page-load', () => {
  heroObserver?.disconnect();
  const bar = document.querySelector<HTMLElement>('.app-bar');
  const hero = document.querySelector<HTMLElement>('[data-app-hero]');
  if (!bar || !hero || !isAppLayout()) return;
  heroObserver = new IntersectionObserver(
    ([entry]) => bar.toggleAttribute('data-over-hero', entry.isIntersecting),
    { rootMargin: `-${bar.offsetHeight}px 0px 0px 0px` },
  );
  heroObserver.observe(hero);
});
