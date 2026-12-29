export interface KeptState<T> {
  value: T;
  /** Whether a change goes to the browser's storage. */
  saves: boolean;
  /** The browser would not store what the person asked it to keep. */
  refused: boolean;
}

export interface KeptPart<T> {
  subscribe: (_listener: () => void) => () => void;
  getSnapshot: () => KeptState<T>;
  getServerSnapshot: () => KeptState<T>;
  update: (_change: (_value: T) => T) => void;
  clear: () => void;
  save: () => void;
  forget: () => void;
}

interface KeptPartOptions<T> {
  key: string;
  empty: T;
  /** Turns what was stored into a value, or null when it is damaged. */
  read: (_stored: unknown) => T | null;
  /**
   * Adds what is stored to what this tab holds and has not stored. `known` is
   * the stored copy this tab saw last, so what equals it is not new here.
   */
  join?: (_here: T, _stored: T, _known: T) => T;
  /** Nothing is stored until `save`. */
  onRequest?: boolean;
}

/** `undefined` when the browser blocks its storage. */
function readText(key: string): string | null | undefined {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return undefined;
  }
}

function writeText(key: string, text: string | null): boolean {
  try {
    if (text === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

/**
 * One part of a page whose writing stays in this browser, and nowhere else.
 * Every component that uses the part sees the same value, and so does a second
 * tab. Read it with `useKept`.
 */
export function createKeptPart<T>({
  key,
  empty,
  read,
  join = (_here, stored) => stored,
  onRequest = false,
}: KeptPartOptions<T>): KeptPart<T> {
  const start: KeptState<T> = {
    value: empty,
    saves: !onRequest,
    refused: false,
  };
  const emptyText = JSON.stringify(empty);
  const listeners = new Set<() => void>();
  let state = start;
  let seen: string | null | undefined;
  // This tab holds something the storage would not take.
  let ahead = false;

  const show = (next: KeptState<T>) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  const parse = (text: string | null | undefined): T | null => {
    if (!text) return null;
    try {
      return read(JSON.parse(text));
    } catch {
      return null;
    }
  };

  const store = (value: T): boolean => {
    const text = JSON.stringify(value);
    const next = text === emptyText && !onRequest ? null : text;
    const done = writeText(key, next);
    if (done) seen = next;
    return done;
  };

  /** What another tab wrote since this one last looked. */
  const newest = (): KeptState<T> => {
    const text = readText(key);
    if (text === undefined || text === seen) return state;
    const known = parse(seen) ?? empty;
    seen = text;
    const stored = parse(text);
    if (!onRequest) {
      if (stored === null) return { ...state, value: empty };
      return {
        ...state,
        value: ahead ? join(state.value, stored, known) : stored,
      };
    }
    if (stored === null) return { ...state, saves: false };
    const untouched = JSON.stringify(state.value) === emptyText;
    return state.saves || untouched
      ? { value: stored, saves: true, refused: false }
      : state;
  };

  const look = () => {
    const next = newest();
    if (next !== state) show(next);
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) look();
  };

  const write = (value: T, saves: boolean) => {
    if (!saves) return show({ value, saves, refused: false });
    const done = store(value);
    if (onRequest && !done) {
      // An older copy must not stay behind a box that is no longer ticked.
      writeText(key, null);
      seen = null;
      return show({ value, saves: false, refused: true });
    }
    ahead = !done;
    show({ value, saves, refused: false });
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        window.addEventListener("storage", onStorage);
        // A page the browser brought back missed the other tab's changes.
        window.addEventListener("pageshow", look);
        document.addEventListener("visibilitychange", look);
        look();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        window.removeEventListener("storage", onStorage);
        window.removeEventListener("pageshow", look);
        document.removeEventListener("visibilitychange", look);
        if (ahead) return;
        // Leaving the page forgets what was not to be stored.
        state = start;
        seen = undefined;
      };
    },
    getSnapshot: () => state,
    getServerSnapshot: () => start,
    update(change) {
      const now = newest();
      const value = change(now.value);
      if (value !== now.value) write(value, now.saves);
      else if (now !== state) show(now);
    },
    clear() {
      ahead = false;
      if (writeText(key, null)) seen = null;
      show(start);
    },
    save() {
      const stored = parse(readText(key));
      const { value } = state;
      write(stored === null ? value : join(value, stored, empty), true);
    },
    forget() {
      if (writeText(key, null)) seen = null;
      show({ ...state, saves: false, refused: false });
    },
  };
}

/** What was typed or ticked, by the name of its field. */
export type Words = Readonly<Record<string, string>>;

const NO_WORDS: Words = {};

function readWords(stored: unknown): Words | null {
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return null;
  }
  return Object.fromEntries(
    Object.entries(stored).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && entry[1] !== "",
    ),
  );
}

const wordParts = new Map<string, KeptPart<Words>>();

/**
 * The fields of one part of a zine. Server pages name a part by its key, since
 * they cannot hand a store to a client component.
 */
export function keptWords(
  key: string,
  { onRequest = false }: { onRequest?: boolean } = {},
): KeptPart<Words> {
  let part = wordParts.get(key);
  if (!part) {
    part = createKeptPart({
      key,
      empty: NO_WORDS,
      read: readWords,
      join: (here, stored, known) => ({
        ...stored,
        ...Object.fromEntries(
          Object.entries(here).filter(([name, text]) => text !== known[name]),
        ),
      }),
      onRequest,
    });
    wordParts.set(key, part);
  }
  return part;
}

/** The same words with one field changed. An emptied field leaves nothing. */
export function withWord(words: Words, name: string, text: string): Words {
  if ((words[name] ?? "") === text) return words;
  const { [name]: _old, ...rest } = words;
  return text ? { ...rest, [name]: text } : rest;
}
