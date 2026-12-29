import { registerSW } from 'virtual:pwa-register';

registerSW({
  immediate: true,
  onOfflineReady() {
    void saveCurrentPage();
    document.dispatchEvent(new CustomEvent('mpichi:offline-ready'));
  },
});

/**
 * À la première visite, la page s’est chargée avant le service worker :
 * on la redemande, avec ses scripts et styles, pour qu’il la conserve.
 */
async function saveCurrentPage() {
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve) =>
      navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
    );
  }
  const assets = performance
    .getEntriesByType('resource')
    .map((entry) => entry.name)
    .filter((url) => url.startsWith(`${location.origin}/_astro/`));
  await Promise.allSettled([location.pathname, ...new Set(assets)].map((url) => fetch(url)));
}
