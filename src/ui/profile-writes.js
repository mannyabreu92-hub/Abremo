// Keeps a member's own profile changes from being undone by a slower account load.
//
// Loading the account (syncAccount) reads the profile first and applies it a moment later. If the
// member changes their role, name or country in between — tapping "Artist" right after the app
// opens, on a slow connection — the older answer would overwrite the newer choice. The tracker
// remembers which fields were changed since a load began (or are still being saved), and the load
// leaves those fields as the member just set them. The next load confirms them from the server.

export function createProfileWriteTracker() {
  let seq = 0;
  const lastEdit = new Map(); // field -> seq of its latest change
  const inFlight = new Map(); // field -> saves still on their way

  return {
    /** Wraps cloud.updateProfile so every profile save is tracked. Returns the same cloud. */
    wrap(cloud) {
      if (!cloud || typeof cloud.updateProfile !== 'function') return cloud;
      const send = cloud.updateProfile.bind(cloud);
      cloud.updateProfile = (fields = {}) => {
        const keys = Object.keys(fields);
        seq += 1;
        for (const k of keys) { lastEdit.set(k, seq); inFlight.set(k, (inFlight.get(k) || 0) + 1); }
        let saving;
        try { saving = Promise.resolve(send(fields)); } catch (e) { saving = Promise.reject(e); } // sent right away, as before
        return saving.finally(() => { for (const k of keys) inFlight.set(k, inFlight.get(k) - 1); });
      };
      return cloud;
    },
    /** Call when a load starts; pass the result to fresh(). */
    mark() { return seq; },
    /** True when the server's value for `field` may be applied: unchanged since `since`, nothing pending. */
    fresh(field, since) {
      return (lastEdit.get(field) || 0) <= since && !(inFlight.get(field) > 0);
    },
  };
}
