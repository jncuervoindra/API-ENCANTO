// firebase.js
// Cliente CRUD para Cloud Firestore (Google Apps Script).
//
// Autenticación: cuenta de servicio gestionada por la librería OAuth2
// (https://github.com/googleworkspace/Apps-Script-OAuth2), que firma el JWT,
// obtiene el access_token y lo cachea en Script Properties.
// Las credenciales se pasan en el constructor (permite usar varios proyectos
// con una instancia por proyecto); nunca se escriben aquí.
//
// Ej.:
//   const db = new Firestore({ projectId, clientEmail, privateKey });

const TOKEN_URL = "https://oauth2.googleapis.com/token";
// Scope mínimo que exige la API REST de Firestore. No da acceso a otros
// servicios de Firebase (Auth, Realtime Database, Storage, Functions...);
// "datastore" es el nombre histórico del scope, no activa Cloud Datastore.
const FIRESTORE_SCOPE = "https://www.googleapis.com/auth/datastore";
const FIRESTORE_BASE = "https://firestore.googleapis.com/v1";
const OAUTH2_SERVICE_PREFIX = "Firestore-";

// La clave del JSON de la service account llega con "\n" escapado.
function normalizePrivateKey(pem) {
  return String(pem).replace(/\\n/g, "\n");
}

class Firestore {
  constructor(config) {
    if (!config || !config.projectId || !config.clientEmail || !config.privateKey) {
      throw new Error(
        "Firestore: faltan credenciales. Pasa { projectId, clientEmail, privateKey } " +
          "en el constructor."
      );
    }

    this.projectId = config.projectId;
    this.clientEmail = config.clientEmail;
    this.privateKey = normalizePrivateKey(config.privateKey);
    this._service = null;
  }

  // Devuelve la lista de documentos de una colección.
  // Ej.: db.getCollection("users")
  getCollection(collection) {
    const data = this._request("get", this._collectionUrl(collection));
    return (data.documents || []).map((doc) => this._toJsDoc(doc));
  }

  // Devuelve un documento por su ID, o null si no existe.
  // Ej.: db.getDocument("users", "abc123")
  getDocument(collection, documentId) {
    try {
      return this._toJsDoc(this._request("get", this._documentUrl(collection, documentId)));
    } catch (error) {
      if (error.status === 404) return null;
      throw error;
    }
  }

  // Crea un documento. Sin documentId Firestore genera un id automático.
  // Devuelve { id } del documento creado.
  // Ej.: db.createDocument("users", { name: "Ana" })
  createDocument(collection, data, documentId) {
    const url =
      this._collectionUrl(collection) +
      (documentId ? "?documentId=" + encodeURIComponent(documentId) : "");
    const created = this._request("post", url, { fields: this._encodeFields(data) });
    return { id: this._extractId(created.name) };
  }

  // Actualiza parcialmente un documento: solo cambia los campos indicados,
  // el resto se conserva. Nota: si el documento no existe, Firestore lo crea.
  // Devuelve el documento actualizado.
  // Ej.: db.updateDocument("users", "abc123", { name: "Ana María" })
  updateDocument(collection, documentId, data) {
    const fields = this._encodeFields(data);
    // updateMask viaja como query string (?updateMask.fieldPaths=...), no en el
    // cuerpo; limita el cambio a los campos enviados.
    const params = Object.keys(fields)
      .map((p) => "updateMask.fieldPaths=" + encodeURIComponent(p))
      .join("&");
    const url = this._documentUrl(collection, documentId) + (params ? "?" + params : "");
    const updated = this._request("patch", url, { fields: fields });
    return this._toJsDoc(updated);
  }

  // Elimina un documento. No devuelve nada.
  // Ej.: db.deleteDocument("users", "abc123")
  deleteDocument(collection, documentId) {
    this._request("delete", this._documentUrl(collection, documentId));
  }

  // ---------------------------------------------------------------------------
  // Interno: token de acceso, peticiones HTTP y conversión de datos.
  // ---------------------------------------------------------------------------

  // Obtiene el access_token de la service account. La librería OAuth2 lo
  // cachea en Script Properties y lo renueva cuando expira.
  _getAccessToken() {
    const token = this._createService().getAccessToken();
    if (!token) {
      throw new Error(
        "Firestore: error de autenticación con OAuth2 -> " + this._service.getLastError()
      );
    }
    return token;
  }

  // Crea (una sola vez) el servicio OAuth2 de la librería. El nombre lleva el
  // projectId para que los tokens de proyectos distintos no colisionen.
  _createService() {
    if (!this._service) {
      this._service = OAuth2.createService(OAUTH2_SERVICE_PREFIX + this.projectId)
        .setTokenUrl(TOKEN_URL)
        .setScope(FIRESTORE_SCOPE)
        .setPrivateKey(this.privateKey)
        .setIssuer(this.clientEmail)
        .setPropertyStore(PropertiesService.getScriptProperties());
    }
    return this._service;
  }

  _collectionUrl(collection) {
    return (
      FIRESTORE_BASE +
      "/projects/" +
      this.projectId +
      "/databases/(default)/documents/" +
      encodeURIComponent(collection)
    );
  }

  _documentUrl(collection, documentId) {
    return this._collectionUrl(collection) + "/" + encodeURIComponent(documentId);
  }

  _request(method, url, body) {
    const options = {
      method: method,
      muteHttpExceptions: true,
      headers: { Authorization: "Bearer " + this._getAccessToken() },
    };
    if (body !== undefined) {
      options.contentType = "application/json";
      options.payload = JSON.stringify(body);
    }

    let response;
    try {
      response = UrlFetchApp.fetch(url, options);
    } catch (error) {
      throw new Error("Firestore: fallo de red en " + method + " " + url + " -> " + error);
    }

    const status = response.getResponseCode();
    const text = response.getContentText();
    if (status < 200 || status >= 300) {
      const error = new Error("Firestore " + method + " " + url + " -> HTTP " + status + ": " + text);
      error.status = status; // facilita distinguir 404 (documento no existente)
      throw error;
    }

    return text === "" ? null : JSON.parse(text);
  }

  // Documento Firestore -> objeto JS. Evita usar "id" como nombre de campo
  // propio, porque el id interno del documento tiene prioridad al sobreescribir.
  _toJsDoc(doc) {
    return { id: this._extractId(doc.name), ...this._decodeFields(doc.fields) };
  }

  _extractId(documentName) {
    const parts = documentName.split("/");
    return parts[parts.length - 1];
  }

  // JS -> Firestore
  _encodeFields(data) {
    const fields = {};
    Object.keys(data).forEach((key) => {
      if (data[key] !== undefined) {
        fields[key] = this._encodeValue(data[key]);
      }
    });
    return fields;
  }

  _encodeValue(value) {
    if (value === null) return { nullValue: null };
    if (typeof value === "boolean") return { booleanValue: value };
    if (typeof value === "number") {
      // Los enteros viajan como string para no perder precisión ante campos grandes.
      return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
    }
    if (typeof value === "string") return { stringValue: value };
    if (value instanceof Date) return { timestampValue: value.toISOString() };
    if (Array.isArray(value)) return { arrayValue: { values: value.map((v) => this._encodeValue(v)) } };
    if (typeof value === "object") return { mapValue: { fields: this._encodeFields(value) } };
    throw new Error("Firestore: tipo de dato no soportado -> " + typeof value);
  }

  // Firestore -> JS
  _decodeFields(fields) {
    const result = {};
    Object.keys(fields || {}).forEach((key) => {
      result[key] = this._decodeValue(fields[key]);
    });
    return result;
  }

  _decodeValue(value) {
    if (value.nullValue !== undefined) return null;
    if (value.booleanValue !== undefined) return value.booleanValue;
    if (value.integerValue !== undefined) return parseInt(value.integerValue, 10);
    if (value.doubleValue !== undefined) return value.doubleValue;
    if (value.timestampValue !== undefined) return new Date(value.timestampValue);
    if (value.stringValue !== undefined) return value.stringValue;
    if (value.referenceValue !== undefined) return value.referenceValue;
    if (value.geoPointValue !== undefined) return value.geoPointValue;
    if (value.bytesValue !== undefined) return value.bytesValue;
    if (value.arrayValue !== undefined) return (value.arrayValue.values || []).map((v) => this._decodeValue(v));
    if (value.mapValue !== undefined) return this._decodeFields(value.mapValue.fields);
    return null;
  }
}

export { Firestore };
