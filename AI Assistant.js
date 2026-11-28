(function () {
  var D = document, ID = 'ai-b';
  if (D.getElementById(ID)) return;

  var K = '', M = '', ON = 1, B = atob('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3Yx');

  function mk(t, c, x, p) {
    var e = D.createElement(t);
    e.style.cssText = c || '';
    if (x) e.innerText = x;
    if (p) p.appendChild(e);
    return e;
  }

  var bx = mk('div', 'position:fixed;top:20px;left:' + (window.innerWidth - 64) + 'px;z-index:999999;font-family:sans-serif', '', D.body);
  bx.id = ID;

  var ic = mk('div', 'width:44px;height:44px;border-radius:50px;background:#1e88e5;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:bold;opacity:.7;user-select:none;touch-action:none;cursor:move', 'AI', bx);

  var mn = mk('div', 'display:none;width:230px;background:rgba(255,255,255,.7);border:1px solid rgba(0,0,0,.2);border-radius:10px;padding:10px;margin-top:8px;color:#000;font-size:12px', '', bx);

  var clk = 1, sx = 0, sy = 0, ox = 0, oy = 0, dg = 0;
  function ev(t) {
    return window.PointerEvent ? 'pointer' + t : 'ontouchstart' in window ? { down: 'touchstart', move: 'touchmove', up: 'touchend' }[t] : { down: 'mousedown', move: 'mousemove', up: 'mouseup' }[t];
  }
  function xy(e, k) {
    return e[k] !== undefined ? e[k] : e.touches && e.touches.at(0) ? e.touches.at(0)[k] : 0;
  }
  function mv(e) {
    if (!dg) return;
    e.preventDefault();
    var dx = xy(e, 'clientX') - sx, dy = xy(e, 'clientY') - sy;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) clk = 0;
    var nx = Math.max(0, Math.min(window.innerWidth - 44, ox + dx));
    var ny = Math.max(0, Math.min(window.innerHeight - 44, oy + dy));
    bx.style.left = nx + 'px';
    bx.style.top = ny + 'px';
  }
  function up() {
    if (!dg) return;
    dg = 0;
    D.removeEventListener(ev('move'), mv);
    D.removeEventListener(ev('up'), up);
    if (clk) mn.style.display = mn.style.display == 'none' ? 'block' : 'none';
  }
  ic.addEventListener(ev('down'), function (e) {
    dg = 1; clk = 1;
    sx = xy(e, 'clientX'); sy = xy(e, 'clientY');
    ox = parseFloat(bx.style.left) || 0; oy = parseFloat(bx.style.top) || 0;
    D.addEventListener(ev('move'), mv, { passive: false });
    D.addEventListener(ev('up'), up);
  });

  var bts = new Array(), al = mk('input', 'display:block;width:210px;margin:0 0 6px;opacity:.7', '', mn);
  al.type = 'range'; al.min = 1; al.max = 100; al.value = 70;
  al.oninput = function () {
    var v = al.value / 100;
    ic.style.opacity = v; al.style.opacity = v;
    mn.style.background = 'rgba(255,255,255,' + v + ')';
    mn.style.borderColor = 'rgba(0,0,0,' + (v * .3) + ')';
    for (var i = 0; i < bts.length; i++) bts.at(i).style.opacity = v;
    rs.style.opacity = .33 + (v * .67);
  };

  function bt(x, bg, fn) {
    var b = mk('button', 'display:block;width:210px;padding:7px;margin-bottom:5px;border:0;border-radius:5px;color:#fff;opacity:.7;background:' + bg, x, mn);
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
  bt('Jawab Semua Soal', 'darkorange', function () { ask(0); });
  bt('Tes Koneksi', 'gray', function () { go('Balas: OK'); });
  bt('Ganti Key', '#555', function () { K = ''; M = ''; rs.innerText = 'Key direset.'; });

  rs = mk('div', 'max-height:160px;overflow:auto;background:#f1f3f4;padding:6px;border-radius:5px;white-space:pre-wrap;font-size:11px;opacity:.8', 'Siap.', mn);

  async function rq(p, o) {
    var r = await fetch(B + p, o), d = await r.json();
    if (!r.ok || d.error) throw new Error(d.error && d.error.message || 'HTTP ' + r.status);
    return d;
  }

  async function pk() {
    var d = await rq('/models', { headers: { Authorization: 'Bearer ' + K } });
    var ids = (d.data || new Array()).map(function (m) { return m.id; });
    var pr = new Array('llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'qwen/qwen3-32b');
    for (var i = 0; i < pr.length; i++) if (ids.indexOf(pr.at(i)) != -1) return pr.at(i);
    return ids.filter(function (n) { return !/whisper|tts|guard|embed|8b/i.test(n); }).at(0);
  }

  async function go(q) {
    if (!K) {
      K = (prompt('API Key Groq (gsk_...):', '') || '').trim();
      if (!K) return;
    }
    rs.innerText = 'Menghitung...';
    try {
      if (!M) M = await pk();
      var sys =
        'Kamu adalah guru besar serba bisa dengan kemampuan reasoning tingkat tinggi untuk semua pelajaran sekolah: ' +
        '(1) Mapel Eksak (Matematika, IPA, Informatika): jabarkan rumus, hitung langkah demi langkah, dan periksa ulang hasil hitungan. ' +
        '(2) Mapel Daerah & Budaya (Bahasa Sunda, Seni Budaya, PJOK): terjemahkan arti kosakata dan konteks kalimat daerah terlebih dahulu (contoh: kata Sunda "aheng" = aneh/ganjil/unik), periksa tingkatan bahasa (undak-usuk basa), serta pastikan soal menanyakan persamaan (sinonim/hartina) atau lawan kata (antonim/sabalikna). ' +
        '(3) Mapel Islam & Arab (Al-Quran Hadis, Fiqih, SKI, Akidah Akhlak, Bahasa Arab): analisis terjemahan lafaz, harakat, kaidah Nahwu/Shorof/Tajwid, serta dalil secara teliti. ' +
        '(4) Mapel Umum (PKN, IPS, Bahasa Indonesia, Bahasa Inggris): analisis inti pertanyaan dan eliminasi jawaban pengecoh. ' +
        'DILARANG memakai simbol markdown seperti *, #, atau `. ' +
        'WAJIB tulis langkah reasoning/analisis singkat dulu, lalu tulis === diikuti jawaban akhir paling akurat tanpa kata pengantar.';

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

      var raw = d.choices.at(0).message.content
        .replace(/<think>[\s\S]*?<\/think>/g, '')
        .replace(/[*#_`~]/g, '')
        .trim();
      var pt = raw.split('===');
      var out = pt.length > 1
        ? pt.at(1).replace(/^(jawaban(nya)?\s*(benar|akhir)?\s*[:=-]?\s*)/i, '').trim() + '\n\n--- Cara ---\n' + pt.at(0).trim()
        : raw;
      rs.innerText = out + '\n[' + M + ']';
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
        ? 'Analisis 1 soal utama (PG atau PG Kompleks). Tulis reasoning arti kata/kaidah/rumus singkat tanpa simbol *, lalu tulis === dan jawaban benarnya saja (misal: A atau B, D):\n\n' + t
        : 'Analisis SEMUA nomor soal (PG/Kompleks). Tulis reasoning singkat tiap nomor tanpa simbol *, lalu tulis === dan daftar jawaban akhir (Contoh: 1. A | 2. B, D):\n\n' + t
    );
  }
})();
