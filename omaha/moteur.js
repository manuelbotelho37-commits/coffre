/* Moteur du guide PLO4 : données, familles, classement, recommandations.
   Cartes : 0 à 51 = valeur*4 + couleur ; valeur 0 = 2 … 12 = As ; couleur 0 ♠ 1 ♥ 2 ♦ 3 ♣. */
const RG = '23456789TJQKA', RF = ['2','3','4','5','6','7','8','9','10','V','D','R','A'];
const NOMS = ['2','3','4','5','6','7','8','9','10','valet','dame','roi','as'];
const CL = ['♠','♥','♦','♣'], CN = ['pique','cœur','carreau','trèfle'];
const TOTAL = 270725;
/* Places, dans l'ordre de parole. Le code interne désigne une place par le nombre de joueurs qui parlent après elle :
   'UTG' (premier à 6 joueurs) et LJ (troisième à 8) sont donc la même place, avec les mêmes chiffres. U8 et M8 n'existent qu'à 8. */
const P6 = ['UTG','HJ','CO','BTN','SB','BB'], P8 = ['U8','M8',...P6];
const lieux = tb => tb === 6 ? P6 : P8;
const nomp = (p,tb) => tb === 6 ? p : ({U8:'UTG',M8:'MP',UTG:'LJ'}[p] || p);
const posn = (p,tb) => (tb === 6 ? {UTG:'premier à parler',HJ:'deuxième à parler'} : {U8:'premier à parler',M8:'deuxième à parler',UTG:'troisième à parler',HJ:'deux places avant le bouton'})[p] || {CO:'juste avant le bouton',BTN:'bouton',SB:'petite blinde',BB:'grosse blinde'}[p];
const SUITS = {DS:'Deux couleurs assorties',SS:'Une couleur assortie',R:'Quatre couleurs',T:'Trois ou quatre de la même couleur'};
const SUITC = {DS:'2 couleurs',SS:'1 couleur',R:'Aucune',T:'3 ou 4 pareilles'};

/* Guide Upswing Poker « PLO Preflop Guide RFI v4 » : % de mains ouvertes [2 couleurs, 1 couleur, aucune]. */
const GUIDE = {
  UTG:{AA:[100,100,100],KK:[100,78,35],QQ:[87,43,24],JJ:[76,34,15],TT:[57,33,10],PM:[49,14,2],PP:[23,6,1],G0:[90,71,20],G1:[93,49,11],G2:[58,16,4],AG:[100,64,0],AM:[72,25,0],AP:[49,7,0],AX:[69,2,0],XX:[20,1,0]},
  HJ:{AA:[100,100,100],KK:[100,90,55],QQ:[93,61,31],JJ:[83,43,20],TT:[71,36,17],PM:[57,20,3],PP:[32,7,1],G0:[90,78,30],G1:[93,55,15],G2:[61,19,8],AG:[100,77,6],AM:[76,36,0],AP:[57,10,0],AX:[81,10,0],XX:[25,1,0]},
  CO:{AA:[100,100,100],KK:[100,97,88],QQ:[100,77,46],JJ:[93,65,32],TT:[84,59,27],PM:[68,32,6],PP:[45,10,1],G0:[90,80,30],G1:[93,65,22],G2:[67,27,13],AG:[100,99,33],AM:[90,49,2],AP:[76,20,0],AX:[95,30,0],XX:[36,6,0]},
  BTN:{AA:[100,100,100],KK:[100,99,96],QQ:[100,98,86],JJ:[100,92,66],TT:[100,83,63],PM:[90,58,19],PP:[76,28,3],G0:[97,80,40],G1:[94,81,41],G2:[72,48,29],AG:[100,100,100],AM:[100,73,35],AP:[93,43,2],AX:[100,77,6],XX:[60,20,3]},
  SB:{AA:[33,84,93],KK:[49,74,32],QQ:[72,72,50],JJ:[74,67,45],TT:[72,62,44],PM:[73,40,13],PP:[43,8,1],G0:[67,52,30],G1:[72,48,19],G2:[51,39,5],AG:[77,77,25],AM:[74,54,18],AP:[64,15,0],AX:[84,42,0],XX:[39,13,0]}
};
/* U8 et M8 : totaux publiés par OmahaMate pour 8 joueurs à 100 BB. */
const OUV = {U8:12,M8:14,UTG:17.9,HJ:21.8,CO:30.0,BTN:47.2,SB:29.7};
/* Effet du tapis sur le total ouvert (rapport à 100 BB), d'après les totaux publiés par SolvePoker. */
const PROF = {50:{UTG:.95,HJ:.91,CO:.84,BTN:.745,SB:.95},100:{UTG:1,HJ:1,CO:1,BTN:1,SB:1},150:{UTG:.94,HJ:.96,CO:1.01,BTN:1.09,SB:.91}};
for (const k in PROF) PROF[k].U8 = PROF[k].M8 = PROF[k].UTG;
PROF[200] = PROF[300] = PROF[150];
/* Ouvreur face à une surrelance : [% surrelancé à nouveau, % payé] de SES mains ouvertes (SolvePoker). */
const F3 = {
  'CO-BTN':{50:[18,35],100:[15,43],150:[13,56]}, 'BTN-SB':{50:[15,52],100:[8,68],150:[6,83]}, 'BTN-BB':{50:[16,54],100:[8,71],150:[6,85]},
  'HJ-CO':{50:[20,31],100:[16,44],150:[15,55]}, 'UTG-HJ':{50:[22,29],100:[18,43],150:[17,54]}, 'UTG-BTN':{50:[22,30],100:[19,44],150:[17,56]}
};
/* Estimations stratégiques (non calculées par un solveur) : [% relance, % total joué] de toutes les mains, à 100 BB. */
const E_RAISE = {
  HJ:{UTG:[5,8.5]}, CO:{UTG:[5,11],HJ:[6,13]}, BTN:{UTG:[5,16],HJ:[6,19],CO:[8,26]},
  SB:{UTG:[4.5,8],HJ:[5.5,9.5],CO:[7.5,14],BTN:[9,20]},
  BB:{UTG:[4.4,30],HJ:[4.7,33],CO:[7,40],BTN:[10,52],SB:[12,55]}
};
const E_LIMP = {M8:[11,14],UTG:[12.5,16.5],HJ:[15,20],CO:[20,28],BTN:[28,45],SB:[14,42],BB:[14,100]};
const E_RC = {UTG:{UTG:[4,9]}, HJ:{UTG:[4.3,10.5]}, CO:{UTG:[4.5,12]}, BTN:{UTG:[5,21],HJ:[6,25]}, SB:{UTG:[4.5,12],HJ:[5,13.5],CO:[6,16]}, BB:{UTG:[4,38],HJ:[4.5,42],CO:[5.5,48],BTN:[7,54]}};
const E_MULTI = {HJ:{UTG:[4,13]}, CO:{UTG:[4.3,17]}, BTN:{UTG:[4.5,22]}, SB:{UTG:[4,14],HJ:[4.5,16]}, BB:{UTG:[3.5,42],HJ:[4,46],CO:[5,52]}};
E_RAISE.M8 = {UTG:[4.7,7.3]}; E_RAISE.UTG = {UTG:[4.9,7.9]};
/* Face à une ouverture des deux premières places à 8 : on part de la réponse à une ouverture de 17,9 % et on resserre. */
for (const T of [E_RAISE,E_RC,E_MULTI]) for (const h in T) if (T[h].UTG) { const [r,t] = T[h].UTG; T[h].M8 = [r*.92,t*.92]; T[h].U8 = [r*.85,t*.85]; }
/* Réponses publiées par OmahaMate (8 joueurs, 100 BB). */
const MATE = new Set(['BTN-CO','SB-BTN','BB-CO','BB-BTN']);
const E_COLD = {UTG:[2.6,4],HJ:[2.8,4.5],CO:[3,5],BTN:[3,6],SB:[3,4.5],BB:[3,5.5]};

const SIT = {
  open:{n:'Personne n’est entré dans le coup',c:'Personne n’est entré'},
  limp:{n:'Un ou plusieurs joueurs ont juste payé la grosse blinde',c:'Payeurs simples'},
  raise:{n:'Un joueur a relancé',c:'Une relance'},
  rc:{n:'Un joueur a relancé et un autre a payé',c:'Relance et un payeur'},
  multi:{n:'Plusieurs joueurs sont déjà dans le coup (relance et 2 payeurs)',c:'Relance et 2 payeurs'},
  tb:{n:'Un joueur a surrelancé',c:'Surrelance'},
  bb:{n:'Défense de ma grosse blinde',c:'Défense de grosse blinde'}
};
const FAM = [
  {id:'AA',n:'Paires d’as',ex:'As Kh Js Th'},{id:'KK',n:'Paires de rois',ex:'Ks Kh Qs Jh'},{id:'QQ',n:'Paires de dames',ex:'Qs Qh Js Th'},
  {id:'JJ',n:'Paires de valets',ex:'Js Jh Ts 9h'},{id:'TT',n:'Paires de 10',ex:'Ts Th 9s 8h'},{id:'PM',n:'Paires moyennes',d:'9-9 à 6-6',ex:'8s 8h 7s 6h'},
  {id:'PP',n:'Petites paires',d:'5-5 à 2-2',ex:'5s 5h 4s 3h'},{id:'DP',n:'Doubles paires',d:'aussi comptées dans leur plus haute paire',ex:'Ks Kh Js Jh',calc:1},
  {id:'G0',n:'Quatre cartes consécutives',d:'sans as',ex:'Js Th 9s 8h'},{id:'G1',n:'Connectées, une carte manquante',ex:'Js Th 9s 7h'},{id:'G2',n:'Connectées, deux cartes manquantes',d:'un seul grand trou, comme 9-8-5-4',ex:'9s 8h 5s 4h'},
  {id:'AG',n:'As et grosses cartes',d:'deux cartes ou plus entre 10 et R',ex:'As Kh Qs Jh'},{id:'AM',n:'As et cartes moyennes',d:'deux cartes ou plus entre 6 et 9',ex:'As 9h 8s 7h'},{id:'AP',n:'As et petites cartes',d:'deux cartes ou plus entre 2 et 5',ex:'As 5h 4s 3h'},
  {id:'SP',n:'Mains spéculatives',d:'reste jouable au moins au bouton',ex:'Ks Jh 9s 8h',calc:1},{id:'PI',n:'Mains pièges à éviter',d:'cartes sans lien, brelans et carrés en main',ex:'Ks 8h 4d 2c',calc:1}
];
const FN = Object.fromEntries(FAM.map(f => [f.id, f]));

const cv = c => c >> 2, cs = c => c & 3;
const lire = t => RG.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]);
const nom = h => h.map(c => RF[cv(c)] + CL[cs(c)]).join(' ');

const PERM = []; for (let a=0;a<4;a++) for (let b=0;b<4;b++) for (let c=0;c<4;c++) for (let d=0;d<4;d++) if (new Set([a,b,c,d]).size === 4) PERM.push([a,b,c,d]);
const cle = h => { const s = [...h].sort((a,b) => b-a); return ((s[0]*52+s[1])*52+s[2])*52+s[3]; };
function canon(h) { let m = Infinity; for (const p of PERM) { const k = cle(h.map(c => (c & ~3) + p[c & 3])); if (k < m) m = k; } return m; }

function classer(h) {
  const r = h.map(cv).sort((a,b) => b-a), n = Array(13).fill(0), s = [0,0,0,0];
  h.forEach(c => { n[cv(c)]++; s[cs(c)]++; });
  const t = [...s].sort((a,b) => b-a), su = t[0] === 1 ? 'R' : t[0] > 2 ? 'T' : t[1] === 2 ? 'DS' : 'SS';
  const pairs = []; for (let i=12;i>=0;i--) if (n[i] >= 2) pairs.push(i);
  let k;
  if (Math.max(...n) > 2) k = 'BR';
  else if (pairs.length) { const p = pairs[0]; k = {12:'AA',11:'KK',10:'QQ',9:'JJ',8:'TT'}[p] || (p >= 4 ? 'PM' : 'PP'); }
  else if (r[0] === 12) { const f = (a,b) => r.slice(1).filter(x => x >= a && x <= b).length; k = f(8,11) >= 2 ? 'AG' : f(4,7) >= 2 ? 'AM' : f(0,3) >= 2 ? 'AP' : 'AX'; }
  else { const e = r[0]-r[3]-3, g = Math.max(r[0]-r[1], r[1]-r[2], r[2]-r[3]); k = e === 0 ? 'G0' : e === 1 ? 'G1' : e === 2 && g === 3 ? 'G2' : 'XX'; }
  return {k, su, pairs, r, dp: pairs.length === 2};
}

let M = [], IDX = new Map();
function charger(csv) {
  M = csv.trim().split('\n').slice(1).map((l,i) => {
    const [t,n,e1,e3,p] = l.split(','), h = [0,2,4,6].map(j => lire(t.substr(j,2))), c = classer(h);
    const s = [0,0,0,0], a = [0,0,0,0]; h.forEach(x => { s[cs(x)]++; if (cv(x) === 12) a[cs(x)] = 1; });
    const fam = c.k === 'BR' ? 'PI' : c.k === 'AX' || c.k === 'XX' ? (+p <= 47.2 ? 'SP' : 'PI') : c.k;
    return {i, h, n:+n, e1:+e1, e3:+e3, p:+p, k:c.k, su:c.su, dp:c.dp, r:c.r, pairs:c.pairs, fam, nut: s.filter((x,j) => x > 1 && a[j]).length};
  });
  IDX = new Map(M.map(m => [cle(m.h), m]));
}
const trouver = h => IDX.get(canon(h));

/* ---------- Situation valable ? ---------- */
/* Option (straddle) : x.op = son montant en grosses blindes, x.os = la place qui la pose.
   La parole part de la place suivante et l'option parle en dernier, comme une grosse blinde. */
const ordre = x => { const L = lieux(x.tb), i = x.op ? L.indexOf(x.os) : -1; return i < 0 ? L : [...L.slice(i+1), ...L.slice(0,i+1)]; };
/* Situation sans option la plus proche : même nombre de joueurs derrière, tapis compté en options. Estimation. */
function equiv(x) {
  if (!x.op) return x;
  const L = lieux(x.tb), O = ordre(x), m = p => p ? L[O.indexOf(p)] : p, b = (x.reel || x.tapis)/x.op; let pos = m(x.pos);
  /* Deux joueurs derrière, mais sans avoir la position après le flop : plus serré qu'au bouton. */
  if (pos === 'BTN' && x.pos !== 'BTN') pos = x.sit === 'open' || x.sit === 'tb' && x.deja ? 'HJ' : x.sit === 'limp' ? 'CO' : 'SB';
  return {...x, pos, adv:m(x.adv), tapis:palier(b), op:0, os:'', sbr:.5, sit:x.sit === 'bb' && pos !== 'BB' ? 'raise' : x.sit};
}
/* Profondeur étudiée la plus proche du tapis réel. */
const palier = b => b < 71 ? 50 : b < 122 ? 100 : b < 173 ? 150 : b < 245 ? 200 : 300;
function adversaires(x) {
  const L = ordre(x), i = L.indexOf(x.pos);
  if (x.sit === 'raise' || x.sit === 'bb') return L.slice(0,i);
  if (x.sit === 'rc') return L.slice(0,Math.max(0,i-1));
  if (x.sit === 'multi') return L.slice(0,Math.max(0,i-2));
  if (x.sit === 'tb') return x.deja ? L.slice(i+1) : L.slice(1,i);
  return [];
}
function impossible(x) {
  const L = ordre(x), i = L.indexOf(x.pos), N = L.map(p => nomp(p,x.tb)), fin = i === L.length-1, des = k => N.slice(k,-1).join(', ')+' ou '+N[N.length-1];
  if (i < 0) return 'Cette place n’existe pas à 6 joueurs.';
  if (x.sit === 'open' && fin) return 'Si personne n’entre avant toi, tu gagnes le coup sans jouer. Choisis une autre situation.';
  if (x.sit === 'limp' && !i) return N[0]+' parle en premier : personne n’a pu payer avant toi.';
  if ((x.sit === 'raise' || x.sit === 'bb') && !i) return N[0]+' parle en premier : personne n’a pu relancer avant toi. Si on t’a relancé ensuite, choisis « Un joueur a surrelancé ».';
  if (x.sit === 'rc' && i < 2) return 'Il faut au moins deux joueurs avant toi. Choisis '+des(2)+'.';
  if (x.sit === 'multi' && i < 3) return 'Il faut au moins trois joueurs avant toi. Choisis '+des(3)+'.';
  if (x.sit === 'tb' && x.deja && fin) return 'Tu parles en dernier : tu ne peux pas avoir ouvert. Choisis « Non, je n’ai pas relancé ».';
  if (x.sit === 'tb' && !x.deja && i < 2) return 'Il faut un relanceur et un surrelanceur avant toi. Choisis '+des(2)+', ou indique que tu avais relancé.';
  return '';
}

/* Places où rester ne coûte rien : on ne passe jamais. En 5/5, la petite blinde a déjà mis autant que la grosse. */
const gratis = x => x.op ? x.sit === 'limp' && x.pos === x.os : x.sit === 'limp' && x.pos === 'BB' || x.sbr === 1 && x.pos === 'SB' && (x.sit === 'open' || x.sit === 'limp');
/* ---------- Part des mains à jouer ---------- */
function cibles(x) {
  const st = x.tapis, d = {50:[1.2,.95],100:[1,1],150:[.88,1],200:[.75,.97],300:[.65,.94]}[st];
  const strict = x.strict ? .8 : 1;
  const E = (t, src) => { const r = t[0]*d[0], tot = Math.max(t[1]*d[1], r); return {rel:r*strict, tot:tot*strict, src, sur:TOTAL}; };
  if (x.sit === 'open') {
    const m = PROF[st][x.pos], r = OUV[x.pos]*m, tot8 = x.pos === 'U8' || x.pos === 'M8', src = st === 100 ? (tot8 ? 'mate' : 'guide') : st > 150 || tot8 ? 'estim' : 'total';
    if (x.pos === 'SB') return {rel:r*strict, tot:gratis(x) ? 100 : (r+10.9)*strict, src:gratis(x) && src === 'guide' ? 'estim' : src};
    return {rel:r*strict, tot:r*strict, src};
  }
  if (x.sit === 'limp') { const t = E(E_LIMP[x.pos],'estim'); if (gratis(x)) t.tot = 100; return t; }
  if (x.sit === 'raise' || x.sit === 'bb') return E(E_RAISE[x.pos][x.adv], st === 100 && MATE.has(x.pos+'-'+x.adv) ? 'mate' : 'estim');
  if (x.sit === 'rc') return E(E_RC[x.pos][x.adv],'estim');
  if (x.sit === 'multi') return E(E_MULTI[x.pos][x.adv],'estim');
  if (!x.deja) { const t = E_COLD[x.pos]; return {rel:t[0]*strict, tot:t[1]*strict, src:'estim'}; }
  const s = Math.min(st,150), k = x.pos+'-'+x.adv; let v = F3[k], src = v && st <= 150 ? 'total' : 'estim';
  if (!v) {
    if (x.pos === 'SB') v = {50:[18,42],100:[12,50],150:[10,58]};
    else if (x.adv === 'SB' || x.adv === 'BB') v = x.pos === 'CO' ? {50:[17,45],100:[12,57],150:[10,68]} : {50:[21,38],100:[17,50],150:[15,62]};
    else v = x.pos === 'UTG' || x.pos === 'U8' || x.pos === 'M8' ? F3['UTG-BTN'] : F3['HJ-CO'];
  }
  const o = OUV[x.pos]*PROF[st][x.pos];
  return {rel:v[s][0]*o/100*strict, tot:(v[s][0]+v[s][1])*o/100*strict, src, base:o, part:[v[s][0]*strict,v[s][1]*strict]};
}
/* Ordre d'ouverture. À UTG et MP à 8 joueurs, on garde les mains déjà ouvertes en LJ (17,9 %) et on fait passer devant
   celles que le solveur d'OmahaMate y préfère : quatre cartes qui se suivent, puis suites à une carte manquante. */
let ROUV = null;
function ordreOuv(m, pos) {
  if (pos !== 'U8' && pos !== 'M8') return m.p;
  if (!ROUV || ROUV.length !== M.length) {
    ROUV = new Float32Array(M.length); let c = 0;
    const v = o => o.p > OUV.UTG ? 100+o.p : o.k === 'AA' ? o.p*.01 : o.p*(o.k === 'G0' ? .64 : o.k === 'G1' ? .7 : o.dp ? .7 : o.k === 'KK' ? 1.2 : 1);
    for (const [,o] of M.map(o => [v(o),o]).sort((a,b) => a[0]-b[0])) { ROUV[o.i] = (c+o.n/2)*100/TOTAL; c += o.n; }
  }
  return ROUV[m.i];
}
/* Ajuste le rang d'une main au contexte. À l'ouverture : aucun ajustement, on garde le calage sur le guide. */
function poids(m, x, tot = 100) {
  if (x.sit === 'open') return ordreOuv(m, x.pos);
  let f = 1; const run = m.k === 'G0' || m.k === 'G1', st = x.tapis;
  if (st >= 200) { if (m.nut) f *= .88; if (m.su === 'R') f *= m.pairs.length ? 1.3 : 1.2; if (run && m.su === 'DS') f *= .88; }
  if (st === 50) { if (m.k === 'AA' || m.k === 'KK') f *= .8; if (run && m.r[0] < 8) f *= 1.15; }
  if (x.sit === 'limp' || x.sit === 'rc' || x.sit === 'multi') { if (m.nut) f *= .88; if (m.su === 'R') f *= 1.25; if (run && m.su === 'DS') f *= .88; if (m.k === 'PP' && m.su !== 'DS') f *= 1.15; }
  if (x.sit === 'tb') {
    const j = {DS:0,SS:1,T:2,R:3}[m.su];
    const t = {G0:[.35,.4,.5,.7],G1:[.45,.55,.7,1],G2:[.55,.7,.9,1.2],PP:[.5,.6,.8,1],PM:[.6,.85,1,1.4],TT:[.6,.9,1.1,1.8],JJ:[.5,1,1.3,2.5],QQ:[.5,1,1.3,2.5],KK:[.5,1,1.3,2.5],AG:[.6,1.2,1.5,3],AM:[.6,1.4,1.7,3],AP:[.6,1.3,1.6,3],AX:[.7,1.6,2,3]}[m.k];
    if (t) f *= t[j];
  } else if (x.sit !== 'limp' && m.su === 'R') f *= 1.15;
  if (m.k === 'AA') { if (st >= 200 && m.su === 'R' && x.sit !== 'limp' && !(x.sit === 'tb' && !x.deja)) return Math.min(6,tot*.45) + m.p*.1; return m.p*.01; }
  return m.p * f;
}
const CACHE = new Map();
/* Action de chaque groupe de mains : 0 passer, 1 payer (ou parole), 2 relancer ; q = qualité 1 à 5. */
function strategie(x) {
  /* Tu as déjà joué et on te relance : pas de tableau de solveur, on prend la situation connue la plus proche. */
  if (x.rel) {
    const L = ordre(x), y = {...x, rel:'', suite:null, ...(x.rel === 'limp' ? {pos:L[L.length-1],sit:'raise'} : x.rel === 'froid' ? {pos:L[L.length-1],sit:'tb',deja:false} : {sit:'tb',deja:true})}, l = adversaires(y);
    if (!l.includes(y.adv)) y.adv = l[l.length-1]; const s = strategie(y); return {...s, t:{...s.t, src:'estim'}};
  }
  if (x.op) { const s = strategie(equiv(x)); return {...s, t:{...s.t, src:'estim'}}; }
  const id = [x.pos,x.sit,x.adv,x.tapis,x.deja,x.strict,gratis(x)].join();
  if (CACHE.has(id)) return CACHE.get(id);
  const t = cibles(x), A = new Uint8Array(M.length), Q = new Uint8Array(M.length), C = new Float32Array(M.length), fini = x.sit === 'tb' && x.deja;
  const lot = fini ? M.filter(m => ordreOuv(m,x.pos) <= t.base) : M, ord = lot.map(m => [poids(m,x,t.tot), m]).sort((a,b) => a[0]-b[0]);
  if (fini) { Q.fill(5); C.fill(100); }
  const lim = t.tot >= 100 ? 40*(x.strict ? .8 : 1) : t.tot; let c = 0, jr = 0, jp = 0;
  for (const [,m] of ord) {
    const v = x.sit === 'open' ? ordreOuv(m,x.pos) : (c + m.n/2)*100/TOTAL; c += m.n; C[m.i] = v;
    A[m.i] = v <= t.rel ? 2 : v <= t.tot ? 1 : 0; if (A[m.i] === 2) jr += m.n; else if (A[m.i]) jp += m.n;
    const q = v/lim; Q[m.i] = q <= .4 ? 1 : q <= .8 ? 2 : q <= 1 ? 3 : q <= 1.3 ? 4 : 5;
  }
  const s = {A, Q, C, t, lim, pr:jr*100/TOTAL, pp:jp*100/TOTAL};
  if (CACHE.size > 60) CACHE.clear(); CACHE.set(id, s); return s;
}
/* Montants, en grosses blindes. x.sbr : petite blinde (0,5 par défaut) ; x.np : nombre de payeurs simples ;
   x.moi : mon tapis ; x.caves : caves connues des autres joueurs ; x.reel : tapis effectif, qui sert au conseil ;
   x.mise : mise totale de l'adversaire si elle est connue, sinon relance au pot. */
/* Déroule les actions dans l'ordre, en Pot Limit. suite = [[place, 'c' paye | 'r' relance | 'p' passe, montant total ou 0 = maximum]] */
function derouler(x, suite) {
  const c = x.op || 1, m = {SB:x.sbr == null ? .5 : x.sbr, BB:1}, log = [], tapis = x.moi || x.reel || x.tapis, cave = p => p === x.pos ? tapis : (x.caves && x.caves[p]) || Infinity;
  if (x.op) m[x.os] = (m[x.os] || 0)+c; let niv = c, pas = c, n = 0; const pot = () => Object.values(m).reduce((s,v) => s+v,0);
  for (const [p,k,v] of suite) {
    const d = m[p] || 0, h = cave(p); let min = 0, max = 0;
    if (k === 'c') m[p] = Math.max(d,Math.min(niv,h));
    if (k === 'r') { max = Math.max(d,Math.min(niv+pot()+niv-d,h)); min = Math.min(niv+pas,max); m[p] = v ? Math.min(Math.max(v,min),max) : max; if (m[p] > niv) { pas = Math.max(pas,m[p]-niv); niv = m[p]; } n++; }
    log.push({p,k,min,max,v:m[p] || 0,n});
  }
  return {m, log, niv, n, pot:pot(), tapis};
}
function mise(x) {
  if (x.suite) {
    const s = derouler(x,x.suite), deja = s.m[x.pos] || 0, payer = Math.max(0,Math.min(s.niv,s.tapis)-deja), rel = Math.min(s.niv+s.pot+s.niv-deja,s.tapis);
    return {payer, rel, pot:s.pot, a:s.niv, deja, tapis:s.tapis, tout:rel >= s.tapis-1e-9, suit:s.niv >= s.tapis};
  }
  const sb = x.sbr == null ? .5 : x.sbr, c = x.op || 1, b = p => (p === 'SB' ? sb : p === 'BB' ? 1 : 0) + (x.op && p === x.os ? c : 0), tapis = x.moi || x.reel || x.tapis,
    cave = p => p === x.pos ? tapis : (x.caves && x.caves[p]) || Infinity;
  const B = sb+1+(x.op || 0);
  let pot = B, a = c, deja = b(x.pos), min = 0, max = 0, prem = null, o1 = 0, max1 = 0;
  /* Une mise adverse ne dépasse jamais ni le pot, ni la cave du joueur. */
  const borne = (v,n,h) => v ? Math.min(Math.max(v,Math.min(n,h)),h) : h;
  if (x.sit === 'limp') pot = B + (x.np || 1)*c;
  if (x.sit === 'raise' || x.sit === 'bb' || x.sit === 'rc' || x.sit === 'multi') {
    min = 2*c; max = 2*c + B - b(x.adv); a = borne(x.mise,min,Math.min(max,cave(x.adv))); pot = B + a - b(x.adv) + (x.sit === 'rc' ? a : x.sit === 'multi' ? 2*a : 0);
  }
  if (x.sit === 'tb') {
    const o = x.deja ? x.pos : ordre(x)[0]; prem = o; max1 = Math.min(2*c + B - b(o), cave(o)); o1 = max1; const p1 = B + o1 - b(o);
    min = 2*o1-c; max = o1 + p1 + o1 - b(x.adv); a = borne(x.mise,min,Math.min(max,cave(x.adv))); pot = p1 + a - b(x.adv); if (x.deja) deja = o1;
  }
  const payer = Math.max(0, Math.min(a,tapis) - deja), rel = Math.min(a + pot + a - deja, tapis);
  return {prem, o1, max1, min1:Math.min(2*c,max1), payer, rel, pot, a, min, max, deja, tapis, tout: rel >= tapis-1e-9, suit: a >= tapis, tous: a >= cave(x.adv)};
}

/* ---------- Analyse d'une main ---------- */
const FLOPS = []; for (let a=0;a<13;a++) for (let b=a+1;b<13;b++) for (let c=b+1;c<13;c++) FLOPS.push([a,b,c]);
const SUITE = []; for (let t=4;t<13;t++) SUITE.push([t,[t,t-1,t-2,t-3,t-4]]); SUITE.push([3,[3,2,1,0,12]]);
const PARFLOP = FLOPS.map(f => SUITE.filter(([,v]) => f.every(x => v.includes(x))).map(([t,v]) => [t, v.filter(x => !f.includes(x))]).sort((a,b) => b[0]-a[0]));
function quintes(r) { let n = 0, m = 0; for (const p of PARFLOP) { const i = p.findIndex(([,b]) => r.includes(b[0]) && r.includes(b[1])); if (i >= 0) { n++; if (i === 0) m++; } } return {n, m}; }
const QMAX = quintes([9,8,7,6]).n;
function analyse(h) {
  const m = trouver(h), r = [...new Set(m.r)], q = quintes(r), parc = [0,1,2,3].map(s => h.filter(c => cs(c) === s).map(cv).sort((a,b) => b-a));
  const plus = [], moins = [], dom = [];
  const coul = parc.map((v,s) => ({v,s})).filter(o => o.v.length > 1);
  const max = coul.filter(o => o.v[0] === 12), sec = coul.filter(o => o.v[0] === 11), bas = coul.filter(o => o.v[0] < 11);
  const h2 = m.pairs[0];
  if (m.k === 'AA') plus.push('Une paire d’as : la meilleure paire possible avant le flop.');
  else if (m.k !== 'BR' && h2 >= 9) plus.push('Une grosse paire de '+NOMS[h2]+'s, qui peut faire un très gros brelan.');
  if (m.dp) plus.push('Deux paires en main : deux fois plus de chances de toucher un brelan.');
  if (max.length) plus.push('Tirage à la couleur maximale à '+max.map(o => CN[o.s]).join(' et à ')+'.');
  if (m.su === 'DS') plus.push('Deux couleurs assorties : beaucoup plus de tirages.');
  const pq = (q.n + q.m) / (2*QMAX);
  if (pq >= .6) plus.push('Quatre cartes qui se suivent bien : gros tirages à la quinte.');
  else if (pq >= .35) plus.push('Cartes assez proches pour faire des quintes.');
  if (!m.pairs.length && m.r[3] >= 8) plus.push('Quatre grosses cartes : tes paires et tes quintes sont hautes.');
  const T = [0,1,2,3].map(s => parc[s].length); const tri = Math.max(...T);
  if (m.k === 'BR') moins.push('Trois ou quatre cartes identiques : tu ne peux en utiliser que deux, les autres sont perdues et te retirent tes chances de brelan.');
  if (tri === 3) moins.push('Trois cartes de la même couleur : tu ne peux en jouer que deux, et tu bloques une de tes cartes gagnantes.');
  if (tri === 4) moins.push('Quatre cartes de la même couleur : tu bloques toi-même deux des cartes dont tu as besoin.');
  if (m.su === 'R') moins.push('Aucune couleur assortie : jamais de tirage couleur.');
  const isol = h.filter(c => !(parc[cs(c)].length > 1) && m.r.filter(v => v === cv(c)).length === 1 && Math.min(...h.filter(o => o !== c).map(o => { const a = cv(c), b = cv(o), d = Math.abs(a-b); return a === 12 && b < 4 ? b+1 : b === 12 && a < 4 ? a+1 : d; })) >= 4);
  if (isol.length) moins.push(isol.length > 1 ? 'Cartes isolées ('+nom(isol)+') : elles n’aident ni la quinte ni la couleur.' : 'Carte isolée ('+nom(isol)+') : elle n’aide ni la quinte ni la couleur. Tu joues presque à trois cartes contre quatre.');
  const loin = h.filter(c => cv(c) < 12 && parc[cs(c)].length > 1 && m.r.filter(v => v === cv(c)).length === 1 && Math.min(...h.filter(o => o !== c).map(o => { const v = cv(o), d = Math.abs(cv(c)-v); return v === 12 && cv(c) < 4 ? cv(c)+1 : d; })) >= 4);
  if (loin.length && !isol.length) moins.push(loin.length > 1 ? 'Cartes éloignées des autres ('+nom(loin)+') : elles aident la couleur, pas la quinte.' : 'Carte éloignée des autres ('+nom(loin)+') : elle aide la couleur, pas la quinte.');
  if (pq < .2) moins.push('Très peu de quintes possibles.');
  if (m.pairs.length && h2 <= 3) moins.push('Petite paire : ton brelan sera souvent battu par un brelan plus haut.');
  if (!max.length && coul.length) dom.push((sec.length ? 'Couleur au roi : seul l’as la bat, mais méfie-toi des grosses mises.' : 'Couleur à '+[...bas].sort((a,b) => b.v[0]-a.v[0]).map(o => (o.v[0] === 10 ? 'la ' : 'hauteur ')+NOMS[o.v[0]])[0]+' : souvent battue par une couleur plus haute.'));
  if (m.pairs.length && h2 < 12 && m.k !== 'BR') dom.push(h2 >= 9 ? 'Dominée par les paires supérieures, surtout les as.' : 'Brelan bas : risque de perdre un gros pot contre un brelan plus haut.');
  if (!m.pairs.length && q.n && q.m/q.n < .6 && pq >= .2) dom.push('Tes quintes ne sont maximales que '+Math.round(100*q.m/q.n)+' % du temps : attention à la quinte plus haute.');
  if (m.k === 'AA' && m.su === 'R') dom.push('Paire d’as sèche : elle s’améliore rarement. Évite les gros pots après le flop avec une simple paire.');
  if (!dom.length && !max.length) dom.push('Tu gagnerais surtout avec une paire ou deux paires, vite battues en Omaha.');
  if (!dom.length) dom.push('Peu de risques : tes tirages visent surtout les meilleures combinaisons.');
  if (!plus.length) plus.push('Aucun point fort marquant.');
  if (!moins.length) moins.push('Aucun défaut marquant.');
  return {m, q, pq, plus, moins, dom, max:max.length, coul:coul.length, sec:sec.length};
}
