/* ---------- les motifs des skins : des papiers découpés, dessinés par le jeu lui-même ---------- */
// Chaque motif est un carreau de 100 sur 100 qui se raccorde à lui-même. Pour en ajouter un, une fiche suffit :
// id : trois lettres, à ne jamais changer (les joueurs le gardent) ; n : nom ; r : rareté, 0 à 3 ; e : côté du carreau sur l'arme, en mètres ;
// t : [pièces sombres, poignée] ; f : [rugosité, métal] ; d : le dessin (g : pinceau, o : outils) ; l : ce qui brille ou ce qui est en métal
// (rouge : lumière, vert : métal), avec h : {c : couleur de la lumière, t : part de la couleur du motif, p : [vitesse, ampleur, vague], f : glissement, b : reflet qui passe}
const RARETES = [
  {n: 'Commun', c: '#d3c8ae'},
  {n: 'Rare', c: '#7f9fb6'},
  {n: 'Épique', c: '#c9923f'},
  {n: 'Légendaire', c: '#b5472f'}
];
// outils de dessin, tirés toujours de la même façon pour un même motif
function outils(g, id) {
  let s = 7;
  for (const c of id) s = (s * 31 + c.charCodeAt(0) * 977) % 2147483647;
  const a = (x = 1, y) => {
      s = (s * 16807) % 2147483647;
      const u = s / 2147483647;
      return y === undefined ? u * x : x + u * (y - x);
    },
    o = {
      a,
      un: l => l[floor(a(l.length))],
      fond(c) {
        g.fillStyle = c;
        g.fillRect(-1, -1, 102, 102);
      },
      poly(l, c) {
        g.fillStyle = c;
        g.beginPath();
        l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.fill();
      },
      rond(x, y, r, c, r2 = r, t = 0) {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x, y, r, r2, t, 0, 7);
        g.fill();
      },
      trait(l, e, c, bout = 'round') {
        g.strokeStyle = c;
        g.lineWidth = e;
        g.lineCap = bout;
        g.lineJoin = 'round';
        g.beginPath();
        l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
      },
      // dessine f autour de (x, y), et aussi de l'autre côté si cela dépasse du carreau
      a_(x, y, r, f, t = 0, k = 1) {
        for (const u of [-100, 0, 100])
          for (const v of [-100, 0, 100]) {
            if (x + u + r < 0 || x + u - r > 100 || y + v + r < 0 || y + v - r > 100) continue;
            g.save();
            g.translate(x + u, y + v);
            g.rotate(t);
            g.scale(k, k);
            f(u, v);
            g.restore();
          }
      },
      // une tache découpée aux ciseaux
      tache: (r, n = 9, ec = 0.35) =>
        Array.from({length: n}, (_, i) => {
          const q = r * (1 - ec * a()),
            w = ((i + a(0.5)) / n) * 2 * PI;
          return [cos(w) * q, sin(w) * q];
        }),
      // points bien répartis : chacun à l'écart des autres, bords compris
      semis(n, d) {
        const l = [];
        for (let k = 0; l.length < n && k < n * 60; k++) {
          const x = a(100),
            y = a(100),
            loin = ([u, v]) => hypot(min(abs(u - x), 100 - abs(u - x)), min(abs(v - y), 100 - abs(v - y)));
          if (l.every(p => loin(p) > d)) l.push([x, y]);
        }
        return l;
      },
      // le plan partagé entre des points : chaque cellule est rendue comme un polygone, un peu rentrée de r
      cellules(l, r) {
        const tous = l.flatMap(([x, y], i) => [-100, 0, 100].flatMap(u => [-100, 0, 100].map(v => [x + u, y + v, i])));
        return l.map(([x, y], i) => {
          let p = [
            [x - 90, y - 90],
            [x + 90, y - 90],
            [x + 90, y + 90],
            [x - 90, y + 90]
          ];
          for (const [u, v, j] of tous) {
            const dx = u - x,
              dy = v - y,
              d = hypot(dx, dy);
            if (d < 1e-6 || d > 130) continue;
            const c = d / 2 - r,
              q = [];
            p.forEach((A_, k) => {
              const B = p[(k + 1) % p.length],
                da = ((A_[0] - x) * dx + (A_[1] - y) * dy) / d - c,
                db = ((B[0] - x) * dx + (B[1] - y) * dy) / d - c;
              if (da <= 0) q.push(A_);
              if (da * db < 0) q.push([lerp(A_[0], B[0], da / (da - db)), lerp(A_[1], B[1], da / (da - db))]);
            });
            p = q;
            if (j === i && !p.length) break;
          }
          return {p, x, y};
        });
      }
    };
  return o;
}
const fleurs_ = {
  // un coquelicot vu de dessus : quatre pétales, un cœur noir
  coquelicot(o, r, l) {
    for (let i = 0; i < 4; i++) {
      const w = (i * PI) / 2 + 0.4;
      o.rond(cos(w) * r * 0.45, sin(w) * r * 0.45, r * 0.62, l[i % 2], r * 0.52, w + PI / 2);
    }
    o.rond(0, 0, r * 0.3, '#2a1a20');
    for (let i = 0; i < 8; i++) o.rond(cos(i * 0.785) * r * 0.42, sin(i * 0.785) * r * 0.42, r * 0.055, '#2a1a20');
  },
  epi(o, h, c, c2) {
    o.trait(
      [
        [0, h * 0.95],
        [0, -h * 0.1]
      ],
      h * 0.05,
      c2
    );
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) {
        const y = -h * 0.02 - i * h * 0.13;
        o.rond(s * h * 0.075, y, h * 0.055, i % 2 ? c : c2, h * 0.1, s * 0.5);
      }
    o.rond(0, -h * 0.84, h * 0.05, c, h * 0.11);
  }
};
const MOTIFS = [
  /* communs */
  {
    id: 'vic',
    n: 'Vichy',
    r: 0,
    e: 0.085,
    t: ['#2c2328', '#6e2c2b'],
    f: [0.72, 0],
    d(g, o) {
      o.fond('#eadfc8');
      g.fillStyle = 'rgba(158,58,46,.56)';
      for (const k of [0, 50]) {
        g.fillRect(k, 0, 25, 100);
        g.fillRect(0, k, 100, 25);
      }
    }
  },
  {
    id: 'mar',
    n: 'Marinière',
    r: 0,
    e: 0.09,
    t: ['#1b2233', '#25304a'],
    f: [0.72, 0],
    d(g, o) {
      o.fond('#e7dfcd');
      g.fillStyle = '#2b3a59';
      for (let i = 0; i < 4; i++) g.fillRect(i * 25, 0, 11, 100);
    }
  },
  {
    id: 'boc',
    n: 'Bocage',
    r: 0,
    e: 0.26,
    t: ['#262a22', '#3a4230'],
    f: [0.8, 0],
    d(g, o) {
      o.fond('#66704a');
      for (const [c, n, r] of [
        ['#8d8a5c', 9, 17],
        ['#454f34', 11, 16],
        ['#2c3227', 8, 11]
      ])
        for (const [x, y] of o.semis(n, 19))
          o.a_(x, y, r * 1.6, () => o.poly(T_, c), o.a(6), 1, (T_ = o.tache(r, 10, 0.45).map(([u, v]) => [u * 1.5, v * 0.8])));
    }
  },
  {
    id: 'bru',
    n: 'Brume',
    r: 0,
    e: 0.26,
    t: ['#262d36', '#46545f'],
    f: [0.8, 0],
    d(g, o) {
      o.fond('#93a3aa');
      for (const [c, n, r] of [
        ['#c2c9c4', 8, 16],
        ['#667a86', 10, 16],
        ['#41505d', 8, 10]
      ])
        for (const [x, y] of o.semis(n, 19))
          o.a_(x, y, r * 1.9, () => o.poly(T_, c), 0, 1, (T_ = o.tache(r, 10, 0.4).map(([u, v]) => [u * 1.8, v * 0.6])));
    }
  },
  {
    id: 'sil',
    n: 'Sillons',
    r: 0,
    e: 0.13,
    t: ['#2e2519', '#6d4f2c'],
    f: [0.78, 0],
    d(g, o) {
      o.fond('#b88c4c');
      for (let i = 0; i < 8; i++) {
        const y = i * 12.5 + 3,
          l = [];
        for (let x = -2; x <= 102; x += 2) l.push([x, y + 3.4 * sin((x / 100) * 2 * PI + (i % 2) * 0.7)]);
        o.trait(l, 5.4, i % 2 ? '#8a6230' : '#977039', 'butt');
        o.trait(
          l.map(([x, v]) => [x, v - 2.6]),
          1.2,
          '#d9b170',
          'butt'
        );
      }
    }
  },
  {
    id: 'tui',
    n: 'Tuiles',
    r: 0,
    e: 0.14,
    t: ['#2a2122', '#6b3a2c'],
    f: [0.74, 0],
    d(g, o) {
      const q = ['#a9573c', '#b9674a', '#94452f', '#c27a58', '#a04f39'];
      o.fond('#6e3325');
      for (let y = 8; y >= -1; y--)
        for (let x = -1; x < 6; x++) {
          const c = q[(((x + 5) % 5) * 3 + ((y + 8) % 8) * 2 + ((((x + 5) % 5) * ((y + 8) % 8)) % 3)) % 5],
            u = x * 20 + (y % 2 ? 10 : 0) + 10,
            v = y * 12.5;
          g.fillStyle = '#5b281d';
          g.beginPath();
          g.ellipse(u, v + 8.4, 9.9, 11, 0, 0, PI);
          g.rect(u - 9.9, v - 6, 19.8, 14.4);
          g.fill();
          g.fillStyle = c;
          g.beginPath();
          g.ellipse(u, v + 7, 9.3, 10.4, 0, 0, PI);
          g.rect(u - 9.3, v - 6, 18.6, 13);
          g.fill();
        }
    }
  },
  {
    id: 'ard',
    n: 'Ardoise',
    r: 0,
    e: 0.15,
    t: ['#20252e', '#37424f'],
    f: [0.55, 0.1],
    d(g, o) {
      const q = ['#55616e', '#64717d', '#495460', '#6f7d87', '#525d68'];
      o.fond('#2f3742');
      for (let y = 0; y < 8; y++)
        for (let x = -1; x < 5; x++) {
          const u = x * 25 + (y % 2) * 12.5;
          o.poly(
            [
              [u + 0.7, y * 12.5],
              [u + 24.3, y * 12.5],
              [u + 24.3, y * 12.5 + 9],
              [u + 21, y * 12.5 + 11.6],
              [u + 4, y * 12.5 + 11.6],
              [u + 0.7, y * 12.5 + 9]
            ],
            q[(((x + 4) % 4) * 2 + y * 3) % 5]
          );
        }
    }
  },
  {
    id: 'pai',
    n: 'Paille tressée',
    r: 0,
    e: 0.11,
    t: ['#33281a', '#7b5a2f'],
    f: [0.85, 0],
    d(g, o) {
      o.fond('#8a6633');
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          const dir = (x + y) % 2;
          for (let k = 0; k < 4; k++) {
            const c = ['#dcb96f', '#c9a255', '#e6c987', '#d0ab5e'][(k + x * 2 + y) % 4],
              u = x * 25 + 0.8,
              v = y * 25 + 0.8;
            g.fillStyle = c;
            dir ? g.fillRect(u, v + k * 6, 23.4, 5.1) : g.fillRect(u + k * 6, v, 5.1, 23.4);
          }
        }
    }
  },
  {
    id: 'cor',
    n: 'Corbeau',
    r: 0,
    e: 0.15,
    t: ['#15171c', '#22252d'],
    f: [0.42, 0.25],
    d(g, o) {
      o.fond('#1d2027');
      for (let y = 9; y >= -1; y--)
        for (let x = -1; x < 6; x++) {
          const u = x * 20 + (y % 2 ? 10 : 0) + 10,
            v = y * 10 + 2;
          o.rond(u, v, 9.6, ['#323a4a', '#272d39', '#3c4659'][((x + 5) % 5) % 3], 13);
          o.trait(
            [
              [u, v - 4],
              [u, v + 12]
            ],
            0.9,
            '#6b7a96'
          );
          for (const s of [-1, 1])
            for (let k = 0; k < 3; k++)
              o.trait(
                [
                  [u, v + 3 + k * 3],
                  [u + s * 5.5, v - 0.5 + k * 3]
                ],
                0.6,
                '#51607c'
              );
        }
    }
  },
  /* rares */
  {
    id: 'coq',
    n: 'Coquelicots',
    r: 1,
    e: 0.17,
    t: ['#232a2a', '#3c4d40'],
    f: [0.72, 0],
    d(g, o) {
      o.fond('#48594a');
      for (const [x, y] of o.semis(22, 15)) o.a_(x, y, 20, () => fleurs_.epi(o, 15, '#d9b978', '#a98a4e'), o.a(-0.5, 0.5));
      for (const [x, y] of o.semis(13, 21)) {
        const r = o.a(8, 12.5);
        o.a_(x, y, r * 1.3, () => fleurs_.coquelicot(o, r, ['#c24a35', '#a83a2b']), o.a(6));
      }
    }
  },
  {
    id: 'lav',
    n: 'Lavande',
    r: 1,
    e: 0.17,
    t: ['#262434', '#514a6c'],
    f: [0.75, 0],
    d(g, o) {
      o.fond('#8d86a8');
      for (const [x, y] of o.semis(26, 14.5)) {
        const q = o.un([
          ['#5b4f86', '#7a6ba6'],
          ['#6d5f9a', '#a99bc9'],
          ['#4c4274', '#6d5f9a']
        ]);
        o.a_(
          x,
          y,
          16,
          () => {
            o.trait(
              [
                [0, 13],
                [0, -8]
              ],
              1.1,
              '#54684c'
            );
            for (let i = 0; i < 5; i++) for (const s of [-1, 1]) o.rond(s * 2, 1 - i * 3, 2.3, q[(i + (s > 0)) % 2], 1.7, s * 0.6);
            o.rond(0, -14, 1.5, q[1], 2.4);
          },
          o.a(-0.35, 0.35)
        );
      }
    }
  },
  {
    id: 'ton',
    n: 'Tournesols',
    r: 1,
    e: 0.18,
    t: ['#1f2634', '#2f3c56'],
    f: [0.72, 0],
    d(g, o) {
      o.fond('#34445f');
      for (const [x, y] of o.semis(13, 22)) {
        const r = o.a(10, 14);
        o.a_(
          x,
          y,
          r * 1.2,
          () => {
            for (let i = 0; i < 14; i++) {
              const w = (i / 14) * 2 * PI;
              o.rond(cos(w) * r * 0.7, sin(w) * r * 0.7, r * 0.36, i % 2 ? '#e0b04c' : '#cf9636', r * 0.15, w);
            }
            o.rond(0, 0, r * 0.45, '#4a2f22');
            o.rond(0, 0, r * 0.26, '#6a432c');
          },
          o.a(6)
        );
      }
      for (const [x, y] of o.semis(20, 13)) o.a_(x, y, 3, () => o.rond(0, 0, 1.6, '#6d8292'));
    }
  },
  {
    id: 'vig',
    n: 'Vigne',
    r: 1,
    e: 0.17,
    t: ['#271c26', '#4b2a3a'],
    f: [0.66, 0],
    d(g, o) {
      o.fond('#4f2c3c');
      const feuille = (r, c, c2) => {
        o.poly(
          Array.from({length: 15}, (_, i) => {
            const w = (i / 15) * 2 * PI - PI / 2,
              q = r * (i % 3 === 0 ? 1 : i % 3 === 1 ? 0.62 : 0.7);
            return [cos(w) * q, sin(w) * q];
          }),
          c
        );
        for (let i = 0; i < 5; i++) {
          const w = (i / 5) * 2 * PI - PI / 2;
          o.trait(
            [
              [0, 0],
              [cos(w) * r * 0.78, sin(w) * r * 0.78]
            ],
            0.7,
            c2
          );
        }
      };
      for (const [x, y] of o.semis(14, 20)) o.a_(x, y, 14, () => feuille(12, '#6f7f4c', '#50603a'), o.a(6));
      for (const [x, y] of o.semis(8, 27))
        o.a_(x, y, 16, () => {
          for (let j = 0; j < 5; j++)
            for (let i = 0; i < 5 - j; i++) {
              const u = (i - (4 - j) / 2) * 4.4,
                v = -7 + j * 4;
              o.rond(u, v, 2.7, '#3a2244');
              o.rond(u - 0.3, v - 0.3, 2.2, j % 2 ? '#7a4a7e' : '#8c5a8a');
              o.rond(u - 0.9, v - 0.9, 0.65, '#cfa9c4');
            }
        });
    }
  },
  {
    id: 'car',
    n: 'Carreaux de ciment',
    r: 1,
    e: 0.13,
    t: ['#212a3a', '#34465f'],
    f: [0.55, 0],
    d(g, o) {
      o.fond('#e2d8c2');
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          g.save();
          g.translate(i * 50 + 25, j * 50 + 25);
          for (const [x, y] of [
            [-25, -25],
            [25, -25],
            [25, 25],
            [-25, 25]
          ]) {
            g.save();
            g.beginPath();
            g.rect(-25, -25, 50, 50);
            g.clip();
            o.rond(x, y, 21, '#34506e');
            o.rond(x, y, 15, '#e2d8c2');
            o.rond(x, y, 10, '#b0553d');
            g.restore();
          }
          for (let k = 0; k < 4; k++) {
            g.rotate(PI / 2);
            o.poly(
              [
                [0, 0],
                [4.5, -7],
                [0, -17],
                [-4.5, -7]
              ],
              '#c9973f'
            );
          }
          o.rond(0, 0, 3, '#34506e');
          g.restore();
        }
      g.strokeStyle = 'rgba(70,64,58,.55)';
      g.lineWidth = 0.9;
      for (const k of [0, 50, 100]) {
        o.trait(
          [
            [k, 0],
            [k, 100]
          ],
          0.9,
          '#a79d8a',
          'butt'
        );
        o.trait(
          [
            [0, k],
            [100, k]
          ],
          0.9,
          '#a79d8a',
          'butt'
        );
      }
    }
  },
  {
    id: 'pla',
    n: 'Plan du village',
    r: 1,
    e: 0.17,
    t: ['#262a2a', '#5a6a4e'],
    f: [0.75, 0],
    d(g, o) {
      o.fond('#8b9c68');
      for (const [x, y] of o.semis(9, 24)) o.a_(x, y, 22, () => o.poly(T_, '#d3b064'), 0, 1, (T_ = o.tache(15, 8, 0.3)));
      const onde = (y, a, e, c, vert) => {
        const l = [];
        for (let x = -2; x <= 102; x += 2) {
          const v = y + a * sin((x / 100) * 2 * PI);
          l.push(vert ? [v, x] : [x, v]);
        }
        o.trait(l, e, c, 'butt');
      };
      onde(78, 7, 9, '#6f93a6');
      onde(30, 6, 7.5, '#efe4c8');
      onde(60, -8, 6.5, '#efe4c8', 1);
      onde(18, 5, 4, '#efe4c8', 1);
      for (const [x, y, w, h, t] of [
        [30, 16, 11, 8, 0.2],
        [44, 18, 8, 10, 0.1],
        [70, 17, 14, 9, -0.15],
        [84, 42, 9, 12, 0.1],
        [36, 44, 13, 9, 0.25],
        [70, 46, 8, 8, 0],
        [6, 44, 9, 9, 0.2],
        [40, 60, 9, 8, -0.2],
        [88, 62, 10, 8, 0.2],
        [6, 92, 11, 8, 0.1],
        [72, 92, 9, 9, 0.2]
      ])
        o.a_(
          x,
          y,
          14,
          () => {
            g.fillStyle = '#7c3526';
            g.fillRect(-w / 2, -h / 2, w, h);
            g.fillStyle = '#b25a41';
            g.fillRect(-w / 2, -h / 2, w, h / 2);
          },
          t
        );
      for (const [x, y] of o.semis(16, 12)) o.a_(x, y, 3, () => o.rond(0, 0, 2.1, '#556b45'));
    }
  },
  {
    id: 'aff',
    n: 'Vieilles affiches',
    r: 1,
    e: 0.22,
    t: ['#24272f', '#6b4a3a'],
    f: [0.85, 0],
    d(g, o) {
      o.fond('#cdbf9f');
      const q = ['#97402f', '#e6decb', '#c9a45a', '#3b4f63', '#7d8f83', '#1e2636', '#d9c9a4', '#a85f48'];
      [...o.semis(26, 13)].forEach(([x, y], i) => {
        const c = q[i % q.length],
          l = o.tache(o.a(13, 21), 6, 0.35),
          t = 'TZAKEXR8'[i % 8],
          d_ = o.a(-0.5, 0.5);
        o.a_(x, y, 24, () => {
          o.poly(
            l.map(([u, v]) => [u * 1.07 + 0.5, v * 1.07 + 0.6]),
            'rgba(40,34,30,.35)'
          );
          o.poly(l, c);
          if (i % 2) return;
          g.save();
          g.clip();
          g.rotate(d_);
          g.fillStyle = ['#e6decb', '#97402f', '#1e2636'][(i / 2) % 3] === c ? '#c9a45a' : ['#e6decb', '#97402f', '#1e2636'][(i / 2) % 3];
          g.font = '900 22px "Arial Black",sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(t, 0, 0);
          g.restore();
        });
      });
    }
  },
  {
    id: 'hir',
    n: 'Hirondelles',
    r: 1,
    e: 0.19,
    t: ['#1f2838', '#3c5266'],
    f: [0.7, 0],
    d(g, o) {
      o.fond('#8fabb4');
      for (const [x, y] of o.semis(7, 27))
        o.a_(x, y, 24, () => {
          g.fillStyle = '#dfe0d2';
          g.beginPath();
          g.ellipse(0, 0, 16, 4.6, 0, 0, 7);
          g.ellipse(-5, -3.4, 7, 5, 0, 0, 7);
          g.ellipse(5, -2.4, 6, 4, 0, 0, 7);
          g.fill();
        });
      for (const [x, y] of o.semis(12, 20)) {
        const s = o.a() < 0.5 ? -1 : 1;
        o.a_(
          x,
          y,
          14,
          () => {
            g.scale(s, 1);
            g.fillStyle = '#26324a';
            g.beginPath();
            g.moveTo(-3, 1);
            g.quadraticCurveTo(-1, -8, -12, -11);
            g.quadraticCurveTo(-3, -10, 3, -2);
            g.quadraticCurveTo(7, -2.6, 8.5, 0);
            g.quadraticCurveTo(5, 2, 2, 1.8);
            g.quadraticCurveTo(0, 8, -6, 12);
            g.quadraticCurveTo(-2, 6, -2.5, 2.4);
            g.lineTo(-12, 4);
            g.lineTo(-6, 1.4);
            g.lineTo(-13, -0.5);
            g.closePath();
            g.fill();
            o.rond(5.4, 0.2, 1.3, '#b0553d');
          },
          o.a(-0.6, 0.6)
        );
      }
    }
  },
  /* épiques */
  {
    id: 'vit',
    n: 'Vitrail',
    r: 2,
    e: 0.22,
    t: ['#191b22', '#2d3140'],
    f: [0.3, 0.1],
    d(g, o) {
      o.fond('#14161c');
      const q = ['#b8432f', '#2f6f8f', '#d9a33c', '#3f7f57', '#7a4a86', '#e0cf9a', '#245070', '#c46a33'];
      o.cellules(o.semis(26, 12.5), 0.9).forEach(({p, x, y}, i) => {
        for (const u of [-100, 0, 100])
          for (const v of [-100, 0, 100]) {
            const l = p.map(([a, b]) => [a + u, b + v]);
            if (!l.some(([a, b]) => a > -2 && a < 102 && b > -2 && b < 102)) continue;
            o.poly(l, q[(i * 3 + floor(x / 30)) % 8]);
            o.poly(
              l.map(([a, b]) => [lerp(a, x + u - 2, 0.42), lerp(b, y + v - 2, 0.42)]),
              'rgba(255,246,220,.2)'
            );
          }
      });
    },
    l(g, o) {
      o.cellules(o.semis(26, 12.5), 1.6).forEach(({p}) => {
        for (const u of [-100, 0, 100])
          for (const v of [-100, 0, 100])
            o.poly(
              p.map(([a, b]) => [a + u, b + v]),
              '#8a0000'
            );
      });
    },
    h: {c: '#000000', t: 1, p: [0.7, 0.35, 9]}
  },
  {
    id: 'kin',
    n: 'Porcelaine et or',
    r: 2,
    e: 0.2,
    t: ['#22283a', '#dcd4c2'],
    f: [0.28, 0],
    d(g, o) {
      o.fond('#ebe5d6');
      for (const [x, y] of o.semis(13, 20))
        o.a_(
          x,
          y,
          12,
          () => {
            o.trait(
              [
                [0, 9],
                [2, 2],
                [0, -3]
              ],
              1,
              '#5272a0'
            );
            for (const s of [-1, 1]) o.rond(s * 3, 4, 3.4, '#6f8fb8', 1.4, s * 0.7);
            for (let i = 0; i < 5; i++) o.rond(cos(i * 1.257) * 3, -4 + sin(i * 1.257) * 3, 2.1, '#35568c');
            o.rond(0, -4, 1.3, '#ebe5d6');
          },
          o.a(6)
        );
      kintsugi(g, o, '#c8963a', 1);
    },
    l: (g, o) => kintsugi(g, o, '#00ff00', 1.05),
    h: {c: '#000000', t: 0, p: [1, 0, 0]}
  },
  {
    id: 'ncl',
    n: 'Nuit claire',
    r: 2,
    e: 0.2,
    t: ['#10131f', '#1c2440'],
    f: [0.5, 0.1],
    d(g, o) {
      o.fond('#172040');
      for (const [c, n, r] of [
        ['rgba(66,84,146,.6)', 14, 26],
        ['rgba(122,112,186,.45)', 12, 19],
        ['rgba(206,160,190,.4)', 9, 12]
      ])
        for (let i = 0; i < n; i++) {
          const x = o.a(100),
            y = 50 + 20 * sin((x / 100) * 2 * PI) + o.a(-9, 9);
          o.a_(x, y, r * 1.5, () => o.poly(T_, c), 0, 1, (T_ = o.tache(r * o.a(0.6, 1), 9, 0.4)));
        }
      etoiles_(g, o, 1);
    },
    l: (g, o) => etoiles_(g, o, 0),
    h: {c: '#dfe8ff', t: 0, p: [2.3, 0.75, 60]}
  },
  {
    id: 'vag',
    n: 'Grandes vagues',
    r: 2,
    e: 0.17,
    t: ['#182236', '#28405a'],
    f: [0.5, 0],
    d(g, o) {
      o.fond('#e4ddca');
      for (let y = -1; y < 9; y++)
        for (let x = -1; x < 5; x++) {
          const u = x * 25 + (y % 2 ? 12.5 : 0) + 12.5,
            v = y * 12.5 + 12.5;
          for (const [r, c] of [
            [12.6, '#e4ddca'],
            [11.4, '#2f5470'],
            [9, '#e4ddca'],
            [7.7, '#4c8393'],
            [5.2, '#e4ddca'],
            [3.8, (x + y) % 3 ? '#2f5470' : '#b9503a']
          ])
            o.rond(u, v, r, c);
        }
    }
  },
  {
    id: 'tig',
    n: 'Tigre de paille',
    r: 2,
    e: 0.23,
    t: ['#1d1a1a', '#3a2b20'],
    f: [0.6, 0],
    d(g, o) {
      o.fond('#d5973f');
      for (let i = 0; i < 9; i++) o.a_(o.a(100), o.a(100), 22, () => o.poly(T_, '#e5b76a'), 0, 1, (T_ = o.tache(14, 8, 0.4)));
      for (let i = 0; i < 9; i++)
        for (const s of [0, 1]) {
          const x = i * 11.1 + o.a(-2, 2),
            y = s * 50 + o.a(-10, 10) + (i % 2) * 24,
            h = o.a(17, 25),
            w = o.a(2.4, 4),
            b = o.a(-7, 7);
          o.a_(x, y, 30, () => {
            g.fillStyle = '#231c1c';
            g.beginPath();
            g.moveTo(b, -h);
            g.quadraticCurveTo(w + 2, -h * 0.2, w, h * 0.1);
            g.quadraticCurveTo(w * 0.6, h * 0.6, -b * 0.6, h);
            g.quadraticCurveTo(-w, h * 0.3, -w, 0);
            g.quadraticCurveTo(-w + 1, -h * 0.5, b, -h);
            g.fill();
          });
        }
    }
  },
  {
    id: 'pcb',
    n: 'Vieux PC',
    r: 2,
    e: 0.145,
    t: ['#171d1c', '#26443a'],
    f: [0.42, 0.1],
    d: (g, o) => carteMere(g, o, 1),
    l: (g, o) => carteMere(g, o, 0),
    h: {c: '#ff5b2e', t: 0, p: [3.1, 0.8, 50]}
  },
  {
    id: 'tap',
    n: 'Tapisserie',
    r: 2,
    e: 0.16,
    t: ['#2a1a20', '#5d2730'],
    f: [0.8, 0],
    d(g, o) {
      o.fond('#7d2f34');
      const losange = (x, y, r, c) =>
        o.poly(
          [
            [x, y - r],
            [x + r, y],
            [x, y + r],
            [x - r, y]
          ],
          c
        );
      for (const [x, y] of [
        [0, 0],
        [100, 0],
        [0, 100],
        [100, 100],
        [50, 50]
      ]) {
        losange(x, y, 46, '#c69a4a');
        losange(x, y, 42.5, '#5b2029');
        losange(x, y, 36, '#8d3a3a');
        for (let k = 0; k < 8; k++) {
          const w = (k / 8) * 2 * PI;
          o.rond(x + cos(w) * 11, y + sin(w) * 11, k % 2 ? 6.2 : 8, k % 2 ? '#d9b466' : '#e6d6b0', k % 2 ? 2.2 : 3.2, w);
        }
        o.rond(x, y, 5, '#2f4a5e');
        o.rond(x, y, 2.2, '#e6d6b0');
        for (let k = 0; k < 4; k++) {
          const w = (k / 4) * 2 * PI;
          o.rond(x + cos(w) * 25, y + sin(w) * 25, 2.6, '#d9b466');
        }
      }
      for (const [x, y] of [
        [50, 0],
        [0, 50],
        [100, 50],
        [50, 100]
      ]) {
        o.rond(x, y, 3.4, '#e6d6b0');
        o.rond(x, y, 1.7, '#2f4a5e');
      }
    }
  },
  /* légendaires : ils vivent */
  {
    id: 'bra',
    n: 'Braises',
    r: 3,
    e: 0.24,
    t: ['#131215', '#231c1c'],
    f: [0.75, 0],
    d(g, o) {
      o.fond('#e2622a');
      o.cellules(o.semis(30, 11), 0.85).forEach(({p, x, y}, i) => {
        for (const u of [-100, 0, 100])
          for (const v of [-100, 0, 100]) {
            const l = p.map(([a, b]) => [a + u, b + v]);
            o.poly(l, ['#241e20', '#2c2526', '#1d191b'][i % 3]);
            o.poly(
              l.map(([a, b]) => [lerp(a, x + u - 1, 0.35), lerp(b, y + v - 1.5, 0.35)]),
              'rgba(96,78,74,.35)'
            );
          }
      });
    },
    l(g, o) {
      o.fond('#ff0000');
      o.cellules(o.semis(30, 11), 0.5).forEach(({p, x, y}) => {
        for (const u of [-100, 0, 100])
          for (const v of [-100, 0, 100])
            for (const [k, c] of [
              [0, '#4a0000'],
              [0.14, '#160000'],
              [0.34, '#000000']
            ])
              o.poly(
                p.map(([a, b]) => [lerp(a, x, k) + u, lerp(b, y, k) + v]),
                c
              );
      });
    },
    h: {c: '#ff6a1e', t: 0, p: [1.6, 0.55, 13], v: 3}
  },
  {
    id: 'aur',
    n: 'Aurore',
    r: 3,
    e: 0.23,
    t: ['#0f1520', '#16303a'],
    f: [0.35, 0.2],
    d(g, o) {
      o.fond('#12222f');
      voiles_(g, o, ['#2f8f80', '#49c79c', '#6a6fc4', '#b06fc0', '#2a7f95']);
      for (const [x, y] of o.semis(30, 9)) o.a_(x, y, 1, () => o.rond(0, 0, 0.5, '#cfe4dc'));
    },
    l: (g, o) => voiles_(g, o, ['#a00000', '#ff0000', '#b00000', '#d00000', '#800000']),
    h: {c: '#000000', t: 1, p: [0.9, 0.5, 7], f: [0.035, 0], v: 2.4}
  },
  {
    id: 'lun',
    n: 'Pleine lune',
    r: 3,
    e: 0.2,
    t: ['#0f1322', '#232c4d'],
    f: [0.4, 0.25],
    d(g, o) {
      o.fond('#1d2747');
      for (const [x, y] of o.semis(9, 22))
        o.a_(x, y, 30, () => o.poly(T_, '#26335a'), 0, 1, (T_ = o.tache(18, 9, 0.3).map(([u, v]) => [u * 1.4, v * 0.4])));
      lunes_(g, o, 1);
      etoiles_(g, o, 1, 20);
    },
    l(g, o) {
      lunes_(g, o, 0);
      etoiles_(g, o, 0, 20);
    },
    h: {c: '#cfdcff', t: 0, p: [1.3, 0.45, 10], b: 0.5, v: 1.3}
  },
  {
    id: 'dor',
    n: 'Moisson d’or',
    r: 3,
    e: 0.13,
    t: ['#2a2013', '#6e4f1e'],
    f: [0.24, 0.95],
    d(g, o) {
      o.fond('#eeb950');
      for (const [x, y] of o.semis(17, 17)) {
        const t = o.a(-0.5, 0.5);
        o.a_(x + 0.7, y + 0.8, 20, () => fleurs_.epi(o, 17, '#8a5f22', '#8a5f22'), t);
        o.a_(x, y, 20, () => fleurs_.epi(o, 17, '#ffe7ab', '#f8d27a'), t);
      }
    },
    h: {c: '#ffe2a0', t: 0, p: [1, 0, 0], b: 1.5}
  },
  {
    id: 'ora',
    n: 'Orage',
    r: 3,
    e: 0.19,
    t: ['#12151d', '#2a3342'],
    f: [0.45, 0.2],
    d(g, o) {
      o.fond('#2b3546');
      for (const [c, n, r] of [
        ['#374559', 9, 18],
        ['#222a38', 9, 15],
        ['#485871', 7, 9]
      ])
        for (const [x, y] of o.semis(n, 20))
          o.a_(x, y, r * 2, () => o.poly(T_, c), 0, 1, (T_ = o.tache(r, 11, 0.3).map(([u, v]) => [u * 1.7, v * 0.7])));
      eclairs_(g, o, ['#dfeaff', 1.5]);
    },
    l: (g, o) => {
      eclairs_(g, o, ['#3a0000', 5]);
      eclairs_(g, o, ['#ff0000', 1.7]);
    },
    h: {c: '#9fc4ff', t: 0, p: [5.3, 0.9, 5], v: 3.2}
  }
];
let T_; // la dernière tache découpée, la même de part et d'autre d'un raccord
// des fêlures réparées à l'or
function kintsugi(g, o, c, k) {
  let s = 11;
  const a = (x, y) => {
    s = (s * 16807) % 2147483647;
    return x + (s / 2147483647) * (y - x);
  };
  for (const [x0, y0, x1, y1] of [
    [0, 20, 100, 20],
    [35, 0, 35, 100],
    [35, 20, 100, 72],
    [0, 72, 35, 88],
    [68, 47, 78, 100],
    [78, 0, 70, 20]
  ]) {
    const l = [[x0, y0]];
    for (let i = 1; i < 7; i++) l.push([lerp(x0, x1, i / 7) + a(-3.5, 3.5), lerp(y0, y1, i / 7) + a(-3.5, 3.5)]);
    l.push([x1, y1]);
    o.trait(l, 2.2 * k, c);
    o.a_(l[3][0], l[3][1], 3, () => o.rond(0, 0, 1.9 * k, c));
  }
}
function etoiles_(g, o, jour, n = 46) {
  let s = 91;
  const a = (x, y) => {
    s = (s * 16807) % 2147483647;
    return x + (s / 2147483647) * (y - x);
  };
  for (let i = 0; i < n; i++) {
    const x = a(0, 100),
      y = a(0, 100),
      r = i % 7 === 0 ? 2.6 : a(0.5, 1);
    o.a_(x, y, 4, () => {
      if (r < 2) return o.rond(0, 0, r, jour ? '#e9ecf4' : '#d00000');
      o.poly(
        Array.from({length: 8}, (_, k) => {
          const w = (k / 8) * 2 * PI,
            q = k % 2 ? r * 0.28 : r;
          return [cos(w) * q, sin(w) * q];
        }),
        jour ? '#fff3cf' : '#ff0000'
      );
    });
  }
}
function lunes_(g, o, jour) {
  for (const [x, y, r, d] of [
    [24, 26, 13, 0],
    [72, 20, 8.5, 5],
    [50, 62, 8.5, -5],
    [86, 74, 12, 0],
    [14, 82, 7, 4]
  ])
    o.a_(x, y, r + 1, () => {
      if (!jour && !d) o.rond(0, 0, r * 1.12, '#300000');
      o.rond(0, 0, r, jour ? '#dfe3ea' : '#8c5000');
      if (d) return o.rond(d, -1, r * 0.92, jour ? '#1d2747' : '#000000');
      if (!jour) return;
      for (const [u, v, q] of [
        [-0.35, -0.3, 0.24],
        [0.25, 0.1, 0.3],
        [-0.2, 0.42, 0.17],
        [0.4, -0.45, 0.13]
      ])
        o.rond(u * r, v * r, q * r, '#b9c0cc');
    });
}
function voiles_(g, o, l) {
  let s = 47;
  const a = (x, y) => {
    s = (s * 16807) % 2147483647;
    return x + (s / 2147483647) * (y - x);
  };
  for (let i = 0; i < 46; i++) {
    const x = (i / 46) * 100 + a(-2, 2),
      y = 50 + 26 * sin((x / 100) * 4 * PI) + a(-6, 6),
      h = a(30, 62),
      w = a(1.6, 3.6);
    for (const [u, v] of [-100, 0, 100].flatMap(u => [-100, 0, 100].map(v => [u, v]))) {
      const q = g.createLinearGradient(0, y + v - h, 0, y + v + h * 0.3);
      q.addColorStop(0, l[i % 5] + '00');
      q.addColorStop(0.75, l[i % 5]);
      q.addColorStop(1, l[i % 5] + '00');
      g.fillStyle = q;
      g.fillRect(x + u - w, y + v - h, w * 2, h * 1.3);
    }
  }
}
function eclairs_(g, o, [c, e]) {
  let s = 23;
  const a = (x, y) => {
    s = (s * 16807) % 2147483647;
    return x + (s / 2147483647) * (y - x);
  };
  const tire = (x, y, h, w, n) => {
    const l = [[x, y]];
    for (let i = 1; i <= n; i++) l.push([x + w * (i / n) + a(-4, 4), y + (h * i) / n]);
    for (const u of [-100, 0, 100])
      for (const v of [-100, 0, 100])
        o.trait(
          l.map(([p, q]) => [p + u, q + v]),
          e,
          c
        );
    return l;
  };
  for (const [x, y, w] of [
    [18, 4, 12],
    [63, 40, -14]
  ]) {
    const l = tire(x, y, 62, w, 8);
    tire(...l[3], 20, 14, 4);
    tire(...l[5], 17, -12, 4);
  }
}
// une carte mère : pistes, puces et petites lampes ; jour : ses couleurs, sinon ce qui brille et ce qui est en métal
function carteMere(g, o, jour) {
  const or = jour ? '#c79a45' : '#00e000',
    piste = jour ? '#3f8266' : '#000000';
  if (jour) o.fond('#245243');
  const t = (l, e = 1.5) => {
    o.trait(l, e, piste, 'butt');
    for (const p of [l[0], l[l.length - 1]])
      if (p.every(v => v > 3 && v < 97)) {
        o.rond(...p, 1.9, or);
        o.rond(...p, 0.8, jour ? '#16332a' : '#000000');
      }
  };
  for (let i = 0; i < 6; i++)
    t([
      [0, 8 + i * 4],
      [24 + i * 3, 8 + i * 4],
      [36 + i * 3, 20 + i * 4],
      [36 + i * 3, 42]
    ]);
  for (let i = 0; i < 5; i++)
    t([
      [66 + i * 4, 100],
      [66 + i * 4, 78 - i * 3],
      [80 + i * 2, 64 - i * 3],
      [100, 64 - i * 3]
    ]);
  for (let i = 0; i < 5; i++)
    t([
      [0, 64 - i * 3],
      [14 + i * 2, 64 - i * 3],
      [20 + i * 2, 70 - i * 3],
      [20 + i * 2, 88]
    ]);
  for (let i = 0; i < 5; i++)
    t([
      [66 + i * 4, 0],
      [66 + i * 4, 14 + i * 2]
    ]);
  const puce = (x, y, w, h, n) => {
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        g.fillStyle = or;
        g.fillRect(x - w / 2 + ((i + 0.5) * w) / n - 0.7, y + s * (h / 2 + 1) - 1.2, 1.4, 2.4);
      }
    g.fillStyle = jour ? '#20242a' : '#000000';
    g.fillRect(x - w / 2, y - h / 2, w, h);
    if (jour) {
      g.fillStyle = '#353b44';
      g.fillRect(x - w / 2 + 1.5, y - h / 2 + 1.5, w - 3, h * 0.28);
      o.rond(x - w / 2 + 3, y + h / 2 - 3, 0.9, '#8d949c');
    }
  };
  puce(46, 52, 25, 17, 9);
  puce(84, 38, 15, 11, 5);
  puce(46, 88, 18, 9, 6);
  for (const [x, y] of [
    [8, 40],
    [16, 42],
    [88, 88],
    [96, 86]
  ]) {
    o.rond(x, y, 3.1, jour ? '#20242a' : '#00a000');
    if (jour) o.rond(x, y, 2.3, '#9aa4ab');
  }
  for (const [x, y] of [
    [60, 30],
    [68, 30],
    [10, 78],
    [76, 92]
  ])
    o.rond(x, y, 1.7, jour ? '#ff8a5a' : '#ff0000');
}
// peint un motif sur un canevas de n points de côté ; quoi : d (ses couleurs) ou l (ce qui brille)
function peindre(id, n, quoi = 'd') {
  const m = MOTIF[id],
    c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = c.height = n;
  g.scale(n / 100, n / 100);
  if (quoi === 'l') {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 100, 100);
  }
  m[quoi](g, outils(g, id));
  return c;
}
const MOTIF = Object.fromEntries(MOTIFS.map((m, i) => [m.id, Object.assign(m, {num: i + 1})]));
