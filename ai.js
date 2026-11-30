(() => {
  const D = document, ID = "zephyr-study-ai";
  if (D.getElementById(ID)) return;

  // Memuat Eruda otomatis jika belum ada
  if (!window.eruda) {
    const e = D.createElement("script");
    e.src = "https://jsdelivr.net";
    e.onload = () => eruda.init();
    D.body.appendChild(e);
  }

  // Mengambil key dari bookmarklet atau penyimpanan lokal browser
  let key = window.ZEPHYR_KEY || localStorage.getItem("zephyr_groq_key") || "";
  if (window.ZEPHYR_KEY) {
    localStorage.setItem("zephyr_groq_key", window.ZEPHYR_KEY);
    delete window.ZEPHYR_KEY;
  }

  let model = "";
  const API = "https://groq.com";
  const el = (tag, css, text, parent) => {
    const n = D.createElement(tag);
    n.style.cssText = css;
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  };

  // Menggeser posisi tombol AI sedikit ke atas (bottom: 70px) agar tidak bertumpuk dengan ikon Eruda
  const panel = el("section", "position:fixed;z-index:2147483647;right:12px;bottom:130px;width:min(360px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#fff;color:#172033;border:1px solid #cbd5e1;border-radius:14px;box-shadow:0 8px 32px #0004;padding:12px;font:14px/1.45 system-ui,sans-serif;display:none");
  panel.id = ID;
  D.body.appendChild(panel);

  const bar = el("div", "position:fixed;z-index:2147483647;right:14px;bottom:70px;width:44px;height:44px;border-radius:50%;background:#2563eb;color:white;display:grid;place-items:center;font:bold 14px system-ui;box-shadow:0 4px 16px #0004;cursor:pointer;user-select:none", "AI", D.body);
  bar.title = "Buka asisten belajar";
  bar.onclick = () => panel.style.display = panel.style.display === "none" ? "block" : "none";

  const title = el("div", "font-weight:700;font-size:16px;margin-bottom:8px", "Asisten belajar semua mapel", panel);
  const close = el("button", "float:right;border:0;background:#e2e8f0;border-radius:8px;padding:4px 9px;cursor:pointer", "Tutup", title);
  close.onclick = () => panel.style.display = "none";

  const input = el("textarea", "box-sizing:border-box;width:100%;min-height:100px;resize:vertical;border:1px solid #cbd5e1;border-radius:8px;padding:9px;font:inherit", "", panel);
  input.placeholder = "Tempel soal di sini, atau gunakan tombol Ambil soal dari halaman.";

  const row = el("div", "display:flex;gap:6px;flex-wrap:wrap;margin:8px 0", null, panel);
  const btn = (label, fn) => {
    const b = el("button", "border:0;border-radius:8px;padding:8px 10px;background:#2563eb;color:white;font:600 13px system-ui;cursor:pointer", label, row);
    b.onclick = fn;
    return b;
  };

  const status = el("div", "color:#64748b;font-size:12px;margin:6px 0", key ? "Siap. API key dimuat otomatis." : "Siap. Masukkan API key.", panel);
  const out = el("div", "white-space:pre-wrap;overflow-wrap:anywhere;margin-top:8px", null, panel);
  const answer = el("div", "font-size:22px;font-weight:800;background:#eff6ff;border-radius:8px;padding:10px;margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere", "", out);
  const detail = el("div", "white-space:pre-wrap;overflow-wrap:anywhere", null, out);
  out.style.display = "none";

  function clean(s) {
    return String(s || "").replace(/<think>[\s\(\S\)]*?<\/think>/gi, "").replace(/<\/?think>/gi, "").replace(/```(?:[a-z]*)?/gi, "").replace(/^\s{0,3}#{1,6}\s*/gm, "").replace(/\*\*(.*?)\*\*/g, "$1").replace(/\*(.*?)\*/g, "$1").replace(/__(.*?)__/g, "$1").replace(/_(.*?)_/g, "$1").replace(/[ \t]+\n/g, "\n").trim();
  }

  function getQuestion() {
    const typed = input.value.trim();
    if (typed) return typed;
    const sel = D.getSelection()?.toString().trim();
    if (sel) return sel;
    return (D.body.innerText || "").slice(0, 12000).trim();
  }

  async function request(path, opts) {
    const r = await fetch(API + path, opts);
    let d;
    try { d = await r.json(); } catch { throw Error("Respons API tidak terbaca (HTTP " + r.status + ")."); }
    if (!r.ok || d.error) throw Error(d.error?.message || "HTTP " + r.status);
    return d;
  }

  async function ensureKey() {
    if (!key) {
      key = prompt("Masukkan Groq API key (gsk_…):", "")?.trim() || "";
      if (!key) throw Error("API key belum dimasukkan.");
      localStorage.setItem("zephyr_groq_key", key);
    }
    if (!model) {
      const d = await request("/models", { headers: { Authorization: "Bearer " + key } });
      const ids = (d.data || []).map(x => x.id);
      model = ["openai/gpt-oss-120b", "llama-3.3-70b-versatile", "openai/gpt-oss-20b"].find(x => ids.includes(x)) || ids.find(x => !/whisper|tts|guard|embed|vision/i.test(x));
      if (!model) throw Error("Tidak ada model chat yang tersedia pada akun ini.");
    }
  }

  async function solve(all) {
    const q = getQuestion();
    if (!q) throw Error("Tidak ada soal. Tempel soal atau pilih teks soal di halaman.");
    out.style.display = "block";
    answer.textContent = "";
    detail.textContent = "";
    status.textContent = "Memeriksa soal dan menyusun pembahasan…";
    await ensureKey();
    const instruction = `Kamu adalah tutor akademik yang teliti untuk SEMUA mata pelajaran: Bahasa Indonesia, Bahasa Sunda, Bahasa Arab, Bahasa Inggris, PPKn/Pendidikan Pancasila, Informatika, IPA, IPS, Matematika, Fiqih, SKI, Al-Qur'an Hadis, seni, olahraga, dan mata pelajaran lain. Identifikasi mapel dari isi soal; jangan menolak hanya karena mapel tidak disebut. Baca soal dan pilihan dengan cermat. Jangan mengarang data yang tidak terbaca; jika soal kurang jelas, nyatakan bagian yang perlu diperjelas. Untuk pilihan ganda, isi answer hanya huruf/opsi yang dipilih (contoh: A atau A, C jika memang lebih dari satu), tanpa kalimat tambahan. Untuk isian, answer hanya hasil akhirnya. Untuk uraian, answer berupa kesimpulan singkat. explanation berisi cara memperoleh jawaban: rumus dan hitungan berurutan untuk matematika/sains, atau alasan/kaidah/bukti teks untuk mapel bahasa, sosial, agama, dan lainnya. Periksa kembali jawaban sebelum mengirim. Berikan pembahasan yang dapat diverifikasi, bukan uraian proses berpikir internal. Kembalikan HANYA JSON valid dengan bentuk {"answer":"...","explanation":"..."}; tanpa markdown, tanpa tanda bintang, tanpa teks di luar JSON. ${all ? "Jawab setiap nomor secara berurutan. answer berisi jawaban ringkas per nomor; explanation berisi pembahasan per nomor dengan nomor yang sama." : "Jawab soal utama yang paling jelas; jika ada beberapa soal, jawab semuanya secara berurutan."}`;
    const d = await request("/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({ model, temperature: 0.1, messages: [{ role: "system", content: instruction }, { role: "user", content: q }], response_format: { type: "json_object" } })
    });
    let raw = d.choices?.[0]?.message?.content || "";
    raw = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    let data;
    try { data = JSON.parse(raw); } catch {
      const m = raw.match(/\{[\s\S]*\}/);
      if (m) { try { data = JSON.parse(m[0]); } catch {} }
    }
    if (!data) {
      answer.textContent = "Jawaban belum bisa dibaca";
      detail.textContent = clean(raw) || "Model mengembalikan respons kosong.";
      status.textContent = "Selesai, tetapi format respons tidak valid.";
      return;
    }
    answer.textContent = clean(data.answer) || "Tidak ada jawaban akhir.";
    detail.textContent = clean(data.explanation) || "Pembahasan tidak disertakan.";
    status.textContent = "Selesai · " + model;
  }

  btn("Ambil soal dari halaman", () => {
    input.value = (D.getSelection()?.toString().trim() || (D.body.innerText || "").slice(0, 12000)).trim();
    status.textContent = "Teks halaman dimasukkan. Periksa lalu tekan Jawab.";
  });
  btn("Jawab soal", () => solve(false).catch(e => status.textContent = "Gagal: " + e.message));
  btn("Jawab semua", () => solve(true).catch(e => status.textContent = "Gagal: " + e.message));
  btn("Ganti API key", () => {
    key = "";
    model = "";
    localStorage.removeItem("zephyr_groq_key");
    status.textContent = "Kunci dihapus dari memori.";
  });
})();
