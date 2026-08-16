# Utils

Utilidades transversales para Google Apps Script. Cada archivo define una clase
pequeña y simple para una sola responsabilidad. Este README se irá alimentando
a medida que se agreguen más utilidades.

## Índice

- [Properties](#properties)

---

## Properties

**Archivo:** `src/utils/properties.js`

Wrapper para las *Properties* de Apps Script. Se usa para guardar datos
sensibles (credenciales, tokens) fuera del código, con la seguridad de no
dejar secretos en el repositorio.

### Ámbitos (scopes)

| Ámbito | Cuándo usar |
|---|---|
| `script` (por defecto) | Compartidas por todo el script y todas las ejecuciones. |
| `user` | Privadas de cada usuario que ejecuta el script. |
| `document` | Solo en contenedores con documento (Sheets, Docs, Slides). |

### Uso

```js
const p = new Properties();                    // ámbito "script" por defecto
const pUser = new Properties("user");          // ámbito de usuario
const pDoc = new Properties("document");       // ámbito de documento

p.set("FIREBASE_PROJECT_ID", "mi-proyecto-123"); // strings, números y booleanos a string
p.set("TOKEN", { access_token: "...", expires_at: 123456 }); // objetos -> JSON

p.get("FIREBASE_PROJECT_ID");   // -> string | null
p.getJson("TOKEN");             // -> valor parseado | null
p.has("FIREBASE_PRIVATE_KEY");  // -> boolean
p.remove("TOKEN");              // elimina una clave

p.all();   // -> { clave: valor, ... }
p.clear(); // elimina todas las claves del ámbito
```

### Notas

- `get` siempre devuelve `string` (o `null` si la clave no existe).
- `set` serializa objetos y arrays a JSON; los `undefined` se ignoran.
- Credenciales del proyecto Firestore:
  `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.