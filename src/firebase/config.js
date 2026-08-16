import { Properties } from "../utils/properties.js";

// Lee las credenciales de Script Properties y devuelve el objeto que espera
// el constructor de Firestore: { projectId, clientEmail, privateKey }.
function getFirebaseConfig() {
  const p = new Properties();
  return {
    projectId: p.get("projectId"),
    clientEmail: p.get("clientEmail"),
    privateKey: p.get("privateKey"),
  };
}


export { getFirebaseConfig };