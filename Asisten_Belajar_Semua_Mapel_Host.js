(function () {
  const D = document;
  const ID = 'ai-float-box';
  if (D.getElementById(ID)) return;

  // Decode Base64 URL Groq agar aman
  const BASE_URL = atob('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3Yx');
  let API_KEY = localStorage.getItem('groq_ai_key') || '';
  let MODEL = '';
  let IS_ON = true;

  function mk(tag, css, text, parent) {
    const el = D.createElement(tag);
    if (css) el.style.cssText = css;
    if (text) el.innerText = text;
    if (parent) parent.appendChild(el);
    return el;
  }

  // Container Utama
  const box = mk(
    'div',
    `position:fixed;top:20px;left:${window.innerWidth - 64}px;z-index:999999;font-family:sans-serif;`,
    '',
    D.body
  );
  box.id = ID;

  // Tombol Bulat AI
  const icon = mk(
    'div',
    'width:44px;height:44px;border-radius:50px;background:#1e88e5;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:bold;opacity:.7;user-select:none;touch-action:none;cursor:move;box-shadow:0 2px 8px rgba(0,0,0,.3);',
    'AI',
    box
  );

  // Panel Menu
  const menu = mk(
    'div',
    'display:none;width:235px;background:rgba(255,255,255,.7);border:1px solid rgba(0,0,0,.2);border-radius:10px;padding:10px;margin-top:8px;color:#000;font-size:12px;box-shadow:0 4px 15px rgba(0,0,0,.25);',
    '',
    box
  );

  // Mekanisme Geser (Sama seperti Eruda)
  let isClick = true, startX = 0, startY = 0, origX = 0, origY = 0, dragging = false;
  const evName = (t) => (window.PointerEvent ? 'pointer' + t : 'touch' + { down: 'start', move: 'move', up: 'end' }[t]);
  const getXY = (e, k) => (e[k] !== undefined ? e[k] : e.touches && e.touches[0] ? e.touches[0][k] : 0);

  function onMove(e) {
    if (!dragging) return;
    e.preventDefault();
    const dx = getXY(e, 'clientX') - startX;
    const dy = getXY(e, 'clientY') - startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) isClick = false;
    const nx = Math.max(0, Math.min(window.innerWidth - 44, origX + dx));
    const ny = Math.max(0, Math.min(window.innerHeight - 44, origY + dy));
    box.style.left = nx + 'px';
    box.style.top = ny + 'px';
  }

  function onUp() {
    if (!dragging) return;
    dragging = false;
    D.removeEventListener(evName('move'), onMove);
    D.removeEventListener(evName('up'), onUp);
    if (isClick) {
      menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    }
  }

  icon.addEventListener(evName('down'), function (e) {
    dragging = true;
    isClick = true;
    startX = getXY(e, 'clientX');
    startY = getXY(e, 'clientY');
    origX = parseFloat(box.style.left) || 0;
    origY = parseFloat(box.style.top) || 0;
    D.addEventListener(evName('move'), onMove, { passive: false });
    D.addEventListener(evName('up'), onUp);
  });

  // Slider Transparansi (Semua elemen 1% - 100%, Jawaban rules 1/3)
  const buttons = [];
  const slider = mk('input', 'display:block;width:215px;margin:0 0 8px;opacity:.7;', '', menu);
  slider.type = 'range';
  slider.min = 1;
  slider.max = 100;
  slider.value = 70;

  slider.oninput = function () {
    const v = slider.value / 100;
    icon.style.opacity = v;
    slider.style.opacity = v;
    menu.style.background = `rgba(255,255,255,${v})`;
    menu.style.borderColor = `rgba(0,0,0,${v * 0.25})`;
    buttons.forEach((b) => (b.style.opacity = v));
    resBox.style.opacity = 0.33 + v * 0.67;
  };

  function addBtn(label, bg, fn) {
    const b = mk(
      'button',
      `display:block;width:215px;padding:7px;margin-bottom:5px;border:0;border-radius:5px;color:#fff;opacity:.7;cursor:pointer;font-weight:bold;background:${bg};`,
      label,
      menu
    );
    b.onclick = fn;
    buttons.push(b);
    return b;
  }

  let resBox;

  addBtn('AI: ON', 'green', function () {
    IS_ON = !IS_ON;
    this.innerText = IS_ON ? 'AI: ON' : 'AI: OFF';
    this.style.background = IS_ON ? 'green' : 'red';
  });

  addBtn('Jawab 1 Soal', 'royalblue', () => ask(true));
  addBtn('Jawab Semua Soal', 'darkorange', () => ask(false));
  addBtn('Tes Koneksi', 'gray', () => runAI('Balas satu kata saja: OK'));
  addBtn('Ganti API Key', '#555', () => {
    API_KEY = '';
    MODEL = '';
    localStorage.removeItem('groq_ai_key');
    resBox.innerText = 'API Key dihapus. Klik tombol aksi untuk isi key baru.';
  });

  resBox = mk(
    'div',
    'max-height:185px;overflow:auto;background:#f1f3f4;padding:8px;border-radius:6px;white-space:pre-wrap;font-size:12px;opacity:.8;color:#111;',
    API_KEY ? 'Siap (API Key tersimpan).' : 'Siap. Masukkan API Key Groq.',
    menu
  );

  async function req(path, opts) {
    const r = await fetch(BASE_URL + path, opts);
    const d = await r.json();
    if (!r.ok || d.error) throw new Error((d.error && d.error.message) || 'HTTP ' + r.status);
    return d;
  }

  async function pickModel() {
    const d = await req('/models', { headers: { Authorization: 'Bearer ' + API_KEY } });
    const ids = (d.data || []).map((m) => m.id);
    const pref = ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'qwen/qwen3-32b'];
    for (let i = 0; i < pref.length; i++) {
      if (ids.includes(pref[i])) return pref[i];
    }
    return ids.filter((n) => !/whisper|tts|guard|embed|8b/i.test(n))[0];
  }

  function cleanText(s) {
    return s
      .replace(/<think>[\s\S]*?<\/think>/g, '')
      .replace(/[*#_`~]/g, '')
      .replace(/^(jawaban(nya)?\s*(benar|akhir)?\s*[:=-]?\s*)/i, '')
      .trim();
  }

  function renderResult(ans, detail) {
    resBox.innerHTML = '';
    mk('div', 'font-weight:bold;font-size:14px;line-height:1.4;color:#000;', ans, resBox);
    if (detail) {
      const btnDetail = mk(
        'button',
        'margin-top:6px;padding:4px 8px;border:1px solid #999;border-radius:4px;background:#fff;color:#222;font-size:11px;cursor:pointer;',
        'Lihat Detail',
        resBox
      );
      const detDiv = mk(
        'div',
        'display:none;margin-top:6px;padding-top:6px;border-top:1px dashed #bbb;font-size:11px;color:#333;line-height:1.4;',
        detail,
        resBox
      );
      btnDetail.onclick = function () {
        const isHidden = detDiv.style.display === 'none';
        detDiv.style.display = isHidden ? 'block' : 'none';
        btnDetail.innerText = isHidden ? 'Tutup Detail' : 'Lihat Detail';
      };
    }
  }

  async function runAI(promptText) {
    if (!API_KEY) {
      API_KEY = (prompt('Masukkan API Key Groq (gsk_...):', '') || '').trim();
      if (!API_KEY) return;
      localStorage.setItem('groq_ai_key', API_KEY);
    }

    resBox.innerText = 'Menganalisis soal...';
    try {
      if (!MODEL) MODEL = await pickModel();

      const sysPrompt =
        'Kamu adalah guru besar jenius untuk 15 mata pelajaran sekolah: Matematika, IPA, IPS, PKN, Informatika, Bahasa Indonesia, Bahasa Sunda, Bahasa Inggris, Bahasa Arab, Al-Quran Hadis, Fiqih, SKI, Akidah Akhlak, PJOK, dan Seni Budaya. ' +
        'ATURAN WAJIB: ' +
        '1. Lakukan penalaran mendalam: terjemahkan dulu arti kata kunci dan konteks kalimat (terutama Bahasa Sunda seperti kata "aheng" = aneh/ganjil/unik, Bahasa Arab, dan Bahasa Inggris), cek apakah soal menanyakan persamaan kata (sinonim/hartina) atau lawan kata (antonim/sabalikna), serta hitung rumus eksak langkah demi langkah. ' +
        '2. DILARANG menggunakan simbol markdown seperti *, #, atau `. ' +
        '3. Format output wajib dipisahkan oleh tanda ||| (tiga garis tegak): Tulis HANYA huruf/teks jawaban akhirnya di bagian pertama (tanpa kata pengantar seperti "Jawabannya adalah"), lalu tulis |||, lalu tulis penjelasan/cara hitungnya di bagian kedua.';

      const d = await req('/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + API_KEY,
        },
        body: JSON.stringify({
          model: MODEL,
          temperature: 0.1,
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: promptText },
          ],
        }),
      });

      const raw = d.choices[0].message.content;
      const parts = raw.split('|||');
      if (parts.length > 1) {
        renderResult(cleanText(parts[0]), cleanText(parts[1]));
      } else {
        renderResult(cleanText(raw), '');
      }
    } catch (e) {
      if (/401|invalid/i.test(e.message)) {
        API_KEY = '';
        localStorage.removeItem('groq_ai_key');
      }
      MODEL = '';
      resBox.innerText = 'ERR: ' + e.message;
    }
  }

  function ask(isSingle) {
    if (!IS_ON) {
      resBox.innerText = 'Nyalakan AI terlebih dahulu!';
      return;
    }
    const pageText = D.body.innerText.slice(0, 15000);
    if (isSingle) {
      runAI(
        'Analisis 1 soal utama yang paling terlihat dari teks web berikut (PG 1 jawaban atau PG Kompleks). Ingat format wajib: HANYA jawaban akhir (contoh: A atau B, D) ||| Penjelasan arti kata/rumus/alasan lengkap:\n\n' +
          pageText
      );
    } else {
      runAI(
        'Analisis SEMUA nomor soal dari teks web berikut (PG maupun PG Kompleks). Ingat format wajib: Daftar jawaban singkat berurutan (contoh: 1. A | 2. B, D) ||| Penjelasan/cara hitung singkat tiap nomor:\n\n' +
          pageText
      );
    }
  }
})();
    (function () {
  const D = document;
  const ID = 'ai-float-box';
  if (D.getElementById(ID)) return;

  // Decode Base64 URL Groq agar aman
  const BASE_URL = atob('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3Yx');
  let API_KEY = localStorage.getItem('groq_ai_key') || '';
  let MODEL = '';
  let IS_ON = true;

  function mk(tag, css, text, parent) {
    const el = D.createElement(tag);
    if (css) el.style.cssText = css;
    if (text) el.innerText = text;
    if (parent) parent.appendChild(el);
    return el;
  }

  // Container Utama
  const box = mk(
    'div',
    `position:fixed;top:20px;left:${window.innerWidth - 64}px;z-index:999999;font-family:sans-serif;`,
    '',
    D.body
  );
  box.id = ID;

  // Tombol Bulat AI
  const icon = mk(
    'div',
    'width:44px;height:44px;border-radius:50px;background:#1e88e5;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:bold;opacity:.7;user-select:none;touch-action:none;cursor:move;box-shadow:0 2px 8px rgba(0,0,0,.3);',
    'AI',
    box
  );

  // Panel Menu
  const menu = mk(
    'div',
    'display:none;width:235px;background:rgba(255,255,255,.7);border:1px solid rgba(0,0,0,.2);border-radius:10px;padding:10px;margin-top:8px;color:#000;font-size:12px;box-shadow:0 4px 15px rgba(0,0,0,.25);',
    '',
    box
  );

  // Mekanisme Geser (Sama seperti Eruda)
  let isClick = true, startX = 0, startY = 0, origX = 0, origY = 0, dragging = false;
  const evName = (t) => (window.PointerEvent ? 'pointer' + t : 'touch' + { down: 'start', move: 'move', up: 'end' }[t]);
  const getXY = (e, k) => (e[k] !== undefined ? e[k] : e.touches && e.touches[0] ? e.touches[0][k] : 0);

  function onMove(e) {
    if (!dragging) return;
    e.preventDefault();
    const dx = getXY(e, 'clientX') - startX;
    const dy = getXY(e, 'clientY') - startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) isClick = false;
    const nx = Math.max(0, Math.min(window.innerWidth - 44, origX + dx));
    const ny = Math.max(0, Math.min(window.innerHeight - 44, origY + dy));
    box.style.left = nx + 'px';
    box.style.top = ny + 'px';
  }

  function onUp() {
    if (!dragging) return;
    dragging = false;
    D.removeEventListener(evName('move'), onMove);
    D.removeEventListener(evName('up'), onUp);
    if (isClick) {
      menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    }
  }

  icon.addEventListener(evName('down'), function (e) {
    dragging = true;
    isClick = true;
    startX = getXY(e, 'clientX');
    startY = getXY(e, 'clientY');
    origX = parseFloat(box.style.left) || 0;
    origY = parseFloat(box.style.top) || 0;
    D.addEventListener(evName('move'), onMove, { passive: false });
    D.addEventListener(evName('up'), onUp);
  });

  // Slider Transparansi (Semua elemen 1% - 100%, Jawaban rules 1/3)
  const buttons = [];
  const slider = mk('input', 'display:block;width:215px;margin:0 0 8px;opacity:.7;', '', menu);
  slider.type = 'range';
  slider.min = 1;
  slider.max = 100;
  slider.value = 70;

  slider.oninput = function () {
    const v = slider.value / 100;
    icon.style.opacity = v;
    slider.style.opacity = v;
    menu.style.background = `rgba(255,255,255,${v})`;
    menu.style.borderColor = `rgba(0,0,0,${v * 0.25})`;
    buttons.forEach((b) => (b.style.opacity = v));
    resBox.style.opacity = 0.33 + v * 0.67;
  };

  function addBtn(label, bg, fn) {
    const b = mk(
      'button',
      `display:block;width:215px;padding:7px;margin-bottom:5px;border:0;border-radius:5px;color:#fff;opacity:.7;cursor:pointer;font-weight:bold;background:${bg};`,
      label,
      menu
    );
    b.onclick = fn;
    buttons.push(b);
    return b;
  }

  let resBox;

  addBtn('AI: ON', 'green', function () {
    IS_ON = !IS_ON;
    this.innerText = IS_ON ? 'AI: ON' : 'AI: OFF';
    this.style.background = IS_ON ? 'green' : 'red';
  });

  addBtn('Jawab 1 Soal', 'royalblue', () => ask(true));
  addBtn('Jawab Semua Soal', 'darkorange', () => ask(false));
  addBtn('Tes Koneksi', 'gray', () => runAI('Balas satu kata saja: OK'));
  addBtn('Ganti API Key', '#555', () => {
    API_KEY = '';
    MODEL = '';
    localStorage.removeItem('groq_ai_key');
    resBox.innerText = 'API Key dihapus. Klik tombol aksi untuk isi key baru.';
  });

  resBox = mk(
    'div',
    'max-height:185px;overflow:auto;background:#f1f3f4;padding:8px;border-radius:6px;white-space:pre-wrap;font-size:12px;opacity:.8;color:#111;',
    API_KEY ? 'Siap (API Key tersimpan).' : 'Siap. Masukkan API Key Groq.',
    menu
  );

  async function req(path, opts) {
    const r = await fetch(BASE_URL + path, opts);
    const d = await r.json();
    if (!r.ok || d.error) throw new Error((d.error && d.error.message) || 'HTTP ' + r.status);
    return d;
  }

  async function pickModel() {
    const d = await req('/models', { headers: { Authorization: 'Bearer ' + API_KEY } });
    const ids = (d.data || []).map((m) => m.id);
    const pref = ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'qwen/qwen3-32b'];
    for (let i = 0; i < pref.length; i++) {
      if (ids.includes(pref[i])) return pref[i];
    }
    return ids.filter((n) => !/whisper|tts|guard|embed|8b/i.test(n))[0];
  }

  function cleanText(s) {
    return s
      .replace(/<think>[\s\S]*?<\/think>/g, '')
      .replace(/[*#_`~]/g, '')
      .replace(/^(jawaban(nya)?\s*(benar|akhir)?\s*[:=-]?\s*)/i, '')
      .trim();
  }

  function renderResult(ans, detail) {
    resBox.innerHTML = '';
    mk('div', 'font-weight:bold;font-size:14px;line-height:1.4;color:#000;', ans, resBox);
    if (detail) {
      const btnDetail = mk(
        'button',
        'margin-top:6px;padding:4px 8px;border:1px solid #999;border-radius:4px;background:#fff;color:#222;font-size:11px;cursor:pointer;',
        'Lihat Detail',
        resBox
      );
      const detDiv = mk(
        'div',
        'display:none;margin-top:6px;padding-top:6px;border-top:1px dashed #bbb;font-size:11px;color:#333;line-height:1.4;',
        detail,
        resBox
      );
      btnDetail.onclick = function () {
        const isHidden = detDiv.style.display === 'none';
        detDiv.style.display = isHidden ? 'block' : 'none';
        btnDetail.innerText = isHidden ? 'Tutup Detail' : 'Lihat Detail';
      };
    }
  }

  async function runAI(promptText) {
    if (!API_KEY) {
      API_KEY = (prompt('Masukkan API Key Groq (gsk_...):', '') || '').trim();
      if (!API_KEY) return;
      localStorage.setItem('groq_ai_key', API_KEY);
    }

    resBox.innerText = 'Menganalisis soal...';
    try {
      if (!MODEL) MODEL = await pickModel();

      const sysPrompt =
        'Kamu adalah guru besar jenius untuk 15 mata pelajaran sekolah: Matematika, IPA, IPS, PKN, Informatika, Bahasa Indonesia, Bahasa Sunda, Bahasa Inggris, Bahasa Arab, Al-Quran Hadis, Fiqih, SKI, Akidah Akhlak, PJOK, dan Seni Budaya. ' +
        'ATURAN WAJIB: ' +
        '1. Lakukan penalaran mendalam: terjemahkan dulu arti kata kunci dan konteks kalimat (terutama Bahasa Sunda seperti kata "aheng" = aneh/ganjil/unik, Bahasa Arab, dan Bahasa Inggris), cek apakah soal menanyakan persamaan kata (sinonim/hartina) atau lawan kata (antonim/sabalikna), serta hitung rumus eksak langkah demi langkah. ' +
        '2. DILARANG menggunakan simbol markdown seperti *, #, atau `. ' +
        '3. Format output wajib dipisahkan oleh tanda ||| (tiga garis tegak): Tulis HANYA huruf/teks jawaban akhirnya di bagian pertama (tanpa kata pengantar seperti "Jawabannya adalah"), lalu tulis |||, lalu tulis penjelasan/cara hitungnya di bagian kedua.';

      const d = await req('/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + API_KEY,
        },
        body: JSON.stringify({
          model: MODEL,
          temperature: 0.1,
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: promptText },
          ],
        }),
      });

      const raw = d.choices[0].message.content;
      const parts = raw.split('|||');
      if (parts.length > 1) {
        renderResult(cleanText(parts[0]), cleanText(parts[1]));
      } else {
        renderResult(cleanText(raw), '');
      }
    } catch (e) {
      if (/401|invalid/i.test(e.message)) {
        API_KEY = '';
        localStorage.removeItem('groq_ai_key');
      }
      MODEL = '';
      resBox.innerText = 'ERR: ' + e.message;
    }
  }

  function ask(isSingle) {
    if (!IS_ON) {
      resBox.innerText = 'Nyalakan AI terlebih dahulu!';
      return;
    }
    const pageText = D.body.innerText.slice(0, 15000);
    if (isSingle) {
      runAI(
        'Analisis 1 soal utama yang paling terlihat dari teks web berikut (PG 1 jawaban atau PG Kompleks). Ingat format wajib: HANYA jawaban akhir (contoh: A atau B, D) ||| Penjelasan arti kata/rumus/alasan lengkap:\n\n' +
          pageText
      );
    } else {
      runAI(
        'Analisis SEMUA nomor soal dari teks web berikut (PG maupun PG Kompleks). Ingat format wajib: Daftar jawaban singkat berurutan (contoh: 1. A | 2. B, D) ||| Penjelasan/cara hitung singkat tiap nomor:\n\n' +
          pageText
      );
    }
  }
})();
            
