// On-device state: the working draft, saved builds and the user's gates, persisted to AsyncStorage (local storage only).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  Draft, SavedBuild, addBuild, addGate, draftOf, emptyDraft, loadBuilds, loadDraft, loadGates, removeBuild, removeGate, saveBuilds, saveDraft, saveGates,
} from './builds';
import { LANG_KEY, deviceLang, translator, type Lang, type Tr } from '../constants/i18n';
import type { Gate } from './gates';

interface Ctx {
  ready: boolean;
  draft: Draft;
  update: (fn: (d: Draft) => Draft) => void;
  reset: () => void;
  builds: SavedBuild[];
  saveCurrent: (name: string) => void;
  load: (id: string) => void;
  remove: (id: string) => void;
  gates: Gate[];
  addGate: (g: Gate) => void;
  removeGate: (name: string) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  tr: Tr;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [builds, setBuilds] = useState<SavedBuild[]>([]);
  const [gates, setGates] = useState<Gate[]>([]);
  const [lang, setLangState] = useState<Lang>(deviceLang);
  const loaded = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [d, b, g, l] = await Promise.all([
        loadDraft(AsyncStorage), loadBuilds(AsyncStorage), loadGates(AsyncStorage), AsyncStorage.getItem(LANG_KEY).catch(() => null),
      ]);
      if (!alive) return;
      setDraft(d);
      setBuilds(b);
      setGates(g);
      setLangState(l === 'en' || l === 'es' ? l : deviceLang());
      loaded.current = true;
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // write-through, only after the first load so we never overwrite saved data with the empty default
  useEffect(() => {
    if (loaded.current) saveDraft(AsyncStorage, draft);
  }, [draft]);
  useEffect(() => {
    if (loaded.current) saveBuilds(AsyncStorage, builds);
  }, [builds]);
  useEffect(() => {
    if (loaded.current) saveGates(AsyncStorage, gates);
  }, [gates]);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(LANG_KEY, lang).catch(() => {});
  }, [lang]);

  const update = useCallback((fn: (d: Draft) => Draft) => setDraft((d) => fn(d)), []);
  const reset = useCallback(() => setDraft(emptyDraft()), []);
  const saveCurrent = useCallback((name: string) => setBuilds((l) => addBuild(l, draft, name, Date.now())), [draft]);
  const load = useCallback((id: string) => {
    const b = builds.find((x) => x.id === id);
    if (b) setDraft(draftOf(b));
  }, [builds]);
  const remove = useCallback((id: string) => setBuilds((l) => removeBuild(l, id)), []);
  const addGateFn = useCallback((g: Gate) => setGates((l) => addGate(l, g)), []);
  const removeGateFn = useCallback((name: string) => setGates((l) => removeGate(l, name)), []);

  const tr = useMemo(() => translator(lang), [lang]);

  const value = useMemo(
    () => ({ ready, draft, update, reset, builds, saveCurrent, load, remove, gates, addGate: addGateFn, removeGate: removeGateFn, lang, setLang: setLangState, tr }),
    [ready, draft, update, reset, builds, saveCurrent, load, remove, gates, addGateFn, removeGateFn, lang, tr],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
}
