/**
 * Shared save queue — serializes backend save operations across stores.
 *
 * Problem: dataStore and navigationStore each do read-merge-write independently.
 * If both fire at the same time (e.g. importing bookmarks triggers both
 * addBookmark and addItem), one store's write can overwrite the other's data.
 *
 * Solution: All read-merge-write operations go through this queue so they
 * execute sequentially, never concurrently.
 */
let saveQueue: Promise<void> = Promise.resolve()

export function enqueueSave(saveFn: () => Promise<void>): Promise<void> {
  saveQueue = saveQueue.then(saveFn, saveFn)
  return saveQueue
}
