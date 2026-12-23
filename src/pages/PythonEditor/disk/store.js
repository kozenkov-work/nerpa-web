function directoryStore(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("nerpa-project-folders", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("folders");
    open.onerror = () => reject(open.error);
    open.onblocked = () => reject(new Error("Хранилище папок занято."));
    open.onsuccess = () => {
      const database = open.result;
      let transaction;
      let request;
      try {
        transaction = database.transaction("folders", mode);
        request = action(transaction.objectStore("folders"));
      } catch (error) {
        database.close();
        reject(error);
        return;
      }
      transaction.oncomplete = () => {
        database.close();
        resolve(request.result);
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error ?? request.error);
      };
    };
  });
}

export function getProjectFolder(id) {
  return directoryStore("readonly", (store) => store.get(id));
}

export function rememberProjectFolder(id, link) {
  return directoryStore("readwrite", (store) => link ? store.put(link, id) : store.delete(id));
}
