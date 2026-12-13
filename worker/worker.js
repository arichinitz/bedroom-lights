const HTML = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bedroom Lights</title>
<style>
:root{--b:0;--rgb:255,201,77}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#fff;
background:linear-gradient(135deg,#1a1040,#2b1055 45%,#0f3057)}
.card{width:min(380px,92vw);padding:28px 24px;border-radius:28px;text-align:center;margin:20px 0;
background:rgba(255,255,255,.08);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
border:1px solid rgba(255,255,255,.15);box-shadow:0 20px 60px rgba(0,0,0,.45)}
h1{margin:0;font-size:1.4rem;letter-spacing:.5px}
.sub{opacity:.6;font-size:.85rem;margin:4px 0 12px}
.bulb{width:110px;height:110px;margin:10px auto 6px;border-radius:50%;
background:radial-gradient(circle at 50% 40%,rgba(255,255,255,.9),rgb(var(--rgb)) 55%);
opacity:calc(.15 + var(--b)*.85);
box-shadow:0 0 calc(var(--b)*90px) calc(var(--b)*26px) rgba(var(--rgb),calc(var(--b)*.75));
transition:all .3s}
.live{font-size:1rem;opacity:.85;margin-bottom:14px}
.live b{font-size:1.5rem}
.entry{display:flex;align-items:center;justify-content:center;gap:10px}
.step{width:52px;height:52px;border-radius:16px;border:0;font-size:1.8rem;font-weight:700;color:#fff;
background:rgba(255,255,255,.14);cursor:pointer}
#lv{width:96px;height:64px;border-radius:18px;border:2px solid rgba(255,255,255,.25);
background:rgba(0,0,0,.25);color:#fff;font-size:2.4rem;font-weight:700;text-align:center;
-moz-appearance:textfield}
#lv::-webkit-outer-spin-button,#lv::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.lbl{margin:16px 0 6px;font-size:.8rem;letter-spacing:1px;text-transform:uppercase;opacity:.6}
.pending{min-height:1.3em;margin:10px 0 4px;font-size:.85rem;font-weight:600;color:#ffd166;opacity:0;transition:opacity .2s}
.pending.show{opacity:1}
.chips{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:8px 0 6px}
.chip{padding:10px 0;border:0;border-radius:12px;background:rgba(255,255,255,.12);color:#fff;
font-size:1rem;font-weight:600;cursor:pointer}
.chip.sel{background:linear-gradient(135deg,#ff9d2e,#ff5e62)}
.sw{height:44px;border-radius:12px;border:2px solid rgba(255,255,255,.25);cursor:pointer;padding:0}
.sw.sel{border-color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.35)}
.row{display:flex;gap:10px;margin-top:14px}
.act{flex:1;padding:15px 0;border:0;border-radius:16px;font-size:1.05rem;font-weight:700;color:#fff;cursor:pointer;transition:transform .1s,opacity .2s}
.act:active{transform:scale(.96)}
.act:disabled{opacity:.5;cursor:wait}
.send{flex:2;background:linear-gradient(135deg,#ff9d2e,#ff5e62)}
.off{background:linear-gradient(135deg,#4b6cb7,#182848)}
input[type=password]{width:100%;margin-top:18px;padding:12px;border-radius:14px;border:1px solid rgba(255,255,255,.2);
background:rgba(0,0,0,.25);color:#fff;font-size:1rem;text-align:center}
#msg{min-height:1.2em;margin:12px 0 0;font-size:.9rem;opacity:.85}
</style></head><body>
<div class="card">
<h1>Bedroom Lights</h1>
<div class="sub">pick a level and color, then press send</div>
<div class="bulb"></div>
<div class="live">Live: <b id="liveTxt">--</b> / 10</div>

<div class="lbl">Brightness</div>
<div class="entry">
<button class="step" onclick="nudge(-1)">&minus;</button>
<input id="lv" type="number" min="1" max="10" step="1" inputmode="numeric" placeholder="1-10">
<button class="step" onclick="nudge(1)">+</button>
</div>
<div class="chips" id="chips"></div>

<div class="lbl">Color</div>
<div class="chips" id="sws"></div>

<div class="pending" id="pending">Not sent yet</div>
<div class="row">
<button class="act send" id="sendBtn" onclick="sendInput()">Send</button>
<button class="act off" id="offBtn" onclick="sendOff()">OFF</button>
</div>
<input type="password" id="pw" placeholder="password">
<p id="msg"></p>
</div>
<script>
var $ = function(id){ return document.getElementById(id); };
var live = -1;
var liveHex = 'ffffff';
var selHex = 'ffffff';
var busy = false;

// The 10 colors (edit the hex values here to fine-tune how they look on the strip)
var NAMES = ['Red','Green','Blue','Yellow','Purple','Pink','Light blue','Orange','White','Light green'];
var SW    = ['ff0000','00ff00','0000ff','ffc800','9b00ff','ff2090','4dc3ff','ff4000','ffffff','80ff60'];

function readInput(){
  var s = $('lv').value;
  if (s === '') return null;
  var n = Number(s);
  if (!isFinite(n)) return null;
  return Math.round(n);
}
function rgbOf(h){
  return parseInt(h.substr(0,2),16) + ',' + parseInt(h.substr(2,2),16) + ',' + parseInt(h.substr(4,2),16);
}
function nameOf(h){
  var i = SW.indexOf(h);
  return i >= 0 ? NAMES[i] : 'custom color';
}
function refreshUI(){
  var n = readInput();
  var chips = document.querySelectorAll('#chips .chip');
  for (var i = 0; i < chips.length; i++){
    chips[i].className = 'chip' + (n === i + 1 ? ' sel' : '');
  }
  var sws = document.querySelectorAll('#sws .sw');
  for (var j = 0; j < sws.length; j++){
    sws[j].className = 'sw' + (SW[j] === selHex ? ' sel' : '');
  }
  var changed = (n !== null && n !== live) || (selHex !== liveHex);
  $('pending').className = 'pending' + (changed ? ' show' : '');
}
function paintLive(v, hex){
  live = v;
  liveHex = hex;
  document.documentElement.style.setProperty('--b', v / 10);
  document.documentElement.style.setProperty('--rgb', rgbOf(hex));
  $('liveTxt').textContent = v === 0 ? 'OFF' : v;
  refreshUI();
}
function nudge(d){
  var n = readInput();
  if (n === null) n = live > 0 ? live : 5;
  n = Math.max(1, Math.min(10, n + d));
  $('lv').value = n;
  refreshUI();
}
function saveTxt(){ try{ localStorage.setItem('lightpw', $('pw').value); }catch(e){} }

async function send(v, hex){
  if (busy) return;
  if (!$('pw').value){ $('msg').textContent = 'Enter the password first'; return; }
  busy = true;
  $('sendBtn').disabled = true; $('offBtn').disabled = true;
  $('msg').textContent = 'Sending...';
  try{
    var r = await fetch('/set',{method:'POST',body:JSON.stringify({pw:$('pw').value,level:v,color:hex})});
    if (r.ok){
      var t = await r.text();
      paintLive(v, hex || liveHex);
      $('msg').textContent = t === 'same' ? 'Already set to that' : (v === 0 ? 'Turned off' : 'Sent: level ' + v + ', ' + nameOf(hex || liveHex));
      saveTxt();
    } else {
      $('msg').textContent = r.status === 401 ? 'Wrong password' : 'Error ' + r.status;
    }
  }catch(e){ $('msg').textContent = 'Network error'; }
  busy = false;
  $('sendBtn').disabled = false; $('offBtn').disabled = false;
}
function sendInput(){
  var n = readInput();
  if (n === null || n < 1 || n > 10){ $('msg').textContent = 'Type a whole number from 1 to 10'; return; }
  $('lv').value = n;
  send(n, selHex);
}
function sendOff(){ send(0, undefined); }

async function sync(){
  if (!$('pw').value) return;
  try{
    var r = await fetch('/get',{method:'POST',body:JSON.stringify({pw:$('pw').value})});
    if (r.ok){
      var parts = (await r.text()).split(',');
      var v = Math.max(0, Math.min(10, parseInt(parts[0], 10) || 0));
      var hex = /^[0-9a-f]{6}$/.test(parts[1] || '') ? parts[1] : 'ffffff';
      selHex = hex;
      paintLive(v, hex);
      if (v > 0 && readInput() === null) $('lv').value = v;
      refreshUI();
      $('msg').textContent = 'Connected';
      saveTxt();
    } else { $('msg').textContent = 'Wrong password'; }
  }catch(e){}
}

(function init(){
  var box = $('chips');
  for (var i = 1; i <= 10; i++){
    (function(n){
      var b = document.createElement('button');
      b.className = 'chip';
      b.textContent = n;
      b.onclick = function(){ $('lv').value = n; refreshUI(); };
      box.appendChild(b);
    })(i);
  }
  var sbox = $('sws');
  for (var k = 0; k < SW.length; k++){
    (function(h, nm){
      var b = document.createElement('button');
      b.className = 'sw';
      b.title = nm;
      b.setAttribute('aria-label', nm);
      b.style.background = '#' + h;
      b.onclick = function(){ selHex = h; refreshUI(); };
      sbox.appendChild(b);
    })(SW[k], NAMES[k]);
  }
  $('lv').addEventListener('input', refreshUI);
  $('lv').addEventListener('keydown', function(e){ if (e.key === 'Enter') sendInput(); });
  $('pw').addEventListener('change', sync);
  paintLive(0, 'ffffff');
  $('liveTxt').textContent = '--';
  try{ var s = localStorage.getItem('lightpw'); if (s){ $('pw').value = s; sync(); } }catch(e){}
})();
</script></body></html>`;

function parse(raw) {
  const p = (raw || "0").trim().split(",");
  let lvl = parseInt(p[0], 10);
  if (!Number.isFinite(lvl)) lvl = 0;
  lvl = Math.max(0, Math.min(10, lvl));
  const hex = /^[0-9a-fA-F]{6}$/.test(p[1] || "") ? p[1].toLowerCase() : "ffffff";
  return { lvl, hex };
}

// The light's state lives in one D1 row: "level,hex" (for example "7,ff8800").
async function readVal(env) {
  const val = await env.DB.prepare("SELECT val FROM light WHERE id = 1").first("val");
  return val || "0,ffffff";
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    // The control page
    if (url.pathname === "/") {
      return new Response(HTML, { headers: { "content-type": "text/html;charset=utf-8" } });
    }

    // Polled by the ESP32 (protected by DEVICE_KEY)
    if (url.pathname === "/state") {
      if (url.searchParams.get("key") !== env.DEVICE_KEY) return new Response("no", { status: 401 });
      const c = parse(await readVal(env));
      return new Response(c.lvl + "," + c.hex, { headers: { "cache-control": "no-store" } });
    }

    // Used by the page to show the live state (protected by PASSWORD)
    if (url.pathname === "/get" && req.method === "POST") {
      let body;
      try { body = await req.json(); } catch { return new Response("bad", { status: 400 }); }
      if (body.pw !== env.PASSWORD) return new Response("no", { status: 401 });
      const c = parse(await readVal(env));
      return new Response(c.lvl + "," + c.hex, { headers: { "cache-control": "no-store" } });
    }

    // Used by the page's Send / OFF buttons (protected by PASSWORD)
    if (url.pathname === "/set" && req.method === "POST") {
      let body;
      try { body = await req.json(); } catch { return new Response("bad", { status: 400 }); }
      if (body.pw !== env.PASSWORD) return new Response("no", { status: 401 });

      let lvl = Math.round(Number(body.level));
      if (!Number.isFinite(lvl)) return new Response("bad", { status: 400 });
      lvl = Math.max(0, Math.min(10, lvl));

      const raw = await readVal(env);
      let hex = parse(raw).hex; // keep old color unless a new one is sent
      if (body.color !== undefined) {
        const c = String(body.color).replace("#", "").toLowerCase();
        if (!/^[0-9a-f]{6}$/.test(c)) return new Response("bad", { status: 400 });
        hex = c;
      }

      const next = lvl + "," + hex;
      if (raw === next) return new Response("same"); // no write when nothing changed
      await env.DB.prepare("UPDATE light SET val = ?1 WHERE id = 1").bind(next).run();
      return new Response("ok");
    }

    return new Response("not found", { status: 404 });
  }
};
