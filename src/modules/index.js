// modules/index.js
// Registro central de rutas del API.
//
// Para agregar un módulo nuevo:
//   1. Crea src/modules/<nombre>.js exportando `routes` (mapa de
//      "modulo/accion" -> función).
//   2. Impórtalo aquí y agrégalo al objeto handlers con un spread.
//
// Para agregar una función a un módulo existente, basta con agregar la entrada
// a su `routes`; no hace falta tocar este archivo.
//
// Formato de cada entrada en `routes`:
//   "modulo/accion": fn                        -> acepta GET y POST
//   "modulo/accion": { method, handler: fn }   -> restringe a GET o POST

import { routes as ingredientRoutes } from "./ingredients.js";

const handlers = {
  ...ingredientRoutes,
};

export { handlers };
