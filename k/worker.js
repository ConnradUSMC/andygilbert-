// Runs the Kokoro voice model on this device. Every file comes from this app;
// requests the library makes to Hugging Face are answered from the local copies.
// The library keeps what it loads in the browser's Cache Storage, so the next start works offline.
const BASE = new URL('./', import.meta.url).href;
const HF = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/';
const SHARDS = ['model/m0.bin', 'model/m1.bin', 'model/m2.bin'];
const MODEL_BYTES = 92361116;
const realFetch = self.fetch.bind(self);
const post = (m, t) => self.postMessage(m, t || []);

async function fetchModel() {
  const out = new Uint8Array(MODEL_BYTES);
  let off = 0;
  for (const s of SHARDS) {
    const r = await realFetch(BASE + s);
    if (!r.ok) throw new Error('Could not download the voice model (' + r.status + ').');
    const rd = r.body.getReader();
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      if (off + value.length > MODEL_BYTES) throw new Error('The voice model download was damaged. Try again.');
      out.set(value, off); off += value.length;
      post({ type: 'progress', loaded: off, total: MODEL_BYTES });
    }
  }
  if (off !== MODEL_BYTES) throw new Error('The voice model download was incomplete. Try again.');
  return out;
}

self.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input.url;
  if (url.startsWith(HF)) {
    const path = url.slice(HF.length).split('?')[0];
    if (path === 'onnx/model_quantized.onnx') {
      const buf = await fetchModel();
      return new Response(buf, { headers: { 'content-length': String(buf.byteLength), 'content-type': 'application/octet-stream' } });
    }
    if (/^voices\/[a-z]{2}_[a-z]+\.bin$/.test(path)) return realFetch(BASE + path);
    if (/^(config|tokenizer|tokenizer_config)\.json$/.test(path)) return realFetch(BASE + 'model/' + path);
    return new Response('Not found', { status: 404 });
  }
  return realFetch(input, init);
};

let tts = null, loading = null, queue = [], busy = false, g2p = null, phonemize = null;
const fallbackCache = new Map();

async function load() {
  if (tts) return tts;
  if (!loading) loading = (async () => {
    const k = await import(BASE + 'kokoro.js');
    const { KokoroTTS, env } = k;
    phonemize = k.phonemize;
    // American voices read with misaki's dictionaries (what Kokoro was trained on); see g2p.js
    const g = await import(BASE + 'g2p.js');
    await g.loadLexicon(BASE + 'lexicon/');
    g2p = g.g2p;
    env.wasmPaths = { mjs: BASE + 'ort.js', wasm: BASE + 'ort.wasm' };
    tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'wasm' });
    return tts;
  })();
  try { return await loading; } catch (e) { loading = null; throw e; }
}

async function pump() {
  if (busy) return;
  busy = true;
  while (queue.length) {
    const job = queue.shift();
    try {
      const t = await load();
      let a;
      if (g2p && /^a/.test(job.voice)) {
        const ps = await g2p(job.text, async w => {
          if (!fallbackCache.has(w)) fallbackCache.set(w, await phonemize(w, 'a'));
          return fallbackCache.get(w);
        });
        const { input_ids } = t.tokenizer(ps, { truncation: true });
        a = await t.generate_from_ids(input_ids, { voice: job.voice, speed: job.speed });
      } else a = await t.generate(job.text, { voice: job.voice, speed: job.speed });
      const pcm = a.audio instanceof Float32Array ? a.audio : new Float32Array(a.audio);
      post({ type: 'audio', id: job.id, pcm, sr: a.sampling_rate }, [pcm.buffer]);
    } catch (e) {
      post({ type: 'error', id: job.id, message: String(e && e.message || e) });
    }
  }
  busy = false;
}

self.onmessage = async (e) => {
  const m = e.data;
  if (m.type === 'load') {
    try { await load(); post({ type: 'ready' }); }
    catch (err) { post({ type: 'loadError', message: String(err && err.message || err) }); }
  } else if (m.type === 'gen') {
    queue.push(m); pump();
  } else if (m.type === 'cancel') {
    for (const j of queue) post({ type: 'cancelled', id: j.id });
    queue = [];
  }
};
