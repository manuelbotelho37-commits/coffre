# Fabrique gotomail/index.html (appli Android) à partir de la page Go to Mail de Claude.
# Usage : python3 gotomail/build-page.py <page claude index.html>
import sys, re
s = open(sys.argv[1], encoding="utf-8").read()
def rep(a, b, n=1):
    global s
    assert s.count(a) >= 1, "introuvable : " + a[:60]
    s = s.replace(a, b, n)
rep('<script>\n{\nconst G=', '<script src="gm-shim.js"></script>\n<script>\n{\nconst G=')
# Dans l'appli Android : Gmail seulement (Outlook et le Classeur restent dans la version Claude).
rep('[[G,searchGmail],[O,searchOutlook],["Classeur",searchClasseur]]', '[[G,searchGmail]]')
rep('let left=withMail?3:1', 'let left=1')
rep('<div id="status">Gmail et Outlook, en lecture seule.</div>', '<div id="status">Gmail, en lecture seule. Ce que tu ouvres reste dans le téléphone, même sans Internet.</div>')
rep('· Gmail ${ng} · Outlook ${no}${nc?" · Classeur "+nc:""}', '')
rep('<head>', '<head>\n<link rel="manifest" href="manifest.webmanifest">', 1)
# Le dépôt est public : on retire l'adresse pro (code Outlook, inutile dans l'appli Android).
s = re.sub(r'\+"&login_hint=[^"]*"', '', s)
s = re.sub(r'/\^m\\\.[a-z]+@[a-z-]+\\\.com\$/i', '/^$/', s)
assert "login_hint" not in s and "@" + "groupe" not in s
open(sys.argv[2] if len(sys.argv) > 2 else "gotomail/index.html", "w", encoding="utf-8").write(s)
print("ok")
