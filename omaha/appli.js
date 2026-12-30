{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
const fr = (n,d=1) => Number(n).toLocaleString('fr-FR',{minimumFractionDigits:0,maximumFractionDigits:d}), pc = (n,d=1) => fr(n,d)+' %';
const QN = ['','Excellente main','Bonne main','Jouable selon la situation','Marginale','À éviter'];
const CLEF = 'omaha.etat';
const NEUF = () => ({v:1, t:0, tb:8, sb:2, bb:4, tours:[{a:{},m:null}], st:0, mise:0, np:1, cv:{}, os:'', op:0, dev:'$', pos:'CO', sit:'open', adv:null, tapis:100, deja:true, strict:false, main:[48,44,41,37], fav:[], hist:[], fs:'', fa:'', fam:'', cmp:[], err:[], jr:[], quiz:{n:0,ok:0,trop:0,manque:0,pos:{}}, qm:'open'});
const ENS = {tb:[8,6], pos:P8, sit:Object.keys(SIT), tapis:[50,100,150,200,300]};
const BLINDES = [[1,2],[2,4],[5,5]];
const eu = v => { v = Math.round(v*100)/100; return v.toLocaleString('fr-FR',{minimumFractionDigits:Number.isInteger(v) ? 0 : 2,maximumFractionDigits:2})+' '+E.dev; };
const nb = t => { const v = parseFloat(String(t).replace(/[\s€$]/g,'').replace(',','.')); return Number.isFinite(v) && v > 0 && v <= 1e8 ? Math.round(v*100)/100 : 0; };
/* Un montant en BB, affiché en dollars dès que les blindes sont connues. */
const nu = v => eu(v).slice(0,-2);
const somme = v => E.bb ? eu(v*E.bb) : fr(v)+' BB';
const blindes = () => `${nu(E.sb)}/${eu(E.bb)}`;
/* Ne garde que des valeurs connues : une sauvegarde abîmée ne doit jamais bloquer l'appli. */
function propre(o) {
  const n = NEUF(); if (!o || typeof o !== 'object') return n;
  for (const k in ENS) if (ENS[k].includes(o[k])) n[k] = o[k];
  if (!lieux(n.tb).includes(n.pos)) n.pos = 'UTG'; if (P8.includes(o.adv)) n.adv = o.adv; n.deja = o.deja !== false; n.strict = o.strict === true; n.t = +o.t || 0;
  const arg = (v,m) => Number.isFinite(v) && v > 0 && v <= m ? Math.round(v*100)/100 : 0;
  if (o.bb === 0) n.bb = n.sb = 0; else if (arg(o.bb,1e5) && arg(o.sb,1e5) && o.sb <= o.bb) { n.bb = arg(o.bb,1e5); n.sb = arg(o.sb,1e5); }
  if (o.dev === '€') n.dev = '€'; if (n.bb && P8.slice(0,-2).includes(o.os) && arg(o.op,1e5) > n.bb) { n.os = o.os; n.op = arg(o.op,1e5); }
  if (n.bb && o.cv && typeof o.cv === 'object') for (const p of P8) if (arg(o.cv[p],1e8)) n.cv[p] = arg(o.cv[p],1e8);
  if (n.bb) { n.st = arg(o.st,1e8); n.mise = arg(o.mise,1e8); if (n.st) n.tapis = palier(n.st/n.bb); } if ([1,2,3,4].includes(o.np)) n.np = o.np;
  const main = m => Array.isArray(m) && m.length <= 4 && m.every(c => Number.isInteger(c) && c >= 0 && c < 52) && new Set(m).size === m.length;
  if (main(o.main)) n.main = [...o.main];
  for (const k of ['fav','hist']) if (Array.isArray(o[k])) n[k] = o[k].filter(m => main(m) && m.length === 4).slice(0,k === 'fav' ? 500 : 12);
  if (o.quiz) { for (const k of ['n','ok','trop','manque']) n.quiz[k] = Math.max(0, o.quiz[k]|0); for (const p of P8) { const a = o.quiz.pos && o.quiz.pos[p]; if (Array.isArray(a)) n.quiz.pos[p] = [a[0]|0, a[1]|0, a[2]|0]; } }
  if (main(o.cmp) && o.cmp.length === 4) n.cmp = [...o.cmp];
  const sit = x => Array.isArray(x) && x.length > 4 && x.length < 10 && P8.includes(x[0]) && ENS.sit.includes(x[1]) && (x[2] === null || P8.includes(x[2])) && ENS.tapis.includes(x[3]) && (!x[7] || P8.slice(0,-2).includes(x[7]) && x[8] > 1 && x[8] < 1e4) && !impossible({tb:x[5] === 8 ? 8 : 6,pos:x[0],sit:x[1],deja:!!x[4],os:x[7]||'',op:x[7] ? x[8] : 0});
  const ok4 = q => q && main(q.h) && q.h.length === 4 && sit(q.x);
  if (Array.isArray(o.err)) n.err = o.err.filter(ok4).slice(0,200).map(q => ({h:[...q.h], x:[...q.x.slice(0,5), q.x[5] === 8 ? 8 : 6, q.x[6] === 1 ? 1 : 0, q.x[7] || '', q.x[7] ? q.x[8] : 0], ok:q.ok === 1 ? 1 : 0}));
  if (Array.isArray(o.jr)) n.jr = o.jr.filter(s => s && Number.isFinite(s.d) && Array.isArray(s.m)).slice(0,200).map(s => ({d:s.d, n:Math.min(99999,Math.max(0,s.n|0)), m:s.m.filter(q => ok4(q) && [0,1,2].includes(q.r)).slice(0,1500).map(q => ({h:[...q.h], x:[...q.x.slice(0,5), q.x[5] === 8 ? 8 : 6, q.x[6] === 1 ? 1 : 0, q.x[7] || '', q.x[7] ? q.x[8] : 0], r:q.r}))}));
  /* Ce que chaque place a fait. Une ancienne sauvegarde ne connaissait que la situation. */
  const acte = q => Array.isArray(q) && ['p','c','r'].includes(q[0]) ? [q[0],arg(q[1],1e8)] : null, actes = q => { const r = {}; if (q && typeof q === 'object') for (const p of P8) { const v = acte(q[p]); if (v && v[0] !== 'p') r[p] = v; } return r; };
  if (Array.isArray(o.tours) && o.tours.length) n.tours = o.tours.slice(0,12).map(t => ({a:actes(t && t.a), m:acte(t && t.m)}));
  else { if (!o.act && n.sb === 1 && n.bb === 2) { n.sb = 2; n.bb = 4; } n.tours = enTours(n, o.act ? actes(o.act) : poserAct(n)); }
  if (o.qm === 'ici' || o.qm === 'err') n.qm = o.qm;
  if (['','DS','SS','R','T'].includes(o.fs)) n.fs = o.fs; if (['','2','1','0','j'].includes(o.fa)) n.fa = o.fa; if (o.fam === 'FAV' || FN[o.fam]) n.fam = o.fam;
  return n;
}
let E = NEUF(); try { E = propre(JSON.parse(localStorage.getItem(CLEF))); } catch {}
let nuage = null, minut, sel = '', reg = false;
/* Situation → ce que chaque place a fait. */
function poserAct(e) {
  const L = ordre(e), i = L.indexOf(e.pos), o = {}; if (i < 0 || impossible(e)) return o;
  if (e.sit === 'limp') L.slice(Math.max(0,i-e.np),i).forEach(p => o[p] = ['c',0]);
  const l = adversaires(e); if (!l.length) return o; const v = l.includes(e.adv) ? e.adv : l[l.length-1], k = L.indexOf(v);
  if (e.sit === 'tb') o[e.deja ? e.pos : L[0]] = ['r',0]; o[v] = ['r',e.mise || 0];
  L.slice(k+1,k+1+(e.sit === 'rc' ? 1 : e.sit === 'multi' ? 2 : 0)).forEach(p => o[p] = ['c',0]);
  return o;
}
/* Un tour = ce que font les autres (a), puis ce que tu fais (m). Un nouveau tour s'ouvre après toi. */
function enTours(e,act) {
  const L = ordre(e), i = L.indexOf(e.pos), T = [{a:{},m:act[e.pos] || null}]; L.forEach((p,k) => { if (act[p] && k < i) T[0].a[p] = act[p]; });
  if (T[0].m) { T.push({a:{},m:null}); L.forEach((p,k) => { if (act[p] && k > i) T[1].a[p] = act[p]; }); } return T;
}
let DD = {D:0, rel:'', suite:[], tout:[]};
const autour = () => { const L = ordre(E), i = L.indexOf(E.pos); return {L, i, apres:L.slice(i+1), avant:L.slice(0,i)}; };
/* Qui peut encore parler au tour j, dans l'ordre. */
function parlants(j) {
  const {apres,avant} = autour(), T = E.tours; if (!j) return avant; const v = T[j-1], rel = v.m && v.m[0] === 'r';
  const a = apres.filter(p => j === 1 || v.a[p]), r = rel || a.some(p => T[j] && T[j].a[p] && T[j].a[p][0] === 'r');
  return r ? [...a, ...avant.filter(p => v.a[p])] : a;
}
const joue = (j,p) => { const o = []; for (const q of parlants(j)) { if (q === p) break; if (E.tours[j].a[q]) o.push([q,...E.tours[j].a[q]]); } return o; };
function suiteAvant(j) { const o = []; for (let t = 0; t < j; t++) { o.push(...joue(t)); if (E.tours[t].m) o.push([E.pos,...E.tours[t].m]); } return o; }
/* Remet les tours en ordre et en tire la situation à juger. */
function deduire() {
  const {L,i} = autour(), T = E.tours; if (i < 0) return; let j = 0;
  for (; j < T.length; j++) {
    for (;;) { const ok = parlants(j), k = Object.keys(T[j].a).filter(p => !ok.includes(p)); if (!k.length) break; k.forEach(p => delete T[j].a[p]); }
    if (j && !Object.values(T[j].a).some(q => q[0] === 'r')) { T[j].m = null; j++; break; }
    if (!T[j].m || T[j].m[0] === 'p') { j++; break; }
  }
  T.length = j; const f = T[j-1]; if (f.m && f.m[0] !== 'p') { T.push({a:{},m:null}); }
  const d = T.length-1, rel = t => Object.values(t.a).some(q => q[0] === 'r'), D = d && !rel(T[d]) ? d-1 : d, brut = l => { const u = E.bb || 1; return l.map(([p,k,v]) => [p,k,v/u]); };
  const S = [...suiteAvant(D),...joue(D)], R = S.filter(q => q[1] === 'r'), der = R.length ? R[R.length-1][0] : null, n = der ? S.length-1-S.map(q => q[1]).lastIndexOf('r') : S.length;
  E.mise = 0; if (der) E.adv = der; let r = '';
  if (!D) { E.sit = !der ? n ? 'limp' : 'open' : R.length > 1 ? 'tb' : n > 1 ? 'multi' : n ? 'rc' : 'raise'; E.deja = E.sit !== 'tb'; if (!der) E.np = Math.min(4,Math.max(1,n)); }
  else { const fin = i === L.length-1, moi = T[D-1].m[0]; r = R.length === 1 ? 'limp' : R.length === 2 && moi === 'r' && !fin ? 'deja' : 'froid'; E.sit = r === 'limp' ? 'raise' : 'tb'; E.deja = !fin; if (r === 'deja' && D === 1 && L.indexOf(der) > i) r = ''; }
  DD = {D, rel:r, suite:brut(S), tout:brut([...suiteAvant(T.length-1),...joue(T.length-1),...(T[T.length-1].m ? [[E.pos,...T[T.length-1].m]] : [])])};
}
/* Que règle-t-on en touchant cette place ? */
function cible(p) {
  const T = E.tours, D = DD.D, j = T.length-1, {i,L} = autour(), moi = {moi:true, p:E.pos, lap:D, act:T[D].m, pre:[...suiteAvant(D),...joue(D)]};
  if (p === E.pos) return moi; if (T[D].m && T[D].m[0] === 'p') return {stop:'Tu as passé, le coup est fini pour toi.'};
  if (!j && L.indexOf(p) > i) return {...moi, attend:true};
  if (!parlants(j).includes(p)) return {stop:`${nomp(p,E.tb)} n’a plus à parler. Pour corriger le coup, annule ta dernière action.`};
  return {p, lap:j, act:T[j].a[p], pre:[...suiteAvant(j),...joue(j,p)]};
}
const enBB = l => l.map(([p,k,v]) => [p,k,v/(E.bb || 1)]);
function garder() {
  deduire();
  E.t = Date.now(); try { localStorage.setItem(CLEF, JSON.stringify(E)); } catch {}
  if (nuage) { clearTimeout(minut); minut = setTimeout(() => nuage.set({json:JSON.stringify(E)}).catch(() => {}), 1500); }
}
const dire = t => { const z = $('toast'); z.textContent = t; z.hidden = false; clearTimeout(dire.m); dire.m = setTimeout(() => z.hidden = true, 2600); };

const carte = c => `<span class="k${cs(c) === 1 || cs(c) === 2 ? ' r' : ''}"><b>${RF[cv(c)]}</b><i>${CL[cs(c)]}\uFE0E</i></span>`;
const main = h => `<span class="main" role="img" aria-label="${h.map(c => NOMS[cv(c)]+' de '+CN[cs(c)]).join(', ')}">${[...h].sort((a,b) => cv(b)-cv(a)||a-b).map(carte).join('')}</span>`;

/* Situation courante, avec un adversaire toujours possible. */
function ctx(sur = {}) {
  const x = {tb:E.tb, pos:E.pos, sit:E.sit, adv:E.adv, tapis:E.tapis, deja:E.deja, strict:E.strict, sbr:E.bb ? E.sb/E.bb : .5, np:E.np, mise:E.bb && E.mise ? E.mise/E.bb : 0, os:E.os, op:E.bb && E.os ? E.op/E.bb : 0, ...sur};
  if (!x.op || !lieux(x.tb).includes(x.os)) { x.op = 0; x.os = ''; }
  const vrai = !Object.keys(sur).length; if (vrai) { x.suite = DD.suite; x.rel = DD.rel; }
  if (!lieux(x.tb).includes(x.pos)) x.pos = 'UTG'; if (x.sit === 'bb' && x.pos !== 'BB') x.sit = 'raise';
  if (!x.rel && impossible(x)) return {...x, non:impossible(x)};
  if (!x.rel) { const a = adversaires(x); if (!a.includes(x.adv)) x.adv = a.length ? a[a.length-1] : null; }
  /* Tapis effectif : le plus petit entre le mien et celui de l'adversaire concerné. */
  if (E.bb && !('tapis' in sur)) {
    x.moi = E.st ? E.st/E.bb : E.tapis; x.caves = {}; for (const p of lieux(x.tb)) if (p !== x.pos && E.cv[p]) x.caves[p] = E.cv[p]/E.bb;
    const autres = lieux(x.tb).filter(p => p !== x.pos), lim = x.adv ? x.caves[x.adv] || Infinity : Math.max(...autres.map(p => x.caves[p] || Infinity)), eff = Math.min(x.moi,lim);
    if (E.st || eff < x.moi) { x.reel = eff; x.tapis = palier(eff); }
  }
  return x;
}
const verbe = (x,a) => a === 2 ? (x.sit === 'open' || x.sit === 'limp' ? 'Relancer' : 'Surrelancer') : a === 1 ? (gratis(x) ? 'Parole' : x.sit === 'open' ? 'Compléter' : 'Payer') : 'Passer';
const SRC = {guide:'Total du guide Upswing Poker (solveur)', mate:'Total issu d’un solveur pour 8 joueurs (OmahaMate)', total:'Total issu d’un solveur (SolvePoker)', estim:'Estimation stratégique, pas un calcul de solveur'};
const resume = x => (x.sit === 'open' ? 'Personne n’est entré' : SIT[x.sit].c + (x.adv ? ' ('+nomp(x.adv,x.tb)+')' : '')) + ', ' + x.tapis + (x.tapis === 300 ? ' BB et plus' : ' BB') + (x.tb !== E.tb ? ', table à '+x.tb : '') + (x.op ? ', option '+nomp(x.os,x.tb)+' de '+(E.bb ? somme(x.op) : fr(x.op)+' BB') : x.sbr === 1 && x.pos === 'SB' ? ', blindes égales' : '');
const segtb = () => `<div class="seg">${[8,6].map(n => `<button data-tb="${n}" aria-pressed="${n === E.tb}">${n} joueurs</button>`).join('')}</div>`;

/* ---------- Ma main ---------- */
const PL = {6:{UTG:[14,31],HJ:[50,9],CO:[86,31],BTN:[86,68],SB:[50,91],BB:[14,68]}, 8:{U8:[11,32.5],M8:[33,9],UTG:[67,9],HJ:[89,32.5],CO:[89,68],BTN:[67,91],SB:[33,91],BB:[11,68]}};
/* La mise se pose juste devant sa place, côté tapis : dessous pour les places du haut, dessus pour celles du bas, à côté pour les autres. */
const cote = ([x,y]) => y < 20 ? 'h' : y > 80 ? 'b' : x < 50 ? 'g' : 'd';
/* Mises visibles sur le tapis : blindes, option, relances. */
function jetons(x) {
  const o = derouler(x,DD.tout).m, rouge = new Set(DD.tout.filter(q => q[1] === 'r' && q[0] !== x.pos).map(q => q[0]));
  return lieux(x.tb).filter(p => o[p]).map(p => `<span class="jet ${cote(PL[x.tb][p])}${rouge.has(p) ? ' r' : ''}" style="--x:${PL[x.tb][p][0]}%;--y:${PL[x.tb][p][1]}%">${somme(o[p])}</span>`).join('');
}
const caveDe = p => !E.bb ? 0 : p === E.pos ? E.st || E.tapis*E.bb : E.cv[p] || 0;
/* Ce que montre la table, en une phrase. */
const liste2 = l => l.length > 1 ? l.slice(0,-1).join(', ')+' et '+l[l.length-1] : l[0];
function recit(x) {
  const S = DD.tout, l = derouler(x,S).log, o = []; if (!S.length) return 'Personne n’est entré. Touche un joueur s’il paye ou s’il relance.';
  for (let i = 0; i < S.length; i++) {
    const [p,k] = S[i], moi = p === E.pos, n = moi ? 'tu as' : nomp(p,x.tb);
    if (k === 'c' && !moi) { const g = [n]; while (S[i+1] && S[i+1][1] === 'c' && S[i+1][0] !== E.pos) g.push(nomp(S[++i][0],x.tb)); o.push(`${liste2(g)}${g.length > 1 ? ' ont' : ' a'} payé${l[i].n ? '' : ' '+somme(x.op || 1)}`); }
    else o.push(`${n}${moi ? '' : ' a'} ${k === 'p' ? 'passé' : k === 'c' ? (moi && !l[i].n && p === (x.op ? x.os : 'BB') ? 'dit parole' : 'payé '+somme(l[i].v)) : (l[i].n > 1 ? 'surrelancé' : 'relancé')+' à '+somme(l[i].v)}`);
  }
  const t = o.join(', puis ')+'.', m = E.tours[DD.D].m; return t[0].toUpperCase()+t.slice(1)+(!m ? ' À toi : touche ta place pour jouer.' : m[0] === 'p' || !parlants(E.tours.length-1).length ? '' : ' Si un joueur te relance, touche-le.');
}
/* La petite barre sous la table : ce qu'a fait le joueur touché. */
function barre(x) {
  const pas = (id,v,min,max) => `<div class="pmo"><button data-pas="-1" aria-label="Moins"${v <= min+.001 ? ' disabled' : ''}>−</button><input type="text" inputmode="decimal" id="mb-${id}" aria-label="Montant total" value="${nu(v)}" autocomplete="off"><button data-pas="1" aria-label="Plus"${v >= max-.001 ? ' disabled' : ''}>+</button></div>`;
  const tete = (t,l = '') => `<div class="bh"><b>${t}</b>${l}<button data-ferme2 aria-label="Fermer">✕</button></div>`;
  if (sel === 'option') return tete('Option (straddle)','<div class="bl"><button data-sansop>Enlever</button></div>')+`<div class="bo"><select id="osel" aria-label="Qui pose l’option">${lieux(E.tb).slice(0,-2).map(p => `<option value="${p}"${p === E.os ? ' selected' : ''}>${nomp(p,E.tb)}</option>`).join('')}</select>${pas('op',E.op,E.bb*1.01,Infinity)}</div>`;
  const p = sel, c = cible(p), nom = nomp(p,E.tb), cave = caveDe(p), T = E.tours, annule = T[DD.D].m || DD.D ? '<button data-annule>Annuler ma dernière action</button>' : '';
  const liens = `<div class="bl"><button data-cave="${p}">${p === E.pos ? 'Ta cave' : 'Cave'}${cave ? ' '+eu(cave) : ''}</button>${p === E.pos ? '' : `<button data-pos="${p}">C’est ma place</button>`}${p === 'SB' || p === 'BB' ? '<button data-bl="autre">Blindes</button>' : ''}</div>`;
  const h = tete(nom+(p === E.pos ? ', ta place' : ''),liens); if (c.stop) return h+`<p>${c.stop}</p><div class="bl">${annule}</div>`;
  const pre = enBB(c.pre), s = derouler(x,pre), d = s.m[c.p] || 0, cv = c.p === E.pos ? s.tapis : x.caves && x.caves[c.p] || Infinity, du = Math.min(s.niv,cv), r = derouler(x,[...pre,[c.p,'r',c.act ? c.act[1]/(E.bb || 1) : 0]]).log.pop(), e = c.act ? c.act[0] : c.moi ? '' : 'p', libre = du <= d+1e-9;
  const b = (v,t) => `<button data-fait="${v}" aria-pressed="${e === v || libre && v === 'p' && e === 'c'}">${t}</button>`;
  return h+(c.attend ? `<p style="margin-bottom:8px">${nom} parle après toi. Toi, que fais-tu ?</p>` : '')+`<div class="seg">${b('p',libre ? 'Parole' : 'Passe')}${libre ? '' : b('c','Paye '+somme(du))}${r.max > s.niv+1e-9 ? b('r',s.n ? 'Surrelance' : 'Relance') : ''}</div>`
  + (e === 'r' && E.bb ? `<div class="bm">${pas('mise',r.v*E.bb,r.min*E.bb,r.max*E.bb)}<small>${r.v >= r.max-.001 ? 'C’est le maximum' : 'Maximum '+somme(r.max)}</small></div>` : '')
  + (p === E.pos && annule && (DD.D || c.act) ? `<div class="bl">${annule}</div>` : '');
}
/* Applique le geste fait sur la barre. */
function geste(v) {
  const c = cible(sel), T = E.tours; if (c.stop) return;
  if (c.moi) {
    /* Parole : rien à ajouter, le coup continue. */
    if (v === 'p') { const s = derouler(ctx(),enBB(c.pre)); if (s.niv <= (s.m[E.pos] || 0)+1e-9) v = 'c'; }
    T[c.lap].m = [v,0]; T.length = c.lap+1; if (!c.attend && (v !== 'r' || !E.bb) || v === 'p') sel = '';
  } else { if (v === 'p') delete T[c.lap].a[c.p]; else T[c.lap].a[c.p] = [v,0]; if (v !== 'r' || !E.bb) sel = ''; }
}
function annuler() { const T = E.tours, D = DD.D; if (T[D].m) { T[D].m = null; T.length = D+1; } else if (D) { T.length = D; T[D-1].m = null; } }
/* La relance réglée sur la barre : montant actuel, minimum et maximum, en dollars. */
function relance(v) { const c = cible(sel); if (c.stop || !c.act || c.act[0] !== 'r') return null; const r = derouler(ctx(),enBB([...c.pre,[c.p,'r',v == null ? c.act[1] : v]])).log.pop(); return {act:c.act, v:r.v*E.bb, max:r.max*E.bb}; }
function bouger(s) {
  const r = sel === 'option' ? {v:E.op} : relance(); if (r) regler(sel === 'option' ? 'op' : 'mise', Math.max(.01, Math.round((r.v+s*E.bb)*100)/100), true);
}
function table(x) {
  $('table').innerHTML = `<svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="fe" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#1f5a3d"/><stop offset="1" stop-color="#0c2b1d"/></radialGradient><linearGradient id="or" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e3a1"/><stop offset=".45" stop-color="#d4a94e"/><stop offset=".72" stop-color="#8a6320"/><stop offset="1" stop-color="#ecd08a"/></linearGradient></defs><rect x="22" y="30" width="356" height="244" rx="120" fill="#000" opacity=".5"/><rect x="22" y="24" width="356" height="244" rx="120" fill="#1a140b" stroke="url(#or)" stroke-width="3"/><rect x="36" y="37" width="328" height="218" rx="106" fill="url(#fe)" stroke="#0008" stroke-width="2"/></svg>`
  + lieux(E.tb).map(p => { const t = p === E.pos, r = DD.tout.some(q => q[0] === p && q[1] === 'r'), v = caveDe(p);
    return `<button class="siege${t ? ' toi' : r ? ' adv' : ''}${p === sel ? ' sel' : ''}" aria-expanded="${p === sel}" style="left:${PL[E.tb][p][0]}%;top:${PL[E.tb][p][1]}%" data-pos="${p}" aria-label="${nomp(p,E.tb)}, ${posn(p,E.tb)}${t ? ', ta place' : ''}${v ? ', cave '+eu(v) : ''}">${nomp(p,E.tb)}${t ? '·Toi' : ''}<small${v ? '' : ' class="vide"'}>${v ? eu(v) : 'Cave'}</small></button>`; }).join('') + jetons({...x, tb:E.tb})
  + `<button id="mes" aria-label="Changer mes cartes. Pot : ${somme(derouler(x,DD.tout).pot)}">${E.main.length === 4 ? main(E.main) : '<span class="main">'+[0,1,2,3].map(i => E.main[i] != null ? carte(E.main[i]) : '<span class="k v"><b>+</b></span>').join('')+'</span>'}<span class="pot">Pot <b>${somme(derouler(x,DD.tout).pot)}</b></span></button>`;
  $('recit').innerHTML = sel ? barre(x) : `<p>${recit(x)}</p>`;
  $('vite').hidden = !!sel; $('vite').innerHTML = `<button class="btn" data-neuve>Nouvelle main</button><button class="btn" data-opt aria-pressed="${!!x.op}">${x.op ? 'Option '+nomo() : 'Ajouter une option'}</button>`;
}
function phrase(x, m, s, a) {
  const c = s.C[m.i], n = fr(s.t.tot >= 100 ? s.t.rel : s.t.tot);
  if (x.sit === 'tb' && x.deja && c >= 100) return 'Cette main ne devait pas être ouverte ici. Passe, et évite de la jouer au départ.';
  if (gratis(x)) return a === 2 ? 'Assez forte pour faire payer les autres.' : 'Tu n’as rien à ajouter : ne passe jamais ici.';
  const ou = x.pos === 'SB' || x.pos === 'BB' ? 'de' : 'de';
  if (x.rel && a) return `Conseil estimé, coup déjà relancé après toi. Seules les ${n} % meilleures mains continuent.`;
  if (a) return `Classée dans les ${pc(Math.max(.1,c), c < 10 ? 1 : 0)} meilleures mains. Tu joues ici les ${n} % meilleures.`;
  return `Il faut être dans les ${n} % meilleures mains. La tienne arrive à ${pc(c,0)}.`;
}
/* Personne n'est entré et tu es le dernier à parler. */
function choixSit(x) {
  return `<div class="verdict c0" style="grid-template-columns:1fr"><strong style="font-size:30px;color:var(--ink)">Tu parles en dernier</strong><p>Si tout le monde passe, tu gagnes le coup sans jouer. Sinon, touche sur la table le joueur qui a payé ou relancé.</p></div>`;
}
function decision() {
  const x = ctx(); table(x); reglages(x);
  const V = $('verdict'), D = $('dro');
  if (x.non) { V.innerHTML = choixSit(x); D.innerHTML = ''; return; }
  const s = strategie(x);
  if (E.main.length < 4) { V.innerHTML = `<button class="verdict c0" style="width:100%;text-align:left" data-pick><strong>Tes cartes ?</strong><p>Choisis ${4-E.main.length === 1 ? 'encore une carte' : 'encore '+(4-E.main.length)+' cartes'}.</p></button>`; D.innerHTML = ''; return; }
  const A = analyse(E.main), m = A.m, a = s.A[m.i], q = s.Q[m.i], z = mise(x);
  const gratuit = gratis(x) && a === 1;
  const bbs = v => E.bb ? fr(v)+' BB' : '', sous = (...l) => '<small>'+l.filter(Boolean).join(', ')+'</small>';
  const mt = a === 2 ? somme(z.rel)+sous(bbs(z.rel), z.tout ? 'tout ton tapis' : z.rel >= z.tapis*.55 ? 'presque tout ton tapis' : 'au total') : a === 1 && !gratuit ? somme(z.payer)+sous(bbs(z.payer), z.suit ? 'tout ton tapis' : 'à ajouter') : '';
  V.innerHTML = `<div class="verdict c${a ? q : Math.max(q,4)}"><strong>${verbe(x,a)}</strong><div class="m">${mt}</div><p>${gratuit ? '' : (a ? QN[q] : QN[Math.max(q,4)])+'. '}${phrase(x,m,s,a)}</p></div>${reel(x,z)}`;
  const f = FN[m.fam], g = !x.op && GUIDE[x.pos] && GUIDE[x.pos][m.k], gi = {DS:0,SS:1,R:2}[m.su];
  const six = lieux(x.tb).map(p => { const y = ctx({pos:p, sit:x.sit === 'bb' ? 'raise' : x.sit}); if (y.non) return `<button class="c0" data-pos="${p}"${p === x.pos ? ' aria-current="true"' : ''}>${nomp(p,x.tb)}<small>–</small></button>`; const t = strategie(y), b = t.A[m.i], k = t.Q[m.i]; return `<button class="c${b ? k : Math.max(k,4)}${p === x.pos ? ' moi' : ''}" data-pos="${p}">${nomp(p,x.tb)}<small>${{Relancer:'Relance',Surrelancer:'Relance',Payer:'Paie','Compléter':'Complète',Parole:'Parole',Passer:'Passe'}[verbe(y,b)]}</small></button>`; }).join('');
  const niv = v => v >= .6 ? 'Très fort' : v >= .35 ? 'Bon' : v >= .15 ? 'Moyen' : 'Faible';
  const fav = E.fav.some(h => cle(h) === cle(E.main));
  D.innerHTML = `<h3 style="font-size:26px">${f.n}</h3><p class="sub">${SUITS[m.su]}${f.d ? '. '+f.d[0].toUpperCase()+f.d.slice(1) : ''}. Cette main existe sous ${m.n} formes équivalentes.${x.sit === 'open' && g && gi != null ? `<br>En ${nomp(x.pos,x.tb)}, le guide Upswing ouvre ${g[gi]} % des mains de ce type${m.fam === 'SP' || m.fam === 'PI' ? (m.k === 'AX' ? ' (autres mains avec un as)' : ' (autres mains sans as)') : ''}.` : ''}</p>
  <div class="bloc"><h3>La même main à chaque place</h3><div class="six n${x.tb}">${six}</div></div>
  <div class="bloc"><h3>Points forts</h3><ul class="pl">${A.plus.map(t => `<li>${t}</li>`).join('')}</ul><h3 style="margin-top:14px">Points faibles</h3><ul class="pl mo">${A.moins.map(t => `<li>${t}</li>`).join('')}</ul><h3 style="margin-top:14px">Risques de domination</h3><ul class="pl do">${A.dom.map(t => `<li>${t}</li>`).join('')}</ul></div>
  <div class="bloc"><h3>Potentiel</h3>
   <div class="jau"><b>Quinte</b><span>${niv(A.pq)}</span><i style="--p:${Math.round(100*Math.min(1,A.pq))}%"></i><small>Quinte directe possible sur ${A.q.n} des 286 flops de trois valeurs différentes, maximale sur ${A.q.m}.</small></div>
   <div class="jau"><b>Couleur maximale</b><span>${A.max === 2 ? 'Très fort' : A.max ? (m.su === 'T' ? 'Moyen' : 'Bon') : A.coul ? 'Couleur battable' : 'Aucun'}</span><i style="--p:${A.max === 2 ? 100 : A.max ? (m.su === 'T' ? 45 : 65) : A.coul ? 20*A.coul : 0}%"></i><small>${A.max ? 'Tu tiens l’as d’une couleur assortie : personne ne peut avoir mieux que ta couleur, sauf quinte flush.' : A.coul ? 'Tu n’as pas l’as de ta couleur assortie.' : 'Tu n’as pas deux cartes de la même couleur.'}</small></div></div>
  <div class="bloc"><h3>Chance de gagner à tapis avant le flop</h3>
   <div class="jau"><b>Contre une main au hasard</b><span>${pc(m.e1)}</span><i style="--p:${m.e1}%"></i></div>
   <div class="jau"><b>Contre trois bonnes mains</b><span>${pc(m.e3)}</span><i style="--p:${m.e3}%"></i><small>Avec quatre joueurs, la moyenne serait de 25 %.</small></div>
   <p class="pt">Simulation de 60 000 coups par main, faite pour cette appli. À ne pas confondre avec le pourcentage de mains à jouer.</p></div>
  <div class="rg"><button class="btn" data-fav>${fav ? 'Retirer de mes mains' : 'Garder cette main'}</button><button class="btn" data-comparer>Comparer à une autre main</button><button class="btn" data-fam="${m.fam}">Voir la famille</button></div>
  <p class="pt" style="margin-top:12px">${SRC[s.t.src]}. Le choix exact des mains à l’intérieur d’une famille est toujours une estimation.</p>`;
}
/* Ce que le coup donne en vrai. */
function reel(x,z) {
  const l = (t,v,d) => `<div><span>${t}</span><b>${somme(v)}</b>${d ? `<small>${d}</small>` : ''}</div>`, r = [l('Pot avant ta décision',z.pot)];
  if (z.payer > 0 && (x.sit !== 'open' || equiv(x).pos === 'SB')) r.push(l('Pour payer',z.payer, `Tu risques ${somme(z.payer)} pour gagner ${somme(z.pot)}. Sans autre mise, il faut gagner au moins ${pc(100*z.payer/(z.pot+z.payer),0)} du temps.`));
  r.push(l(z.tout ? 'Relance maximale, à tapis' : 'Relance maximale, au pot',z.rel,'Montant total à annoncer'+(z.deja ? `, dont ${somme(z.deja)} déjà ${z.deja > 1 ? 'misés' : 'posés'}` : '')+'.'));
  if (!z.tout) r.push(l('Il te reste après la relance',z.tapis-z.rel,`Sur un tapis de ${somme(z.tapis)}${E.bb ? ', soit '+fr(z.tapis,0)+' BB' : ''}.`));
  return `<div class="reel"><h3>En réel${E.bb ? ', blindes '+blindes() : ''}</h3>${r.join('')}</div>`;
}
let plus0, feuille = '';
const nomo = () => `${nomp(E.os,E.tb)}, ${eu(E.op)}`;
function argent(x) {
  const c = E.bb ? BLINDES.findIndex(b => b[0] === E.sb && b[1] === E.bb) : 'non';
  const ch = (id,t,v,p,d) => `<div><label class="l" for="${id}">${t}</label><input type="text" inputmode="decimal" id="${id}" value="${v ? nu(v) : ''}" placeholder="${p}" autocomplete="off">${d ? `<small class="pt">${d}</small>` : ''}</div>`;
  let s = `<div class="ch"><span>Blindes de ta partie</span><div class="seg">${BLINDES.map((b,i) => `<button data-bl="${i}" aria-pressed="${i === c}">${b.join('/')} ${E.dev}</button>`).join('')}<button data-bl="autre" aria-pressed="${c === -1}">${c === -1 ? nu(E.sb)+'/'+nu(E.bb) : 'Autre'}</button><button data-bl="non" aria-pressed="${c === 'non'}">Sans</button></div>
  ${x.op ? `<p class="pt" style="margin:6px 0 0">${nomp(ordre(x)[0],E.tb)} parle en premier, ${nomp(E.os,E.tb)} en dernier. Ton tapis vaut ${fr((x.reel || x.tapis)/x.op,0)} options. Conseils estimés.</p>` : E.bb && E.sb === E.bb ? '<p class="pt" style="margin:6px 0 0">Blindes égales : le pot de départ est plus gros, la relance au pot monte à '+somme(4)+' et la petite blinde peut dire parole. Les conseils, faits pour une petite blinde deux fois moins chère, sont donc un peu serrés.</p>' : ''}</div>`;
  if (!E.bb) return s;
  s += `<div class="duo">${ch('bst','Ton tapis ('+E.dev+')',E.st,nu(E.tapis*E.bb),E.st ? `${fr(E.st/E.bb,0)} BB.${x.reel < x.moi ? ` Tapis qui compte : ${somme(x.reel)}, la cave de l’adversaire.` : ''}${x.op ? '' : ` Conseils pour ${x.tapis}${x.tapis === 300 ? ' BB et plus' : ' BB'}.`}${E.st/E.bb/(x.op || 1) < 35 ? ' Tapis très court : repères moins fiables.' : ''}` : x.reel < x.moi ? `Tapis qui compte : ${somme(x.reel)}, la cave de l’adversaire.` : 'Pour la cave des autres, touche leur place.')}</div>`;
  return s;
}
function reglages(x) {
  $('regl').innerHTML = `<div class="ch posd"><label class="l" for="p5">Ta position</label><select id="p5" data-posd></select></div>
  <div class="ch rg"><button class="btn" data-reg aria-expanded="${reg}">${reg ? 'Fermer les réglages' : 'Réglages de la partie'}</button><button class="btn" data-hasard>Main au hasard</button></div>`
  + (reg ? `<div class="ch"><span>Joueurs à la table</span>${segtb()}</div>` + argent(x) + `<div class="ch"><span>Tapis en jeu, en grosses blindes (BB)</span><div class="seg">${ENS.tapis.map(t => `<button data-tapis="${t}" aria-pressed="${t === E.tapis}">${t === 300 ? '300+' : t}${E.bb ? `<small>${eu(t*E.bb)}</small>` : ''}</button>`).join('')}</div></div>
  <div class="ch"><button class="sw" role="switch" data-strict aria-checked="${E.strict}"><i></i><span>Sélection stricte<small>Joue 20 % de mains en moins que la référence.</small></span></button></div>` : '')
  + (E.hist.length > 1 ? `<div class="ch"><span>Dernières mains</span><div class="chips">${E.hist.slice(1,5).map((h,i) => `<button data-hist="${i+1}" style="padding:4px 6px;border-radius:10px"><span class="main" style="gap:2px">${main(h).replace(/class="k/g,'style="--k:23px" class="k')}</span></button>`).join('')}</div></div>` : '');
}
function pose(h) { E.main = h; if (h.length === 4) { const k = cle(h); E.hist = [[...h], ...E.hist.filter(o => cle(o) !== k)].slice(0,12); } garder(); }

/* ---------- Choix des cartes ---------- */
let avant = null, but = 'main';
function ouvrir(b) { but = b === 'jour' || b === 'cmp' ? b : 'main'; avant = document.activeElement; prov = but === 'main' && E.main.length < 4 ? [...E.main] : []; feuille = ''; $('pick').setAttribute('aria-label','Choisir mes quatre cartes'); $('voile').hidden = $('pick').hidden = false; choix(); $('pick').querySelector('.g52 button').focus({preventScroll:true}); }
let prov = [];
function choix() {
  $('pick').innerHTML = `<div class="pt4"><span class="main">${[0,1,2,3].map(i => prov[i] != null ? carte(prov[i]) : '<span class="k v"><b></b></span>').join('')}</span><button class="btn" data-fermer>Fermer</button></div><div class="g52">${[0,1,2,3].map(s => `<div>${[12,11,10,9,8,7,6,5,4,3,2,1,0].map(v => { const c = v*4+s, on = prov.includes(c); return `<button data-c="${c}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${NOMS[v]} de ${CN[s]}">${carte(c)}</button>`; }).join('')}</div>`).join('')}</div>`;
}
/* ---------- Blindes et option : menu ouvert depuis la table ---------- */
function mises() {
  const c = (k,v) => `<button data-mb="${k}:${v}" aria-pressed="${E[k] === v}">${eu(v)}</button>`, bb = E.bb || 4, p = feuille, place = lieux(E.tb).includes(p), moi = p === E.pos;
  const l = (k,t,V) => `<div class="mbl"><h3>${t}</h3><div class="chips">${V.map(v => c(k,v)).join('')}<input type="text" inputmode="decimal" id="mb-${k}" aria-label="${t}, autre montant" placeholder="Autre" value="${E[k] && !V.includes(E[k]) ? nu(E[k]) : ''}" autocomplete="off"></div></div>`;
  const V = [50,100,150,200,300].map(k => k*bb), cv = moi ? E.st : E.cv[p] || 0;
  $('pick').innerHTML = `<div class="pt4"><h3 style="margin:0;font-size:26px">${place ? (moi ? 'Ta cave' : 'Cave de '+nomp(p,E.tb)) : 'Blindes'}</h3><button class="btn" data-fermer>Fermer</button></div>`
  + (place ? `<div class="chips mbl" style="border:0">${V.map(v => `<button data-mb="cv:${v}" aria-pressed="${cv === v}">${eu(v)}</button>`).join('')}<input type="text" inputmode="decimal" id="mb-cv" aria-label="Cave, autre montant" placeholder="Autre" value="${cv && !V.includes(cv) ? nu(cv) : ''}" autocomplete="off">${cv ? '<button data-mb="cv:0">Effacer</button>' : ''}</div>`
  : l('sb','Petite blinde',[1,2,3,4,5,10])+l('bb','Grosse blinde',[2,3,4,5,6,10])+`<div class="mbl"><h3>Monnaie</h3><div class="seg" style="max-width:220px">${['$','€'].map(d => `<button data-dev="${d}" aria-pressed="${E.dev === d}">${d}</button>`).join('')}</div></div>`)
  + '<button class="btn or" style="width:100%;margin-top:14px" data-fermer>Terminé</button>';
}
function ouvrirMises(p) { feuille = p; avant = null; $('pick').setAttribute('aria-label','Réglages de la place'); $('voile').hidden = $('pick').hidden = false; $('pick').scrollTop = 0; mises(); $('pick').querySelector('button').focus({preventScroll:true}); }
/* Change une mise en gardant l'ensemble cohérent : petite blinde ≤ grosse blinde < option. */
function regler(k,v,doux) {
  if (k === 'mise') {
    const r = relance(v || 0); if (!r) return; const w = Math.round(r.v*100)/100;
    if (v && !doux && Math.abs(w-v) > .006) dire(`${v > w ? 'Maximum' : 'Minimum'} possible ici : ${eu(w)}`); r.act[1] = r.v >= r.max-.006 ? 0 : w; return;
  }
  if (k === 'cv') {
    if (v > 1e8) return; if (!E.bb) { E.sb = 2; E.bb = 4; }
    if (feuille === E.pos) { E.st = v; if (v) E.tapis = palier(v/E.bb); } else if (v) E.cv[feuille] = v; else delete E.cv[feuille]; return;
  }
  if (k === 'os') { E.os = v; if (v && !E.bb) { E.sb = 2; E.bb = 4; } if (v && E.op <= E.bb) E.op = 2*E.bb; if (!v) E.op = 0; }
  else if (!v || v > 1e5) return dire('Écris un montant plus grand que zéro');
  else if (k === 'sb') { E.sb = v; if (!E.bb || v > E.bb) { E.bb = E.bb ? v : 2*v; dire('Grosse blinde : '+eu(E.bb)); } }
  else if (k === 'bb') { E.bb = v; if (!E.sb || v < E.sb) { E.sb = E.sb ? v : Math.round(v*50)/100; dire('Petite blinde : '+eu(E.sb)); } }
  else if (v <= E.bb) return dire('L’option doit dépasser la grosse blinde'); else E.op = v;
  if (E.os && E.op <= E.bb) { E.op = 2*E.bb; dire('Option : '+eu(E.op)); }
  recaler();
}
function recaler() { for (const t of E.tours) { for (const p in t.a) t.a[p][1] = 0; if (t.m) t.m[1] = 0; } if (E.bb && E.st) E.tapis = palier(E.st/E.bb); if (E.qm === 'ici') Q = null; if (J) J.dit = ''; }
function fermer() { feuille = ''; $('voile').hidden = $('pick').hidden = true; if (avant && avant.isConnected) avant.focus({preventScroll:true}); }

/* ---------- Tableau ---------- */
const couleur = v => v >= 84.5 ? 1 : v >= 54.5 ? 2 : v >= 24.5 ? 3 : v >= 7.5 ? 4 : 5;
const dedans = (m,id) => id === 'DP' ? m.dp : m.fam === id;
function segpos() { document.querySelectorAll('[data-posd]').forEach(z => z.innerHTML = lieux(E.tb).map(p => { const t = posn(p,E.tb); return `<option value="${p}"${p === E.pos ? ' selected' : ''}>${t[0].toUpperCase()+t.slice(1)} (${nomp(p,E.tb)})</option>`; }).join('')); $('tbt').innerHTML = segtb(); }
function tableau() {
  const x = ctx(); $('tabs').textContent = 'Situation : '+resume(x)[0].toLowerCase()+resume(x).slice(1)+'. Elle se change dans « Ma main ».';
  $('tot').innerHTML = ''; $('tab').innerHTML = '';
  if (x.non) { $('tabn').textContent = x.non+' '; return; }
  $('tot').innerHTML = '<div class="tot">'+lieux(x.tb).map(p => { const y = ctx({pos:p, sit:x.sit === 'bb' ? 'raise' : x.sit}); if (y.non) return ''; const s = strategie(y), v = gratis(y) ? s.pr : s.pr+s.pp; return `<button data-pos="${p}" class="${p === x.pos ? 'on' : ''}"><span>${nomp(p,x.tb)}</span><i style="--p:${v}%"></i><span>${pc(v)}</span></button>`; }).join('')+'</div>';
  const s = strategie(x), off = x.sit === 'open' && x.tapis === 100 && !x.strict && !x.op && !!GUIDE[x.pos];
  const paye = s.pp && !(gratis(x));
  $('tabn').innerHTML = `Sur 100 mains reçues, tu relances environ <b>${fr(s.pr)}</b> fois${paye ? ` et tu ${x.sit === 'open' ? 'complètes' : 'paies'} <b>${fr(s.pp)}</b> fois` : ''}${gratis(x) ? '. Le reste du temps, tu dis parole, sans rien ajouter' : ''}. <span class="sub">${SRC[s.t.src]}.${off && x.pos === 'SB' ? ' Les cases donnent les relances du guide. Des mains très fortes, comme les as à deux couleurs, y sont parfois seulement complétées : ne les passe jamais.' : ''}${off ? '' : ' Les cases sont estimées.'}${off && x.tb === 8 ? ' Prévu pour 6 joueurs, il vaut aussi à 8 quand les premiers ont passé.' : ''}</span>`;
  const par = {}; for (const f of FAM) par[f.id] = {DS:[0,0],SS:[0,0],R:[0,0],T:[0,0],n:0,j:0};
  const relSeul = gratis(x) || off && x.pos === 'SB';
  const ajoute = (f,m) => { const o = par[f], j = relSeul ? s.A[m.i] === 2 : s.A[m.i] > 0; o[m.su][0] += m.n; o.n += m.n; if (j) { o[m.su][1] += m.n; o.j += m.n; } };
  for (const m of M) { ajoute(m.fam,m); if (m.dp) ajoute('DP',m); }
  const val = (f,u,i) => { const g = off && i < 3 && GUIDE[x.pos][f.id], o = par[f.id][u]; return g ? g[i] : o[0] ? 100*o[1]/o[0] : null; };
  const part = f => ['DS','SS','R','T'].reduce((t,u,i) => t + (val(f,u,i)||0)*par[f.id][u][0], 0)/par[f.id].n;
  const ligne = f => { const o = par[f.id], g = off && GUIDE[x.pos][f.id];
    return `<div class="lig"><div><h3>${f.n}</h3><span class="pt">${f.d ? f.d+'. ' : ''}${pc(o.n*100/TOTAL)} des mains reçues${g ? '' : off ? ', estimé' : ''}</span></div>${main(f.ex.split(' ').map(lire))}<div class="cs">${['DS','SS','R','T'].map((u,i) => { const v = val(f,u,i); return v == null ? `<span class="c0">–<small>${SUITC[u]}</small></span>` : `<button class="c${couleur(v)}" data-fam="${f.id}" data-su="${u}">${v > 0 && v < .5 ? '<1' : fr(v,0)} %<small>${SUITC[u]}</small></button>`; }).join('')}</div></div>`; };
  const L = FAM.map(f => [part(f), f]).sort((p,q) => (q[1].id !== 'PI') - (p[1].id !== 'PI') || q[0]-p[0]);
  const groupe = (t,d,l) => l.length ? `<h2>${t}</h2><p>${d}</p>${l.map(z => ligne(z[1])).join('')}` : '';
  $('tab').innerHTML = groupe('À jouer le plus souvent','Tes meilleures familles à cette place.',L.filter(z => z[0] >= 55))
    + groupe('À jouer avec les bonnes couleurs','Regarde la case : tout dépend de tes couleurs assorties.',L.filter(z => z[0] < 55 && z[0] >= 12))
    + groupe('À passer le plus souvent','C’est ici que se cachent les mains jouées en trop.',L.filter(z => z[0] < 12));
}

/* ---------- Liste ---------- */
let montre = 40, texte = '';
$('fam').innerHTML = '<option value="">Toutes les familles</option><option value="FAV">Mes mains gardées</option>'+FAM.map(f => `<option value="${f.id}">${f.n}</option>`).join('');
function valeurs(t) { const o = []; for (const k of t.toUpperCase().replace(/10/g,'T').replace(/[♠♥♦♣]/g,'').match(/[2-9TJQKAVDR]/g) || []) o.push(RG.indexOf({V:'J',D:'Q',R:'K'}[k] || k)); return o.slice(0,4); }
function liste() {
  const x = ctx(); $('mainsc').textContent = nomp(x.pos,x.tb)+'. '+resume(x)+'.'; $('fam').value = E.fam;
  const ch = (id,a,v,k) => $(id).innerHTML = a.map(([c,n]) => `<button data-${k}="${c}" aria-pressed="${v === c}">${n}</button>`).join('');
  ch('fs',[['','Toutes couleurs'],['DS','Deux couleurs'],['SS','Une couleur'],['R','Aucune'],['T','3 ou 4 pareilles']],E.fs,'fs');
  ch('fa',[['','Toutes les décisions'],['j','À jouer'],['2','Relancer'],['1','Payer'],['0','Passer']],E.fa,'fa');
  if (x.non) { $('nb').textContent = x.non; $('liste').innerHTML = ''; $('plus').hidden = true; return; }
  const s = strategie(x), v = valeurs(texte), fav = new Set(E.fav.map(canon));
  let L = M.filter(m => (!E.fam || (E.fam === 'FAV' ? fav.has(cle(m.h)) : dedans(m,E.fam))) && (!E.fs || m.su === E.fs) && (!E.fa || (E.fa === 'j' ? s.A[m.i] > 0 : s.A[m.i] === +E.fa)) && (() => { const r = [...m.r]; return v.every(q => { const i = r.indexOf(q); if (i < 0) return false; r.splice(i,1); return true; }); })());
  L.sort((a,b) => s.C[a.i]-s.C[b.i] || a.i-b.i); const n = L.reduce((t,m) => t+m.n, 0);
  $('nb').textContent = L.length ? `${fr(L.length,0)} groupes équivalents, soit ${fr(n,0)} des 270 725 combinaisons (${pc(n*100/TOTAL, n < 270 ? 2 : 1)}).` : E.fam === 'FAV' && !E.fav.length ? 'Tu n’as encore gardé aucune main. Utilise « Garder cette main » dans « Ma main ».' : 'Aucune main ne correspond. Enlève un filtre.';
  $('liste').innerHTML = L.slice(0,montre).map(m => { const a = s.A[m.i], q = a ? s.Q[m.i] : Math.max(4,s.Q[m.i]); return `<button data-voir="${m.h}">${main(m.h)}<span class="in"><b>${FN[m.fam].n}</b><small>${SUITC[m.su] === 'Aucune' ? 'Sans couleur' : SUITC[m.su]}, × ${m.n}</small></span><span class="pas c${q}">${verbe(x,a)}</span></button>`; }).join('');
  $('plus').hidden = L.length <= montre;
}

/* ---------- Entraînement ---------- */
let Q = null, sur = false, der2 = '';
function tirage() {
  const L = E.qm === 'err' ? E.err : E.qm === 'open' && Math.random() < .3 ? E.err.filter(o => o.x[1] === 'open' && o.x[3] === 100 && o.x[5] === E.tb) : [], L2 = L.filter(o => canon(o.h)+o.x.join() !== der2), C2 = L2.length ? L2 : E.qm === 'err' ? L : [];
  if (E.qm === 'err' && !L.length) { Q = {non:'Aucune erreur à revoir. Les mains que tu rates ici ou dans ton journal arrivent dans cette liste.'}; return; }
  if (C2.length) { const o = C2[Math.floor(Math.random()*C2.length)], x = ctx(long(o.x)); der2 = canon(o.h)+o.x.join(); Q = {x, m:trouver(o.h), h:[...o.h], rep:null, revu:true}; return; }
  const pos = E.qm === 'ici' ? E.pos : lieux(E.tb)[Math.floor(Math.random()*(E.tb-1))], x = E.qm === 'ici' ? ctx() : ctx({pos, sit:'open', tapis:100, os:'', op:0});
  if (x.rel) { Q = {x, non:'Tu as déjà joué dans ce coup. Appuie sur « Nouvelle main » dans « Ma main », ou choisis « Au hasard ».'}; return; }
  if (x.non) { Q = {x, non:x.non}; return; }
  const s = strategie(x), lim = s.t.tot >= 100 ? s.t.rel : s.t.tot;
  let m, n = 0; const pres = Math.random() < .6;
  do { let k = Math.floor(Math.random()*TOTAL); m = null; for (const o of M) { k -= o.n; if (k < 0) { m = o; break; } } n++; } while (n < 60 && (pres ? Math.abs(s.C[m.i]-lim) > lim*.7 : false));
  const p = PERM[Math.floor(Math.random()*24)]; Q = {x, m, h:m.h.map(c => (c&~3)+p[c&3]), rep:null};
}
function quiz() {
  if (!Q || (E.qm === 'ici' && !Q.rep && Q.cle !== JSON.stringify(ctx()))) { tirage(); if (E.qm === 'ici') Q.cle = JSON.stringify(ctx()); }
  const S = E.quiz, z = $('quiz'), t = `<h2>Dois-tu entrer dans ce coup ?</h2><div class="seg" style="max-width:520px"><button data-qm="open" aria-pressed="${E.qm === 'open'}">Au hasard</button><button data-qm="ici" aria-pressed="${E.qm === 'ici'}">Ma situation</button><button data-qm="err" aria-pressed="${E.qm === 'err'}">Mes erreurs (${E.err.length})</button></div>`;
  if (Q.non) { z.innerHTML = t+`<div class="note">${Q.non}</div>`; return; }
  const {x,m,h} = Q, s = strategie(x), a = s.A[m.i], pay = s.pp > 0;
  const ops = [0,...(pay ? [1] : []),2].filter(o => !(o === 0 && gratis(x)));
  let suite;
  if (Q.rep == null) suite = `<div class="rep">${ops.map(o => `<button class="btn" data-rep="${o}">${verbe(x,o)}</button>`).join('')}</div>`;
  else { const ok = Q.rep === a, q = a ? s.Q[m.i] : Math.max(4,s.Q[m.i]), an = analyse(h);
    suite = `<div class="verdict c${ok ? 1 : 5}" style="text-align:left;margin:14px 0"><strong>${ok ? 'Bien joué' : !a ? 'Main en trop' : !Q.rep ? 'Occasion manquée' : 'Presque'}</strong><div class="m">${verbe(x,a)}</div><p>${QN[q]}. ${phrase(x,m,s,a)}${Q.mot ? ' '+Q.mot : ''}</p></div><ul class="pl ${a ? '' : 'mo'}" style="text-align:left">${raisons(an,a).slice(0,2).map(t => `<li>${t}</li>`).join('')}</ul><div class="rg" style="margin-top:12px"><button class="btn" data-voir="${h}">Analyser</button><button class="btn or" data-suivant>Main suivante</button></div>`; }
  const lp = lieux(E.tb).filter(p => S.pos[p] && S.pos[p][0]);
  z.innerHTML = t+`<div style="max-width:560px"><div class="quiz"><p class="q" style="margin:20px 0 0">${nomp(x.pos,x.tb)}, ${posn(x.pos,x.tb)}</p><p class="sub">${resume(x)}${Q.revu ? '<br>À revoir : une de tes erreurs.' : ''}</p>${main(h)}</div>${suite}
  <div class="bloc"><h3>Tes résultats</h3>${S.n ? `<div class="st3"><div><b>${pc(100*S.ok/S.n,0)}</b>de bonnes réponses sur ${S.n}</div><div><b>${S.trop}</b>${S.trop > 1 ? 'mains jouées en trop' : 'main jouée en trop'}</div><div><b>${S.manque}</b>${S.manque > 1 ? 'occasions manquées' : 'occasion manquée'}</div></div>${lp.map(p => `<div class="jau"><b>${nomp(p,E.tb)}</b><span>${S.pos[p][2]} en trop sur ${S.pos[p][0]}</span><i style="--p:${100*S.pos[p][1]/S.pos[p][0]}%"></i></div>`).join('')}<p class="pt">La barre montre tes bonnes réponses. Les mains proches de la limite sortent plus souvent qu’à une vraie table.</p><button class="btn" data-zero>${sur ? 'Confirmer la remise à zéro' : 'Remettre à zéro'}</button>` : '<p class="sub">Réponds à une première main pour voir tes résultats, dont le nombre de mains jouées en trop.</p>'}</div></div>`;
}
function raisons(an,a) { const l = (a ? an.plus : [...an.moins,...an.dom]).filter(t => !/^(Aucun |Peu de risques)/.test(t)); return l.length ? l : [a ? 'Main équilibrée, sans gros défaut.' : 'Main correcte, mais trop juste pour cette place.']; }
function repondre(r) {
  if (Q.rep != null) return; const s = strategie(Q.x), a = s.A[Q.m.i], S = E.quiz, p = S.pos[Q.x.pos] = S.pos[Q.x.pos] || [0,0,0];
  Q.rep = r; S.n++; p[0]++; if (r === a) { S.ok++; p[1]++; } else if (r && !a) { S.trop++; p[2]++; } else if (!r && a) S.manque++;
  Q.mot = noterErreur(Q.h,Q.x,r === a) || (r === a ? '' : 'Elle reviendra dans tes erreurs.');
  garder(); quiz();
}

/* ---------- Situation en version courte, pour le journal et la révision ---------- */
const court = x => [x.pos, x.sit, x.adv, x.tapis, x.deja ? 1 : 0, x.tb, x.sbr === 1 ? 1 : 0, x.os || '', x.op || 0];
const long = t => ({pos:t[0], sit:t[1], adv:t[2], tapis:t[3], deja:!!t[4], tb:t[5], sbr:t[6] ? 1 : .5, os:t[7] || '', op:t[7] ? t[8] : 0});
/* Reprend une situation gardée comme situation courante. */
function reprendre({pos,sit,adv,tapis,deja,tb,os,op}) { Object.assign(E,{pos,sit,adv,tapis,deja,tb,mise:0,st:0,os:'',op:0}); if (op) { if (!E.bb) { E.sb = 1; E.bb = 2; } E.os = os; E.op = Math.round(op*E.bb*100)/100; } E.tours = enTours(E,poserAct(E)); sel = ''; deduire(); }
/* Une erreur revient à l'entraînement jusqu'à deux bonnes réponses de suite. */
const memeErr = (h,x) => { const k = canon(h)+court(x).join(); return E.err.findIndex(o => canon(o.h)+o.x.join() === k); };
function noterErreur(h, x, juste) {
  const i = memeErr(h,x);
  if (!juste) { if (i >= 0) E.err.splice(i,1); E.err.unshift({h:[...h], x:court(x), ok:0}); E.err.length = Math.min(E.err.length,200); return ''; }
  if (i < 0) return ''; if (++E.err[i].ok < 2) return 'Encore une bonne réponse et cette main sort de tes erreurs.'; E.err.splice(i,1); return 'Main acquise : elle sort de tes erreurs.';
}

/* ---------- Journal ---------- */
let J = null, jsur = '';
const ORD = P8.map(p => nomp(p,8));
const MAXJ = 1500;
const entre = (x,r) => r > 0 && !(gratis(x) && r === 1);
const fait = (x,r) => r === 1 && x.sit === 'open' && equiv(x).pos !== 'SB' ? 'Juste payer' : verbe(x,r);
const juge = o => { const x = ctx({...long(o.x), strict:false}); if (x.non) return null; const m = trouver(o.h), s = strategie(x), a = s.A[m.i]; return {x, m, s, a, r:o.r, trop:o.r > 0 && !a, manque:!o.r && a > 0, autre:o.r > 0 && a > 0 && o.r !== a}; };
const jour = t => { const d = new Date(t).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}); return d[0].toUpperCase()+d.slice(1); };
function journal() {
  if (!J) J = {pos:E.pos, sit:'open', adv:null, tapis:E.tapis, deja:true, main:[], vu:0, dit:''};
  if (!lieux(E.tb).includes(J.pos)) J.pos = 'UTG'; const z = $('jour'), S = E.jr; if (J.vu !== 'tout' && !S[J.vu]) J.vu = 0;
  const tete = '<h2>Journal de session</h2>';
  if (!S.length) { z.innerHTML = tete+'<p>Après une partie, note les mains que tu as jouées. L’appli te montre celles qu’il fallait passer.</p><button class="btn or" data-jn>Commencer une session</button>'; return; }
  const tout = J.vu === 'tout', L = (tout ? S : [S[J.vu]]).flatMap(s => s.m.map((o,i) => ({o, si:S.indexOf(s), i, g:juge(o)}))).filter(l => l.g);
  const n = L.length, ent = L.filter(l => entre(l.g.x,l.o.r)).length, trop = L.filter(l => l.g.trop), man = L.filter(l => l.g.manque), aut = L.filter(l => l.g.autre), bon = L.filter(l => !l.g.trop && !l.g.manque && !l.g.autre);
  const avec = tout ? S.filter(s => s.n) : S[J.vu].n ? [S[J.vu]] : [], recu = avec.reduce((t,s) => t+Math.max(s.n,s.m.length),0);
  const La = L.filter(l => avec.includes(S[l.si])), ea = La.filter(l => entre(l.g.x,l.o.r)).length, ca = La.filter(l => entre(l.g.x,l.g.a) ).length;
  const rang = l => `<div class="jl"><button data-jv="${l.si},${l.i}">${main(l.o.h)}<span class="in"><b>${nomp(l.g.x.pos,l.g.x.tb)}, ${fait(l.g.x,l.o.r).toLowerCase()}</b><small>${resume(l.g.x)}</small></span><span class="pas c${!l.g.a ? 5 : verbe(l.g.x,l.g.a) === 'Parole' ? 0 : l.g.s.Q[l.g.m.i]}">${verbe(l.g.x,l.g.a)}</span></button><button class="x" data-jx="${l.si},${l.i}" aria-label="Effacer cette main">×</button></div>`;
  const bloc = (t,d,l) => l.length ? `<h3 style="margin-top:22px">${t} (${l.length})</h3><p class="pt">${d}</p><div class="lst">${l.slice(0,60).map(rang).join('')}</div>${l.length > 60 ? '<p class="pt">Seules les 60 plus récentes sont affichées.</p>' : ''}` : '';
  const x = ctx({pos:J.pos, sit:J.sit, adv:J.adv, tapis:J.tapis, deja:J.deja, strict:false}), a = x.non ? [] : adversaires(x);
  const ops = [0,1,2].filter(o => !(o === 0 && gratis(x))), seg = (k,l,v) => `<div class="seg">${l.map(([c,t]) => `<button data-${k}="${c}" aria-pressed="${c === v}">${t}</button>`).join('')}</div>`;
  const form = tout ? '' : `<div class="bloc"><h3>Ajouter une main</h3><div class="ch" style="margin-top:0"><span>Joueurs à la table</span>${segtb()}</div><div class="ch"><span>Ta position</span>${seg('jpos',lieux(E.tb).map(p => [p,nomp(p,E.tb)]),J.pos)}</div>
  <div class="ch"><label class="l" for="jsit">Que s’est-il passé avant toi ?</label><select id="jsit">${Object.entries(SIT).map(([k,v]) => `<option value="${k}"${k === J.sit ? ' selected' : ''}>${v.n}</option>`).join('')}</select></div>
  ${J.sit === 'tb' ? `<div class="ch"><span>Avais-tu relancé en premier ?</span>${seg('jdeja',[['1','Oui'],['0','Non']],J.deja ? '1' : '0')}</div>` : ''}
  ${a.length ? `<div class="ch"><span>${x.sit === 'tb' ? 'Qui a surrelancé ?' : 'Qui a relancé ?'}</span>${seg('jadv',a.map(p => [p,nomp(p,x.tb)]),x.adv)}</div>` : ''}
  <div class="ch"><span>Tapis en grosses blindes</span>${seg('jtap',ENS.tapis.map(t => [t,t === 300 ? '300+' : t]),J.tapis)}</div>
  ${x.non ? `<div class="note">${x.non}</div>` : `<div class="ch"><span>Tes cartes</span><button data-pick="jour" aria-label="Choisir les cartes de cette main">${J.main.length === 4 ? main(J.main) : '<span class="main">'+'<span class="k v"><b>+</b></span>'.repeat(4)+'</span>'}</button></div>
  ${J.main.length === 4 ? `<div class="ch"><span>Qu’as-tu fait ?</span><div class="rep" style="margin:0">${ops.map(o => `<button class="btn" data-jr="${o}">${fait(x,o)}</button>`).join('')}</div></div>` : ''}`}
  ${J.dit ? `<div class="verdict c${J.dit.c}" style="margin-top:14px" role="status"><strong style="font-size:28px">${J.dit.t}</strong><p>${J.dit.p}</p></div>` : ''}</div>`;
  const lp = [...new Set(L.map(l => nomp(l.g.x.pos,l.g.x.tb)))].sort((p,q) => ORD.indexOf(p)-ORD.indexOf(q)).map(p => [p, L.filter(l => nomp(l.g.x.pos,l.g.x.tb) === p && l.o.r > 0)]).filter(l => l[1].length);
  z.innerHTML = tete+`<div class="ch posd"><label class="l" for="jses">Session</label><select id="jses">${S.map((s,i) => `<option value="${i}"${i === J.vu ? ' selected' : ''}>${jour(s.d)}${S.filter(o => jour(o.d) === jour(s.d)).length > 1 ? ', '+new Date(s.d).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}) : ''} (${s.m.length})</option>`).join('')}${S.length > 1 ? `<option value="tout"${tout ? ' selected' : ''}>Toutes mes sessions</option>` : ''}</select></div>
  <div class="rg" style="margin-top:10px"><button class="btn" data-jn>Nouvelle session</button></div>
  <div class="jg"><div>${form}</div><div><div class="bloc"><h3>Bilan</h3>${n ? `<div class="st3"><div><b>${trop.length}</b>à passer, sur ${n} ${n > 1 ? 'notées' : 'notée'}</div><div><b>${man.length}</b>${man.length > 1 ? 'occasions manquées' : 'occasion manquée'}</div><div><b>${bon.length}</b>${bon.length > 1 ? 'bonnes décisions' : 'bonne décision'}</div></div>` : '<p class="sub">Ajoute une première main pour voir ton bilan.</p>'}
  ${tout ? '' : `<label class="l" for="jnb">Mains reçues en tout pendant la session (facultatif)</label><input type="text" inputmode="numeric" id="jnb" value="${S[J.vu].n || ''}" placeholder="Exemple : 120" style="max-width:220px">`}
  ${recu && ea ? `<div style="margin-top:14px"><div class="jau"><b>Ton taux d’entrée</b><span>${pc(100*ea/recu)}</span><i style="--p:${100*ea/recu}%"></i></div><div class="jau"><b>En suivant les conseils</b><span>${pc(100*ca/recu)}</span><i style="--p:${100*ca/recu}%"></i><small>Calculé sur les mains que tu as notées et les ${fr(recu,0)} mains reçues. Note toutes tes mains jouées pour un résultat juste.</small></div></div>` : ''}
  ${lp.length ? `<h3 style="margin-top:18px">Mains en trop par place</h3>${lp.map(([p,l]) => { const t = l.filter(o => o.g.trop).length; return `<div class="jau"><b>${p}</b><span>${t} sur ${l.length} ${l.length > 1 ? 'jouées' : 'jouée'}</span><i style="--p:${100*t/l.length}%"></i></div>`; }).join('')}` : ''}</div>
  ${bloc('Il fallait passer','À droite, le conseil. Ces mains reviennent dans « Mes erreurs » à l’entraînement.',trop)}${bloc('Occasions manquées','Des mains passées qui se jouaient.',man)}${bloc('Mauvaise action','Il fallait jouer, mais autrement.',aut)}${bloc('Bien joué','',bon)}
  ${tout ? '' : `<button class="btn" data-jdel style="margin-top:22px">${jsur === 'del' ? 'Confirmer : effacer cette session' : 'Effacer cette session'}</button>`}
  <p class="pt" style="margin-top:14px">Le journal garde tes 1 500 dernières mains. La sélection stricte n’y est pas appliquée.</p></div></div>`;
}
function jajoute(r) {
  const x = ctx({pos:J.pos, sit:J.sit, adv:J.adv, tapis:J.tapis, deja:J.deja, strict:false}), o = {h:[...J.main], x:court(x), r}, g = juge(o);
  E.jr[J.vu].m.unshift(o); let t = E.jr.reduce((n,s) => n+s.m.length,0); for (let i = E.jr.length-1; t > MAXJ && i >= 0; i--) while (t > MAXJ && E.jr[i].m.length) { E.jr[i].m.pop(); t--; }
  if (g.trop || g.manque || g.autre) noterErreur(o.h,x,false);
  J.dit = {c:g.trop ? 5 : g.manque || g.autre ? 4 : 1, t:g.trop ? 'Il fallait passer' : g.manque ? 'Elle se jouait' : g.autre ? 'Il fallait '+verbe(x,g.a).toLowerCase() : 'Bonne décision', p:nom(o.h)+'. '+(g.a ? '' : raisons(analyse(o.h),0)[0]+' ')+phrase(x,g.m,g.s,g.a)};
  J.main = [];
}
function clicJournal(d) {
  if ('jn' in d) { if (!E.jr.length || E.jr[0].m.length) E.jr.unshift({d:Date.now(), n:0, m:[]}); else E.jr[0].d = Date.now(); E.jr.length = Math.min(E.jr.length,200); if (J) { J.vu = 0; J.dit = ''; } }
  else if (d.jpos) { J.pos = d.jpos; if (J.sit === 'bb' && J.pos !== 'BB') J.sit = 'raise'; } else if (d.jadv) J.adv = d.jadv; else if (d.jtap) J.tapis = +d.jtap; else if (d.jdeja) J.deja = d.jdeja === '1';
  else if (d.jr) { jajoute(+d.jr); }
  else if (d.jv) { const [s,i] = d.jv.split(',').map(Number), o = E.jr[s].m[i]; pose([...o.h]); reprendre(long(o.x)); garder(); aller('decision'); return true; }
  else if (d.jx) { if (jsur !== d.jx) { jsur = d.jx; dire('Touche encore × pour effacer cette main'); return true; } const [s,i] = d.jx.split(',').map(Number); E.jr[s].m.splice(i,1); J.dit = ''; }
  else if ('jdel' in d) { if (jsur !== 'del') { jsur = 'del'; journal(); return true; } E.jr.splice(J.vu,1); J.vu = 0; J.dit = ''; }
  else return false;
  if (!d.jr) { if (!('jn' in d) && !d.jx && !('jdel' in d)) J.dit = ''; } jsur = ''; garder(); journal(); return true;
}

/* ---------- Comparateur ---------- */
function comparer() {
  const z = $('comp'), x = ctx(), H = [E.main, E.cmp];
  const col = i => `<div><button data-pick="${i ? 'cmp' : 'main'}" aria-label="Changer la main ${i+1}">${H[i].length === 4 ? main(H[i]) : '<span class="main">'+'<span class="k v"><b>+</b></span>'.repeat(4)+'</span>'}</button></div>`;
  let s = `<a class="ret" href="#decision">Retour à ma main</a><h2>Comparer deux mains</h2><div class="ch posd"><label class="l" for="p3">Ta position</label><select id="p3" data-posd></select></div><p class="sub" style="margin-top:10px">${resume(x)}.</p><div class="c2x">${col(0)}${col(1)}</div>`;
  if (x.non) s += `<div class="note">${x.non}</div>`;
  else if (H.some(h => h.length < 4)) s += '<p class="sub">Touche les cartes vides pour choisir la deuxième main.</p>';
  else {
    const t = strategie(x), A = H.map(analyse), m = A.map(o => o.m), a = m.map(o => t.A[o.i]), C = m.map(o => t.C[o.i]);
    s += `<div class="c2x">${[0,1].map(i => `<div class="vd c${a[i] ? t.Q[m[i].i] : Math.max(4,t.Q[m[i].i])}">${verbe(x,a[i])}</div>`).join('')}</div>`;
    const lig = (n,v,f,sens) => { const g = v[0] === v[1] ? -1 : (v[0] > v[1]) === (sens > 0) ? 0 : 1; return `<div class="cr"><small>${n}</small><b class="${g === 0 ? 'g' : ''}">${f(v[0],0)}</b><b class="${g === 1 ? 'g' : ''}">${f(v[1],1)}</b></div>`; };
    const sv = {DS:3,SS:2,T:1,R:0}, ouv = ordre(x).slice(0,-1), jou = m.map(o => ouv.filter(p => { const y = ctx({pos:p,sit:'open'}); return !y.non && strategie(y).A[o.i] > 0; }));
    if (C[0] < 100 || C[1] < 100) s += lig('Classement ici (plus petit, meilleur)',C,v => v >= 100 ? 'Hors sélection' : pc(Math.max(.1,v),v < 10 ? 1 : 0),-1);
    s += lig('Famille',[0,0],(v,i) => FN[m[i].fam].n,1)+lig('Couleurs assorties',m.map(o => sv[o.su]),(v,i) => SUITC[m[i].su],1)+lig('Couleur à l’as',A.map(o => o.max),v => v ? v > 1 ? 'Deux fois' : 'Oui' : 'Non',1)
     +lig('Flops avec quinte (sur 286)',A.map(o => o.q.n),v => v,1)+lig('Contre une main au hasard',m.map(o => o.e1),v => pc(v),1)+lig('Contre trois bonnes mains',m.map(o => o.e3),v => pc(v),1)
     +lig('S’ouvre en',jou.map(l => l.length),(v,i) => v === ouv.length ? 'Toutes les places' : v ? jou[i].map(p => nomp(p,x.tb)).join(', ') : 'Aucune place',1);
    const n = C[0] <= C[1] ? 0 : 1, G = A[n], P = A[1-n], g = m[n], p = m[1-n], R = [];
    if (sv[g.su] > sv[p.su]) R.push(`Elle a ${{DS:'deux couleurs assorties',SS:'une couleur assortie',T:'des cartes de la même couleur'}[g.su]}, contre ${{SS:'une seule',T:'trois ou quatre cartes de la même couleur',R:'aucune'}[p.su]} pour l’autre.`);
    if (G.max > P.max) R.push('Elle peut faire la couleur maximale, à l’as.');
    if (G.pq > P.pq+.12) R.push(`Ses cartes se suivent mieux : quinte possible sur ${G.q.n} flops, contre ${P.q.n}.`);
    const hp = o => o.k === 'BR' || !o.pairs.length ? -1 : o.pairs[0]; if (hp(g) > hp(p)) R.push(`Elle a une paire ${hp(g) === 12 ? 'd’as' : 'de '+NOMS[hp(g)]+(hp(g) >= 9 ? 's' : '')}${hp(p) >= 0 ? ', plus haute que celle de l’autre' : ''}.`);
    if (p.k === 'BR' && g.k !== 'BR') R.push('L’autre a trois cartes identiques ou plus, dont au moins une perdue.');
    const iso = o => o.moins.find(l => /^Cartes? isolée/.test(l)); if (iso(P) && !iso(G)) R.push('L’autre a une carte isolée, qui n’aide ni la quinte ni la couleur.');
    if (g.e3 > p.e3+1) R.push(`Elle gagne plus souvent contre plusieurs joueurs : ${pc(g.e3)} contre ${pc(p.e3)}.`);
    s += canon(H[0]) === canon(H[1]) ? '<div class="note">Ce sont deux mains équivalentes : elles se jouent pareil.</div>' : C[0] >= 100 && C[1] >= 100 ? '<div class="note">Aucune de ces deux mains n’aurait dû être ouverte ici.</div>'
     : `<div class="bloc" style="border:0"><h3>Pourquoi la ${n ? 'deuxième' : 'première'} est meilleure</h3><ul class="pl">${(R.length ? R : ['L’écart est faible : ces deux mains se valent presque.']).map(l => `<li>${l}</li>`).join('')}</ul>${a[0] === a[1] ? `<p class="sub" style="margin-top:8px">Ici, la décision est pourtant la même : ${verbe(x,a[0]).toLowerCase()}.</p>` : ''}</div>`;
    s += `<p class="pt">${SRC[t.t.src]}. L’ordre exact des mains est une estimation.</p>`;
  }
  z.innerHTML = s; segpos();
}

/* ---------- Fiche mémo ---------- */
const COURT = {AA:'As',KK:'Rois',QQ:'Dames',JJ:'Valets',TT:'10',PM:'9-9 à 6-6',PP:'5-5 à 2-2',G0:'4 cartes qui se suivent',G1:'Suite avec 1 trou',G2:'Suite avec 1 grand trou',AG:'As et grosses cartes',AM:'As et cartes moyennes',AP:'As et petites cartes',AX:'As et cartes sans lien',XX:'Sans as ni lien'};
const PETIT = new Set(['AA','KK','QQ','JJ','TT','PM','PP']);
function memo() {
  const z = $('memoc'), pos = E.pos, tete = '<a class="ret" href="#tableau">Retour aux mains par position</a><h2>Fiche mémo</h2><div class="ch posd"><label class="l" for="p4">Ta position</label><select id="p4" data-posd></select></div>';
  if (pos === 'BB') { z.innerHTML = tete+`<div class="note">En grosse blinde, tu n’ouvres jamais : tu défends. Choisis l’action d’avant dans « Ma main » pour savoir quoi faire.</div>`; return segpos(); }
  const y = ctx({pos, sit:'open', tapis:100, strict:false, os:'', op:0}), gr = gratis(y), s = strategie(y), T = {};
  const calc = !GUIDE[pos] || pos === 'SB';
  if (calc) for (const m of M) if (COURT[m.k]) { const o = T[m.k] = T[m.k] || {DS:[0,0],SS:[0,0],R:[0,0],T:[0,0]}; o[m.su][0] += m.n; if (s.A[m.i] > (gr ? 1 : 0)) o[m.su][1] += m.n; }
  const G = [[],[],[],[]];
  for (const k in COURT) { const v = calc ? ['DS','SS','R'].map(u => 100*T[k][u][1]/T[k][u][0]) : GUIDE[pos][k]; G[v.every(q => q >= 84.5) ? 0 : v[1] >= 54.5 ? 1 : v[0] >= 54.5 ? 2 : 3].push(k); }
  const n = gr ? s.pr : s.pr+s.pp, b = (i,c,t) => G[i].length ? `<div class="mm c${c}"><h3>${t}</h3>${[['Paires',G[i].filter(k => PETIT.has(k))],['Autres',G[i].filter(k => !PETIT.has(k))]].filter(l => l[1].length).map(([q,l]) => `<p>${q === 'Paires' ? '<b>Paires :</b> ' : '<b>Sans paire :</b> '}${l.map(k => COURT[k][0].toLowerCase()+COURT[k].slice(1)).join(', ')}.</p>`).join('')}</div>` : '';
  z.innerHTML = tete+`<p style="margin:12px 0"><b style="font:700 34px/1 var(--t);color:var(--gold2)">${pc(n)}</b> des mains${gr ? ' à relancer' : ''}, soit environ 1 sur ${fr(100/n)}.${gr ? ' Le reste du temps, tu dis parole, sans rien ajouter.' : pos === 'SB' ? ` Tu relances ${pc(s.pr)} et tu complètes ${pc(s.pp)}.` : ' Tu entres toujours en relançant.'}</p><div class="mms">${b(0,1,'Toujours')}${b(1,2,'Avec au moins une couleur assortie')}${b(2,3,'Seulement avec deux couleurs assorties')}${b(3,5,gr ? 'À ne pas relancer : parole' : 'À passer le plus souvent')}</div>
  <p class="pt" style="margin-top:12px">Quand personne n’est entré avant toi, à 100 BB et sans option. « Toujours » veut dire au moins 85 % du temps, les deux groupes suivants plus d’une fois sur deux. Trois ou quatre cartes de la même couleur se jouent plus serré, et trois cartes identiques se passent. ${!GUIDE[pos] ? 'Total OmahaMate pour 8 joueurs, répartition estimée.' : pos === 'SB' ? 'Répartition estimée à partir du guide Upswing Poker.' : 'Source : guide Upswing Poker.'}</p>`; segpos();
}

/* ---------- Guide ---------- */
function guide() {
  $('guidec').innerHTML = `<h2>Jouer moins de mains, mais les bonnes</h2>
  <p>En Omaha, presque toutes les mains ont l’air jouables. C’est le piège : une bonne main fait travailler ses quatre cartes ensemble.</p>
  <ul><li><b>Compte tes cartes utiles.</b> Une carte isolée te fait jouer à trois cartes contre quatre.</li><li><b>Cherche deux couleurs assorties,</b> surtout avec un as. Sans couleur assortie, beaucoup de belles mains deviennent des mains à passer.</li><li><b>Joue plus serré quand tu parles tôt.</b> À 8 joueurs, le premier à parler n’ouvre que 12 % des mains ; le bouton, 47,2 %.</li><li><b>Méfie-toi des petites paires</b> et des couleurs basses : elles gagnent de petits pots et en perdent de gros.</li><li><b>Tapis profonds :</b> privilégie les tirages maximaux. <b>Tapis courts :</b> les grosses paires prennent de la valeur.</li></ul>
  <h2>Lire les couleurs</h2><div class="leg">${[1,2,3,4,5].map(i => `<span class="c${i}">${QN[i]}</span>`).join('')}</div>
  <p>Pour une main, la couleur dépend de ta place et de la situation : une même main peut être rouge en UTG et verte au bouton. Orange veut dire proche de la limite : passe dans le doute.</p>
  <p><b>Pourcentage de mains à jouer :</b> sur 100 mains reçues, combien tu en joues. <b>Chance de gagner :</b> à quelle fréquence la main l’emporte si tout le monde est à tapis. Ce sont deux choses différentes.</p>
  <h2>D’où viennent les chiffres</h2>
  <p><b>Données de solveur.</b> Les ouvertures par famille et par place viennent du guide d’Upswing Poker (simulation Monker Solver, table à $10/$20). Le guide ne précise pas la profondeur des tapis ; ses totaux correspondent à ceux publiés ailleurs pour 100 BB. Je les ai recomptés sur les 270 725 combinaisons : ils concordent, à quelques dixièmes de point près selon la famille.</p>
  <p><b>Table à 8.</b> Les totaux des deux premières places (12 % en UTG, 14 % en MP) et quatre réponses à une relance, quand le relanceur est en CO ou au bouton, viennent du solveur d’OmahaMate, pour 8 joueurs à 100 BB. Quand ces deux places ont passé, il reste six joueurs : les chiffres du guide Upswing s’appliquent alors. OmahaMate donne des valeurs proches : 17 % en LJ, 22 % en HJ, 31 % en CO et 50 % au bouton. Le détail par famille en UTG et MP est une estimation.</p>
  <p>Les totaux d’ouverture à 50 et 150 BB, et les réponses de l’ouvreur face à une surrelance, viennent des tableaux publics de SolvePoker.</p>
  <p><b>Simulation.</b> Les chances de gagner sont calculées pour cette appli : 60 000 coups par groupe de mains. « Trois bonnes mains » désigne des mains tirées dans les 30 % les plus fortes.</p>
  <p><b>Estimations stratégiques.</b> Je n’ai pas trouvé de données fiables et gratuites pour les coups avec payeurs, les autres relances adverses, les défenses de grosse blinde et les tapis de 200 BB et plus. Ces conseils sont des repères raisonnables, pas des résultats de solveur, et l’appli l’indique à chaque fois. L’ordre des mains dans une même famille est aussi une estimation. Le guide dit seulement que les mains à trois ou quatre cartes de la même couleur se jouent un peu plus serré.</p>
  <p>Guide Upswing, à copier :</p><code>https://upswingpoker.com/wp-content/uploads/2020/04/PLO-Preflop-Guide-RFI-v4-UpswingPoker.pdf</code><p style="margin-top:10px">Tableaux SolvePoker, à copier :</p><code>https://solvepoker.app/plo-preflop-charts</code><p style="margin-top:10px">Chiffres OmahaMate pour 8 joueurs, à copier :</p><code>https://www.omahamate.com/plo-trainer</code>
  <h2>Les montants réels</h2>
  <p>Les blindes sont posées toutes seules. Touche un joueur : passe, paye ou relance, puis ajuste sa mise avec − et +. L’appli en déduit la situation et le conseil change aussitôt. Un joueur que tu ne touches pas a passé. Touche ta propre place pour passer, payer ou relancer toi aussi ; si un joueur te relance ensuite, touche-le et le conseil suit. « Ajouter une option » pose un straddle, « Nouvelle main » efface les cartes, les mises et l’option, et garde les blindes et les caves.</p>
  <p>Le conseil se sert du plus petit tapis entre le tien et celui de l’adversaire, si tu notes sa cave. L’appli calcule le pot, le prix à payer et la relance maximale en Pot Limit. Au départ, une relance est comptée au maximum : baisse-la si besoin. Une place rouge est un adversaire qui a relancé, avec sa mise totale.</p>
  <p>Le conseil dépend du tapis compté en grosses blindes, pas de la somme. Il est calculé pour une petite blinde égale à la moitié de la grosse, comme en 1/2 ou 2/4, et sans la commission de ta salle.</p>
  <p><b>Avec une option,</b> la place suivante parle en premier et l’option parle en dernier. Certaines salles font autrement quand l’option est au bouton. Je n’ai pas trouvé de chiffres de solveur pour ce cas : l’appli prend la situation la plus proche, avec le même nombre de joueurs derrière toi et un tapis compté en options. C’est une estimation.</p>
  <h2>Petit lexique</h2>
  <ul><li><b>UTG, MP, LJ, HJ, CO, BTN, SB, BB :</b> les huit places, dans l’ordre de parole avant le flop. BTN est le bouton, SB et BB les blindes. À 6 joueurs, MP et LJ disparaissent et UTG parle en premier avec cinq joueurs derrière.</li><li><b>BB :</b> grosse blinde, l’unité pour compter les mises.</li><li><b>Option (straddle) :</b> mise volontaire posée avant les cartes, le plus souvent deux grosses blindes.</li><li><b>Relancer au pot :</b> miser le maximum autorisé en Pot Limit.</li><li><b>Surrelancer :</b> relancer quelqu’un qui a déjà relancé (3-bet).</li><li><b>Compléter :</b> ajouter la demi-blinde manquante en petite blinde.</li><li><b>Brelan :</b> trois cartes identiques, souvent grâce à une paire en main.</li><li><b>Combinaison maximale :</b> la meilleure main possible avec les cartes du tableau.</li></ul>
  <h2>Sauvegarde</h2>
  <p id="sauv">${etatSauv()}</p>
  <div class="rg"><button class="btn or" data-export>Créer un fichier de sauvegarde</button><button class="btn" data-import>Récupérer une sauvegarde</button></div><input type="file" id="fic" accept=".json,application/json" hidden>
  <p class="pt" style="margin-top:20px">Outil d’étude, à utiliser en dehors des parties. La plupart des sites de poker interdisent ce type d’aide pendant le jeu.</p>`;
}
const etatSauv = () => window.AndroidBackup ? 'Tout est gardé dans l’appli. Une copie est aussi rangée automatiquement dans Téléchargements, dossier Omaha.' : nuage ? 'Tout est gardé automatiquement et suit ton compte Claude sur tes appareils.' : 'Tout est gardé automatiquement sur cet appareil.';
async function exporter() {
  const d = new Date(), nomf = `Omaha-sauvegarde-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`, txt = JSON.stringify({appli:'omaha',donnees:{[CLEF]:JSON.stringify(E)}});
  if (!window.AndroidSave && window.claude && claude.use) { const dl = await claude.use('downloads'); if (dl) { try { await dl.save({filename:nomf, data:new Blob([txt],{type:'application/json'})}); dire('Sauvegarde créée'); } catch { dire('Sauvegarde annulée'); } return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt],{type:'application/json'})); a.download = nomf; document.body.append(a); a.click(); a.remove(); if (!window.AndroidSave) dire('Sauvegarde créée');
}

/* ---------- Navigation et gestes ---------- */
const VUES = {decision, tableau, mains:liste, entrainement:quiz, journal, comparer, memo, guide}, PARENT = {comparer:'decision', memo:'tableau'};
const vue = () => VUES[location.hash.slice(1)] ? location.hash.slice(1) : 'decision';
let der = '';
function dessiner() {
  deduire();
  const v = vue(); for (const k in VUES) $(k).hidden = k !== v; document.querySelectorAll('nav a,#aide').forEach(a => a.getAttribute('href') === '#'+(PARENT[v] || v) ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
  $('etat').innerHTML = `${nomp(E.pos,E.tb)}, ${E.tapis}${E.tapis === 300 ? '+' : ''} BB<br>${E.tb} joueurs${E.bb ? ', '+blindes() : ''}${E.strict ? ', strict' : ''}`; VUES[v](); segpos(); if (v !== der) { scrollTo(0,0); der = v; }
}
/* Changer de place : on garde ce qu'ont fait les joueurs qui parlent avant. */
function asseoir(p) { sel = ''; if (p === E.pos) return; E.pos = p; E.tours = [{a:E.tours[0].a, m:null}]; deduire(); }
const aller = v => { if (vue() === v) dessiner(); else location.hash = v; };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target.id === 'voile') fermer(); return; } const d = b.dataset;
  if (d.c != null) { const c = +d.c; prov = prov.includes(c) ? prov.filter(o => o !== c) : [...prov, c].slice(0,4); if (prov.length === 4) { if (but === 'jour') { J.main = [...prov]; J.dit = ''; } else if (but === 'cmp') { E.cmp = [...prov]; garder(); } else pose([...prov]); fermer(); dessiner(); } else choix(); return; }
  if ('fermer' in d) return fermer();
  if (b.id === 'mes' || 'pick' in d) return ouvrir(d.pick);
  if (clicJournal(d)) return;
  if (b.classList.contains('siege')) { sel = sel === d.pos ? '' : d.pos; return dessiner(); }
  if ('ferme2' in d) { sel = ''; return dessiner(); }
  if ('annule' in d) { annuler(); garder(); return dessiner(); }
  if (d.fait) { geste(d.fait); garder(); return dessiner(); }
  if (d.pas) { bouger(+d.pas); garder(); return dessiner(); }
  if (d.cave) return ouvrirMises(d.cave);
  if ('opt' in d) { if (!E.os || !E.bb) { sel = ''; regler('os',E.tb === 8 ? 'U8' : 'UTG'); } sel = sel === 'option' ? '' : 'option'; garder(); return dessiner(); }
  if ('sansop' in d) { sel = ''; regler('os',''); garder(); return dessiner(); }
  if ('neuve' in d) { E.main = []; E.tours = [{a:{},m:null}]; E.os = ''; E.op = 0; sel = ''; garder(); return dessiner(); }
  if ('reg' in d) { reg = !reg; return dessiner(); }
  if (d.bl === 'autre') return ouvrirMises(d.bl);
  if (d.mb) { const [k,v] = d.mb.split(':'); regler(k, +v); garder(); if (k === 'cv') fermer(); dessiner(); return feuille ? mises() : undefined; }
  if (d.dev) { E.dev = d.dev; garder(); dessiner(); return mises(); }
  if (d.tb) { E.tb = +d.tb; if (!lieux(E.tb).includes(E.os)) { E.os = ''; E.op = 0; } if (!lieux(E.tb).includes(E.pos)) E.pos = 'UTG'; if (E.qm !== 'err') Q = null; sel = ''; if (J) J.dit = ''; montre = 40; }
  else if (d.pos) { asseoir(d.pos); montre = 40; }
  else if (d.bl) { if (d.bl === 'non') { E.sb = E.bb = E.st = E.op = 0; E.os = ''; E.cv = {}; } else { [E.sb,E.bb] = BLINDES[+d.bl]; if (E.os && E.op <= E.bb) E.op = 2*E.bb; } recaler(); }
  else if (d.tapis) { E.tapis = +d.tapis; E.st = 0; } else if ('strict' in d) E.strict = !E.strict;
  else if ('hasard' in d) { const h = new Set(); while (h.size < 4) h.add(Math.floor(Math.random()*52)); pose([...h]); }
  else if (d.hist) pose([...E.hist[+d.hist]]);
  else if (d.voir) { pose(d.voir.split(',').map(Number)); if (vue() === 'entrainement' && Q) reprendre(Q.x); garder(); return aller('decision'); }
  else if ('comparer' in d) return aller('comparer'); else if ('memo' in d) return aller('memo');
  else if ('fav' in d) { const k = cle(E.main), n = E.fav.filter(h => cle(h) !== k); if (n.length === E.fav.length) { n.unshift([...E.main]); dire('Main gardée'); } E.fav = n; }
  else if (d.fam) { E.fam = d.fam; E.fs = d.su || ''; E.fa = ''; texte = $('cherche').value = ''; montre = 40; garder(); return aller('mains'); }
  else if (d.fs != null) { E.fs = d.fs; montre = 40; } else if (d.fa != null) { E.fa = d.fa; montre = 40; }
  else if (b.id === 'plus') { montre += 40; return liste(); }
  else if (d.rep) return repondre(+d.rep); else if ('suivant' in d) { Q = null; sur = false; return quiz(); }
  else if (d.qm) { E.qm = d.qm; Q = null; }
  else if ('zero' in d) { if (!sur) { sur = true; return quiz(); } sur = false; E.quiz = NEUF().quiz; }
  else if ('export' in d) return exporter(); else if ('import' in d) return $('fic').click(); else return;
  garder(); dessiner();
});
document.addEventListener('change', e => {
  if (e.target.id === 'osel') { regler('os',e.target.value); garder(); return dessiner(); }
  if (e.target.dataset.posd != null) { asseoir(e.target.value); montre = 40; garder(); dessiner(); }
  const id = e.target.id, plus = () => { garder(); clearTimeout(plus0); plus0 = setTimeout(dessiner,180); };
  if (id.startsWith('mb-')) { regler(id.slice(3), nb(e.target.value)); garder(); clearTimeout(plus0); plus0 = setTimeout(() => { dessiner(); if (feuille) mises(); },180); }
  if (id === 'bst') { E.st = nb(e.target.value); if (E.st) E.tapis = palier(E.st/E.bb); plus(); }
  if (e.target.id === 'jsit') { J.sit = e.target.value; if (J.sit === 'bb') J.pos = 'BB'; J.dit = ''; journal(); }
  if (e.target.id === 'jses') { J.vu = e.target.value === 'tout' ? 'tout' : +e.target.value; J.dit = ''; jsur = ''; journal(); }
  if (e.target.id === 'jnb') { E.jr[J.vu].n = Math.min(99999, parseInt(e.target.value.replace(/\D/g,''),10) || 0); garder(); journal(); }
  if (e.target.id === 'fam') { E.fam = e.target.value; montre = 40; garder(); liste(); }
  if (e.target.id === 'fic' && e.target.files[0]) e.target.files[0].text().then(t => { const o = JSON.parse(t); if (!o.donnees || !o.donnees[CLEF]) throw 0; E = propre(JSON.parse(o.donnees[CLEF])); J = Q = null; garder(); dessiner(); dire('Sauvegarde récupérée'); }).catch(() => dire('Ce fichier n’est pas une sauvegarde d’Omaha'));
});
$('cherche').addEventListener('input', e => { texte = e.target.value; montre = 40; liste(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('pick').hidden) fermer(); });
$('logo').addEventListener('error', () => $('logo').remove());

(async () => {
  try { const r = await fetch('mains.csv'); if (!r.ok) throw 0; charger(await r.text()); if (M.length !== 16432) throw 0; }
  catch { $('charge').textContent = 'Les mains n’ont pas pu être chargées. Ferme l’appli puis ouvre-la à nouveau.'; return; }
  $('charge').hidden = true; if (E.main.length === 4 && !E.hist.length) E.hist = [[...E.main]];
  addEventListener('hashchange', dessiner); dessiner();
  /* Version Claude : les préférences suivent le compte. La plus récente gagne. */
  if (window.claude && claude.use) try {
    const [db,u] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !u) return;
    const id = await u.id(); if (!id) return; const doc = db.doc('data/users/'+id+'/etat'), sn = await doc.get(); let loin = null;
    if (sn.exists) try { loin = JSON.parse(sn.data().json); } catch {}
    if (!sn.exists && sn.metadata && sn.metadata.fromCache) return;
    nuage = doc; if (loin && (+loin.t || 0) > E.t) { E = propre(loin); J = Q = null; try { localStorage.setItem(CLEF, JSON.stringify(E)); } catch {} dessiner(); } else if (E.t) garder();
    if (vue() === 'guide') guide();
  } catch {}
})();
}
