// utils/properties.js
// Wrapper para las "Properties" de Apps Script (Script / User / Document).
// Sirve para guardar datos sensibles (credenciales, tokens) fuera del código,
// sin escribirlos en archivos del repositorio.

const STORES = {
  script: () => PropertiesService.getScriptProperties(),
  user: () => PropertiesService.getUserProperties(),
  document: () => PropertiesService.getDocumentProperties(),
};

class Properties {
  // scope: "script" (por defecto), "user" o "document".
  constructor(scope = "script") {
    const factory = STORES[scope];
    if (!factory) {
      throw new Error("Properties: ámbito no soportado -> " + scope);
    }
    this._store = factory();
  }

  // Devuelve el valor almacenado (siempre string) o null si no existe.
  get(key) {
    return this._store.getProperty(key);
  }

  // Guarda un valor. Strings, números y booleanos se convierten a string;
  // objetos y arrays se serializan a JSON. Los valores undefined se ignoran.
  set(key, value) {
    if (value === undefined) return;
    let stored = value;
    if (value !== null && typeof value === "object") {
      stored = JSON.stringify(value);
    }
    this._store.setProperty(key, String(stored));
  }

  // Como get, pero devuelve el valor ya parseado de JSON (null si no existe).
  getJson(key) {
    const raw = this._store.getProperty(key);
    return raw === null ? null : JSON.parse(raw);
  }

  // Elimina una propiedad.
  remove(key) {
    this._store.deleteProperty(key);
  }

  // true si la propiedad existe.
  has(key) {
    return this._store.getProperty(key) !== null;
  }

  // Todas las propiedades del ámbito como objeto { clave: valor }.
  all() {
    return this._store.getProperties();
  }

  // Elimina todas las propiedades del ámbito.
  clear() {
    this._store.deleteAllProperties();
  }
}

module.exports = { Properties };