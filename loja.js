// Guarda o que já foi comprado: no Firebase (vale para todos) ou, sem configuração, só neste aparelho.
import { FIREBASE } from "./config.js";
const V = "https://www.gstatic.com/firebasejs/12.1.0/";

export async function abrirLoja(aoMudar, aoFalhar) {
  if (!FIREBASE) return lojaDeTeste(aoMudar);
  const [{ initializeApp }, f] = await Promise.all([import(V + "firebase-app.js"), import(V + "firebase-firestore.js")]);
  const db = f.getFirestore(initializeApp(FIREBASE));
  if (FIREBASE.emulador) f.connectFirestoreEmulator(db, "127.0.0.1", FIREBASE.emulador);
  f.onSnapshot(f.collection(db, "comprados"), { includeMetadataChanges: true }, (s) => {
    if (!s.metadata.fromCache) aoMudar(new Set(s.docs.map((d) => d.id)));
  }, aoFalhar);
  return {
    teste: false,
    // A transação só grava se ninguém marcou antes. Devolve null se outra pessoa foi mais rápida.
    async marcar(item, nome, recado) {
      const c = f.doc(db, "comprados", item), r = f.doc(f.collection(db, "recados"));
      const ok = await f.runTransaction(db, async (t) => {
        if ((await t.get(c)).exists()) return false;
        t.set(c, { em: f.serverTimestamp() });
        t.set(r, { item, nome, recado, em: f.serverTimestamp() });
        return true;
      });
      return ok ? r.id : null;
    },
    async desfazer(item, recadoId) {
      const b = f.writeBatch(db);
      b.delete(f.doc(db, "comprados", item));
      b.delete(f.doc(db, "recados", recadoId));
      await b.commit();
    },
  };
}

function lojaDeTeste(aoMudar) {
  const K = "presentes-teste";
  let set = new Set();
  try { set = new Set(JSON.parse(localStorage.getItem(K)) || []); } catch {}
  const salvar = () => { try { localStorage.setItem(K, JSON.stringify([...set])); } catch {} aoMudar(new Set(set)); };
  aoMudar(new Set(set));
  return {
    teste: true,
    async marcar(item) { if (set.has(item)) return null; set.add(item); salvar(); return "teste"; },
    async desfazer(item) { set.delete(item); salvar(); },
  };
}
