// Free build's storage, read but never written while Empire starts (design 11). Owner: Session.
//
// main.ts makes My towns' keeper at start in every mode; in Empire it is handed this, so the keeper's
// start (filing a saved town, giving an old town its id) writes nothing. Its later writes all come
// from saving or opening a Free build town, which Empire never does.

export interface QuietableStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** The storage, with writes dropped while `quiet()` says so. */
export function quietStorage<S extends QuietableStorage>(storage: S | null, quiet: () => boolean): QuietableStorage | null {
  if (!storage) return null;
  return {
    getItem: (k) => storage.getItem(k),
    setItem: (k, v) => {
      if (!quiet()) storage.setItem(k, v);
    },
    removeItem: (k) => {
      if (!quiet()) storage.removeItem(k);
    },
  };
}
