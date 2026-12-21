// Détection de la hauteur jouée au micro (méthode YIN simplifiée).

const MIN_HZ = 200;
const MAX_HZ = 2000;

// Renvoie la fréquence en Hz, ou null si le son est trop faible ou pas assez net.
export function detecterFrequence(signal, frequenceEchantillonnage, seuilVolume = 0.01) {
  let rms = 0;
  for (let i = 0; i < signal.length; i++) rms += signal[i] * signal[i];
  rms = Math.sqrt(rms / signal.length);
  if (rms < seuilVolume) return null;

  const tauMin = Math.floor(frequenceEchantillonnage / MAX_HZ);
  const tauMax = Math.min(Math.floor(frequenceEchantillonnage / MIN_HZ), Math.floor(signal.length / 2));
  const taille = signal.length - tauMax;
  const d = new Float32Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let somme = 0;
    for (let i = 0; i < taille; i++) {
      const delta = signal[i] - signal[i + tau];
      somme += delta * delta;
    }
    d[tau] = somme;
  }
  // Différence normalisée cumulée
  const dn = new Float32Array(tauMax + 1);
  let cumul = 0;
  dn[0] = 1;
  for (let tau = 1; tau <= tauMax; tau++) {
    cumul += d[tau];
    dn[tau] = cumul ? (d[tau] * tau) / cumul : 1;
  }
  const SEUIL = 0.15;
  let tau = -1;
  for (let t = tauMin + 1; t < tauMax; t++) {
    if (dn[t] < SEUIL) {
      while (t + 1 < tauMax && dn[t + 1] < dn[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return null;
  // Interpolation parabolique pour plus de précision
  const a = dn[tau - 1];
  const b = dn[tau];
  const c = dn[tau + 1] ?? b;
  const decalage = (a - c) / (2 * (a - 2 * b + c) || 1);
  return frequenceEchantillonnage / (tau + (Number.isFinite(decalage) ? decalage : 0));
}

// Fréquence -> hauteur MIDI (avec décimales). 69 = La 440.
export function midiDepuisFrequence(f, diapason = 440) {
  return 69 + 12 * Math.log2(f / diapason);
}

export function frequenceDepuisMidi(m, diapason = 440) {
  return diapason * 2 ** ((m - 69) / 12);
}

// Ouvre le micro et appelle surMesure({ frequence, midi, volume } ou null, volume, instant) environ 30 fois par seconde.
export async function ecouterMicro(contexte, surMesure, { intervalle = 30 } = {}) {
  const flux = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  if (contexte.state === "suspended") await contexte.resume();
  const source = contexte.createMediaStreamSource(flux);
  const analyseur = contexte.createAnalyser();
  analyseur.fftSize = 2048;
  source.connect(analyseur);
  const tampon = new Float32Array(analyseur.fftSize);
  let actif = true;
  let dernier = 0;
  const boucle = (t) => {
    if (!actif) return;
    if (t - dernier >= intervalle) {
      dernier = t;
      analyseur.getFloatTimeDomainData(tampon);
      const f = detecterFrequence(tampon, contexte.sampleRate);
      // Volume sur les ~20 dernières millisecondes : on voit ainsi les petits silences
      // entre deux notes pareilles (coup de langue).
      let volume = 0;
      const court = Math.min(tampon.length, Math.round(contexte.sampleRate * 0.02));
      for (let i = tampon.length - court; i < tampon.length; i++) volume += tampon[i] * tampon[i];
      volume = Math.sqrt(volume / court);
      // Énergie des aigus (différence entre échantillons voisins) : un « sss » est surtout aigu,
      // alors que le bruit d'une pièce est surtout grave.
      let aigus = 0;
      for (let i = 1; i < tampon.length; i++) {
        const d = tampon[i] - tampon[i - 1];
        aigus += d * d;
      }
      aigus = Math.sqrt(aigus / (tampon.length - 1));
      surMesure(f ? { frequence: f, midi: midiDepuisFrequence(f), volume } : null, volume, t, aigus);
    }
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
  return () => {
    actif = false;
    source.disconnect();
    flux.getTracks().forEach((p) => p.stop());
  };
}
