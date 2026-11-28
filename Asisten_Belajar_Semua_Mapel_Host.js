(function () {
  var D = document, ID = 'ai-b';
  if (D.getElementById(ID)) return;

  var K = '', M = '', ON = 1;
  var B = atob('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3Yx');

  function mk(t, c, x, p) {
    var e = D.createElement(t);
    e.style.cssText = c;
    if (x) e.innerText = x;
    if (p) p.appendChild(e);
    return e;
  }

  var bx = mk(
    'div',
    'position:fixed;top:20px;left:' + (window.innerWidth - 64) + 'px;z-index:999999;font-family:sans-serif',
    '',
    D.body
  );
  bx.id = ID;

  var ic = mk(
    'div',
    'width:44px;height:44px;border-radius:50px;background:#1e88e5;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:bold;opacity:.7;user-select:none;touch-action:none',
    'AI',
    bx
  );

  var mn = mk(
    'div',
    'display:none;width:220px;background:rgba(255,255,255,.7);border:1px solid #999;border-radius:10px;padding:9px;margin-top:8px;color:#000;font-size:12px',
    '',
    bx
  );

  var ck = 1, sx = 0, sy = 0, ox = 0, oy = 0, dg = 0;
  function ev(t) {
    return window.PointerEvent ? 'pointer' + t : 'touch' + (t == 'down' ? 'start' : t == 'move' ? 'move' : 'end');
  }
  function mv(e) {
    if (!dg) return;
    e.preventDefault();
    var t = e.touches ? e.touches.at(0) : e;
    var dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) ck = 0;
    bx.style.left = Math.max(0, Math.min(window.innerWidth - 44, ox + dx)) + 'px';
    bx.style.top = Math.max(0, Math.min(window.innerHeight - 44, oy + dy)) + 'px';
  }
  function up() {
    if (!dg) return;
    dg = 0;
    D.removeEventListener(ev('move'), mv);
    D.removeEventListener(ev('up'), up);
    if (ck) mn.style.display = mn.style.display == 'none' ? 'block' : 'none';
  }
  ic.addEventListener(ev('down'), function (e) {
    dg = 1; ck = 1;
    var t = e.touches ? e.touches.at(0) : e;
    sx = t.clientX; sy = t.clientY;
    ox = parseFloat(bx.style.left) || 0;
    oy = parseFloat(bx.style.top) || 0;
    D.addEventListener(ev('move'), mv, { passive: false });
    D.addEventListener(ev('up'), up);
  });

  var bts = new Array();
  var al = mk('input', 'display:block;width:200px;margin:0 0 6px;opacity:.7', '', mn);
  al.type = 'range'; al.min = 1; al.max = 100; al.value = 70;
  al.oninput = function () {
    var v = al.value / 100;
    ic.style.opacity = al.style.opacity = v;
    mn.style.background = 'rgba(255,255,255,' + v + ')';
    for (var i = 0; i < bts.length; i++) bts.at(i).style.opacity = v;
    rs.style.opacity = .33 + (v * .67);
  };

  function bt(x, bg, fn) {
    var b = mk(
      'button',
      'display:block;width:200px;padding:7px;margin-bottom:5px;border:0;border-radius:5px;color:#fff;opacity:.7;background:' + bg,
      x,
      mn
    );
    b.onclick = fn;
    bts.push(b);
    return b;
  }

  var rs;
  bt('AI: ON', 'green', function () {
    ON = !ON;
    this.innerText = ON ? 'AI: ON' : 'AI: OFF';
    this.style.background = ON ? 'green' : 'red';
  });
  bt('Jawab 1 Soal', 'royalblue', function () { ask(1); });
  bt('Jawab Semua', 'darkorange', function () { ask(0); });
  bt('Tes Koneksi', 'gray', function () { go('Balas: OK'); });
  bt('Ganti Key', '#555', function () { K = M = ''; rs.innerText = 'Reset.'; });

  rs = mk(
    'div',
    'max-height:170px;overflow:auto;background:#f1f3f4;padding:7px;border-radius:5px;white-space:pre-wrap;font-size:12px;opacity:.8;color:#111',
    'Siap.',
    mn
  );

  async function rq(p, o) {
    var r = await fetch(B + p, o);
    var d = await r.json();
    if (!r.ok || d.error) throw new Error((d.error && d.error.message) || 'HTTP ' + r.status);
    return d;
  }

  async function pk() {
    var d = await reqModels();
    var ids = (d.data || new Array()).map(function (m) { return m.id; });
    var pr = new Array('llama-3.3-70b-versatile', 'openai/gpt-oss-120b');
    for (var i = 0; i < pr.length; i++) {
      if (ids.indexOf(pr.at(i)) != -1) return pr.at(i);
    }
    return ids.filter(function (n) { return !/whisper|tts|guard|embed|8b/i.test(n); }).at(0);
  }

  function reqModels() {
    return rq('/models', { headers: { Authorization: 'Bearer ' + K } });
  }

  function cln(s) {
    return (s || '')
      .replace(/<think>[\s\S]*?<\/think>/g, '')
      .replace(/[*#_`~]/g, '')
      .replace(/^(jawaban(nya)?\s*(benar|akhir)?\s*[:=-]?\s*)/i, '')
      .trim();
  }

  function shw(a, dt) {
    rs.innerHTML = '';
    mk('div', 'font-weight:bold;font-size:13px', a, rs);
    if (dt) {
      var b = mk(
        'button',
        'margin-top:5px;padding:3px 7px;border:1px solid #999;border-radius:4px;background:#fff;color:#222;font-size:11px',
        'Lihat Detail',
        rs
      );
      var d = mk(
        'div',
        'display:none;margin-top:5px;padding-top:5px;border-top:1px dashed #bbb;font-size:11px;color:#333',
        dt,
        rs
      );
      b.onclick = function () {
        var o = d.style.display == 'none';
        d.style.display = o ? 'block' : 'none';
        b.innerText = o ? 'Tutup Detail' : 'Lihat Detail';
      };
    }
  }

  async function go(q) {
    if (!K) {
      K = (prompt('API Key Groq:', '') || '').trim();
      if (!K) return;
    }
    rs.innerText = 'Menganalisis...';
    try {
      if (!M) M = await pk();
      var sys =
        'Pakar 15 mapel (MTK, IPA, IPS, PKN, Informatika, B.Indo, B.Sunda, B.Inggris, B.Arab, Quran Hadis, Fiqih, SKI, Akidah Akhlak, PJOK, Seni Budaya). ' +
        'WAJIB reasoning teliti: artikan dulu kata kunci & konteks (terutama B.Sunda seperti aheng = aneh/ganjil, B.Arab, B.Inggris), cek soal minta sinonim atau antonim, hitung rumus bertahap. ' +
        'DILARANG pakai *, #, `. Pisahkan jawaban akhir dan penjelasan dengan tanda |||. ' +
        'Format wajib: HANYA huruf/teks jawaban akhir tanpa kata pengantar ||| Penjelasan/cara hitung.';

      var d = await rq('/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + K },
        body: JSON.stringify({
          model: M,
          temperature: 0.1,
          messages: new Array(
            { role: 'system', content: sys },
            { role: 'user', content: q }
          )
        })
      });

      var raw = d.choices.at(0).message.content;
      var pt = raw.split('|||');
      if (pt.length > 1) {
        shw(cln(pt.at(0)), cln(pt.at(1)));
      } else {
        shw(cln(raw), '');
      }
    } catch (e) {
      M = '';
      rs.innerText = 'ERR: ' + e.message;
    }
  }

  function ask(o) {
    if (!ON) return;
    var t = D.body.innerText.slice(0, 14000);
    go(
      o
        ? 'Reasoning 1 soal utama (PG/Kompleks). Format wajib: HANYA jawaban benar (contoh: A atau B, D) ||| Penjelasan arti kata/rumus:\n\n' + t
        : 'Reasoning SEMUA soal (PG/Kompleks). Format wajib: Daftar jawaban (1. A | 2. B, D) ||| Penjelasan singkat tiap nomor:\n\n' + t
    );
  }
})();
                    
