// modules/ingredients.js
// Módulo de ingredientes. Cada acción recibe la data de la petición y
// devuelve el resultado a serializar en la respuesta JSON.
//
// Para exponer una función por el API solo agrégalo a `routes` con el formato
// "modulo/accion" -> función. Aquí se mapean y en modules/index.js se agrupan.

import { getFirebaseConfig } from "../firebase/config.js";
import { Firestore } from "../firebase/Firestore.js";

const COLLECTION = "ingredients";

// Crea un ingrediente con la data recibida. Devuelve { id }.
// `active` se fuerza a true en la creación (el front no lo envía).
// Si falla, el error lo captura el router y se devuelve al front.
const create = (data) => {
  const db = new Firestore(getFirebaseConfig());
  const { id } = db.createDocument(COLLECTION, { ...data, active: true });
  return { id };
};

// Lista todos los ingredientes de la colección.
const list = () => {
  const db = new Firestore(getFirebaseConfig());
  return db.getCollection(COLLECTION);
};

// Edita un ingrediente existente. La data debe incluir `id` y los campos a
// actualizar. Devuelve el documento actualizado.
const update = (data) => {
  const db = new Firestore(getFirebaseConfig());
  const { id, ...fields } = data || {};
  return db.updateDocument(COLLECTION, id, fields);
};

// Elimina un ingrediente por su `id`. Devuelve { id } del eliminado.
const remove = (data) => {
  const db = new Firestore(getFirebaseConfig());
  const { id } = data || {};
  db.deleteDocument(COLLECTION, id);
  return { id };
};

// Actualiza solo la propiedad `active` de un ingrediente. Recibe { id, active }.
// Devuelve el documento actualizado.
const updateActive = (data) => {
  const db = new Firestore(getFirebaseConfig());
  const { id, active } = data || {};
  return db.updateDocument(COLLECTION, id, { active });
};

// Rutas públicas de este módulo. Con { method, handler } se restringe el
// método HTTP permitido (GET/POST); una función sola acepta cualquiera.
export const routes = {
  "ingredients/create": { method: "POST", handler: create },
  "ingredients/list": { method: "GET", handler: list },
  "ingredients/update": { method: "POST", handler: update },
  "ingredients/updateActive": { method: "POST", handler: updateActive },
  "ingredients/delete": { method: "POST", handler: remove },
};
