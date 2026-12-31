import { publicPage, type Page } from './content';
const photo = document.querySelector<HTMLImageElement>('[data-county-photo]');
publicPage(Boolean(photo))
  .then((page) => {
    if (!page) return;
    document.querySelectorAll<HTMLElement>('[data-county-field]').forEach((el) => {
      const value = page[el.dataset.countyField as keyof Page];
      if (typeof value === 'string' && value) {
        el.textContent = value;
        el.hidden = false;
      }
    });
    if (page.email) {
      document
        .querySelectorAll<HTMLElement>('[data-contact-fallback]')
        .forEach((link) => (link.hidden = true));
      document.querySelectorAll<HTMLAnchorElement>('a[data-county-mailto]').forEach((link) => {
        link.hidden = false;
        link.href = 'mailto:' + page.email + link.search;
      });
    }
    if (photo && page.photo?.startsWith('data:image/jpeg;base64,')) {
      photo.alt = page.alt;
      photo.src = page.photo;
      photo.hidden = false;
    }
  })
  .catch(() => console.warn('Using the built-in county content.'));
