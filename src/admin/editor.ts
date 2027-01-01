import {
  configured, clientId, endpoint, demo, localPage, resetLocal, saveLocal, type Fields, type Page,
} from './content';
import { deployPreview } from '../config/preview';

const fields: Fields = JSON.parse(document.documentElement.dataset.defaults!);
const el = (id: string) => document.getElementById(id)!;
const input = (id: string) => el(id) as HTMLInputElement | HTMLTextAreaElement;
const button = (id: string) => el(id) as HTMLButtonElement;
const form = document.querySelector('form')!;
const group = document.querySelector('fieldset')!;
const tabs = [...document.querySelectorAll('nav button')];
const panels = [...document.querySelectorAll('section')];
const keys = (Object.keys(fields) as Array<keyof typeof fields>).filter((k) => k !== 'photo');
let token = '';
let saved: Page;
let photo = '';
let dirty = false;

function show(index: number) {
  panels.forEach((panel, i) => {
    panel.hidden = i !== index;
    tabs[i].setAttribute('aria-pressed', String(i === index));
  });
}
tabs.forEach((tab, i) => tab.addEventListener('click', () => show(i)));

function status(text: string, changed = dirty, busy = false) {
  dirty = changed;
  group.disabled = busy;
  button('reset').disabled = busy || !dirty;
  button('save').disabled = busy || !dirty || (!demo && !token);
  button('logout').disabled = busy;
  el('status').textContent = text;
}
function change() {
  const changed = photo !== saved.photo || keys.some((k) => input(k).value !== saved[k]);
  status(changed ? 'Unsaved changes' : 'No changes', changed);
}
function setPhoto(value: string) {
  photo = value;
  el('picture').hidden = !photo;
  input('alt').required = !!photo;
  const image = el('preview') as HTMLImageElement;
  if (photo) image.src = photo;
  else {
    image.removeAttribute('src');
    input('alt').value = '';
  }
}
function restore(text: string) {
  for (const key of keys) input(key).value = saved[key];
  setPhoto(saved.photo);
  status(text, false);
}
form.oninput = (event) => {
  if (event.target !== el('file')) change();
};
button('reset').onclick = () => restore('Changes discarded');
button('remove').onclick = () => {
  setPhoto('');
  change();
};
window.addEventListener('beforeunload', (event) => {
  if (dirty) {
    event.preventDefault();
  }
});

async function compress(file: File) {
  if (file.size > 8000000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Error();
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    for (let scale = Math.min(1, 1600 / image.width, 1000 / image.height); scale > 0.001; scale *= 0.8) {
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const result = canvas.toDataURL('image/jpeg', 0.84);
      if (result.startsWith('data:image/jpeg;') && result.length <= 600000) return result;
    }
    throw Error();
  } finally {
    image.close();
  }
}
const picker = el('file') as HTMLInputElement;
picker.onchange = async () => {
  const file = picker.files?.[0];
  if (!file) return;
  picker.value = '';
  status('Preparing photo…', dirty, true);
  try {
    setPhoto(await compress(file));
    input('alt').value = '';
    change();
    input('alt').focus();
  } catch {
    status('Choose a valid JPEG, PNG or WebP up to 8 MB.');
  }
};

form.onsubmit = async (event) => {
  event.preventDefault();
  if (!dirty || group.disabled) return;
  const values = { ...fields, photo };
  for (const key of keys) {
    const field = input(key);
    values[key] = field.value.trim();
    field.setCustomValidity(field.required && !values[key] ? 'Please fill out this field.' : '');
    if (!field.validity.valid) {
      show(panels.indexOf(field.closest('section')!));
      field.reportValidity();
      return;
    }
  }
  status('Saving…', true, true);
  try {
    let revision = saved.revision + 1;
    if (demo) saveLocal({ ...values, revision: saved.revision });
    else {
      const result = await fetch(endpoint, {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, revision: saved.revision }),
      });
      if (result.status === 409) return status('Another edit was published. Copy your changes and reload.');
      if (result.status === 401 || result.status === 403) {
        token = '';
        el('login').hidden = false;
        message.textContent = 'Sign in again to publish. Your changes are still here.';
        el('login').scrollIntoView();
        return status('Sign in above to publish.');
      }
      if (result.status === 422) return status('Check the email address and photo details.');
      if (!result.ok) throw Error();
      revision = (await result.json()).revision;
    }
    saved = { ...values, revision };
    restore(
      demo
        ? 'Saved in this browser. Select View website to see your changes.'
        : import.meta.env.DEV ? 'Saved to test server' : 'Published',
    );
  } catch {
    status(demo
      ? 'Could not save. Check browser storage or reload to see newer changes. Copy your edits first.'
      : 'Could not save. Check your connection and access. Copy edits before reloading.');
  }
};

const message = el('message');
const login = el('login');
const exit = button('logout');
exit.onclick = () => location.reload();

async function signedIn({ credential }: { credential: string }) {
  login.hidden = true;
  message.textContent = 'Checking county access…';
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + credential },
    });
    if (!response.ok) {
      login.hidden = false;
      message.textContent =
        response.status === 403
          ? 'This account cannot edit this county. Choose an approved Gmail account.'
          : 'Could not verify access. Check the sign-in configuration and try again.';
      return;
    }
    const { email, page } = await response.json();
    token = credential;
    const calendar = document.querySelector<HTMLAnchorElement>('nav a')!;
    const url = new URL(calendar.href);
    url.searchParams.set('authuser', email);
    calendar.href = url.href;
    message.textContent =
      'Signed in as ' +
      email +
      (import.meta.env.DEV
        ? ' · Test changes disappear when the local server restarts.'
        : ' · Publishing updates the public website immediately.');
    if (form.hidden) {
      saved = page ?? { ...fields, revision: 0 };
      restore('No changes');
      form.hidden = false;
    } else status('Signed in. Save when ready.');
    exit.hidden = false;
    button('save').textContent = import.meta.env.DEV ? 'Save to test server' : 'Publish changes';
  } catch {
    login.hidden = false;
    message.textContent = 'Could not reach the editor service. Try again.';
  }
}

type GoogleIdentity = {
  initialize(options: { client_id: string; callback: typeof signedIn; auto_select: boolean }): void;
  renderButton(element: HTMLElement, options: { theme: string; size: string }): void;
};

function openPreview() {
  try {
    saved = localPage() ?? { ...fields, revision: 0 };
  } catch {
    message.textContent = 'Allow site storage in this browser and reload to try the demo.';
    return;
  }
  button('enter-preview').hidden = true;
  exit.hidden = false;
  exit.textContent = deployPreview ? 'Reset demo' : 'Exit preview';
  if (deployPreview) {
    exit.onclick = () => {
      if (!confirm('Reset this county to the original sample content in this browser?')) return;
      try {
        resetLocal();
        saved = { ...fields, revision: 0 };
        restore('Demo reset');
      } catch {
        status('Unable to reset. Check browser storage.');
      }
    };
  }
  message.textContent = 'Try editing the sample content. Changes stay in this browser and are never published.';
  button('save').textContent = 'Save preview';
  restore('No changes');
  form.hidden = false;
}

if (deployPreview) {
  openPreview();
} else if (demo) {
  message.textContent =
    'Google sign-in needs a client ID. You can try the editor locally without publishing changes.';
  const preview = button('enter-preview');
  preview.hidden = false;
  preview.onclick = openPreview;
} else if (!configured) {
  message.textContent = 'Editing is unavailable until the site administrator finishes setup.';
} else {
  message.textContent = 'Choose the Gmail account you use to manage the county calendar.';
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.onload = () => {
    const google = (window as Window & { google?: { accounts: { id: GoogleIdentity } } }).google;
    if (!google) {
      message.textContent = 'Google sign-in unavailable. Reload to retry.';
      return;
    }
    google.accounts.id.initialize({ client_id: clientId, callback: signedIn, auto_select: false });
    login.hidden = false;
    google.accounts.id.renderButton(login, { theme: 'outline', size: 'large' });
  };
  script.onerror = () => {
    message.textContent = 'Google sign-in failed to load. Check your connection and reload.';
  };
  document.head.append(script);
}
