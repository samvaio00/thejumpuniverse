import { changeProgress, keys, type Values, type Edit } from './progress';

type State = { account: string | null; progress: Values; revision: number };
const empty: State = { account: null, progress: {}, revision: 0 };
let state = empty;
let pending: Edit[] = [];
let processing = false;
let failure = false;
let generation = 0;
const live = () => location.origin === 'https://thejumpuniverse.com';
export class ApiError extends Error {
  constructor(public status: number) {
    super('Passport unavailable');
  }
}
async function post(action: string, body: unknown = {}) {
  const response = await fetch('/api/passport/' + action, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    redirect: 'error',
    body: JSON.stringify(body),
    keepalive: true,
    signal: AbortSignal.timeout(16000),
  });
  if (!response.ok) throw new ApiError(response.status);
  return await response.json();
}
export const requestLink = (email: string) => post('request', { email });
export const snapshot = () => ({ ...state, saving: pending.length > 0, failure, live: live() });
const refresh = () => window.dispatchEvent(new Event('passport-refresh'));
function reset(next: State = empty) {
  generation++;
  pending = [];
  state = next;
  failure = false;
  processing = false;
  refresh();
}
let channel: BroadcastChannel | undefined;
export function watch() {
  try {
    channel = new BroadcastChannel('jump:passport');
    channel.onmessage = ({ data }) => {
      if (data === 'end') reset();
      else void syncNow();
    };
  } catch {}
  const check = () => {
    if (!document.hidden) void syncNow();
  };
  const timer = setInterval(() => {
    if (state.account) check();
  }, 60000);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('online', check);
  window.addEventListener('pageshow', check);
  void syncNow();
  return () => {
    channel?.close();
    channel = undefined;
    clearInterval(timer);
    document.removeEventListener('visibilitychange', check);
    window.removeEventListener('online', check);
    window.removeEventListener('pageshow', check);
  };
}
export async function syncNow() {
  if (!live() || processing) return;
  if (pending.length) return flush();
  const started = generation;
  try {
    const row = await post('session');
    if (started !== generation || pending.length) return;
    if (row.account !== state.account) reset(row.account ? row : empty);
    else if (row.account && row.revision >= state.revision) {
      state = row;
      failure = false;
      refresh();
    } else if (!row.account && failure) {
      failure = false;
      refresh();
    }
  } catch {
    if (started === generation) {
      failure = true;
      refresh();
    }
  }
}
function guest() {
  const values: Values = {};
  try {
    for (const key of keys) {
      const value = localStorage.getItem(key);
      if (value !== null) values[key] = value;
    }
  } catch {}
  return values;
}
export async function verify(code: string, transfer: boolean) {
  const values = transfer ? guest() : {};
  const row = await post('verify', { code, guest: values });
  if (!row.account) throw new ApiError(401);
  // Only remove the guest copy after a successful merge.
  for (const [key, value] of Object.entries(values)) {
    try {
      if (localStorage.getItem(key) === value) localStorage.removeItem(key);
    } catch {}
  }
  reset(row);
  channel?.postMessage('updated');
}
export async function leave(remove: boolean) {
  const account = state.account;
  if (!account) return;
  try {
    await post(remove ? 'delete' : 'logout', { account, confirm: remove });
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 401)) throw e;
  }
  reset();
  channel?.postMessage('end');
}
async function flush() {
  if (processing || !state.account) return;
  const started = generation;
  processing = true;
  try {
    while (pending.length) {
      const row = await post('sync', { account: state.account, edit: pending[0] });
      if (started !== generation) return;
      pending.shift();
      state = {
        ...row,
        progress: pending.reduce((v, e) => changeProgress(v, e, Date.now()), row.progress as Values),
      };
      failure = false;
      refresh();
    }
    channel?.postMessage('updated');
  } catch (e) {
    if (started !== generation) return;
    if (e instanceof ApiError && e.status === 401) {
      reset();
      void syncNow();
    } else {
      failure = true;
      refresh();
    }
  } finally {
    if (started === generation) processing = false;
  }
}
export const progressStore = {
  getItem(key: string) {
    return state.account ? (state.progress[key] ?? null) : localStorage.getItem(key);
  },
  setItem(key: string, value: string) {
    save({ key, value });
  },
  removeItem(key: string) {
    save({ key, value: null });
  },
};
function save(edit: Edit) {
  if (!state.account) {
    if (edit.value === null) localStorage.removeItem(edit.key);
    else localStorage.setItem(edit.key, edit.value);
    return;
  }
  if (!keys.includes(edit.key)) return;
  state = { ...state, progress: changeProgress(state.progress, edit, Date.now()) };
  pending.push(edit);
  refresh();
  void flush();
}
