/** Même condition que src/styles/app.css : application installée, sur téléphone ou tablette. */
export function isAppLayout(): boolean {
  return window.matchMedia('(display-mode: standalone) and (max-width: 1023px)').matches;
}
