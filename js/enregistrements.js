// Enregistrements au micro, gardés dans le navigateur (IndexedDB, qui accepte les fichiers audio).
// Un enregistrement = { id, chanson, date (ISO), duree (secondes), type, audio (Blob) }

const BASE = "ocarina-studio";
const MAGASIN = "enregistrements";

function ouvrir() {
  return new Promise((resoudre, rejeter) => {
    const req = indexedDB.open(BASE, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MAGASIN)) {
        db.createObjectStore(MAGASIN, { keyPath: "id" }).createIndex("chanson", "chanson");
      }
    };
    req.onsuccess = () => resoudre(req.result);
    req.onerror = () => rejeter(req.error);
  });
}

async function transaction(mode, action) {
  const db = await ouvrir();
  return new Promise((resoudre, rejeter) => {
    const tx = db.transaction(MAGASIN, mode);
    const res = action(tx.objectStore(MAGASIN));
    tx.oncomplete = () => resoudre(res?.result);
    tx.onerror = () => rejeter(tx.error);
  });
}

export async function enregistrementsDe(chanson) {
  const liste = await transaction("readonly", (m) => m.index("chanson").getAll(chanson));
  return (liste || []).sort((a, b) => b.date.localeCompare(a.date));
}

export function sauver(enr) {
  return transaction("readwrite", (m) => m.put(enr));
}

export function supprimer(id) {
  return transaction("readwrite", (m) => m.delete(id));
}

export function microDisponible() {
  return !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
}

// Démarre un enregistrement. Renvoie un objet avec arreter() qui donne l'enregistrement fini.
export async function demarrer(chanson) {
  const flux = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((t) => MediaRecorder.isTypeSupported?.(t)) || "";
  const enregistreur = new MediaRecorder(flux, type ? { mimeType: type } : undefined);
  const morceaux = [];
  enregistreur.addEventListener("dataavailable", (e) => e.data.size && morceaux.push(e.data));
  const debut = Date.now();
  enregistreur.start();
  return {
    debut,
    arreter() {
      return new Promise((resoudre) => {
        enregistreur.addEventListener(
          "stop",
          async () => {
            flux.getTracks().forEach((p) => p.stop());
            const audio = new Blob(morceaux, { type: enregistreur.mimeType || type || "audio/mp4" });
            const enr = {
              id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
              chanson,
              date: new Date(debut).toISOString(),
              duree: (Date.now() - debut) / 1000,
              type: audio.type,
              audio,
            };
            await sauver(enr);
            resoudre(enr);
          },
          { once: true },
        );
        enregistreur.stop();
      });
    },
    annuler() {
      enregistreur.stop();
      flux.getTracks().forEach((p) => p.stop());
    },
  };
}
