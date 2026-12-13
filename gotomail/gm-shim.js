/* Go to Mail – version Android autonome.
   Remplace les connecteurs de Claude par un accès direct à Gmail (même connexion Google que le Classeur),
   et garde dans le téléphone tout ce qui a déjà été ouvert, pour le relire sans Internet. */
(function(){
  const API = "https://gmail.googleapis.com/gmail/v1/users/me/";
  const AUTH = "https://manuelbotelho37-commits.github.io/classeur/auth.html";
  const TK = "gtm-tok";

  /* ---------- petite base locale (IndexedDB) ---------- */
  let dbP = null;
  const idb = () => dbP || (dbP = new Promise((ok, ko) => {
    const r = indexedDB.open("gotomail", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("kv"); r.result.createObjectStore("th"); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  }));
  const tx = async (store, mode, fn) => { const d = await idb(); return new Promise((ok, ko) => {
    const t = d.transaction(store, mode); const s = t.objectStore(store); const req = fn(s);
    t.oncomplete = () => ok(req && req.result); t.onerror = () => ko(t.error); }); };
  const kvGet = k => tx("kv", "readonly", s => s.get(k)).catch(() => undefined);
  const kvSet = (k, v) => tx("kv", "readwrite", s => s.put(v, k)).catch(() => {});
  const thPut = list => tx("th", "readwrite", s => { list.forEach(t => s.put(t, t.id)); }).catch(() => {});
  const thAll = () => tx("th", "readonly", s => s.getAll()).catch(() => []);

  /* ---------- connexion Google ---------- */
  let waiters = [];
  function saveTok(t, e){ try{ localStorage.setItem(TK, JSON.stringify({t, exp: Date.now() + (Math.max(60, +e || 3600) - 60) * 1000})); }catch(_){}
    hideLogin(); const w = waiters; waiters = []; w.forEach(f => f(t)); }
  window.__gTok = (t, e) => saveTok(t, e);
  if (window.__pendingTok) { const p = window.__pendingTok; saveTok(p[0], p[1]); }
  function curTok(){ try{ const o = JSON.parse(localStorage.getItem(TK)); if (o && o.t && o.exp > Date.now()) return o.t; }catch(_){} return null; }
  function dropTok(){ try{ localStorage.removeItem(TK); }catch(_){} }
  let bar = null;
  function showLogin(){
    if (bar) return;
    bar = document.createElement("div");
    bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:99;background:#1c222a;border:1px solid #4a3f22;border-radius:16px;padding:14px;display:flex;gap:12px;align-items:center;box-shadow:0 10px 30px rgba(0,0,0,.5);font:15px Inter,system-ui,sans-serif;color:#e9e7e1";
    bar.innerHTML = '<div style="flex:1">Connecte Go to Mail à Gmail pour chercher tes mails.</div><button style="padding:10px 14px;border-radius:12px;border:1px solid #c89b3c;background:linear-gradient(180deg,#e2bd6a,#c89b3c);color:#14181d;font-weight:700">Se connecter</button>';
    bar.querySelector("button").onclick = login;
    document.body.appendChild(bar);
  }
  function hideLogin(){ if (bar){ bar.remove(); bar = null; } }
  function login(){
    const back = (window.AndroidAuth && AndroidAuth.scheme) ? AndroidAuth.scheme() : "";
    const url = AUTH + "?back=" + encodeURIComponent(back);
    if (window.AndroidAuth) AndroidAuth.start(url); else window.open(url, "_blank");
  }
  function token(){ const t = curTok(); if (t) return Promise.resolve(t); showLogin(); return new Promise(ok => waiters.push(ok)); }

  async function api(path){
    for (let i = 0; i < 2; i++){
      const t = await token();
      const r = await fetch(API + path, {headers: {Authorization: "Bearer " + t}});
      if (r.status === 401){ dropTok(); continue; }
      if (!r.ok) throw {code: "http", message: "Gmail a répondu " + r.status};
      return r.json();
    }
    throw {code: "auth", message: "Connexion à Gmail refusée."};
  }

  /* ---------- mise en forme comme le connecteur Gmail ---------- */
  const hdr = (m, n) => { const h = ((m.payload || {}).headers || []).find(x => x.name.toLowerCase() === n.toLowerCase()); return h ? h.value : ""; };
  function addrs(v){ const out = []; const re = /(?:"?([^"<,]*?)"?\s*<([^<>\s,]+@[^<>\s,]+)>|([^\s<>,;"]+@[^\s<>,;"]+))/g; let m;
    while ((m = re.exec(v || ""))) out.push({email: (m[2] || m[3]).trim(), name: (m[1] || "").trim()}); return out; }
  function meta(m){
    const from = addrs(hdr(m, "From")), to = addrs(hdr(m, "To")), cc = addrs(hdr(m, "Cc"));
    const names = [...from, ...to, ...cc].filter(a => a.name).map(a => ({emailAddress: a.email, displayName: a.name}));
    return {id: m.id, threadId: m.threadId, labelIds: m.labelIds || [], date: new Date(+m.internalDate || Date.now()).toISOString(),
      subject: hdr(m, "Subject"), snippet: m.snippet || "", sender: (from[0] || {}).email || hdr(m, "From"),
      toRecipients: to.map(a => a.email), ccRecipients: cc.map(a => a.email), addressDisplayNames: names};
  }
  const b64 = s => { try{ const bin = atob(String(s || "").replace(/-/g, "+").replace(/_/g, "/")); return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))); }catch(_){ return ""; } };
  function walk(p, acc){ if (!p) return acc;
    const mt = (p.mimeType || "").toLowerCase();
    if (p.filename && p.body && (p.body.attachmentId || p.body.data)) acc.atts.push({filename: p.filename, mimeType: p.mimeType, size: p.body.size || 0});
    else if (mt === "text/plain" && p.body && p.body.data && !acc.plain) acc.plain = b64(p.body.data);
    else if (mt === "text/html" && p.body && p.body.data && !acc.html) acc.html = b64(p.body.data);
    (p.parts || []).forEach(x => walk(x, acc)); return acc; }
  function h2t(h){ const d = new DOMParser().parseFromString(h || "", "text/html"); d.querySelectorAll("style,script,head").forEach(n => n.remove());
    d.querySelectorAll("br").forEach(n => n.replaceWith("\n")); d.querySelectorAll("p,div,tr,li,h1,h2,h3,blockquote").forEach(n => n.append("\n"));
    return (d.body ? d.body.textContent : "").replace(/ /g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(); }

  const wrap = obj => ({content: [{type: "text", text: JSON.stringify(obj)}]});
  const offline = () => navigator.onLine === false;

  async function searchThreads(input){
    const key = "s:" + input.query;
    try{
      if (offline()) throw {code: "offline"};
      const l = await api("threads?maxResults=" + (input.pageSize || 20) + "&q=" + encodeURIComponent(input.query));
      const threads = await Promise.all((l.threads || []).map(async t => {
        const d = await api("threads/" + t.id + "?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Subject");
        const ms = (d.messages || []).map(meta);
        return {id: t.id, messageCount: ms.length, messages: ms, viewUrl: "https://mail.google.com/mail/u/0/#all/" + t.id};
      }));
      const out = {threads}; kvSet(key, out); thPut(threads); return out;
    }catch(e){
      const c = await kvGet(key); if (c) return c;
      if (e && e.code === "auth") throw e;
      // Hors connexion : recherche dans tout ce qui est déjà gardé dans le téléphone.
      const words = String(input.query).replace(/-?\w+:\S+/g, " ").toLowerCase().split(/\s+/).filter(Boolean);
      const all = await thAll();
      const hit = all.filter(t => { const txt = JSON.stringify(t.messages.map(m => [m.subject, m.snippet, m.sender, m.addressDisplayNames])).toLowerCase(); return words.every(w => txt.includes(w)); });
      if (!hit.length && offline()) throw {code: "offline", message: "Pas d'Internet : aucun mail gardé dans le téléphone ne correspond."};
      return {threads: hit.slice(0, 40)};
    }
  }
  async function getThread(input){
    const key = "t:" + input.threadId;
    try{
      if (offline()) throw {code: "offline"};
      const d = await api("threads/" + input.threadId + "?format=full");
      const messages = (d.messages || []).map(m => { const acc = walk(m.payload, {atts: [], plain: "", html: ""});
        return Object.assign(meta(m), {plaintextBody: acc.plain || h2t(acc.html), attachments: acc.atts}); });
      const out = {id: d.id, messages}; kvSet(key, out); return out;
    }catch(e){ const c = await kvGet(key); if (c) return c; throw (e && e.code === "offline") ? {code: "offline", message: "Pas d'Internet, et ce mail n'a jamais été ouvert dans le téléphone."} : e; }
  }
  async function getMessage(input){
    const key = "r:" + input.messageId;
    const c = await kvGet(key); if (c) return c;          // une pièce jointe déjà ouverte se rouvre tout de suite, même sans Internet
    if (offline()) throw {code: "offline", message: "Pas d'Internet, et cette pièce jointe n'a jamais été ouverte dans le téléphone."};
    const d = await api("messages/" + input.messageId + "?format=raw");
    const out = {id: d.id, raw: d.raw}; kvSet(key, out); return out;
  }

  const mcp = {
    async callTool(srv, tool, input){
      if (srv !== "Gmail") throw {code: "not_granted", message: "Outlook n'est pas dans l'appli Android. Cherche tes mails Outlook dans Go to Mail sur Claude."};
      if (tool === "search_threads") return wrap(await searchThreads(input));
      if (tool === "get_thread") return wrap(await getThread(input));
      if (tool === "get_message") return wrap(await getMessage(input));
      throw {code: "unknown", message: "Action inconnue : " + tool};
    }
  };
  const downloads = {
    save({filename, data}){ return new Promise((ok, ko) => { const fr = new FileReader();
      fr.onload = () => { try{ AndroidSave.save(filename || "fichier", (data && data.type) || "application/octet-stream", String(fr.result).split(",")[1] || ""); ok(); }catch(e){ ko(e); } };
      fr.onerror = () => ko(fr.error); fr.readAsDataURL(data); }); }
  };
  window.claude = { use(name){
    if (name === "mcp") return Promise.resolve(mcp);
    if (name === "downloads") return Promise.resolve(downloads);
    return Promise.reject({code: "capability_disabled"});
  }};
  window.__goToMailAndroid = true;
  document.addEventListener("DOMContentLoaded", () => { if (!curTok()) showLogin(); });
})();
