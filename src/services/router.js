// services/router.js
// Enrutador de peticiones para el Web App de Apps Script.
//
// La ruta a consultar llega por URL (?route=modulo/accion) y la data por:
//   - doPost: el cuerpo de la petición (e.postData.contents, JSON).
//   - doGet:  el parámetro ?data=<JSON> (el Web App de GAS no expone cuerpo
//             en las peticiones GET).
//
// Responde siempre en JSON con { ok, data | error }.

// Respuesta JSON estándar. GAS no permite fijar el código HTTP, siempre 200.
function json(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

// Serializa un error en la respuesta estándar de error, incluyendo el stack
// para poder diagnosticar desde el front. Se usa en el dispatch global.
function errorResponse(error) {
  return json({
    ok: false,
    error: error && error.message ? error.message : String(error),
    stack: error && error.stack ? error.stack : undefined,
  });
}

// Extrae la ruta desde la URL. Se acepta ?route= o ?path= y se limpian los
// slashes iniciales/finales.
function getRoute(e) {
  const route = (e.parameter && (e.parameter.route || e.parameter.path)) || "";
  return route.replace(/^\/+|\/+$/g, "");
}

// Obtiene la data de la petición:
//   - doPost: parsea el cuerpo.
//   - doGet:  parsea ?data=<JSON>.
// Si no hay data o el JSON es inválido, devuelve {}.
function getBody(e) {
  if (e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (err) {
      return {};
    }
  }
  if (e.parameter && e.parameter.data) {
    try {
      return JSON.parse(e.parameter.data);
    } catch (err) {
      return {};
    }
  }
  return {};
}

// Despacha la petición a la ruta registrada en `handlers`.
// Cada entrada puede ser:
//   - una función (acepta cualquier método), o
//   - { method: "GET"|"POST", handler: fn } para restringir el método.
// Cada handler recibe (data, evento) y devuelve el resultado a serializar.
function dispatch(e, handlers, method = "GET") {
  const route = getRoute(e);
  const entry = handlers[route];

  if (!entry) {
    return json({ ok: false, error: "Ruta no encontrada: " + route });
  }

  const spec = typeof entry === "function" ? { handler: entry } : entry;
  const allowed = String(spec.method || "").toUpperCase();

  if (allowed && allowed !== method) {
    return json({
      ok: false,
      error: 'Método no permitido para "' + route + '": se espera ' + allowed + ", se recibió " + method,
    });
  }

  try {
    const result = spec.handler(getBody(e), e);
    return json({ ok: true, data: result === undefined ? null : result });
  } catch (err) {
    return errorResponse(err);
  }
}

export { dispatch, json, errorResponse, getRoute, getBody };
