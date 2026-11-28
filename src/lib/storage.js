// Local persistence: bookmarks, per-repo notes, tags, and filters.

import { useCallback, useEffect, useRef, useState } from "react";

const BOOKMARK_KEY = "reporeach.bookmarks.v1";
const NOTES_KEY = "reporeach.notes.v1";
const TAGS_KEY = "reporeach.tags.v1";
const FILTERS_KEY = "reporeach.filters.v1";
const CHANGE_EVENT = "reporeach:storage";

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJSON(key, value, sourceId) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { key, sourceId } }));
  } catch {
    /* storage may be full or blocked — silent fail */
  }
}

const sameJSON = (a, b) => {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return a === b;
  }
};

export function useLocalStorage(key, initialValue) {
  // Unique id per hook instance — lets us ignore the echo of our own writes,
  // which is what previously caused an infinite render loop.
  const instanceId = useRef(`${key}:${Math.random().toString(36).slice(2)}`);

  const [value, setValue] = useState(() => {
    const stored = readJSON(key, undefined);
    return stored === undefined ? initialValue : stored;
  });

  useEffect(() => {
    writeJSON(key, value, instanceId.current);
  }, [key, value]);

  useEffect(() => {
    const sync = (e) => {
      const isSelf = e.type === CHANGE_EVENT && e.detail?.sourceId === instanceId.current;
      if (isSelf) return;
      if (e.type !== "storage" && e.detail?.key !== key) return;
      if (e.type === "storage" && e.key && e.key !== key) return;
      const next = readJSON(key, undefined);
      if (next === undefined) return;
      setValue((prev) => (sameJSON(prev, next) ? prev : next));
    };
    window.addEventListener("storage", sync);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, [key]);

  return [value, setValue];
}

/** Notebook-shaped store: { [full_name]: { note, tags, savedAt, repo } } */
export function useLibrary() {
  const [saved, setSaved] = useLocalStorage(BOOKMARK_KEY, {});

  const isSaved = useCallback((fullName) => Boolean(saved[fullName]), [saved]);

  const toggleSave = useCallback(
    (repo) => {
      setSaved((prev) => {
        const next = { ...prev };
        if (next[repo.full_name]) delete next[repo.full_name];
        else {
          next[repo.full_name] = {
            note: "",
            tags: [],
            savedAt: new Date().toISOString(),
            repo: {
              full_name: repo.full_name,
              name: repo.name,
              owner: repo.owner,
              html_url: repo.html_url,
              description: repo.description,
              language: repo.language,
              stargazers_count: repo.stargazers_count,
              forks_count: repo.forks_count,
              open_issues_count: repo.open_issues_count,
              topics: repo.topics || [],
              license: repo.license,
              pushed_at: repo.pushed_at,
              subscribers_count: repo.subscribers_count,
            },
          };
        }
        return next;
      });
    },
    [setSaved]
  );

  const updateEntry = useCallback(
    (fullName, patch) => {
      setSaved((prev) => {
        if (!prev[fullName]) return prev;
        return { ...prev, [fullName]: { ...prev[fullName], ...patch } };
      });
    },
    [setSaved]
  );

  const setNote = useCallback((fullName, note) => updateEntry(fullName, { note }), [updateEntry]);

  const addTag = useCallback(
    (fullName, tag) => {
      const clean = tag.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 24);
      if (!clean) return;
      setSaved((prev) => {
        const entry = prev[fullName];
        if (!entry || entry.tags.includes(clean)) return prev;
        return { ...prev, [fullName]: { ...entry, tags: [...entry.tags, clean] } };
      });
    },
    [setSaved]
  );

  const removeTag = useCallback(
    (fullName, tag) => {
      setSaved((prev) => {
        const entry = prev[fullName];
        if (!entry) return prev;
        return { ...prev, [fullName]: { ...entry, tags: entry.tags.filter((t) => t !== tag) } };
      });
    },
    [setSaved]
  );

  const remove = useCallback(
    (fullName) => {
      setSaved((prev) => {
        const next = { ...prev };
        delete next[fullName];
        return next;
      });
    },
    [setSaved]
  );

  const clearAll = useCallback(() => setSaved({}), [setSaved]);

  return { saved, isSaved, toggleSave, setNote, addTag, removeTag, remove, clearAll, updateEntry };
}

export const STORAGE_KEYS = { BOOKMARK_KEY, NOTES_KEY, TAGS_KEY, FILTERS_KEY };
