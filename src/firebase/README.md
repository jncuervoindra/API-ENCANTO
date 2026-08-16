# Firestore

Clase sencilla de **Google Apps Script** para conectarse a Cloud Firestore (CRUD vía API REST) usando una cuenta de servicio.

## Configuración previa

Credenciales de la service account (proyecto GCP con Cloud Firestore habilitado, rol `roles/datastore.user`, clave JSON descargada). Los valores se definen una vez en `config.js` y `setFirebaseConfig()` los guarda en Script Properties; `Firestore` los recibe por el constructor.

La primera vez:
1. En Firebase console: **Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada**. Descarga el JSON.
2. Ejecuta `setFirebaseConfig()` una vez desde el editor de GAS con los valores del JSON (`projectId`, `client_email`, `private_key`), o escríbelos a mano en las Script Properties.
3. El resto del código usa `getFirebaseConfig()` para leer las credenciales, así que no queda ningún secreto en el repo.

## Autenticación

Apps Script no usa el SDK oficial de Firebase. La clase delega la autenticación en la librería **OAuth2** de Google:

1. La librería firma el **JWT** (RS256) con la clave privada de la service account.
2. Intercambia el JWT por un `access_token` en `https://oauth2.googleapis.com/token`.
3. Llama a Firestore con `Authorization: Bearer <token>`.

La librería cachea el token en Script Properties y lo renueva cuando expira, así que no se pide uno nuevo en cada ejecución. Autentica por **IAM** (service account), por lo que no depende de las Security Rules.

### Dependencia requerida

El proyecto de Apps Script debe tener la librería **OAuth2** agregada (ya incluida en `appsscript.json` del deploy):

- ID: `1B7FSrk5Zi6L1rSxxTDgDEUsPznukBFXZQZC2Q-EspbGgYzAQkWAoD5qvViY8vJZWMomF7HQEh4Q1FxM0kqKWXKp`
- Versión: `44`, símbolo: `OAuth2`

## Uso

`Firestore` recibe las credenciales por el constructor. `getFirebaseConfig()` las lee de Script Properties (lo que se guardó con `setFirebaseConfig()`):

```js
import { getFirebaseConfig } from "./config";

const db = new Firestore(getFirebaseConfig());

db.getCollection("users");                    // [{ id, ...campos }, ...]
db.getDocument("users", "abc123");            // { id, ...campos } | null si no existe
db.createDocument("users", { name: "Ana" });          // { id } (id auto-generado)
db.createDocument("users", { name: "Ana" }, "abc123"); // { id } (id explícito)
db.updateDocument("users", "abc123", { name: "Ana M." }); // merge parcial, devuelve el doc
db.deleteDocument("users", "abc123");
```

## Comportamientos

- `getDocument` devuelve `null` ante un 404 (documento inexistente).
- `updateDocument` actualiza solo los campos indicados (`updateMask`); el resto se conserva. Si el documento no existe, Firestore lo crea.
- Tipos de datos soportados: `null`, booleanos, números (enteros se envían como string para no perder precisión), strings, `Date`, arrays y objetos anidados.
- Evita usar `id` como nombre de campo propio: el `id` interno del documento tiene prioridad.
- Los errores se lanzan como `Error` con el código HTTP y el cuerpo de la respuesta (`error.status` permite distinguir 404).

## Prueba de conexión

Tras ejecutar `setFirebaseConfig()` (con tus credenciales) y desplegar, agrega temporalmente en el editor de GAS:

```js
function probarFirestore() {
  const db = new Firestore(getFirebaseConfig());

  const nuevo = db.createDocument("users", { name: "Ana", edad: 30, activo: true });
  Logger.log("Creado: " + JSON.stringify(nuevo));

  const doc = db.getDocument("users", nuevo.id);
  Logger.log("Obtenido: " + JSON.stringify(doc));

  db.updateDocument("users", nuevo.id, { name: "Ana María" });
  Logger.log("Actualizado: " + JSON.stringify(db.getDocument("users", nuevo.id)));

  Logger.log("Colección: " + JSON.stringify(db.getCollection("users")));

  db.deleteDocument("users", nuevo.id);
  Logger.log("Eliminado; ahora devuelve: " + db.getDocument("users", nuevo.id));
}
```

Ejecuta `probarFirestore` y revisa las ejecuciones. Debe completar el ciclo CRUD sin errores; si algo falla, el mensaje de error indica HTTP status y detalle.
