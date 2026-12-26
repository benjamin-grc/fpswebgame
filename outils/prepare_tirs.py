"""Découpe « The Free Firearm Sound Library » pour le jeu.
Usage : python3 outils/prepare_tirs.py DOSSIER_DE_LA_BANQUE
Pour chaque arme : tir_* (coup sec, stéréo), echo_* (écho naturel du lieu, stéréo), loin_* (détonation à distance, mono)."""
import subprocess, sys, glob, os
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
SR = 44100; OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sons')
# nom : enregistrement proche, enregistrement à distance, nombre de coups gardés, renfort des graves en dB
ARMES = {'ar15': ('D_32P', 'D_24P', 2, 3), 'mosin': ('M_21P', 'M_26P', 3, 5), 'ppq': ('X_39P', 'X_31P', 3, 3), 'nova': ('O_21P', 'O_17P', 2, 5), 'm45': ('G_31P', 'G_20P', 3, 3),
         'ak47': ('C_28P', 'C_31P', 4, 4), 'sks': ('U_14P', 'U_19P', 4, 4), 'tikka': ('W_29P', 'W_24P', 2, 4), 'sw642': ('V_27P', 'V_22P', 2, 4), 'model12': ('K_22P', 'K_17P', 2, 6)}

def lire(nom):
    f = glob.glob(os.path.join(sys.argv[1], '**', nom + '.wav'), recursive=True)[0]
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ar', '96000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
    # la pression du souffle descend sous 20 Hz : inaudible, mais elle mange tout le niveau
    return sosfilt(butter(3, 38, 'hp', fs=96000, output='sos'), x, axis=0)

def coups(x):
    m = np.abs(x).max(1); w = 96; e = m[:len(m) // w * w].reshape(-1, w).max(1); s = .3 * e.max(); r = []; i = 0
    while i < len(e):
        if e[i] > s:
            a = i * w; seuil = .06 * m[a:a + 400].max(); d = max(0, a - 300); r.append(d + int(np.argmax(m[d:a + 400] > seuil))); i += 1200  # un coup par 1,2 s au plus
        else: i += 1
    return r

def suiveur(y, att, rel):
    m = np.abs(y).max(1) if y.ndim > 1 else np.abs(y); o = np.empty(len(m)); e = 0; ka = 1 - np.exp(-1 / (att * SR)); kr = 1 - np.exp(-1 / (rel * SR))
    for i, v in enumerate(m): e += (v - e) * (ka if v > e else kr); o[i] = e
    return o

def dense(y, force, rel, plafond):
    """Remonte ce qui suit la détonation, comme l'oreille (et comme les prises de son de film)."""
    y = y / np.abs(y).max(); e = np.maximum(suiveur(y, .0004, rel), 1e-5); g = np.minimum(plafond, (e / e.max()) ** -force); return y * (g[:, None] if y.ndim > 1 else g)

def grave(y, db): return y + (10 ** (db / 20) - 1) * sosfilt(butter(1, 170, 'lp', fs=SR, output='sos'), y, axis=0)
def centre(y): return y * (np.sqrt((y ** 2).mean()) / np.sqrt((y ** 2).mean(0)))  # même force à gauche et à droite
def fondu(y, a, b):
    y = y.copy(); n, k = int(a * SR), int(b * SR); c = (slice(None), None) if y.ndim > 1 else slice(None)
    if n: y[:n] *= np.linspace(0, 1, n)[c]
    if k: y[-k:] *= (np.cos(np.linspace(0, np.pi, k)) * .5 + .5)[c]
    return y
def sr(y): return resample_poly(y, 147, 320, axis=0)
def ecrire(nom, i, y, debit):
    y = np.clip(y, -1, 1).astype(np.float32); ch = y.shape[1] if y.ndim > 1 else 1
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-b:a', debit, '-map_metadata', '-1', os.path.join(OUT, f'{nom}-{i}.mp3')], input=y.tobytes(), check=True)

if __name__ == '__main__':
    for f in glob.glob(os.path.join(OUT, 'tir_*')) + glob.glob(os.path.join(OUT, 'echo_*')) + glob.glob(os.path.join(OUT, 'loin_*')): os.remove(f)
    for nom, (pres, dist, n, db) in ARMES.items():
        x = lire(pres); cs = coups(x)[:n]
        for i, a in enumerate(cs):
            y = centre(sr(x[max(0, a - 60):a + int(.16 * 96000)])); y = grave(dense(y, .5, .02, 9), db); y = np.tanh(y / np.abs(y).max() * 1.9)
            ecrire('tir_' + nom, i, fondu(y * .92 / np.abs(y).max(), 0, .05), '192k')
        for i, a in enumerate(cs[:1]):
            y = centre(sr(x[a + int(.115 * 96000):a + int(1.75 * 96000)])); y = dense(y, .22, .12, 4); ecrire('echo_' + nom, i, fondu(y * .9 / np.abs(y).max(), .012, .5), '96k')
        x = lire(dist); fs = coups(x)[:2]; ecarts = []
        for i, a in enumerate(fs):
            # une balle supersonique claque avant la détonation ; le jeu calcule déjà ce claquement, on part donc de la détonation
            m = np.abs(x[a:a + 6000]).max(1); e = m[:5952].reshape(-1, 96).max(1); s = [k for k in range(12, 55) if e[k] > .35 * m.max() and e[k] > 4 * e[max(6, k - 6):k - 1].min()]; dec = s[0] * 96 - 96 if s else 0; a += dec; ecarts.append(round(dec / 96))
            y = sr(x[max(0, a - 60):a + int(1.45 * 96000)]).mean(1); y = grave(dense(y, .3, .05, 5), db); y = np.tanh(y / np.abs(y).max() * 1.7); ecrire('loin_' + nom, i, fondu(y * .92 / np.abs(y).max(), .0006, .55), '80k')
        print(nom.ljust(8), 'coups proches', len(cs), '| à distance', len(fs), '| claquement avant la détonation (ms)', ecarts)
