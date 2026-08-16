// index.js
// Punto de entrada del bundle. Expone doGet()/doPost() como puntos de entrada
// del Web App de Apps Script y reenvía todas las peticiones al enrutador.

import { dispatch } from "./services/router.js";
import { handlers } from "./modules/index.js";

function doGet(e) {
  return dispatch(e, handlers, "GET");
}

function doPost(e) {
  return dispatch(e, handlers, "POST");
}

global.doGet = doGet;
global.doPost = doPost;
